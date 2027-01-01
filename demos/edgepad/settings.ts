/** The settings window, rebuilt from edgepad/settings/Settings.qml: the same parts, sizes, words and rules. */
import { ACTIONS, type Config, ICON, ink, SLIDERS, svg, toToml, wrong, type Button, type Edge, type Gesture } from "./config";
import { appIcon, APPS, runOf } from "./desk";
import { BUILTIN, builtin, type Template } from "./shape";
import { h, type V } from "./view";

type Part = "left" | "right" | "bottom" | "button" | "shape" | "general";
const THEME = "#adc6ff", MOST = 8;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const sliderIcon = (name: string) => ({ volume: "volume", brightness: "sun", seek: "forward", tracks: "next", workspaces: "desktop", custom: "terminal", off: "close" } as Record<string, string>)[name] ?? "star";
const ends: Record<string, [string, string]> = { seek: ["back", "forward"], tracks: ["previous", "next"], workspaces: ["left", "right"], custom: ["left", "right"] };
export interface Hands { save: (c: Config) => void; power: (on: boolean) => void; learn: (name: string) => void; attempt: (cmd: string) => void; close: () => void; show: () => void; shapes: () => Template[] }

export class Settings {
  cfg: Config; saved: string; on = true; part: Part = "button"; index = 0; tab: string | null = null; picture = false; message = ""; failed = false; find = ""; fresh = "";
  private ids = new WeakMap<object, number>(); private id = 0; private lifted = -1;
  constructor(private was: Config, private hands: Hands) { this.cfg = clone(was); this.saved = toToml(was); }
  get accent() { return this.cfg.accent === "auto" ? THEME : this.cfg.accent; }
  get changed() { return toToml(this.cfg) !== this.saved; }
  private uid(o: object) { let n = this.ids.get(o); if (!n) this.ids.set(o, n = ++this.id); return n; }
  private touch() { this.message = ""; this.failed = false; this.hands.show(); }
  select(part: Part, index = 0) { this.part = part; this.index = index; this.tab = null; this.picture = false; this.find = ""; this.hands.show(); const box = document.querySelector(".inspector"), all = box?.parentElement; box?.scrollTo(0, 0); if (box && all && all.clientHeight < 420) all.scrollTo({ top: (box as HTMLElement).offsetTop - 10 }); }
  private get item(): any { return this.part === "button" ? this.cfg.button[this.index] : this.part === "shape" ? this.cfg.shape[this.index] : this.part === "general" ? this.cfg : this.cfg[this.part]; }
  private set(values: object) { Object.assign(this.item, values); this.touch(); }
  private known() { const mine = this.hands.shapes(); const names = [...new Set(mine.map((t) => t.name))]; return [...names, ...BUILTIN.filter((n) => !names.includes(n))]; }
  private template(name: string) { return this.hands.shapes().find((t) => t.name === name) ?? builtin(name); }
  save() {
    const bad = wrong(this.cfg); if (bad) { this.message = bad; this.failed = true; this.hands.show(); return; }
    this.was = clone(this.cfg); this.saved = toToml(this.cfg); this.hands.save(clone(this.cfg)); this.message = this.on ? "Saved. Edgepad is using these settings." : "Saved, for when Edgepad is on."; this.hands.show();
  }
  revert() { this.cfg = clone(this.was); if (!this.item) { this.part = "general"; this.index = 0; } this.touch(); }
  private addButton() { const a = ACTIONS.find((one) => !this.cfg.button.some((b) => b.run === one.run)) ?? ACTIONS[0]; this.cfg.button.push({ label: a.label, icon: a.icon, run: a.run }); this.select("button", this.cfg.button.length - 1); this.touch(); }
  private freeShape() { return this.known().find((n) => !this.cfg.shape.some((g) => g.shape === n)); }
  private addShape(name: string) { const a = ACTIONS[0]; this.cfg.shape.push({ shape: name, label: a.label, run: a.run }); this.select("shape", this.cfg.shape.length - 1); this.touch(); }
  private remove() { const list = this.cfg[this.part as "button" | "shape"]; list.splice(this.index, 1); if (!list.length) this.select("general"); else this.index = Math.min(this.index, list.length - 1); this.touch(); }
  private move(from: number, to: number) { const list = this.cfg.button; if (from === to || to < 0 || to >= list.length) return; list.splice(to, 0, list.splice(from, 1)[0]); this.part = "button"; this.index = to; this.touch(); }

