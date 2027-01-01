/** SHA-256 that answers at once, as Node's createHash does (the browser's own only answers later). */
const K = new Uint32Array(64), H = new Uint32Array(8);
{ let n = 0; for (let i = 2; n < 64; i++) { let prime = true; for (let j = 2; j * j <= i; j++) if (i % j === 0) { prime = false; break; } if (!prime) continue; if (n < 8) H[n] = (i ** 0.5 % 1) * 2 ** 32; K[n++] = (i ** (1 / 3) % 1) * 2 ** 32; } }
export function sha256(data: Uint8Array): Uint8Array {
  const size = ((data.length + 72) >> 6) << 6; const all = new Uint8Array(size); all.set(data); all[data.length] = 0x80;
  const view = new DataView(all.buffer); view.setUint32(size - 8, Math.floor(data.length / 2 ** 29)); view.setUint32(size - 4, data.length << 3);
  const s = Uint32Array.from(H), w = new Uint32Array(64); const r = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let at = 0; at < size; at += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(at + i * 4);
    for (let i = 16; i < 64; i++) { const a = w[i - 15]!, b = w[i - 2]!; w[i] = (r(b, 17) ^ r(b, 19) ^ (b >>> 10)) + w[i - 7]! + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + w[i - 16]!; }
    let [a, b, c, d, e, f, g, h] = s as unknown as [number, number, number, number, number, number, number, number];
    for (let i = 0; i < 64; i++) { const t = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i]! + w[i]!) | 0, u = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0; h = g; g = f; f = e; e = (d + t) | 0; d = c; c = b; b = a; a = (t + u) | 0; }
    [a, b, c, d, e, f, g, h].forEach((v, i) => { s[i] = s[i]! + v; });
  }
  const out = new Uint8Array(32), o = new DataView(out.buffer); s.forEach((v, i) => o.setUint32(i * 4, v)); return out;
}
