import { commitsByHour, mostCommitsInAnHour } from "@/content/commits";
import { CrewRenderer, SkyRenderer, type Lamp, type Puff, type Rope, type Sprite } from "@/stage/gl";
import { clockText, lagosHour, lightAt, lightVariables, type Light, type Vec3 } from "@/stage/light";
import moves from "@/stage/moves.json";

/**
 * Runs everything that moves: the light, the view round the lake, the windows and
 * the crew. The windows are ordinary HTML standing in a circle around the visitor.
 * Places are in arc units: how far round the circle, and how far below eye level.
 */

type Move = { n: number; fps: number; stride?: number; climb?: number; seat?: number; loop?: number };
const MOVES = moves as Record<string, Move>;
const UNIT = 80; // atlas pixels to one unit of a crew member's own size
const HANDS = 2.03; // how high they hold things, in those units
const NAMES: Record<string, string> = { tobi: "Tobi", zuri: "Zuri", musa: "Musa", ada: "Ada", emeka: "Emeka", kemi: "Kemi" };
const CREW = ["zuri", "tobi", "ada", "musa", "emeka"];
/** The circle the windows stand on, and where the deck is, for a laptop and for a phone. Globals.css has the same numbers. */
const ROOM = { wide: { reach: 1150, floor: 352, middle: 0.455, tall: 880, across: 1180 }, small: { reach: 620, floor: 322, middle: 0.45, tall: 800, across: 390 } };

export type Box = { x: number; w: number; h: number };
type Window_ = { id: string; el: HTMLElement; home: number; x: number; y: number; lift: number; roll: number; w: number; h: number; state: "wait" | "moving" | "set"; lit: number; tint: Vec3; bare: boolean };
type Ledge = { x0: number; x1: number; y: number; on: Window_ | null };
type Step =
  | { do: "walk"; x: number; anim?: string; speed?: number }
  | { do: "climb"; x: number; y: number }
  | { do: "play"; anim: string; for: number; flip?: boolean }
  | { do: "call"; run: () => void };
type Agent = {
  id: number; who: string; x: number; y: number; flip: boolean; anim: string; at: number;
  steps: Step[]; done: (() => void) | null; busy: boolean; leaving: boolean; ledge: Ledge | null; rope: [x: number, top: number, bottom: number] | null; vy: number; air: boolean; hold: number;
};
export type Pad = { x: number; y: number };
export type Mode = "page" | "drive" | "held";
export type Status = {
  hour: number; live: boolean; clock: string; crew: number; mode: Mode; built: boolean; building: boolean; name: string; hint: string; holding: boolean;
  crawling: boolean; scene: boolean; here: string; over: boolean; set: string[];
};

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const between = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
const settle = (t: number) => 1 - (1 - t) ** 3;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** What the crew is up to, by hour, and how often each thing happens. */
const PHASES: [until: number, mix: Record<string, number>][] = [
  [4.6, { sleep: 6, sit: 2, sip: 1, hammer: 1, walk: 2 }],
  [6.2, { sleep: 4, sip: 3, walk: 2, sweep: 1 }],
  [8.2, { stretch: 5, sweep: 4, sip: 3, walk: 2 }],
  [12, { hammer: 4, paint: 4, walk: 4, sweep: 1 }],
  [14, { sit: 5, sip: 4, talk: 3, walk: 2 }],
  [17, { hammer: 4, paint: 4, walk: 4, talk: 1 }],
  [18.9, { sweep: 3, sit: 4, talk: 3, sip: 2, walk: 2 }],
  [21, { hammer: 3, walk: 3, talk: 3, sit: 2, paint: 1 }],
  [24, { hammer: 3, walk: 3, sit: 2, sip: 2, sleep: 1, paint: 2 }],
];
export const mixAt = (hour: number) => (PHASES.find(([until]) => hour < until) ?? PHASES[0])[1];
/** How busy my own year was at this hour, from 0 to 1. */
export const busyAt = (hour: number) => commitsByHour[Math.floor(hour) % 24][0] / mostCommitsInAnHour;

const tintOf = (el: HTMLElement): Vec3 => {
  const [r = 120, g = 150, b = 255] = (el.dataset.tint ?? "").split(",").map(Number);
  return [r, g, b].map((value) => (value / 255) ** 2.2) as Vec3;
};

export class Stage {
  private sky: SkyRenderer | null = null;
  private crew: CrewRenderer | null = null;
  private frame = 0;
  private last = 0;
  private time = 0;
  private listeners = new Set<(status: Status) => void>();
  private watchers = new Set<(stage: Stage) => void>();
  private agents: Agent[] = [];
  private ledges: Ledge[] = [];
  private puffs: (Puff & { vx: number; vy: number; age: number; life: number })[] = [];
  private tweens = new Set<{ t: number; for: number; step: (k: number) => void; end: () => void }>();
  private light: Light = lightAt(12);
  private hour: number | null = null;
  private shownHour = -1;
  private serial = 0;
  private stopped = false;
  private calm: boolean;

  /* the room */
  width = 0;
  height = 0;
  small = false;
  reach = ROOM.wide.reach;
  floor = ROOM.wide.floor;
  fit = 1;
  private middle = 400;
  private span = 600;
  windows = new Map<string, Window_>();
  private order: Window_[] = [];

  /* the view */
  private eye = { x: 0, pitch: 0, back: 0 };
  private aim = { x: 0, pitch: 0, back: 0 };
  private glance = { x: 0, y: 0, tx: 0, ty: 0 };
  private grip: { id: number; x: number; y: number; from: number; on: boolean; speed: number; last: number; at: number; touch: boolean; hold: Window_ | null; crew: Agent[] } | null = null;
  private calmUntil = 0;
  private overAt = -1e4;
  private snapAt = 0;
  private here = "";
  speed = 0;
  over = false;
  /** Someone has moved the view themselves, so the build stops steering it. */
  touched = false;

  mode: Mode = "page";
  me: Agent | null = null;
  pad: Pad = { x: 0, y: 0 };
  private hot: HTMLElement | null = null;
  private mine: Window_ | null = null;
  private sniffed = 0;
  /** Set while a phone is the remote: links that leave the site open there instead. */
  away: ((href: string, label: string) => void) | null = null;
  /** What the coder on top of the code window is doing. */
  coder: "type" | "sit" | "sip" | "wave" | "sleep" = "sit";
  private coderAt = 0;
  private staffed: number | null = null;
  /** For tests: never lower the quality. */
  patient = false;
  private pace = 1 / 60;
  private sincePace = 0;
  private sinceSky = 1;
  private level = 0;
  crawling = false;
  built = true;
  building = false;
  rush = 1;
  /** Someone pressed Skip: whatever is on its way lands now. */
  hurry = false;
  sceneReady: Promise<boolean>;

  private view: HTMLElement | null = null;
  private scene: HTMLElement | null = null;

  constructor(private root: { sky: HTMLCanvasElement; crew: HTMLCanvasElement; tag: HTMLElement }) {
    this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.resize();
    this.refresh();
    this.applyLight(true);
    this.sceneReady = this.load();
    this.listen(true);
    this.frame = requestAnimationFrame(this.tick);
  }

  private async load() {
    try {
      this.sky = new SkyRenderer(this.root.sky);
      this.crew = new CrewRenderer(this.root.crew);
      const cast = this.cast;
      await Promise.all([this.crew.load("kemi"), this.crew.load(cast[0]), this.crew.load(cast[1])]);
      if (this.stopped) return false;
      document.documentElement.dataset.scene = "on";
      void Promise.all(cast.slice(2).map((who) => this.crew!.load(who).catch(() => undefined)));
      this.staff(true);
      return true;
    } catch (error) {
      if (process.env.NODE_ENV !== "production") console.error("The scene could not start:", String(error).slice(0, 700));
      this.sky = null;
      this.crew = null;
      document.documentElement.dataset.scene = "off";
      this.tell();
      return false;
    }
  }
  private get cast() { return this.small ? CREW.slice(0, 3) : CREW; }

  dispose() {
    this.stopped = true;
    cancelAnimationFrame(this.frame);
    this.listen(false);
    this.sky?.dispose();
    this.crew?.dispose();
  }