  // ---- Drawn parts
  private sketch(name: string, color: string) { const t = this.template(name); if (!t) return ""; const xs = t.points.map((p) => p.x), ys = t.points.map((p) => p.y), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2; return `<svg viewBox="${cx - 0.65} ${cy - 0.65} 1.3 1.3" fill="none" stroke="${color}" stroke-width=".08" stroke-linecap="round" stroke-linejoin="round"><polyline points="${t.points.map((p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`).join(" ")}"/></svg>`; }
  private tile(key: string, label: string, pic: string, chosen: boolean, go: () => void, off = false) { return h("button", { key, class: chosen ? "tile on" : "tile", "aria-pressed": String(chosen), disabled: off, onclick: go }, h("i", { html: pic }), h("span", null, label)); }
  private segments(options: string[], value: string, pick: (v: string) => void) { return h("div", { class: "segments", role: "group" }, options.map((o) => h("button", { key: o, class: o === value ? "on" : "", "aria-pressed": String(o === value), onclick: () => pick(o) }, o))); }
  private field(name: string, value: string, edit: (v: string) => void, hint = name, cls = "") { return h("input", { key: name, class: `field ${cls}`, "aria-label": name, placeholder: hint, value, autocomplete: "off", spellcheck: "false", oninput: (e: Event) => edit((e.target as HTMLInputElement).value) }); }
  private number(name: string, unit: string, key: string, from: number, to: number, step: number) { const v = this.item[key] as number; return h("label", { key, class: "number" }, h("span", null, name, h("em", null, `${v} ${unit}`)), h("input", { type: "range", min: from, max: to, step, style: `--at:${(Math.min(v, to) - from) / (to - from) * 100}%`, value: String(v), oninput: (e: Event) => this.set({ [key]: Number((e.target as HTMLInputElement).value) }) })); }

  // ---- The pad, which looks like the overlay
  private edge(key: "left" | "right" | "bottom") {
    const e = this.cfg[key], flat = key === "bottom", chosen = this.part === key, lev = e.slider === "volume" || e.slider === "brightness", icons = lev ? [sliderIcon(e.slider)] : ends[e.slider] ?? [], color = chosen && lev ? ink(this.accent) : "#ffffff";
    return h("button", { key, class: `edge ${key}${chosen ? " on" : ""}${e.slider === "off" ? " off" : ""}`, "aria-pressed": String(chosen), "aria-label": `${key} edge: ${SLIDERS[e.slider].label}`, onclick: () => this.select(key) }, lev && h("i", { class: "level" }), !lev && e.slider !== "off" && h("i", { class: "ticks" }, h("i", null), h("i", null)), icons.map((name, i) => h("i", { key: i, class: `end e${i}`, html: svg(name, color) })));
  }
  private strip() {
    const list = this.cfg.button, more = list.length < MOST, each = 100 / (list.length + (more ? 1 : 0));
    const lift = (e: PointerEvent, b: Button) => {
      const el = e.currentTarget as HTMLElement, strip = el.parentElement!, x0 = e.clientX; let going = false;
      const move = (m: PointerEvent) => { if (!going && Math.abs(m.clientX - x0) < 8) return; const r = strip.getBoundingClientRect(), from = list.indexOf(b), to = Math.max(0, Math.min(list.length - 1, Math.floor((m.clientX - r.left) / r.width * 100 / each))); if (!going) { going = true; el.setPointerCapture(m.pointerId); this.lifted = this.uid(b); this.select("button", from); } if (to !== from) this.move(from, to); };
      const up = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); if (going) { this.lifted = -1; this.hands.show(); } };
      addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
    };
    return h("div", { key: "strip", class: "strip" }, this.part === "button" && h("i", { key: "lit", class: "lit", style: `left:calc(${each * this.index}% + 2px);width:calc(${each}% - 4px)` }),
      list.map((b, i) => { const on = this.part === "button" && this.index === i; return h("button", { key: this.uid(b), class: `slot${on ? " on" : ""}${this.lifted === this.uid(b) ? " lifted" : ""}`, "aria-pressed": String(on), "aria-label": `Button ${i + 1}: ${b.label}`, style: `left:calc(${each * i}% + 2px);width:calc(${each}% - 4px)`, onpointerdown: (e: PointerEvent) => lift(e, b), onclick: () => this.select("button", i), onkeydown: (e: KeyboardEvent) => { if (!e.ctrlKey) return; const by = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0; if (by) { e.preventDefault(); this.move(i, i + by); } } }, h("i", { html: svg(b.icon, on ? ink(this.accent) : "#ffffff") }), h("span", null, b.label)); }),
      more && h("button", { key: "add", class: "slot plus", "aria-label": "Add a button", style: `left:calc(${each * list.length}% + 2px);width:calc(${each}% - 4px)`, onclick: () => this.addButton() }, "+"));
  }
  private pad() {
    const free = this.freeShape();
    return h("div", { key: "pad", class: this.on ? "pad" : "pad dark" }, this.strip(), this.edge("left"), this.edge("right"), this.edge("bottom"),
      h("div", { key: "shapes", class: `shapes${this.cfg.shape.length + (free ? 1 : 0) > 4 ? " many" : ""}` }, this.cfg.shape.map((g, i) => { const on = this.part === "shape" && this.index === i; return h("button", { key: this.uid(g), class: on ? "shape on" : "shape", "aria-pressed": String(on), "aria-label": `Shape ${g.shape}: ${g.label}`, onclick: () => this.select("shape", i) }, h("i", { html: this.sketch(g.shape, on ? ink(this.accent) : "#c9cad1") }), h("span", null, g.label)); }), free && h("button", { key: "add", class: "shape plus", "aria-label": "Add a shape", onclick: () => this.addShape(free) }, "+")));
  }

  // ---- The inspector on the right
  private actions(): V[] {
    const run = this.item.run as string, now = ACTIONS.find((a) => a.run === run)?.group ?? (APPS.some((a) => runOf(a.id) === run) ? "Apps" : "Command"), tab = this.tab ?? now;
    const use = (b: Button, to: string) => { this.tab = to; this.set(this.part === "button" ? { label: b.label, icon: b.icon, run: b.run } : { label: b.label, run: b.run }); };
    const found = APPS.filter((a) => a.label.toLowerCase().includes(this.find.trim().toLowerCase()));
    return [this.segments([...new Set(ACTIONS.map((a) => a.group)), "Apps", "Command"], tab, (v) => { this.tab = v; this.hands.show(); }),
      tab === "Command" ? h("div", { key: "cmd", class: "stack" }, h("p", { class: "caption" }, "Runs in a shell, as you"), this.field("Command", run, (v) => this.set({ run: v }), "notify-send hello", "mono"))
      : tab === "Apps" ? h("div", { key: "apps", class: "stack" }, this.field("Find an app", this.find, (v) => { this.find = v; this.hands.show(); }), found.length ? h("div", { class: "tiles" }, found.map((a) => this.tile(a.id, a.label, appIcon(a.icon, run === runOf(a.id) ? ink(this.accent) : a.color), run === runOf(a.id), () => use({ label: a.label, icon: ICON[a.icon] ? a.icon : "star", run: runOf(a.id) }, "Apps")))) : h("p", { class: "caption" }, "No app found"))
      : h("div", { key: tab, class: "tiles" }, ACTIONS.filter((a) => a.group === tab).map((a) => this.tile(a.label, a.label, svg(a.icon), run === a.run, () => use(a, a.group)))),
      h("div", { key: "foot", class: "ends" }, h("button", { class: "pill bad", onclick: () => this.remove() }, "Remove"), h("button", { class: "pill", disabled: !run, onclick: () => this.hands.attempt(run) }, "Try it"))];
  }
  private hero(pic: string, caption: string) { return h("div", { key: "hero", class: "hero" }, h("button", { class: "face", "aria-label": "Change the picture", "aria-expanded": String(this.picture), html: pic, onclick: () => { this.picture = !this.picture; this.hands.show(); } }), h("div", null, h("span", { class: "caption" }, caption), this.field("Name", this.item.label, (v) => this.set({ label: v }), "Name", "name"))); }
  private editor(): V[] {
    const dark = ink(this.accent);
    if (this.part === "button") { const b = this.item as Button; return [this.hero(svg(b.icon, dark), `Button ${this.index + 1}`), this.picture ? h("div", { key: "icons", class: "icons" }, Object.keys(ICON).map((name) => h("button", { key: name, class: b.icon === name ? "on" : "", "aria-label": `Icon ${name}`, "aria-pressed": String(b.icon === name), html: svg(name), onclick: () => this.set({ icon: name }) }))) : null!, ...this.actions()].filter(Boolean); }
    if (this.part === "shape") { const g = this.item as Gesture, teach = () => { if (!/^\S+$/.test(this.fresh)) return; const name = this.fresh; this.fresh = ""; this.hands.learn(name); };
      return [this.hero(this.sketch(g.shape, dark), "Shape"), this.picture ? h("div", { key: "shapes", class: "stack" }, h("div", { class: "tiles five" }, this.known().map((name) => this.tile(name, name, this.sketch(name, g.shape === name ? dark : "#ffffff"), g.shape === name, () => this.set({ shape: name }), g.shape !== name && this.cfg.shape.some((one) => one.shape === name)))), h("p", { class: "caption" }, "Or teach Edgepad your own. Its name is one word"), h("form", { class: "row", onsubmit: (e: Event) => { e.preventDefault(); teach(); } }, this.field("New shape", this.fresh, (v) => { this.fresh = v; this.hands.show(); }, "heart"), h("button", { class: "pill", disabled: !/^\S+$/.test(this.fresh) }, "Teach"))) : null!, ...this.actions()].filter(Boolean); }
    if (this.part === "general") return [h("h2", { key: "t" }, "General"), h("p", { key: "c", class: "caption" }, "While Alt is held, show"), h("div", { key: "hud", class: "options" }, [["pad", "The whole pad"], ["minimal", "The pad for buttons and shapes only"], ["action", "Just the action"], ["off", "Nothing"]].map(([v, name]) => h("button", { key: v, class: this.cfg.hud === v ? "option on" : "option", "aria-pressed": String(this.cfg.hud === v), onclick: () => this.set({ hud: v }) }, name))),
      h("p", { key: "c2", class: "caption" }, "Colour"), h("div", { key: "colours", class: "colours" }, ["auto", "#ffffff", "#ffb59d", "#f2c14e", "#95d5a7", "#82d3e2", "#e4b7f3"].map((v) => h("button", { key: v, class: `${v === "auto" ? "auto" : ""}${this.cfg.accent === v ? " on" : ""}`, "aria-pressed": String(this.cfg.accent === v), "aria-label": v === "auto" ? "Follow the wallpaper" : v, style: `background:${v === "auto" ? THEME : v}`, onclick: () => this.set({ accent: v }) }, v === "auto" ? "Auto" : ""))),
      this.number("Wait before showing", "ms", "show_after_ms", 0, 1000, 50), this.number("Height above the screen's edge", "px", "margin", 0, 1000, 10), this.number("Width of the edges", "mm", "edge_mm", 5, 20, 0.5), this.number("Finger movement from 0 to 100%", "mm", "travel_mm", 20, 120, 5)];
    const e = this.item as Edge, sides = this.part === "bottom" ? ["left", "right"] : ["down", "up"];
    return [h("h2", { key: "t" }, { left: "Left edge", right: "Right edge", bottom: "Bottom edge" }[this.part]), h("div", { key: "options", class: "options" }, Object.entries(SLIDERS).map(([name, s]) => h("button", { key: name, class: e.slider === name ? "option on" : "option", "aria-pressed": String(e.slider === name), onclick: () => { if (e.slider === name) return; const next: Edge = { slider: name }; if (s.kind === "Steps") next.step_mm = s.step; if (name === "custom") Object.assign(next, { down: "", up: "", down_label: "Back", up_label: "Forward" }); this.cfg[this.part as "left"] = next; this.touch(); } }, h("i", { html: svg(sliderIcon(name)) }), s.label))),
      e.step_mm !== undefined ? this.number("Finger movement for one step", "mm", "step_mm", 2, 40, 1) : null!,
      ...(e.slider === "custom" ? (["down", "up"] as const).map((end, i) => h("div", { key: end, class: "stack" }, h("p", { class: "caption" }, `Sliding ${sides[i]}: name and command`), this.field(`Name ${end}`, e[`${end}_label`] ?? "", (v) => this.set({ [`${end}_label`]: v }), "Name"), this.field(`Command ${end}`, e[end] ?? "", (v) => this.set({ [end]: v }), "Command", "mono"))) : [])].filter(Boolean);
  }
  view(): V {
    const say = this.message || (this.changed ? "Unsaved changes" : "");
    return h("div", { key: "settings", class: "settings", role: "dialog", "aria-label": "Edgepad settings", style: `--accent:${this.accent};--ink:${ink(this.accent)}` },
      h("div", { class: "side" }, h("header", null, h("h1", null, "Edgepad"), h("button", { class: this.on ? "power on" : "power", role: "switch", "aria-checked": String(this.on), "aria-label": "Edgepad", onclick: () => { this.on = !this.on; this.hands.power(this.on); this.hands.show(); } }, this.on ? "On" : "Off", h("i", null, h("i"))), h("button", { class: this.part === "general" ? "pill on" : "pill", onclick: () => this.select("general") }, "General"), h("button", { class: "x", "aria-label": "Close", html: svg("close"), onclick: () => this.hands.close() })),
        h("div", { class: "middle" }, this.pad(), h("p", { class: "caption" }, this.on ? "Click any part to change it. Drag the buttons to reorder them." : "Edgepad is off, so Alt and the touchpad work as usual.")),
        h("div", { class: say ? "foot say" : "foot", role: "status" }, h("span", { class: this.failed ? "bad" : "" }, say), this.changed && h("button", { key: "undo", class: "pill", onclick: () => this.revert() }, "Undo"), this.changed && h("button", { key: "save", class: "pill on", onclick: () => this.save() }, "Save"))),
      h("div", { class: "inspector" }, this.editor()));
  }
}
