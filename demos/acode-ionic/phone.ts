/** What the phone gives Acode: its Cordova and Capacitor plugins, answered here. */
import { disk, INSIDE } from "./disk";
import { browse } from "./browser";
const w = window as any, keep: Record<string, string> = {};
/* A locked frame has no localStorage, so this one forgets everything when the page closes. */
Object.defineProperty(window, "localStorage", { configurable: true, value: new Proxy({ getItem: (key: string) => keep[key] ?? null, setItem: (key: string, value: unknown) => { keep[key] = String(value); }, removeItem: (key: string) => { delete keep[key]; } } as any, { get: (own, key: string) => own[key] ?? keep[key], set: (_, key: string, value) => { keep[key] = String(value); return true; }, deleteProperty: (_, key: string) => delete keep[key] }) });
let copied = "", bar = (_color: string) => {};
export const onbar = (fn: (color: string) => void) => { bar = fn; };
const nothing = () => {}, encodings = Object.fromEntries([["UTF-8", ["utf8", "unicode-1-1-utf-8"]], ["UTF-16LE", ["utf-16"]], ["UTF-16BE", []], ["ISO-8859-1", ["latin1", "l1"]], ["windows-1252", ["cp1252"]], ["Shift_JIS", ["sjis"]], ["GBK", ["cp936"]], ["EUC-KR", ["ks_c_5601-1987"]]].map(([name, aliases]) => [name, { label: name, name, aliases }]));
w.cordova = {
  plugins: { clipboard: { copy: (text: string, done?: () => void) => { copied = text; navigator.clipboard?.writeText(text).catch(nothing); done?.(); }, paste: (done: (text: string) => void) => done(copied) } },
  file: { applicationDirectory: "file:///android_asset/", externalRootDirectory: "file:///storage/emulated/0/" },
  exec(done: (value?: unknown) => void, fail: (error: unknown) => void, service: string, action: string, args: any[]) {
    if (action === "get-available-encodings") done(encodings);
    else if (action === "decode") done(new TextDecoder(args[1]).decode(args[0]));
    else if (action === "encode") done(new TextEncoder().encode(args[0]).buffer);
    else if (service === "Browser") { browse(args[0], args[1], args[2], (path) => (server ? server.ask(path) : Promise.resolve({ status: 404, body: "File not found!" }))); done(); } else fail(new Error("Not on this phone"));
  },
};
w.system = { getGlobalSetting: (_: string, done: (on: number) => void) => done(Demo.still ? 0 : 1), setUiTheme: (color: string) => bar(color), setInputType: nothing, requestPermission: nothing, clearCache: nothing, openInBrowser: nothing, setIntentHandler: nothing, getCordovaIntent: nothing, isPowerSaveMode: (done: (on: boolean) => void) => done(false), getWebviewInfo: (done: (info: unknown) => void) => done({ versionName: navigator.userAgent.match(/(?:Chrome|Version|Firefox)\/([\d.]+)/)?.[1] ?? "", packageName: "com.google.android.webview" }), inAppBrowser: nothing, fileAction: nothing };
w.sdcard = { watchFile: nothing, listStorages: (done: (list: unknown[]) => void) => done([]), formatUri: (uri: string, done: (uri: string) => void) => done(uri), openDocumentFile: nothing };
w.iap = { getPurchases: (done: (list: unknown[]) => void) => done([]), getProducts: (_: unknown, done: (list: unknown[]) => void) => done([]), setPurchaseUpdatedListener: nothing };
w.BuildInfo = { packageName: "com.foxdebug.acodeionic", version: "1.0", versionCode: 1e6, type: "debug" }; w.device = { uuid: "0", version: "14", platform: "Android" };
Object.defineProperty(navigator, "app", { value: { overrideButton: nothing, exitApp: () => location.reload() } }); if (!navigator.vibrate) Object.defineProperty(navigator, "vibrate", { value: () => false });
if (!w.TouchEvent) w.TouchEvent = class extends Event {};
w.resolveLocalFileSystemURL = (uri: string, done: (entry: unknown) => void, fail: (error: unknown) => void) => { if (uri.startsWith("file://")) done({ nativeURL: uri, toInternalURL: () => INSIDE + uri.slice(7) }); else fail?.(new Error("Not found")); };
/* Acode searches files in a worker it builds on its own. pack.ts puts that worker's code in this page. */
const Own = window.Worker; w.Worker = class extends Own { constructor(url: string) { super(String(url).includes("searchInFilesWorker") ? URL.createObjectURL(new Blob([w.searchWorker], { type: "text/javascript" })) : url); } };
/** The little web server inside the app. Acode's own code answers every request. */
type Reply = { status: number; body?: string; path?: string; headers?: Record<string, string> };
let server: { ask: (path: string) => Promise<Reply> } | null = null;
w.CreateServer = (_port: number, ready: () => void) => { let answer: (request: any) => void = nothing, count = 0; const open = new Map<string, (reply: Reply) => void>(); server = { ask: (path) => new Promise((done) => { const requestId = String(++count); open.set(requestId, async (reply) => done(reply.path ? { ...reply, body: (await disk.load(reply.path)) as string } : reply)); answer({ requestId, path }); }) }; setTimeout(ready, 0); return { stop: nothing, setOnRequestHandler: (fn: typeof answer) => { answer = fn; }, send: (id: string, reply: Reply) => { open.get(id)?.(reply); open.delete(id); } }; };

const heard: Record<string, (() => void)[]> = {};
export const App = { getInfo: async () => ({ id: "com.foxdebug.acodeionic", name: "Acode", version: "1.0", build: "1" }), addListener: (name: string, fn: () => void) => { (heard[name] ??= []).push(fn); }, tell: (name: string) => heard[name]?.forEach((fn) => fn()) };
export const Device = { getInfo: async () => ({ platform: "android", androidSDKVersion: 34, operatingSystem: "android", model: "Phone" }) };
/* The small things html-tag-js/dist/polyfill adds, which Acode counts on. */
for (const part of [Element.prototype, DocumentFragment.prototype] as any[]) {
  Object.defineProperty(part, "get", { configurable: true, writable: true, value(query: string) { return this.querySelector(query); } });
  Object.defineProperty(part, "getAll", { configurable: true, writable: true, value(query: string) { return [...this.querySelectorAll(query)]; } });
  Object.defineProperty(part, "content", { configurable: true, get() { return [...this.children]; }, set(next) { if ("innerHTML" in this) this.innerHTML = ""; else this.replaceChildren(); this.append(...[next].flat(9).filter((one) => one !== null && one !== undefined && one !== "")); } });
}
Object.defineProperty(String.prototype, "capitalize", { value(this: string, at?: number) { return typeof at === "number" ? this.slice(0, at) + this[at].toUpperCase() + this.slice(at + 1) : this.split(" ").map((word) => word && word[0].toUpperCase() + word.slice(1)).join(" "); } });
/* From Acode's index.html: the editor's own touch events are kept back, for Acode's touch handling to use. */
const add = HTMLElement.prototype.addEventListener as any;
HTMLElement.prototype.addEventListener = function (this: any, type: string, listener: any, options: any, allowed?: boolean) { if (typeof options === "boolean") { allowed = options; options = undefined; } if (type === "contextmenu" && !allowed) return; if (!allowed && this.classList.contains("editor-container") && type.startsWith("touch")) { ((this.eventListeners ??= {})[type] ??= []).push({ listener, useCapture: options }); return; } add.call(this, type, listener, options); } as any;
