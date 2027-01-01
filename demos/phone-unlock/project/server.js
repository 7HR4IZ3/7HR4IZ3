// Serves the unlock page on localhost. `tailscale serve` puts HTTPS in front of it.
import { spawn } from 'node:child_process';
import { readFileSync, watch } from 'node:fs';
import { createServer } from 'node:http';
import { createInterface } from 'node:readline';
import {
  generateAuthenticationOptions, generateRegistrationOptions,
  verifyAuthenticationResponse, verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { randomBytes } from 'node:crypto';
import { LAN_PORT, PORT, STATE, config, enrollTokenValid, load, localAnswerValid, localUrl, newLocalKey, newShortcutKey, phoneNearby, remove, save, shortcutKeyValid, unlockScreen, usbScript } from './lib.js';

const { origin } = config();
if (!origin) throw new Error('No origin in config.json');
const { hostname: rpID, host } = new URL(origin);
const file = (name) => readFileSync(new URL(name, import.meta.url));
const page = file('page.html');
const icon = file('icon.png');
const worker = file('sw.js');
const shortcutPage = file('shortcut.html');
const localPage = file('local.html');

// Each challenge works once, and only for the purpose it was made for. Unlock challenges
// last a week and survive restarts, because the phone keeps one ready for its next visit.
const LIFETIME = { register: 120_000, unlock: 7 * 24 * 3600_000 };
const challenges = new Map(load('challenges.json', []));
const saveChallenges = () => save('challenges.json', [...challenges]);
function addChallenge(challenge, purpose) {
  const now = Date.now();
  for (const [c, v] of challenges) if (v.expires < now) challenges.delete(c);
  if (challenges.size >= 100) challenges.delete(challenges.keys().next().value);
  challenges.set(challenge, { purpose, expires: now + LIFETIME[purpose] });
  saveChallenges();
}
function takeChallenge(challenge, purpose) {
  const found = challenges.get(challenge);
  if (!found) return false;
  challenges.delete(challenge);
  saveChallenges(); // before anything is unlocked, so it can never be used again
  return found.purpose === purpose && found.expires >= Date.now();
}

// The Bluetooth check starts while Face ID is still on screen. Its answer counts for 10
// seconds, and only a "yes" is reused, so moving closer and trying again works. Opening the
// page or a shortcut starts a new one, or an old answer could run out during Face ID.
let check = null;
let opened = 0;
function startCheck(maxAge = 10_000) {
  if (check && (!check.done || (check.near && Date.now() - check.done < maxAge))) return check;
  const c = { done: 0, near: false };
  c.result = phoneNearby().catch((e) => {
    console.error(`bluetooth check: ${e.message}`);
    return { near: false, reason: 'not-seen' };
  }).then((r) => { c.done = Date.now(); c.near = r.near; return r; });
  return (check = c);
}

function open() {
  opened = Date.now();
  startCheck(2000);
}

class Refused extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const NOT_NEAR = {
  'not-paired': 'Pair this iPhone with the laptop over Bluetooth first.',
  'not-seen': 'Your iPhone isn’t near the laptop, or Bluetooth is off.',
  'too-far': 'Move your iPhone closer to the laptop.',
};

const api = {
  async '/api/register/options'({ token }) {
    if (!enrollTokenValid(token, 'passkey')) throw new Refused(403, 'This setup link has expired. Make a new one on the laptop.');
    const options = await generateRegistrationOptions({
      rpName: 'Laptop unlock', rpID, userName: 'Laptop unlock', userDisplayName: 'Laptop unlock',
      excludeCredentials: load('passkeys.json', []).map(({ id, transports }) => ({ id, transports })),
      authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
    });
    addChallenge(options.challenge, 'register');
    return options;
  },

  async '/api/register/verify'({ token, response }) {
    if (!enrollTokenValid(token, 'passkey')) throw new Refused(403, 'This setup link has expired. Make a new one on the laptop.');
    const { verified, registrationInfo } = await verifyRegistrationResponse({
      response, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true,
      expectedChallenge: (c) => takeChallenge(c, 'register'),
    });
    // Checked again because another request may have used the link in the meantime.
    if (!verified || !enrollTokenValid(token, 'passkey')) throw new Refused(403, 'The passkey could not be verified.');
    remove('enroll.json');
    const { id, publicKey, counter, transports } = registrationInfo.credential;
    save('passkeys.json', [...load('passkeys.json', []), {
      id, publicKey: Buffer.from(publicKey).toString('base64url'), counter, transports, created: new Date().toISOString(),
    }]);
    console.log('passkey registered');
    return { ok: true };
  },

  async '/api/unlock/options'({ check: wanted = true }) {
    const options = await generateAuthenticationOptions({
      rpID, userVerification: 'required',
      // Naming the passkey, and that it is on this phone, skips the iPhone's list of choices
      allowCredentials: load('passkeys.json', []).map(({ id }) => ({ id, transports: ['internal'] })),
    });
    addChallenge(options.challenge, 'unlock');
    if (wanted) open();
    return options;
  },

  async '/api/unlock/verify'({ response }) {
    const passkey = load('passkeys.json', []).find((p) => p.id === response?.id);
    if (!passkey) throw new Refused(403, 'This passkey isn’t registered on the laptop.');
    const { verified, authenticationInfo } = await verifyAuthenticationResponse({
      response, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true,
      expectedChallenge: (c) => {
        if (takeChallenge(c, 'unlock')) return true;
        throw new Refused(409, 'That request had expired. Tap to try again.');
      },
      credential: { ...passkey, publicKey: new Uint8Array(Buffer.from(passkey.publicKey, 'base64url')) },
    });
    if (!verified) throw new Refused(403, 'The passkey could not be verified.');
    save('passkeys.json', load('passkeys.json', []).map((p) => (p.id === passkey.id ? { ...p, counter: authenticationInfo.newCounter } : p)));

    return { result: await unlockIfNear('passkey') };
  },

  async '/api/shortcut/key'({ token }) {
    if (!enrollTokenValid(token, 'shortcut')) throw new Refused(403, 'This setup link has expired. Make a new one on the laptop.');
    remove('enroll.json');
    console.log('shortcut key created');
    return { key: newShortcutKey() };
  },

  async '/api/local/key'({ token }) {
    if (!enrollTokenValid(token, 'local')) throw new Refused(403, 'This setup link has expired. Make a new one on the laptop.');
    remove('enroll.json');
    console.log('local shortcut key created');
    return { key: newLocalKey(), url: localUrl };
  },
};

async function unlockIfNear(source, from = opened) {
  const answered = Date.now();
  const nearby = await startCheck().result;
  if (!nearby.near) {
    console.log(`${source} ok, not unlocking: ${nearby.reason} (signal ${nearby.rssi ?? 'none'})`);
    throw new Refused(403, NOT_NEAR[nearby.reason]);
  }
  const result = await unlockScreen();
  console.log(`${source}: ${result} (signal ${nearby.rssi}, bluetooth ${nearby.ms} ms, open to Face ID answer ${from ? answered - from : '?'} ms, then ${Date.now() - answered} ms)`);
  return result;
}

// Called by the iPhone shortcut, which asks for Face ID between the two. The laptop can't
// see that happen: here the key and the Bluetooth check are what count. Answers are plain
// text, because the shortcut shows them as a notification.
const shortcutApi = {
  async '/api/shortcut/ready'() {
    open();
    return 'Ready';
  },
  async '/api/shortcut/unlock'() {
    return (await unlockIfNear('shortcut')) === 'unlocked' ? 'Laptop unlocked' : 'The laptop was already unlocked';
  },
};

async function readJson(req) {
  if (!/^application\/json\b/.test(req.headers['content-type'] || '')) throw new Refused(415, 'Expected JSON.');
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 65536) throw new Refused(413, 'Request too large.');
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString());
    if (body && typeof body === 'object') return body;
  } catch {}
  throw new Refused(400, 'Invalid JSON.');
}