  private listen(on: boolean) {
    const change = on ? "addEventListener" : "removeEventListener";
    window[change]("resize", this.resize);
    window[change]("keydown", this.onKey as EventListener);
    window[change]("pointermove", this.onMove as EventListener);
    window[change]("pointerup", this.onUp as EventListener);
    window[change]("pointercancel", this.onUp as EventListener);
  }
  private attend(view: HTMLElement, on: boolean) {
    const change = on ? "addEventListener" : "removeEventListener";
    view[change]("wheel", this.onWheel as EventListener, { passive: false } as AddEventListenerOptions);
    view[change]("pointerdown", this.onDown as EventListener);
    view[change]("focusin", this.onFocus as EventListener);
    view[change]("click", this.onClick as EventListener, { capture: true } as AddEventListenerOptions);
  }
  /** A page hands over the windows it holds, and the one to face first. */
  enter(view: HTMLElement, scene: HTMLElement, start?: string) {
    if (this.view) this.attend(this.view, false);
    this.view = view; this.scene = scene; this.shown = "";
    this.attend(view, true);
    this.resize();
    this.arrive(start);
  }
  leave(view: HTMLElement) {
    if (this.view !== view) return;
    this.attend(view, false);
    this.view = null; this.scene = null; this.windows = new Map(); this.grip = null; this.mine = null;
    this.refresh();
  }

  /* ---------- the room, and where things are in it ---------- */

  private resize = () => {
    this.width = document.documentElement.clientWidth;
    this.height = this.view?.clientHeight || window.innerHeight;
    const was = this.small;
    this.small = this.width < 760;
    const room = this.small ? ROOM.small : ROOM.wide;
    this.reach = room.reach;
    this.floor = room.floor;
    this.fit = clamp(Math.min(this.height / room.tall, this.width / room.across), 0.5, 1.5);
    this.middle = Math.round(this.height * room.middle);
    document.documentElement.style.setProperty("--fit", this.fit.toFixed(4));
    if (was !== this.small) this.sync();
    this.measureSpan();
    this.sinceSky = 1;
  };
  /** How much of the circle fits on screen, in arc units each way. */
  private measureSpan() {
    let angle = 0.05;
    while (angle < 1.9 && (this.reach * Math.sin(angle) * this.reach) / Math.max(60, this.eye.back + this.reach * Math.cos(angle)) * this.fit < this.width / 2) angle += 0.02;
    this.span = angle * this.reach;
  }

  /** Read the windows again. Call it after the page changes. */
  sync = () => {
    const found = new Map<string, Window_>();
    this.scene?.querySelectorAll<HTMLElement>("[data-window]").forEach((el) => {
      const id = el.dataset.window!;
      const [x, w, h, xs, ws, hs] = (el.dataset.box ?? "").split(",").map(Number);
      const box = this.small ? { x: xs, w: ws, h: hs } : { x, w, h };
      const old = this.windows.get(id);
      if (old && old.el === el) {
        const moved = old.home !== box.x;
        Object.assign(old, { home: box.x, w: box.w, h: box.h });
        if (moved) { const from = old.x; if (old.state === "set" && !this.calm && this.built) void this.tween(0.7, (k) => { old.x = lerp(from, old.home, smooth(k)); this.pose(old); }).then(this.refresh); else { old.x = box.x; this.pose(old); } }
        found.set(id, old);
        return;
      }
      const wait = el.dataset.wait !== undefined;
      const made: Window_ = { id, el, home: box.x, x: box.x, y: this.rest(box.h), lift: 0, roll: 0, w: box.w, h: box.h, state: wait ? "wait" : "set", lit: wait ? 0 : 1, tint: tintOf(el), bare: el.dataset.bare !== undefined };
      found.set(id, made);
      this.pose(made);
    });
    this.windows = found;
    this.refresh();
    if (this.me && this.me.ledge && !this.ledges.includes(this.me.ledge)) { this.me.ledge = null; this.me.air = true; }
  };
  /** Where a window's middle hangs, a little above eye level. */
  private rest(h: number) { return Math.min(-18, this.floor - (this.small ? 104 : 128) - h / 2); }
  private pose(one: Window_) {
    const { style } = one.el;
    one.el.toggleAttribute("data-moving", one.state === "moving");
    if (one.x === one.home && !one.lift && !one.roll) { style.removeProperty("--at"); style.removeProperty("--up"); style.removeProperty("--roll"); return; }
    style.setProperty("--at", `${(one.x / this.reach).toFixed(5)}rad`);
    style.setProperty("--up", `${one.lift.toFixed(1)}px`);
    style.setProperty("--roll", `${one.roll.toFixed(4)}rad`);
  }
  private top(one: Window_) { return one.y + one.lift - one.h / 2; }
  /** Work out again what can be walked on. */
  private refresh = () => {
    this.order = [...this.windows.values()].sort((a, b) => a.x - b.x);
    const ends = this.order.length ? [this.order[0].x - 900, this.order[this.order.length - 1].x + 900] : [-2400, 2400];
    const before = this.ledges;
    this.ledges = [{ x0: ends[0] - 1200, x1: ends[1] + 1200, y: this.floor, on: null }, ...this.order.filter((one) => one.state === "set" && !one.bare).map((one) => ({ x0: one.x - one.w / 2 + 14, x1: one.x + one.w / 2 - 14, y: this.top(one), on: one }))];
    for (const agent of this.agents) {
      if (!agent.ledge) continue;
      const old = before.find((ledge) => ledge === agent.ledge) ?? agent.ledge;
      const same = this.ledges.find((ledge) => ledge.on === old.on);
      if (same) { agent.ledge = same; if (!agent.rope && !agent.air) agent.y = same.y; } else { agent.ledge = null; agent.air = true; agent.vy = 0; agent.rope = null; if (!agent.busy) agent.steps = []; }
    }
    this.look();
  };
  private get size() { return (this.small ? 74 : 98) / (UNIT * 2.05); }
  private get unit() { return this.size * UNIT; }

  private facing() {
    const yaw = this.eye.x / this.reach + this.glance.y;
    const pitch = this.eye.pitch + this.glance.x;
    return { yaw, pitch };
  }
  /** From a place in the room to a place on screen. */
  private project(x: number, y: number, on?: Window_ | null) {
    const { reach } = this;
    const { yaw, pitch } = this.facing();
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const at = (angle: number, u: number) => {
      const a = angle - yaw;
      const px = u * Math.cos(a) + reach * Math.sin(a);
      const pz = u * Math.sin(a) - reach * Math.cos(a);
      const s = reach / Math.max(40, this.eye.back - (y * sp + pz * cp));
      return [this.width / 2 + px * s * this.fit, this.middle + (y * cp - pz * sp) * s * this.fit, s * this.fit, Math.cos(a)] as const;
    };
    const round = at(x / reach, 0);
    const one = on ?? this.order.find((item) => item.state !== "wait" && !item.bare && Math.abs(x - item.x) < item.w / 2 + 34);
    if (!one) return round;
    const t = on ? 1 : clamp((this.floor - y) / Math.max(1, this.floor - one.y - one.h / 2), 0, 1);
    const flat = at(one.x / reach, x - one.x);
    return [lerp(round[0], flat[0], t), lerp(round[1], flat[1], t), lerp(round[2], flat[2], t), round[3]] as const;
  }
  private inView(x: number, margin = 0) { return Math.abs(x - this.eye.x) < this.span + margin; }

  /* ---------- time and light ---------- */

  get now() { return this.hour ?? lagosHour(); }
  get lighting() { return this.light; }
  setHour(hour: number | null) { this.hour = hour; this.applyLight(true); this.staff(); }
  /** Glide to another hour, so the sun can be seen to move. */
  async slideTo(hour: number | null) {
    const from = this.now;
    const to = hour ?? lagosHour();
    if (this.calm) { this.setHour(hour); return; }
    const way = ((to - from + 36) % 24) - 12;
    await this.tween(clamp(Math.abs(way) / 7, 0.5, 1.5), (k) => { this.hour = (from + way * smooth(k) + 24) % 24; this.applyLight(true); });
    this.setHour(hour);
  }
  private applyLight(force = false) {
    const now = this.now;
    if (!force && Math.abs(now - this.shownHour) < 1 / 120) return;
    this.shownHour = now;
    this.light = lightAt(now);
    const { style } = document.documentElement;
    for (const [name, value] of Object.entries(lightVariables(this.light))) style.setProperty(name, value);
    document.documentElement.dataset.night = this.light.night > 0.5 ? "" : "no";
    this.sinceSky = 1;
    this.tell();
  }

