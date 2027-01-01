import { Demo } from "./demo";
import { draw, h } from "./view";
import { icon } from "./icons";
import { create } from "./qrcode/core/qrcode";
import { boot, changed, command, limit, onChange, send, signalAt, world, type Line, type Sent } from "./laptop";
import { phone, phoneView, today } from "./phone";

const $ = (id: string) => document.getElementById(id)!;
const art = "icon.png";
let typed = "", space = Demo.place === "tv" ? 2 : 1, password = "", shown = 0;
const clock = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

const code = (text: string) => { const { size, data } = create(text, { errorCorrectionLevel: "L" }).modules; let d = ""; for (let i = 0; i < data.length; i++) if (data[i]) d += `M${i % size + 2} ${Math.floor(i / size) + 2}h1v1h-1z`; return h("button", { class: "code", "aria-label": "Point the iPhone’s camera at this code", onclick: () => { world.phoneLocked = false; phone.app = "camera"; phone.found = ""; changed(); } }, h("svg", { viewBox: `0 0 ${size + 4} ${size + 4}`, "shape-rendering": "crispEdges", "aria-hidden": "true" }, h("rect", { width: size + 4, height: size + 4, fill: "#e9ebf0" }), h("path", { d, fill: "#111318" }))); };
const line = (one: Line) => one.code ? code(one.code) : h("p", { class: one.kind ?? null }, one.kind === "typed" && h("i", null, "❯ "), one.text!);
/** To the newest line, or to the whole code while it is the newest thing. */
const bottom = (el: HTMLElement) => { const fresh = el.id === "shell" && world.shell.slice(-2).some((one) => one.code) && el.querySelector<HTMLElement>(".code:last-of-type"); el.scrollTop = el.scrollHeight; if (fresh) el.scrollTop = Math.min(el.scrollTop, fresh.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop - 5); };

const desktop = () => [
  h("div", { class: "bar" },
    h("span", { class: "spaces" }, ...[1, 2].map((n) => h("button", { "aria-label": `Workspace ${n}`, "aria-pressed": String(space === n), onclick: () => { space = n; paint(); } }))),
    h("b", null, clock()),
    h("span", { class: "right" }, icon.bluetooth(), icon.battery(), h("button", { class: "shut", "aria-label": "Lock the laptop", onclick: () => { world.locked = true; changed(); } }, icon.lock()))),
  h("div", { class: `tiles on${space}` },
    h("section", { class: "win shell", "aria-label": "Terminal" },
      h("div", { class: "text", id: "shell" }, ...world.shell.map(line),
        h("form", { onsubmit: (event: Event) => { event.preventDefault(); const text = typed; typed = ""; void command(text); } }, h("i", null, "❯ "), h("input", { "aria-label": "Command", autocomplete: "off", autocapitalize: "off", spellcheck: "false", value: typed, oninput: (event: any) => { typed = event.target.value; } }))),
      h("div", { class: "hints" }, ...["near", "range -10", "range -30", "enroll", "local", "usb on", "status", "revoke"].map((one) => h("button", { disabled: world.busy || null, onclick: () => command(`phone-unlock ${one}`) }, one)))),
    h("section", { class: "win", "aria-label": "Log" }, h("div", { class: "text", id: "log" }, h("p", { class: "typed" }, h("i", null, "❯ "), "journalctl --user -u phone-unlock -f"), ...world.log.map((one) => h("p", { class: one.bad ? "bad" : null }, h("em", null, one.at), " ", one.text))))),
];
const lockscreen = () => h("div", { class: `lock${world.locked ? "" : " open"}`, "aria-hidden": world.locked ? null : "true" },
  h("b", { class: "hour" }, clock()), h("span", { class: "day" }, today()),
  h("form", { class: "pass", onsubmit: (event: Event) => { event.preventDefault(); if (!password) return; password = ""; world.locked = false; changed(); } }, icon.lock(), h("input", { type: "password", placeholder: "Password", "aria-label": "Password", autocomplete: "off", tabindex: world.locked ? null : -1, value: password, oninput: (event: any) => { password = event.target.value; } }), h("button", { "aria-label": "Unlock", tabindex: world.locked ? null : -1 }, icon.enter())));

