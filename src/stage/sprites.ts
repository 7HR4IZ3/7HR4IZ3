import type { Kind } from "@/content/kinds";
import moves from "@/stage/moves.json";

/**
 * The five of them. Thraize is the one person, and the other four are kinds of
 * software he makes, come to life. Each is one small canvas that the browser
 * moves about, drawn again only when its picture changes. Nothing covers the page.
 */
export const cast = ["thraize", "kai", "hoot", "mac", "whot"] as const;
export type Who = (typeof cast)[number];
export const names: Record<Who, string> = { thraize: "Thraize", kai: "Kai", hoot: "Hoot", mac: "Mac", whot: "Whot" };
/** The kind of project each one belongs to. */
export const kindOf: Record<Who, Kind> = { thraize: "tools", kai: "agents", hoot: "bridges", mac: "spaces", whot: "people" };
export type Move = { fps: number; stride?: number; climb?: number; seat?: number; loop?: number; fly?: number; more?: number };
type Frame = readonly [x: number, y: number, w: number, h: number, left: number, top: number];
type Frames = Record<Who, Record<string, Frame[]>>;
const MOVES = moves as unknown as Record<Who, Record<string, Move>>;
/** How tall each one is, and how high they hold things, in units of their own size. */
export const TALL: Record<Who, number> = { thraize: 1.75, kai: 1.75, hoot: 1.5, mac: 1.72, whot: 1.98 };
export const HANDS: Record<Who, number> = { thraize: 1.9, kai: 1.9, hoot: 1.72, mac: 2.4, whot: 2.28 };
export const TALLEST = Math.max(...Object.values(TALL));

/** What to show when someone has no picture of a move, or it hasn't arrived yet. The first one they have is used. */
const INSTEAD: Record<string, string[]> = {
  burst: ["shut", "poke"], poke: ["spot"], duck: ["shoo"], hide: ["shut"], smug: ["peek"], rest: ["sit", "idle"], sleep: ["sit"], cheer: ["peek", "poke"],
  talk: ["peek", "idle"], carry: ["walk"], guide: ["cheer", "idle"], lower: ["work"],
};

/** What the light does to a picture. */
export type Lit = { key: string; x: number; y: number; shade: string; tint: string };

/**
 * The pictures: a small set for most screens, and a sharper one where it shows.
 * Each of them has one file for everyday moves and another that is fetched the
 * first time something in it is wanted.
 */
export class Wardrobe {
  private frames: Frames | null = null;
  private sheets = new Map<Who, ImageBitmap>();
  private extras = new Map<Who, ImageBitmap>();
  private asked = new Set<Who>();
  private line: Promise<unknown> = Promise.resolve();
  private closed = false;
  private readonly sharp: boolean;
  readonly density: number;
  constructor(unit: number, private arrived: () => void = () => undefined) {
    this.sharp = unit * Math.min(2, devicePixelRatio || 1) > 70;
    this.density = this.sharp ? 94 : 94 * 0.62;
  }
  private async fetch(name: string) {
    const response = await fetch(`/crew/${name}${this.sharp ? "" : "-s"}.webp`);
    if (!response.ok) throw new Error(`${name} ${response.status}`);
    return createImageBitmap(await response.blob());
  }
  async load(who: Who) {
    const [frames, sheet] = await Promise.all([
      this.frames ?? (this.sharp ? import("@/stage/frames-large.json") : import("@/stage/frames-small.json")).then((file) => file.default as unknown as Frames),
      this.fetch(who),
    ]);
    this.frames = frames;
    if (this.closed) sheet.close(); else this.sheets.set(who, sheet);
  }
  /** Fetch someone's other moves, one file at a time and only once the page has finished loading. */
  want(who: Who) {
    if (this.asked.has(who)) return;
    this.asked.add(who);
    this.line = this.line.then(() => (document.readyState === "complete" ? undefined : new Promise((go) => window.addEventListener("load", go, { once: true })))).then(async () => {
      if (this.closed) return;
      const sheet = await this.fetch(`${who}-more`);
      if (this.closed) { sheet.close(); return; }
      this.extras.set(who, sheet);
      this.arrived();
    }).catch(() => undefined);
  }
  /** The move that can be shown now for the one that was asked for. */
  pick(who: Who, anim: string): string {
    const own = MOVES[who];
    if (own[anim] && !own[anim].more) return anim;
    if (own[anim]) { if (this.extras.has(who)) return anim; this.want(who); }
    for (const other of INSTEAD[anim] ?? []) if (own[other] && (!own[other].more || this.extras.has(who))) return other;
    return own.type && anim !== "work" ? "sit" : "work";
  }
  has(who: Who) { return this.sheets.has(who); }
  sheet(who: Who, anim: string) { return MOVES[who][anim].more ? this.extras.get(who) : this.sheets.get(who); }
  list(who: Who, anim: string) { return this.frames![who][this.pick(who, anim)]; }
  count(who: Who, anim: string) { return this.frames ? this.list(who, anim).length : 1; }
  move(who: Who, anim: string) { return MOVES[who][this.pick(who, anim)]; }
  flies(who: Who) { return !!MOVES[who].climb.fly; }
  /** How long a move takes to play once, in seconds. */
  long(who: Who, anim: string) { return this.count(who, anim) / this.move(who, anim).fps; }
  /** The space every picture of someone fits in, whichever way they face. */
  room(who: Who) {
    let side = 0; let up = 0; let down = 0;
    for (const list of Object.values(this.frames![who])) for (const [, , w, h, left, top] of list) { side = Math.max(side, -left, left + w); up = Math.max(up, -top); down = Math.max(down, top + h); }
    return { side, up, down };
  }
  close() { this.closed = true; for (const sheets of [this.sheets, this.extras]) { sheets.forEach((sheet) => sheet.close()); sheets.clear(); } }
}

