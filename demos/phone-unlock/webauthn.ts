/** Passkeys without the browser's own prompt: the phone's side (makes keys and signs) and the part of @simplewebauthn/server that the project calls. Same formats, same checks, and the browser's own P-256 and SHA-256. */
type Cbor = number | string | Uint8Array | Cbor[] | Map<Cbor, Cbor>;
export const b64 = { to: (data: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(data as ArrayBuffer))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), from: (text: string) => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)) };
export const join = (...parts: (Uint8Array | number[])[]) => Uint8Array.from(parts.flatMap((part) => [...part]));
const sha = async (data: Uint8Array | string) => new Uint8Array(await crypto.subtle.digest("SHA-256", (typeof data === "string" ? new TextEncoder().encode(data) : data) as BufferSource));

function pack(value: Cbor): Uint8Array {
  const head = (kind: number, n: number) => n < 24 ? [kind << 5 | n] : n < 256 ? [kind << 5 | 24, n] : [kind << 5 | 25, n >> 8, n & 255];
  if (typeof value === "number") return Uint8Array.from(value < 0 ? head(1, -1 - value) : head(0, value));
  if (typeof value === "string") { const text = new TextEncoder().encode(value); return join(head(3, text.length), text); }
  if (value instanceof Uint8Array) return join(head(2, value.length), value);
  if (Array.isArray(value)) return join(head(4, value.length), ...value.map(pack));
  return join(head(5, value.size), ...[...value].flatMap(([k, v]) => [pack(k), pack(v)]));
}
function unpack(data: Uint8Array, at = 0): [Cbor, number] {
  const kind = data[at]! >> 5; let n = data[at]! & 31; at++;
  if (n === 24) n = data[at++]!; else if (n === 25) { n = data[at]! << 8 | data[at + 1]!; at += 2; } else if (n > 25) throw new Error("bad data");
  if (kind === 0) return [n, at]; if (kind === 1) return [-1 - n, at];
  if (kind === 2) return [data.slice(at, at + n), at + n]; if (kind === 3) return [new TextDecoder().decode(data.slice(at, at + n)), at + n];
  if (kind === 4) { const list: Cbor[] = []; for (let i = 0; i < n; i++) { const [v, next] = unpack(data, at); list.push(v); at = next; } return [list, at]; }
  if (kind === 5) { const map = new Map<Cbor, Cbor>(); for (let i = 0; i < n; i++) { const [k, mid] = unpack(data, at); const [v, next] = unpack(data, mid); map.set(k, v); at = next; } return [map, at]; }
  throw new Error("bad data");
}
/** A signature as two numbers side by side, and as passkeys send it. */
const toDer = (raw: Uint8Array) => { const part = (n: Uint8Array) => { let i = 0; while (i < n.length - 1 && !n[i]) i++; const cut = n.slice(i); const body = cut[0]! & 128 ? join([0], cut) : cut; return join([2, body.length], body); }; const body = join(part(raw.slice(0, 32)), part(raw.slice(32))); return join([48, body.length], body); };
const fromDer = (der: Uint8Array) => { const out = new Uint8Array(64); let at = 2; for (const end of [32, 64]) { const size = der[at + 1]!; let n = der.slice(at + 2, at + 2 + size); while (n.length > 32) n = n.slice(1); out.set(n, end - n.length); at += 2 + size; } return out; };

