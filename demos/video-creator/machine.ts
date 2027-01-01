/** Node's file, path and hashing calls, answered in memory so the project's editor runs in a page. */
const files = new Map<string, string>();
export const mkdir = async () => undefined;
export const writeFile = async (name: string, text: string) => { files.set(name, text); };
export const readFile = async (name: string) => { if (!files.has(name)) throw Object.assign(new Error("no such file"), { code: "ENOENT" }); return files.get(name)!; };
export const rename = async (from: string, to: string) => { files.set(to, files.get(from)!); files.delete(from); };
export default { resolve: (...parts: string[]) => `/${parts.join("/")}`, join: (...parts: string[]) => parts.join("/") };
/** SHA-256. */
export function createHash() {
  let text = "";
  const self = { update(more: string) { text += more; return self; }, digest() {
    const K: number[] = [], H: number[] = []; for (let n = 2, i = 0; i < 64; n++) { let prime = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) prime = false; if (!prime) continue; if (i < 8) H.push((Math.sqrt(n) % 1) * 2 ** 32 | 0); K.push((Math.cbrt(n) % 1) * 2 ** 32 | 0); i++; }
    const bytes = [...new TextEncoder().encode(text)], bits = bytes.length * 8; bytes.push(128); while (bytes.length % 64 !== 56) bytes.push(0); for (let i = 7; i >= 0; i--) bytes.push(Math.floor(bits / 2 ** (i * 8)) & 255);
    const turn = (x: number, n: number) => x >>> n | x << 32 - n;
    for (let at = 0; at < bytes.length; at += 64) {
      const w = Array.from({ length: 16 }, (_, i) => bytes[at + i * 4] << 24 | bytes[at + i * 4 + 1] << 16 | bytes[at + i * 4 + 2] << 8 | bytes[at + i * 4 + 3]); for (let i = 16; i < 64; i++) w[i] = (w[i - 16] + (turn(w[i - 15], 7) ^ turn(w[i - 15], 18) ^ w[i - 15] >>> 3) + w[i - 7] + (turn(w[i - 2], 17) ^ turn(w[i - 2], 19) ^ w[i - 2] >>> 10)) | 0;
      let [a, b, c, d, e, f, g, h] = H; for (let i = 0; i < 64; i++) { const t1 = (h + (turn(e, 6) ^ turn(e, 11) ^ turn(e, 25)) + (e & f ^ ~e & g) + K[i] + w[i]) | 0, t2 = ((turn(a, 2) ^ turn(a, 13) ^ turn(a, 22)) + (a & b ^ a & c ^ b & c)) | 0; [h, g, f, e, d, c, b, a] = [g, f, e, d + t1 | 0, c, b, a, t1 + t2 | 0]; }
      [a, b, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
    }
    return H.map((v) => (v >>> 0).toString(16).padStart(8, "0")).join("");
  } };
  return self;
}