const server = createServer(async (req, res) => {
  const send = (status, type, body) => {
    res.writeHead(status, {
      'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
      'content-security-policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self'; connect-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    });
    res.end(body);
  };
  let shortcut = false;
  const json = (status, value) => shortcut ? send(status, 'text/plain; charset=utf-8', value.error ?? value) : send(status, 'application/json', JSON.stringify(value));
  try {
    if (req.headers.host !== host) return json(421, { error: 'Wrong address.' });
    const path = req.url.split('?')[0];
    if (req.method === 'GET' && path === '/') return send(200, 'text/html; charset=utf-8', page);
    if (req.method === 'GET' && path === '/shortcut') return send(200, 'text/html; charset=utf-8', shortcutPage);
    if (req.method === 'GET' && path === '/local') return send(200, 'text/html; charset=utf-8', localPage);
    if (req.method === 'GET' && path === '/sw.js') return send(200, 'text/javascript', worker);
    if (req.method === 'GET' && path === '/icon.png') return send(200, 'image/png', icon);
    shortcut = Object.hasOwn(shortcutApi, path);
    if (shortcut && req.method === 'POST') {
      // Browsers always say which site a request comes from. The Shortcuts app doesn't.
      if (req.headers.origin !== undefined) return json(403, { error: 'Only for the shortcut.' });
      if (!shortcutKeyValid((await readJson(req)).key)) {
        console.log('shortcut refused: wrong key');
        throw new Refused(403, 'Wrong key. Set the shortcut up again.');
      }
      return json(200, await shortcutApi[path]());
    }
    if (req.method !== 'POST' || !Object.hasOwn(api, path)) return json(404, { error: 'Not found.' });
    if (req.headers.origin !== origin) return json(403, { error: 'Wrong origin.' });
    json(200, await api[path](await readJson(req)));
  } catch (e) {
    if (e instanceof Refused) return json(e.status, { error: e.message });
    console.error(`${req.url}: ${e.message}`);
    // Bad passkey data also lands here, so give nothing away beyond "it failed".
    json(500, { error: 'That didn’t work. Try again, or use your password.' });
  }
});
server.requestTimeout = 30_000;
server.listen(PORT, '127.0.0.1', () => console.log(`serving ${origin} from 127.0.0.1:${PORT}`));