  /* ---------- telling the page ---------- */

  subscribe(listener: (status: Status) => void) { this.listeners.add(listener); listener(this.status()); return () => { this.listeners.delete(listener); }; }
  /** Called on every frame that is drawn. */
  watch(watcher: (stage: Stage) => void) { this.watchers.add(watcher); return () => { this.watchers.delete(watcher); }; }
  private status(): Status {
    const hour = this.now;
    return {
      hour, live: this.hour === null, clock: clockText(hour), crew: this.wanted(), mode: this.mode, built: this.built, building: this.building,
      name: this.me ? NAMES[this.me.who] : "", hint: this.hot ? (this.hot.getAttribute("aria-label") || this.hot.textContent || "").trim().slice(0, 48) : "", holding: !!this.mine,
      crawling: this.crawling, scene: !!this.crew && document.documentElement.dataset.scene === "on", here: this.here, over: this.over, set: [...this.windows.values()].filter((one) => one.state === "set").map((one) => one.id),
    };
  }
  tell() { const status = this.status(); this.listeners.forEach((listener) => listener(status)); }

  private tween(seconds: number, step: (k: number) => void = () => undefined) {
    return new Promise<void>((end) => { this.tweens.add({ t: 0, for: Math.max(0.001, seconds), step, end }); });
  }
  wait(seconds: number) { return this.tween(seconds); }

  /* ---------- looking round ---------- */

  get at() { return this.eye.x; }
  get angle() { return this.facing().yaw; }
  private limit(x: number) {
    if (!this.order.length) return 0;
    return clamp(x, this.order[0].home, this.order[this.order.length - 1].home);
  }
  private nearest(x: number) { return this.order.reduce<Window_ | null>((best, one) => (!best || Math.abs(one.x - x) < Math.abs(best.x - x) ? one : best), null); }
  private look() {
    const near = this.nearest(this.aim.x);
    if (near && near.id !== this.here) { this.windows.get(this.here)?.el.removeAttribute("data-here"); this.here = near.id; near.el.dataset.here = ""; this.tell(); }
  }
  /** Turn to face a window. */
  go(id: string, now = false) {
    const one = this.windows.get(id);
    if (!one) return;
    this.touched = true;
    this.face(one.x, now);
    if (this.over) this.overview(false); else this.back(0);
  }
  /** Home starts a little further back, so the first look takes in the apps on either side. */
  settleBack() { this.back(this.calm ? 0 : this.small ? 0.34 : 0.3); }
  /** Face a direction without it counting as the visitor's own choice. */
  face(x: number, now = false) { this.aim.x = this.limit(x); if (now || this.calm) this.eye.x = this.aim.x; this.look(); }
  step(by: number) {
    const near = this.nearest(this.aim.x);
    const next = this.order[clamp(this.order.indexOf(near!) + by, 0, this.order.length - 1)];
    if (next) this.go(next.id);
  }
  /** Spin the view by a number of arc units, as a jog wheel does. */
  spin(by: number) { this.touched = true; this.aim.x = this.limit(this.aim.x + by); this.snapAt = this.time + 0.35; this.look(); }
  /** What the one sitting on the code is doing. */
  seat(doing: Stage["coder"]) { this.coder = doing; }
  /** Step back until most of the room shows, or come back in. */
  overview(on: boolean) { this.over = on; if (on) this.overAt = performance.now(); this.back(on ? (this.small ? 1.5 : 1.05) : 0); this.tell(); }
  back(by: number) { this.aim.back = by * this.reach; if (this.calm) this.eye.back = this.aim.back; }

