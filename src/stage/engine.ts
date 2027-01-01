import { commitsByHour, mostCommitsInAnHour } from "@/content/commits";
import { clockText, lagosHour, lightAt, lightVariables, type Light } from "@/stage/light";
import type { Kind } from "@/content/kinds";
import { Mischief, type Feeling } from "@/stage/mischief";
import { cast, HANDS, kindOf, names, Puppet, TALL, TALLEST, Wardrobe, type Lit, type Who } from "@/stage/sprites";

/**
 * Runs everything that moves: the light, the crew, the build and the view from
 * the phone remote. The page itself is ordinary HTML; this only delivers it.
 * There are five in the crew, at any hour. The hour changes what they do.
 * Thraize is one of them, always at his laptop. What they get up to is in
 * mischief.ts.
 */

/** Somewhere to stand, and the parts of it where nobody would be in front of a word. One that is stuck stays with the screen while the page scrolls past. */
type Span = [from: number, to: number];
export type Ledge = { key: string; x0: number; x1: number; y: number; el: Element | null; fixed: boolean; stuck?: number; free: Span[]; sit: Span[] };
export type Step =
  | { do: "walk"; x: number; anim?: string; quick?: number }
  | { do: "climb"; x: number; y: number; to?: Ledge; work?: boolean }
  | { do: "hop" }
  | { do: "play"; anim: string; for: number; flip?: boolean }
  | { do: "hang"; for: number }
  | { do: "call"; run: () => void };
type Rope = { x0: number; y0: number; x1: number; y1: number };
export type Agent = {
  id: number; who: Who; puppet: Puppet; x: number; y: number; flip: boolean; anim: string; at: number; goal: number;
  steps: Step[]; done: (() => void) | null; busy: boolean; ledge: Ledge | null; rope: Rope | null; vy: number; air: boolean; from: Ledge | null; hold: number; here: boolean; fresh: boolean; shy: number;
};
type Rect = { x: number; y: number; w: number; h: number };
type Cargo = { el: HTMLElement; base: Rect; rect: Rect; x: number; y: number; turn: number; lift: number; ropes: boolean; roll?: HTMLElement };
export type Pad = { x: number; y: number };
export type Status = { hour: number; live: boolean; clock: string; phase: string; mode: Mode; built: boolean; building: boolean; name: string; hint: string; holding: boolean; crawling: boolean; scene: boolean; picked: string; said: string };
export type Mode = "page" | "drive" | "held";
export type CodeLine = { raw: string; block: string | null };
/** How fast they live: by the hour, or as someone has asked. */
export type Pace = "calm" | "busy" | null;
type Act = "work" | "rest" | "sit" | "talk" | "sleep" | "roam" | "hang";

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const between = (a: number, b: number) => a + Math.random() * (b - a);
const settle = (t: number) => 1 - (1 - t) ** 3;
const now = () => performance.now();

/** What the crew is up to, by hour: the words for it, and how often each thing happens. */
const PHASES: [until: number, words: string, mix: Partial<Record<Act, number>>][] = [
  [4.6, "Deep night. Some are asleep", { sleep: 6, sit: 2, rest: 2, roam: 2 }],
  [6.2, "Last of the night shift", { sleep: 4, rest: 3, roam: 3, work: 1 }],
  [8.2, "Sunrise. Getting going", { rest: 5, sit: 2, roam: 4, talk: 2 }],
  [12, "Morning rush", { work: 5, roam: 7, hang: 2, rest: 1 }],
  [14, "Midday. A slow lunch", { sit: 5, rest: 4, talk: 4, roam: 4 }],
  [17, "Afternoon push", { work: 5, roam: 7, hang: 2, talk: 1 }],
  [18.9, "Sunset. Winding down", { rest: 4, sit: 4, talk: 3, roam: 5 }],
  [21, "Dusk. Lamps on", { work: 3, roam: 5, talk: 3, sit: 2, hang: 1 }],
  [24, "Night shift", { work: 3, roam: 5, sit: 2, rest: 2, sleep: 1, hang: 1 }],
];
export const phaseAt = (hour: number) => PHASES.find(([until]) => hour < until) ?? PHASES[0];
/** How busy my own year was at this hour, from 0 to 1. */
export const busyAt = (hour: number) => commitsByHour[Math.floor(hour) % 24][0] / mostCommitsInAnHour;

export class Stage {
  wardrobe: Wardrobe | null = null;
  private frame = 0;
  private nap = 0;
  private napped = false;
  private last = now();
  time = 0;
  private listeners = new Set<(status: Status) => void>();
  agents: Agent[] = [];
  ledges: Ledge[] = [];
  /** The bottom edge of the window, for walking along when nothing is written there. */
  private floor: Ledge | null = null;
  /** Words, buttons and pictures that nobody may stand in front of: on the page, and on the screen. */
  private words: Rect[] = [];
  private fixtures: Rect[] = [];
  private letters: { key: string; x0: number; x1: number; y: number; el: Element }[] = [];
  private cargo = new Set<Cargo>();
  private ropes = new Map<object, HTMLElement[]>();
  private tweens = new Set<{ t: number; for: number; step: (k: number) => void; end: () => void }>();
  private light: Light = lightAt(12);
  private lit: Lit = { key: "", x: 0, y: 0, shade: "transparent", tint: "" };
  width = 0;
  height = 0;
  head = 68;
  private covers: { top: number; bottom: number; el: HTMLElement }[] = [];
  private was = 0;
  private asked: Pace = null;
  coder: "type" | "sit" | "sip" | "wave" = "sit";
  readonly mischief: Mischief;
  private watchers = new Set<(now: { at: number; speed: number; dt: number }) => void>();
  private pace2 = 0;
  private seenTop = 0;
  private scrolledAt = -1e9;
  private hour: number | null = null;
  private shownHour = -1;
  stopped = false;
  calm: boolean;
  private y0 = 0;
  mode: Mode = "page";
  me: Agent | null = null;
  pad: Pad = { x: 0, y: 0 };
  private hot: HTMLElement | null = null;
  private mine: Cargo | null = null;
  private mineEl: HTMLElement | null = null;
  private tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  private held = 0;
  /** Set while a phone is the remote: links that leave the site open there instead. */
  away: ((href: string, label: string) => void) | null = null;
  /** For tests: never give up on a slow device. */
  patient = false;
  private pace = 1 / 60;
  private sincePace = 0;
  crawling = false;
  built = true;
  building = false;
  rush = 1;
  /** Someone pressed Skip: whatever is on its way lands now. */
  hurry = false;
  sceneReady: Promise<boolean>;

  constructor(readonly root: { world: HTMLElement; tilt: HTMLElement; slab: HTMLElement; sheet: HTMLElement; layer: HTMLElement; pin: HTMLElement }) {
    this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.mischief = new Mischief(this);
    this.measure();
    this.applyLight(true);
    this.sceneReady = this.load();
    this.listen(true);
    this.wake();
  }

  private async load() {
    try {
      const wardrobe = new Wardrobe(this.unit, () => this.wake());
      // Thraize and one more first, so the show can start. The others follow.
      await Promise.all(cast.slice(0, 2).map((who) => wardrobe.load(who)));
      if (this.stopped) return false;
      this.wardrobe = wardrobe;
      cast.slice(0, 2).forEach((who, index) => this.join(who, index));
      document.documentElement.dataset.scene = "on";
      void Promise.all(cast.slice(2).map((who, index) => wardrobe.load(who).then(() => { if (!this.stopped) this.join(who, index + 2); }, () => undefined)));
      this.tell(); this.wake();
      return true;
    } catch (error) {
      if (process.env.NODE_ENV !== "production") console.error("The crew could not start:", String(error).slice(0, 700));
      this.wardrobe = null;
      document.documentElement.dataset.scene = "off";
      this.tell();
      return false;
    }
  }
  private join(who: Who, index: number) {
    const puppet = new Puppet(who, this.wardrobe!);
    this.root.layer.append(puppet.el);
    this.agents.push({ id: cast.indexOf(who), who, puppet, x: -200, y: this.top, flip: false, anim: "idle", at: Math.random() * 3, goal: -200, steps: [], done: null, busy: false, ledge: null, rope: null, vy: 0, air: false, from: null, hold: index < 3 ? 0 : 0.6, here: false, fresh: true, shy: 0 });
    this.wake();
  }

  dispose() {
    this.stopped = true;
    cancelAnimationFrame(this.frame); clearTimeout(this.nap);
    this.listen(false);
    this.mischief.dispose();
    this.agents.forEach((agent) => agent.puppet.el.remove());
    this.ropes.forEach((lines) => lines.forEach((line) => line.remove()));
    this.wardrobe?.close();
  }

  /* ---------- the page and its ledges ---------- */

  private onResize = () => { this.measure(); };
  private onScroll = () => { if (this.mode !== "held") { this.scrolledAt = now(); this.wake(); } };
  private onShow = () => { if (!document.hidden) { this.last = now(); this.wake(); } };
  private listen(on: boolean) {
    const change = on ? "addEventListener" : "removeEventListener";
    window[change]("resize", this.onResize);
    window[change]("scroll", this.onScroll, { passive: true } as AddEventListenerOptions);
    document[change]("visibilitychange", this.onShow);
  }

  /** Read once for each step, because asking again after something has moved makes the browser lay the page out again. */
  private seenY: number | null = null;
  get top() { return this.mode === "held" ? this.y0 : this.seenY ?? window.scrollY; }
  private place(el: Element): Rect {
    const box = el.getBoundingClientRect();
    if (this.mode !== "held") return { x: box.left, y: box.top + window.scrollY, w: box.width, h: box.height };
    // The view is turned, so read the layout instead of the screen.
    let x = 0;
    let y = 0;
    let node = el as HTMLElement | null;
    while (node && node !== this.root.sheet) { x += node.offsetLeft; y += node.offsetTop; node = node.offsetParent as HTMLElement | null; }
    const size = { w: (el as HTMLElement).offsetWidth, h: (el as HTMLElement).offsetHeight };
    const screen = el.closest<HTMLElement>(".bcast");
    // The television isn't on the page that scrolls. It hangs behind it, centred by a transform that offsets don't show.
    if (screen && el.closest(".machine-stage")) { const shift = new DOMMatrix(getComputedStyle(screen).transform); return { x: x + shift.e, y: y + shift.f + this.y0, ...size }; }
    return { x, y, ...size };
  }

