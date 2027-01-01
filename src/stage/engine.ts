import { commitsByHour, mostCommitsInAnHour } from "@/content/commits";
import { CrewRenderer, sheets, type Puff, type Rope, type Sprite } from "@/stage/gl";
import { clockText, lagosHour, lightAt, lightVariables, type Light } from "@/stage/light";
import moves from "@/stage/moves.json";

/**
 * Runs everything that moves: the light, the crew, the build and the view from
 * the phone remote. The page itself is ordinary HTML; this only delivers it.
 */

type Move = { n: number; fps: number; stride?: number; climb?: number; seat?: number; loop?: number };
const MOVES = moves as Record<string, Move>;
const UNIT = 80; // atlas pixels to one unit of a crew member's own size
const HANDS = 2.03; // how high they hold things, in those units
const NAMES: Record<string, string> = { tobi: "Tobi", zuri: "Zuri", musa: "Musa", ada: "Ada", emeka: "Emeka", kemi: "Kemi" };
const CREW = ["zuri", "tobi", "ada", "musa", "emeka"];

/** Somewhere to stand. One that is stuck stays with the screen while the page scrolls past. */
type Ledge = { x0: number; x1: number; y: number; el: Element | null; fixed: boolean; stuck?: number };
type Step =
  | { do: "walk"; x: number; anim?: string; speed?: number }
  | { do: "climb"; x: number; y: number; to?: Ledge }
  | { do: "play"; anim: string; for: number; flip?: boolean }
  | { do: "call"; run: () => void };
type Agent = {
  id: number; who: string; x: number; y: number; flip: boolean; anim: string; at: number; still: boolean;
  steps: Step[]; done: (() => void) | null; busy: boolean; leaving: boolean; ledge: Ledge | null; rope: Rope | null; vy: number; air: boolean; hold: number;
};
type Rect = { x: number; y: number; w: number; h: number };
type Cargo = { el: HTMLElement; base: Rect; rect: Rect; x: number; y: number; turn: number; lift: number; ropes: number | null; roll?: HTMLElement };
export type Pad = { x: number; y: number };
export type Status = { hour: number; live: boolean; clock: string; phase: string; crew: number; count: number; mode: Mode; built: boolean; building: boolean; name: string; hint: string; holding: boolean; crawling: boolean; scene: boolean };
export type Mode = "page" | "drive" | "held";
export type CodeLine = { raw: string; block: string | null };

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const between = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
const settle = (t: number) => 1 - (1 - t) ** 3;

/** What the crew is up to, by hour: the words for it, and how often each thing happens. */
const PHASES: [until: number, words: string, mix: Record<string, number>][] = [
  [4.6, "Deep night. Some are asleep", { sleep: 6, sit: 2, sip: 1, hammer: 1, walk: 2 }],
  [6.2, "Last of the night shift", { sleep: 4, sip: 3, walk: 2, sweep: 1 }],
  [8.2, "Sunrise. Stretching and sweeping", { stretch: 5, sweep: 4, sip: 3, walk: 2 }],
  [12, "Morning rush", { hammer: 4, paint: 4, walk: 4, sweep: 1 }],
  [14, "Midday. A slow lunch", { sit: 5, sip: 4, talk: 3, walk: 2 }],
  [17, "Afternoon push", { hammer: 4, paint: 4, walk: 4, talk: 1 }],
  [18.9, "Sunset. Winding down", { sweep: 3, sit: 4, talk: 3, sip: 2, walk: 2 }],
  [21, "Dusk. Lamps on", { hammer: 3, walk: 3, talk: 3, sit: 2, paint: 1 }],
  [24, "Night shift", { hammer: 3, walk: 3, sit: 2, sip: 2, sleep: 1, paint: 2 }],
];
export const phaseAt = (hour: number) => PHASES.find(([until]) => hour < until) ?? PHASES[0];
/** How busy my own year was at this hour, from 0 to 1. */
export const busyAt = (hour: number) => commitsByHour[Math.floor(hour) % 24][0] / mostCommitsInAnHour;

export class Stage {
  private crew: CrewRenderer | null = null;
  private crewCanvas: HTMLCanvasElement;
  private frame = 0;
  private last = 0;
  private time = 0;
  private listeners = new Set<(status: Status) => void>();
  private agents: Agent[] = [];
  private ledges: Ledge[] = [];
  private cargo = new Set<Cargo>();
  private puffs: (Puff & { vx: number; vy: number; age: number; life: number })[] = [];
  private tweens = new Set<{ t: number; for: number; step: (k: number) => void; end: () => void }>();
  private light: Light = lightAt(12);
  private width = 0;
  private height = 0;
  private covers: { top: number; bottom: number; el: HTMLElement }[] = [];
  private was = 0;
  private staffed: number | null = null;
  coder: "type" | "sit" | "sip" | "wave" | "sleep" = "sit";
  private coderAt = 0;
  private watchers = new Set<(now: { at: number; speed: number; dt: number }) => void>();
  private pace2 = 0;
  private seenTop = 0;
  private hour: number | null = null;
  private shownHour = -1;
  private serial = 0;
  private stopped = false;
  private calm: boolean;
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
  /** For tests: never lower the quality. */
  patient = false;
  private pace = 1 / 60;
  private sincePace = 0;
  private level = 0;
  crawling = false;
  built = true;
  building = false;
  rush = 1;
  /** Someone pressed Skip: whatever is on its way lands now. */
  hurry = false;
  sceneReady: Promise<boolean>;

