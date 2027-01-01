/** Stands in for node:fs: files as bytes in memory. */
import { Demo } from "./demo";
type File = { bytes: Uint8Array; size: number; gone?: boolean };
const files = new Map<string, File>();
const folders = new Set<string>(["/home/you/Downloads"]);
export const disk = { files, /** Told about every write, so the page can show where the bytes land. */ wrote: (_path: string, _at: number, _length: number) => {}, cleared: (_path: string) => {} };
const missing = (path: string) => Object.assign(new Error(`ENOENT: no such file or directory, open '${path}'`), { code: "ENOENT" });
const find = (path: string) => { const file = files.get(path); if (!file) throw missing(path); return file; };
const grow = (file: File, size: number) => { if (size > file.bytes.length) { const next = new Uint8Array(Math.max(size, file.bytes.length * 2)); next.set(file.bytes.subarray(0, file.size)); file.bytes = next; } if (size > file.size) file.size = size; };

export const constants = { F_OK: 0 };
export const existsSync = (path: string) => files.has(path) || folders.has(path);
export const mkdirSync = (path: string, _options?: unknown) => { folders.add(path); };
export const chmodSync = (_path: string, _mode: number) => {};
export const rmSync = (path: string, _options?: unknown) => { files.delete(path); };
export const writeFileSync = (path: string, text: string, _options?: unknown) => { const bytes = new TextEncoder().encode(text); files.set(path, { bytes, size: bytes.length }); };
export const appendFileSync = (path: string, text: string, _encoding?: string) => { if (path.endsWith("daemon.log")) return; writeFileSync(path, (files.has(path) ? readFileSync(path, "utf8") : "") + text); };
export const readFileSync = (path: string, _encoding: string) => { const file = find(path); return new TextDecoder().decode(file.bytes.subarray(0, file.size)); };
export const rm = async (path: string, _options?: unknown) => { rmSync(path); disk.cleared(path); };
export const promises = {
  rm,
  mkdir: async (path: string, _options?: unknown) => { folders.add(path); },
  chmod: async (_path: string, _mode: number) => {},
  access: async (path: string, _mode?: number) => { if (!existsSync(path)) throw missing(path); },
  rename: async (from: string, to: string) => { files.set(to, find(from)); files.delete(from); },
  open: async (path: string, flags: string) => {
    if (flags === "w+" || (flags === "a+" && !files.has(path))) { files.set(path, { bytes: new Uint8Array(0), size: 0 }); disk.cleared(path); }
    const file = find(path);
    return {
      truncate: async (size: number) => { file.bytes = new Uint8Array(size); file.size = size; },
      write: async (bytes: Uint8Array, offset: number, length: number, position: number) => { const at = flags === "a+" ? file.size : position; grow(file, at + length); file.bytes.set(bytes.subarray(offset, offset + length), at); disk.wrote(path, at, length); return { bytesWritten: length }; },
      close: async () => {},
    };
  },
};
/** Read in parts with a breath between them, so a large file doesn't hold up the page. */
export async function* createReadStream(path: string) {
  const file = find(path); const part = 2 * 1024 * 1024;
  for (let at = 0; at < file.size; at += part) { await new Promise<void>((done) => { Demo.after(0, done); }); yield file.bytes.subarray(at, Math.min(file.size, at + part)); }
}