  /** Find every word, key and picture, and the tops of the big letters, which make good places to stand. */
  private readWords() {
    const top = window.scrollY;
    const words: Rect[] = [];
    const letters: typeof this.letters = [];
    const big = new Map<Element, { x0: number; x1: number; y: number }[]>();
    const walker = document.createTreeWalker(this.root.sheet, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const sizes = new Map<Element, number>();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!parent || !node.textContent?.trim() || parent.closest(".cargo, .sr-only, [hidden], script")) continue;
      let size = sizes.get(parent);
      if (size === undefined) { size = parseFloat(getComputedStyle(parent).fontSize); sizes.set(parent, size); }
      range.selectNodeContents(node);
      const numeral = parent.closest(".frontpage-project__index");
      const title = numeral ?? parent.closest("h1, h2");
      for (const box of range.getClientRects()) {
        if (box.width < 2) continue;
        // The letters themselves, without the space a line keeps above and below them.
        const over = (box.height - size * 1.2) / 2 + size * 0.24;
        const rect = { x: box.left, y: box.top + top + over, w: box.width, h: size * 0.78 };
        if (!numeral) words.push(rect);
        if (!title || size < 30 || title.closest("[data-wait]") || parent.closest("[data-wait]")) continue;
        const lines = big.get(title) ?? [];
        big.set(title, lines);
        const same = lines.find((line) => Math.abs(line.y - rect.y) < 5);
        if (same) { same.x0 = Math.min(same.x0, rect.x); same.x1 = Math.max(same.x1, rect.x + rect.w); } else lines.push({ x0: rect.x, x1: rect.x + rect.w, y: rect.y });
      }
    }
    this.root.sheet.querySelectorAll<HTMLElement>("img, a, button, summary, canvas, video, [role=img], .preview, .demo-stage").forEach((el) => { const box = el.getBoundingClientRect(); if (box.width > 8 && box.height > 8 && (el.tagName !== "A" || box.height < 64)) words.push({ x: box.left, y: box.top + top, w: box.width, h: box.height }); });
    [...big].forEach(([el, lines], title) => lines.forEach((line, index) => letters.push({ key: `t${title}:${index}`, el, ...line })));
    this.words = words.sort((a, b) => a.y - b.y);
    this.letters = letters;
  }

  /** Read the layout again. Call it after the page changes. */
  measure = () => {
    this.width = document.documentElement.clientWidth;
    this.height = window.innerHeight;
    const { top } = this;
    if (this.mode !== "held") this.readWords();
    this.mischief.measured();
    const header = document.querySelector<HTMLElement>(".site-header");
    if (header) this.head = header.offsetHeight;
    const set = document.querySelector<HTMLElement>('[data-ledge="stuck"]');
    this.fixtures = [];
    if (set) { const box = this.place(set); this.fixtures.push({ ...box, y: box.y - top }); }
    const deck = document.querySelector<HTMLElement>(".deck, .pad");
    if (deck && this.mode !== "held") { const box = deck.getBoundingClientRect(); this.fixtures.push({ x: box.left, y: box.top, w: box.width, h: box.height }); }
    this.covers = [...document.querySelectorAll<HTMLElement>("[data-cover]")].map((el) => { const box = this.place(el); return { top: box.y, bottom: box.y + box.h, el }; });
    const found: Ledge[] = [];
    document.querySelectorAll<HTMLElement>("[data-ledge]").forEach((el, index) => {
      if (el.closest("[data-wait]") || el.closest(".cargo")) return;
      const box = this.place(el);
      if (box.w < 60) return;
      const key = `l${index}`;
      const base = { key, y: box.y, el, free: [], sit: [] };
      if (el.dataset.ledge === "stuck") { if (!this.coverOver(box.y)) found.push({ ...base, x0: box.x + 6, x1: box.x + box.w - 6, fixed: true, stuck: box.y - top }); return; }
      const across = el.dataset.ledge === "shelf";
      found.push({ ...base, x0: across && box.x < 90 ? -60 : box.x + 8, x1: across && box.x + box.w > this.width - 90 ? this.width + 60 : box.x + box.w - 8, fixed: across });
    });
    for (const line of this.letters) if (line.el.isConnected && line.x1 - line.x0 > 70) found.push({ key: line.key, x0: line.x0 + 6, x1: line.x1 - 6, y: line.y, el: line.el, fixed: false, free: [], sit: [] });
    for (const ledge of found) this.clearings(ledge, set);
    this.ledges = found.sort((a, b) => a.y - b.y);
    this.floor = this.width < 760 || this.mode === "held" ? null : { key: "floor", x0: -60, x1: this.width + 60, y: top + this.height - 1, el: null, fixed: false, stuck: this.height - 1, free: [], sit: [] };
    if (this.floor) this.readFloor();
    // Everyone stays on the ledge they were on, wherever it has moved to.
    for (const agent of this.agents) {
      if (!agent.ledge) continue;
      const old = agent.ledge;
      agent.ledge = this.places.find((ledge) => ledge.el === old.el && ledge.key === old.key) ?? null;
      if (agent.ledge && !agent.rope && !agent.air) agent.y = agent.ledge.y;
    }
    for (const agent of this.agents) for (const step of agent.steps) if (step.do === "climb" && step.to) { step.to = this.fresh(step.to); step.y = step.to.y; }
    this.wake();
  };
  /** The same ledge as it is now, after the page has been read again. */
  fresh(ledge: Ledge) { return this.places.find((one) => one.key === ledge.key && one.el === ledge.el) ?? ledge; }
  private get places() { return this.floor ? [...this.ledges, this.floor] : this.ledges; }
  /** What is written along the bottom of the window changes as the page scrolls. */
  private readFloor() {
    const { floor } = this;
    if (!floor) return;
    const half = this.unit * 0.74;
    const tall = TALLEST * this.unit;
    let free: Span[] = [[floor.x0, floor.x1]];
    for (const word of this.words) if (word.y < floor.y && word.y + word.h > floor.y - tall) free = free.flatMap(([a, b]): Span[] => (word.x + word.w + half <= a || word.x - half >= b ? [[a, b]] : ([[a, word.x - half], [word.x + word.w + half, b]] as Span[]).filter(([from, to]) => to - from > 6)));
    floor.free = free;
  }
  /** Where on a ledge someone could stand without hiding anything, and where their feet could hang over it too. */
  private clearings(ledge: Ledge, set: HTMLElement | null) {
    const tall = TALLEST * this.unit + 4;
    const half = this.unit * 0.74;
    const cut = (spans: Span[], x0: number, x1: number) => spans.flatMap(([a, b]): Span[] => (x1 <= a || x0 >= b ? [[a, b]] : [[a, x0], [x1, b]].filter(([from, to]) => to - from > 6) as Span[]));
    const open = (edge: number, side: number) => (edge < 0 || edge > this.width ? edge : edge + side * half * 0.5);
    let free: Span[] = [[open(ledge.x0, 1), open(ledge.x1, -1)]];
    let sit = free;
    if (ledge.stuck === undefined) for (const word of this.words) {
      if (word.y > ledge.y + 24) break;
      const over = word.y < ledge.y - 3 && word.y + word.h > ledge.y - tall;
      const under = word.y + word.h > ledge.y + 4 && word.y < ledge.y + 20 && word.y >= ledge.y - 3;
      if (over) free = cut(free, word.x - half, word.x + word.w + half);
      if (over || under) sit = cut(sit, word.x - half, word.x + word.w + half);
    }
    else if (set && this.mode !== "held") set.querySelectorAll(".bcast__topbar > *").forEach((el) => { const range = document.createRange(); range.selectNodeContents(el); const own = el.getBoundingClientRect(); const box = el.textContent?.trim() ? range.getBoundingClientRect() : own; sit = cut(sit, box.left - half * 0.6, box.right + half * 0.6); });
    ledge.free = free; ledge.sit = sit;
  }

  /** The part of the page that hides this height of the screen's own television, if there is one. */
  private coverOver(y: number) { return this.covers.find((cover) => cover.top <= y && cover.bottom > y); }
  /** Someone with the television: they stay with the screen, not with the page. */
  private pinned(agent: Agent) {
    const step = agent.steps[0];
    if (step?.do === "climb" && agent.rope && step.to) return step.to.stuck !== undefined;
    return agent.ledge?.stuck !== undefined;
  }
  /** Keep whoever is on the television with the television, and let a part of the page that slides over it pick them up. */
  private follow() {
    const { top } = this;
    const by = top - this.was;
    this.was = top;
    const here = this.ledges.find((ledge) => ledge.stuck !== undefined);
    if (by) {
      for (const agent of this.agents) {
        if (agent === this.me && !agent.ledge) continue;
        if (this.pinned(agent)) { agent.y += by; if (agent.rope) { agent.rope.y0 += by; agent.rope.y1 += by; } }
        for (const step of agent.steps) if (step.do === "climb" && step.to?.stuck !== undefined) step.y += by;
      }
      if (here?.stuck !== undefined) here.y = top + here.stuck;
      if (this.floor) { this.floor.y = top + this.height - 1; this.readFloor(); }
    }
    const set = this.fixtures[0];
    if (!set || !document.querySelector('[data-ledge="stuck"]')) return;
    const y = top + set.y;
    const cover = this.coverOver(y);
    if (cover && here) {
      const edge = this.ledges.find((ledge) => ledge.el === cover.el) ?? this.ledges.find((ledge) => Math.abs(ledge.y - cover.top) < 4);
      for (const agent of this.agents) if (agent.ledge === here) { if (edge) { agent.ledge = edge; agent.y = edge.y; agent.rope = null; if (agent.steps[0]?.do === "climb" || (!agent.busy && !this.spanAt(edge, agent.x))) { this.stop(agent); agent.hold = 0; } } else this.stop(agent); }
      this.ledges = this.ledges.filter((ledge) => ledge !== here);
    } else if (!cover && !here && this.mode !== "held") this.measure();
  }

  private nearestLedge(x: number, y: number, only?: (ledge: Ledge) => boolean) {
    let best: Ledge | undefined;
    let distance = Infinity;
    for (const ledge of this.ledges) {
      if (only && !only(ledge)) continue;
      const off = Math.abs(ledge.y - y) + Math.max(0, ledge.x0 - x, x - ledge.x1) * 0.6;
      if (off < distance) { distance = off; best = ledge; }
    }
    return best;
  }
  /** One unit of a crew member, in pixels of the page. A person is about two. */
  get unit() { return this.width < 760 ? 34 : this.width < 1100 ? 44 : 52; }
  private get gap() { return this.unit * 2.05; }
  inView(y: number, margin = 0) { return y > this.top - margin && y < this.top + this.height + margin; }

  /* ---------- time and light ---------- */

  get now() { return this.hour ?? lagosHour(); }
  private get activity() { return this.asked === "busy" ? 1 : this.asked === "calm" ? 0.1 : busyAt(this.now); }
  /** Move the sun to another hour, the short way round. */
  async slideTo(hour: number | null) {
    const from = this.now;
    const way = (((hour ?? lagosHour()) - from + 36) % 24) - 12;
    if (this.calm) { this.setHour(hour); return; }
    await this.tween(clamp(Math.abs(way) / 7, 0.5, 1.5), (k) => { this.hour = (from + way * (k * k * (3 - 2 * k)) + 24) % 24; this.applyLight(true); });
    this.setHour(hour);
  }
  /** Ask the crew to take it easy or to hurry, or null for what the hour calls for. */
  setPace(pace: Pace) { this.asked = pace; if (pace === "busy") for (const agent of this.agents) agent.hold = Math.min(agent.hold, 0.2); this.wake(); }
  /** What Thraize is asked to do: type what is being built, look on while someone else edits, or carry on as he likes. */
  seat(doing: Stage["coder"]) {
    this.coder = doing;
    const agent = this.agents.find((one) => one.who === "thraize");
    if (!agent || agent === this.me || this.mischief.cross(agent)) return;
    if (!this.calm) void this.run(agent, doing === "wave" && agent.ledge ? [{ do: "play", anim: "cheer", for: 2 }] : []);
    agent.hold = 0;
    this.wake();
  }
  /** Ask the crew to react to something, such as a model on the television: the one of that kind comes to see. */
  react(kind: Kind, mood: Feeling) { this.mischief.react(kind, mood); }
  /** Hands over the line he types to put the page right, a letter at a time, then null. Returns a function that stops it. */
  watchFix(listener: (line: string | null) => void) { this.mischief.onFix = listener; return () => { this.mischief.onFix = null; listener(null); }; }
  /** Called with every step, for anything that moves with the page. */
  watch(watcher: (now: { at: number; speed: number; dt: number }) => void) { this.watchers.add(watcher); this.wake(); return () => { this.watchers.delete(watcher); }; }
  setHour(hour: number | null) { this.hour = hour; this.applyLight(true); this.wake(); }
  private applyLight(force = false) {
    const hour = this.now;
    if (!force && Math.abs(hour - this.shownHour) < 1 / 120) return;
    this.shownHour = hour;
    this.light = lightAt(hour);
    const style = document.documentElement.style;
    const values = lightVariables(this.light);
    for (const [name, value] of Object.entries(values)) style.setProperty(name, value);
    const dark = this.light.night > 0.5;
    document.documentElement.dataset.night = dark ? "" : "no";
    const low = this.light.low;
    const x = Math.round(parseFloat(values["--sx"]) * 0.8);
    const y = Math.round(parseFloat(values["--sy"]) * 0.5);
    const tint = dark ? "rgb(24 26 62 / 26%)" : low > 0.25 ? `rgb(${this.light.hour < 12 ? "226 96 70" : "232 104 30"} / ${Math.round(low * 14)}%)` : "";
    this.lit = { key: `${x},${y},${tint}`, x, y, shade: dark ? "rgb(0 0 0 / 38%)" : "rgb(20 17 12 / 20%)", tint };
    this.tell();
  }

  /* ---------- telling the page ---------- */

  subscribe(listener: (status: Status) => void) { this.listeners.add(listener); listener(this.status()); return () => { this.listeners.delete(listener); }; }
  private status(): Status {
    const hour = this.now;
    return {
      hour, live: this.hour === null, clock: clockText(hour), phase: phaseAt(hour)[1],
      mode: this.mode, built: this.built, building: this.building, name: this.me ? names[this.me.who] : "", hint: this.hot ? (this.hot.getAttribute("aria-label") || this.hot.textContent || "").trim().slice(0, 48) : "", holding: !!this.mine, crawling: this.crawling, scene: !!this.wardrobe && document.documentElement.dataset.scene === "on",
      picked: names[this.mischief.picked], said: this.mischief.said,
    };
  }
  tell() { const status = this.status(); this.listeners.forEach((listener) => listener(status)); }

  /* ---------- a clock that everything waits on ---------- */

  tween(seconds: number, step: (k: number) => void = () => undefined) {
    this.wake();
    return new Promise<void>((end) => { this.tweens.add({ t: 0, for: Math.max(0.001, seconds), step, end }); });
  }
  wait(seconds: number) { return this.tween(seconds); }

  /* ---------- the crew ---------- */

  run(agent: Agent, steps: Step[]) {
    agent.done?.();
    // Nobody lets go of a rope half way.
    const climbing = agent.rope && agent.steps[0]?.do === "climb" ? agent.steps.slice(0, agent.steps[1]?.do === "call" ? 2 : 1) : [];
    agent.steps = [...climbing, ...steps];
    const last = steps.findLast((step) => step.do === "walk" || step.do === "climb");
    agent.goal = last && "x" in last ? last.x : agent.x;
    this.wake();
    return new Promise<void>((resolve) => { agent.done = resolve; });
  }
  private stop(agent: Agent) { agent.steps = []; agent.rope = null; agent.goal = agent.x; const { done } = agent; agent.done = null; done?.(); }
  private show(agent: Agent, anim: string) { if (agent.anim !== anim) { agent.anim = anim; agent.at = 0; } }
  /** Put someone somewhere else. If anyone could see it, they fade. */
  warp(agent: Agent, x: number, y: number, ledge: Ledge | null) { Object.assign(agent, { x, y, ledge, goal: x, rope: null, air: false, vy: 0, here: true, shy: 0 }); }

  /** Everyone else on a line, and whoever is on the way to it. */
  private others(agent: Agent, ledge: Ledge) { return this.agents.filter((one) => one !== agent && one.here && (one.ledge === ledge || one.steps.some((step) => step.do === "climb" && step.to === ledge))); }
  /** No more than two ropes at a time. */
  private get tangled() { return this.agents.filter((one) => one.here && !one.busy && one.steps.some((step) => step.do === "climb")).length >= 2; }
  /** How far someone can go along a clear stretch without reaching anyone else. */
  lane(agent: Agent, ledge: Ledge, span: Span, x = agent.x): Span {
    let [low, high] = span;
    for (const one of this.others(agent, ledge)) { if (one.x < x) low = Math.max(low, one.x + this.gap, one.goal + this.gap); else high = Math.min(high, one.x - this.gap, one.goal - this.gap); }
    return [low, high];
  }
  spanAt(ledge: Ledge, x: number) { return ledge.free.find(([a, b]) => x >= a - 2 && x <= b + 2); }
  /** Is there nothing to read between two heights, for the width of one person? */
  clear(agent: Agent, x: number, y0: number, y1: number) {
    const half = this.unit * 0.78;
    const hits = (rect: Rect, by = 0) => rect.x < x + half && rect.x + rect.w > x - half && rect.y + by < y1 && rect.y + rect.h + by > y0;
    return !this.words.some((word) => hits(word)) && !this.fixtures.some((one) => hits(one, this.top)) && !this.agents.some((one) => one !== agent && one.here && Math.abs(one.goal - x) < this.gap * 0.8 && one.y > y0 && one.y - this.unit * 2 < y1);
  }
  /** How much of the page, and the television above all, a straight flight would pass in front of. */
  passes(x0: number, y0: number, x1: number, y1: number) {
    const half = this.unit * 0.5;
    let hits = 0;
    for (let index = 0; index < 12; index += 1) {
      const x = lerp(x0, x1, index / 12);
      const y = lerp(y0, y1, index / 12);
      const hit = (rect: Rect, by = 0) => rect.x < x + half && rect.x + rect.w > x - half && rect.y + by < y && rect.y + rect.h + by > y - half * 2.6;
      if (this.fixtures.some((one) => hit(one, this.top))) hits += 3; else if (this.words.some((word) => hit(word))) hits += 1;
    }
    return hits;
  }
  /** Which of a few ways through the air is clearest. */
  private airway(from: (x: number) => [number, number, number, number], middle: number, reach: number) {
    return [0, 0.35, -0.35, 0.7, -0.7, 1, -1].map((k) => middle + k * reach).filter((x) => x > -60 && x < this.width + 60).map((x) => ({ x, hits: this.passes(...from(x)) + Math.random() })).sort((a, b) => a.hits - b.hits)[0]?.x ?? middle;
  }
  /** The clear stretches in view with room for one more. */
  spots(agent: Agent) {
    const { top } = this;
    const out: { ledge: Ledge; span: Span; weight: number }[] = [];
    const kind = kindOf[agent.who];
    for (const ledge of this.places) {
      const tall = TALL[agent.who] * this.unit;
      if (ledge.y - tall < top + this.head - 2 || (ledge.y > top + this.height - 10 && ledge !== this.floor)) continue;
      const pile = this.others(agent, ledge).length;
      if (ledge.stuck !== undefined && pile >= (this.width < 760 ? 3 : 2)) continue;
      for (const [a, b] of ledge.free) {
        let span: Span = [Math.max(a, a < 0 ? a : this.unit * 0.6), Math.min(b, b > this.width ? b : this.width - this.unit * 0.6)];
        // Not in front of the television or the keys in the corner.
        if (ledge.stuck === undefined || ledge === this.floor) for (const one of this.fixtures) {
          if (one.y + top > ledge.y || one.y + one.h + top < ledge.y - tall) continue;
          const left: Span = [span[0], Math.min(span[1], one.x - this.unit * 0.6)];
          const right: Span = [Math.max(span[0], one.x + one.w + this.unit * 0.6), span[1]];
          span = right[1] - right[0] > left[1] - left[0] ? right : left;
        }
        const room = Math.min(span[1], this.width) - Math.max(span[0], 0);
        if (room < 8) continue;
        const inside = this.others(agent, ledge).filter((one) => one.x > span[0] - this.gap && one.x < span[1] + this.gap).length;
        if (inside && room < inside * this.gap * 1.7) continue;
        out.push({ ledge, span, weight: (Math.min(1.6, 0.5 + room / 300) / (1 + pile * 3)) * (ledge.el?.closest<HTMLElement>("[data-kind]")?.dataset.kind === kind ? 3 : 1) });
      }
    }
    return out;
  }
  private choose<T extends { weight: number }>(list: T[]) {
    let roll = Math.random() * list.reduce((sum, one) => sum + one.weight, 0);
    return list.find((one) => (roll -= one.weight) <= 0) ?? list[0];
  }
  /** A place on a clear stretch that isn't already taken. */
  spotIn(agent: Agent, ledge: Ledge, span: Span) {
    const low = Math.max(span[0], this.unit * 0.6);
    const high = Math.min(span[1], this.width - this.unit * 0.6);
    const taken = [...this.others(agent, ledge).flatMap((one) => [one.x, one.goal]), ...this.agents.filter((one) => one !== agent && one.here && one.ledge !== ledge && Math.abs(one.y - ledge.y) < this.unit * 2.7).map((one) => one.goal)];
    let best: number | null = null;
    let room = this.gap * 0.96;
    for (let index = 0; index < 10; index += 1) {
      const x = between(low, high);
      const gap = Math.min(...taken.map((at) => Math.abs(at - x)), 400) + Math.random() * 8;
      if (gap > room) { room = gap; best = x; }
    }
    return best;
  }

  /** An edge for Thraize: the top of the television when it is in view, and otherwise the clearest one near the middle. */
  seatFor() {
    const { top } = this;
    const near = (spans: Span[], x: number) => spans.map(([a, b]) => clamp(x, a, b)).filter((at) => at > this.unit * 0.6 && at < this.width - this.unit * 0.6).sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0];
    const set = this.ledges.find((ledge) => ledge.stuck !== undefined);
    if (set && this.inView(set.y - 20)) { const x = near(set.sit, lerp(set.x0, set.x1, 0.2)) ?? near(set.free, lerp(set.x0, set.x1, 0.2)); if (x !== undefined) return { ledge: set, x }; }
    // Where nobody's legs could hang over anything, he stands and types.
    for (const stand of [false, true]) for (const ledge of [...this.ledges].sort((a, b) => Math.abs(a.y - top - this.height * 0.5) - Math.abs(b.y - top - this.height * 0.5))) {
      if (ledge.y - this.unit * (stand ? 1.9 : 1.5) < top + this.head || ledge.y > top + this.height - 30 || ledge.stuck !== undefined) continue;
      const x = near(stand ? ledge.free : ledge.sit, this.width * 0.3);
      if (x !== undefined && !this.fixtures.some((one) => x > one.x - this.unit * 0.6 && x < one.x + one.w + this.unit * 0.6 && ledge.y > one.y + top && ledge.y - this.unit * 1.5 < one.y + one.h + top)) return { ledge, x };
    }
  }
  sitDown(agent: Agent) {
    const seat = this.seatFor();
    if (!seat) { agent.here = false; agent.ledge = null; agent.hold = 0.8; return; }
    const { ledge, x } = seat;
    // Whoever is in the way makes room.
    for (const one of this.others(agent, ledge)) if (Math.abs(one.x - x) < this.gap && !one.busy && one !== this.me) { const span = this.spanAt(ledge, one.x); if (span) void this.run(one, [{ do: "walk", x: clamp(one.x < x ? x - this.gap : x + this.gap, span[0], span[1]) }]); }
    const type: Step = { do: "play", anim: ledge.sit.some(([a, b]) => x >= a - 2 && x <= b + 2) ? "type" : "work", for: between(3, 6), flip: false };
    if (!this.calm && agent.here && agent.ledge === ledge && !agent.rope) { void this.run(agent, [{ do: "walk", x, quick: 2 }, type]); return; }
    const out = this.top + this.head - 6;
    if (!this.calm && !this.building && !agent.fresh && !agent.here && this.clear(agent, x, out, ledge.y - 2)) {
      this.warp(agent, x, out, null);
      void this.run(agent, [{ do: "climb", x, y: ledge.y, to: ledge }, { do: "call", run: () => { agent.ledge = this.fresh(ledge); agent.y = agent.ledge.y; } }, type]);
      return;
    }
    if (!this.calm && agent.here && !agent.fresh && this.inView(agent.y - 20)) { this.slip(agent, 0); return; }
    agent.fresh = false;
    this.warp(agent, x, ledge.y, ledge);
    if (!this.calm) void this.run(agent, [type]);
  }

  /** Come back into view: along the line from the side, or down a rope from above. */
  private enter(agent: Agent) {
    agent.shy = 0;
    const list = this.spots(agent);
    const flies = this.wardrobe!.flies(agent.who);
    for (let tries = 0; tries < 5 && list.length; tries += 1) {
      const spot = this.choose(list);
      list.splice(list.indexOf(spot), 1);
      const { ledge, span } = spot;
      const x = this.spotIn(agent, ledge, span);
      if (x === null) continue;
      const taken = this.others(agent, ledge).flatMap((one) => [one.x, one.goal]);
      const sides = ([[span[0] < 0, -44], [span[1] > this.width, this.width + 44]] as const).filter(([open, from]) => open && taken.every((at) => (from < 0 ? at > x + this.gap : at < x - this.gap)));
      if (this.calm) { this.warp(agent, x, ledge.y, ledge); agent.flip = Math.random() < 0.5; agent.anim = Math.random() < 0.5 ? "work" : "idle"; return true; }
      // Some are already at it when the page opens.
      if (agent.fresh) { agent.fresh = false; if (!this.building && agent.id < 3) { this.warp(agent, x, ledge.y, ledge); agent.flip = Math.random() < 0.5; return true; } }
      const column = ledge !== this.floor && (flies || (!this.tangled && this.clear(agent, x, this.top + this.head, ledge.y - 2)));
      if (sides.length && (!column || Math.random() < 0.6)) {
        const from = sides[Math.floor(Math.random() * sides.length)][1];
        this.warp(agent, from, ledge.y, ledge);
        void this.run(agent, [{ do: "walk", x, quick: 1.7 }, { do: "play", anim: "idle", for: between(0.3, 1) }]);
        return true;
      }
      if (column) {
        this.warp(agent, flies ? this.airway((from) => [from, this.top + this.head, x, ledge.y], x, 420) : x, this.top + this.head - 6, null);
        void this.run(agent, [{ do: "climb", x, y: ledge.y, to: ledge }, { do: "call", run: () => { agent.ledge = this.fresh(ledge); } }, { do: "play", anim: "idle", for: between(0.3, 1) }]);
        return true;
      }
    }
    agent.here = false; agent.hold = between(0.7, 1.6);
    return false;
  }
  /** Go out of view: off the side, or up a rope. */
  private leave(agent: Agent) {
    const { ledge } = agent;
    const span = ledge && this.spanAt(ledge, agent.x);
    const gone: Step = { do: "call", run: () => { agent.here = false; agent.ledge = null; agent.hold = between(0.1, 0.8); } };
    if (ledge && this.wardrobe!.flies(agent.who)) return void this.run(agent, [{ do: "climb", x: this.airway((to) => [agent.x, agent.y, to, this.top + this.head], agent.x, 420), y: this.top + this.head - 8 }, gone]);
    if (ledge && span) {
      const [low, high] = this.lane(agent, ledge, span);
      if (low < 0) return void this.run(agent, [{ do: "walk", x: -44, quick: 1.4 }, gone]);
      if (high > this.width) return void this.run(agent, [{ do: "walk", x: this.width + 44, quick: 1.4 }, gone]);
      for (let index = this.tangled ? 9 : 0; index < 6; index += 1) {
        const x = index ? between(Math.max(low, 20), Math.max(low, 20, Math.min(high, this.width - 20))) : agent.x;
        if (this.clear(agent, x, this.top + this.head, ledge.y - 2)) return void this.run(agent, [{ do: "walk", x }, { do: "climb", x, y: this.top + this.head - 8 }, gone]);
      }
    }
    // No way out yet, so stay and do something.
    if (ledge && span && this.inView(ledge.y, -20)) return void this.run(agent, [{ do: "play", anim: "rest", for: between(1.5, 3) }]);
    agent.here = false; agent.ledge = null; agent.hold = between(0.3, 0.9);
  }
  /** Somewhere else in view that can be reached by a rope or a hop, with nothing to read on the way. */
  private roam(agent: Agent) {
    const { ledge } = agent;
    const span = ledge && this.spanAt(ledge, agent.x);
    if (!ledge || !span) return this.leave(agent);
    const lane = this.lane(agent, ledge, span);
    const tall = TALL[agent.who] * this.unit;
    const list = this.spots(agent).filter((spot) => spot.ledge !== ledge && spot.ledge !== this.floor && Math.abs(spot.ledge.y - ledge.y) < 620);
    if (this.wardrobe!.flies(agent.who)) {
      // Nothing is in the way of wings.
      for (let tries = 0; tries < 4 && list.length; tries += 1) {
        const spot = this.choose(list);
        list.splice(list.indexOf(spot), 1);
        const x = this.spotIn(agent, spot.ledge, spot.span);
        if (x === null || this.passes(agent.x, agent.y, x, spot.ledge.y) > 2) continue;
        void this.run(agent, [{ do: "climb", x, y: spot.ledge.y, to: spot.ledge }, { do: "call", run: () => { const now = this.fresh(spot.ledge); agent.ledge = now; agent.y = now.y; } }, { do: "play", anim: "idle", for: between(0.5, 1.4) }]);
        return;
      }
    }
    while (list.length && Math.random() < 0.94) {
      const spot = this.choose(list);
      list.splice(list.indexOf(spot), 1);
      const low = Math.max(lane[0], spot.span[0], 20);
      const high = Math.min(lane[1], spot.span[1], this.width - 20);
      if (high < low) continue;
      const taken = this.others(agent, spot.ledge).flatMap((one) => [one.x, one.goal]);
      const down = spot.ledge.y > ledge.y;
      const ways: number[] = [];
      for (let x = low; x <= high; x += Math.max(10, (high - low) / 16)) if (taken.every((at) => Math.abs(at - x) > this.gap) && this.clear(agent, x, (down ? ledge.y : spot.ledge.y) - tall, (down ? spot.ledge.y : ledge.y) - 2)) ways.push(x);
      const next = (x: number) => this.ledges.find((one) => one.y > ledge.y + 3 && x >= one.x0 && x <= one.x1);
      const near = down && spot.ledge.y - ledge.y < 230 && ledge.stuck === undefined;
      if (!ways.length || (this.tangled && !near)) continue;
      const x = ways.sort((a, b) => Math.abs(a - agent.x) - Math.abs(b - agent.x))[Math.floor(Math.random() ** 2 * ways.length)];
      const then: Step = { do: "call", run: () => { const now = this.fresh(spot.ledge); agent.ledge = now; agent.y = now.y; const to = this.spotIn(agent, now, this.lane(agent, now, this.spanAt(now, agent.x) ?? spot.span)); if (to !== null) { agent.steps.splice(1, 0, { do: "walk", x: to }); agent.goal = to; } } };
      const hop = near && next(x) === spot.ledge;
      void this.run(agent, [{ do: "walk", x }, hop ? { do: "hop" } : { do: "climb", x, y: spot.ledge.y, to: spot.ledge }, then, { do: "play", anim: "idle", for: between(0.3, 1) }]);
      agent.goal = x;
      return;
    }
    const to = this.spotIn(agent, ledge, lane);
    if (to !== null && Math.abs(to - agent.x) > this.unit && Math.random() < 0.6) { void this.run(agent, [{ do: "walk", x: to }, { do: "play", anim: "idle", for: between(0.3, 1) }]); return; }
    this.leave(agent);
  }
  /** Down a rope to hang over an empty part of the page for a while, and up again. */
  private hang(agent: Agent) {
    if (this.tangled) return this.roam(agent);
    this.leave(agent);
    if (agent.steps.at(-1)?.do !== "call") return;
    agent.steps.push({ do: "call", run: () => {
      for (let index = 0; index < 12; index += 1) {
        const x = between(this.unit, this.width - this.unit);
        const y = this.top + this.height * between(0.3, 0.72);
        const out = this.top + this.head - 8;
        if (!this.clear(agent, x, out + 8, y + 10)) continue;
        this.warp(agent, x, out, null);
        agent.steps.push({ do: "climb", x, y }, { do: "hang", for: between(2, 5) }, { do: "climb", x, y: y - between(20, 60) }, { do: "hang", for: between(1, 3) }, { do: "climb", x, y: out }, { do: "call", run: () => { agent.here = false; agent.hold = 0.3; } });
        return;
      }
    } });
  }
  /** Gone in a blink, to turn up somewhere better. */
  slip(agent: Agent, away = between(0.2, 0.8)) {
    this.stop(agent);
    agent.shy = -1; agent.hold = 1;
    void this.wait(0.2).then(() => { if (agent.shy < 0) Object.assign(agent, { here: false, ledge: null, rope: null, shy: 0, hold: away }); });
  }

  private idle(agent: Agent) {
    if (agent.who === "thraize") { this.mischief.code(agent); return; }
    if (!agent.here || !agent.ledge || !this.inView(agent.y - 20, 30)) { this.enter(agent); return; }
    const { ledge } = agent;
    const span = this.spanAt(ledge, agent.x);
    if (!span) {
      // Standing in front of something, perhaps after a job. Step aside.
      const to = ledge.free.map(([a, b]) => clamp(agent.x, a, b)).filter((x) => x > 16 && x < this.width - 16).sort((a, b) => Math.abs(a - agent.x) - Math.abs(b - agent.x))[0];
      if (to !== undefined && Math.abs(to - agent.x) < 110 && this.others(agent, ledge).every((one) => Math.abs(one.goal - to) > this.gap)) void this.run(agent, [{ do: "walk", x: to, quick: 2 }]); else this.slip(agent);
      return;
    }
    if (this.others(agent, ledge).some((one) => Math.abs(one.x - agent.x) < this.gap * 0.8 && one.id < agent.id)) { this.roam(agent); return; }
    const { activity } = this;
    const mix = { ...phaseAt(this.now)[2] };
    if (this.agents.filter((one) => one.anim === "sleep").length > 1) delete mix.sleep;
    if (agent.who === "mac" && mix.hang) mix.hang *= 4;
    if (this.width < 760 || this.wardrobe!.flies(agent.who)) delete mix.hang;
    if (this.mischief.habit(agent)) return;
    const sitting = ledge.sit.some(([a, b]) => agent.x >= a && agent.x <= b);
    if (!sitting) { delete mix.sit; delete mix.sleep; }
    // Only some are on the move at once, so the page never looks restless.
    const moving = this.agents.filter((one) => one !== agent && one.here && (one.rope || one.anim === "walk")).length;
    if (moving > 1 + Math.round(activity * 1.4)) delete mix.roam;
    if (this.asked === "busy") { mix.work = 6; mix.roam = 9; delete mix.sleep; delete mix.sit; }
    const acts = (Object.entries(mix) as [Act, number][]).map(([act, weight]) => ({ act, weight }));
    let act: Act = acts.length ? this.choose(acts).act : "rest";
    if (act === "roam") { this.roam(agent); return; }
    if (act === "hang") { this.hang(agent); return; }
    if (act === "talk") {
      const other = this.agents.find((one) => one !== agent && one.who !== "thraize" && !one.busy && one.here && one !== this.me && one.ledge === ledge && Math.abs(one.x - agent.x) < 300 && !one.rope && !one.air && one.steps[0]?.do !== "walk" && this.spanAt(ledge, one.x) === span);
      if (other) {
        const middle = clamp((agent.x + other.x) / 2, span[0] + this.gap / 2, Math.max(span[0] + this.gap / 2, span[1] - this.gap / 2));
        const side = agent.x < other.x ? -1 : 1;
        const long = between(4, 8);
        const half = this.gap * 0.5;
        void this.run(agent, [{ do: "walk", x: middle + side * half }, { do: "play", anim: "talk", for: long * 0.55, flip: side > 0 }, { do: "play", anim: "idle", for: long * 0.45, flip: side > 0 }]);
        void this.run(other, [{ do: "walk", x: middle - side * half }, { do: "play", anim: "idle", for: long * 0.4, flip: side < 0 }, { do: "play", anim: "talk", for: long * 0.6, flip: side < 0 }]);
        return;
      }
      act = "rest";
    }
    const long = act === "sleep" ? between(14, 30) : act === "sit" ? between(5, 10) : between(2.6, 6) / (0.7 + activity * 0.5);
    void this.run(agent, [{ do: "play", anim: act, for: long, flip: Math.random() < 0.3 ? !agent.flip : undefined }]);
  }

  /** Nobody stays in front of something. They fade, and those on the page then go somewhere better. */
  private manners(agent: Agent, dt: number) {
    if (agent.shy < 0) { agent.puppet.veil(true); return; }
    if (agent === this.me || !agent.here || agent.busy || agent.rope || agent.air || this.mode === "held") { agent.shy = 0; agent.puppet.veil(false); return; }
    const half = this.unit * 0.42;
    const tall = (agent.who === "thraize" && agent.anim !== "work" ? 1.35 : TALL[agent.who]) * this.unit - 4;
    const hit = (rect: Rect, by = 0) => rect.x < agent.x + half && rect.x + rect.w > agent.x - half && rect.y + by < agent.y - 2 && rect.y + rect.h + by > agent.y - tall;
    const pinned = this.pinned(agent);
    const still = agent.steps[0]?.do !== "walk" && agent.steps[0]?.do !== "climb";
    const shy = pinned ? this.words.some((word) => hit(word)) || (agent.ledge === this.floor && this.fixtures.some((one) => hit(one, this.top))) : (still && this.words.some((word) => hit(word))) || agent.y - tall < this.top + this.head - 6 || this.fixtures.some((one) => hit(one, this.top));
    agent.puppet.veil(shy);
    agent.shy = shy ? agent.shy + dt : 0;
    if (shy && agent.shy > (pinned ? 1.6 : 0.3) && this.inView(agent.y, 40)) { this.stop(agent); agent.here = false; agent.ledge = null; agent.hold = between(0.2, 1.2); }
  }

  /** How fast someone goes: their own way of walking, sped up when there is work. Returns the speed and how fast the legs must go for it. */
  private gait(agent: Agent, anim: string, quick = 1) {
    const move = this.wardrobe!.move(agent.who, anim);
    const own = (move.stride ?? 0.5) * this.unit * (move.fps / this.wardrobe!.count(agent.who, anim));
    const speed = agent.busy ? Math.max(210, own * 3) : own * clamp(quick * (1.25 + this.activity * 0.35), 1, 2.6) * (own < 40 ? 1.25 : 1);
    return { speed, rate: Math.min(2.4, speed / own) };
  }

  private moveAgents(dt: number) {
    const fast = this.building ? this.rush : 1;
    for (const agent of this.agents) {
      if (agent === this.me) { this.driveMe(agent, dt); continue; }
      const left = dt * (agent.busy ? fast : 1);
      agent.at += left;
      if (agent.air) {
        const before = agent.y;
        agent.vy += 1500 * dt; agent.y += agent.vy * dt; this.show(agent, "jump"); agent.at = agent.vy < 60 ? 0 : 0.14;
        const land = agent.vy > 0 ? this.ledges.find((ledge) => ledge !== agent.from && agent.x >= ledge.x0 && agent.x <= ledge.x1 && agent.y >= ledge.y && before <= ledge.y + 2) : undefined;
        if (land) { agent.y = land.y; agent.ledge = land; agent.air = false; agent.from = null; this.puff(agent.x - 8, land.y, 16); } else if (agent.y > this.top + this.height + 300) { agent.air = false; agent.here = false; this.stop(agent); }
        continue;
      }
      this.manners(agent, left);
      // The reader has gone on, so he packs up and follows.
      if (agent.who === "thraize" && !agent.busy && agent.here && !agent.rope && agent.shy >= 0 && agent.steps.length && !this.inView(agent.y - 20, 30) && now() - this.scrolledAt > 300) { this.stop(agent); agent.here = false; agent.ledge = null; agent.hold = 0.1; }
      if (this.hurry && agent.busy && !agent.rope) agent.steps = agent.steps.filter((one) => one.do === "call");
      const step = agent.steps[0];
      if (!step) {
        if (agent.done) { const { done } = agent; agent.done = null; done(); }
        if (agent.who === "thraize" && !agent.busy && agent.shy >= 0) { if (agent.here && agent.ledge) agent.hold = 0; else agent.hold -= dt; if (agent.hold <= 0) this.mischief.code(agent); continue; }
        if (!agent.busy) { agent.hold -= dt; if (agent.hold <= 0 && !agent.steps.length) { agent.hold = between(0.1, 1.1) / (0.5 + this.activity); if (!this.calm || !agent.here || !agent.ledge || !this.inView(agent.y)) this.idle(agent); } else if (!this.calm) this.show(agent, "idle"); }
        continue;
      }
      if (step.do === "call") { agent.steps.shift(); agent.steps.unshift({ do: "play", anim: agent.anim, for: 0 }); step.run(); if (agent.steps[0]?.do === "play" && agent.steps[0].for === 0) agent.steps.shift(); continue; }
      if (step.do === "hop") { agent.steps.shift(); agent.air = true; agent.from = agent.ledge; agent.ledge = null; agent.vy = -260; continue; }
      if (step.do === "hang") { step.for -= left; agent.at -= left; if (step.for <= 0) agent.steps.shift(); continue; }
      if (step.do === "play") {
        this.show(agent, step.anim);
        if (step.flip !== undefined) agent.flip = step.flip;
        step.for -= left;
        if (step.for <= 0) agent.steps.shift();
        continue;
      }
      if (step.do === "walk") {
        const anim = step.anim ?? "walk";
        const away = step.x - agent.x;
        const { speed, rate } = this.gait(agent, anim, step.quick);
        if (Math.abs(away) <= speed * left + 0.5) { agent.x = step.x; agent.steps.shift(); if (!agent.steps.length) this.show(agent, "idle"); continue; }
        agent.flip = away < 0;
        this.show(agent, anim);
        agent.at += left * (rate - 1);
        agent.x += Math.sign(away) * speed * left;
        continue;
      }
      // climbing a rope, or flying there
      const wings = this.wardrobe!.flies(agent.who);
      const across = wings ? step.x - agent.x : 0;
      const away = step.y - agent.y;
      if (!agent.rope) agent.rope = { x0: step.x, x1: step.x, y0: step.to && agent.ledge ? Math.min(agent.y, step.y) - this.unit * 0.9 : Math.max(0, this.top - 1200), y1: Math.max(agent.y, step.y) };
      const far = Math.hypot(away, across);
      const speed = this.unit * (agent.busy ? 5.5 : wings ? clamp(1.5 + far / this.unit, 2, 7) : away > 0 ? 2.3 : 1.7);
      agent.at += left * (agent.busy ? 1.6 : wings ? 0.6 : 0.5);
      this.show(agent, "climb");
      if (wings) { if (Math.abs(across) > 4) agent.flip = across < 0; } else { agent.x = step.x; agent.flip = false; }
      if (far <= speed * dt + 0.5) { agent.y = step.y; agent.x = step.x; agent.steps.shift(); if (agent.steps[0]?.do !== "hang") agent.rope = null; else agent.rope.y1 = Math.max(agent.rope.y1, agent.y); } else { agent.y += (away / far) * speed * dt * fast; agent.x += (across / far) * speed * dt * fast; agent.rope.y1 = Math.max(agent.rope.y1, agent.y); }
    }
  }

  /** Whoever could be given something to do. Thraize has his own work, but can still be driven. */
  private free(x: number, y: number, anyone = false) {
    return this.agents.filter((agent) => !agent.busy && (anyone || agent.who !== "thraize") && agent !== this.me && !agent.air && !agent.rope).sort((a, b) => Math.hypot(a.x - x, (a.y - y) * 1.6) - Math.hypot(b.x - x, (b.y - y) * 1.6));
  }
  private hire(x: number, y: number) {
    const agent = this.free(x, y)[0];
    if (agent) { agent.busy = true; this.stop(agent); agent.here = true; agent.shy = 0; }
    return agent;
  }
  private release(agent?: Agent) { if (agent) { agent.busy = false; agent.hold = between(0.1, 0.5); } }
  /** The way to a place of work: along the line, or by a rope to another. */
  private route(agent: Agent, ledge: Ledge, x: number): Step[] {
    const target = clamp(x, ledge.x0 + 10, ledge.x1 - 10);
    if (!agent.ledge || agent.ledge === ledge || Math.abs(agent.ledge.y - ledge.y) < 3) return [{ do: "walk", x: target }];
    const from = agent.ledge;
    const low = Math.max(from.x0, ledge.x0, 16) + 6;
    const high = Math.min(from.x1, ledge.x1, this.width - 16) - 6;
    const column = low < high ? clamp(Math.abs(target - agent.x) < 260 ? target : agent.x + Math.sign(target - agent.x) * 90, low, high) : clamp(target, 20, this.width - 20);
    return [{ do: "walk", x: column }, { do: "climb", x: column, y: ledge.y, to: ledge }, { do: "call", run: () => { agent.ledge = this.fresh(ledge); } }, { do: "walk", x: target }];
  }
  /** Dust, from something put down. */
  private puff(x: number, y: number, wide: number) {
    if (this.calm) return;
    for (let index = 0; index < Math.min(6, 2 + wide / 70); index += 1) {
      const dot = document.createElement("i");
      dot.className = "puff";
      this.root.layer.append(dot);
      const at = x + Math.random() * wide;
      const size = between(0.5, 1.1);
      void dot.animate([{ transform: `translate(${at}px,${y - 3}px) scale(${size * 0.5})`, opacity: 0.55 }, { transform: `translate(${at + between(-16, 16)}px,${y - between(6, 18)}px) scale(${size * 1.4})`, opacity: 0 }], { duration: between(380, 760), easing: "ease-out" }).finished.then(() => dot.remove(), () => dot.remove());
    }
  }

  /* ---------- delivering a piece of the page ---------- */

  private lifted(els: HTMLElement[]): Cargo {
    const boxes = els.map((el) => this.place(el));
    const x = Math.min(...boxes.map((box) => box.x));
    const y = Math.min(...boxes.map((box) => box.y));
    const rect = { x, y, w: Math.max(...boxes.map((box) => box.x + box.w)) - x, h: Math.max(...boxes.map((box) => box.y + box.h)) - y };
    const holder = document.createElement("div");
    holder.className = "cargo";
    holder.setAttribute("aria-hidden", "true");
    holder.inert = true;
    holder.style.width = `${rect.w}px`;
    holder.style.height = `${rect.h}px`;
    els.forEach((el, index) => {
      const copy = el.cloneNode(true) as HTMLElement;
      copy.removeAttribute("id");
      copy.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
      delete copy.dataset.wait; delete copy.dataset.part; delete copy.dataset.ledge;
      copy.querySelectorAll<HTMLElement>("[data-ledge],[data-part]").forEach((node) => { delete node.dataset.ledge; delete node.dataset.part; });
      copy.dataset.on = "";
      Object.assign(copy.style, { position: "absolute", left: `${boxes[index].x - x}px`, top: `${boxes[index].y - y}px`, width: `${boxes[index].w + 0.6}px`, height: `${boxes[index].h}px`, margin: "0", whiteSpace: els.length > 1 ? "nowrap" : "" });
      holder.append(copy);
    });
    // It travels inside the part of the page it belongs to, so it keeps that part's type and spacing.
    (els[0].parentElement ?? this.root.sheet).append(holder);
    const base = this.place(holder);
    return { el: holder, base, rect, x, y, turn: 0, lift: 1, ropes: false };
  }
  private pose(cargo: Cargo) {
    const { el, base, x, y, turn, lift } = cargo;
    el.style.transform = `translate3d(${(x - base.x).toFixed(1)}px,${(y - base.y).toFixed(1)}px,0) rotate(${turn.toFixed(3)}rad)`;
    el.style.setProperty("--lift", lift.toFixed(3));
  }
  private land(els: HTMLElement[], cargo?: Cargo) {
    els.forEach((el) => { delete el.dataset.wait; el.dataset.on = ""; });
    if (cargo) {
      // The paper it came on fades into the plaster.
      const { el } = cargo;
      cargo.roll?.remove();
      if (els.length === 1 && els[0].dataset.part === "text" && !this.calm) void el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: "ease-out", fill: "forwards" }).finished.then(() => el.remove(), () => el.remove());
      else el.remove();
      this.cargo.delete(cargo);
      const { x, y, w, h } = cargo.rect;
      this.puff(x, y + h, w);
      if (!this.calm) els.forEach((el) => el.animate([{ translate: "0 -2px" }, { translate: "0 1.5px" }, { translate: "0 0" }], { duration: 170, easing: "ease-out" }));
    }
    if (!this.cargo.size) this.measure();
    if (cargo && !this.calm) this.mischief.landed(els);
  }
  /** Put pieces in place with no show. */
  settle(els: HTMLElement[]) { this.land(els); }

  /** Bring one piece to its place and fix it there. */
  async deliver(els: HTMLElement[]) {
    const seen = els.filter((el) => el.isConnected);
    if (!seen.length) return;
    if (!this.wardrobe || this.calm || this.hurry || this.mode === "held") return this.land(seen);
    const kind = seen[0].dataset.part;
    const cargo = this.lifted(seen);
    const { rect } = cargo;
    if (!this.inView(rect.y + rect.h / 2, this.height * 0.8)) return this.land(seen, cargo);
    this.cargo.add(cargo);
    if (kind === "plate") await this.carry(cargo);
    else {
      const above = seen.length === 1 && seen[0].dataset.word === undefined ? this.ledges.filter((ledge) => ledge.fixed && ledge.y <= rect.y + 4 && rect.y - ledge.y < 190 && ledge.x0 < rect.x + 40 && ledge.x1 > rect.x + 60).pop() : undefined;
      if (kind === "text") await this.unroll(cargo, above); else await this.hoist(cargo);
    }
    this.land(seen, cargo);
  }

  private under(rect: Rect, reach = 330) {
    return this.ledges.filter((ledge) => ledge.y >= rect.y + rect.h - 12 && ledge.y - rect.y - rect.h < reach && ledge.x0 < rect.x + rect.w && ledge.x1 > rect.x).sort((a, b) => a.y - b.y)[0];
  }

  private async hoist(cargo: Cargo) {
    const { rect } = cargo;
    const from = Math.min(this.top - rect.h - 30, rect.y - 80);
    cargo.ropes = true;
    cargo.y = from;
    const sway = between(8, 20) * (Math.random() < 0.5 ? -1 : 1);
    cargo.x = rect.x + sway;
    this.pose(cargo);
    const guideLedge = this.under(rect);
    const guide = guideLedge && this.inView(guideLedge.y, -6) ? this.hire(rect.x + rect.w / 2, guideLedge.y) : undefined;
    if (guide && guideLedge) {
      const spot = clamp(guide.x, rect.x + 18, rect.x + Math.min(rect.w, 420) - 10);
      void this.run(guide, [...this.route(guide, guideLedge, spot), { do: "play", anim: "guide", for: 30 }]);
    }
    const distance = rect.y - cargo.y;
    const start = cargo.y;
    const seconds = clamp(distance / 430, 0.75, 1.7);
    await this.wait(0.12);
    let clock = 0;
    await this.tween(seconds, (k) => {
      clock = k * seconds;
      const eased = k < 0.12 ? (k / 0.12) ** 2 * 0.06 : 0.06 + 0.94 * (1 - (1 - (k - 0.12) / 0.88) ** 2.1);
      const swing = Math.cos(clock * 5.4) * (1 - k) ** 1.1;
      cargo.y = lerp(start, rect.y, eased) + Math.sin(clock * 17) * 1.1 * (1 - k);
      cargo.x = rect.x + sway * swing;
      cargo.turn = ((sway * 0.9) / Math.max(180, rect.w)) * Math.sin(clock * 5.4) * (1 - k);
      cargo.lift = lerp(1, 0.3, k);
      this.pose(cargo);
    });
    await this.tween(0.12, (k) => { cargo.lift = 0.3 * (1 - k * k); cargo.x = rect.x; cargo.turn = 0; cargo.y = rect.y; this.pose(cargo); });
    cargo.ropes = false;
    if (guide) void this.run(guide, Math.random() < 0.6 ? [{ do: "play", anim: "work", for: 0.9 / this.rush }] : []).then(() => this.release(guide));
  }

  /** Words under a shelf come on paper, unrolled from the shelf down. */
  private async unroll(cargo: Cargo, ledge?: Ledge) {
    const { rect } = cargo;
    const roll = document.createElement("i");
    roll.className = "roll";
    cargo.roll = roll;
    cargo.el.append(roll);
    const copy = cargo.el.firstElementChild as HTMLElement;
    cargo.lift = 0.12;
    this.pose(cargo);
    const show = (k: number) => {
      copy.style.clipPath = `inset(-9px -30px ${(rect.h * (1 - k)).toFixed(1)}px -30px)`;
      roll.style.transform = `translateY(${(rect.h * k - 8).toFixed(1)}px) scaleY(${(1.15 - k * 0.6).toFixed(3)})`;
    };
    show(0);
    cargo.el.style.visibility = "hidden";
    const helper = this.hire(rect.x + rect.w / 3, ledge?.y ?? rect.y);
    let x = clamp(rect.x + Math.min(rect.w * 0.4, 150), 24, this.width - 24);
    while (this.agents.some((one) => one !== helper && one.here && one.rope && Math.abs(one.x - x) < this.gap * 0.9) && x < this.width - 60) x += this.gap;
    if (helper && !ledge) {
      // With no shelf to stand on, they come down a rope with it.
      this.warp(helper, x, rect.y + 20, null); helper.flip = false; helper.rope = { x0: x, x1: x, y0: Math.max(0, this.top - 600), y1: rect.y + rect.h + 60 };
      void this.run(helper, [{ do: "play", anim: "climb", for: 60 }]);
    }
    if (helper && ledge) {
      if (helper.ledge !== ledge) this.warp(helper, clamp(rect.x - 60, ledge.x0, ledge.x1), ledge.y, ledge);
      await this.run(helper, [{ do: "walk", x }]);
      void this.run(helper, [{ do: "play", anim: "lower", for: 30, flip: false }]);
    }
    cargo.el.style.visibility = "";
    await this.tween(clamp(rect.h / 190, 0.5, 1.2), (k) => { const eased = k < 0.5 ? 2 * k * k : 1 - (1 - k) ** 2 * 2; show(eased); if (helper && !ledge) helper.y = rect.y + 20 + (rect.h + 24) * eased; });
    if (helper && !ledge) {
      // Done there, so they slip away, without climbing over what they have just put up.
      helper.shy = -1;
      void this.wait(0.2).then(() => { helper.here = false; helper.ledge = null; helper.rope = null; this.stop(helper); this.release(helper); });
    } else if (helper) void this.run(helper, Math.random() < 0.5 ? [{ do: "play", anim: "cheer", for: 0.8 }] : []).then(() => this.release(helper));
  }

  /** Something small is walked in overhead, then passed up or down into place. */
  private async carry(cargo: Cargo) {
    const { rect } = cargo;
    const middle = rect.x + rect.w / 2;
    const ledge = this.nearestLedge(middle, rect.y + rect.h, (one) => one.x0 <= middle && one.x1 >= middle && Math.abs(one.y - rect.y - rect.h) < 260 && one.fixed);
    const agent = ledge ? this.hire(middle, ledge.y) : undefined;
    if (!ledge || !agent) return this.hoist(cargo);
    const height = HANDS[agent.who] * this.unit;
    if (agent.ledge !== ledge || !this.inView(agent.y)) this.warp(agent, middle < this.width / 2 ? -40 : this.width + 40, ledge.y, ledge);
    // They fetch it from just off screen when they are close, and otherwise already have it.
    if (agent.x > 0 && agent.x < this.width && Math.abs(agent.x - middle) < 200) agent.x += agent.x < middle ? -Math.min(agent.x + 40, 200) : Math.min(this.width + 40 - agent.x, 200);
    const follow = () => {
      const bob = Math.abs(Math.sin(agent.at * 6)) * 2;
      cargo.x = agent.x - rect.w / 2; cargo.y = agent.y - height - rect.h + bob; cargo.lift = 0.9; cargo.turn = Math.sin(agent.at * 6) * 0.012;
      this.pose(cargo);
    };
    follow();
    let walking = true;
    void this.run(agent, [{ do: "walk", x: middle, anim: "carry" }]).then(() => { walking = false; });
    while (walking) await this.tween(0.03, follow);
    const from = { x: cargo.x, y: cargo.y };
    void this.run(agent, [{ do: "play", anim: "guide", for: 0.7 }]).then(() => this.release(agent));
    await this.tween(0.34, (k) => { const eased = settle(k); cargo.x = lerp(from.x, rect.x, eased); cargo.y = lerp(from.y, rect.y, eased) - Math.sin(k * Math.PI) * 12; cargo.turn = 0; cargo.lift = 0.9 * (1 - k); this.pose(cargo); });
  }

  /** Ask everyone in view for the same thing. */
  everyone(anim: "cheer" | "work" | "rest" | "sit" | "sleep" = "cheer", seconds = 2) {
    for (const agent of this.agents) if (!agent.busy && agent.here && agent !== this.me && !agent.rope && !agent.air && this.inView(agent.y) && !this.mischief.cross(agent) && agent.ledge) {
      const sitting = agent.ledge?.sit.some(([a, b]) => agent.x >= a && agent.x <= b);
      void this.run(agent, [{ do: "play", anim: "idle", for: Math.random() * 0.4 }, { do: "play", anim: (anim === "sit" || anim === "sleep") && !sitting ? "rest" : anim, for: seconds * between(0.8, 1.2) }]);
    }
  }
  cheer() { this.everyone("cheer", 1.9); }
  /** Work the light out again, after something else has changed a colour. */
  refreshLight() { this.applyLight(true); }
  /** Send someone to a piece of the page: down a rope to it, a few strokes of work, and back up. */
  visit(el: HTMLElement) {
    const box = this.place(el);
    if (!this.wardrobe || this.calm || !this.inView(box.y + box.h / 2)) return;
    const agent = this.hire(box.x + box.w / 2, box.y);
    if (!agent) return;
    this.mischief.emote(agent, "bang");
    const x = clamp(box.x + Math.min(box.w * 0.5, 180), 30, this.width - 30);
    const y = box.y + Math.min(box.h, 120) + 8;
    const out = this.top + this.head - 8;
    this.warp(agent, x, out, null);
    void this.run(agent, [{ do: "climb", x, y }, { do: "hang", for: 0.3 }, { do: "play", anim: "work", for: 2.4 }, { do: "play", anim: "cheer", for: 0.9 }, { do: "climb", x, y: out }]).then(() => { agent.here = false; agent.ledge = null; this.release(agent); });
  }

  /* ---------- driving one of the crew ---------- */

  drive(on: boolean) {
    if (!on) {
      this.dropMine();
      if (this.me) { this.me.busy = false; this.me.hold = 0.6; this.me.rope = null; this.me.goal = this.me.x; }
      this.me = null; this.pad = { x: 0, y: 0 }; this.mark(null);
      if (this.mode === "drive") this.mode = "page";
      this.tell();
      return;
    }
    if (!this.wardrobe) return;
    const middle = this.top + this.height * 0.55;
    const agent = this.free(this.width / 2, middle, true).find((one) => one.here && this.inView(one.y, -30) && one.x > 20 && one.x < this.width - 20) ?? this.free(this.width / 2, middle, true)[0];
    if (!agent) return;
    this.take(agent);
    if (this.mode === "page") this.mode = "drive";
    this.tell();
  }
  private take(agent: Agent) {
    if (this.me && this.me !== agent) { this.me.busy = false; this.me.hold = 0.5; }
    this.stop(agent);
    if (agent.ledge === this.floor) agent.ledge = null;
    if (!agent.here || (!agent.ledge && !agent.rope) || !this.inView(agent.y, -20)) { const ledge = this.nearestLedge(this.width / 2, this.top + this.height * 0.6); if (ledge) { agent.ledge = ledge; agent.y = ledge.y; agent.x = clamp(this.width / 2, ledge.x0 + 20, ledge.x1 - 20); } }
    agent.busy = true; agent.here = true; agent.shy = 0; agent.puppet.veil(false); agent.anim = "cheer"; agent.at = 0; agent.hold = 0.8; agent.vy = 0; agent.x = clamp(agent.x, 20, this.width - 20);
    this.me = agent;
  }
  steer(x: number, y: number) { this.pad = { x, y }; this.wake(); }
  /** Links that leave the site go to the phone while it is the remote. */
  linkTo(away: Stage["away"]) { this.away = away; this.tell(); }
  press(button: "jump" | "use" | "carry" | "swap" | "cheer") {
    const me = this.me;
    if (!me) return;
    this.wake();
    if (button === "jump") { if (!me.air) { me.vy = -Math.sqrt(2 * 1500 * (this.width < 760 ? 118 : 138)); me.air = true; me.ledge = null; me.rope = null; me.at = 0; } }
    else if (button === "swap") { this.dropMine(); const others = this.free(me.x, me.y, true).filter((one) => this.inView(one.y, -20)); others.sort((a, b) => a.id - b.id); const next = others.find((one) => one.id > me.id) ?? others[0]; if (next) this.take(next); this.tell(); }
    else if (button === "cheer") { this.show(me, "cheer"); me.at = 0; me.hold = 1.5; this.cheer(); }
    else if (button === "carry") { if (this.mine) this.dropMine(); else this.liftNear(); }
    else if (button === "use") { if (this.hot) this.open(this.hot); else { this.show(me, "cheer"); me.hold = 0.8; } }
  }
  private open(el: HTMLElement) {
    const link = el instanceof HTMLAnchorElement ? el : null;
    if (link && this.away && (link.target === "_blank" || link.protocol === "mailto:")) { this.away(link.href, (el.getAttribute("aria-label") || el.textContent || "").trim()); this.show(this.me!, "cheer"); this.me!.hold = 0.8; return; }
    const spot = link?.hash && link.pathname === location.pathname ? document.getElementById(link.hash.slice(1)) : null;
    if (spot) { this.sendTo(this.place(spot).y + this.height * 0.5); return; }
    el.click();
  }
  /** Move whoever is being driven to another part of the page. */
  private sendTo(y: number) {
    const { me } = this;
    if (!me) return;
    const ledge = this.nearestLedge(me.x, y);
    if (!ledge) return;
    me.x = clamp(me.x, Math.max(24, ledge.x0 + 12), Math.min(this.width - 24, ledge.x1 - 12)); me.y = Math.max(0, ledge.y - 260); me.ledge = null; me.air = true; me.vy = 0; me.rope = null;
    if (this.mode === "held") this.y0 = clamp(y - this.height * 0.5, 0, Math.max(0, this.root.sheet.offsetHeight - this.height));
    this.mark(null);
  }
  /** A new page has taken the old one's place. */
  arrive() {
    this.mischief.arrive();
    if (this.mine) { this.cargo.delete(this.mine); this.mine.el.remove(); this.mine = null; this.mineEl = null; }
    this.hot = null;
    if (this.mode === "held") this.y0 = 0;
    this.measure();
    if (this.me) { this.sendTo(300); this.tell(); }
  }
  private driveMe(me: Agent, dt: number) {
    const { x, y } = this.pad;
    me.at += dt;
    me.goal = me.x;
    if (me.hold > 0) me.hold -= dt;
    const running = Math.abs(x) > 0.18;
    const speed = this.width < 760 ? 190 : 260;
    if (running) { const edge = this.mode === "held" ? 34 : 14; me.x = clamp(me.x + x * speed * dt, edge, this.width - edge); me.flip = x < 0; me.hold = 0; }
    const climbing = Math.abs(y) > 0.45 && Math.abs(y) > Math.abs(x) && !me.air;
    if (climbing || me.rope) {
      if (Math.abs(y) > 0.3) {
        const goal = me.y + y * speed * 0.72 * dt;
        const crossed = this.ledges.find((ledge) => me.x >= ledge.x0 && me.x <= ledge.x1 && ((y < 0 && me.y > ledge.y + 2 && goal <= ledge.y) || (y > 0 && me.y < ledge.y - 2 && goal >= ledge.y)));
        const above = this.ledges.some((ledge) => me.x >= ledge.x0 && me.x <= ledge.x1 && ledge.y < me.y - 2);
        const below = this.ledges.some((ledge) => me.x >= ledge.x0 && me.x <= ledge.x1 && ledge.y > me.y + 2);
        if (crossed) { me.y = crossed.y; me.ledge = crossed; me.rope = null; this.show(me, "idle"); }
        else if (y < 0 ? above : below) {
          const next = this.ledges.filter((ledge) => me.x >= ledge.x0 && me.x <= ledge.x1 && ledge.y < goal).pop();
          me.y = goal; me.ledge = null; this.show(me, "climb"); me.rope = { x0: me.x, x1: me.x, y0: (next?.y ?? this.top) - 4, y1: Math.max(me.y + 18, me.rope?.y1 ?? me.y) };
        }
      } else if (running) { me.rope = null; me.air = true; me.vy = 0; } else me.at -= dt;
    } else if (me.air || !me.ledge) {
      me.vy = Math.min(900, me.vy + 1500 * dt);
      const from = me.y;
      me.y += me.vy * dt;
      this.show(me, "jump");
      me.at = me.vy < -80 ? 0 : 0.13;
      const land = me.vy > 0 ? this.ledges.find((ledge) => me.x >= ledge.x0 && me.x <= ledge.x1 && from <= ledge.y + 1 && me.y >= ledge.y) : undefined;
      if (land) { me.y = land.y; me.ledge = land; me.air = false; me.vy = 0; me.hold = 0.12; me.anim = "jump"; me.at = 0.26; }
      if (me.y > this.root.sheet.offsetHeight + 60) { const ledge = this.nearestLedge(me.x, this.top + this.height / 2); if (ledge) { me.y = ledge.y; me.ledge = ledge; me.air = false; me.x = clamp(me.x, ledge.x0, ledge.x1); } }
    } else {
      if (me.x < me.ledge.x0 || me.x > me.ledge.x1) { me.air = true; me.ledge = null; me.vy = 0; }
      else if (running) { this.show(me, this.mine ? "carry" : "walk"); me.at += dt * (Math.abs(x) * 1.5 - 0.6); }
      else if (me.hold <= 0) this.show(me, this.mine ? "guide" : "idle");
    }
    if (this.mine) { const { rect } = this.mine; this.mine.x = me.x - rect.w / 2; this.mine.y = me.y - HANDS[me.who] * this.unit - rect.h; this.mine.lift = 1; this.pose(this.mine); }
    // Keep them in view.
    const aim = me.y - this.height * 0.62;
    const limit = Math.max(0, this.root.sheet.offsetHeight - this.height);
    const wanted = clamp(aim, 0, limit);
    const now = this.top;
    if (Math.abs(wanted - now) > (this.mode === "held" ? 130 : 90)) {
      const next = now + (wanted - now) * (1 - Math.exp(-dt * 4));
      if (this.mode === "held") { this.y0 = next; window.dispatchEvent(new Event("scroll")); } else { window.scrollTo({ top: next, behavior: "instant" as ScrollBehavior }); this.seenY = window.scrollY; }
    }
    this.sniff(me);
  }
  private sniff(me: Agent) {
    if (this.time - this.held < 0.12) return;
    this.held = this.time;
    let best: HTMLElement | null = null;
    let near = 74;
    this.root.sheet.querySelectorAll<HTMLElement>("a[href],button:not([disabled])").forEach((el) => {
      const box = this.place(el);
      if (!box.w || !this.inView(box.y, 100)) return;
      const off = Math.hypot(Math.max(box.x - me.x, 0, me.x - box.x - box.w), Math.max(box.y - me.y, 0, me.y - 50 - box.y - box.h));
      if (off < near) { near = off; best = el; }
    });
    this.mark(best);
  }
  private mark(el: HTMLElement | null) {
    if (el === this.hot) return;
    if (this.hot) delete this.hot.dataset.hot;
    this.hot = el;
    if (el) el.dataset.hot = "";
    this.tell();
  }
  private liftNear() {
    const me = this.me!;
    let best: HTMLElement | null = null;
    let least = 1e9;
    this.root.sheet.querySelectorAll<HTMLElement>("[data-part]").forEach((el) => {
      if (el.dataset.wait !== undefined || el.dataset.away !== undefined) return;
      const box = this.place(el);
      if (box.w > this.width * 0.7) return;
      const off = Math.hypot(Math.max(box.x - me.x, 0, me.x - box.x - box.w), Math.max(box.y - me.y, 0, me.y - 60 - box.y - box.h));
      if (off < 90 && off * 400 + box.w * box.h < least) { least = off * 400 + box.w * box.h; best = el; }
    });
    const target = best as HTMLElement | null;
    if (!target) { this.show(me, "rest"); me.hold = 0.8; return; }
    this.mine = this.lifted([target]);
    this.mineEl = target;
    target.dataset.wait = ""; target.dataset.away = "";
    this.cargo.add(this.mine);
    this.tell();
  }
  private dropMine() {
    const { mine, mineEl } = this;
    if (!mine || !mineEl) return;
    this.mine = null; this.mineEl = null;
    const ledge = this.under({ x: mine.x, y: mine.y, w: mine.rect.w, h: mine.rect.h }, 4000);
    const from = mine.y;
    const to = (ledge?.y ?? from + 60) - mine.rect.h;
    void this.tween(clamp(Math.sqrt((to - from) / 800), 0.1, 0.9), (k) => { mine.y = lerp(from, to, k * k); mine.lift = lerp(1, 0.2, k); this.pose(mine); }).then(async () => {
      this.puff(mine.x, mine.y + mine.rect.h, mine.rect.w);
      await this.wait(3.5);
      // The crew notices, and puts it back.
      const start = { x: mine.x, y: mine.y };
      const agent = this.hire(mine.x + mine.rect.w / 2, to + mine.rect.h);
      if (agent && ledge) await this.run(agent, [...this.route(agent, ledge, mine.x + mine.rect.w / 2), { do: "play", anim: "guide", for: 0.35 }]);
      await this.tween(clamp(Math.hypot(start.x - mine.rect.x, start.y - mine.rect.y) / 420, 0.5, 1.4), (k) => { const eased = settle(k); mine.x = lerp(start.x, mine.rect.x, eased); mine.y = lerp(start.y, mine.rect.y, eased) - Math.sin(k * Math.PI) * 40; mine.lift = Math.sin(k * Math.PI) * 0.8; this.pose(mine); });
      delete mineEl.dataset.away;
      this.land([mineEl], mine);
      this.release(agent);
    });
    this.tell();
  }

  /* ---------- the view from the phone ---------- */

  hold(on: boolean) {
    if (on === (this.mode === "held")) return;
    const { world, sheet, layer } = this.root;
    if (on) {
      this.y0 = window.scrollY;
      this.mode = "held";
      document.documentElement.dataset.held = "";
      sheet.style.transform = `translate3d(0,${-this.y0}px,0)`;
      if (!this.me) this.drive(true);
      this.measure();
    } else {
      const y = this.y0;
      delete document.documentElement.dataset.held;
      sheet.style.transform = ""; layer.style.transform = ""; this.root.tilt.style.transform = "";
      this.mode = "page";
      this.tilt = { x: 0, y: 0, tx: 0, ty: 0 };
      window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
      this.drive(false);
      this.measure();
    }
    world.dataset.mode = this.mode;
   
    this.tell();
  }
  /** Turn the wall, in degrees. */
  turn(x: number, y: number) { this.tilt.tx = clamp(x, -38, 38); this.tilt.ty = clamp(y, -52, 52); this.wake(); }

  /* ---------- drawing ---------- */

  /** Do one step soon. While something moves that is every frame; otherwise only when the next picture is due. */
  wake() {
    if (this.stopped || this.frame || document.hidden) return;
    clearTimeout(this.nap); this.nap = 0;
    this.frame = requestAnimationFrame(this.tick);
  }
  private rest() {
    if (this.stopped || document.hidden) return;
    const { me } = this;
    const lively = this.tweens.size > 0 || this.mode === "held" || !!this.mine || now() - this.scrolledAt < 260
      || (!!me && (me.air || !me.ledge || this.pad.x !== 0 || this.pad.y !== 0 || Math.abs(clamp(me.y - this.height * 0.62, 0, Math.max(0, this.root.sheet.offsetHeight - this.height)) - this.top) > 92))
      || this.agents.some((agent) => agent !== me && agent.here && (agent.air || agent.busy));
    if (lively) { this.wake(); return; }
    // A stroll is a pixel or so at a time, so every other frame is enough for it.
    if (this.agents.some((agent) => agent.here && ["walk", "climb", "hop"].includes(agent.steps[0]?.do ?? ""))) { clearTimeout(this.nap); this.nap = window.setTimeout(() => { this.nap = 0; this.wake(); }, 20); return; }
    if (this.calm && !me && this.agents.every((agent) => agent.here && !agent.steps.length && (agent.who !== "thraize" || agent.anim === "type" || agent.anim === "work"))) return;
    let soon = this.watchers.size ? 0.1 : 0.9;
    for (const agent of this.agents) {
      const step = agent.steps[0];
      if (!agent.here) { soon = Math.min(soon, Math.max(0.05, agent.hold)); continue; }
      if (this.inView(agent.y - 40, 60) && step?.do !== "hang") { const { fps } = this.wardrobe!.move(agent.who, agent.anim); soon = Math.min(soon, (1 - ((agent.at * fps) % 1)) / fps + 0.002); }
      if (step && "for" in step) soon = Math.min(soon, Math.max(0.02, step.for)); else if (!step && !agent.busy) soon = Math.min(soon, Math.max(0.02, agent.hold));
    }
    clearTimeout(this.nap);
    this.nap = window.setTimeout(() => { this.nap = 0; this.napped = true; this.tick(now()); }, clamp(soon, 0.03, 0.9) * 1000);
  }

  private tick = (at: number) => {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    if (this.stopped || document.hidden) return;
    const raw = Math.max(0, (at - this.last) / 1000);
    const dt = Math.min(this.napped ? 1 : 0.06, raw);
    if (!this.napped && raw < 1.5) this.judge(raw);
    this.napped = false;
    this.last = at;
    this.time += dt;
    this.seenY = window.scrollY;
    this.applyLight();
    for (const tween of [...this.tweens]) {
      tween.t += this.hurry ? tween.for : dt * (this.building ? this.rush : 1);
      const k = Math.min(1, tween.t / tween.for);
      tween.step(k);
      if (k >= 1) { this.tweens.delete(tween); tween.end(); }
    }
    this.follow();
    this.pace2 = dt ? lerp(this.pace2, (this.top - this.seenTop) / dt, 0.2) : 0;
    this.seenTop = this.top;
    this.watchers.forEach((watcher) => watcher({ at: this.top, speed: this.pace2, dt }));
    if (this.wardrobe) this.moveAgents(dt);
    if (this.mode === "held") {
      const { tilt } = this;
      const k = 1 - Math.exp(-dt * 11);
      tilt.x += (tilt.tx - tilt.x) * k; tilt.y += (tilt.ty - tilt.y) * k;
      this.root.tilt.style.transform = `scale(${this.width < 760 ? 0.84 : 0.8}) rotateX(${tilt.x.toFixed(2)}deg) rotateY(${tilt.y.toFixed(2)}deg)`;
      this.root.sheet.style.transform = `translate3d(0,${-this.y0.toFixed(1)}px,0)`;
      this.root.layer.style.transform = `translate3d(0,${-this.y0.toFixed(1)}px,54px)`;
    }
    this.paint();
    this.rest();
    this.seenY = null;
  };

  /** If a device can't even manage this, the page is finished for it at once. */
  private judge(raw: number) {
    if (this.patient || this.crawling || !this.building) return;
    this.pace += (raw - this.pace) * 0.05;
    this.sincePace += raw;
    if (this.sincePace > 4 && this.pace > 1 / 9) { this.crawling = true; this.tell(); }
  }

  /** A rope is one thin line, stretched. */
  private line(owner: object, index: number, rope: Rope, home: HTMLElement, by = 0) {
    const lines = this.ropes.get(owner) ?? [];
    let line = lines[index];
    if (!line) { line = document.createElement("i"); line.className = "rope"; lines[index] = line; this.ropes.set(owner, lines); }
    if (line.parentElement !== home) home.prepend(line);
    const tall = Math.max(1, rope.y1 - rope.y0);
    const lean = Math.atan2(rope.x1 - rope.x0, tall);
    line.style.transform = `translate3d(${rope.x0.toFixed(1)}px,${(rope.y0 - by).toFixed(1)}px,0) rotate(${(-lean).toFixed(4)}rad) scaleY(${(Math.hypot(tall, rope.x1 - rope.x0) / 100).toFixed(3)})`;
  }
  private cut(owner: object) { this.ropes.get(owner)?.forEach((one) => one.remove()); this.ropes.delete(owner); }
  private paint() {
    if (!this.wardrobe) return;
    const { top, unit } = this;
    for (const agent of this.agents) {
      const { puppet } = agent;
      const seen = agent.here && this.inView(agent.y - 40, 120) && (this.mode !== "held" || agent === this.me || Math.abs(agent.x - this.width / 2) < this.width / 2 - 16);
      puppet.show(seen);
      // Whoever is with the television is on a sheet that doesn't scroll, so scrolling moves nothing.
      const pin = this.mode !== "held" && this.pinned(agent);
      const home = pin ? this.root.pin : this.root.layer;
      if (seen && agent.rope && !this.wardrobe.flies(agent.who)) this.line(agent, 0, agent.rope, home, pin ? top : 0); else this.cut(agent);
      if (!seen) continue;
      if (puppet.el.parentElement !== home) home.append(puppet.el);
      const move = this.wardrobe.move(agent.who, agent.anim);
      const count = this.wardrobe.count(agent.who, agent.anim);
      const raw = Math.max(0, Math.floor(agent.at * move.fps));
      puppet.draw(agent.anim, this.calm && agent !== this.me ? 0 : move.loop === 0 ? Math.min(count - 1, raw) : raw % count, agent.flip, unit, this.lit);
      puppet.move(agent.x, agent.y - (pin ? top : 0));
    }
    for (const cargo of this.cargo) {
      if (!cargo.ropes) { this.cut(cargo); continue; }
      const { rect } = cargo;
      const inset = clamp(rect.w * 0.12, 8, 60);
      (rect.w > 120 ? [inset, rect.w - inset] : [rect.w / 2]).forEach((at, index) => this.line(cargo, index, { x0: rect.x + at, y0: top - 20, x1: cargo.x + at, y1: cargo.y + 3 }, this.root.layer));
    }
    for (const owner of [...this.ropes.keys()]) if (!this.cargo.has(owner as Cargo) && !this.agents.includes(owner as Agent)) this.cut(owner);
    this.mischief.paint();
    const tag = this.root.layer.querySelector<HTMLElement>("[data-me]");
    if (!tag) return;
    const { me } = this;
    if (tag.hidden !== !me) tag.hidden = !me;
    if (me) { if (tag.textContent !== names[me.who]) tag.textContent = names[me.who]; tag.style.transform = `translate3d(${me.x.toFixed(1)}px,${(me.y - (TALL[me.who] + 0.2) * unit - (this.mine ? this.mine.rect.h + 8 : 0)).toFixed(1)}px,0) translate(-50%,-100%)`; }
  }
}