const short = (text: string) => text.replace(/[0-9a-f]{40,}/, (long) => `${long.slice(0, 10)}…${long.slice(-4)}`);
const said = ({ answer, path }: Sent) => { if (!answer) return "…"; if (answer.body.startsWith("{")) { const data = JSON.parse(answer.body); return data.error ?? data.result ?? (data.challenge ? `challenge ${data.challenge.slice(0, 14)}…` : data.key ? "key" : "ok"); } return path === "/start" && answer.status === 200 ? `${answer.body.slice(0, 14)}…` : answer.body; };
const wire = () => h("ul", { class: "wire", id: "wire", "aria-label": "Between the iPhone and the laptop", tabindex: 0 }, ...world.sent.map((one) => h("li", { key: one.id, class: !one.answer ? "going" : one.answer.status < 300 ? "ok" : "no" },
  h("i", null, one.over === "wifi" ? icon.wifi() : icon.net()), h("code", null, `${one.method} ${short(one.path)}`), h("span", null, said(one)),
  h("button", { "aria-label": `Send ${one.method} ${short(one.path)} again`, title: "Send again", onclick: async () => { const answer = await send(one.over, { method: one.method, path: one.path, body: one.body }, true); Demo.did(answer.status < 300 ? "yes" : "no"); } }, icon.again()))));

const ruler = () => {
  const level = signalAt(world.far);
  return h("div", { class: "ruler" },
    h("label", { class: `reach${level === null ? " out" : level < limit() ? " weak" : ""}${world.checking ? " live" : ""}` }, icon.bluetooth(), h("input", { type: "range", min: 0, max: 100, value: Math.round(world.far * 100), "aria-label": "How far away the iPhone is", "aria-valuetext": level === null ? "Out of range" : `Signal ${level}`, style: `--at:${world.far};--limit:${Math.min(.97, -limit() / 72)}`, oninput: (event: any) => { world.far = event.target.value / 100; changed(); } }), h("output", null, level === null ? "–" : String(level).replace("-", "−"))),
    h("button", { class: `plug${world.cable ? " in" : ""}`, "aria-label": "USB cable", "aria-pressed": String(world.cable), onclick: () => { world.cable = !world.cable; if (world.cable) world.far = Math.min(world.far, 0.1); changed(); } }, icon.cable()));
};

function cable() {
  const stage = $("stage").getBoundingClientRect(), a = $("laptop").getBoundingClientRect(), b = $("phone").getBoundingClientRect(); const side = b.left > a.right - 20;
  const plug = document.querySelector(".plug")!.getBoundingClientRect(); const from = side ? [a.right - stage.left - 8, a.bottom - stage.top - 9] : [plug.left + plug.width / 2 - stage.left, plug.bottom - stage.top], to = side ? [b.left + b.width / 2 - stage.left, b.bottom - stage.top] : [b.right - stage.left, b.bottom - stage.top - 30];
  const d = side ? `M${from[0]} ${from[1]} C ${from[0]! + 50} ${from[1]}, ${to[0]! - 120} ${to[1]! + 34}, ${to[0]} ${to[1]! + 2}` : `M${from[0]} ${from[1]} C ${from[0]! + 6} ${from[1]! + 120}, ${to[0]! + 50} ${to[1]}, ${to[0]} ${to[1]}`;
  draw($("cable"), h("svg", null, h("path", { d, class: "under" }), h("path", { d })));
}
let was = true;
function paint() {
  const el = $("stage"); el.style.setProperty("--far", String(world.cable ? 0 : world.far)); el.classList.toggle("locked", world.locked); el.classList.toggle("wired", world.cable);
  draw($("desktop"), ...desktop()); draw($("lock"), lockscreen()); draw($("phone"), ...phoneView(art)); draw($("air"), ruler()); draw($("wirebox"), wire());
  ($("desktop") as any).inert = world.locked; for (const id of ["shell", "log"]) bottom($(id)); if (world.sent.length !== shown) { shown = world.sent.length; bottom($("wire")); }
  if (was !== world.locked) { was = world.locked; if (!was) document.activeElement instanceof HTMLElement && document.activeElement.closest("#lock") && document.activeElement.blur(); }
  cable();
}
let due = false; onChange(() => { if (due) return; due = true; queueMicrotask(() => { due = false; paint(); }); });
addEventListener("resize", paint); Demo.every(10_000, paint);
void boot().then(() => { paint(); Demo.ready(); });
