/** Three made-up sites. Each keeps its own list of passkeys and checks every signed answer itself, as a real site's server does. */
import { Demo } from "./demo";
import { b64, join, random, same, sha256, text, unpack, verify, type Cbor } from "./bytes";
import { openPage } from "./extension";
import { h, type V } from "./view";
import { icon } from "./icons";
import { savePasskey } from "./phone";
import { changed } from "./world";

interface Site { host: string; name: string; rpId: string; user: { id: Uint8Array; name: string }; keys: { id: string; point: Uint8Array }[]; page: ReturnType<typeof openPage>; signedIn: boolean; busy: boolean; said: string; bad: boolean; key: null | (() => void) }
const make = (host: string, name: string, rpId: string, who: string): Site => { const site: Site = { host, name, rpId, user: { id: random(16), name: who }, keys: [], signedIn: false, busy: false, said: "", bad: false, key: null, page: null! }; site.page = openPage(`https://${host}`, () => new Promise((_, no) => { site.key = () => { site.key = null; changed(); no(new DOMException("The operation was aborted.", "NotAllowedError")); }; changed(); })); return site; };
export const sites = [make("lantern.example", "Lantern", "lantern.example", "ada"), make("fernhill.example", "Fernhill", "fernhill.example", "ada.grows"), make("lantern-signin.example", "Lantern", "lantern.example", "ada")];
export const now = { at: 0 };
export async function prepare() { const site = sites[0]!, made = await savePasskey(site.rpId, site.user.id, site.user.name); site.keys.push({ id: b64.to(made.id), point: made.point }); }

const expect = async (site: Site, type: string, challenge: Uint8Array, client: Uint8Array, auth: Uint8Array) => {
  const said = JSON.parse(new TextDecoder().decode(client)); if (said.type !== type || said.challenge !== b64.to(challenge) || said.origin !== `https://${site.host}` || !same(auth.slice(0, 32), await sha256(text(site.rpId))) || !(auth[32]! & 4)) throw new Error("That answer isn’t for this page.");
};
async function attempt(site: Site, go: () => Promise<string>) {
  if (site.busy) return; site.busy = true; site.said = ""; site.bad = false; changed();
  try { site.said = await go(); } catch (error: any) { site.bad = true; site.said = error.name === "NotAllowedError" ? "Cancelled." : error.name === "Error" ? error.message : `${error.name}: ${error.message}`; if (error.name === "SecurityError") Demo.did("no"); }
  site.busy = false; changed();
}
export const signIn = (site: Site) => attempt(site, async () => {
  const challenge = random(32); const { response, id } = await site.page.credentials.get({ publicKey: { challenge, rpId: site.rpId, userVerification: "required" } });
  const client = new Uint8Array(response.clientDataJSON), auth = new Uint8Array(response.authenticatorData), key = site.keys.find((one) => one.id === id);
  await expect(site, "webauthn.get", challenge, client, auth); if (!key || !await verify(key.point, new Uint8Array(response.signature), join(auth, await sha256(client)))) throw new Error("This passkey isn’t known here.");
  site.signedIn = true; return "";
});
export const save = (site: Site) => attempt(site, async () => {
  const challenge = random(32); const { response, id } = await site.page.credentials.create({ publicKey: { challenge, rp: { id: site.rpId, name: site.name }, user: { ...site.user, displayName: site.user.name }, pubKeyCredParams: [{ type: "public-key", alg: -7 }], excludeCredentials: site.keys.map((one) => ({ type: "public-key", id: b64.from(one.id) })), authenticatorSelection: { residentKey: "required", userVerification: "required" } } });
  const auth = (unpack(new Uint8Array(response.attestationObject)) as Map<Cbor, Cbor>).get("authData") as Uint8Array; await expect(site, "webauthn.create", challenge, new Uint8Array(response.clientDataJSON), auth);
  site.keys.push({ id, point: new Uint8Array(response.getPublicKey()).slice(26) }); site.signedIn = true; return "Passkey saved";
});