const AROUND = 14; // room for the shadow, in pixels of the page

export class Puppet {
  readonly el = document.createElement("canvas");
  private pen = this.el.getContext("2d")!;
  private drawn = "";
  private at = "";
  private seen = true;
  private made = "";
  private size = { k: 1, side: 0, up: 0, ratio: 1 };
  constructor(private who: Who, private wardrobe: Wardrobe) { this.el.className = "puppet"; this.el.dataset.who = who; this.show(false); }

  private fit(unit: number) {
    const ratio = Math.min(2, devicePixelRatio || 1);
    const key = `${unit}:${ratio}`;
    if (key === this.made) return;
    this.made = key; this.drawn = "";
    const k = unit / this.wardrobe.density;
    const room = this.wardrobe.room(this.who);
    const side = Math.ceil(room.side * k) + AROUND;
    const up = Math.ceil(room.up * k) + 4;
    const down = Math.ceil(room.down * k) + AROUND;
    this.size = { k, side, up, ratio };
    this.el.width = Math.round(side * 2 * ratio); this.el.height = Math.round((up + down) * ratio);
    this.el.style.width = `${side * 2}px`; this.el.style.height = `${up + down}px`;
  }
  /** What is drawn, around the point they stand on, in pixels of the page. */
  box = { left: 0, right: 0, top: 0, bottom: 0 };
  draw(wanted: string, frame: number, flip: boolean, unit: number, lit: Lit) {
    const anim = this.wardrobe.pick(this.who, wanted);
    const sheet = this.wardrobe.sheet(this.who, anim);
    if (!sheet) return;
    this.fit(unit);
    const key = `${anim}:${frame}:${flip}:${lit.key}`;
    if (key === this.drawn) return;
    this.drawn = key;
    const { pen, size: { k, side, up, ratio } } = this;
    const list = this.wardrobe.list(this.who, anim);
    const [x, y, w, h, left, top] = list[frame % list.length];
    const move = this.wardrobe.move(this.who, anim);
    this.box = { left: (flip ? -left - w : left) * k, right: (flip ? -left : left + w) * k, top: top * k, bottom: (top + h) * k };
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.globalCompositeOperation = "source-over";
    pen.clearRect(0, 0, this.el.width, this.el.height);
    pen.imageSmoothingQuality = "high";
    pen.save();
    // A shadow falls on the wall behind, and stops at the line they stand on.
    if (!move.seat && anim !== "climb") { pen.beginPath(); pen.rect(0, 0, this.el.width, (up + 4) * ratio); pen.clip(); }
    pen.shadowColor = lit.shade; pen.shadowOffsetX = lit.x * ratio; pen.shadowOffsetY = lit.y * ratio;
    pen.setTransform(flip ? -ratio : ratio, 0, 0, ratio, side * ratio, up * ratio);
    pen.drawImage(sheet, x, y, w, h, left * k, top * k, w * k, h * k);
    pen.restore();
    if (lit.tint) { pen.globalCompositeOperation = "source-atop"; pen.fillStyle = lit.tint; pen.fillRect(0, 0, this.el.width, this.el.height); }
  }
  move(x: number, y: number) {
    const at = `translate3d(${(Math.round((x - this.size.side) * 4) / 4)}px,${(Math.round((y - this.size.up) * 4) / 4)}px,0)`;
    if (at !== this.at) { this.at = at; this.el.style.transform = at; }
  }
  show(on: boolean) { if (on !== this.seen) { this.seen = on; this.el.hidden = !on; } }
  veil(on: boolean) { if ((this.el.dataset.away !== undefined) !== on) { if (on) this.el.dataset.away = ""; else delete this.el.dataset.away; } }
}
