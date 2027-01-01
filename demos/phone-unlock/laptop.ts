/** The laptop: its lock screen, Bluetooth, cable and the files of Phone Unlock, answering the same commands that lib.js runs on a real one. The project's tests do it the same way, with stand-ins for these commands. */
import { Demo } from "./demo";
import { files, load, modules, request, system, type Answer, type Ask } from "./node";
import { b64, createPasskey, simpleWebAuthnServer } from "./webauthn";
import serverText from "./project/server.js" with { type: "text" };
import libText from "./project/lib.js" with { type: "text" };
import cliText from "./project/cli.js" with { type: "text" };
import pageText from "./project/page.html" with { type: "text" };
import localText from "./project/local.html" with { type: "text" };

export const origin = "https://laptop.example", address = "00:00:5E:00:53:01", lan = "http://laptop.local:8379";
const state = "/home/you/.local/state/phone-unlock/";
export interface Sent extends Ask { id: number; over: "wifi" | "tailscale"; again?: boolean; answer?: Answer }
export interface Line { text?: string; code?: string; kind?: "typed" | "bad" }
export const world = { locked: true, far: 0.1, cable: false, phoneLocked: false, checking: false, signal: null as number | null, log: [] as { at: string; text: string; bad: boolean }[], sent: [] as Sent[], shell: [] as Line[], busy: false };
const ears: (() => void)[] = []; export const changed = () => ears.forEach((fn) => fn()); export const onChange = (fn: () => void) => ears.push(fn);
export const pages = { "/": String(pageText), "/local": String(localText) };

const wait = (ms: number) => new Promise<void>((done) => Demo.after(ms, done));
/** 0 is a good signal and lower is weaker, as near.py reads it. Beyond 0.8 the phone doesn't answer at all. */
export const signalAt = (far: number) => far > 0.8 ? null : -Math.round(far * 72);
system.run = async (command, args) => {
  const line = [command, ...args].join(" ");
  if (command === "hyprctl") return JSON.stringify({ locked: world.locked });
  if (line.startsWith("qs list")) return JSON.stringify([{ shell_id: "ambxst", pid: 812 }]);
  if (line.includes("call lockscreen unlock")) { world.locked = false; changed(); return ""; }
  if (command === "busctl") return JSON.stringify({ data: args.at(-1) === "Icon" ? "phone" : true });
  if (command === "bluetoothctl") return `Device ${address} iPhone\n`;
  if (line.endsWith("usb.py setup")) return JSON.stringify(world.cable ? { id: "SAMPLE-0001", certificate: "sample", bluetoothAddress: address, name: "iPhone", locked: world.phoneLocked } : { error: "Plug in one iPhone." });
  if (line.includes("near.py")) {
    world.checking = true; changed(); const ms = 240 + Math.round(Math.random() * 420); await wait(world.far > 0.8 ? 1500 : ms); world.checking = false;
    const level = signalAt(world.far); const rssi = level === null ? null : Math.min(0, level - Math.round(Math.random() * 2)); world.signal = rssi; changed();
    return JSON.stringify(rssi === null ? { near: false, rssi, error: "timed out", ms: 8003 } : { near: true, rssi, ms });
  }
  throw new Error(`${command}: command not found`);
};
/** usb.py's watch(), step for step: an unlock only counts if the iPhone was seen locked first, on the same plug-in and during the same screen lock. */
system.watchUsb = (_id, _certificate, say) => {
  const emit = (event: string, more = {}) => say(JSON.stringify({ event, ...more })); let device = false, was: boolean | null = null, on = true;
  const look = () => {
    if (!on) return;
    if (world.cable !== device) { device = world.cable; was = null; }
    if (device && world.locked) { const now = world.phoneLocked; if (was && !now) emit("unlocked"); else if (now && was === false) emit("locked"); else if (was === null) emit("watching", { phone: now ? "locked" : "unlocked" }); was = now; } else was = null;
    Demo.after(200, look);
  };
  look(); return () => { on = false; };
};
system.print = (code) => { world.shell.push({ code }); changed(); };

const note = (bad: boolean) => (text: string) => { world.log.push({ at: new Date().toTimeString().slice(0, 8), text: String(text), bad }); if (world.log.length > 60) world.log.shift(); changed(); };
/** The weakest signal that counts as near, from the project's own settings file. */
export const limit = () => (settled("config.json")?.minRssi ?? -100) as number;
const settled = (name: string) => JSON.parse(files.get(state + name) ?? "null");

