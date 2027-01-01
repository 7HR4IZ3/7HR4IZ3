import { defaults, sliderOf, type Config, type Edge } from "./config";
import { Demo } from "./demo";
import { Desk } from "./desk";
import { Engine, type Event, type Layout, type Touch, type Zone } from "./engine";
import { anything, draw as drawHud, Motion, place, type Frame, type Pill, type Status } from "./hud";
import { Settings } from "./settings";
import { builtin, learned, recognize, type Pt, type Template } from "./shape";
import { draw, h } from "./view";

const $ = (id: string) => document.getElementById(id)!;
const screen = $("screen"), stage = $("stage"), hud = $("hud") as unknown as SVGSVGElement, glass = $("glass"), dim = $("dim"), cursor = $("cursor"), touchpad = $("touchpad"), finger = $("finger"), alt = $("alt"), room = $("settings"), lesson = $("lesson"), backing = $("backing");
const small = () => touchpad.offsetParent === null;
/** The touchpad's size, as the project's own demo and tests have it. */
const W = 130, H = 78, FADE_MS = 110, NOTE_MS = 1100, EXAMPLES = 3;

// ---- The app, ported from edgepad/main.blood
let config: Config = defaults();
const mine: Template[] = [];
const width = (e: Edge, edge: number) => e.slider === "off" ? 0 : edge;
const layoutOf = (c: Config): Layout => { const edge = Math.min(c.edge_mm, Math.min(W, H) / 4); return { w: W, h: H, top: c.button.length ? edge : 0, left: width(c.left, edge), right: width(c.right, edge), bottom: width(c.bottom, edge), buttons: c.button.length }; };
/** The learned and built-in templates for every shape in the settings. */
const templatesOf = (c: Config) => c.shape.flatMap((g) => { const saved = mine.filter((t) => t.name === g.shape); return saved.length ? saved : [builtin(g.shape)].filter((t): t is Template => !!t); });
const st: Status = { volume: 0.4, muted: false, brightness: 0.88, pill: { is: "None" }, held: false, dial: 0, prompt: "", guess: null, accent: "#adc6ff" };
const engine = new Engine(layoutOf(config));
let templates = templatesOf(config), motion = new Motion(config, engine, st), steps = 0, heldAt = 0, pillUntil = 0, alpha = 0, dirty = true, moving = false, visible = false, dry = false;
let learning = "", examples: Template[] = [], on = true;
const note = (good: boolean, icon: string | null, shape: string, text: string, now: number) => { st.pill = { is: "Note", good, icon, shape, text }; pillUntil = now + NOTE_MS; };
const edgeOf = (zone: Zone) => sliderOf(zone === "Left" ? config.left : zone === "Right" ? config.right : config.bottom);
const guess = () => { const m = recognize(engine.trail, templates); const i = m ? config.shape.findIndex((g) => g.shape === m.name) : -1; return i < 0 ? null : i; };

const slide = (zone: Zone, mm: number, now: number) => {
  const s = edgeOf(zone), part = mm / config.travel_mm;
  if (s.kind === "Volume") { if (part > 0) st.muted = false; st.volume = Math.min(1, Math.max(0, st.volume + part)); st.pill = { is: "Volume" }; }
  // 0% turns some screens off, so stop at 1%.
  else if (s.kind === "Brightness") { st.brightness = Math.min(1, Math.max(0.01, st.brightness + part)); st.pill = { is: "Brightness" }; }
  else if (s.kind === "Steps") {
    steps += mm; st.dial += mm;
    while (Math.abs(steps) >= s.step) { const up = steps > 0; steps += up ? -s.step : s.step; run(up ? s.up : s.down, false); const was: Pill = st.pill; st.pill = { is: "Step", zone, up, count: (was.is === "Step" && was.zone === zone && was.up === up ? was.count : 0) + 1 }; }
  }
  pillUntil = now + NOTE_MS; later();
};
const drawn = (now: number) => {
  if (learning) { examples.push(learned(learning, engine.trail)); templates = [learned(learning, engine.trail)]; const done = examples.length; st.prompt = `Draw ${learning} again: ${done} of ${EXAMPLES}`; note(true, null, learning, done < EXAMPLES ? st.prompt : `Learned ${learning}`, now); return; }
  const i = guess(); if (i === null) { note(false, null, "", "No match", now); Demo.did("no"); return; }
  const g = config.shape[i]; note(true, null, g.shape, g.label, now); run(g.run, true); if (!dry) Demo.did("wow");
};
const handle = (ev: Event, now: number) => {
  dirty = true;
  if (ev.is === "SlideStart") { steps = 0; st.dial = 0; const kind = edgeOf(ev.zone).kind; st.pill = { is: kind === "Volume" ? "Volume" : kind === "Brightness" ? "Brightness" : "None" }; pillUntil = now + NOTE_MS; }
  else if (ev.is === "SlideMove") slide(ev.zone, ev.mm, now);
  else if (ev.is === "SlideEnd") { if (!dry) Demo.did("yes"); }
  else if (ev.is === "Run") { const b = config.button[ev.button]; note(true, b.icon, "", b.label, now); run(b.run, true); if (!dry) Demo.did("yes"); }
  else if (ev.is === "Drawn") drawn(now);
  else if (ev.is === "Tap" && !dry) click();
};

