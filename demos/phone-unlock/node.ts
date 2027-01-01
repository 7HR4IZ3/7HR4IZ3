/** Just enough of Node for the project's own server.js, lib.js and cli.js to run here unchanged: files in memory, a server that answers the phone in the next drawing, and the commands lib.js asks the system to run. */
import { Demo } from "./demo";
import { sha256 } from "./sha";

const encode = (text: string) => new TextEncoder().encode(text);
export class Bytes extends Uint8Array {
  static from(value: any, kind?: any): any {
    if (typeof value !== "string") return new Bytes(value);
    if (kind === "hex") return new Bytes((value.match(/../g) ?? []).map((two) => parseInt(two, 16)));
    if (kind === "base64url" || kind === "base64") return new Bytes([...atob(value.replace(/-/g, "+").replace(/_/g, "/"))].map((c) => c.charCodeAt(0)));
    return new Bytes(encode(value));
  }
  static concat(parts: Uint8Array[]) { const all = new Bytes(parts.reduce((n, part) => n + part.length, 0)); let at = 0; for (const part of parts) { all.set(part, at); at += part.length; } return all; }
  toString(kind = "utf8") {
    if (kind === "hex") return [...this].map((b) => b.toString(16).padStart(2, "0")).join("");
    if (kind === "base64url") return btoa(String.fromCharCode(...this)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return new TextDecoder().decode(this);
  }
}

// --- files
export const files = new Map<string, string>(); const watchers: ((what: string, name: string) => void)[] = [];
const gone = (path: string) => Object.assign(new Error(`ENOENT: no such file or directory, open '${path}'`), { code: "ENOENT" });
const changed = (path: string) => Demo.after(0, () => watchers.forEach((fn) => fn("change", path.split("/").pop()!)));
const fs = {
  readFileSync(path: any) { const at = String(path.pathname ?? path); if (!files.has(at)) throw gone(at); return files.get(at)!; },
  writeFileSync(path: string, text: string) { files.set(path, text); },
  renameSync(from: string, to: string) { files.set(to, files.get(from)!); files.delete(from); changed(to); },
  rmSync(path: string) { if (files.delete(path)) changed(path); },
  mkdirSync() {}, chmodSync() {}, watch(_: string, fn: (what: string, name: string) => void) { watchers.push(fn); },
};

// --- what the laptop itself answers; filled in by laptop.ts
export const system: { run: (command: string, args: string[]) => Promise<string>; print: (text: string) => void; watchUsb: (id: string, certificate: string, say: (line: string) => void) => () => void } = { run: async () => "", print() {}, watchUsb: () => () => {} };

// --- HTTP
export interface Ask { method: string; path: string; headers?: Record<string, string>; body?: string }
export interface Answer { status: number; body: string; headers: Record<string, string> }
const ports = new Map<number, (req: any, res: any) => void>();
export const request = (port: number, ask: Ask) => new Promise<Answer>((done, fail) => {
  const serve = ports.get(port); if (!serve) return fail(new Error("ECONNREFUSED"));
  let status = 200, headers = {};
  serve({ method: ask.method, url: ask.path, headers: ask.headers ?? {}, async *[Symbol.asyncIterator]() { if (ask.body) yield Bytes.from(ask.body); } },
    { writeHead(code: number, head: Record<string, string>) { status = code; headers = head; }, end(body: any) { done({ status, headers, body: String(body ?? "") }); } });
});

// --- the modules the project imports
const execFile = (command: string, args: string[]) => system.run(command, args).then((stdout) => ({ stdout }));
export const modules: Record<string, any> = {
  "node:fs": fs,
  "node:os": { homedir: () => "/home/you", hostname: () => "laptop" },
  "node:path": { join: (...parts: string[]) => parts.join("/").replace(/\/+/g, "/") },
  "node:url": { fileURLToPath: (url: URL) => url.pathname },
  "node:util": { promisify: (fn: any) => fn },
  "node:http": { createServer: (...given: any[]) => ({ listen(port: number, _: string, up: () => void) { ports.set(port, given.pop()); up(); }, on() {} }) },
  "node:readline": { createInterface: ({ input }: any) => ({ on: (_: string, fn: (line: string) => void) => input.push(fn) }) },
  "node:crypto": {
    createHash: () => { const parts: Uint8Array[] = []; const hash = { update(data: any) { parts.push(typeof data === "string" ? encode(data) : data); return hash; }, digest: (kind: string) => new Bytes(sha256(Bytes.concat(parts))).toString(kind) }; return hash; },
    randomBytes: (n: number) => crypto.getRandomValues(new Bytes(n)),
    timingSafeEqual: (a: Uint8Array, b: Uint8Array) => { if (a.length !== b.length) throw new RangeError("Input buffers must have the same byte length"); let off = 0; for (let i = 0; i < a.length; i++) off |= a[i]! ^ b[i]!; return off === 0; },
  },
  "node:child_process": {
    execFile,
    spawnSync: (_: string, args: string[]) => system.print(args.at(-1)!),
    spawn: (_: string, args: string[]) => { const ears: ((line: string) => void)[] = []; const stop = system.watchUsb(args[3]!, args[4]!, (line) => ears.forEach((fn) => fn(line))); return { stdout: ears, on() {}, kill: stop }; },
  },
};

/** Runs one of the project's files as it is: its imports come from the list above, and what it exports is handed back. */
const Later = Object.getPrototypeOf(async () => {}).constructor as new (...args: string[]) => (...args: any[]) => Promise<any>;
export function load(name: string, text: string, given: { process?: any; console?: any } = {}) {
  const names: string[] = [];
  const body = text.replace(/^#!.*\n/, "").replace(/import\s*(\{[^}]+\})\s*from\s*'([^']+)';/g, "const $1 = need('$2');").replace(/^export ((?:async )?(?:const|function|class)) (\w+)/gm, (_, what, one) => { names.push(one); return `${what} ${one}`; }).replaceAll("import.meta.url", `'file:///app/${name}'`);
  return new Later("need", "process", "console", "Buffer", "setTimeout", `${body}\nreturn { ${names.join(", ")} };`)((one: string) => modules[one], { env: {}, pid: 1, argv: [], ...given.process }, given.console ?? console, Bytes, (fn: () => void, ms: number) => Demo.after(ms, fn));
}
