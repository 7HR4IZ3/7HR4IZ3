/** The one made-up disk that the explorer, the editor, the terminal and the server all share. */
import { files } from "./harbour";
export const HOME = "/root", WORK = `${HOME}/workspace`, PROJECT = `${WORK}/harbour`;
type Item = { text: string | null; at: number };
const items = new Map<string, Item>(), ears: ((path: string) => void)[] = [], began = Date.now();
export const up = (path: string) => path.replace(/\/[^/]*$/, "") || "/";
export const base = (path: string) => path.split("/").pop()!;
export function resolvePath(cwd: string, path: string) { const parts: string[] = []; for (const part of (path.startsWith("/") ? path : `${cwd}/${path}`).split("/")) { if (part === "..") parts.pop(); else if (part && part !== ".") parts.push(part); } return `/${parts.join("/")}`; }
for (const dir of ["/", "/etc", "/tmp", "/home", HOME, WORK, PROJECT, `${PROJECT}/public`]) items.set(dir, { text: null, at: began });
items.set("/etc/hostname", { text: "localhost\n", at: began }); items.set("/etc/alpine-release", { text: "3.21.0\n", at: began });
for (const [name, text] of Object.entries(files)) items.set(`${PROJECT}/${name}`, { text, at: began });
const told = (path: string) => ears.forEach((fn) => fn(path));
export const disk = {
  has: (path: string) => items.has(path), isDir: (path: string) => items.get(path)?.text === null, read: (path: string) => items.get(path)?.text ?? null, when: (path: string) => items.get(path)?.at ?? began,
  list: (dir: string) => [...items.keys()].filter((path) => path !== "/" && up(path) === dir).map(base).sort((a, b) => (a < b ? -1 : 1)), under: (dir: string) => [...items.keys()].filter((path) => path.startsWith(`${dir}/`)).sort(),
  write(path: string, text: string) { items.set(path, { text, at: Date.now() }); told(path); }, mkdir(path: string) { items.set(path, { text: null, at: Date.now() }); told(path); },
  remove(path: string) { [path, ...this.under(path)].forEach((one) => items.delete(one)); told(path); }, move(from: string, to: string) { for (const one of [from, ...this.under(from)]) { const item = items.get(one)!; items.delete(one); items.set(to + one.slice(from.length), item); } told(from); told(to); },
  on(fn: (path: string) => void) { ears.push(fn); return () => { ears.splice(ears.indexOf(fn), 1); }; },
};
/** Git, as far as the Source Control view and a few commands need it: the last commit, and a list of the ones made. */
export type Change = { path: string; name: string; kind: "M" | "U" | "D" };
const kept = new Map<string, string>(); export const log: { id: string; say: string; at: number }[] = [];
const names = () => disk.under(PROJECT).filter((path) => !disk.isDir(path));
export const git = {
  was: (path: string) => kept.get(path) ?? null,
  changes(): Change[] { const all = new Set([...kept.keys(), ...names()]), out: Change[] = []; for (const path of [...all].sort()) { const old = kept.get(path), now = disk.read(path); if (old !== now || (old === undefined && now !== null)) out.push({ path, name: path.slice(PROJECT.length + 1), kind: now === null ? "D" : old === undefined ? "U" : "M" }); } return out; },
  commit(say: string) { kept.clear(); for (const path of names()) kept.set(path, disk.read(path)!); let id = 7; for (const c of say + log.length) id = (id * 31 + c.charCodeAt(0)) >>> 0; log.unshift({ id: id.toString(16).padStart(7, "0").slice(0, 7), say, at: Date.now() }); told(PROJECT); },
};
git.commit("Paper boats");
/** Which lines differ: every line of the new text and the old ones it lost, in reading order. */
export function diff(before: string, after: string) {
  const a = before.split("\n"), b = after.split("\n"), rows = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1)); for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) rows[i][j] = a[i] === b[j] ? rows[i + 1][j + 1] + 1 : Math.max(rows[i + 1][j], rows[i][j + 1]);
  const out: { kind: " " | "-" | "+"; text: string; row: number }[] = []; let i = 0, j = 0; while (i < a.length || j < b.length) { if (i < a.length && j < b.length && a[i] === b[j]) { out.push({ kind: " ", text: b[j], row: j }); i++; j++; } else if (i < a.length && (j >= b.length || rows[i + 1][j] >= rows[i][j + 1])) { out.push({ kind: "-", text: a[i], row: j }); i++; } else { out.push({ kind: "+", text: b[j], row: j }); j++; } } return out;
}