// ---- The hold key: hold it, or click it to keep it down
let latched = true, pressed = false, lifted = false, liftAt = 0, backAt = 0;
const wanted = () => on && (latched || pressed) && !lifted && !settings.open;
const hold = () => {
  const now = performance.now(), down = wanted(); alt.classList.toggle("down", (latched || pressed) && !lifted); alt.setAttribute("aria-pressed", String(latched || pressed)); document.body.classList.toggle("held", down);
  const p = place(engine, frame()); glass.style.cssText = down && (small() || config.hud === "pad") ? `left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px` : "display:none";
  backing.style.cssText += `;left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px`;
  if (down === st.held) return; st.held = down; dirty = true;
  if (down) { heldAt = now; lifted = false; } else if (engine.mode !== "Idle" && engine.finger) for (const ev of engine.step([engine.finger], false, now)) handle(ev, now);
};
/** With the key clicked down, step aside for a moment so that what just happened can be seen, as letting go would. */
const aside = (now: number) => { if (latched && !pressed && !learning) { liftAt = now + 620; backAt = now + 3000; } };
const run = (cmd: string, once: boolean) => { if (dry) return; const big = desk.run(cmd); if (once && (big || small())) aside(performance.now()); };

// ---- The made-up desktop
let flash = () => {};
const desk = new Desk(st, () => later(), () => { const copy = stage.cloneNode(true) as HTMLElement; copy.querySelectorAll(".toast, .over").forEach((el) => el.remove()); copy.removeAttribute("id"); copy.className = "stage"; copy.style.cssText = `width:${stage.clientWidth}px;height:${stage.clientHeight}px;transform:scale(${112 / stage.clientWidth})`; copy.inert = true; desk.shot = copy; screen.classList.remove("flash"); void screen.offsetWidth; screen.classList.add("flash"); flash(); flash = Demo.after(450, () => screen.classList.remove("flash")); });
let due = false;
const later = () => { if (!due) { due = true; Demo.after(0, show); } };
const show = () => {
  due = false; draw(stage, ...desk.view(stage.clientWidth, stage.clientHeight - 32, () => open(true))); dim.style.opacity = `${(1 - st.brightness) ** 1.25 * 0.76}`;
  draw(room, settings.open && !settings.hidden ? settings.view() : null); draw(lesson, learning ? h("div", { key: "lesson", class: "lesson" }, h("b", null, `Draw “${learning}” three times`), h("button", { class: "pill", onclick: () => taught(false) }, "Cancel")) : null);
  const inside = settings.open && !settings.hidden; screen.inert = inside; $("deck").inert = inside; hold();
};