const svg = (viewBox: string, html: string, cls = "") => h("svg", { viewBox, class: cls, "aria-hidden": "true", html });
export const logo = (site: Site) => site.name === "Fernhill"
  ? svg("0 0 32 32", '<rect width="32" height="32" rx="9" fill="#2f6b4a"/><path d="M16 26V10M16 14c-4.500.5-7-1.500-7.500-5.500C13 8 15.500 10 16 14Zm0 6c4.500.5 7-1.500 7.500-5.500-4.500-.5-7 1.500-7.500 5.500Z" fill="#d9efc8" stroke="#d9efc8" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round"/>', "logo")
  : svg("0 0 32 32", '<rect width="32" height="32" rx="9" fill="#26324d"/><path d="M12.500 8.500h7M16 5.500v3M11 25h10" stroke="#f2b84b" stroke-width="2" stroke-linecap="round"/><path d="M11.500 11.500h9l1.500 10.500H10Z" fill="#f2b84b"/><path d="M16 13.800c2 2 2.300 3.300 2.300 4.300a2.300 2.300 0 0 1-4.600 0c0-1 .3-2.300 2.300-4.300Z" fill="#fff6dd"/>', "logo");
const shelf = ["#b5533c,The Salt Road", "#2f5d73,Nine Bays", "#c9973f,Small Hours", "#5d4a7a,Paper Birds", "#3f6b52,Under Elm", "#8c3b55,Letters Home"].map((one) => one.split(",") as [string, string]);
const beds = ["Beans", "Kale", "Beetroot", "Squash", "Chard", "Peas"];
const inside = (site: Site): V[] => [h("h2", null, site.name === "Fernhill" ? "Plot 14" : "Keep reading"), site.name === "Fernhill"
  ? h("div", { class: "beds" }, ...beds.map((name, i) => h("div", null, svg("0 0 80 50", Array.from({ length: 10 }, (_, k) => { const x = 8 + k % 5 * 16, y = 16 + Math.floor(k / 5) * 20; return `<path d="M${x} ${y + 5}c-5-1-6-5-5-8 4 0 6 4 5 8Zm0 0c5-1 6-5 5-8-4 0-6 4-5 8Z" fill="${["#7fb069", "#5b8f5b", "#a14f6b", "#d9a441", "#6fa86f", "#8cc27a"][i]}"/>`; }).join("")), h("span", null, name))))
  : h("div", { class: "shelf" }, ...shelf.map(([colour, name]) => h("div", { class: "book", style: `--c:${colour}` }, h("b", null, name))))];
export function siteView() {
  const site = sites[now.at]!;
  return h("div", { class: `site ${site.name.toLowerCase()}`, key: site.host }, h("header", null, logo(site), h("b", null, site.name), site.signedIn && h("span", { class: "me" }, h("span", null, site.user.name), h("button", { onclick: () => { site.signedIn = false; site.said = ""; changed(); } }, "Sign out"))),
    site.signedIn ? h("div", { class: "in" }, ...inside(site), h("div", { class: "more" }, h("button", { onclick: () => save(site), disabled: site.busy || null }, icon.passkey(), "Add a passkey"), site.said && h("p", { role: "status", class: site.bad ? "bad" : null }, site.said)))
      : h("div", { class: "door" }, h("h2", null, site.name === "Fernhill" ? "Your plot is waiting" : "Welcome back"), h("button", { class: "main", onclick: () => signIn(site), disabled: site.busy || null }, icon.passkey(), "Sign in with a passkey"), h("button", { onclick: () => save(site), disabled: site.busy || null }, "Create a passkey"), h("p", { role: "status", class: site.bad ? "bad" : null }, site.said)),
    site.key && h("div", { class: "native", role: "dialog", "aria-label": "Security key" }, icon.key(), h("p", null, "Touch your security key to continue with ", h("b", null, site.host), "."), h("button", { onclick: () => site.key?.() }, "Cancel")));
}
