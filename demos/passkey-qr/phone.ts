/** The iPhone: a plain one, drawn for this demo. What it says to the computer follows the project's own simulated phone, host/vendor/pxp/src/virtual_phone.rs. */
import { Demo } from "./demo";
import { h } from "./view";
import { icon } from "./icons";
import { scan } from "./scan";
import { advertise, answerComputer, derive, digitDecode, expand, hex, join, KeyPurpose, newSigner, pack, pipes, random, same, sha256, sign, text, tunnelAddress, unpack, type Cbor } from "./bytes";
import { air, changed, relay, wait, world } from "./world";

interface Passkey { rpId: string; id: Uint8Array; user: Uint8Array; name: string; secret: CryptoKey }
export const passkeys: Passkey[] = [];
type Sheet = { kind: "get" | "create" | "busy" | "off"; site?: string; name?: string; done: (ok: boolean) => void };
export const phone = { app: "home" as "home" | "camera", sheet: null as null | Sheet, face: null as null | { state: "look" | "ok"; done: (ok: boolean) => void }, found: null as null | Map<Cbor, Cbor> };

const FLAGS = 0x01 | 0x04 | 0x08 | 0x10, NEW_KEY = 0x40; // here, checked by face, backed up
const DENIED = 0x27, NONE = 0x2e, EXCLUDED = 0x19;
const data = async (rpId: string, flags: number) => join(await sha256(text(rpId)), [flags, 0, 0, 0, 0]);
const ids = (list: any) => ((list ?? []) as Map<Cbor, Cbor>[]).map((one) => one.get("id") as Uint8Array);

export async function savePasskey(rpId: string, user: Uint8Array, name: string) {
  const key = await newSigner(), id = random(20); passkeys.push({ rpId, id, user, name, secret: key.secret });
  const cose = pack(new Map<Cbor, Cbor>([[1, 2], [3, -7], [-1, 1], [-2, key.point.slice(1, 33)], [-3, key.point.slice(33)]])); return { id, point: key.point, auth: join(await data(rpId, FLAGS | NEW_KEY), new Uint8Array(16), [0, id.length], id, cose) };
}
const look = () => new Promise<boolean>((done) => { const mine = { state: "look" as "look" | "ok", done: (ok: boolean) => { if (phone.face !== mine) return; phone.face = null; changed(); done(ok); } }; phone.face = mine; changed(); Demo.after(1100, () => { if (phone.face !== mine) return; mine.state = "ok"; changed(); Demo.after(420, () => mine.done(true)); }); });
const ask = (kind: "get" | "create", site: string, name: string) => new Promise<boolean>((done) => { phone.sheet = { kind, site, name, done }; changed(); });
const agree = async (kind: "get" | "create", site: string, name: string) => { const yes = await ask(kind, site, name); phone.sheet = null; changed(); return yes && await look(); };

async function answer(message: Uint8Array): Promise<Uint8Array | number> {
  const request = unpack(message.slice(2)) as Map<Cbor, any>;
  if (message[1] === 1) {
    const rpId = request.get(2).get("id") as string, excluded = ids(request.get(5)), user = request.get(3);
    if (passkeys.some((one) => one.rpId === rpId && excluded.some((id) => same(id, one.id)))) return EXCLUDED;
    if (!await agree("create", rpId, user.get("name"))) return DENIED;
    return pack(new Map<Cbor, Cbor>([[1, "none"], [2, (await savePasskey(rpId, user.get("id"), user.get("name"))).auth], [3, new Map()]]));
  }
  const rpId = request.get(1) as string, allowed = ids(request.get(3)), mine = passkeys.findLast((one) => one.rpId === rpId && (!allowed.length || allowed.some((id) => same(id, one.id)))); if (!mine) return NONE;
  if (!await agree("get", rpId, mine.name)) return DENIED;
  const auth = await data(rpId, FLAGS);
  return pack(new Map<Cbor, Cbor>([[1, new Map<Cbor, Cbor>([["id", mine.id], ["type", "public-key"]])], [2, auth], [3, await sign(mine.secret, join(auth, request.get(2)))], [4, new Map<Cbor, Cbor>([["id", mine.user]])]]));
}
const info = new Map<Cbor, Cbor>([[1, ["FIDO_2_0"]], [3, new Uint8Array(16)], [4, new Map<Cbor, Cbor>([["rk", true], ["uv", true]])]]);