// ---- The settings window
const settings = Object.assign(new Settings(config, {
  show: () => later(), close: () => open(false), shapes: () => mine,
  save: (c) => { config = c; engine.layout = layoutOf(c); templates = templatesOf(c); st.accent = settings.accent; motion = new Motion(config, engine, st); dirty = true; document.body.style.setProperty("--accent", st.accent); Demo.did("yes"); },
  power: (to) => { on = to; },
  attempt: (cmd) => { settings.hidden = true; lifted = true; backAt = 0; desk.run(cmd); show(); Demo.after(2400, () => { settings.hidden = false; lifted = false; show(); }); },
  learn: (name) => { learning = name; examples = []; templates = []; st.prompt = `Draw ${name}`; st.pill = { is: "None" }; settings.open = false; latched = true; lifted = false; config = { ...config, hud: "pad" }; show(); },
}), { open: false, hidden: false });
const taught = (yes: boolean) => {
  if (yes) { for (let i = mine.length; i--;) if (mine[i].name === learning) mine.splice(i, 1); mine.push(...examples); settings.message = `Learned "${learning}". Pick it from the shapes to use it.`; settings.failed = false; }
  learning = ""; st.prompt = ""; examples = []; config = { ...config, hud: saved.hud }; templates = templatesOf(config); open(true); if (yes) Demo.did("wow");
};
let saved = config;
const open = (yes: boolean) => { touched = true; stopTour(); if (yes) saved = config; settings.open = yes; settings.hidden = false; lifted = false; show(); if (yes) room.querySelector<HTMLElement>(".x")?.focus({ preventScroll: true }); };

