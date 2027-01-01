/** jszip, for the calls Acode and Hot Reload make. Writes plain stored zips, and reads stored and deflated ones with the browser's own unpacker. */
type Data = string | ArrayBuffer | Uint8Array;
const raw = (data: Data) => (typeof data === "string" ? new TextEncoder().encode(data) : data instanceof Uint8Array ? data : new Uint8Array(data));
const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (data: Uint8Array) => { let c = ~0; for (const one of data) c = table[(c ^ one) & 255] ^ (c >>> 8); return ~c >>> 0; };
export const base64 = (data: Uint8Array) => { let text = ""; for (let at = 0; at < data.length; at += 8192) text += String.fromCharCode(...data.subarray(at, at + 8192)); return btoa(text); };
class Entry { dir: boolean; constructor(public name: string, private read: () => Promise<Uint8Array>) { this.dir = name.endsWith("/"); } async async(kind: string): Promise<any> { const data = await this.read(); return /^(text|string)$/.test(kind) ? new TextDecoder().decode(data) : kind === "uint8array" ? data : data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength); } }
export default class JSZip {
  files: Record<string, Entry> = {}; private parts: [string, Uint8Array][] = [];
  file(name: string, data: Data) { const body = raw(data); this.parts.push([name, body]); this.files[name] = new Entry(name, async () => body); return this; }
  async loadAsync(data: Data, { base64: packed = false } = {}) {
    const zip = packed ? Uint8Array.from(atob(data as string), (c) => c.charCodeAt(0)) : raw(data), look = new DataView(zip.buffer, zip.byteOffset, zip.byteLength); let end = zip.length - 22; while (end >= 0 && look.getUint32(end, true) !== 0x06054b50) end--; if (end < 0) throw new Error("Can't find end of central directory : is this a zip file ?");
    for (let at = look.getUint32(end + 16, true), left = look.getUint16(end + 10, true); left--;) { const way = look.getUint16(at + 10, true), size = look.getUint32(at + 20, true), long = look.getUint16(at + 28, true), from = look.getUint32(at + 42, true), name = new TextDecoder().decode(zip.subarray(at + 46, at + 46 + long)); at += 46 + long + look.getUint16(at + 30, true) + look.getUint16(at + 32, true); const start = from + 30 + look.getUint16(from + 26, true) + look.getUint16(from + 28, true), body = zip.subarray(start, start + size); this.files[name] = new Entry(name, async () => (way ? new Uint8Array(await new Response(new Blob([body as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()) : body)); } return this;
  }
  async generateAsync({ type = "uint8array" } = {}) {
    const text = new TextEncoder(), out: Uint8Array[] = [], list: Uint8Array[] = []; let at = 0; const put = (into: Uint8Array[], size: number, fields: [number, number, number][], ...rest: Uint8Array[]) => { const head = new DataView(new ArrayBuffer(size)); for (const [spot, wide, value] of fields) wide === 4 ? head.setUint32(spot, value, true) : head.setUint16(spot, value, true); into.push(new Uint8Array(head.buffer), ...rest); return size + rest.reduce((sum, one) => sum + one.length, 0); };
    for (const [name, body] of this.parts) { const title = text.encode(name), sum = crc(body), from = at; at += put(out, 30, [[0, 4, 0x04034b50], [4, 2, 20], [14, 4, sum], [18, 4, body.length], [22, 4, body.length], [26, 2, title.length]], title, body); put(list, 46, [[0, 4, 0x02014b50], [4, 2, 20], [6, 2, 20], [16, 4, sum], [20, 4, body.length], [24, 4, body.length], [28, 2, title.length], [42, 4, from]], title); }
    const size = list.reduce((sum, one) => sum + one.length, 0); put(list, 22, [[0, 4, 0x06054b50], [8, 2, this.parts.length], [10, 2, this.parts.length], [12, 4, size], [16, 4, at]]); const whole = new Uint8Array(await new Blob([...out, ...list] as BlobPart[]).arrayBuffer()); return type === "base64" ? base64(whole) : whole;
  }
}
