import "./computer"; import { language } from "./computer/language"; import { watch } from "./computer/hot-reload";
import { EXTERNAL, INSIDE, STORAGE, disk } from "../acode-ionic/disk";
import { shop } from "../acode-ionic/shims/ajax"; import JSZip from "../acode-ionic/shims/jszip";
import { start } from "../acode-ionic/start";
import { tidy } from "./tidy";
const w = window as any, CAT = `${STORAGE}/Projects/cat`, CLIENT = "acode.language.client", HOT = "acode.hot.reload";
/** Each plugin's folder, as its own build script zips it. pack.ts puts them in this page. */
const shelf: Record<string, Record<string, string>> = w.shelf, body = (name: string, text: string) => (/\.png$/.test(name) ? Uint8Array.from(atob(text), (c) => c.charCodeAt(0)) : text);
const about = (id: string) => { const info = JSON.parse(shelf[id]["plugin.json"]); return { ...info, icon: `data:image/png;base64,${shelf[id]["icon.png"]}`, author: info.author.name, author_github: "7HR4IZ3", description: shelf[id]["readme.md"] }; };
const sent = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).buffer;
/* Acode's plugin server. It has three plugins, and hands out their real files. */
shop.answer = async (path) => {
  if (path.startsWith(INSIDE)) { const file = await disk.load(path); return typeof file === "string" ? new TextEncoder().encode(file).buffer : file?.slice().buffer; }
  const [, what, id] = path.match(/^\/?([\w/]*?)(?:\/([\w.]+\.[\w.]+))?(?:\?.*)?$/) ?? [];
  if (what === "status") return { status: "ok" }; if (what === "plugin" && id) { if (!shelf[id] || id === "acode.cat") throw new Error("Not found"); return sent(about(id)); }
  if (what === "plugin/download") { await new Promise((done) => setTimeout(done, 350)); const zip = new JSZip(); for (const [name, text] of Object.entries(shelf[id])) zip.file(name, body(name, text)); return (await zip.generateAsync() as Uint8Array).buffer; }
  const look = decodeURIComponent(path.match(/name=([^&]*)/)?.[1] ?? "").toLowerCase(); return sent([CLIENT, "acode.vim", HOT].map(about).filter((one) => one.name.toLowerCase().includes(look)));
};
const install = (id: string) => Object.entries(shelf[id]).forEach(([name, text]) => disk.put(`${EXTERNAL}/plugins/${id}/${name}`, body(name, text)));

/* Acode shows its messages one after another for three seconds each. Here they are shorter, so that they keep up with a plugin that reloads as you type. */
let toast: any; Object.defineProperty(w, "toast", { configurable: true, get: () => toast, set: (real) => { toast = Object.assign((say: unknown, ms?: number | false, ...rest: unknown[]) => real(say, ms === false ? ms : 900, ...rest), real); } });
/* While the demo is off screen, timers of plugins wait too. */
let resting = false; Demo.on("rest", () => { resting = true; }); Demo.on("wake", () => { resting = false; }); const every = window.setInterval.bind(window); w.setInterval = (fn: () => void, ms: number, ...rest: unknown[]) => every(() => { if (!resting) fn(); }, ms, ...rest);
/* The language client leaves each language to another small plugin. This is the example from its readme. */
addEventListener("plugin.install", ({ detail }: any) => {
  if (detail.name !== "acode-language-client") return; const client = w.acode.require("acode-language-client"), socket = client.getSocketForCommand("typescript-language-server", ["--stdio"]);
  client.registerService("typescript|javascript|tsx|jsx", new client.LanguageClient({ type: "socket", socket }));
  /* The file on screen was opened before there was a service for it, so it is announced again. */
  Object.values(w.lsp.$client.$sessionLanguageProviders).forEach((one: any) => one.$changeMode()); Demo.did("yes");
});
void (async () => {
  const files: Record<string, string> = Object.fromEntries(["main.js", "plugin.json", "readme.md", "hot.reload.json"].map((name) => [name, w.cat[name]])); if (Demo.still) files["main.js"] = files["main.js"].replace("SPEED = 10", "SPEED = 1");
  shelf["acode.cat"] = { ...files, "main.js": `(()=>{${files["main.js"]}\n})();`, "icon.png": w.cat["icon.png"] }; disk.put(`${CAT}/icon.png`, body("icon.png", w.cat["icon.png"]));
  install(HOT); install("acode.cat"); language(); const look = watch(CAT, () => Demo.did("wow")); w.localStorage.sidebarAppsLastSection = "extensions";
  await start({ folder: CAT, name: "cat", files, open: ["plugin.json", "main.js"], settings: { autosave: 500 } });
  look(); const off = w.acode.unmountPlugin.bind(w.acode); w.acode.unmountPlugin = (id: string) => { off(id); if (id === CLIENT) tidy(); };
  /* The language client adds itself to the main page, which this Acode takes down while another page is open. On a phone it would start at the next launch; here it starts as soon as the main page is back. */
  const begin = w.acode.initPlugin.bind(w.acode); w.acode.initPlugin = async (id: string, ...rest: unknown[]) => { if (id !== CLIENT || document.querySelector("#root footer")) return begin(id, ...rest); const wait = every(() => { if (!document.querySelector("#root footer")) return; clearInterval(wait); if (disk.has(`${EXTERNAL}/plugins/${id}/main.js`)) void begin(id, ...rest); }, 60); };
  await document.fonts.load('12px "Roboto Mono"');
  Demo.after(300, () => { if (innerWidth <= 768) w.acode.exec("toggle-sidebar"); (document.querySelector("#sidebar .extensions .list.collapsible .tile, .extensions .tile.light") as HTMLElement | null)?.click(); });
  Demo.after(620, () => Demo.ready());
})();
