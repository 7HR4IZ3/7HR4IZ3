/** The native helper, host/src/ceremony.rs and the parts of pxp it uses, ported from Rust: check the request, show a QR code, wait for the phone's signal, connect and pass the request on. */
import { create } from "./qrcode/core/qrcode";
import { b64, callPhone, compress, derive, digitEncode, join, KeyPurpose, KNOWN_TUNNEL_DOMAINS, newPair, pack, pipes, random, sha256, text, trialDecryptAdvert, tunnelAddress, unpack, type Cbor, type Pipe } from "./bytes";
import { air, relay, wait, world } from "./world";

class Site extends Error { constructor(name: string, message: string) { super(message); this.name = name; } }
class Retry extends Error { constructor(readonly code: string, message: string) { super(message); } }

/** A few of the public suffix list's 9,000 lines; the helper has them all. */
const suffixes = new Set(["com", "org", "net", "io", "dev", "app", "co.uk", "org.uk", "com.ng", "ng", "github.io", "vercel.app", "netlify.app"]);
export function relyingParty(origin: string, rpId?: string) {
  let url: URL; try { url = new URL(origin); } catch { throw new Site("SecurityError", "The request has no valid origin."); }
  if (url.origin !== origin || !(url.protocol === "https:" || (url.protocol === "http:" && url.hostname === "localhost"))) throw new Site("SecurityError", "The request has no valid origin.");
  const host = url.hostname; if (rpId === undefined || rpId === host) return host;
  if (host.endsWith(`.${rpId}`) && !suffixes.has(rpId)) return rpId;
  throw new Site("SecurityError", `${host} may not use passkeys of ${rpId}.`);
}
const failed: Record<number, () => Error> = {
  0x19: () => new Site("InvalidStateError", "This phone already has a passkey for the account."),
  0x26: () => new Site("NotSupportedError", "The phone supports none of the requested key types."),
  0x2e: () => new Retry("no-passkey", "The phone has no passkey for this site."),
  0x27: () => new Retry("declined", "The request was declined on the phone."), 0x2d: () => new Retry("declined", "The request was declined on the phone."), 0x30: () => new Retry("declined", "The request was declined on the phone."),
  0x2f: () => new Retry("timeout", "The phone took too long to answer."),
};
const descriptors = (list: any[]): Cbor => list.map((one) => new Map<Cbor, Cbor>([["id", b64.from(one.id)], ["type", "public-key"]]));