/** From the code it read to the signed answer. */
async function connect(code: Map<Cbor, Cbor>) {
  phone.found = null; phone.app = "home";
  if (!world.phoneBluetooth) { await new Promise<boolean>((done) => { phone.sheet = { kind: "off", done }; changed(); }); phone.sheet = null; return changed(); }
  const secret = code.get(1) as Uint8Array, computer = expand(code.get(0) as Uint8Array); let gone = false;
  const sheet: Sheet = { kind: "busy", done: () => { gone = true; phone.sheet = null; changed(); } }; phone.sheet = sheet; changed(); const busy = () => phone.sheet === sheet && !gone;
  const { plain, broadcast } = await advertise(await derive(secret, null, KeyPurpose.EIDKey));
  const calling = relay.wait(await tunnelAddress(secret, plain)); await wait(380); if (!busy()) return; air.broadcast(broadcast);
  const pipe = await Promise.race([calling, wait(6000).then(() => null)]); if (!pipe || !busy()) { if (phone.sheet === sheet) { phone.sheet = null; changed(); } return pipe?.close(); }
  try {
    const noise = await answerComputer(pipe, (await derive(secret, plain, KeyPurpose.Psk)).slice(0, 32), computer);
    pipe.send(await noise.seal(pack(new Map<Cbor, Cbor>([[1, pack(info)]]))));
    const frame = await pipe.receive(); if (!frame) throw new Error("gone"); const message = await noise.open(frame); await wait(260); if (!busy()) return pipe.close(); phone.sheet = null;
    const over = pipe.receive().then(() => { if (phone.sheet) phone.sheet.done(false); phone.face?.done(false); }); // the computer closed the connection: stop asking
    const said = await answer(message); pipe.send(await noise.seal(typeof said === "number" ? Uint8Array.of(1, said) : join([1, 0], said))); Demo.did(typeof said === "number" ? "no" : "yes"); void over;
  } catch { /* the connection ended */ } finally { if (phone.sheet === sheet) phone.sheet = null; changed(); }
}

// --- the camera, which reads the code from the picture in front of it
function view(canvas: HTMLCanvasElement) {
  const pen = canvas.getContext("2d", { willReadFrequently: true })!; let since = 0, last = 0;
  const stop = Demo.frame((now) => {
    if (!canvas.isConnected) return stop(); if (!since) since = now; const t = (now - since) / 1000, w = canvas.width, tall = canvas.height, near = Demo.still ? 1 : 1 - Math.exp(-t * 1.6), sway = Demo.still ? 0 : 1;
    const night = matchMedia("(prefers-color-scheme: dark)").matches;
    pen.setTransform(1, 0, 0, 1, 0, 0); pen.fillStyle = "#1b1e26"; pen.fillRect(0, 0, w, tall);
    pen.translate(w / 2 + Math.sin(t * 1.1) * 5 * sway - (1 - near) * 120, tall * 0.47 + Math.cos(t * 1.4) * 5 * sway + (1 - near) * 110); pen.rotate(0.085 + Math.sin(t * 0.8) * 0.025 * sway + (1 - near) * 0.16); const size = 0.6 + near * 0.32; pen.scale(size, size);
    pen.fillStyle = "#20242e"; pen.fillRect(-520, -420, 1040, 840); pen.fillStyle = "#f3eee4"; pen.fillRect(-380, -370, 620, 740);
    if (world.dialog) {
      pen.fillStyle = night ? "#1c1c1e" : "#f6f6f4"; pen.shadowColor = "#0007"; pen.shadowBlur = 30; pen.beginPath(); pen.roundRect(-190, -265, 380, 540, 12); pen.fill(); pen.shadowBlur = 0;
      pen.textAlign = "center"; pen.fillStyle = night ? "#a5a5a0" : "#62625d"; pen.font = "500 15px Inter, sans-serif"; pen.fillText(world.title, 0, -222); pen.fillStyle = night ? "#f1f1ee" : "#1d1d1b"; pen.font = "600 21px Inter, sans-serif"; pen.fillText(world.site, 0, -194); pen.font = "600 15px Inter, sans-serif"; pen.fillText(world.headline, 0, 188);
      if (world.qr) { const { size: many, modules } = world.qr, one = 290 / (many + 8); pen.fillStyle = "#fff"; pen.beginPath(); pen.roundRect(-145, -145, 290, 290, 12); pen.fill(); pen.fillStyle = "#000"; for (let i = 0; i < modules.length; i++) if (modules[i] === "1") pen.fillRect(-145 + (i % many + 4) * one, -145 + (Math.floor(i / many) + 4) * one, one + 0.3, one + 0.3); }
    }
    if (now - last > 150 && t > 0.7) {
      last = now; const read = world.qr && scan(pen.getImageData(0, 0, w, tall)); let code: Map<Cbor, Cbor> | null = null;
      if (read?.text.startsWith("FIDO:/")) try { const map = unpack(digitDecode(read.text.slice(6))) as Map<Cbor, Cbor>; if ((map.get(0) as Uint8Array).length === 33 && (map.get(1) as Uint8Array).length === 16) code = map; } catch { /* not one of these */ }
      const name = (one: Map<Cbor, Cbor> | null) => one ? hex(one.get(1) as Uint8Array) : ""; if (name(code) !== name(phone.found)) { phone.found = code; changed(); }
    }
  });
}

