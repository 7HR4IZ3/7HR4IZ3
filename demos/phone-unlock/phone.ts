/** The iPhone: a plain one, drawn for this demo. The pages it opens are the project's own, running their own scripts. */
import { Demo } from "./demo";
import { h } from "./view";
import { icon } from "./icons";
import { sha256 } from "./sha";
import { scan } from "./scan";
import { create } from "./qrcode/core/qrcode";
import { createPasskey, passkeyFor, signWith } from "./webauthn";
import { changed, isKey, lan, origin, pages, send, shortcutKey, useKey, world } from "./laptop";

type App = "home" | "unlock" | "guide" | "camera";
export const phone = { app: "unlock" as App, sheet: null as null | { kind: "get" | "create"; site: string; done: (ok: boolean) => void }, face: null as null | { state: "look" | "ok"; done: (ok: boolean) => void }, banner: null as null | { text: string; bad: boolean }, running: false, found: "" };
const wait = (ms: number) => new Promise<void>((done) => Demo.after(ms, done));
const hex = (data: Uint8Array) => [...data].map((b) => b.toString(16).padStart(2, "0")).join("");

// --- Face ID
export const look = () => new Promise<boolean>((done) => {
  const mine = { state: "look" as "look" | "ok", done: (ok: boolean) => { if (phone.face !== mine) return; phone.face = null; changed(); done(ok); } };
  phone.face = mine; changed(); Demo.after(1150, () => { if (phone.face !== mine) return; mine.state = "ok"; changed(); Demo.after(380, () => mine.done(true)); });
});

// --- the fast shortcut, step by step as the project's guide has it built
let banners = 0;
const notify = (text: string, bad: boolean) => { const id = ++banners; phone.banner = { text, bad }; changed(); Demo.after(4200, () => { if (id === banners) { phone.banner = null; changed(); } }); };
export async function shortcut() {
  if (phone.running) return; phone.running = true; changed();
  const number = (await send("wifi", { method: "GET", path: "/start" })).body;                           // Get Contents of URL
  if (await look()) {                                                                                     // Authenticate, If
    const text = hex(sha256(new TextEncoder().encode(shortcutKey + number)));                             // Text, Generate Hash (SHA256)
    const answer = await send("wifi", { method: "GET", path: `/unlock/${text}` });                        // Get Contents of URL
    notify(answer.body, answer.status !== 200); Demo.did(answer.status === 200 ? "yes" : "no");           // Show Notification
  } else Demo.did("no");
  phone.running = false; changed();
}

// --- the project's pages
const keep: Record<string, string> = {}, tab: Record<string, string> = {};
const store = (data: Record<string, string>) => ({ getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; }, removeItem: (k: string) => { delete data[k]; } });
let hash = "", tapped = false;
const refused = () => new DOMException("The request is not allowed by the user agent or the platform in the current context.", "NotAllowedError");
const ask = (kind: "get" | "create", site: string) => new Promise<boolean>((done) => { phone.sheet = { kind, site, done: (ok) => { phone.sheet = null; changed(); done(ok); } }; changed(); });
const credentials = {
  async get({ publicKey }: any) { const mine = passkeyFor(publicKey); if (!tapped || !mine) throw refused(); if (!await ask("get", publicKey.rpId) || !await look()) { Demo.did("no"); throw refused(); } return signWith(mine, publicKey, origin); },
  async create({ publicKey }: any) { if (!tapped || !await ask("create", publicKey.rp.id) || !await look()) throw refused(); return createPasskey(publicKey, origin); },
};
const fetchLaptop = async (path: string, { method = "GET", body }: any = {}) => { const answer = await send("tailscale", { method, path, body }); if (path === "/api/unlock/verify") Demo.did(answer.status === 200 ? "yes" : "no"); return { ok: answer.status < 300, status: answer.status, json: async () => JSON.parse(answer.body) }; };
export function open(path: "/" | "/local", setup = "") {
  hash = setup; phone.app = path === "/" ? "unlock" : "guide"; changed(); if (host) mount(host);
}
let host: HTMLElement | null = null;
export function mount(el: HTMLElement) {
  host = el; const root = el.shadowRoot ?? el.attachShadow({ mode: "open" }); const text = pages[phone.app === "guide" ? "/local" : "/"];
  const [, style] = /<style>([\s\S]*?)<\/style>/.exec(text)!, [, body] = /<body>([\s\S]*?)<script>/.exec(text)!, [, script] = /<script>([\s\S]*?)<\/script>/.exec(text)!;
  root.innerHTML = `<style>${style!.replaceAll(":root", ":host").replace(/\bbody \{/, ".body {").replace("100dvh", "100%").replace(/env\([^)]*\)/g, "0px").replace("-apple-system,", "-apple-system, Inter,")}:host { display: block; min-height: 100%; } button { cursor: pointer; }</style><div class="body">${body}</div>`;
  root.addEventListener("click", () => { tapped = true; Demo.after(0, () => {}); }, true);
  const doc = { hidden: false, getElementById: (id: string) => root.getElementById(id), querySelectorAll: (q: string) => root.querySelectorAll(q), addEventListener() {} };
  tapped = false;
  new Function("document", "location", "history", "localStorage", "sessionStorage", "navigator", "fetch", "performance", "setTimeout", script!)(doc, { get hash() { return hash; }, origin, reload() {} }, { replaceState() { hash = ""; } }, store(keep), store(tab),
    { credentials, clipboard: { writeText: async (value: string) => { if (isKey(value)) useKey(value); } } }, fetchLaptop, { mark() {} }, (fn: () => void, ms: number) => Demo.after(ms, fn));
}

