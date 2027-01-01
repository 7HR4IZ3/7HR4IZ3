/** What Capacitor gives the app on an Android phone: files, web requests and dialogs. Here the files are in memory, and the web is one made-up site. */
// @ts-nocheck
import { comics } from "./comics";
declare const Demo: { place: string; still: boolean; after(ms: number, fn: () => void): void; did(mood?: string): void };
const SITE = "https://panelhouse.example";
/** Pages are drawn when they are first asked for. */
const drawn = new Map(); const picture = (slug, n) => { const key = `${slug}/${n}`; if (!drawn.has(key)) drawn.set(key, new Blob([comics.find((c) => c.slug === slug).pages[n - 1]()], { type: "image/svg+xml" })); return drawn.get(key); };
export const site = comics.map((c) => ({ ...c, url: `${SITE}/${c.slug}`, title: `${c.series}, ${c.chapter}`, cover: () => address(`${SITE}/pages/${c.slug}/1.jpg`) }));
const shown = new Map();
/** Where a picture on the made-up site really is. */
export function address(src) { const m = String(src ?? "").match(/^https:\/\/panelhouse\.example\/pages\/([\w-]+)\/(\d+)\.jpg$/); if (!m) return src; if (!shown.has(src)) shown.set(src, URL.createObjectURL(picture(m[1], +m[2]))); return shown.get(src); }
const html = (c) => `<!doctype html><title>${c.title}</title><div id="main"><article><h1 class="entry-title">${c.series.replace("&", "&amp;")}, ${c.chapter}</h1><div class="entry-content">${c.pages.map((_, i) => `<p><img src="/pages/${c.slug}/${i + 1}.jpg"></p>`).join("")}</div></article></div>`;
/** The made-up page as a browser would show it. */
export const page = (url) => { const c = site.find((one) => one.url === String(url ?? "").replace(/\/$/, "")); return c ? `<!doctype html><style>body{margin:0;font:16px Georgia,serif;background:#fffdf7;color:#222}header{background:#e5484d;color:#fff;padding:12px 16px;font:700 17px system-ui}h1{font-size:24px;padding:0 16px}img{display:block;width:100%}p{margin:0 16px 12px}</style><header>Panelhouse</header>${html(c).replace(/src="\/pages\/[\w-]+\/(\d+)\.jpg"/g, (_, n) => `alt="Page ${n}" src="data:image/svg+xml,${encodeURIComponent(c.pages[n - 1]())}"`)}` : ""; };
const wait = (ms) => new Promise((done) => Demo.after(ms, done));
export const CapacitorHttp = { async get({ url }) { await wait(Demo.still ? 30 : 420); const c = site.find((one) => one.url === url.replace(/\/$/, "")); return { data: c ? html(c) : "<!doctype html><title>Not found</title><h1 class='entry-title'></h1>" }; } };

/* files */
const ROOT = "file:///storage/emulated/0/", disk = new Map();
const plain = (path) => decodeURIComponent(path.replace(ROOT, "")).replace(/\/$/, "");
const uri = (path) => ROOT + path.split("/").map(encodeURIComponent).join("/");
const folder = (path) => { const parts = path.split("/"); for (let i = 1; i <= parts.length; i++) { const p = parts.slice(0, i).join("/"); if (!disk.has(p)) disk.set(p, null); } };
const inside = (path) => [...disk.keys()].filter((p) => p.startsWith(`${path}/`) && !p.slice(path.length + 1).includes("/"));
const keep = (c) => { const at = `Manga/${c.series}/${c.chapter}`; folder(at); c.pages.forEach((_, i) => disk.set(`${at}/${i + 1}.jpg`, picture(c.slug, i + 1))); };
site.slice(0, 2).forEach(keep);
export const has = (c) => disk.has(`Manga/${c.series}/${c.chapter}`);
export const Directory = { ExternalStorage: "EXTERNAL_STORAGE", Data: "DATA" }, Encoding = { UTF8: "utf8" };
export const Filesystem = {
  checkPermissions: async () => ({ publicStorage: "granted" }), requestPermissions: async () => ({ publicStorage: "granted" }),
  async stat({ path }) { const p = plain(path); if (!disk.has(p)) throw new Error("File does not exist"); return { type: disk.get(p) === null ? "directory" : "file", uri: uri(p) }; },
  async mkdir({ path }) { folder(plain(path)); },
  async readdir({ path }) { return { files: inside(plain(path)).map((p) => ({ name: p.split("/").pop(), type: disk.get(p) === null ? "directory" : "file", uri: uri(p) })) }; },
  async readFile({ path }) { let p = plain(path); while (disk.has(p) && disk.get(p) === null) p = inside(p)[0]; if (!disk.has(p)) throw new Error("File does not exist"); return { data: disk.get(p) }; },
  async writeFile({ path, data }) { disk.set(path, data); },
  async rmdir({ path }) { const p = plain(path); for (const k of [...disk.keys()]) if (k === p || k.startsWith(`${p}/`)) disk.delete(k); const up = p.split("/").slice(0, -1).join("/"); if (!inside(up).length) disk.delete(up); },
  async downloadFile({ url, path }) { await wait(Demo.still ? 60 : 520); const m = url.match(/pages\/([\w-]+)\/(\d+)\.jpg$/); folder(path.split("/").slice(0, -1).join("/")); disk.set(path, picture(m[1], +m[2])); arrived(url); return { path: uri(path) }; },
};
const ears = []; export const onArrive = (fn) => ears.push(fn); const arrived = (url) => ears.forEach((fn) => fn(url));
export const App = { addListener: () => undefined };

/* Android's own dialog */
function ask(title, message, buttons) {
  return new Promise((done) => {
    const back = document.activeElement, shade = document.createElement("div"); shade.className = "android"; shade.innerHTML = `<div role="alertdialog" aria-modal="true" aria-labelledby="at" aria-describedby="am"><h2 id="at"></h2><p id="am"></p><div></div></div>`;
    shade.querySelector("h2").textContent = title; shade.querySelector("p").textContent = message;
    const end = (v) => { removeEventListener("keydown", keys, true); shade.remove(); back?.focus?.(); done(v); };
    const keys = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); end(false); } if (e.key === "Tab") { const all = [...shade.querySelectorAll("button")], at = all.indexOf(document.activeElement); e.preventDefault(); all[(at + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus(); } };
    buttons.forEach(([label, value]) => { const b = document.createElement("button"); b.textContent = label; b.onclick = () => end(value); shade.querySelector("[role] > div").append(b); });
    document.querySelector("#phone").append(shade); addEventListener("keydown", keys, true); shade.querySelector("button:last-child").focus({ preventScroll: true });
  });
}
export const Dialog = { confirm: async ({ title, message }) => ({ value: await ask(title, message, [["Cancel", false], ["OK", true]]) }), alert: async ({ title, message }) => { Demo.did("wow"); await ask(title, message, [["OK", true]]); } };
