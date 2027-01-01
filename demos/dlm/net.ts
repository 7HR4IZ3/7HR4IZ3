/** A made-up file server, and the unix socket between dlm's window and its daemon. Both answer fetch(), as Bun's would. */
import { Demo } from "./demo";
export const MB = 1024 * 1024;
export type Served = { host: string; path: string; name: string; size: number; type: string; ranges: boolean; sha: string; seed: number };
export const served: Served[] = [
  { host: "files.example", path: "/maps/", name: "harbour-tiles.tar", size: 40 * MB, type: "application/x-tar", ranges: true, sha: "cda35a532db112d0a71ec9504fb9c4cf2f34ffb139ed3eebdd5c5825bf8f2299", seed: 11 },
  { host: "files.example", path: "/audio/", name: "drum-kit.zip", size: 14 * MB, type: "application/zip", ranges: true, sha: "425f6b3a74f3a3c694484a4bad5326f3911ee658f713d3c45e8f0b4cb579bb8e", seed: 23 },
  { host: "mirror.example", path: "/video/", name: "sunrise-4k.mp4", size: 36 * MB, type: "video/mp4", ranges: true, sha: "089d80fbce9a8b8b3997d72faed1f3f3436f1e51a91d61fb8bfd02b4bb61ff3f", seed: 37 },
  { host: "mirror.example", path: "/docs/", name: "field-notes.pdf", size: 5 * MB + 84211, type: "application/pdf", ranges: true, sha: "ae9de42f683b429d8262bf3ac4ff7bb51f4f95da13c580e96c19976aabdcda4e", seed: 41 },
];
export const address = (file: Served) => `https://${file.host}${file.path}${file.name}`;

const words = 16384;
const base = new Uint32Array(words);
for (let at = 0, s = 2463534242; at < words; at += 1) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; base[at] = s; }
/** The bytes of a file from one place to another. They are made as they are asked for, and are always the same. */
export function bytes(file: Served, from: number, to: number) {
  const out = new Uint8Array(to - from); const size = words * 4;
  for (let block = Math.floor(from / size); block * size < to; block += 1) {
    const mix = Math.imul(block + 1, 2654435761) ^ Math.imul(file.seed, 1597334677);
    const made = new Uint32Array(words);
    for (let at = 0; at < words; at += 1) made[at] = base[at] ^ mix;
    const start = Math.max(from, block * size); const end = Math.min(to, (block + 1) * size);
    out.set(new Uint8Array(made.buffer).subarray(start - block * size, end - block * size), start - from);
  }
  return out;
}

export type Wire = { file: Served; id: number; range: string; from: number; to: number; at: number; cut: () => void };
export const net = { wires: [] as Wire[], /** Bytes a second on each connection. */ speed: 520 * 1024, changed: () => {}, socket: null as null | ((request: Request) => Promise<Response> | Response) };
const wait = (ms: number) => new Promise<void>((done) => { Demo.after(ms, done); });
let last = 0;

export async function fetch(input: string | URL, init: RequestInit & { unix?: string } = {}): Promise<Response> {
  if (init.unix) { const { unix, ...rest } = init; return net.socket!(new Request(String(input), rest)); }
  await wait(120 + Math.random() * 120);
  init.signal?.throwIfAborted();
  const url = new URL(String(input)); const file = served.find((one) => one.host === url.host && one.path + one.name === url.pathname);
  if (!served.some((one) => one.host === url.host)) throw new TypeError("ConnectionRefused: Unable to connect. Is the computer able to access the url?");
  if (!file) return new Response("Not found", { status: 404 });
  const headers: Record<string, string> = { "content-type": file.type, etag: `"${file.sha.slice(0, 12)}"`, ...(file.ranges ? { "accept-ranges": "bytes" } : {}) };
  const asked = file.ranges ? /^bytes=(\d+)-(\d*)$/.exec(new Headers(init.headers).get("range") ?? "") : null;
  const from = asked ? Number(asked[1]) : 0; const to = asked?.[2] ? Number(asked[2]) : file.size - 1;
  headers["content-length"] = String(to - from + 1);
  if (asked) headers["content-range"] = `bytes ${from}-${to}/${file.size}`;
  if (init.method === "HEAD") return new Response(null, { headers });
  const pace = 0.72 + Math.random() * 0.56; const part = 128 * 1024; let stop = () => {};
  const wire: Wire = { file, id: (last += 1), range: asked ? `${from}-${to}` : "", from, to, at: from, cut: () => {} };
  const over = () => { stop(); init.signal?.removeEventListener("abort", aborted); net.wires = net.wires.filter((one) => one !== wire); net.changed(); };
  let aborted = () => {};
  const body = new ReadableStream<Uint8Array>({
    start(control) {
      aborted = () => { over(); control.error(init.signal!.reason); };
      init.signal?.addEventListener("abort", aborted);
      // The words Bun uses for a connection that drops.
      wire.cut = () => { over(); control.error(Object.assign(new TypeError("ECONNRESET: The socket connection was closed unexpectedly. For more information, pass `verbose: true` in the second argument to fetch()"), { code: "ECONNRESET" })); };
      let due = 0;
      stop = Demo.every(60, () => {
        if ((control.desiredSize ?? 0) <= 0) return;
        due += net.speed * pace * 0.06 * (0.7 + Math.random() * 0.6);
        if (due < part && wire.at + due <= to) return;
        const end = Math.min(to + 1, wire.at + part); due = 0;
        control.enqueue(bytes(file, wire.at, end)); wire.at = end;
        if (end > to) { over(); control.close(); }
      });
    },
    cancel() { over(); },
  }, { highWaterMark: 2 });
  net.wires.push(wire); net.changed();
  return new Response(body, { status: asked ? 206 : 200, headers });
}