// --- the camera, which reads whatever the laptop's screen shows
function view(canvas: HTMLCanvasElement) {
  const pen = canvas.getContext("2d", { willReadFrequently: true })!; let since = 0, last = 0;
  const stop = Demo.frame((now) => {
    if (!canvas.isConnected) return stop();
    if (!since) since = now; const t = (now - since) / 1000, w = canvas.width, hh = canvas.height; const near = Demo.still ? 1 : 1 - Math.exp(-t * 1.7), sway = Demo.still ? 0 : 1;
    const code = world.locked ? undefined : world.shell.findLast((line) => line.code)?.code;
    pen.setTransform(1, 0, 0, 1, 0, 0); pen.fillStyle = "#15171d"; pen.fillRect(0, 0, w, hh);
    pen.translate(w / 2 + Math.sin(t * 1.1) * 4 * sway + (1 - near) * 60, hh * 0.47 + Math.cos(t * 1.400) * 5 * sway + (1 - near) * 90); pen.rotate(-0.07 + Math.sin(t * 0.8) * 0.02 * sway); const size = 0.62 + near * 0.38; pen.scale(size, size);
    const sky = pen.createLinearGradient(0, -260, 0, 260); sky.addColorStop(0, "#2b2f55"); sky.addColorStop(0.6, "#b4647a"); sky.addColorStop(1, "#1b2138"); pen.fillStyle = sky; pen.fillRect(-420, -250, 840, 500); pen.strokeStyle = "#050507"; pen.lineWidth = 16; pen.strokeRect(-428, -258, 856, 516);
    if (!world.locked) { pen.fillStyle = "#14161c"; pen.fillRect(-190, -215, 420, 430); pen.strokeStyle = "#4fd8d0"; pen.lineWidth = 2; pen.strokeRect(-190, -215, 420, 430); pen.fillStyle = "#5b6170"; for (let i = 0; i < 4; i++) pen.fillRect(-170, 135 + i * 16, [180, 120, 210, 90][i]!, 5); }
    if (code) { const { size: many, data } = create(code, { errorCorrectionLevel: "L" }).modules, one = 212 / (many + 4); pen.fillStyle = "#e9ebf0"; pen.fillRect(-106, -116, 212, 212); pen.fillStyle = "#111318"; for (let i = 0; i < data.length; i++) if (data[i]) pen.fillRect(-106 + (i % many + 2) * one, -116 + (Math.floor(i / many) + 2) * one, one + 0.25, one + 0.25); }
    if (now - last > 160 && t > 0.5) { last = now; const read = scan(pen.getImageData(0, 0, w, hh)); const text = read?.text ?? ""; if (text !== phone.found) { phone.found = text; changed(); } }
  });
}
const follow = () => { const url = new URL(phone.found); open(url.pathname === "/local" ? "/local" : "/", url.hash); phone.found = ""; };

