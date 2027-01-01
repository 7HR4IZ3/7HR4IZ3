/// <reference lib="dom" />
import Vue from "./vendor/vue.js";
import manifest from "./project/widget.json";
import { draw, type Wall } from "./wall";
declare const Demo: { place: "tv" | "page"; still: boolean; every(ms: number, fn: () => void): () => void; after(ms: number, fn: () => void): () => void; on(what: string, fn: () => void): void; ready(): void; did(mood?: string): void };
const $ = <T extends HTMLElement>(at: string) => document.querySelector<T>(at)!;
const make = (html: string) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };

/* ---------- what Hologram Desktop gives a widget ---------- */
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const two = (v: number) => String(v).padStart(2, "0");
let ahead = 0;
const now = () => { const d = new Date(); d.setDate(d.getDate() + ahead); return d; };
const dayjs = () => { const d = now(), parts: Record<string, string> = { dddd: DAYS[d.getDay()], DD: two(d.getDate()), MMMM: MONTHS[d.getMonth()], YYYY: String(d.getFullYear()), HH: two(d.getHours()), mm: two(d.getMinutes()) }; return { format: (as: string) => as.replace(/dddd|DD|MMMM|YYYY|HH|mm/g, (k) => parts[k]) }; };
const minutes = new Set<() => void>(); let minute = new Date().getMinutes();
const tick = () => { minutes.forEach((fn) => fn()); clock(); };
Demo.every(1000, () => { const m = new Date().getMinutes(); if (m !== minute) { minute = m; tick(); } });
Demo.on("wake", () => { minute = new Date().getMinutes(); tick(); });

type Setting = { name: string; label?: string; type: string; defaultValue: string };
const fields = manifest.settings as (Setting | { type: "divider" })[];
const settings = Vue.observable(Object.fromEntries(fields.filter((f): f is Setting => "name" in f).map((f) => [f.name, f.defaultValue]))) as Record<string, string>;
const painters = new Set<() => void>();
const colors = () => Object.fromEntries(fields.filter((f): f is Setting => f.type === "color").map((f) => [f.name, settings[f.name]]));
Object.assign(window, {
  dayjs,
  Hologram: { timer: { everyMinute: (_: unknown, fn: () => void) => minutes.add(fn) } },
  HologramWidget: {
    props: ["settings"],
    methods: {
      asset: (path: string) => path,
      fetchAllColors(give: (all: Record<string, string>) => void) { painters.add(() => give(colors())); give(colors()); },
      addCssVariables(this: { $el: HTMLElement }, all: Record<string, string>) { for (const [name, value] of Object.entries(all)) this.$el.style.setProperty(`--${name}`, value); },
    },
  },
});

/* ---------- the desktop ---------- */
const FONTS: [string, string][] = [["Halfmoon", "Halfmoon"], ["Quicksand", "Quicksand"], ["Tideline", "Tideline"], ["system-ui", "System"], ["Georgia, serif", "Serif"], ["ui-monospace, Menlo, Consolas, monospace", "Mono"]];
/** Like a .holotheme: a wallpaper together with the widget settings that were saved with it. */
const THEMES: { wall: Wall; name: string; set: Record<string, string> }[] = [
  { wall: "ink", name: "Mond", set: { textColor: "#000000", backgroundColor: "transparent" } },
  { wall: "night", name: "Night", set: { textColor: "#f3f0dc", backgroundColor: "transparent" } },
  { wall: "heat", name: "Dunes", set: { textColor: "#4a1236", backgroundColor: "transparent" } },
];
const screen = $("#screen"), wall = $("#wall"), box = $("#widget"), panel = $("#panel"), face = $("#face"), when = $<HTMLButtonElement>("#when"), week = $("#week"), gear = $<HTMLButtonElement>("#gear");
let theme = 0;
const look = { x: 0.3125, y: 24.75, width: 49.88, widgetOpacity: 100, widgetRotation: 0, widgetBlendMode: "normal" };
const home = () => innerWidth < innerHeight ? { x: 3, y: 16, width: 94 } : Demo.place === "tv" ? { x: -3, y: 20, width: 74 } : { x: 0.5, y: 19, width: 47.5 };
Object.assign(look, home());

