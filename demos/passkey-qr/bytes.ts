/** Bytes, CBOR and the cryptography both ends of the connection share. Everything secret is done by the browser's own Web Crypto. */
export type Cbor = number | string | boolean | Uint8Array | Cbor[] | Map<Cbor, Cbor>;
export const text = (value: string) => new TextEncoder().encode(value);
export const join = (...parts: (Uint8Array | number[])[]) => { const all = new Uint8Array(parts.reduce((n, part) => n + part.length, 0)); let at = 0; for (const part of parts) { all.set(part, at); at += part.length; } return all; };
export const hex = (data: Uint8Array) => [...data].map((b) => b.toString(16).padStart(2, "0")).join("");
export const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((v, i) => v === b[i]);
export const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));
export const b64 = { to: (data: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(data as ArrayBuffer))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), from: (value: string) => Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)) };

export function pack(value: Cbor): Uint8Array {
  const head = (kind: number, n: number) => n < 24 ? [kind << 5 | n] : n < 256 ? [kind << 5 | 24, n] : n < 65536 ? [kind << 5 | 25, n >> 8, n & 255] : [kind << 5 | 26, n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  if (typeof value === "boolean") return Uint8Array.of(value ? 0xf5 : 0xf4);
  if (typeof value === "number") return Uint8Array.from(value < 0 ? head(1, -1 - value) : head(0, value));
  if (typeof value === "string") return join(head(3, text(value).length), text(value));
  if (value instanceof Uint8Array) return join(head(2, value.length), value);
  if (Array.isArray(value)) return join(head(4, value.length), ...value.map(pack));
  return join(head(5, value.size), ...[...value].flatMap(([k, v]) => [pack(k), pack(v)]));
}
export function unpack(data: Uint8Array): Cbor { return step(data, 0)[0]; }
function step(data: Uint8Array, at: number): [Cbor, number] {
  if (data[at] === 0xf5 || data[at] === 0xf4) return [data[at] === 0xf5, at + 1];
  const kind = data[at]! >> 5; let n = data[at]! & 31; at++;
  if (n > 23) { const more = [1, 2, 4][n - 24]; if (!more) throw new Error("bad CBOR"); n = 0; for (let i = 0; i < more; i++) n = n * 256 + data[at++]!; }
  if (kind === 0) return [n, at]; if (kind === 1) return [-1 - n, at];
  if (kind === 2) return [data.slice(at, at + n), at + n]; if (kind === 3) return [new TextDecoder().decode(data.slice(at, at + n)), at + n];
  if (kind === 4) { const list: Cbor[] = []; for (let i = 0; i < n; i++) { const [v, next] = step(data, at); list.push(v); at = next; } return [list, at]; }
  if (kind === 5) { const map = new Map<Cbor, Cbor>(); for (let i = 0; i < n; i++) { const [k, mid] = step(data, at), [v, next] = step(data, mid); map.set(k, v); at = next; } return [map, at]; }
  throw new Error("bad CBOR");
}

const S = (data: Uint8Array) => data as unknown as BufferSource;
export const sha256 = async (data: Uint8Array) => new Uint8Array(await crypto.subtle.digest("SHA-256", S(data)));
export const hmac = async (key: Uint8Array, data: Uint8Array) => new Uint8Array(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", S(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), S(data)));
export const hkdf = async (salt: Uint8Array, secret: Uint8Array, info: Uint8Array, size: number) => new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: S(salt), info: S(info) }, await crypto.subtle.importKey("raw", S(secret), "HKDF", false, ["deriveBits"]), size * 8));

