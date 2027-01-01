/** A browser for the project's extension: page.js, bridge.js, background.js and dialog.js run here unchanged, each with what the real browser would give it. */
import { Demo } from "./demo";
import { startHelper } from "./helper";
import { changed, world } from "./world";
import pageText from "./project/page.js" with { type: "text" };
import bridgeText from "./project/bridge.js" with { type: "text" };
import backgroundText from "./project/background.js" with { type: "text" };
import dialogText from "./project/dialog.js" with { type: "text" };
import dialogHtml from "./project/dialog.html" with { type: "text" };
import dialogCss from "./project/dialog.css" with { type: "text" };

const event = <A extends any[]>() => { const fns = new Set<(...args: A) => any>(); return { addListener: (fn: (...args: A) => any) => { fns.add(fn); }, fire: (...args: A) => [...fns].map((fn) => fn(...args)) }; };
const clone = (value: any) => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
function ports(name: string, sender: any) {
  const make = (more: any) => ({ name, onMessage: event<[any]>(), onDisconnect: event<[any]>(), shut: false, ...more } as any); const a = make({}), b = make({ sender });
  for (const [mine, theirs] of [[a, b], [b, a]] as const) {
    mine.postMessage = (message: any) => { if (mine.shut) throw new Error("Attempt to postMessage on disconnected port"); const copy = clone(message); queueMicrotask(() => { if (!theirs.shut || theirs.last) theirs.onMessage.fire(copy); }); };
    mine.disconnect = () => { if (mine.shut) return; mine.shut = theirs.shut = true; theirs.last = true; queueMicrotask(() => { theirs.last = false; theirs.onDisconnect.fire(theirs); }); };
  }
  return [a, b];
}
const run = (text: string, given: Record<string, any>) => new Function(...Object.keys(given), text)(...Object.values(given));
const connected = event<[any]>(), asked = event<[any]>();

// --- background.js
let windows = 0; let close = () => {};
const background = {
  runtime: {
    onConnect: connected, onMessage: asked, getURL: (name: string) => `moz-extension://passkey-qr/${name}`,
    connectNative() { const [mine, theirs] = ports("native", null); let stop = () => {}; theirs.onMessage.addListener((message: any) => { stop = startHelper(message, (answer) => { if (!theirs.shut) theirs.postMessage(answer); }); }); theirs.onDisconnect.addListener(() => stop()); return mine; },
    sendNativeMessage: async () => ({ type: "pong", version: "1.1.0", bluetooth: world.computerBluetooth ? "on" : "off" }),
  },
  windows: { WINDOW_ID_NONE: -1, async create() { close = openDialog(); return { id: ++windows }; }, async remove() { close(); }, async update() {} },
  tabs: { sendMessage: async () => undefined },
};

// --- the window with the code
export let dialogRoot: ShadowRoot | null = null;
function openDialog() {
  const host = document.getElementById("dialog")!; const root = dialogRoot = host.shadowRoot ?? host.attachShadow({ mode: "open" }); const body = /<body[^>]*>([\s\S]*)<\/body>/.exec(dialogHtml as unknown as string)![1]!;
  root.innerHTML = `<style>${String(dialogCss).replaceAll(":root", ":host").replace(/^html \{/m, ".html {").replace(/^body \{/m, ".body {").replaceAll("100vh", "var(--tall)")} .html { height: 100%; overflow-y: auto; scrollbar-width: none; } button:active { opacity: .8; }</style><div class="html"><div class="body" data-state="starting">${body}</div></div>`;
  const page = root.querySelector(".body") as HTMLElement; const [mine, theirs] = ports("dialog", { url: background.runtime.getURL("dialog.html") }); let open = true;
  const keys = (press: KeyboardEvent) => { if (!open || press.key !== "Escape") return; press.preventDefault(); mine.shut || mine.postMessage({ action: "cancel" }); };
  const shut = () => { if (!open) return; open = false; world.dialog = false; world.qr = null; document.removeEventListener("keydown", keys); mine.disconnect(); changed(); };
  run(String(dialogText), { browser: { runtime: { connect: () => mine } }, window: { close: shut }, document: { body: page, set title(_: string) {}, getElementById: (id: string) => root.getElementById(id), addEventListener() {} } });
  mine.onMessage.addListener((view: any) => { world.qr = view.state === "scan" ? view.qr : null; world.title = root.getElementById("title")!.textContent!; world.site = view.host; world.headline = root.getElementById("headline")!.textContent!; changed(); });
  document.addEventListener("keydown", keys); world.dialog = true; connected.fire(theirs); changed(); return shut;
}
run(String(backgroundText), { browser: background });

// --- a page, with bridge.js beside it and page.js inside it
class PublicKeyCredential { static async isUserVerifyingPlatformAuthenticatorAvailable() { return false; } }
class AuthenticatorAttestationResponse {} class AuthenticatorAssertionResponse {}
export function openPage(origin: string, native: (type: string) => Promise<any>) {
  class CredentialsContainer { get(_: any) { return native("get"); } create(_: any) { return native("create"); } }
  const window: any = Object.assign(new EventTarget(), { PublicKeyCredential, CredentialsContainer, origin, location: { origin } }); window.parent = window.top = window; window.document = { hasFocus: () => true };
  const sender = { origin, url: `${origin}/`, frameId: 0, tab: { id: origin, windowId: 1 }, documentId: origin };
  const content = { runtime: { connect: ({ name }: any) => { const [mine, theirs] = ports(name, sender); connected.fire(theirs); return mine; }, sendMessage: async (message: any) => (await Promise.all(asked.fire(message))).find((one) => one !== undefined), onMessage: event() } };
  run(String(bridgeText), { browser: content, window, document: { visibilityState: "visible" }, navigator: { userActivation: { hasBeenActive: true } } });
  run(String(pageText), { window, document: window.document, CredentialsContainer, PublicKeyCredential, AuthenticatorAttestationResponse, AuthenticatorAssertionResponse, setTimeout: (fn: () => void, ms: number) => Demo.after(ms, fn) });
  return { credentials: new CredentialsContainer(), PublicKeyCredential };
}
