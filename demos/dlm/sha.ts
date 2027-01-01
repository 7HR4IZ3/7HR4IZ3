/** node:crypto's createHash, for SHA-256 only. */
const K = new Uint32Array(64); const H = new Uint32Array(8);
for (let n = 2, found = 0; found < 64; n += 1) {
  let prime = true;
  for (let by = 2; by * by <= n; by += 1) if (n % by === 0) { prime = false; break; }
  if (!prime) continue;
  const part = (x: number) => ((x - Math.floor(x)) * 2 ** 32) | 0;
  if (found < 8) H[found] = part(Math.sqrt(n));
  K[found] = part(Math.cbrt(n)); found += 1;
}
export function createHash(name: string) {
  if (name !== "sha256") throw new Error(`Digest method not supported: ${name}`);
  const h = H.slice(); const w = new Int32Array(64); const rest = new Uint8Array(64);
  let held = 0; let total = 0;
  const block = (b: Uint8Array, at: number) => {
    for (let i = 0; i < 16; i += 1, at += 4) w[i] = (b[at] << 24) | (b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3];
    for (let i = 16; i < 64; i += 1) { const x = w[i - 15]; const y = w[i - 2]; w[i] = (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + w[i - 7] + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10)) + w[i - 16]; }
    let a = h[0] | 0, c = h[2] | 0, d = h[3] | 0, e = h[4] | 0, f = h[5] | 0, g = h[6] | 0, z = h[7] | 0, bb = h[1] | 0;
    for (let i = 0; i < 64; i += 1) {
      const one = (z + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const two = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
      z = g; g = f; f = e; e = (d + one) | 0; d = c; c = bb; bb = a; a = (one + two) | 0;
    }
    h[0] += a; h[1] += bb; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += z;
  };
  const self = {
    update(bytes: Uint8Array) {
      total += bytes.length; let at = 0;
      if (held) { while (held < 64 && at < bytes.length) rest[held++] = bytes[at++]; if (held === 64) { block(rest, 0); held = 0; } }
      if (!held) { while (at + 64 <= bytes.length) { block(bytes, at); at += 64; } while (at < bytes.length) rest[held++] = bytes[at++]; }
      return self;
    },
    digest(_: string) {
      const size = total; const end = new Uint8Array(held < 56 ? 64 - held : 128 - held); end[0] = 128;
      const view = new DataView(end.buffer); view.setUint32(end.length - 8, Math.floor(size / 2 ** 29)); view.setUint32(end.length - 4, (size * 8) >>> 0);
      self.update(end);
      return [...h].map((word) => word.toString(16).padStart(8, "0")).join("");
    },
  };
  return self;
}