// --- what's on its screen
const clock = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
export const openCamera = () => { if (phone.sheet || phone.face) return; phone.app = "camera"; phone.found = null; changed(); };
export function phoneView() {
  const { app, sheet, face, found } = phone; const creating = found?.get(5) === "mc";
  return [h("div", { class: `glass ${app}` },
    h("div", { class: "status" }, h("b", null, clock()), h("span", null, icon.bars(), icon.battery())), h("div", { class: "island", "aria-hidden": "true" }),
    app === "home" && h("div", { class: "springboard", key: "home" },
      h("button", { class: `tile${world.phoneBluetooth ? " on" : ""}`, "aria-pressed": String(world.phoneBluetooth), onclick: () => { world.phoneBluetooth = !world.phoneBluetooth; changed(); } }, h("i", null, icon.bluetooth()), h("span", null, h("b", null, "Bluetooth"), h("span", null, world.phoneBluetooth ? "On" : "Off"))),
      h("div", { class: "apps" }, h("button", { class: "app cam", onclick: openCamera }, h("i", null, icon.camera()), h("span", null, "Camera")))),
    app === "camera" && h("div", { class: "camera", key: "camera" }, h("canvas", { width: 320, height: 540, ref: view, role: "img", "aria-label": "What the camera sees" }), h("div", { class: "aim", "aria-hidden": "true" }), found && h("button", { class: "found", onclick: () => void connect(found) }, icon.passkey(), h("span", null, creating ? "Save a passkey" : "Sign in with a passkey"))),
    sheet && h("div", { class: "veil", key: "sheet" }, h("div", { class: `card ${sheet.kind}`, role: "dialog", "aria-label": "Passkey" },
      h("button", { class: "x", "aria-label": "Cancel", onclick: () => sheet.done(false) }, icon.close()),
      sheet.kind === "busy" ? [h("div", { class: "spin", "aria-hidden": "true" }), h("b", null, "Connecting…")]
        : sheet.kind === "off" ? [h("i", { class: "badge" }, icon.bluetooth()), h("b", null, "Turn On Bluetooth"), h("p", null, "Bluetooth is needed to sign in on a nearby device."), h("button", { class: "go", onclick: () => { world.phoneBluetooth = true; sheet.done(true); } }, "Turn On")]
          : [h("i", { class: "badge" }, icon.passkey()), h("b", null, sheet.kind === "get" ? "Sign In" : "Create a passkey?"), h("p", null, sheet.kind === "get" ? `Use your passkey for “${sheet.site}”?` : `A passkey for “${sheet.site}” will be saved on this iPhone.`), h("span", { class: "who" }, h("em", null, sheet.name!.slice(0, 1).toUpperCase()), sheet.name!), h("button", { class: "go", onclick: () => sheet.done(true) }, "Continue")])),
    face && h("div", { class: "veil see", key: "face" }, h("div", { class: "hud", role: "status", "aria-label": "Face ID" }, icon.face(face.state), h("span", null, "Face ID")), h("button", { class: "stop", onclick: () => face.done(false), disabled: face.state === "ok" || null }, "Cancel")),
    h("button", { class: "homebar", "aria-label": "Home Screen", onclick: () => { if (sheet || face) return; phone.app = "home"; phone.found = null; changed(); } }))];
}