// The fast way in, straight over the shared Wi-Fi or hotspot. This is plain HTTP, so nothing
// secret may cross it: /start gives out a one-time number, and /unlock/<answer> takes
// SHA-256(key + number). Overhearing an answer is useless, because each number works once.
const numbers = new Map();
let lastStart = 0;
async function local(path) {
  if (!load('local.json', null)) throw new Refused(404, 'The local shortcut isn’t set up.');
  const now = Date.now();
  for (const [n, given] of numbers) if (now - given > 60_000) numbers.delete(n);
  if (path === '/start') {
    if (numbers.size >= 200) throw new Refused(429, 'Too many tries. Wait a minute.');
    // Anyone on the Wi-Fi can ask for a number, so don't let that keep Bluetooth busy
    if (now - lastStart > 2000) startCheck(2000);
    lastStart = now;
    const number = randomBytes(16).toString('hex');
    numbers.set(number, now);
    console.log('local shortcut: started');
    return number;
  }
  const answer = path.match(/^\/unlock\/(.*)$/)?.[1];
  if (answer === undefined) throw new Refused(404, 'Not found.');
  const number = [...numbers.keys()].find((n) => localAnswerValid(answer, n));
  if (!number) {
    const why = !answer ? 'no hash' : /^[0-9a-f]{64}$/i.test(answer) ? 'wrong key or expired number' : 'not SHA256';
    console.log(`local shortcut refused: ${why}`);
    throw new Refused(403, {
      'no hash': 'The hash is missing from the end of the second address.',
      'not SHA256': 'Set Generate Hash to SHA256.',
    }[why] ?? 'Wrong key, or it took over a minute. Try again.');
  }
  const given = numbers.get(number);
  numbers.delete(number);
  return (await unlockIfNear('local shortcut', given)) === 'unlocked' ? 'Laptop unlocked' : 'The laptop was already unlocked';
}
const localServer = createServer({ connectionsCheckingInterval: 5000 }, async (req, res) => {
  const send = (status, text) => {
    res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff',
      connection: 'close', // so finished connections never crowd out the phone
    });
    res.end(text);
  };
  try {
    if (req.method !== 'GET') throw new Refused(405, 'Set Method to GET.');
    send(200, await local(req.url));
  } catch (e) {
    if (e instanceof Refused) return send(e.status, e.message);
    console.error(`local: ${e.message}`);
    send(500, 'That didn’t work. Use your password.');
  }
});
localServer.requestTimeout = localServer.headersTimeout = 10_000;
localServer.maxConnections = 40;
localServer.on('error', (e) => console.error(`local shortcut is off: ${e.message}`)); // the page still works
localServer.listen(LAN_PORT, '0.0.0.0', () => console.log(`local shortcut on port ${LAN_PORT}`));

// The way in over the USB cable. usb.py watches the iPhone and reports when it is unlocked.
// There is no Bluetooth check here: the cable shows that the iPhone is near, and usb.py has
// already made it prove with its certificate that it is the right one.
let usb = null;
function followUsb() {
  let wanted;
  try { wanted = config().usb; } catch (e) { return console.error(`usb: ${e.message}`); }
  const key = wanted ? `${wanted.id} ${wanted.certificate}` : null;
  if (usb?.key === key || (!usb && !key)) return;
  usb?.child.kill();
  usb = null;
  if (!key) return console.log('usb: off');
  const child = spawn('python3', ['-I', usbScript, 'watch', wanted.id, wanted.certificate], { stdio: ['pipe', 'pipe', 'inherit'] });
  const current = (usb = { key, child });
  console.log('usb: on');
  child.on('error', (e) => console.error(`usb: ${e.message}`));
  child.on('close', () => {
    if (usb !== current) return;
    usb = null;
    console.error('usb: stopped, starting again');
    setTimeout(followUsb, 5000);
  });
  createInterface({ input: child.stdout }).on('line', async (line) => {
    if (usb !== current) return;
    try {
      const { event, text, phone } = JSON.parse(line);
      if (event === 'unlocked') {
        const start = Date.now();
        console.log(`usb: ${await unlockScreen()} (${Date.now() - start} ms after the iPhone)`);
      } else console.log(`usb: ${text ?? (event === 'locked' ? 'the iPhone was locked' : `watching, the iPhone is ${phone}`)}`);
    } catch (e) {
      console.error(`usb: ${e.message}`);
    }
  });
}
followUsb();
// "phone-unlock usb on" and "off" work at once
watch(STATE, (_, name) => { if (!name || name === 'config.json') followUsb(); });