// --- what's on its screen
export const wake = async () => { if (!world.phoneLocked || phone.face) return; if (await look()) { world.phoneLocked = false; changed(); } };
export const side = () => { if (world.phoneLocked) return void wake(); phone.face?.done(false); phone.sheet?.done(false); world.phoneLocked = true; changed(); };
const clock = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
export const today = () => new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
const app = (name: string, cls: string, art: any, go: () => void) => h("button", { class: `app ${cls}`, onclick: go }, h("i", null, art), h("span", null, name));
export const phoneView = (art: string) => {
  const { app: on, sheet, face } = phone; const locked = world.phoneLocked; const paged = on === "unlock" || on === "guide";
  return [
    h("div", { class: `glass ${locked ? "asleep" : on}${paged && !locked ? " paged" : ""}` },
      h("div", { class: "status" }, h("b", null, locked ? "" : clock()), h("span", null, icon.bars(), icon.battery())), h("div", { class: "island", "aria-hidden": "true" }),
      h("div", { class: "web", key: "web", hidden: !paged || locked || null, ref: (el: HTMLElement) => mount(el) }),
      on === "home" && !locked && h("div", { class: "springboard", key: "home" },
        h("button", { class: "widget", onclick: shortcut, disabled: phone.running || null }, icon.shortcut(), h("b", null, "Unlock laptop fast")),
        h("div", { class: "apps" }, app("Unlock", "", h("img", { src: art, alt: "" }), () => { phone.app = "unlock"; changed(); if (host) mount(host); }), app("Camera", "cam", icon.camera(), () => { phone.app = "camera"; phone.found = ""; changed(); }))),
      on === "camera" && !locked && h("div", { class: "camera", key: "camera" }, h("canvas", { width: 300, height: 520, ref: view, role: "img", "aria-label": "What the camera sees" }), h("div", { class: "aim", "aria-hidden": "true" }), phone.found && h("button", { class: "found", onclick: follow }, h("span", null, (() => { try { return new URL(phone.found).host; } catch { return phone.found; } })()))),
      locked && h("button", { class: "sleeping", key: "lock", onclick: wake, "aria-label": "Unlock the iPhone" }, h("span", null, today()), h("b", null, clock()), icon.lock()),
      phone.banner && !locked && h("div", { class: "banner", key: "banner", role: "status" }, h("i", null, icon.shortcut()), h("span", null, h("b", null, "Shortcuts"), h("span", null, phone.banner.text))),
      sheet && !locked && h("div", { class: "veil", key: "sheet" }, h("div", { class: "card", role: "dialog", "aria-label": sheet.kind === "get" ? "Sign in" : "Create passkey" },
        h("button", { class: "x", "aria-label": "Cancel", onclick: () => sheet.done(false) }, icon.close()), h("img", { src: art, alt: "" }),
        h("b", null, sheet.kind === "get" ? "Sign In" : "Create a passkey?"), h("p", null, sheet.kind === "get" ? `Use your passkey for “${sheet.site}”?` : `A passkey for “${sheet.site}” will be saved on this iPhone.`),
        h("button", { class: "go", onclick: () => sheet.done(true) }, "Continue"))),
      face && h("div", { class: "veil see", key: "face" }, h("div", { class: "hud", role: "status", "aria-label": "Face ID" }, icon.face(face.state), h("span", null, "Face ID")), h("button", { class: "stop", onclick: () => face.done(false), disabled: face.state === "ok" || null }, "Cancel")),
      !locked && h("button", { class: "homebar", "aria-label": "Home Screen", onclick: () => { if (sheet || face) return; phone.app = "home"; changed(); } })),
    h("button", { class: "sidebutton", "aria-label": locked ? "Wake the iPhone" : "Lock the iPhone", onclick: side }),
  ];
};
