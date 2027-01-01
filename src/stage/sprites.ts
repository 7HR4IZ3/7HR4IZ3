import moves from "@/stage/moves.json";

/**
 * The five of them. Each is one small canvas that the browser moves about, and
 * it is drawn again only when its picture changes. Nothing here covers the page.
 */
export const cast = ["kemi", "musa", "ada", "tobi", "zuri"] as const;
export type Who = (typeof cast)[number];
export const names: Record<Who, string> = { kemi: "Kemi", musa: "Musa", ada: "Ada", tobi: "Tobi", zuri: "Zuri" };
export type Move = { fps: number; stride?: number; climb?: number; seat?: number; loop?: number };
type Frame = readonly [x: number, y: number, w: number, h: number, left: number, top: number];
type Frames = Record<Who, Record<string, Frame[]>>;
const MOVES = moves as unknown as Record<Who, Record<string, Move>>;
/** How tall each one is, and how high they hold things, in units of their own size. */
export const TALL: Record<Who, number> = { kemi: 1.9, musa: 1.85, ada: 2.25, tobi: 2.2, zuri: 1.85 };
export const HANDS: Record<Who, number> = { kemi: 1.9, musa: 2.4, ada: 2.42, tobi: 1.96, zuri: 1.94 };
export const TALLEST = Math.max(...Object.values(TALL));

/** What the light does to a picture. */
export type Lit = { key: string; x: number; y: number; shade: string; tint: string };

/** The pictures: a small set for most screens, and a sharper one where it shows. */
export class Wardrobe {
  private frames: Frames | null = null;
  private sheets = new Map<Who, ImageBitmap>();
  private readonly sharp: boolean;
  readonly density: number;
  constructor(unit: number) {
    this.sharp = unit * Math.min(2, devicePixelRatio || 1) > 70;
    this.density = this.sharp ? 94 : 94 * 0.62;
  }
  async load(who: Who) {
    const [frames, response] = await Promise.all([
      this.frames ?? (this.sharp ? import("@/stage/frames-large.json") : import("@/stage/frames-small.json")).then((file) => file.default as unknown as Frames),
      fetch(`/crew/${who}${this.sharp ? "" : "-s"}.webp`),
    ]);
    if (!response.ok) throw new Error(`${who} ${response.status}`);
    this.frames = frames;
    this.sheets.set(who, await createImageBitmap(await response.blob()));
  }
  has(who: Who) { return this.sheets.has(who); }
  sheet(who: Who) { return this.sheets.get(who); }
  list(who: Who, anim: string) { const all = this.frames![who]; return all[anim] ?? all.work; }
  count(who: Who, anim: string) { return this.frames ? this.list(who, anim).length : 1; }
  move(who: Who, anim: string) { return MOVES[who][anim] ?? MOVES[who].work; }
  /** The space every picture of someone fits in, whichever way they face. */
  room(who: Who) {
    let side = 0; let up = 0; let down = 0;
    for (const list of Object.values(this.frames![who])) for (const [, , w, h, left, top] of list) { side = Math.max(side, -left, left + w); up = Math.max(up, -top); down = Math.max(down, top + h); }
    return { side, up, down };
  }
  close() { this.sheets.forEach((sheet) => sheet.close()); this.sheets.clear(); }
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
  draw(anim: string, frame: number, flip: boolean, unit: number, lit: Lit) {
    const sheet = this.wardrobe.sheet(this.who);
    if (!sheet) return;
    this.fit(unit);
    const key = `${anim}:${frame}:${flip}:${lit.key}`;
    if (key === this.drawn) return;
    this.drawn = key;
    const { pen, size: { k, side, up, ratio } } = this;
    const list = this.wardrobe.list(this.who, anim);
    const [x, y, w, h, left, top] = list[frame % list.length];
    const move = this.wardrobe.move(this.who, anim);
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