export function startHelper(message: any, say: (message: any) => void) {
  let over = false, pipe: Pipe | null = null, deaf = () => {}; const tell = (one: any) => { if (!over) say(one); };
  const run = async () => {
    const o = message.publicKey, creating = message.type === "create";
    if ((!creating && message.type !== "get") || !message.origin || !o?.challenge || (creating && !(o.rp && o.user && o.pubKeyCredParams))) throw new Site("TypeError", "The request is missing something.");
    const rpId = relyingParty(message.origin, creating ? o.rp.id : o.rpId);
    const client = text(JSON.stringify({ type: creating ? "webauthn.create" : "webauthn.get", challenge: o.challenge, origin: message.origin, crossOrigin: Boolean(message.topOrigin), ...(message.topOrigin && { topOrigin: message.topOrigin }) })), hash = await sha256(client);
    if (!world.computerBluetooth) throw new Retry("bluetooth-off", "Bluetooth is off. Turn it on so your phone can be found.");
    // PxpQrCodeDevice::new_transient
    const key = await newPair(), secret = random(16);
    const code = `FIDO:/${digitEncode(pack(new Map<Cbor, Cbor>([[0, compress(key.point)], [1, secret], [2, KNOWN_TUNNEL_DOMAINS.length], [3, Math.floor(Date.now() / 1000)], [5, creating ? "mc" : "ga"]])))}`;
    const { size, data } = create(code, { errorCorrectionLevel: "L" }).modules; tell({ type: "qr", size, modules: [...data].map((one) => one ? "1" : "0").join("") });
    // proximity_check_stage
    const eidKey = await derive(secret, null, KeyPurpose.EIDKey);
    const plain = await new Promise<Uint8Array>((done) => { deaf = air.listen((advert) => void trialDecryptAdvert(eidKey, advert).then((found) => { if (found) { deaf(); done(found); } })); });
    if (over) return; tell({ type: "status", state: "connecting" }); await wait(620);
    // connection_stage and handshake_stage
    const [mine, theirs] = pipes(); pipe = mine; relay.join(await tunnelAddress(secret, plain), theirs);
    const lost = () => new Retry("connection", "Lost the connection to the phone (Transport error: connection lost). Check its Bluetooth and internet.");
    const noise = await callPhone(mine, (await derive(secret, plain, KeyPurpose.Psk)).slice(0, 32), key).catch(() => { throw lost(); });
    const info = await mine.receive(); if (!info) throw lost(); unpack(await noise.open(info)); tell({ type: "status", state: "connected" });
    // exchange
    const map = (entries: [Cbor, Cbor | undefined][]) => new Map(entries.filter((one): one is [Cbor, Cbor] => one[1] !== undefined));
    const ask = creating
      ? map([[1, hash], [2, map([["id", rpId], ["name", o.rp.name ?? rpId]])], [3, map([["id", b64.from(o.user.id)], ["name", o.user.name], ["displayName", o.user.displayName]])], [4, o.pubKeyCredParams.map((one: any) => new Map<Cbor, Cbor>([["alg", one.alg], ["type", "public-key"]]))], [5, o.excludeCredentials?.length ? descriptors(o.excludeCredentials) : undefined], [7, new Map<Cbor, Cbor>([["rk", true], ["uv", true]])]])
      : map([[1, rpId], [2, hash], [3, o.allowCredentials?.length ? descriptors(o.allowCredentials) : undefined], [5, new Map<Cbor, Cbor>([["uv", true]])]]);
    mine.send(await noise.seal(join([1, creating ? 1 : 2], pack(ask))));
    const sealed = await mine.receive(); if (!sealed) throw lost(); const answer = await noise.open(sealed); if (answer[1]) throw failed[answer[1]]?.() ?? new Retry("phone-error", `The phone reported an error: ${answer[1]}.`);
    const got = unpack(answer.slice(2)) as Map<Cbor, any>; const common = { type: "public-key", authenticatorAttachment: "cross-platform", clientExtensionResults: {} };
    if (creating) {
      const data = got.get(2) as Uint8Array, length = data[53]! << 8 | data[54]!, id = b64.to(data.slice(55, 55 + length)), cose = unpack(data.slice(55 + length)) as Map<Cbor, Cbor>;
      const spki = join([0x30, 0x59, 0x30, 0x13, 6, 7, 0x2a, 0x86, 0x48, 0xce, 0x3d, 2, 1, 6, 8, 0x2a, 0x86, 0x48, 0xce, 0x3d, 3, 1, 7, 3, 0x42, 0, 4], cose.get(-2) as Uint8Array, cose.get(-3) as Uint8Array);
      tell({ type: "result", credential: { ...common, id, rawId: id, response: { clientDataJSON: b64.to(client), attestationObject: b64.to(pack(new Map<Cbor, Cbor>([["fmt", "none"], ["attStmt", new Map()], ["authData", data]]))), authenticatorData: b64.to(data), publicKey: b64.to(spki), publicKeyAlgorithm: -7, transports: ["hybrid", "internal"] } } });
    } else { const id = b64.to(got.get(1).get("id")); tell({ type: "result", credential: { ...common, id, rawId: id, response: { clientDataJSON: b64.to(client), authenticatorData: b64.to(got.get(2)), signature: b64.to(got.get(3)), userHandle: b64.to(got.get(4).get("id")) } } }); }
  };
  run().catch((error) => tell(error instanceof Site ? { type: "error", name: error.name, message: error.message } : error instanceof Retry ? { type: "failed", code: error.code, message: error.message } : { type: "failed", code: "phone-error", message: `The phone's answer could not be used: ${error.message}.` })).finally(() => { deaf(); pipe?.close(); });
  return () => { over = true; deaf(); pipe?.close(); };
}