  constructor(private root: { world: HTMLElement; tilt: HTMLElement; slab: HTMLElement; sheet: HTMLElement; layer: HTMLElement; crew: HTMLCanvasElement }) {
    this.crewCanvas = root.crew;
    this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.measure();
    this.applyLight(true);
    this.sceneReady = this.load();
    this.listen(true);
    this.frame = requestAnimationFrame(this.tick);
  }

  private async load() {
    try {
      this.crew = new CrewRenderer(this.crewCanvas);
      const cast = this.width < 760 ? CREW.slice(0, 3) : CREW;
      await Promise.all([this.crew.load(cast[0]), this.crew.load(cast[1]), this.crew.load("kemi")]);
      if (this.stopped) return false;
      document.documentElement.dataset.scene = "on";
     
      void Promise.all(cast.slice(2).map((who) => this.crew!.load(who).catch(() => undefined)));
      this.staff(true);
      return true;
    } catch (error) {
      if (process.env.NODE_ENV !== "production") console.error("The scene could not start:", String(error).slice(0, 700));
      this.crew = null;
      document.documentElement.dataset.scene = "off";
      this.tell();
      return false;
    }
  }

  dispose() {
    this.stopped = true;
    cancelAnimationFrame(this.frame);
    this.listen(false);
    this.crew?.dispose();
  }

  /* ---------- the page and its ledges ---------- */

  private onResize = () => { this.measure(); };
  private listen(on: boolean) {
    const change = on ? "addEventListener" : "removeEventListener";
    window[change]("resize", this.onResize);
  }

  get top() { return this.mode === "held" ? this.y0 : window.scrollY; }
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

  /** Read the layout again. Call it after the page changes. */
  measure = () => {
    this.width = document.documentElement.clientWidth;
    this.height = window.innerHeight;
    const found: Ledge[] = [];
    this.covers = [...document.querySelectorAll<HTMLElement>("[data-cover]")].map((el) => { const box = this.place(el); return { top: box.y, bottom: box.y + box.h, el }; });
    document.querySelectorAll<HTMLElement>("[data-ledge]").forEach((el) => {
      if (el.closest("[data-wait]")) return;
      const box = this.place(el);
      if (box.w < 60) return;
      if (el.dataset.ledge === "stuck") { const at = box.y - this.top; if (!this.coverOver(box.y)) found.push({ x0: box.x + 6, x1: box.x + box.w - 6, y: box.y, el, fixed: true, stuck: at }); return; }
      const across = el.dataset.ledge === "shelf";
      found.push({ x0: across && box.x < 90 ? -60 : box.x + 8, x1: across && box.x + box.w > this.width - 90 ? this.width + 60 : box.x + box.w - 8, y: box.y, el, fixed: across });
    });
    this.ledges = found.sort((a, b) => a.y - b.y);
    // Everyone stays on the ledge they were on, wherever it has moved to.
    for (const agent of this.agents) {
      if (!agent.ledge) continue;
      const old = agent.ledge;
      const same = this.ledges.find((ledge) => ledge.el === old.el);
      agent.ledge = same ?? this.nearestLedge(agent.x, agent.y) ?? null;
      if (agent.ledge && !agent.rope && !agent.air) agent.y = agent.ledge.y;
    }
   
  };