// --- host/vendor/pxp/src/crypto.rs
export const KeyPurpose = { EIDKey: 1, TunnelID: 2, Psk: 3 } as const;
export const derive = (secret: Uint8Array, salt: Uint8Array | null, purpose: number) => hkdf(salt ?? new Uint8Array(0), secret, Uint8Array.of(purpose, 0, 0, 0), 64);
/** One block of AES-256. Web Crypto has no bare AES, but the first block of CBC from zeros is the same thing. */
const aes = async (key: Uint8Array, use: "encrypt" | "decrypt", block: Uint8Array) => {
  const k = await crypto.subtle.importKey("raw", S(key), "AES-CBC", false, ["encrypt", "decrypt"]), zero = { name: "AES-CBC", iv: new Uint8Array(16) };
  if (use === "encrypt") return new Uint8Array(await crypto.subtle.encrypt(zero, k, S(block))).slice(0, 16);
  const pad = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-CBC", iv: S(block) }, k, new Uint8Array(0))); // the padding block that makes CBC accept it
  return new Uint8Array(await crypto.subtle.decrypt(zero, k, S(join(block, pad)))).slice(0, 16);
};
/** The 20 bytes a phone broadcasts: an encrypted nonce and a short MAC. */
export async function advertise(eidKey: Uint8Array) { const plain = new Uint8Array(16); plain.set(random(13), 1); const block = await aes(eidKey.slice(0, 32), "encrypt", plain); return { plain, broadcast: join(block, (await hmac(eidKey.slice(32), block)).slice(0, 4)) }; }
export async function trialDecryptAdvert(eidKey: Uint8Array, advert: Uint8Array) {
  if (advert.length < 20) return null; const body = advert.slice(0, 16);
  if (!same((await hmac(eidKey.slice(32), body)).slice(0, 4), advert.slice(16, 20))) return null;
  const plain = await aes(eidKey.slice(0, 32), "decrypt", body); return plain[0] === 0 ? plain : null;
}
// --- host/vendor/pxp/src/digit_encode.rs, and the way back
const partial = [0, 3, 5, 8, 10, 13, 15];
export function digitEncode(data: Uint8Array) { let out = ""; for (let i = 0; i < data.length; i += 7) { const part = data.slice(i, i + 7); let v = 0n; for (let k = part.length - 1; k >= 0; k--) v = v << 8n | BigInt(part[k]!); out += v.toString().padStart(part.length === 7 ? 17 : partial[part.length]!, "0"); } return out; }
export function digitDecode(digits: string) { const out: number[] = []; for (let i = 0; i < digits.length; i += 17) { const part = digits.slice(i, i + 17), size = part.length === 17 ? 7 : partial.indexOf(part.length); let v = BigInt(part); for (let k = 0; k < size; k++) { out.push(Number(v & 255n)); v >>= 8n; } } return Uint8Array.from(out); }
// --- host/vendor/pxp/src/tunnel.rs
export const KNOWN_TUNNEL_DOMAINS = ["cable.ua5v.com", "cable.auth.com"];
export const tunnelAddress = async (secret: Uint8Array, plain: Uint8Array) => `wss://${KNOWN_TUNNEL_DOMAINS[plain[14]! | plain[15]! << 8]}/cable/connect/${hex(plain.slice(11, 14))}/${hex((await derive(secret, null, KeyPurpose.TunnelID)).slice(0, 16))}`;

// --- P-256
const ECDH = { name: "ECDH", namedCurve: "P-256" };
export interface Pair { secret: CryptoKey; point: Uint8Array }
export const newPair = async (): Promise<Pair> => { const made = await crypto.subtle.generateKey(ECDH, true, ["deriveBits"]) as CryptoKeyPair; return { secret: made.privateKey, point: new Uint8Array(await crypto.subtle.exportKey("raw", made.publicKey)) }; };
export const compress = (point: Uint8Array) => join([2 + (point[64]! & 1)], point.slice(1, 33));
/** Web Crypto here doesn't read short points everywhere, so the other half is worked out: y² = x³ − 3x + b. */
export function expand(short: Uint8Array) {
  const p = 2n ** 256n - 2n ** 224n + 2n ** 192n + 2n ** 96n - 1n, b = 0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604bn; const x = BigInt(`0x${hex(short.slice(1))}`);
  let base = ((x * x % p * x - 3n * x + b) % p + p) % p, e = (p + 1n) / 4n, y = 1n; for (; e; e >>= 1n) { if (e & 1n) y = y * base % p; base = base * base % p; } if (Number(y & 1n) !== (short[0]! & 1)) y = p - y;
  return join([4], short.slice(1), y.toString(16).padStart(64, "0").match(/../g)!.map((two) => parseInt(two, 16)));
}
const dh = async (mine: Pair, theirs: Uint8Array) => new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", S(theirs), ECDH, false, []) }, mine.secret, 256));