function place() {
  const W = screen.clientWidth, H = screen.clientHeight, wide = look.width / 100 * W;
  box.style.width = `${wide}px`; box.style.fontSize = `${wide * 0.1}px`;
  const tall = box.offsetHeight; look.x = Math.min(100 - 12, Math.max(12 - look.width, look.x)); look.y = Math.min((H - Math.min(tall, 60)) / H * 100, Math.max(30 / H * 100, look.y));
  box.style.transform = `translate(${look.x / 100 * W}px, ${look.y / 100 * H}px) rotate(${look.widgetRotation}deg)`;
  face.style.opacity = String(look.widgetOpacity / 100); box.style.mixBlendMode = look.widgetBlendMode;
}
function paper() { wall.innerHTML = draw(THEMES[theme].wall, screen.clientWidth, screen.clientHeight); document.documentElement.dataset.wall = THEMES[theme].wall; }
function set(name: string, value: string) { settings[name] = value; painters.forEach((fn) => fn()); show(); place(); }
function wear(i: number) { theme = i; for (const [name, value] of Object.entries(THEMES[i].set)) set(name, value); paper(); show(); }
function clock() { const d = now(); when.textContent = `${DAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}  ${two(d.getHours())}:${two(d.getMinutes())}`; week.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", String(i === d.getDay()))); }

/* drag it, pull a corner, or use the keys */
let held: { id: number; x: number; y: number; from: typeof look; corner: string } | null = null, moved = false;
box.addEventListener("pointerdown", (e) => { if (e.button) return; const corner = (e.target as HTMLElement).dataset.corner ?? ""; held = { id: e.pointerId, x: e.clientX, y: e.clientY, from: { ...look }, corner }; moved = false; box.setPointerCapture(e.pointerId); box.classList.add("picked"); });
box.addEventListener("pointermove", (e) => {
  if (!held || held.id !== e.pointerId) return; const W = screen.clientWidth, H = screen.clientHeight, dx = (e.clientX - held.x) / W * 100, dy = (e.clientY - held.y) / H * 100; if (Math.abs(e.clientX - held.x) + Math.abs(e.clientY - held.y) > 3) moved = true;
  if (!held.corner) { look.x = held.from.x + dx; look.y = held.from.y + dy; }
  else { const left = held.corner.includes("l"), width = Math.min(110, Math.max(Demo.place === "tv" ? 50 : 18, held.from.width + (left ? -dx : dx))), grown = width - held.from.width, tall = box.offsetHeight / H * 100; look.width = width; if (left) look.x = held.from.x - grown; if (held.corner.includes("t")) look.y = held.from.y + (box.dataset.tall ? +box.dataset.tall : tall) * (1 - width / held.from.width); }
  place();
});
box.addEventListener("pointerdown", () => { box.dataset.tall = String(box.offsetHeight / screen.clientHeight * 100); });
const drop = () => { if (held && moved) Demo.did("yes"); held = null; };
box.addEventListener("pointerup", drop); box.addEventListener("pointercancel", drop);
box.addEventListener("focus", () => box.classList.add("picked"));
box.addEventListener("keydown", (e) => { const step = e.shiftKey ? 5 : 1, go: Record<string, () => void> = { ArrowLeft: () => { look.x -= step; }, ArrowRight: () => { look.x += step; }, ArrowUp: () => { look.y -= step; }, ArrowDown: () => { look.y += step; }, "+": () => { look.width = Math.min(110, look.width + 3); }, "=": () => { look.width = Math.min(110, look.width + 3); }, "-": () => { look.width = Math.max(18, look.width - 3); } }; if (!go[e.key]) return; e.preventDefault(); go[e.key](); place(); Demo.did("yes"); });
screen.addEventListener("pointerdown", (e) => { const at = e.target as HTMLElement; if (!box.contains(at) && !panel.contains(at) && !at.closest("#bar,#dock,#week")) { box.classList.remove("picked"); (document.activeElement as HTMLElement | null)?.blur?.(); } if (!at.closest("#week,#when")) weekShown(false); });

/* ---------- the settings, built from the widget's own list ---------- */
const title = (f: Setting) => f.label ?? f.name.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
const SWATCHES: Record<string, string[]> = { textColor: ["#000000", "#ffffff", "#f3f0dc", "#4a1236", "#e5484d", "#2f6bff"], backgroundColor: ["transparent", "#ffffff", "#000000", "#f3f0dc", "#ffcf6b"] };
const rows: (() => void)[] = [];
const body = $("#fields");
for (const f of fields) {
  if (!("name" in f)) { body.append(make("<hr>")); continue; }
  const name = f.name, id = `f-${name}`;
  if (f.type === "font") {
    const row = make(`<div class="row"><label for="${id}">${title(f)}</label><span class="pick"><select id="${id}">${FONTS.map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select><svg viewBox="0 0 12 16" aria-hidden="true"><path d="M3 6l3-3 3 3M3 10l3 3 3-3"/></svg></span></div>`), pick = row.querySelector("select")!;
    pick.addEventListener("change", () => { set(name, pick.value); Demo.did("yes"); }); rows.push(() => { pick.value = settings[name]; }); body.append(row);
  } else {
    const row = make(`<div class="row tall" role="group" aria-label="${title(f)}"><span>${title(f)}</span><div class="dots">${SWATCHES[name].map((c) => `<button data-c="${c}" aria-label="${c === "transparent" ? "None" : c}" style="--c:${c}"${c === "transparent" ? ' class="none"' : ""}></button>`).join("")}<label class="any" title="Any color"><input type="color" aria-label="Any color"></label></div></div>`), any = row.querySelector("input")!;
    row.addEventListener("click", (e) => { const c = (e.target as HTMLElement).dataset.c; if (c) { set(name, c); Demo.did("yes"); } });
    any.addEventListener("input", () => set(name, any.value)); rows.push(() => { row.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.c === settings[name]))); if (settings[name][0] === "#") any.value = settings[name]; }); body.append(row);
  }
}
body.append(make("<hr>"));
for (const [name, label, max, unit] of [["widgetOpacity", "Opacity", 100, "%"], ["widgetRotation", "Rotation", 360, "°"]] as const) {
  const row = make(`<div class="row"><label for="f-${name}">${label}</label><span class="slide"><input id="f-${name}" type="range" min="0" max="${max}"><output></output></span></div>`), slide = row.querySelector("input")!, out = row.querySelector("output")!;
  slide.addEventListener("input", () => { look[name] = +slide.value; show(); place(); }); rows.push(() => { slide.value = String(look[name]); slide.style.setProperty("--at", `${look[name] / max * 100}%`); out.textContent = `${look[name]}${unit}`; }); body.append(row);
}
{ const row = make(`<div class="row"><label for="f-blend">Blend Mode</label><span class="pick"><select id="f-blend">${["normal", "multiply", "overlay", "difference"].map((m) => `<option value="${m}">${m[0].toUpperCase()}${m.slice(1)}</option>`).join("")}</select><svg viewBox="0 0 12 16" aria-hidden="true"><path d="M3 6l3-3 3 3M3 10l3 3 3-3"/></svg></span></div>`), pick = row.querySelector("select")!; pick.addEventListener("change", () => { look.widgetBlendMode = pick.value; place(); Demo.did("yes"); }); rows.push(() => { pick.value = look.widgetBlendMode; }); body.append(row); }
const thumbs = $("#themes"); THEMES.forEach((t, i) => { const b = make(`<button aria-label="${t.name}">${draw(t.wall, 480, 300)}</button>`); b.addEventListener("click", () => { wear(i); Demo.did("wow"); }); thumbs.append(b); });
rows.push(() => thumbs.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", String(i === theme))));
function show() { rows.forEach((fn) => fn()); }
function panelShown(on: boolean) { panel.hidden = !on; gear.setAttribute("aria-expanded", String(on)); screen.classList.toggle("open", on); }
gear.addEventListener("click", () => panelShown(panel.hidden)); $("#shut").addEventListener("click", () => { panelShown(false); gear.focus(); });
$("#reset").addEventListener("click", () => { ahead = 0; for (const f of fields) if ("name" in f) settings[f.name] = f.defaultValue; Object.assign(look, { widgetOpacity: 100, widgetRotation: 0, widgetBlendMode: "normal" }, home()); wear(0); tick(); place(); });

/* the clock in the bar turns the week, so every day's letters can be seen */
function weekShown(on: boolean) { week.hidden = !on; when.setAttribute("aria-expanded", String(on)); }
DAYS.forEach((d, i) => { const b = make(`<button aria-label="${d}">${d[0]}</button>`); b.addEventListener("click", () => { ahead = i - new Date().getDay(); tick(); place(); Demo.did("yes"); }); week.append(b); });
when.addEventListener("click", () => weekShown(week.hidden));
addEventListener("keydown", (e) => { if (e.key !== "Escape") return; if (!week.hidden) { weekShown(false); when.focus(); e.preventDefault(); } else if (!panel.hidden) { panelShown(false); gear.focus(); e.preventDefault(); } });

/* ---------- start ---------- */
Vue.config.productionTip = false; Vue.config.devtools = false;
paper(); wear(0); clock(); panelShown(Demo.place === "page" && innerWidth > 800);
void import("./project/widget.js").then(async ({ default: widget }) => {
  new Vue({ el: "#face", data: { settings }, components: { widget }, template: '<div id="face"><widget ref="w" :settings="settings"/></div>' });
  // The widget colours itself while mounting; the box is measured again once its letters have arrived.
  const own = document.querySelector<HTMLElement>("#face")!; Object.defineProperty(face, "style", { get: () => own.style });
  await Promise.all(["Halfmoon", "Quicksand", "Tideline"].map((f) => document.fonts.load(`20px ${f}`))); await new Promise((r) => setTimeout(r, 60)); place(); Demo.ready();
});
let size = `${innerWidth}`; new ResizeObserver(() => { const next = `${innerWidth}x${innerHeight}`; if (next !== size) { size = next; paper(); place(); } }).observe(screen);