  /** The part of the page that hides this height of the screen's own television, if there is one. */
  private coverOver(y: number) { return this.covers.find((cover) => cover.top <= y && cover.bottom > y); }
  /** Keep whoever stands on the television with the television, and let a part of the page that slides over it pick them up. */
  private follow() {
    const top = this.top;
    const by = top - this.was;
    this.was = top;
    const set = document.querySelector<HTMLElement>('[data-ledge="stuck"]');
    const here = this.ledges.find((ledge) => ledge.stuck !== undefined);
    if (here?.stuck !== undefined && by) {
      here.y = top + here.stuck;
      for (const agent of this.agents) if (agent.ledge === here && !agent.air) {
        agent.y = agent.rope ? agent.y + by : here.y;
        if (agent.rope) { agent.rope.y0 += by; agent.rope.y1 += by; }
        for (const step of agent.steps) if (step.do === "climb" && agent.ledge === here) step.y += by;
      }
      for (const agent of this.agents) if (agent.ledge !== here) for (const step of agent.steps) if (step.do === "climb" && step.to === here) step.y += by;
    }
    if (!set) return;
    const y = top + (here?.stuck ?? this.place(set).y - top);
    const cover = this.coverOver(y);
    if (cover && here) {
      const edge = this.ledges.find((ledge) => ledge.el === cover.el) ?? this.ledges.find((ledge) => Math.abs(ledge.y - cover.top) < 4);
      for (const agent of this.agents) if (agent.ledge === here) { if (edge) { agent.ledge = edge; agent.y = edge.y; agent.rope = null; if (agent.steps[0]?.do === "climb") agent.steps = []; } else this.stop(agent); }
      this.ledges = this.ledges.filter((ledge) => ledge !== here);
    } else if (!cover && !here) this.measure();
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
  private get size() { return (this.width < 760 ? 62 : 82) / (UNIT * 2.05); }
  private get unit() { return this.size * UNIT; }
  private inView(y: number, margin = 0) { return y > this.top - margin && y < this.top + this.height + margin; }

  /* ---------- time and light ---------- */

  get now() { return this.hour ?? lagosHour(); }
  /** Move the sun to another hour, the short way round. */
  async slideTo(hour: number | null) {
    const from = this.now;
    const way = (((hour ?? lagosHour()) - from + 36) % 24) - 12;
    if (this.calm) { this.setHour(hour); return; }
    await this.tween(clamp(Math.abs(way) / 7, 0.5, 1.5), (k) => { this.hour = (from + way * (k * k * (3 - 2 * k)) + 24) % 24; this.applyLight(true); });
    this.setHour(hour);
  }
  /** Ask for a number of crew, or null for what the hour calls for. */
  setCrew(count: number | null) { this.staffed = count === null ? null : clamp(Math.round(count), 0, this.width < 760 ? 14 : 30); this.staff(); }
  /** What the one sitting on the television is doing. */
  seat(doing: Stage["coder"]) { this.coder = doing; }
  /** Called with every frame, for anything that moves with the page. */
  watch(watcher: (now: { at: number; speed: number; dt: number }) => void) { this.watchers.add(watcher); return () => { this.watchers.delete(watcher); }; }
  setHour(hour: number | null) { this.hour = hour; this.applyLight(true); this.staff(); }
  private applyLight(force = false) {
    const now = this.now;
    if (!force && Math.abs(now - this.shownHour) < 1 / 120) return;
    this.shownHour = now;
    this.light = lightAt(now);
    const style = document.documentElement.style;
    for (const [name, value] of Object.entries(lightVariables(this.light))) style.setProperty(name, value);
    document.documentElement.dataset.night = this.light.night > 0.5 ? "" : "no";
   
    this.tell();
  }

  /* ---------- telling the page ---------- */

  subscribe(listener: (status: Status) => void) { this.listeners.add(listener); listener(this.status()); return () => { this.listeners.delete(listener); }; }
  private status(): Status {
    const hour = this.now;
    return {
      hour, live: this.hour === null, clock: clockText(hour), phase: phaseAt(hour)[1], crew: this.wanted(), count: commitsByHour[Math.floor(hour) % 24][0],
      mode: this.mode, built: this.built, building: this.building, name: this.me ? NAMES[this.me.who] : "", hint: this.hot ? (this.hot.getAttribute("aria-label") || this.hot.textContent || "").trim().slice(0, 48) : "", holding: !!this.mine, crawling: this.crawling, scene: !!this.crew && document.documentElement.dataset.scene === "on",
    };
  }
  tell() { const status = this.status(); this.listeners.forEach((listener) => listener(status)); }

  /* ---------- a clock that everything waits on ---------- */

  private tween(seconds: number, step: (k: number) => void = () => undefined) {
    return new Promise<void>((end) => { this.tweens.add({ t: 0, for: Math.max(0.001, seconds), step, end }); });
  }
  wait(seconds: number) { return this.tween(seconds); }

  /* ---------- crew ---------- */

  private wanted() {
    if (this.staffed !== null) return this.staffed;
    const count = Math.round(5 + busyAt(this.now) * 9);
    return this.width < 760 ? Math.round(count * 0.6) : count;
  }
  private add(x: number, ledge: Ledge | null, y: number) {
    const cast = this.width < 760 ? CREW.slice(0, 3) : CREW;
    const used = (who: string) => this.agents.filter((agent) => agent.who === who).length;
    const who = [...cast].sort((a, b) => used(a) - used(b))[0] ?? "zuri";
    const agent: Agent = { id: this.serial++, who, x, y, flip: false, anim: "idle", at: Math.random() * 3, still: false, steps: [], done: null, busy: false, leaving: false, ledge, rope: null, vy: 0, air: false, hold: between(0.1, 1) };
    this.agents.push(agent);
    return agent;
  }
  /** Bring the crew to the number this hour calls for. */
  private staff(first = false) {
    if (!this.crew) return;
    const want = this.wanted();
    const here = this.agents.filter((agent) => !agent.leaving);
    const seen = this.ledges.filter((ledge) => this.inView(ledge.y, -40) && ledge.x1 - ledge.x0 > 120);
    for (let index = here.length; index < want; index += 1) {
      const ledge = pick(seen) ?? this.nearestLedge(this.width / 2, this.top + this.height / 2);
      if (!ledge) return;
      const inside = (first || this.calm) && this.hasRoom(ledge);
      // Whoever there is no room for yet waits out of sight, and comes in by the side or down a rope.
      const agent = inside ? this.add(this.spot(ledge), ledge, ledge.y) : this.add(-90, null, this.top - 600);
      if (!inside) agent.hold = between(0.1, 1.2) * (index - here.length + 1);
    }
    here.filter((agent) => !agent.busy && agent !== this.me).slice(0, Math.max(0, here.length - want)).forEach((agent) => {
      agent.leaving = true;
      const closed = agent.ledge && agent.ledge.x0 >= 0 && agent.ledge.x1 <= this.width;
      this.run(agent, [closed ? { do: "climb", x: agent.x, y: this.top - 90 } : { do: "walk", x: agent.x < this.width / 2 ? -90 : this.width + 90 }]);
    });
    this.tell();
  }

  /** A place on a ledge that isn't already taken. */
  private spot(ledge: Ledge, agent?: Agent) {
    const low = Math.max(36, ledge.x0 + 4);
    const high = Math.min(this.width - 36, ledge.x1 - 4);
    const taken = this.agents.filter((one) => one !== agent && one.ledge === ledge).map((one) => { const last = [...one.steps].reverse().find((step) => step.do === "walk"); return last && last.do === "walk" ? last.x : one.x; });
    let best = (low + high) / 2;
    let room = -1;
    for (let index = 0; index < 9; index += 1) {
      const x = between(low, high);
      const gap = Math.min(150, ...taken.map((at) => Math.abs(at - x))) + Math.random() * 30;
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

  /** The way from one ledge to another: walk to where they overlap, then climb a rope. */
  private route(agent: Agent, ledge: Ledge, x: number): Step[] {
    const target = clamp(x, ledge.x0 + 10, ledge.x1 - 10);
    if (!agent.ledge || agent.ledge === ledge || Math.abs(agent.ledge.y - ledge.y) < 3) return [{ do: "walk", x: target }];
    const from = agent.ledge;
    const low = Math.max(from.x0, ledge.x0, 16) + 6;
    const high = Math.min(from.x1, ledge.x1, this.width - 16) - 6;
    const column = low < high ? clamp(Math.abs(target - agent.x) < 260 ? target : agent.x + Math.sign(target - agent.x) * 90, low, high) : clamp(target, 20, this.width - 20);
    return [{ do: "walk", x: column }, { do: "climb", x: column, y: ledge.y, to: ledge }, { do: "call", run: () => { agent.ledge = ledge; } }, { do: "walk", x: target }];
  }

  private idle(agent: Agent) {
    const [, , mix] = phaseAt(this.now);
    const pace = 0.6 + busyAt(this.now) * 0.7;
    const names = Object.keys(mix);
    let roll = Math.random() * names.reduce((sum, name) => sum + mix[name], 0);
    let act = "walk";
    for (const name of names) { roll -= mix[name]; if (roll <= 0) { act = name; break; } }
    const visible = this.ledges.filter((ledge) => this.inView(ledge.y - 30, -30) && ledge.x1 - ledge.x0 > 90);
    const lost = !agent.ledge || !this.inView(agent.y, 60);
    if (lost && visible.length) {
      // Off screen: come back in from the side, or down a rope from above.
      const isOpen = (one: Ledge) => one.x0 < 0 || one.x1 > this.width;
      const busy = this.agents.filter((one) => one.rope).length > 1;
      const ledge = pick((busy ? visible.filter(isOpen) : visible).filter((one) => this.hasRoom(one)));
      if (!ledge) { agent.hold = between(0.8, 2); return; }
      const open = isOpen(ledge);
      agent.ledge = ledge;
      if (open) {
        const left = ledge.x0 < 0 && (ledge.x1 <= this.width || Math.random() < 0.5);
        agent.x = left ? -50 : this.width + 50; agent.y = ledge.y;
        void this.run(agent, [{ do: "walk", x: this.spot(ledge, agent), speed: this.unit * 3.4 }]);
      } else {
        agent.x = between(ledge.x0 + 12, ledge.x1 - 12); agent.y = Math.min(this.top - 30, ledge.y - 60);
        void this.run(agent, [{ do: "climb", x: agent.x, y: ledge.y, to: ledge }]);
      }
      return;
    }
    if (act === "walk" || agent.x < 24 || agent.x > this.width - 24) {
      const near = visible.filter((ledge) => ledge !== agent.ledge && Math.abs(ledge.y - agent.y) < 520 && this.hasRoom(ledge) && this.crowd(ledge) < 4);
      const ledge = near.length && Math.random() < 0.45 && this.agents.filter((one) => one.rope).length < 2 ? pick(near) : agent.ledge;
      if (!ledge) return;
      void this.run(agent, [...this.route(agent, ledge, this.spot(ledge, agent)), { do: "play", anim: "idle", for: between(0.4, 2) / pace }]);
      return;
    }
    if (act === "talk") {
      const other = this.agents.find((one) => one !== agent && !one.busy && one !== this.me && !one.leaving && one.ledge === agent.ledge && Math.abs(one.x - agent.x) < 340 && !one.rope && !one.air);
      if (other) {
        const middle = (agent.x + other.x) / 2;
        const side = agent.x < other.x ? -1 : 1;
        const long = between(4, 8);
        void this.run(agent, [{ do: "walk", x: middle + side * 33 }, { do: "play", anim: "talk", for: long, flip: side > 0 }]);
        void this.run(other, [{ do: "walk", x: middle - side * 33 }, { do: "play", anim: "idle", for: long * 0.4, flip: side < 0 }, { do: "play", anim: "talk", for: long * 0.6, flip: side < 0 }]);
        return;
      }
      act = "sip";
    }
    const clear = !this.agents.some((one) => one !== agent && one.ledge === agent.ledge && Math.abs(one.x - agent.x) < 46);
    if (!clear && agent.ledge) { void this.run(agent, [{ do: "walk", x: this.spot(agent.ledge, agent) }]); return; }
    const long = act === "sleep" ? between(14, 30) : act === "sit" ? between(6, 12) : between(3, 7) / pace;
    void this.run(agent, [{ do: "play", anim: act, for: long, flip: Math.random() < 0.5 }]);
  }
  private hasRoom(ledge: Ledge) { return this.crowd(ledge) < Math.max(2, (Math.min(this.width, ledge.x1) - Math.max(0, ledge.x0)) / 115); }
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
        if (land) { agent.y = land.y; agent.ledge = land; agent.air = false; }
        continue;
      }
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
        const hurry = agent.busy ? 1.75 : 0.82 + busyAt(this.now) * 0.3;
        const speed = step.speed ?? (move.stride ?? 0.9) * this.unit * (move.fps / move.n) * hurry;
        if (Math.abs(away) <= speed * left + 0.5) { agent.x = step.x; agent.steps.shift(); if (!agent.steps.length) this.show(agent, "idle"); continue; }
        agent.flip = away < 0;
        this.show(agent, anim);
        agent.at += left * (speed / ((move.stride ?? 0.9) * this.unit * (move.fps / move.n)) - 1);
        agent.x += Math.sign(away) * speed * left;
        continue;
      }
      // climbing a rope
      const away = step.y - agent.y;
      if (!agent.rope) agent.rope = { x0: step.x, x1: step.x, y0: Math.min(agent.y, step.y) - 34, y1: Math.max(agent.y, step.y) };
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
  private hire(x: number, y: number) {
    const agent = this.free(x, y)[0];
    if (agent) { agent.busy = true; this.stop(agent); }
    return agent;
  }
  private release(agent?: Agent) { if (agent) { agent.busy = false; agent.hold = between(0.1, 1.2); } }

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
      delete copy.dataset.wait; delete copy.dataset.part; delete copy.dataset.ledge; delete copy.dataset.lamp;
      copy.querySelectorAll<HTMLElement>("[data-ledge],[data-lamp],[data-part]").forEach((node) => { delete node.dataset.ledge; delete node.dataset.lamp; delete node.dataset.part; });
      copy.dataset.on = "";
      Object.assign(copy.style, { position: "absolute", left: `${boxes[index].x - x}px`, top: `${boxes[index].y - y}px`, width: `${boxes[index].w + 0.6}px`, height: `${boxes[index].h}px`, margin: "0", whiteSpace: els.length > 1 ? "nowrap" : "" });
      holder.append(copy);
    });
    // It travels inside the part of the page it belongs to, so it keeps that part's type and spacing.
    (els[0].parentElement ?? this.root.sheet).append(holder);
    const base = this.place(holder);
    return { el: holder, base, rect, x, y, turn: 0, lift: 1, ropes: null };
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
      for (let index = 0; index < Math.min(16, 6 + w / 60); index += 1) this.puffs.push({ x: x + Math.random() * w, y: y + h - 2, r: between(3, 8), a: 0.5, vx: between(-26, 26), vy: between(-26, -4), age: 0, life: between(0.4, 0.9) });
      if (!this.calm) els.forEach((el) => el.animate([{ translate: "0 -2px" }, { translate: "0 1.5px" }, { translate: "0 0" }], { duration: 170, easing: "ease-out" }));
    }
    if (els.some((el) => el.dataset.ledge !== undefined || el.dataset.lamp !== undefined || el.querySelector("[data-ledge],[data-lamp]"))) this.measure();
  }
  /** Put pieces in place with no show. */
  settle(els: HTMLElement[]) { this.land(els); }

  /** Bring one piece to its place and fix it there. */
  async deliver(els: HTMLElement[]) {
    const seen = els.filter((el) => el.isConnected);
    if (!seen.length) return;
    if (!this.crew || this.calm || this.hurry || this.mode === "held") return this.land(seen);
    const kind = seen[0].dataset.part;
    const cargo = this.lifted(seen);
    const { rect } = cargo;
    if (!this.inView(rect.y + rect.h / 2, this.height * 0.8)) return this.land(seen, cargo);
    this.cargo.add(cargo);
    if (kind === "frame") await this.push(cargo);
    else if (kind === "plate") await this.carry(cargo);
    else {
      const above = seen.length === 1 && seen[0].dataset.word === undefined ? this.ledges.filter((ledge) => ledge.y <= rect.y + 4 && rect.y - ledge.y < 190 && ledge.x0 < rect.x + 40 && ledge.x1 > rect.x + 60).pop() : undefined;
      if (kind === "text") await this.unroll(cargo, above); else await this.hoist(cargo);
    }
    this.land(seen, cargo);
  }

  private under(rect: Rect, reach = 330) {
    return this.ledges.filter((ledge) => ledge.y >= rect.y + rect.h - 12 && ledge.y - rect.y - rect.h < reach && ledge.x0 < rect.x + rect.w && ledge.x1 > rect.x).sort((a, b) => a.y - b.y)[0];
  }

  private async hoist(cargo: Cargo) {
    const { rect } = cargo;
    const rush = () => this.rush;
    const coping = null as number | null;
    const from = Math.min(this.top - rect.h - 30, rect.y - 80);
    cargo.ropes = coping ?? -1e6;
    cargo.y = coping === null ? from : Math.max(from, coping - rect.h - 14);
    const sway = between(8, 20) * (Math.random() < 0.5 ? -1 : 1);
    cargo.x = rect.x + sway;
    this.pose(cargo);
    const rope = clamp(rect.w * 0.12, 8, 60);
    const crew: Agent[] = [];
    const guideLedge = this.under(rect);
    const guide = guideLedge ? this.hire(rect.x + rect.w / 2, guideLedge.y) : undefined;
    if (guide && guideLedge) {
      crew.push(guide);
      const spot = clamp(guide.x, rect.x + 18, rect.x + Math.min(rect.w, 420) - 10);
      void this.run(guide, [...this.route(guide, guideLedge, spot), { do: "play", anim: "guide", for: 30 }]);
    }
    if (coping !== null) for (const at of rect.w > 260 ? [rect.x + rope, rect.x + rect.w - rope] : [rect.x + rect.w / 2]) {
      const helper = this.hire(at, coping);
      const ledge = this.ledges[0];
      if (!helper) continue;
      crew.push(helper);
      if (helper.ledge !== ledge) { helper.ledge = ledge; helper.y = coping; helper.x = at < this.width / 2 ? -40 : this.width + 40; helper.rope = null; }
      void this.run(helper, [{ do: "walk", x: at - 14 }, { do: "play", anim: "lower", for: 30, flip: false }]);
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
    cargo.ropes = null;
    for (const agent of crew) {
      const steps: Step[] = agent === guide && Math.random() < 0.6 ? [{ do: "play", anim: "hammer", for: 0.9 / rush() }] : [];
      void this.run(agent, steps).then(() => this.release(agent));
    }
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
    const x = clamp(rect.x + Math.min(rect.w * 0.4, 150), 24, this.width - 24);
    if (helper && !ledge) {
      // With no shelf to stand on, they come down a rope with it.
      helper.x = x; helper.y = rect.y + 20; helper.flip = false; helper.rope = { x0: x, x1: x, y0: this.top - 60, y1: rect.y + rect.h + 60 };
      void this.run(helper, [{ do: "play", anim: "climb", for: 60 }]);
    }
    if (helper && ledge) {
      if (helper.ledge !== ledge) { helper.ledge = ledge; helper.y = ledge.y; helper.rope = null; helper.x = clamp(rect.x - 60, ledge.x0, ledge.x1); }
      await this.run(helper, [{ do: "walk", x }]);
      void this.run(helper, [{ do: "play", anim: "lower", for: 30, flip: false }]);
    }
    cargo.el.style.visibility = "";
    await this.tween(clamp(rect.h / 190, 0.5, 1.2), (k) => { const eased = k < 0.5 ? 2 * k * k : 1 - (1 - k) ** 2 * 2; show(eased); if (helper && !ledge) helper.y = rect.y + 20 + (rect.h + 24) * eased; });
    if (helper && !ledge) {
      const next = this.nearestLedge(x, rect.y + rect.h + 200, (one) => one.x0 < x && one.x1 > x);
      if (next) void this.run(helper, [{ do: "climb", x, y: next.y }, { do: "call", run: () => { helper.ledge = next; } }]).then(() => this.release(helper)); else { helper.rope = null; this.release(helper); }
    } else if (helper) void this.run(helper, Math.random() < 0.5 ? [{ do: "play", anim: "cheer", for: 0.8 }] : []).then(() => this.release(helper));
  }

  /** A framed picture stands on its shelf, so it is pushed along it. */
  private async push(cargo: Cargo) {
    const { rect } = cargo;
    const ledge = this.under(rect, 40);
    if (!ledge) return this.hoist(cargo);
    const left = rect.x + rect.w / 2 < this.width / 2;
    const start = left ? -rect.w - 24 : this.width + 24;
    cargo.x = start;
    cargo.lift = 0.45;
    this.pose(cargo);
    const pair = [this.hire(left ? 0 : this.width, ledge.y), rect.w > 420 ? this.hire(left ? 0 : this.width, ledge.y) : undefined].filter((agent): agent is Agent => !!agent);
    const reach = 0.72 * this.unit;
    const behind = (index: number) => (left ? cargo.x - reach - index * 25 : cargo.x + rect.w + reach + index * 25);
    pair.forEach((agent, index) => { agent.ledge = ledge; agent.y = ledge.y; agent.rope = null; agent.x = behind(index); agent.flip = !left; agent.steps = []; agent.anim = "push"; agent.at = index * 0.4; });
    const distance = Math.abs(rect.x - start);
    const speed = 520;
    await this.tween(distance / speed, (k) => {
      const eased = k < 0.9 ? k * 1.06 : 0.954 + (1 - (1 - (k - 0.9) / 0.1) ** 2) * 0.046;
      const before = cargo.x;
      cargo.x = lerp(start, rect.x, Math.min(1, eased));
      const moved = Math.abs(cargo.x - before);
      cargo.y = rect.y - Math.abs(Math.sin(cargo.x / 46)) * 1.2;
      cargo.turn = Math.sin(cargo.x / 46) * 0.0016;
      this.pose(cargo);
      pair.forEach((agent, index) => { agent.x = behind(index); agent.anim = "push"; agent.steps = []; agent.at += (moved / (0.72 * this.unit)) * (12 / 11) * 0.62; });
    });
    await this.tween(0.14, (k) => { cargo.x = rect.x; cargo.y = rect.y; cargo.turn = 0; cargo.lift = 0.45 * (1 - k); this.pose(cargo); });
    pair.forEach((agent, index) => void this.run(agent, [{ do: "play", anim: index ? "cheer" : "idle", for: 0.7 }]).then(() => this.release(agent)));
  }

  /** Something small is walked in overhead, then passed up or down into place. */
  private async carry(cargo: Cargo) {
    const { rect } = cargo;
    const middle = rect.x + rect.w / 2;
    const ledge = this.nearestLedge(middle, rect.y + rect.h, (one) => one.x0 <= middle && one.x1 >= middle && Math.abs(one.y - rect.y - rect.h) < 260 && one.fixed);
    const agent = ledge ? this.hire(middle, ledge.y) : undefined;
    if (!ledge || !agent) return this.hoist(cargo);
    const height = HANDS * this.unit;
    if (agent.ledge !== ledge || !this.inView(agent.y)) { agent.ledge = ledge; agent.y = ledge.y; agent.rope = null; agent.x = middle < this.width / 2 ? -40 : this.width + 40; }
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

  everyone(anim: "cheer" | "wave" | "sleep" | "stretch" | "sweep" | "paint" | "hammer" = "cheer", seconds = 2) {
    for (const agent of this.agents) if (!agent.busy && agent !== this.me && !agent.rope && !agent.air && this.inView(agent.y)) void this.run(agent, [{ do: "play", anim: "idle", for: Math.random() * 0.4 }, { do: "play", anim: anim === "cheer" && Math.random() < 0.25 ? "wave" : anim, for: seconds * between(0.8, 1.2) }]);
  }
  cheer() { this.everyone("cheer", 1.9); }
  /** Work the light out again, after something else has changed a colour. */
  refreshLight() { this.applyLight(true); }
  /** Send someone to a piece of the page: down a rope to it, a few strokes of work, and back up. */
  visit(el: HTMLElement) {
    const box = this.place(el);
    if (!this.crew || this.calm || !this.inView(box.y + box.h / 2)) return;
    const agent = this.hire(box.x + box.w / 2, box.y);
    if (!agent) return;
    const x = clamp(box.x + Math.min(box.w * 0.5, 180), 30, this.width - 30);
    const y = box.y + Math.min(box.h, 120) + 8;
    Object.assign(agent, { x, y: this.top - 20, ledge: null, air: false });
    void this.run(agent, [{ do: "climb", x, y }, { do: "play", anim: "paint", for: 2.6 }, { do: "play", anim: "cheer", for: 0.9 }, { do: "climb", x, y: this.top - 90 }]).then(() => { const ledge = this.nearestLedge(x, this.top + this.height / 2); if (ledge) { agent.ledge = ledge; agent.y = ledge.y; agent.x = x < this.width / 2 ? -60 : this.width + 60; } this.release(agent); });
  }

  /* ---------- driving one of the crew ---------- */

  get lighting() { return this.light; }
  drive(on: boolean) {
    if (!on) {
      this.dropMine();
      if (this.me) { this.me.busy = false; this.me.hold = 0.6; this.me.rope = null; }
      this.me = null; this.pad = { x: 0, y: 0 }; this.mark(null);
      if (this.mode === "drive") this.mode = "page";
      this.tell();
      return;
    }
    if (!this.crew) return;
    const middle = this.top + this.height * 0.55;
    const agent = this.free(this.width / 2, middle).find((one) => this.inView(one.y, -30) && one.x > 20 && one.x < this.width - 20) ?? this.free(this.width / 2, middle)[0];
    if (!agent) return;
    this.take(agent);
    if (this.mode === "page") this.mode = "drive";
    this.tell();
  }
  private take(agent: Agent) {
    if (this.me && this.me !== agent) { this.me.busy = false; this.me.hold = 0.5; }
    this.stop(agent);
    if (!this.inView(agent.y, -20)) { const ledge = this.nearestLedge(this.width / 2, this.top + this.height * 0.6); if (ledge) { agent.ledge = ledge; agent.y = ledge.y; agent.x = clamp(this.width / 2, ledge.x0 + 20, ledge.x1 - 20); } }
    agent.busy = true; agent.leaving = false; agent.anim = "wave"; agent.at = 0; agent.hold = 0.8; agent.vy = 0; agent.x = clamp(agent.x, 20, this.width - 20);
    this.me = agent;
  }
  steer(x: number, y: number) { this.pad = { x, y }; }
  /** Links that leave the site go to the phone while it is the remote. */
  linkTo(away: Stage["away"]) { this.away = away; this.tell(); }
  press(button: "jump" | "use" | "carry" | "swap" | "cheer") {
    const me = this.me;
    if (!me) return;
    if (button === "jump") { if (!me.air) { me.vy = -Math.sqrt(2 * 1500 * (this.width < 760 ? 118 : 138)); me.air = true; me.ledge = null; me.rope = null; me.at = 0; } }
    else if (button === "swap") { this.dropMine(); const others = this.free(me.x, me.y).filter((one) => this.inView(one.y, -20)); others.sort((a, b) => a.id - b.id); const next = others.find((one) => one.id > me.id) ?? others[0]; if (next) this.take(next); this.tell(); }
    else if (button === "cheer") { this.show(me, "cheer"); me.at = 0; me.hold = 1.5; this.cheer(); }
    else if (button === "carry") { if (this.mine) this.dropMine(); else this.liftNear(); }
    else if (button === "use") { if (this.hot) this.open(this.hot); else { this.show(me, "wave"); me.hold = 0.8; } }
  }
  private open(el: HTMLElement) {
    const link = el instanceof HTMLAnchorElement ? el : null;
    if (link && this.away && (link.target === "_blank" || link.protocol === "mailto:")) { this.away(link.href, (el.getAttribute("aria-label") || el.textContent || "").trim()); this.show(this.me!, "wave"); this.me!.hold = 0.8; return; }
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
    if (this.mine) { this.cargo.delete(this.mine); this.mine.el.remove(); this.mine = null; this.mineEl = null; }
    this.hot = null;
    if (this.mode === "held") this.y0 = 0;
    this.measure();
    if (this.me) { this.sendTo(300); this.tell(); }
  }
  private driveMe(me: Agent, dt: number) {
    const { x, y } = this.pad;
    me.at += dt;
    if (me.hold > 0) me.hold -= dt;
    const running = Math.abs(x) > 0.18;
    const speed = this.width < 760 ? 190 : 260;
    if (running) { me.x = clamp(me.x + x * speed * dt, 14, this.width - 14); me.flip = x < 0; me.hold = 0; }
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
    if (this.mine) { const { rect } = this.mine; this.mine.x = me.x - rect.w / 2; this.mine.y = me.y - HANDS * this.unit - rect.h; this.mine.lift = 1; this.pose(this.mine); }
    // Keep them in view.
    const aim = me.y - this.height * 0.62;
    const limit = Math.max(0, this.root.sheet.offsetHeight - this.height);
    const wanted = clamp(aim, 0, limit);
    const now = this.top;
    if (Math.abs(wanted - now) > (this.mode === "held" ? 130 : 90)) {
      const next = now + (wanted - now) * (1 - Math.exp(-dt * 4));
      if (this.mode === "held") { this.y0 = next; window.dispatchEvent(new Event("scroll")); } else window.scrollTo({ top: next, behavior: "instant" as ScrollBehavior });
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
    if (!target) { this.show(me, "stretch"); me.hold = 0.8; return; }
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
      this.puffs.push(...Array.from({ length: 10 }, () => ({ x: mine.x + Math.random() * mine.rect.w, y: mine.y + mine.rect.h, r: between(3, 8), a: 0.5, vx: between(-30, 30), vy: between(-30, -5), age: 0, life: between(0.4, 0.8) })));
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
  turn(x: number, y: number) { this.tilt.tx = clamp(x, -38, 38); this.tilt.ty = clamp(y, -52, 52); }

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
    this.follow();
    this.pace2 = dt ? lerp(this.pace2, (this.top - this.seenTop) / dt, 0.2) : 0;
    this.seenTop = this.top;
    this.watchers.forEach((watcher) => watcher({ at: this.top, speed: this.pace2, dt }));
    if (this.crew) this.moveAgents(dt);
    for (let index = this.puffs.length - 1; index >= 0; index -= 1) {
      const puff = this.puffs[index];
      puff.age += dt; puff.x += puff.vx * dt; puff.y += puff.vy * dt; puff.r += dt * 16; puff.a = 0.5 * (1 - puff.age / puff.life);
      if (puff.age >= puff.life) this.puffs.splice(index, 1);
    }
    if (this.mode === "held") {
      const { tilt } = this;
      const k = 1 - Math.exp(-dt * 11);
      tilt.x += (tilt.tx - tilt.x) * k; tilt.y += (tilt.ty - tilt.y) * k;
      this.root.tilt.style.transform = `scale(${this.width < 760 ? 0.84 : 0.8}) rotateX(${tilt.x.toFixed(2)}deg) rotateY(${tilt.y.toFixed(2)}deg)`;
      this.root.sheet.style.transform = `translate3d(0,${-this.y0.toFixed(1)}px,0)`;
      this.root.layer.style.transform = `translate3d(0,${-this.y0.toFixed(1)}px,54px)`;
    }
    this.paint();
  };

  /** Where the coder sits: on the television, or riding whatever is sliding over it. */
  private seatAt() {
    const set = document.querySelector<HTMLElement>('[data-ledge="stuck"]');
    if (!set) return null;
    const box = this.place(set);
    const cover = this.coverOver(box.y);
    const y = cover ? cover.top : box.y;
    return this.inView(y, 60) ? { x: box.x + box.w * 0.72, y } : null;
  }

  /** If the device falls behind, draw the light and the crew more simply. */
  private judge(raw: number) {
    if (this.patient || !this.crew || document.hidden) return;
    this.pace += (raw - this.pace) * 0.05;
    this.sincePace += raw;
    if (this.sincePace < 1.6 || this.pace < 1 / 40) return;
    this.sincePace = 0;
    if (this.level < 3) { this.level += 1; } else if (this.pace > 1 / 9 && !this.crawling) { this.crawling = true; this.tell(); }
  }
  private paint() {
    if (!this.crew) return;
    const top = this.top;
    const margin = this.mode === "held" ? 0 : Math.round(this.height * (this.width < 760 ? 0.3 : 0.18));
    const from = Math.max(0, Math.round(top - margin));
    const tall = this.height + margin * 2;
    const size = this.size;
    const sprites: Sprite[] = [];
    const ropes: Rope[] = [];
    const still = (agent: Agent) => {
      const move = MOVES[agent.anim] ?? MOVES.idle;
      const raw = Math.max(0, Math.floor(agent.at * move.fps));
      return this.calm ? 0 : move.loop === 0 ? Math.min(move.n - 1, raw) : raw % move.n;
    };
    for (const agent of this.agents) {
      if (!this.inView(agent.y - 40, margin + 60) || (this.mode === "held" && Math.abs(agent.x - this.width / 2) > this.width / 2 - 16)) continue;
      if (agent.rope) ropes.push(agent.rope);
      sprites.push({ who: agent.who, anim: agent.anim, frame: still(agent), x: agent.x, y: agent.y + (MOVES[agent.anim]?.seat ? 1 : 0), flip: agent.flip, size, lift: agent.rope ? 3 : 0, glow: agent.anim === "sleep" ? 0.4 : 0.95, shadow: true });
    }
    const seat = this.seatAt();
    if (seat) {
      this.coderAt += 1 / 60;
      const move = MOVES[this.coder] ?? MOVES.sit;
      sprites.push({ who: "kemi", anim: this.coder, frame: this.calm ? 0 : Math.floor(this.coderAt * move.fps) % move.n, x: seat.x, y: seat.y + 1, flip: false, size: size * 1.04, lift: 0, glow: 0.95, shadow: true });
    }
    for (const cargo of this.cargo) if (cargo.ropes !== null) {
      const { rect } = cargo;
      const hung = Math.max(cargo.ropes, from - 20);
      const inset = clamp(rect.w * 0.12, 8, 60);
      for (const at of rect.w > 120 ? [inset, rect.w - inset] : [rect.w / 2]) ropes.push({ x0: rect.x + at, y0: hung, x1: cargo.x + at, y1: cargo.y + 3 });
    }
    // Held in the hand, the crew stands off the wall and can stick out over its edge.
    const over = this.mode === "held" ? 110 : 0;
    this.crew.draw({ width: this.width, height: tall + over, scale: Math.min([2, 1.5, 1.25, 1][this.level], window.devicePixelRatio || 1), top: from - over, light: this.light, sprites, ropes, puffs: this.puffs });
    const { style } = this.crewCanvas;
    style.width = `${this.width}px`; style.height = `${tall + over}px`; style.transform = `translate3d(0,${from - over}px,0)`;
    const tag = this.root.layer.querySelector<HTMLElement>("[data-me]");
    if (tag) {
      tag.hidden = !this.me;
      if (this.me) { if (tag.textContent !== NAMES[this.me.who]) tag.textContent = NAMES[this.me.who]; tag.style.transform = `translate3d(${this.me.x.toFixed(1)}px,${(this.me.y - 2.32 * this.unit - (this.mine ? this.mine.rect.h + 8 : 0)).toFixed(1)}px,0) translate(-50%,-100%)`; }
    }
  }
}

export const names = NAMES;
export { sheets };