// --- the Noise handshake the project builds with snow: Noise_KNpsk0_P256_AESGCM_SHA256
export interface Transport { seal: (data: Uint8Array) => Promise<Uint8Array>; open: (data: Uint8Array) => Promise<Uint8Array> }
const gcm = async (key: Uint8Array, n: number, use: "encrypt" | "decrypt", data: Uint8Array, extra = new Uint8Array(0)) => { const iv = new Uint8Array(12); new DataView(iv.buffer).setUint32(8, n); return new Uint8Array(await crypto.subtle[use]({ name: "AES-GCM", iv, additionalData: S(extra) }, await crypto.subtle.importKey("raw", S(key), "AES-GCM", false, [use]), S(data))); };
class Symmetric {
  h = join(text("Noise_KNpsk0_P256_AESGCM_SHA256"), [0]); ck = this.h; k = new Uint8Array(32); n = 0;
  async mixHash(data: Uint8Array) { this.h = await sha256(join(this.h, data)); }
  async mixKey(data: Uint8Array) { const out = await hkdf(this.ck, data, new Uint8Array(0), 64); this.ck = out.slice(0, 32); this.k = out.slice(32); this.n = 0; }
  async mixKeyAndHash(data: Uint8Array) { const out = await hkdf(this.ck, data, new Uint8Array(0), 96); this.ck = out.slice(0, 32); await this.mixHash(out.slice(32, 64)); this.k = out.slice(64); this.n = 0; }
  async point(data: Uint8Array) { await this.mixHash(data); await this.mixKey(data); }
  async seal() { const out = await gcm(this.k, this.n++, "encrypt", new Uint8Array(0), this.h); await this.mixHash(out); return out; }
  async open(data: Uint8Array) { await gcm(this.k, this.n++, "decrypt", data, this.h); await this.mixHash(data); }
  async split(first: boolean): Promise<Transport> {
    const out = await hkdf(this.ck, new Uint8Array(0), new Uint8Array(0), 64); const [mine, theirs] = first ? [out.slice(0, 32), out.slice(32)] : [out.slice(32), out.slice(0, 32)]; let sent = 0, got = 0;
    return { // padded to a multiple of 32 bytes, as virtual_phone.rs and protocol.rs do
      async seal(data) { const extra = 32 - data.length % 32, all = new Uint8Array(data.length + extra); all.set(data); all[all.length - 1] = extra - 1; return gcm(mine, sent++, "encrypt", all); },
      async open(data) { const all = await gcm(theirs, got++, "decrypt", data); return all.slice(0, all.length - 1 - all[all.length - 1]!); },
    };
  }
}
export interface Pipe { send: (data: Uint8Array) => void; receive: () => Promise<Uint8Array | null>; close: () => void }
async function begin(psk: Uint8Array, client: Uint8Array) { const s = new Symmetric(); await s.mixHash(Uint8Array.of(1)); await s.mixHash(client); await s.mixKeyAndHash(psk); return s; }
/** The computer's side. */
export async function callPhone(pipe: Pipe, psk: Uint8Array, mine: Pair) {
  const s = await begin(psk, mine.point), e = await newPair(); await s.point(e.point); pipe.send(join(e.point, await s.seal()));
  const reply = await pipe.receive(); if (!reply || reply.length < 65) throw new Error("connection closed"); const theirs = reply.slice(0, 65);
  await s.point(theirs); await s.mixKey(await dh(e, theirs)); await s.mixKey(await dh(mine, theirs)); await s.open(reply.slice(65)); return s.split(true);
}
/** The phone's side. */
export async function answerComputer(pipe: Pipe, psk: Uint8Array, client: Uint8Array) {
  const hello = await pipe.receive(); if (!hello) throw new Error("connection closed"); const s = await begin(psk, client), theirs = hello.slice(0, 65); await s.point(theirs); await s.open(hello.slice(65));
  const e = await newPair(); await s.point(e.point); await s.mixKey(await dh(e, theirs)); await s.mixKey(await dh(e, client)); pipe.send(join(e.point, await s.seal())); return s.split(false);
}
export const pipes = (): [Pipe, Pipe] => {
  const make = () => ({ waiting: [] as Uint8Array[], want: null as null | ((data: Uint8Array | null) => void), shut: false }); const a = make(), b = make(); type End = typeof a;
  const end = (mine: End, theirs: End): Pipe => ({ send(data) { if (theirs.want) { const go = theirs.want; theirs.want = null; go(data); } else theirs.waiting.push(data); }, receive: () => mine.waiting.length ? Promise.resolve(mine.waiting.shift()!) : mine.shut ? Promise.resolve(null) : new Promise((done) => { mine.want = done; }), close() { for (const one of [mine, theirs]) { one.shut = true; one.want?.(null); one.want = null; } } });
  return [end(a, b), end(b, a)];
};

// --- signatures
const ECDSA = { name: "ECDSA", namedCurve: "P-256" }, signing = { name: "ECDSA", hash: "SHA-256" };
export const newSigner = async () => { const made = await crypto.subtle.generateKey(ECDSA, true, ["sign", "verify"]) as CryptoKeyPair; return { secret: made.privateKey, point: new Uint8Array(await crypto.subtle.exportKey("raw", made.publicKey)) }; };
export async function sign(secret: CryptoKey, data: Uint8Array) { const raw = new Uint8Array(await crypto.subtle.sign(signing, secret, S(data))); const part = (n: Uint8Array) => { let i = 0; while (i < 31 && !n[i]) i++; const cut = n.slice(i), body = cut[0]! & 128 ? join([0], cut) : cut; return join([2, body.length], body); }; const body = join(part(raw.slice(0, 32)), part(raw.slice(32))); return join([48, body.length], body); }
export async function verify(point: Uint8Array, der: Uint8Array, data: Uint8Array) { const raw = new Uint8Array(64); let at = 2; for (const end of [32, 64]) { const size = der[at + 1]!; let n = der.slice(at + 2, at + 2 + size); while (n.length > 32) n = n.slice(1); raw.set(n, end - n.length); at += 2 + size; } return crypto.subtle.verify(signing, await crypto.subtle.importKey("raw", S(point), ECDSA, false, ["verify"]), S(raw), S(data)); }