// ---- Fingers, on the touchpad or on its picture
let touched = false, stopTour = () => {};
const frame = (): Frame => { const w = screen.clientWidth, hh = screen.clientHeight, pad = Math.min(600, w - (w < 500 ? 16 : 40), (hh - (hh < 240 ? 39 : 46)) * W / H), free = Math.max(0, hh - 32 - pad * H / W - 20); return { w, h: hh, pad, foot: (hh < 240 ? 4 : 8) + Math.min(free, free * config.margin / 1000) }; };
const downs = new Map<number, Touch>(); let pointer = { x: 0.66, y: 0.42, moved: 0, from: 0 };
const feed = (now = performance.now()) => { for (const ev of engine.step([...downs.values()], st.held, now)) handle(ev, now); if (config.hud === "action" && engine.mode === "Draw") st.guess = guess(); dirty = true; };
const click = () => { const r = screen.getBoundingClientRect(); glass.style.pointerEvents = "none"; const at = document.elementFromPoint(r.left + pointer.x * r.width, r.top + pointer.y * r.height) as HTMLElement | null; glass.style.pointerEvents = ""; const hit = at?.closest<HTMLElement>("button, textarea, input"); if (hit) { hit.focus({ preventScroll: true }); if (hit.tagName === "BUTTON") hit.click(); } else at?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); };
const aim = () => { cursor.style.left = `${pointer.x * 100}%`; cursor.style.top = `${pointer.y * 100}%`; };
const bind = (el: HTMLElement, box: () => { left: number; top: number; width: number; height: number }) => {
  const mm = (e: PointerEvent): Touch => { const r = box(); return { x: Math.min(W, Math.max(0, (e.clientX - r.left) / r.width * W)), y: Math.min(H, Math.max(0, (e.clientY - r.top) / r.height * H)), id: e.pointerId }; };
  let free = -1, last = { x: 0, y: 0 };
  el.addEventListener("pointerdown", (e) => {
    if (e.button) return; e.preventDefault(); el.setPointerCapture(e.pointerId); touched = true; stopTour(); if (document.activeElement instanceof HTMLElement && document.activeElement !== el) document.activeElement.blur(); el.focus({ preventScroll: true });
    if (lifted && latched && !settings.open) { lifted = false; backAt = liftAt = 0; hold(); } else if (liftAt) { liftAt = backAt = 0; }
    if (!st.held) { free = e.pointerId; last = { x: e.clientX, y: e.clientY }; pointer.moved = 0; pointer.from = performance.now(); document.body.classList.add("pointing"); }
    downs.set(e.pointerId, mm(e)); feed();
  });
  el.addEventListener("pointermove", (e) => {
    if (!downs.has(e.pointerId)) return; for (const one of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { downs.set(e.pointerId, { ...mm(one), id: e.pointerId }); if (st.held) feed(); }
    if (e.pointerId === free && !st.held) { const dx = e.clientX - last.x, dy = e.clientY - last.y; last = { x: e.clientX, y: e.clientY }; pointer.moved += Math.hypot(dx, dy); pointer.x = Math.min(0.99, Math.max(0, pointer.x + dx * 1.9 / screen.clientWidth)); pointer.y = Math.min(0.97, Math.max(0, pointer.y + dy * 1.9 / screen.clientHeight)); aim(); }
  });
  const up = (e: PointerEvent) => { if (!downs.delete(e.pointerId)) return; feed(); if (e.pointerId === free) { free = -1; if (!st.held && e.type === "pointerup" && pointer.moved < 4 && performance.now() - pointer.from < 250) click(); } };
  el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
};
bind(touchpad, () => touchpad.getBoundingClientRect());
bind(glass, () => { const r = screen.getBoundingClientRect(), p = place(engine, frame()); return { left: r.left + p.x, top: r.top + p.y, width: p.w, height: p.h }; });

let pressAt = 0;
alt.addEventListener("pointerdown", (e) => { e.preventDefault(); alt.setPointerCapture(e.pointerId); touched = true; stopTour(); pressAt = performance.now(); if (lifted) { lifted = false; liftAt = backAt = 0; latched = true; pressAt = -1; } else if (!latched) pressed = true; hold(); });
const letGo = () => { if (!pressAt) return; const short = performance.now() - pressAt < 350; if (pressAt > 0) { if (pressed) { pressed = false; latched = short; } else latched = false; } pressAt = 0; hold(); };
alt.addEventListener("pointerup", letGo); alt.addEventListener("pointercancel", letGo);
alt.addEventListener("click", (e) => { if (e.detail === 0) { touched = true; stopTour(); latched = !latched; lifted = false; hold(); } });

/** From the keyboard: the edges with the arrows, the buttons with 1 to 8 and the shapes with A, S, D and F. */
let keyed: Touch | null = null, rest = () => {};
const type = (e: KeyboardEvent) => {
  const now = performance.now(), down = (x: number, y: number) => { keyed = { x, y, id: -1 }; downs.set(-1, keyed); feed(now); }, done = () => { keyed = null; downs.delete(-1); feed(); };
  const n = Number(e.key), s = "asdf".indexOf(e.key.toLowerCase());
  if (n >= 1 && n <= config.button.length) { down((n - 0.5) / config.button.length * W, 4); Demo.after(160, done); return true; }
  if (s >= 0 && config.shape[s]) { const t = templates.find((one) => one.name === config.shape[s].shape); if (!t) return false; const at = (p: Pt) => ({ x: 65 + p.x * 32, y: 40 + p.y * 32 }); let i = 0; const go = () => { const p = at(t.points[i]); down(p.x, p.y); if (++i < t.points.length) Demo.after(9, go); else done(); }; go(); return true; }
  const by = ({ ArrowUp: [0, -2.5], ArrowDown: [0, 2.5], ArrowLeft: [-5, 0], ArrowRight: [5, 0] } as Record<string, number[]>)[e.key]; if (!by) return false;
  const side = by[0] === 0; if (!keyed) down(side ? (e.shiftKey ? 4 : W - 4) : W / 2, side ? H / 2 : H - 4);
  down(keyed!.x + by[0], keyed!.y + by[1]); rest(); rest = Demo.after(520, done); return true;
};
addEventListener("pointerdown", () => document.body.classList.remove("tabbing"), true);
addEventListener("keydown", (e) => {
  document.body.classList.toggle("tabbing", e.key === "Tab" || document.body.classList.contains("tabbing"));
  const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
  if (e.key === "Alt" && !settings.open) { e.preventDefault(); if (!e.repeat) { touched = true; stopTour(); pressed = true; lifted = false; hold(); } return; }
  if (e.key === "Escape") { if (learning) taught(false); else if (settings.open) open(false); else if (desk.over) { desk.over = ""; show(); } else return; e.preventDefault(); return; }
  if (st.held && !typing && !e.ctrlKey && !e.metaKey && /^([1-8asdf]|Arrow(Up|Down|Left|Right))$/i.test(e.key)) { touched = true; stopTour(); if (type(e)) e.preventDefault(); }
});
addEventListener("keyup", (e) => { if (e.key === "Alt" && pressed) { e.preventDefault(); pressed = false; hold(); } });
addEventListener("blur", () => { if (pressed && !pressAt) { pressed = false; hold(); } });

// ---- `edgepad demo`: the overlay with a simulated finger, until someone touches it. Ported from App.demo.
const legs = [[125, 60, 125, 35], [5, 65, 5, 35], [12, 6, 66, 6], [45, 72, 90, 72], null] as const;
const tour = () => {
  if (Demo.still || touched || !st.held) return; let leg = 0, at = performance.now() + 200; dry = true; const was = [st.volume, st.brightness];
  const stop = Demo.frame((now) => {
    if (leg === legs.length) { end(); return; } if (now < at) return;
    const l = legs[leg], t = Math.min((now - at) / 1300, 1), turn = t * 2 * Math.PI - 1.57, x = l ? l[0] + (l[2] - l[0]) * t : 65 + 17 * Math.cos(turn), y = l ? l[1] + (l[3] - l[1]) * t : 39 + 17 * Math.sin(turn);
    if (t >= 1) { downs.delete(-2); feed(now); leg++; at = now + 700; } else { downs.set(-2, { x, y, id: -2 }); feed(now); }
  });
  const end = () => { stop(); downs.delete(-2); engine.step([], false, performance.now()); dry = false; stopTour = () => {}; dirty = true; later(); };
  stopTour = () => { end(); st.pill = { is: "None" }; pillUntil = 0; [st.volume, st.brightness] = was; };
};

// ---- Every frame
let beat = 0;
const paint = (now: number, dt: number) => {
  if (liftAt && now >= liftAt && engine.mode === "Idle") { liftAt = 0; lifted = true; hold(); }
  if (lifted && backAt && now >= backAt && !desk.over) { backAt = 0; lifted = false; hold(); }
  if (pillUntil && now >= pillUntil && engine.mode === "Idle") { pillUntil = 0; st.pill = { is: "None" }; dirty = true; if (learning && examples.length >= EXAMPLES) { taught(true); return; } }
  const shown = config.hud !== "off" && !(settings.open && !settings.hidden) && ((st.held && (now - heldAt >= config.show_after_ms || engine.mode !== "Idle")) || pillUntil > 0) && anything(config, engine, st);
  if (shown && !visible) { visible = true; alpha = 0; motion = new Motion(config, engine, st); dirty = true; }
  if (visible) {
    const ms = Demo.still ? 1000 : Math.min(FADE_MS, Math.max(1, dt * 1000)), goal = shown ? 1 : 0, was = alpha; alpha = shown ? Math.min(1, alpha + ms / FADE_MS) : Math.max(0, alpha - ms / FADE_MS);
    if (alpha !== was) { hud.style.opacity = `${alpha}`; backing.style.opacity = `${alpha}`; } if (shown) { moving = motion.step(config, engine, st, ms); if (moving) dirty = true; }
    // The last picture stays while fading out, instead of the pad vanishing at once.
    if (dirty && shown) { const f = frame(); hud.setAttribute("viewBox", `0 0 ${f.w} ${f.h}`); hud.innerHTML = drawHud(config, engine, st, motion, templates, f); dirty = false; backing.style.setProperty("--seen", `${Math.min(1, Math.max(0, (motion.pad - 0.6) / 0.35))}`); }
    if (alpha === 0 && goal === 0) { visible = false; hud.innerHTML = ""; }
  }
  const f = downs.size ? [...downs.values()][0] : null; finger.style.opacity = f ? "1" : "0"; if (f) finger.style.transform = `translate(${f.x / W * touchpad.clientWidth}px, ${f.y / H * touchpad.clientHeight}px)`;
  desk.tick(dt); if (++beat % 4 === 0) desk.move(stage, now);
};

const fonts = Promise.all(["400 14px Inter", "500 14px Inter", "600 14px Inter", '600 21px "Inter Display"'].map((f) => document.fonts.load(f))).catch(() => {});
fonts.then(() => {
  show(); aim(); heldAt = -1e9; Demo.frame(paint); paint(performance.now(), 0.016);
  new ResizeObserver(() => { dirty = true; show(); }).observe(screen); Demo.ready();
  Demo.after(1500, tour); if (Demo.place === "tv") Demo.every(16000, tour);
  addEventListener("contextmenu", (e) => { if (!(e.target instanceof HTMLInputElement)) e.preventDefault(); });
});