let n = 0;
/** One request from the phone to the laptop, kept so it can be seen, and sent again. */
export async function send(over: Sent["over"], ask: Ask, again = false) {
  const one: Sent = { ...ask, id: ++n, over, again }; world.sent.push(one); if (world.sent.length > 40) world.sent.shift(); changed();
  await wait(over === "wifi" ? 40 : 130);
  one.answer = await request(over === "wifi" ? 8379 : 8378, { ...ask, headers: over === "wifi" ? {} : { host: "laptop.example", origin, "content-type": "application/json" } });
  await wait(over === "wifi" ? 20 : 60); changed(); return one.answer;
}

/** The phone-unlock command. */
export async function command(typed: string) {
  const words = typed.trim().split(/\s+/); if (!words[0] || world.busy) return;
  world.shell.push({ text: typed.trim(), kind: "typed" }); if (typed.trim() === "clear") { world.shell = []; return changed(); }
  if (words[0] !== "phone-unlock") { world.shell.push({ text: `${words[0]}: command not found`, kind: "bad" }); return changed(); }
  world.busy = true; changed(); await run(words.slice(1)); world.busy = false; changed();
}
/** Objects the way Node writes them in a terminal. */
const show = (value: any): string => {
  if (typeof value === "string") return value;
  const one = (v: any): string => v === undefined ? "undefined" : Array.isArray(v) ? v.length ? `[ ${v.map(one).join(", ")} ]` : "[]" : typeof v === "string" ? `'${v}'` : String(v);
  const parts = Object.entries(value).map(([k, v]) => `${k}: ${one(v)}`); const flat = `{ ${parts.join(", ")} }`;
  return flat.length <= 72 ? flat : `{\n  ${parts.join(",\n  ")}\n}`;
};
class Left extends Error {}
const run = (args: string[]) => load("cli.js", String(cliText), { process: { argv: ["node", "phone-unlock", ...args], exit: () => { throw new Left(); } }, console: { log: (value: any) => { world.shell.push({ text: show(value) }); changed(); }, error: (value: any) => { world.shell.push({ text: show(value), kind: "bad" }); changed(); } } }).catch((error) => { if (!(error instanceof Left)) world.shell.push({ text: String(error.message), kind: "bad" }); });

export let shortcutKey = ""; export const useKey = (key: string) => { shortcutKey = key; };
export const isKey = (text: string) => settled("local.json")?.key === text;
/** Turns the service on, and sets the phone up the way its owner would: a passkey, a key for the fast shortcut, and the cable. */
export async function boot() {
  for (const [name, text] of [["page.html", pages["/"]], ["local.html", pages["/local"]], ["shortcut.html", ""], ["icon.png", ""], ["sw.js", ""]] as const) files.set(`/app/${name}`, text);
  files.set(`${state}config.json`, JSON.stringify({ origin, bluetoothAddress: address, minRssi: -30, usb: { id: "SAMPLE-0001", certificate: "sample" } }));
  modules["@simplewebauthn/server"] = simpleWebAuthnServer; modules["./lib.js"] = await load("lib.js", String(libText));
  await load("server.js", String(serverText), { console: { log: note(false), error: note(true) } });
  const post = async (path: string, body: object) => JSON.parse((await request(8378, { method: "POST", path, headers: { host: "laptop.example", origin, "content-type": "application/json" }, body: JSON.stringify(body) })).body);
  const token = modules["./lib.js"].newSetupToken("passkey"); const o = await post("/api/register/options", { token });
  const made = await createPasskey({ ...o, challenge: b64.from(o.challenge), user: { ...o.user, id: b64.from(o.user.id) } }, origin);
  await post("/api/register/verify", { token, response: { id: made.id, rawId: made.id, type: made.type, clientExtensionResults: {}, response: { clientDataJSON: b64.to(made.response.clientDataJSON), attestationObject: b64.to(made.response.attestationObject), transports: made.response.getTransports() } } });
  shortcutKey = (await post("/api/local/key", { token: modules["./lib.js"].newSetupToken("local") })).key;
  world.shell.push({ text: "phone-unlock near", kind: "typed" }); await run(["near"]);
}