  private canScroll(target: EventTarget | null, by: number) {
    for (let el = target as HTMLElement | null; el && el !== this.view; el = el.parentElement) {
      if (el.dataset?.scroll === undefined) continue;
      if (by < 0 ? el.scrollTop > 1 : el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
    }
    return false;
  }
  private onWheel = (event: WheelEvent) => {
    if (event.ctrlKey) return;
    const along = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (along === event.deltaY && this.canScroll(event.target, event.deltaY)) return;
    event.preventDefault();
    if (this.mode === "held") return;
    const line = event.deltaMode === 1 ? 30 : 1;
    this.touched = true;
    this.aim.x = this.limit(this.aim.x + along * line * 1.15);
    this.snapAt = this.time + 0.22;
    this.look();
  };
  private onKey = (event: KeyboardEvent) => {
    if (this.mode !== "page" || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
    const from = event.target as HTMLElement;
    if (from.closest?.("input, textarea, select, [data-keys], dialog[open]")) return;
    if (event.key === "ArrowLeft") this.step(-1);
    else if (event.key === "ArrowRight") this.step(1);
    else if (event.key === "Home") this.step(-99);
    else if (event.key === "End") this.step(99);
    else if (event.key === "Escape" && this.over) this.overview(false);
    else return;
    event.preventDefault();
  };
  private onFocus = (event: FocusEvent) => {
    const el = event.target as HTMLElement;
    this.view?.scrollTo(0, 0);
    const id = el.closest<HTMLElement>("[data-window]")?.dataset.window;
    const one = id ? this.windows.get(id) : undefined;
    if (one && this.mode !== "held" && el.matches(":focus-visible") && Math.abs(one.x - this.aim.x) > 30) { this.face(one.x); }
  };
  private onDown = (event: PointerEvent) => {
    if (event.button || this.mode === "held" || this.grip) return;
    const el = event.target as HTMLElement;
    const touch = event.pointerType !== "mouse";
    const bar = el.closest<HTMLElement>("[data-bar]");
    if (!bar && (el.closest("[data-hold]") || (!touch && el.closest("button, a, input, textarea, [data-text]")))) return;
    const one = bar ? this.windows.get(bar.closest<HTMLElement>("[data-window]")?.dataset.window ?? "") ?? null : null;
    this.grip = { id: event.pointerId, x: event.clientX, y: event.clientY, from: one ? one.x : this.aim.x, on: false, speed: 0, last: event.clientX, at: performance.now(), touch, hold: one && one.state === "set" ? one : null, crew: [] };
  };
  private onMove = (event: PointerEvent) => {
    const { grip } = this;
    if (!grip || grip.id !== event.pointerId) return;
    const dx = event.clientX - grip.x;
    const dy = event.clientY - grip.y;
    if (!grip.on) {
      if (Math.hypot(dx, dy) < (grip.touch ? 9 : 5)) return;
      if (!grip.hold && grip.touch && Math.abs(dy) > Math.abs(dx) * 1.1) { this.grip = null; return; }
      grip.on = true;
      this.touched = true;
      if (this.view) this.view.dataset.grab = "";
      if (grip.hold) this.pickUp(grip.hold, grip);
    }
    const now = performance.now();
    const scale = this.fit * (this.reach / (this.eye.back + this.reach));
    grip.speed = lerp(grip.speed, (event.clientX - grip.last) / Math.max(4, now - grip.at), 0.4);
    grip.last = event.clientX; grip.at = now;
    if (grip.hold) { grip.hold.x = grip.from + dx / scale; grip.hold.roll = clamp(grip.speed * 0.03, -0.07, 0.07); this.pose(grip.hold); return; }
    this.aim.x = this.limit(grip.from - dx / scale) + (grip.from - dx / scale - this.limit(grip.from - dx / scale)) * 0.25;
    if (!this.calm) this.eye.x = this.aim.x;
    this.look();
  };
  private onUp = (event: PointerEvent) => {
    const { grip } = this;
    if (!grip || grip.id !== event.pointerId) return;
    this.grip = null;
    delete this.view?.dataset.grab;
    if (!grip.on) return;
    this.calmUntil = performance.now() + 60;
    if (grip.hold) { this.putDown(grip.hold, grip.crew); return; }
    const still = performance.now() - grip.at > 90;
    const scale = this.fit * (this.reach / (this.eye.back + this.reach));
    const goal = this.aim.x - (still ? 0 : grip.speed * 190) / scale;
    const from = this.nearest(grip.from);
    let to = this.nearest(goal);
    // A flick always gets to the next one.
    if (!still && to === from && Math.abs(grip.speed) > 0.25) to = this.order[clamp(this.order.indexOf(from!) - Math.sign(grip.speed), 0, this.order.length - 1)];
    this.face(this.over ? goal : to?.x ?? goal);
    if (!this.over) this.back(0);
  };
  private onClick = (event: MouseEvent) => {
    if (performance.now() < this.calmUntil) { event.preventDefault(); event.stopPropagation(); return; }
    const id = (event.target as HTMLElement).closest<HTMLElement>("[data-window]")?.dataset.window;
    const one = id ? this.windows.get(id) : undefined;
    // The press that stepped back is not also a press on a window.
    if (!one || performance.now() - this.overAt < 350) return;
    if (this.over || Math.abs(one.x - this.aim.x) > one.w * 0.6) {
      const was = this.over;
      this.go(one.id);
      // From across the room a press only turns to the window. It takes another to use it.
      if (was && event.detail) { event.preventDefault(); event.stopPropagation(); }
    }
  };

  /* ---------- carrying windows about ---------- */

  private pickUp(one: Window_, grip: { crew: Agent[] }) {
    one.state = "moving";
    this.refresh();
    if (!this.crew) return;
    for (const side of [-1, 1]) { const agent = this.hire(one.x + side * one.w * 0.3, this.floor, (item) => item.ledge?.on === null); if (agent) grip.crew.push(agent); }
    const follow = () => {
      if (!grip.crew.length || one.state !== "moving") return;
      grip.crew.forEach((agent, index) => { const aim = one.x + (index ? 1 : -1) * one.w * 0.3; const away = aim - agent.x; const step = clamp(away, -26, 26); agent.x += step; agent.flip = away < -1 || (Math.abs(away) <= 1 && agent.flip); agent.steps = []; this.show(agent, Math.abs(away) > 2 ? "carry" : "guide"); });
      void this.tween(0.02).then(follow);
    };
    follow();
  }
  /** A window let go of settles into the nearest free place. */
  private putDown(one: Window_, crew: Agent[]) {
    // A little past halfway is far enough.
    const at = (item: Window_) => (item === one ? item.x + clamp((item.x - item.home) * 0.35, -160, 160) : item.x);
    // Set down past a neighbour, it takes the neighbour's place and everyone shuffles along.
    const row = [...this.windows.values()].filter((item) => item.state !== "wait").sort((a, b) => at(a) - at(b));
    const gap = this.small ? 13 : 84;
    const spots: number[] = [];
    let edge = 0;
    for (const item of row) { spots.push(edge + item.w / 2); edge += item.w + gap; }
    const still = Math.max(0, row.findIndex((item) => item.el.dataset.fixed !== undefined));
    const shift = (row[still] === one ? 0 : row[still].home) - spots[still];
    const moves = row.map((item, index) => ({ item, to: Math.round(spots[index] + shift), x: item.x, lift: item.lift, roll: item.roll }));
    const mine = moves.find((move) => move.item === one)!;
    void this.tween(clamp(Math.abs(mine.to - mine.x) / 900, 0.3, 0.7), (k) => {
      const t = settle(k);
      for (const { item, to, x, lift, roll } of moves) { if (item !== one && to === x) continue; item.x = lerp(x, to, t); item.lift = lerp(lift, 0, t); item.roll = lerp(roll, 0, t); this.pose(item); }
    }).then(() => {
      one.state = "set";
      for (const { item, to } of moves) { item.x = to; item.home = to; this.pose(item); item.el.style.setProperty("--at", `${(to / this.reach).toFixed(5)}rad`); }
      this.refresh();
      crew.forEach((agent) => this.release(agent));
      if (this.mode === "page") this.face(one.x);
      this.tell();
    });
  }
  /** Put a window in place with no show. */
  settle(id: string) {
    const one = this.windows.get(id);
    if (!one) return;
    one.x = one.home; one.lift = 0; one.roll = 0; one.state = "set";
    delete one.el.dataset.wait; delete one.el.dataset.dark; one.el.style.removeProperty("--open");
    this.pose(one);
    if (this.calm || this.hurry) one.lit = 1; else void this.tween(0.5, (k) => { one.lit = k; });
    this.refresh();
    this.tell();
  }
  clear(ids: string[]) {
    for (const id of ids) { const one = this.windows.get(id); if (!one) continue; one.state = "wait"; one.lit = 0; one.el.dataset.wait = ""; }
    this.refresh();
    this.tell();
  }

  /** Whether a window's place can be seen from here. */
  sees(id: string) { const one = this.windows.get(id); return !one || this.inView(one.home, 60 + one.w / 2); }
  /** The crew walks a window in over their heads, and it comes on once it's in place. */
  async bring(id: string) {
    const one = this.windows.get(id);
    if (!one || one.state !== "wait") return;
    if (!this.crew || this.calm || this.hurry || this.mode === "held" || !this.inView(one.home, 300 + one.w / 2)) return this.settle(id);
    const side = one.home >= 0 ? 1 : -1;
    const start = this.eye.x + side * Math.max(side * (one.home - this.eye.x) + 420, this.span + one.w / 2 + 40);
    const held = this.floor - HANDS * this.unit + 8 - one.h / 2 - one.y;
    one.state = "moving"; one.x = start; one.lift = held; one.el.dataset.dark = ""; delete one.el.dataset.wait;
    this.pose(one);
    const places = one.w > 430 ? [-0.34, 0, 0.34] : [-0.24, 0.24];
    const crew = places.map((at) => ({ at: at * one.w, agent: this.hire(start, this.floor) })).filter((item): item is { at: number; agent: Agent } => !!item.agent);
    for (const { at, agent } of crew) Object.assign(agent, { ledge: this.ledges[0], y: this.floor, rope: null, air: false, x: start + at, flip: side > 0, steps: [], anim: "carry", at: Math.random() });
    const rider = Math.random() < 0.6 ? this.hire(start, -400) : undefined;
    const distance = Math.abs(start - one.home);
    const pace = 0.7 * this.unit * (MOVES.carry.fps / MOVES.carry.n);
    const speed = this.small ? 430 : 620;
    let before = one.x;
    await this.tween(distance / speed, (k) => {
      const t = k < 0.85 ? k * 1.08 : 0.918 + 0.082 * settle((k - 0.85) / 0.15);
      one.x = lerp(start, one.home, Math.min(1, t));
      const beat = crew[0]?.agent.at ?? 0;
      one.lift = held + Math.abs(Math.sin(beat * 5)) * 4; one.roll = Math.sin(beat * 5) * 0.008;
      this.pose(one);
      const went = Math.abs(one.x - before); before = one.x;
      for (const { at, agent } of crew) { agent.x = one.x + at; agent.y = this.floor; agent.steps = []; agent.anim = "carry"; agent.at += Math.max(0, went / pace - 1 / 60); }
      if (rider) Object.assign(rider, { x: one.x + one.w * 0.1, y: this.top(one) + 2, rope: null, air: false, ledge: null, steps: [], anim: "sit", flip: side > 0 });
    });
    const lifted = one.lift;
    for (const { agent } of crew) { this.show(agent, "guide"); agent.steps = []; }
    await this.tween(0.26, (k) => { one.x = one.home; one.roll = 0; one.lift = lerp(lifted, 0, settle(k)) - Math.sin(k * Math.PI) * 6; this.pose(one); if (rider) rider.y = this.top(one) + 2; });
    one.lift = 0; one.state = "set"; this.pose(one);
    this.refresh();
    const ledge = this.ledges.find((item) => item.on === one);
    for (let index = 0; index < 12; index += 1) this.puff(one.x + between(-0.5, 0.5) * one.w, one.y + one.h / 2, 14);
    crew.forEach(({ agent }, index) => void this.run(agent, index ? [{ do: "play", anim: "idle", for: 0.3 }] : [{ do: "play", anim: "hammer", for: 0.6 }]).then(() => this.release(agent)));
    if (rider && ledge) {
      Object.assign(rider, { ledge, y: ledge.y });
      void this.run(rider, [{ do: "play", anim: "lower", for: 0.8, flip: false }, { do: "play", anim: "cheer", for: 0.9 }]).then(() => this.release(rider));
    }
    this.tell();
    await this.tween(0.55, (k) => { one.lit = k; one.el.style.setProperty("--open", smooth(k).toFixed(3)); });
    delete one.el.dataset.dark; one.el.style.removeProperty("--open");
  }
  private puff(x: number, y: number, push = 24) { this.puffs.push({ x, y, r: between(3, 8), a: 0.4, vx: between(-push, push), vy: between(-push, -2), age: 0, life: between(0.4, 0.9) }); }

  /* ---------- crew ---------- */

  private wanted() {
    if (this.staffed !== null) return this.staffed;
    const count = Math.round(5 + busyAt(this.now) * 9);
    return this.small ? Math.round(count * 0.6) : count;
  }
  /** Ask for a number of crew, or null for what the hour calls for. */
  setCrew(count: number | null) { this.staffed = count === null ? null : clamp(Math.round(count), 0, this.small ? 24 : 40); this.staff(); }
  private add(x: number, ledge: Ledge | null, y: number) {
    const used = (who: string) => this.agents.filter((agent) => agent.who === who).length;
    const who = [...this.cast].sort((a, b) => used(a) - used(b))[0] ?? "zuri";
    const agent: Agent = { id: this.serial++, who, x, y, flip: false, anim: "idle", at: Math.random() * 3, steps: [], done: null, busy: false, leaving: false, ledge, rope: null, vy: 0, air: false, hold: between(0.1, 1) };
    this.agents.push(agent);
    return agent;
  }
  /** Bring the crew to the number this hour calls for. */
  private staff(first = false) {
    if (!this.crew) return;
    const want = this.wanted();
    const here = this.agents.filter((agent) => !agent.leaving);
    for (let index = here.length; index < want; index += 1) {
      const deck = this.ledges[0];
      const side = Math.random() < 0.5 ? -1 : 1;
      const inside = first || this.calm;
      const agent = this.add(inside ? this.spot(deck) : this.eye.x + side * (this.span + 60 + index * 22), deck, deck.y);
      if (!inside) void this.run(agent, [{ do: "walk", x: this.spot(deck, agent), speed: this.unit * 3.4 }]);
    }
    here.filter((agent) => !agent.busy && agent !== this.me).slice(0, Math.max(0, here.length - want)).forEach((agent) => {
      agent.leaving = true;
      const goal = this.eye.x + Math.sign(agent.x - this.eye.x || 1) * (this.span + 120);
      if (this.calm) this.agents.splice(this.agents.indexOf(agent), 1); else void this.run(agent, this.route(agent, this.ledges[0], goal, 3.4));
    });
    this.tell();
  }

  /** A place on a ledge that isn't already taken. */
  private spot(ledge: Ledge, agent?: Agent) {
    const low = Math.max(this.eye.x - this.span * 0.94, ledge.x0 + 4);
    const high = Math.min(this.eye.x + this.span * 0.94, ledge.x1 - 4);
    const taken = this.agents.filter((one) => one !== agent && one.ledge === ledge).map((one) => { const last = [...one.steps].reverse().find((step) => step.do === "walk"); return last && last.do === "walk" ? last.x : one.x; });
    let best = (low + high) / 2;
    let room = -1;
    for (let index = 0; index < 9; index += 1) {
      const x = between(low, high);
      const gap = Math.min(170, ...taken.map((at) => Math.abs(at - x))) + Math.random() * 30;
      if (gap > room) { room = gap; best = x; }
    }
    return best;
  }
  private run(agent: Agent, steps: Step[]) {
    agent.done?.();
    // Nobody lets go of a rope half way.
    const climbing = agent.rope && agent.steps[0]?.do === "climb" ? agent.steps.slice(0, agent.steps[1]?.do === "call" ? 2 : 1) : [];
    agent.steps = [...climbing, ...steps];
    agent.at = Math.random() * 0.4;
    return new Promise<void>((resolve) => { agent.done = resolve; });
  }
  private stop(agent: Agent) { agent.steps = []; agent.rope = null; const { done } = agent; agent.done = null; done?.(); }
  private show(agent: Agent, anim: string) { if (agent.anim !== anim) { agent.anim = anim; agent.at = 0; } }

  /** The way to another ledge: round the side of a window on a rope. */
  private route(agent: Agent, ledge: Ledge, x: number, quick?: number): Step[] {
    const speed = quick ? quick * this.unit : undefined;
    const goal = clamp(x, ledge.x0 + 8, ledge.x1 - 8);
    const steps: Step[] = [];
    const from = agent.ledge;
    if (from === ledge || !from) return [{ do: "walk", x: goal, speed }];
    const deck = this.ledges[0];
    if (from.on) {
      const edge = goal < from.on.x ? from.on.x - from.on.w / 2 - 9 : from.on.x + from.on.w / 2 + 9;
      steps.push({ do: "walk", x: edge, speed }, { do: "climb", x: edge, y: deck.y }, { do: "call", run: () => { agent.ledge = this.ledges[0]; } });
    }
    if (ledge.on) {
      const { on } = ledge;
      const came = steps.length && steps[0].do === "walk" ? steps[0].x : agent.x;
      const edge = came < on.x ? on.x - on.w / 2 - 9 : on.x + on.w / 2 + 9;
      steps.push({ do: "walk", x: edge, speed }, { do: "climb", x: edge, y: ledge.y }, { do: "call", run: () => { agent.ledge = this.ledges.find((one) => one.on === on) ?? null; if (!agent.ledge) agent.air = true; } });
    }
    steps.push({ do: "walk", x: goal, speed });
    return steps;
  }

  private idle(agent: Agent) {
    const mix = mixAt(this.now);
    const pace = 0.6 + busyAt(this.now) * 0.7;
    const names = Object.keys(mix);
    let roll = Math.random() * names.reduce((sum, name) => sum + mix[name], 0);
    let act = "walk";
    for (const name of names) { roll -= mix[name]; if (roll <= 0) { act = name; break; } }
    const visible = this.ledges.filter((ledge) => ledge.x1 > this.eye.x - this.span * 0.9 && ledge.x0 < this.eye.x + this.span * 0.9);
    if (!agent.ledge || !this.inView(agent.x, 90)) { this.follow(agent); return; }
    const ropes = this.agents.filter((one) => one.rope).length;
    if (act === "walk") {
      const near = visible.filter((ledge) => ledge !== agent.ledge && this.crowd(ledge) < (ledge.on ? 3 : 12));
      const ledge = near.length && Math.random() < 0.5 && ropes < 2 ? pick(near) : agent.ledge;
      void this.run(agent, [...this.route(agent, ledge, this.spot(ledge, agent)), { do: "play", anim: "idle", for: between(0.4, 2) / pace }]);
      return;
    }
    if (act === "talk") {
      const other = this.agents.find((one) => one !== agent && !one.busy && one !== this.me && !one.leaving && one.ledge === agent.ledge && Math.abs(one.x - agent.x) < 380 && !one.rope && !one.air);
      if (other) {
        const middle = (agent.x + other.x) / 2;
        const side = agent.x < other.x ? -1 : 1;
        const long = between(4, 8);
        void this.run(agent, [{ do: "walk", x: middle + side * 38 }, { do: "play", anim: "talk", for: long, flip: side > 0 }]);
        void this.run(other, [{ do: "walk", x: middle - side * 38 }, { do: "play", anim: "idle", for: long * 0.4, flip: side < 0 }, { do: "play", anim: "talk", for: long * 0.6, flip: side < 0 }]);
        return;
      }
      act = "sip";
    }
    // Sitting is best done on the edge of something.
    if (act === "sit" && !agent.ledge.on && Math.random() < 0.8) {
      const seat = visible.filter((ledge) => ledge.on && this.crowd(ledge) < 3);
      if (seat.length && ropes < 2) { const ledge = pick(seat); void this.run(agent, [...this.route(agent, ledge, this.spot(ledge, agent)), { do: "play", anim: "sit", for: between(6, 12), flip: Math.random() < 0.5 }]); return; }
      act = "sip";
    }
    const clear = !this.agents.some((one) => one !== agent && one.ledge === agent.ledge && Math.abs(one.x - agent.x) < 52);
    if (!clear) { void this.run(agent, [{ do: "walk", x: this.spot(agent.ledge, agent) }]); return; }
    const long = act === "sleep" ? between(14, 30) : act === "sit" ? between(6, 12) : between(3, 7) / pace;
    void this.run(agent, [{ do: "play", anim: act, for: long, flip: Math.random() < 0.5 }]);
  }
  private follow(agent: Agent) {
    const deck = this.ledges[0];
    const side = Math.sign(agent.x - this.eye.x) || 1;
    Object.assign(agent, { ledge: deck, y: deck.y, rope: null, air: false });
    if (!this.inView(agent.x, 200)) agent.x = this.eye.x + side * (this.span + between(40, 190));
    void this.run(agent, [{ do: "walk", x: this.spot(deck, agent), speed: this.unit * between(4.4, 5.6) }]);
  }
  private crowd(ledge: Ledge) { return this.agents.filter((agent) => agent.ledge === ledge).length; }

  private moveAgents(dt: number) {
    const quick = this.building ? this.rush : 1;
    for (const agent of [...this.agents]) {
      if (agent === this.me) { this.driveMe(agent, dt); continue; }
      let left = dt * (agent.busy ? quick : 1);
      agent.at += left;
      if (agent.air) {
        agent.vy += 1700 * dt; agent.y += agent.vy * dt; this.show(agent, "jump");
        const land = this.ledges.find((ledge) => agent.vy > 0 && agent.x >= ledge.x0 && agent.x <= ledge.x1 && agent.y >= ledge.y && agent.y - agent.vy * dt <= ledge.y + 2);
        if (land) { agent.y = land.y; agent.ledge = land; agent.air = false; agent.vy = 0; } else if (agent.y > this.floor) { agent.y = this.floor; agent.ledge = this.ledges[0]; agent.air = false; agent.vy = 0; }
        continue;
      }
      // When the view turns away from them, they drop what they're doing and run after it.
      if (!agent.busy && !agent.leaving && !agent.rope && !this.calm && !this.inView(agent.x, 90) && !(agent.steps[0]?.do === "walk" && this.inView(agent.steps[0].x))) this.follow(agent);
      if (this.hurry && agent.busy && !agent.rope) agent.steps = agent.steps.filter((one) => one.do === "call");
      const step = agent.steps[0];
      if (!step) {
        if (agent.done) { const { done } = agent; agent.done = null; done(); }
        if (agent.leaving) { this.agents.splice(this.agents.indexOf(agent), 1); continue; }
        if (!agent.busy && !this.calm) { agent.hold -= dt; if (agent.hold <= 0) { agent.hold = between(0.1, 0.8); this.idle(agent); } else this.show(agent, "idle"); }
        continue;
      }
      if (step.do === "call") { step.run(); agent.steps.shift(); continue; }
      if (step.do === "play") {
        this.show(agent, step.anim);
        if (step.flip !== undefined) agent.flip = step.flip;
        step.for -= left;
        if (step.for <= 0) agent.steps.shift();
        continue;
      }
      if (step.do === "walk") {
        const anim = step.anim ?? "walk";
        const move = MOVES[anim];
        const away = step.x - agent.x;
        const full = (move.stride ?? 0.9) * this.unit * (move.fps / move.n);
        const speed = step.speed ?? full * (agent.busy ? 1.75 : 0.82 + busyAt(this.now) * 0.3);
        if (Math.abs(away) <= speed * left + 0.5) { agent.x = step.x; agent.steps.shift(); if (!agent.steps.length) this.show(agent, "idle"); continue; }
        agent.flip = away < 0;
        this.show(agent, anim);
        agent.at += left * (speed / full - 1);
        agent.x += Math.sign(away) * speed * left;
        continue;
      }
      // climbing a rope
      const away = step.y - agent.y;
      if (!agent.rope) agent.rope = [step.x, Math.min(agent.y, step.y) - 4, Math.max(agent.y, step.y)];
      agent.x = step.x;
      const speed = 0.44 * this.unit * (9 / 8) * (agent.busy ? 5.2 : 3.4) * (away > 0 ? 1.5 : 1);
      left *= agent.busy ? 2.2 : 1.6;
      agent.at += left - dt;
      this.show(agent, "climb");
      agent.flip = false;
      if (Math.abs(away) <= speed * dt + 0.5) { agent.y = step.y; agent.rope = null; agent.steps.shift(); } else agent.y += Math.sign(away) * speed * dt * quick;
    }
  }

  private free(x: number, y: number) {
    return this.agents.filter((agent) => !agent.busy && !agent.leaving && agent !== this.me && !agent.air && !agent.rope).sort((a, b) => Math.hypot(a.x - x, (a.y - y) * 1.6) - Math.hypot(b.x - x, (b.y - y) * 1.6));
  }
  private hire(x: number, y: number, only: (agent: Agent) => boolean = () => true) {
    const agent = this.free(x, y).filter(only)[0];
    if (agent) { agent.busy = true; this.stop(agent); }
    return agent;
  }
  private release(agent?: Agent) { if (agent) { agent.busy = false; agent.hold = between(0.1, 1.2); } }

  /** Everyone in sight does the same thing for a moment. */
  everyone(anim: "cheer" | "wave" | "sleep" | "stretch" = "cheer", seconds = 2) {
    for (const agent of this.agents) if (!agent.busy && agent !== this.me && !agent.rope && this.inView(agent.x)) void this.run(agent, [{ do: "play", anim: "idle", for: Math.random() * 0.4 }, { do: "play", anim: anim === "cheer" && Math.random() < 0.25 ? "wave" : anim, for: seconds * between(0.8, 1.2) }]);
  }

  /* ---------- driving one of the crew ---------- */

  drive(on: boolean) {
    if (!on) {
      this.dropMine();
      if (this.me) { this.me.busy = false; this.me.hold = 0.6; this.me.rope = null; if (!this.me.ledge) this.me.air = true; }
      this.me = null; this.pad = { x: 0, y: 0 }; this.mark(null);
      if (this.mode === "drive") this.mode = "page";
      const near = this.nearest(this.aim.x);
      if (near) this.face(near.x);
      this.tell();
      return;
    }
    if (!this.crew) return;
    if (this.over) this.overview(false);
    const agent = this.free(this.eye.x, this.floor).find((one) => this.inView(one.x, -60)) ?? this.free(this.eye.x, this.floor)[0];
    if (!agent) return;
    this.take(agent);
    if (this.mode === "page") this.mode = "drive";
    this.touched = true;
    this.tell();
  }
  private take(agent: Agent) {
    if (this.me && this.me !== agent) { this.me.busy = false; this.me.hold = 0.5; }
    this.stop(agent);
    if (!this.inView(agent.x, -40)) { agent.ledge = this.ledges[0]; agent.y = this.floor; agent.x = this.eye.x; }
    Object.assign(agent, { busy: true, leaving: false, anim: "wave", at: 0, hold: 0.8, vy: 0 });
    this.me = agent;
  }
  steer(x: number, y: number) { this.pad = { x, y }; }
  /** Links that leave the site go to the phone while it is the remote. */
  linkTo(away: Stage["away"]) { this.away = away; this.tell(); }
  press(button: "jump" | "use" | "carry" | "swap" | "cheer") {
    const me = this.me;
    if (!me) return;
    if (button === "jump") { if (!me.air) { me.vy = -Math.sqrt(2 * 1500 * (this.small ? 120 : 150)); me.air = true; me.ledge = null; me.rope = null; me.at = 0; } }
    else if (button === "swap") { this.dropMine(); const others = this.free(me.x, me.y).filter((one) => this.inView(one.x, -40)); others.sort((a, b) => a.id - b.id); const next = others.find((one) => one.id > me.id) ?? others[0]; if (next) this.take(next); this.tell(); }
    else if (button === "cheer") { this.show(me, "cheer"); me.at = 0; me.hold = 1.5; this.everyone(); }
    else if (button === "carry") { if (this.mine) this.dropMine(); else this.liftNear(); }
    else if (button === "use") { if (this.hot) this.open(this.hot); else { this.show(me, "wave"); me.hold = 0.8; } }
  }
  private open(el: HTMLElement) {
    const link = el instanceof HTMLAnchorElement ? el : null;
    if (link && this.away && (link.target === "_blank" || link.protocol === "mailto:")) { this.away(link.href, (el.getAttribute("aria-label") || el.textContent || "").trim()); this.show(this.me!, "wave"); this.me!.hold = 0.8; return; }
    el.click();
  }
  /** A new page has taken the old one's place. */
  arrive(start?: string) {
    this.mine = null; this.hot = null; this.over = false;
    this.sync();
    if (start === "code") this.settleBack(); else this.aim.back = 0;
    const first = (start ? this.windows.get(start) : undefined) ?? this.nearest(0);
    this.aim.x = first ? this.limit(first.x) : 0;
    // Come in from a step back, so a new page opens up in front of you.
    this.eye.x = this.aim.x;
    this.eye.back = this.calm ? 0 : this.aim.back + this.reach * 0.16;
    this.measureSpan();
    for (const agent of this.agents) if (agent !== this.me && !this.inView(agent.x, 200)) { agent.x = this.eye.x + between(-0.9, 0.9) * this.span; if (!agent.busy) { this.stop(agent); agent.ledge = this.ledges[0]; agent.y = this.floor; agent.air = false; } }
    if (this.me) { Object.assign(this.me, { x: this.eye.x, y: -this.floor * 0.6, ledge: null, air: true, vy: 0, rope: null }); }
    this.look();
    this.tell();
  }
  private driveMe(me: Agent, dt: number) {
    const { x, y } = this.pad;
    me.at += dt;
    if (me.hold > 0) me.hold -= dt;
    const running = Math.abs(x) > 0.18;
    const speed = this.small ? 230 : 330;
    const [low, high] = [this.ledges[0].x0 + 1000, this.ledges[0].x1 - 1000];
    if (running) { me.x = clamp(me.x + x * speed * dt, low, high); me.flip = x < 0; me.hold = 0; }
    const reach = (ledge: Ledge) => me.x >= ledge.x0 - 30 && me.x <= ledge.x1 + 30;
    const climbing = Math.abs(y) > 0.45 && Math.abs(y) > Math.abs(x) && !me.air;
    if (climbing || me.rope) {
      if (Math.abs(y) > 0.3) {
        const goal = me.y + y * speed * 0.8 * dt;
        const crossed = this.ledges.find((ledge) => reach(ledge) && ((y < 0 && me.y > ledge.y + 2 && goal <= ledge.y) || (y > 0 && me.y < ledge.y - 2 && goal >= ledge.y)));
        const next = this.ledges.filter((ledge) => reach(ledge) && (y < 0 ? ledge.y < me.y - 2 : ledge.y > me.y + 2)).sort((a, b) => Math.abs(a.y - me.y) - Math.abs(b.y - me.y))[0];
        const bare = this.order.find((one) => one.bare && Math.abs(me.x - one.x) < one.w / 2 && goal > one.y - one.h / 2);
        if (crossed) { me.y = crossed.y; me.ledge = crossed; me.rope = null; if (crossed.on) me.x = clamp(me.x, crossed.x0 + 6, crossed.x1 - 6); this.show(me, "idle"); }
        else if (next || (bare && (y < 0 || me.y < this.floor))) { me.y = goal; me.ledge = null; this.show(me, "climb"); const top = y < 0 ? next?.y ?? me.y - 60 : me.rope?.[1] ?? me.y; me.rope = [me.x, Math.min(top, me.y - 40), Math.max(me.y + 18, me.rope?.[2] ?? me.y)]; }
      } else if (running) { me.rope = null; me.air = true; me.vy = 0; } else me.at -= dt;
    } else if (me.air || !me.ledge) {
      me.vy = Math.min(1000, me.vy + 1500 * dt);
      const from = me.y;
      me.y += me.vy * dt;
      this.show(me, "jump");
      me.at = me.vy < -80 ? 0 : 0.13;
      const land = me.vy > 0 ? this.ledges.find((ledge) => me.x >= ledge.x0 && me.x <= ledge.x1 && from <= ledge.y + 1 && me.y >= ledge.y) : undefined;
      if (land) { me.y = land.y; me.ledge = land; me.air = false; me.vy = 0; me.hold = 0.12; me.anim = "jump"; me.at = 0.26; for (let index = 0; index < 5; index += 1) this.puff(me.x + between(-16, 16), me.y); }
      else if (me.y > this.floor + 60) { me.y = this.floor; me.ledge = this.ledges[0]; me.air = false; me.vy = 0; }
    } else if (me.x < me.ledge.x0 || me.x > me.ledge.x1) { me.air = true; me.ledge = null; me.vy = 0; }
    else if (running) { this.show(me, this.mine ? "carry" : "walk"); me.at += dt * (Math.abs(x) * 1.7 - 0.6); }
    else if (me.hold <= 0) this.show(me, this.mine ? "guide" : "idle");
    if (this.mine) { this.mine.x = me.x; this.mine.lift = me.y - HANDS * this.unit + 8 - this.mine.h / 2 - this.mine.y; this.mine.roll = Math.sin(me.at * 6) * 0.01; this.pose(this.mine); }
    // Turn to keep them in view.
    const off = me.x - this.aim.x;
    const room = this.small ? 90 : 210;
    if (Math.abs(off) > room) { this.aim.x = this.limit(this.aim.x + (off - Math.sign(off) * room)); this.look(); }
    this.aim.pitch = clamp((-me.y - this.floor * 0.62) / 1900, 0, 0.14);
    this.sniff(me);
  }
  private sniff(me: Agent) {
    if (this.time - this.sniffed < 0.12) return;
    this.sniffed = this.time;
    const [sx, sy, scale] = this.project(me.x, me.y);
    const head = sy - this.unit * 1.2 * scale;
    let best: HTMLElement | null = null;
    let near = 78 * scale;
    if (!this.mine) {
      const one = this.order.find((item) => item.state === "set" && Math.abs(item.x - me.x) < item.w / 2 + 40);
      const spots = one?.bare ? one.el.querySelectorAll<HTMLElement>("a[href]") : [];
      spots.forEach((el) => {
        const box = el.getBoundingClientRect();
        const away = Math.hypot(Math.max(box.left - sx, 0, sx - box.right), Math.max(box.top - head, 0, head - box.bottom));
        if (away < near) { near = away; best = el; }
      });
      if (!best && one && !one.bare) best = one.el.querySelector<HTMLElement>("[data-open]");
    }
    this.mark(best);
  }
  private mark(el: HTMLElement | null) {
    if (el === this.hot) return;
    if (this.hot) { delete this.hot.dataset.hot; delete this.hot.closest<HTMLElement>("[data-window]")?.dataset.near; }
    this.hot = el;
    if (el) { el.dataset.hot = ""; const box = el.closest<HTMLElement>("[data-window]"); if (box) box.dataset.near = ""; }
    this.tell();
  }
  private liftNear() {
    const me = this.me!;
    const one = this.order.filter((item) => item.state === "set" && !item.bare && item.el.dataset.fixed === undefined && Math.abs(item.x - me.x) < item.w / 2 + 60).sort((a, b) => Math.abs(a.x - me.x) - Math.abs(b.x - me.x))[0];
    if (!one) { this.show(me, "stretch"); me.hold = 0.8; return; }
    if (me.ledge?.on === one) { me.ledge = null; me.air = true; me.vy = 0; }
    one.state = "moving";
    this.mine = one;
    this.mark(null);
    this.refresh();
    this.tell();
  }
  private dropMine() {
    const { mine } = this;
    if (!mine) return;
    this.mine = null;
    this.putDown(mine, []);
    this.tell();
  }

  /* ---------- the view from the phone ---------- */

  hold(on: boolean) {
    if (on === (this.mode === "held")) return;
    if (on) { this.mode = "held"; this.touched = true; if (this.over) this.overview(false); if (!this.me) this.drive(true); } else { this.mode = "page"; this.glance.tx = 0; this.glance.ty = 0; this.drive(false); }
    document.documentElement.toggleAttribute("data-held", on);
    this.tell();
  }
  /** Look round by this many degrees: up, and to the right. */
  turn(x: number, y: number) { this.glance.tx = clamp(x, -38, 38) * 0.0098; this.glance.ty = (clamp(y, -52, 52) / 180) * Math.PI * 1.15; }

  /* ---------- drawing ---------- */

  private tick = (at: number) => {
    if (this.stopped) return;
    this.frame = requestAnimationFrame(this.tick);
    const raw = (at - this.last) / 1000 || 0;
    const dt = Math.min(this.level > 1 ? 0.12 : 0.05, raw);
    if (raw < 1.5) this.judge(raw);
    this.last = at;
    this.time += dt;
    if (document.hidden) return;
    this.applyLight();
    for (const tween of [...this.tweens]) {
      tween.t += this.hurry ? tween.for : dt * (this.building ? this.rush : 1);
      const k = Math.min(1, tween.t / tween.for);
      tween.step(k);
      if (k >= 1) { this.tweens.delete(tween); tween.end(); }
    }
    if (this.snapAt && this.time > this.snapAt && !this.grip) { this.snapAt = 0; if (!this.over && this.mode === "page") { const near = this.nearest(this.aim.x); if (near) this.face(near.x); } }
    const before = this.eye.x;
    const swift = 1 - Math.exp(-dt * (this.building && !this.touched ? 2.6 : 8));
    const slow = 1 - Math.exp(-dt * (this.building ? 2.2 : 5));
    this.eye.x += (this.aim.x - this.eye.x) * swift;
    this.eye.pitch += (this.aim.pitch * (this.me ? 1 : 0) - this.eye.pitch) * slow;
    const back = this.eye.back;
    this.eye.back += (this.aim.back - this.eye.back) * slow;
    if (Math.abs(back - this.eye.back) > 0.5) this.measureSpan();
    this.glance.x += (this.glance.tx - this.glance.x) * (1 - Math.exp(-dt * 12));
    this.glance.y += (this.glance.ty - this.glance.y) * (1 - Math.exp(-dt * 12));
    this.speed = dt ? lerp(this.speed, (this.eye.x - before) / dt + this.glance.ty * 200, 0.2) : 0;
    if (this.crew) this.moveAgents(dt);
    for (let index = this.puffs.length - 1; index >= 0; index -= 1) {
      const puff = this.puffs[index];
      puff.age += dt; puff.x += puff.vx * dt; puff.y += puff.vy * dt; puff.r += dt * 16; puff.a = 0.4 * (1 - puff.age / puff.life);
      if (puff.age >= puff.life) this.puffs.splice(index, 1);
    }
    this.aimScene();
    this.watchers.forEach((watcher) => watcher(this));
    this.paint(dt);
  };
  private shown = "";
  private aimScene() {
    const { yaw, pitch } = this.facing();
    const text = `translateZ(${(this.reach - this.eye.back).toFixed(1)}px) rotateX(${pitch.toFixed(5)}rad) rotateY(${yaw.toFixed(5)}rad)`;
    if (text === this.shown || !this.scene) return;
    this.shown = text;
    this.scene.style.transform = text;
    for (const one of this.order) { const far = Math.abs(one.x / this.reach - yaw) > (this.eye.back > 200 ? 1.95 : 1.3); if (far !== (one.el.dataset.far !== undefined)) one.el.toggleAttribute("data-far", far); }
  }

  /** If the device falls behind, draw the light and the crew more simply. */
  private judge(raw: number) {
    if (this.patient || !this.sky || document.hidden) return;
    this.pace += (raw - this.pace) * 0.05;
    this.sincePace += raw;
    if (this.sincePace < 1.6 || this.pace < 1 / 40) return;
    this.sincePace = 0;
    if (this.level < 3) { this.level += 1; this.sinceSky = 1; } else if (this.pace > 1 / 9 && !this.crawling) { this.crawling = true; this.tell(); }
  }
  private skyAt = "";
  private paint(dt: number) {
    if (!this.sky || !this.crew) return;
    const { yaw, pitch } = this.facing();
    const ratio = window.devicePixelRatio || 1;
    this.sinceSky += dt;
    const spot = `${yaw.toFixed(4)},${pitch.toFixed(4)},${this.eye.back.toFixed(0)}`;
    // The water moves slowly, so a still view is drawn less often.
    if (spot !== this.skyAt || this.sinceSky > (this.calm ? 5 : [1 / 30, 1 / 20, 1 / 8, 1 / 2][this.level])) {
      const lamps: Lamp[] = this.order.filter((one) => one.state !== "wait" && !one.bare && Math.abs(one.x / this.reach - yaw) < 2.2).map((one) => ({ at: one.x / this.reach, half: Math.atan(one.w / 2 / this.reach), strength: one.state === "moving" ? 0.25 : 0.15 + one.lit * 0.85, color: one.tint }));
      this.sky.draw({ width: this.width, height: this.height, scale: Math.min(this.small ? 1.25 : 1, ratio) * [1, 0.7, 0.5, 0.36][this.level], middle: this.middle, fit: this.fit, yaw, pitch, back: this.eye.back, reach: this.reach, floor: this.floor, time: this.calm ? 0 : this.time, light: this.light, lamps });
      this.skyAt = spot; this.sinceSky = 0;
    }
    const sprites: Sprite[] = [];
    const ropes: Rope[] = [];
    const still = (anim: string, at: number) => {
      const move = MOVES[anim] ?? MOVES.idle;
      const frame = Math.max(0, Math.floor(at * move.fps));
      return this.calm ? 0 : move.loop === 0 ? Math.min(move.n - 1, frame) : frame % move.n;
    };
    const line = [...this.agents].sort((a, b) => (a === this.me ? 1 : b === this.me ? -1 : a.y - b.y || a.id - b.id));
    const coded = this.order.find((one) => one.el.dataset.coder !== undefined && one.state === "set");
    if (coded && Math.abs(coded.x / this.reach - yaw) < 1.3) {
      this.coderAt += dt;
      const [x, y, scale] = this.project(coded.x - coded.w * 0.3, this.top(coded), coded);
      sprites.push({ who: "kemi", anim: this.coder, frame: still(this.coder, this.coderAt), x, y: y + 2, flip: false, size: this.size * scale * 1.06, glow: 0.95, floor: null });
    }
    for (const agent of line) {
      const [x, y, scale, front] = this.project(agent.x, agent.y, agent.rope || agent.air ? undefined : agent.ledge?.on);
      if (front < 0.1 && this.eye.back < 200) continue;
      if (x < -90 || x > this.width + 90) continue;
      if (agent.rope) { const [x0, y0] = this.project(agent.rope[0], agent.rope[1]); const [x1, y1] = this.project(agent.rope[0], agent.rope[2]); ropes.push({ x0, y0, x1, y1 }); }
      sprites.push({ who: agent.who, anim: agent.anim, frame: still(agent.anim, agent.at), x, y: y + (MOVES[agent.anim]?.seat && agent.ledge?.on ? 2 : 0), flip: agent.flip, size: this.size * scale, glow: agent.anim === "sleep" ? 0.45 : 0.95, floor: agent.ledge?.on || (!agent.ledge && !agent.air && !agent.rope) ? null : Math.max(0, (this.floor - agent.y) * scale) });
    }
    const puffs = this.puffs.map((puff) => { const [x, y, scale] = this.project(puff.x, puff.y); return { x, y, r: puff.r * scale, a: puff.a }; });
    this.crew.draw({ width: this.width, height: this.height, scale: Math.min([2, 1.5, 1.25, 1][this.level], ratio), light: this.light, sprites, ropes, puffs });
    const { tag } = this.root;
    tag.hidden = !this.me;
    if (this.me) {
      const [x, y, scale] = this.project(this.me.x, this.me.y);
      tag.style.transform = `translate3d(${x.toFixed(1)}px,${(y - (this.mine ? 2.1 : 2.35) * this.unit * scale - (this.mine ? this.mine.h * scale : 0)).toFixed(1)}px,0) translate(-50%,-100%)`;
    }
  }
}
