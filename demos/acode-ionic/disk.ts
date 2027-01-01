/** The phone's storage, kept in memory: the same calls as @capacitor/filesystem, answering the way Acode's file code reads them. */
export const DATA = "file:///data/user/0/com.foxdebug.acodeionic/files", CACHE = "file:///data/user/0/com.foxdebug.acodeionic/cache", EXTERNAL = "file:///storage/emulated/0/Android/data/com.foxdebug.acodeionic/files", STORAGE = "file:///storage/emulated/0";
/** Where the phone serves its own files to the page. */
export const INSIDE = "https://localhost/_capacitor_file_";
type Body = string | Uint8Array;
type Item = { body: Body | null; at: number; later?: () => Promise<Body> };
const items = new Map<string, Item>(), ears = new Set<(path: string) => void>(), links = new Map<string, string>();
const clean = (path: string) => { let text = String(path).replace(/^https:\/\/localhost\/_capacitor_file_/, "file://").replace(/([^/:])\/+/g, "$1/").replace(/\/$/, ""); try { text = decodeURI(text); } catch { /* a name with a % in it */ } return text; };
export const up = (path: string) => path.replace(/\/[^/]*$/, ""), base = (path: string) => path.split("/").pop()!;
const told = (path: string) => { const old = links.get(path); if (old) { URL.revokeObjectURL(old); links.delete(path); } ears.forEach((fn) => fn(path)); };
const bytes = (body: Body) => (typeof body === "string" ? new TextEncoder().encode(body) : body), text = (body: Body) => (typeof body === "string" ? body : new TextDecoder().decode(body));
const gone = (path: string) => Object.assign(new Error(`File does not exist: ${base(path)}`), { code: "OS-PLUG-FILE-0008" });
const made = (path: string) => { const parts: string[] = []; for (let at = path; at && at !== "file://" && !items.has(at); at = up(at)) parts.unshift(at); parts.forEach((one) => items.set(one, { body: null, at: Date.now() })); };
export const disk = {
  has: (path: string) => items.has(clean(path)), isDir: (path: string) => items.get(clean(path))?.body === null && !items.get(clean(path))?.later,
  put(path: string, body: Body) { path = clean(path); made(up(path)); items.set(path, { body, at: Date.now() }); told(path); },
  /** A big file that is only fetched if something asks for it. */
  promise(path: string, later: () => Promise<Body>) { path = clean(path); made(up(path)); items.set(path, { body: null, at: Date.now(), later }); },
  folder(path: string) { made(clean(path)); },
  async load(path: string) { const item = items.get(clean(path)); if (item?.later) { item.body = await item.later(); item.later = undefined; } return item?.body ?? null; },
  text(path: string) { const body = items.get(clean(path))?.body; return body == null ? null : text(body); },
  list: (dir: string) => { dir = clean(dir); return [...items.keys()].filter((path) => up(path) === dir).sort(); },
  under: (dir: string) => { dir = clean(dir); return [...items.keys()].filter((path) => path.startsWith(`${dir}/`)).sort(); },
  on(fn: (path: string) => void) { ears.add(fn); return () => ears.delete(fn); },
};
const kinds: Record<string, string> = { js: "text/javascript", css: "text/css", svg: "image/svg+xml", png: "image/png", ico: "image/x-icon", html: "text/html" };
const open = (path: string, body: Body) => { let url = links.get(path); if (!url) { url = URL.createObjectURL(new Blob([body as BlobPart], { type: kinds[base(path).split(".").pop()!] ?? "application/octet-stream" })); links.set(path, url); } return url; };
/** An address on the phone, as one this browser can open. Anything else is left as it is. */
export function link(url: string): string | Promise<string> { if (!String(url).startsWith(INSIDE)) return url; const path = clean(url), item = items.get(path); if (!item) return url; if (item.later) return disk.load(path).then((body) => open(path, body!)); return item.body === null ? url : open(path, item.body); }
/** The same, inside a stylesheet. */
export const linkAll = (css: string) => css.replace(/url\((["']?)(https:\/\/localhost\/_capacitor_file_[^"')]+)\1\)/g, (all, _, url) => { const to = link(url); return typeof to === "string" ? `url("${to}")` : all; });

const stat = (path: string) => { const item = items.get(path); if (!item) throw gone(path); const folder = item.body === null && !item.later, size = item.body ? bytes(item.body).length : 0; return { name: base(path), uri: path, url: path, type: folder ? "directory" : "file", isDirectory: folder, isFile: !folder, size, length: size, mtime: item.at, ctime: item.at, modifiedDate: item.at, canRead: true, canWrite: true, exists: true }; };
const copy = (from: string, to: string) => { if (disk.isDir(to)) to = `${to}/${base(from)}`; if (from !== to) for (const path of [from, ...disk.under(from)]) { const item = items.get(path)!; items.set(to + path.slice(from.length), { ...item, at: Date.now() }); } told(to); return to; };
const drop = (path: string) => { if (!items.has(path)) throw gone(path); [path, ...disk.under(path)].forEach((one) => items.delete(one)); told(path); };
export const Directory = { Data: DATA, Cache: CACHE, External: EXTERNAL, ExternalStorage: STORAGE }, Encoding = { UTF8: "utf8" };
export const Filesystem = {
  getUri: async ({ path, directory }: any) => ({ uri: directory + (path ? `/${path}` : "") }),
  readdir: async ({ path }: any) => { path = clean(path); if (!disk.isDir(path)) throw gone(path); return disk.list(path).map(stat); },
  readFile: async ({ path, encoding }: any) => { path = clean(path); if (!disk.has(path) || disk.isDir(path)) throw gone(path); const body = (await disk.load(path)) ?? ""; if (encoding === "json") return { data: JSON.parse(text(body)) }; if (encoding) return { data: text(body) }; const all = bytes(body); return { data: all.buffer.slice(all.byteOffset, all.byteOffset + all.byteLength) }; },
  writeFile: async ({ path, data }: any) => { path = clean(path); if (disk.isDir(path)) throw new Error("That is a folder"); disk.put(path, data instanceof ArrayBuffer ? new Uint8Array(data) : data instanceof Uint8Array ? data : String(data)); return path; },
  mkdir: async ({ path }: any) => { path = clean(path); made(path); told(path); return path; },
  deleteFile: async ({ path }: any) => drop(clean(path)), delete: async ({ path }: any) => drop(clean(path)), rmdir: async ({ path }: any) => drop(clean(path)),
  copy: async ({ from, to }: any) => copy(clean(from), clean(to)), stat: async ({ path }: any) => stat(clean(path)),
  rename: async ({ from, to }: any) => { from = clean(from); to = clean(to); if (items.has(to)) throw new Error("File already exists"); copy(from, to); drop(from); return to; },
};
