import { Demo } from "./demo";
import { draw, h } from "./view";
import { icon } from "./icons";
import { openCamera, phoneView } from "./phone";
import { logo, now, prepare, signIn, sites, siteView } from "./site";
import { dialogRoot } from "./extension";
import { changed, onChange, world } from "./world";

const $ = (id: string) => document.getElementById(id)!;
const clock = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
function paint() {
  const site = sites[now.at]!;
  draw($("bar"), h("b", null, clock()), h("button", { class: world.computerBluetooth ? "on" : null, "aria-label": "Computer’s Bluetooth", "aria-pressed": String(world.computerBluetooth), onclick: () => { world.computerBluetooth = !world.computerBluetooth; changed(); } }, icon.bluetooth()));
  draw($("zen"), h("nav", { "aria-label": "Tabs" }, h("div", { class: "tools", "aria-hidden": "true" }, icon.back(), icon.reload()), h("div", { class: "url" }, icon.lock(), h("span", null, site.host)),
    ...sites.map((one, i) => h("button", { class: "tab", "aria-current": i === now.at ? "page" : null, "aria-label": one.host, onclick: () => { now.at = i; changed(); } }, logo(one), h("span", null, one.name, h("small", null, one.host))))), h("div", { class: "view" }, siteView()));
  $("dialog").hidden = !world.dialog; draw($("phone"), ...phoneView());
}
onChange(paint); Demo.every(10_000, paint);
// The code on the screen is what the camera is for, so pressing it picks up the phone.
$("dialog").addEventListener("click", (event) => { if ((event.composedPath()[0] as Element).closest?.("#qr") && dialogRoot) openCamera(); });
paint(); void prepare().then(() => { void signIn(sites[0]!); Demo.after(350, () => Demo.ready()); });
