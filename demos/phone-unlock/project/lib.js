// Shared by server.js and cli.js: settings, stored files, Bluetooth and the lock screen.
import { execFile } from 'node:child_process';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { chmodSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, hostname } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const PORT = Number(process.env.PHONE_UNLOCK_PORT || 8378);
export const LAN_PORT = Number(process.env.PHONE_UNLOCK_LAN_PORT || 8379);
export const STATE = process.env.PHONE_UNLOCK_STATE || join(homedir(), '.local/state/phone-unlock');

// --- stored files (readable by this user only) ---
export function load(name, fallback) {
  try {
    return JSON.parse(readFileSync(join(STATE, name), 'utf8'));
  } catch (e) {
    if (e.code === 'ENOENT') return fallback;
    throw e;
  }
}
export function save(name, value) {
  mkdirSync(STATE, { recursive: true, mode: 0o700 });
  chmodSync(STATE, 0o700);
  const tmp = join(STATE, `.${name}.${process.pid}`);
  writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n', { mode: 0o600 });
  renameSync(tmp, join(STATE, name));
}
export const remove = (name) => rmSync(join(STATE, name), { force: true });

// config.json: { origin, bluetoothAddress, minRssi, usb }. Without minRssi, being in range is
// enough. usb is { id, certificate } of the iPhone that may unlock by cable, or missing when off.
export const config = () => load('config.json', {});

// --- one-time setup links, for a passkey or for the shortcut's key ---
export const hash = (s) => createHash('sha256').update(String(s)).digest('hex');
const sameHash = (secret, saved) => typeof secret === 'string' && timingSafeEqual(Buffer.from(hash(secret)), Buffer.from(saved));
export function newSetupToken(purpose) {
  const token = randomBytes(24).toString('base64url');
  save('enroll.json', { purpose, hash: hash(token), expires: Date.now() + 15 * 60_000 });
  return token;
}
export function enrollTokenValid(token, purpose) {
  const saved = load('enroll.json', null);
  return !!saved && saved.purpose === purpose && Date.now() <= saved.expires && sameHash(token, saved.hash);
}

// --- the shortcut's key; only its hash is stored ---
export function newShortcutKey() {
  const key = randomBytes(32).toString('base64url');
  save('shortcut.json', { hash: hash(key), created: new Date().toISOString() });
  return key;
}
export function shortcutKeyValid(key) {
  const saved = load('shortcut.json', null);
  return !!saved && sameHash(key, saved.hash);
}

// --- the local shortcut's key. It has to be readable here, because the phone never sends
// it: it sends SHA-256(key + one-time number), which is worked out again on this side. ---
export const localUrl = `http://${hostname()}.local:${LAN_PORT}`;
export function newLocalKey() {
  const key = randomBytes(32).toString('base64url');
  save('local.json', { key, created: new Date().toISOString() });
  return key;
}
export function localAnswerValid(answer, number) {
  const saved = load('local.json', null);
  if (!saved || !/^[0-9a-f]{64}$/i.test(answer)) return false;
  // A space or line break between the two is an easy slip when building the shortcut
  return ['', ' ', '\n'].map((gap) => hash(saved.key + gap + number))
    .some((right) => timingSafeEqual(Buffer.from(answer.toLowerCase()), Buffer.from(right)));
}

// --- Bluetooth: is the paired iPhone in range? ---
async function deviceProperty(address, name) {
  const path = `/org/bluez/hci0/dev_${address.replaceAll(':', '_')}`;
  try {
    const { stdout } = await run('busctl', ['--json=short', 'get-property', 'org.bluez', path, 'org.bluez.Device1', name], { timeout: 2000 });
    return JSON.parse(stdout).data;
  } catch {
    return null;
  }
}

// near.py makes the phone prove itself with its pairing key, so this is a live answer.
// (BlueZ's own signal reading is no use here: it can be left over from an earlier scan.)
export async function phoneNearby() {
  const { bluetoothAddress: address, minRssi } = config();
  if (!address || (await deviceProperty(address, 'Paired')) !== true) return { near: false, reason: 'not-paired' };
  const script = fileURLToPath(new URL('near.py', import.meta.url));
  const { stdout } = await run('python3', ['-I', script, address, '8'], { timeout: 12_000 });
  const { near, rssi, ms, error } = JSON.parse(stdout);
  if (!near) return { near: false, reason: 'not-seen', ms, error };
  if (minRssi !== undefined && (rssi === null || rssi < minRssi)) return { near: false, reason: 'too-far', rssi, ms };
  return { near: true, rssi, ms };
}

// --- USB: the iPhone on the cable, see usb.py ---
export const usbScript = fileURLToPath(new URL('usb.py', import.meta.url));
export async function connectedPhone() {
  const { stdout } = await run('python3', ['-I', usbScript, 'setup'], { timeout: 20_000 });
  const phone = JSON.parse(stdout);
  if (phone.error) throw new Error(phone.error);
  return phone;
}

export async function pairedPhones() {
  const { stdout } = await run('bluetoothctl', ['devices', 'Paired'], { timeout: 5000 });
  const phones = [];
  for (const [, address, name] of stdout.matchAll(/^Device ([0-9A-F:]{17}) (.*)$/gm)) {
    if ((await deviceProperty(address, 'Icon')) === 'phone') phones.push({ address, name });
  }
  return phones;
}

// --- lock screen ---
export async function isLocked() {
  const { stdout } = await run('hyprctl', ['-j', 'locked'], { timeout: 3000 });
  return JSON.parse(stdout).locked === true;
}
export async function unlockScreen() {
  if (!(await isLocked())) return 'already-unlocked';
  const { stdout } = await run('qs', ['list', '--all', '--json'], { timeout: 3000 });
  const shell = JSON.parse(stdout).find((i) => i.shell_id === 'ambxst');
  if (!shell) throw new Error('Ambxst is not running');
  await run('qs', ['ipc', '--pid', String(shell.pid), 'call', 'lockscreen', 'unlock'], { timeout: 5000 });
  for (let i = 0; i < 20; i++) {
    if (!(await isLocked())) return 'unlocked';
    await sleep(150);
  }
  throw new Error('Ambxst accepted the unlock, but the screen is still locked');
}