// --- the phone
const curve = { name: "ECDSA", namedCurve: "P-256" }, signing = { name: "ECDSA", hash: "SHA-256" };
interface Passkey { id: Uint8Array; rpId: string; user: Uint8Array; name: string; key: CryptoKey }
export const keychain: Passkey[] = [];
const flags = 0x01 | 0x04 | 0x08 | 0x10; // here, checked by face, backed up
const client = (type: string, challenge: ArrayBuffer, origin: string) => new TextEncoder().encode(JSON.stringify({ type, challenge: b64.to(challenge), origin, crossOrigin: false }));
export async function createPasskey(options: any, origin: string) {
  const pair = await crypto.subtle.generateKey(curve, true, ["sign", "verify"]) as CryptoKeyPair; const point = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey)); const id = crypto.getRandomValues(new Uint8Array(20));
  keychain.push({ id, rpId: options.rp.id, user: new Uint8Array(options.user.id), name: options.user.name, key: pair.privateKey });
  const cose = pack(new Map<Cbor, Cbor>([[1, 2], [3, -7], [-1, 1], [-2, point.slice(1, 33)], [-3, point.slice(33)]]));
  const data = join(await sha(options.rp.id), [flags | 0x40, 0, 0, 0, 0], new Uint8Array(16), [0, id.length], id, cose);
  return { id: b64.to(id), rawId: id.buffer, type: "public-key", response: { clientDataJSON: client("webauthn.create", options.challenge, origin), attestationObject: pack(new Map<Cbor, Cbor>([["fmt", "none"], ["attStmt", new Map()], ["authData", data]])), getTransports: () => ["hybrid", "internal"] } };
}
export const passkeyFor = (options: any) => keychain.findLast((one) => one.rpId === options.rpId && (!options.allowCredentials?.length || options.allowCredentials.some((ok: any) => b64.to(ok.id) === b64.to(one.id))));
export async function signWith(passkey: Passkey, options: any, origin: string) {
  const data = join(await sha(passkey.rpId), [flags, 0, 0, 0, 0]), said = client("webauthn.get", options.challenge, origin);
  const signature = toDer(new Uint8Array(await crypto.subtle.sign(signing, passkey.key, join(data, await sha(said)))));
  return { id: b64.to(passkey.id), rawId: passkey.id, type: "public-key", response: { clientDataJSON: said, authenticatorData: data, signature, userHandle: passkey.user } };
}

// --- the laptop
const random = (n: number) => b64.to(crypto.getRandomValues(new Uint8Array(n)));
async function check(type: string, { response, expectedChallenge, expectedOrigin, expectedRPID }: any, data: Uint8Array) {
  const said = JSON.parse(new TextDecoder().decode(b64.from(response.response.clientDataJSON)));
  if (said.type !== type) throw new Error(`Unexpected ${type} response type: ${said.type}`);
  if (!await expectedChallenge(said.challenge)) throw new Error(`Custom challenge verifier returned false`);
  if (said.origin !== expectedOrigin) throw new Error(`Unexpected response origin "${said.origin}", expected "${expectedOrigin}"`);
  if (b64.to(data.slice(0, 32)) !== b64.to(await sha(expectedRPID))) throw new Error("Unexpected RP ID hash");
  if (!(data[32]! & 1)) throw new Error("User not present"); if (!(data[32]! & 4)) throw new Error("User verification required, but user could not be verified");
}
export const simpleWebAuthnServer = {
  generateRegistrationOptions: async ({ rpName, rpID, userName, userDisplayName, excludeCredentials, authenticatorSelection }: any) => ({ challenge: random(32), rp: { name: rpName, id: rpID }, user: { id: random(32), name: userName, displayName: userDisplayName }, pubKeyCredParams: [-8, -7, -257].map((alg) => ({ alg, type: "public-key" })), timeout: 60000, attestation: "none", excludeCredentials: excludeCredentials.map((one: any) => ({ ...one, type: "public-key" })), authenticatorSelection }),
  generateAuthenticationOptions: async ({ rpID, userVerification, allowCredentials }: any) => ({ rpId: rpID, challenge: random(32), allowCredentials: allowCredentials.map((one: any) => ({ ...one, type: "public-key" })), timeout: 60000, userVerification }),
  async verifyRegistrationResponse(given: any) {
    const made = unpack(b64.from(given.response.response.attestationObject))[0] as Map<Cbor, Cbor>; const data = made.get("authData") as Uint8Array; await check("webauthn.create", given, data);
    const size = data[53]! << 8 | data[54]!; return { verified: true, registrationInfo: { credential: { id: b64.to(data.slice(55, 55 + size)), publicKey: data.slice(55 + size), counter: 0, transports: given.response.response.transports } } };
  },
  async verifyAuthenticationResponse(given: any) {
    const r = given.response.response; const data = b64.from(r.authenticatorData); await check("webauthn.get", given, data);
    const cose = unpack(given.credential.publicKey)[0] as Map<Cbor, Cbor>; const key = await crypto.subtle.importKey("raw", join([4], cose.get(-2) as Uint8Array, cose.get(-3) as Uint8Array), curve, false, ["verify"]);
    const verified = await crypto.subtle.verify(signing, key, fromDer(b64.from(r.signature)), join(data, await sha(b64.from(r.clientDataJSON))));
    return { verified, authenticationInfo: { newCounter: 0 } };
  },
};
