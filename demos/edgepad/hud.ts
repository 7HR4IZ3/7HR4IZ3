/** Draws the overlay as SVG. Ported from edgepad/hud.blood. On a narrow screen it drops the labels under the buttons and shrinks the big words. */
import { ICON, ink, sliderOf, type Config, type Kind, type Slider } from "./config";
import { type Engine, SHAPE_MM, type Zone } from "./engine";
import { length, type Pt, type Template } from "./shape";
const PANEL = "#0b0c10", WHITE = "#ffffff", CAPSULE_H = 56, LEAD = 44;
export type Pill = { is: "None" | "Drawing" | "Volume" | "Brightness" } | { is: "Step"; zone: Zone; up: boolean; count: number } | { is: "Note"; good: boolean; icon: string | null; shape: string; text: string };
export interface Status { volume: number; muted: boolean; brightness: number; pill: Pill; held: boolean; dial: number; prompt: string; guess: number | null; accent: string }
/** How big the screen for it is, and how wide the pad may be. */
export interface Frame { w: number; h: number; pad: number; foot: number }
const ZONES: Zone[] = ["Top", "Left", "Right", "Bottom", "Middle"];
const active = (e: Engine): Zone | null => e.mode === "Slide" ? e.zone : e.mode === "Press" ? "Top" : e.mode === "Draw" ? "Middle" : null;
const wantsPad = (c: Config, e: Engine, st: Status) => st.held && (c.hud === "pad" || (c.hud === "minimal" && (e.mode === "Press" || e.mode === "Draw")));
/** What the capsule shows: what just happened, or with `hud = "action"` what would happen if the finger was lifted now. */
const news = (c: Config, e: Engine, st: Status): Pill => {
  if (c.hud === "action" && st.held) {
    if (e.mode === "Press") return e.hover === null ? { is: "Note", good: false, icon: null, shape: "", text: "Cancel" } : { is: "Note", good: true, icon: c.button[e.hover].icon, shape: "", text: c.button[e.hover].label };
    if (e.mode === "Draw" && length(e.trail) >= SHAPE_MM) return st.guess === null ? { is: "Drawing" } : { is: "Note", good: true, icon: null, shape: c.shape[st.guess].shape, text: c.shape[st.guess].label };
  }
  return st.pill;
};
export const anything = (c: Config, e: Engine, st: Status) => wantsPad(c, e, st) || news(c, e, st).is !== "None";

// ---- Words
const ruler = document.createElement("canvas").getContext("2d")!; const known = new Map<string, number>();
export const textWidth = (s: string, size: number) => { let w = known.get(s); if (w === undefined) { ruler.font = "400 100px Inter"; w = ruler.measureText(s).width / 100; if (known.size > 800) known.clear(); known.set(s, w); } return w * size; };
const fit = (s: string, size: number, room: number) => { if (textWidth(s, size) <= room) return s; let out = ""; for (const c of s) { if (textWidth(`${out}${c}..`, size) > room) break; out += c; } return `${out}..`; };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const n = (x: number) => +x.toFixed(2);
const words = (s: string, x: number, y: number, size: number, align: 0 | 0.5 | 1, color: string, opacity: number, bold: number) => `<text x="${n(x)}" y="${n(y)}" font-size="${size}" text-anchor="${align === 0 ? "start" : align === 1 ? "end" : "middle"}" fill="${color}" fill-opacity="${n(opacity)}"${bold ? ` stroke="${color}" stroke-opacity="${n(opacity)}" stroke-width="${n(bold / 1000 * size)}"` : ""}>${esc(s)}</text>`;
interface Rect { x: number; y: number; w: number; h: number }
const paint = (color: string, opacity: number) => `fill="${color}" fill-opacity="${Math.round(opacity * 1000) / 1000}"`;
const rect = (r: Rect, radius: number, how: string) => `<rect x="${n(r.x)}" y="${n(r.y)}" width="${n(Math.max(r.w, 0))}" height="${n(Math.max(r.h, 0))}" rx="${n(Math.max(0, Math.min(radius, Math.min(r.w, r.h) / 2)))}" ${how}/>`;
const circle = (x: number, y: number, r: number, how: string) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" ${how}/>`;
const icon = (name: string, x: number, y: number, size: number, color: string, opacity: number) => opacity < 0.01 ? "" : `<g transform="translate(${n(x - size / 2)} ${n(y - size / 2)}) scale(${n(size / 24)})" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="${n(opacity)}">${ICON[name].replace(/#fff/g, color)}</g>`;
const mix = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

// ---- Movement
const noteWidth = (s: string) => LEAD + 46 + textWidth(fit(s, 17, 380), 17);
const edgeOf = (c: Config, zone: Zone) => sliderOf(zone === "Left" ? c.left : zone === "Right" ? c.right : c.bottom);
const capsuleWidth = (c: Config, e: Engine, st: Status): number => {
  // As wide as the longest name, so that it keeps still while you go through them.
  if (c.hud === "action" && st.held && e.mode === "Press") return Math.max(noteWidth("Cancel"), ...c.button.map((b) => noteWidth(b.label)));
  if (c.hud === "action" && st.held && e.mode === "Draw") return Math.max(noteWidth("Drawing"), ...c.shape.map((g) => noteWidth(g.label)));
  const p = st.pill;
  if (p.is === "Volume" || p.is === "Brightness") return 320;
  if (p.is === "Step") { const s = edgeOf(c, p.zone); return LEAD + 46 + textWidth(p.up ? s.upLabel : s.downLabel, 17) + (p.count > 1 ? 14 + textWidth(`${p.count}x`, 15) : 0); }
  return p.is === "Note" ? noteWidth(p.text) : 200;
};
/** Moves `x` towards `goal`. */
const glide = (x: number, goal: number, share: number) => Math.abs(goal - x) < 0.004 ? goal : x + (goal - x) * share;
/** Values that glide to where they should be, so that nothing jumps. */
export class Motion {
  pad: number; focus = [0, 0, 0, 0, 0]; hover = 0; lit = 0; capsule: number;
  constructor(c: Config, e: Engine, st: Status) { this.pad = wantsPad(c, e, st) ? 0.9 : 0; this.capsule = capsuleWidth(c, e, st); }
  step(c: Config, e: Engine, st: Status, ms: number) {
    const share = 1 - Math.exp(-ms / 45), before = JSON.stringify(this), on = active(e), width = capsuleWidth(c, e, st);
    this.pad = glide(this.pad, wantsPad(c, e, st) ? 1 : 0, share);
    this.focus = this.focus.map((x, i) => glide(x, on === ZONES[i] ? 1 : 0, share));
    // The highlight appears where the finger is and slides from there.
    if (e.hover !== null) this.hover = this.lit < 0.05 ? e.hover : glide(this.hover, e.hover, share);
    this.lit = glide(this.lit, e.hover !== null ? 1 : 0, share);
    this.capsule = this.pad > 0.95 ? width : glide(this.capsule, width, share);
    return JSON.stringify(this) !== before;
  }
}
/** How visible a zone is while others are in use. */
const presence = (m: Motion, zone: number) => 1 - 0.68 * Math.max(...m.focus.map((x, i) => i === zone ? 0 : x));

// ---- Parts
/** A level that fills up from one end. Its icon sits in the fill. */
const level = (r: Rect, flat: boolean, name: string, value: number, lit: number, seen: number, accent: string) => {
  const thick = Math.min(r.w, r.h), long = Math.max(r.w, r.h), full = mix(thick, long, clamp(value, 0, 1)), fill = flat ? { ...r, w: full } : { ...r, y: r.y + r.h - full, h: full };
  const x = flat ? r.x + thick / 2 : r.x + r.w / 2, y = flat ? r.y + r.h / 2 : r.y + r.h - thick / 2;
  return rect(r, thick / 2, paint(WHITE, 0.09 * seen)) + (lit < 1 ? rect(fill, thick / 2, paint(WHITE, 0.2 * seen * (1 - lit))) : "") + (lit > 0 ? rect(fill, thick / 2, paint(accent, lit)) : "") + icon(name, x, y, 20, WHITE, seen * (1 - lit)) + icon(name, x, y, 20, ink(accent), lit);
};
/** A ruler that moves with the finger, with an icon at each end. */
const dial = (r: Rect, flat: boolean, s: Slider, moved: number, finger: number, lit: number, seen: number, accent: string) => {
  const start = flat ? r.x : r.y, long = flat ? r.w : r.h, mid = flat ? r.y + r.h / 2 : r.x + r.w / 2, [low, high] = flat ? [s.downIcon, s.upIcon] : [s.upIcon, s.downIcon]; let out = "";
  for (const [at, name] of [[start + 18, low], [start + long - 18, high]] as [number, string][]) out += flat ? icon(name, at, mid, 20, WHITE, 0.85 * seen) : icon(name, mid, at, 20, WHITE, 0.85 * seen);
  const gap = 9, from = start + 44, room = long - 88;
  for (let i = Math.floor((from - moved) / gap) + 1; i * gap + moved < from + room; i++) {
    const at = i * gap + moved, edge = Math.min(Math.min(at - from, from + room - at) / 60, 1), near = Math.exp(-(((at - finger) / 30) ** 2)) * lit, size = (i % 5 === 0 ? 13 : 7) + near * 17;
    out += rect(flat ? { x: at - 1, y: mid - size / 2, w: 2, h: size } : { x: mid - size / 2, y: at - 1, w: size, h: 2 }, 1, near > 0.12 ? paint(accent, mix(0.4, 1, near) * edge) : paint(WHITE, 0.34 * seen * edge));
  }
  return out;
};
const levelIcon = (kind: Kind, st: Status) => kind === "Brightness" ? "sun" : st.muted ? "mute" : "volume";
const levelValue = (kind: Kind, st: Status) => kind === "Brightness" ? st.brightness : st.muted ? 0 : st.volume;
const edge = (r: Rect, s: Slider, zone: Zone, st: Status, m: Motion, finger: number, k: number) => {
  // It swells a little under the finger.
  const flat = zone === "Bottom", at = ZONES.indexOf(zone), lit = m.focus[at], seen = presence(m, at), thick = Math.min(34, (flat ? r.h : r.w) - 4) + 6 * lit;
  const bar = flat ? { ...r, y: r.y + (r.h - thick) / 2, h: thick } : { ...r, x: r.x + (r.w - thick) / 2, w: thick };
  if (s.kind === "Off") return "";
  if (s.kind !== "Steps") return level(bar, flat, levelIcon(s.kind, st), levelValue(s.kind, st), lit, seen, st.accent);
  return rect(bar, thick / 2, paint(WHITE, mix(0.05 * seen, 0.1, lit))) + dial(bar, flat, s, lit > 0 ? st.dial * k * (flat ? 1 : -1) : 0, finger, lit, seen, st.accent);
};
const stroke = (trail: Pt[], ox: number, oy: number, k: number, style: string) => trail.length < 2 ? "" : `<path fill="none" stroke-linecap="round" stroke-linejoin="round" ${style} d="M${trail.map((p) => `${n(ox + p.x * k)} ${n(oy + p.y * k)}`).join("L")}"/>`;
/** A stroke centred on a point, scaled by `k`, or to a height or width of `-k` when that is negative. */
const centred = (points: Pt[], x: number, y: number, k: number, style: string) => {
  if (!points.length) return ""; const xs = points.map((p) => p.x), ys = points.map((p) => p.y), lx = Math.min(...xs), hx = Math.max(...xs), ly = Math.min(...ys), hy = Math.max(...ys);
  const scale = k < 0 ? -k / Math.max(hx - lx, hy - ly, 0.001) : k; return stroke(points, x - (lx + hx) / 2 * scale, y - (ly + hy) / 2 * scale, scale, style);
};
const sketch = (shapes: Template[], name: string, x: number, y: number, size: number, width: number, color: string, opacity: number) => { const t = shapes.find((one) => one.name === name && one.points.length); return t ? centred(t.points, x, y, size, `stroke="${color}" stroke-opacity="${opacity}" stroke-width="${width}"`) : ""; };
/** A symbol over a name, in the middle of the pad. */
const headline = (name: string, s: string, x: number, y: number, accent: string, z: number, room: number) => icon(name, x, y - 22 * z, 44 * z, accent, 1) + words(fit(s, 24 * z, room), x, y + 36 * z, 24 * z, 0.5, WHITE, 1, 26);
const amount = (value: number, s: string, x: number, y: number, z: number) => { const digits = `${Math.round(value * 100)}`; return words(digits, x, y + 16 * z, 84 * z, 0.5, WHITE, 1, 14) + words("%", x + textWidth(digits, 84 * z) / 2 + 1, y + 16 * z, 28 * z, 0, WHITE, 0.5, 0) + words(s, x, y + 48 * z, Math.max(13, 16 * z), 0.5, WHITE, 0.6, 0); };
/** The middle of the pad when nobody draws on it. */
const middle = (c: Config, e: Engine, st: Status, shapes: Template[], x: number, y: number, z: number, room: number): string => {
  if (e.hover !== null) return headline(c.button[e.hover].icon, c.button[e.hover].label, x, y, st.accent, z, room);
  const p = st.pill;
  if (p.is === "Volume") return amount(levelValue("Volume", st), st.muted ? "Muted" : "Volume", x, y, z);
  if (p.is === "Brightness") return amount(st.brightness, "Brightness", x, y, z);
  if (p.is === "Step") { const s = edgeOf(c, p.zone); return headline(p.up ? s.upIcon : s.downIcon, p.up ? s.upLabel : s.downLabel, x, y, st.accent, z, room) + (p.count > 1 ? words(`${p.count}x`, x, y + 62 * z, Math.max(13, 16 * z), 0.5, WHITE, 0.6, 0) : ""); }
  if (p.is === "Note") { if (p.icon) return headline(p.icon, p.text, x, y, st.accent, z, room); const drawn = sketch(shapes, p.shape, x, y - 26 * z, 58 * z, 5 * z, st.accent, 1); return drawn + words(fit(p.text, 24 * z, room), x, y + (drawn ? 40 : 8) * z, 24 * z, 0.5, WHITE, p.good ? 1 : 0.6, 26); }
  if (active(e)) return "";
  if (st.prompt) return words(fit(st.prompt, 24 * z, room), x, y + 8 * z, 24 * z, 0.5, WHITE, 0.9, 26);
  // A reminder of the shapes, as many as fit.
  const many = Math.min(c.shape.length, 4), each = Math.min(112, room / many), size = each < 76 ? 11 : each < 100 ? 12 : 13;
  const bare = each < 76 && c.shape.slice(0, many).some((g) => textWidth(g.label, size) > each - 2);
  return c.shape.slice(0, many).map((g, i) => { const at = x + (i - (many - 1) / 2) * each; return sketch(shapes, g.shape, at, bare ? y : y - 16 * z, bare ? 30 : 34 * z, 3, WHITE, 0.5) + (bare ? "" : words(fit(g.label, size, each - (each < 100 ? 2 : 8)), at, y + 28 * z, size, 0.5, WHITE, 0.62, 0)); }).join("");
};
const buttons = (c: Config, r: Rect, st: Status, m: Motion, slim: boolean) => {
  const each = r.w / c.button.length, seen = presence(m, 0), calm = 1 - m.focus[0] * 0.35;
  return (m.lit > 0 ? rect({ x: r.x + each * m.hover + (slim ? 3 : 5), y: r.y + 5, w: each - (slim ? 6 : 10), h: r.h - 4 }, 24, paint(st.accent, m.lit)) : "") + c.button.map((b, i) => {
    const x = r.x + each * (i + 0.5), hot = m.lit * clamp(1 - Math.abs(m.hover - i) * 2, 0, 1) > 0.5, color = hot ? ink(st.accent) : WHITE;
    return icon(b.icon, x, slim ? r.y + r.h / 2 + 3 : r.y + 25, 22, color, hot ? 1 : 0.95 * seen * calm) + (slim ? "" : words(fit(b.label, 12, each - 14), x, r.y + 51, 12, 0.5, color, hot ? 0.9 : 0.62 * seen * calm, 12));
  }).join("");
};
const pad = (c: Config, e: Engine, st: Status, m: Motion, shapes: Template[], r: Rect, k: number) => {
  const l = e.layout, top = l.top * k, foot = r.y + r.h, f = e.finger ?? { x: l.w / 2, y: l.h / 2 }, fx = r.x + f.x * k, fy = r.y + f.y * k, z = clamp(r.w / 600, 0.68, 1);
  const sideY = r.y + Math.max(top + 10, 14), left = { x: r.x + 4, y: sideY, w: l.left * k, h: foot - 14 - sideY }, x0 = r.x + Math.max(l.left * k + 8, 14), x1 = r.x + r.w - Math.max(l.right * k + 8, 14);
  return (l.buttons > 0 ? buttons(c, { ...r, h: top }, st, m, r.w / l.buttons < 70) : "") + edge(left, sliderOf(c.left), "Left", st, m, fy, k) + edge({ ...left, x: r.x + r.w - l.right * k - 4, w: l.right * k }, sliderOf(c.right), "Right", st, m, fy, k) + edge({ x: x0, y: foot - l.bottom * k - 1, w: x1 - x0, h: l.bottom * k }, sliderOf(c.bottom), "Bottom", st, m, fx, k)
    + (e.mode === "Draw" ? stroke(e.trail, r.x, r.y, k, `stroke="${st.accent}" stroke-opacity="0.16" stroke-width="20"`) + stroke(e.trail, r.x, r.y, k, `stroke="${st.accent}" stroke-width="6"`) + circle(fx, fy, 8, paint(WHITE, 1)) : middle(c, e, st, shapes, (x0 + x1) / 2, (r.y + top + foot - l.bottom * k) / 2, z, x1 - x0 - 8));
};
/** What just happened, in one line. `r` is the inside of the capsule. */
const capsule = (c: Config, e: Engine, st: Status, shapes: Template[], r: Rect): string => {
  const y = r.y + r.h / 2, x = r.x + LEAD / 2, at = r.x + LEAD + 14, now = news(c, e, st), dark = ink(st.accent);
  if (now.is === "Drawing") return circle(x, y, LEAD / 2, paint(WHITE, 0.14)) + centred(e.trail, x, y, -20, 'stroke="#fff" stroke-width="2.4"') + words("Drawing", at, y + 6, 17, 0, WHITE, 0.6, 20);
  if (now.is === "Volume" || now.is === "Brightness") { const v = levelValue(now.is, st), digits = `${Math.round(v * 100)}`, end = mix(LEAD, r.w, Math.min(v, 1)), inside = end > r.w - 26 - textWidth(digits, 17); return level(r, true, levelIcon(now.is, st), v, 1, 1, st.accent) + words(digits, r.x + (inside ? end - 14 : r.w - 18), y + 6, 17, 1, inside ? dark : WHITE, 1, 20); }
  if (now.is === "Step") { const s = edgeOf(c, now.zone), label = now.up ? s.upLabel : s.downLabel; return circle(x, y, LEAD / 2, paint(st.accent, 1)) + icon(now.up ? s.upIcon : s.downIcon, x, y, 22, dark, 1) + words(label, at, y + 6, 17, 0, WHITE, 1, 20) + (now.count > 1 ? words(`${now.count}x`, at + textWidth(label, 17) + 14, y + 6, 15, 0, WHITE, 0.55, 0) : ""); }
  if (now.is === "Note") return circle(x, y, LEAD / 2, now.good ? paint(st.accent, 1) : paint(WHITE, 0.14)) + (now.icon ? icon(now.icon, x, y, 22, now.good ? dark : WHITE, 1) : sketch(shapes, now.shape, x, y, 19, 2.4, dark, 1) || icon(now.good ? "star" : "close", x, y, 20, now.good ? dark : WHITE, 1)) + words(fit(now.text, 17, 380), at, y + 6, 17, 0, WHITE, 1, 20);
  return "";
};
/** Where the whole pad is on its screen. */
export const place = (e: Engine, f: Frame): Rect & { k: number } => { const k = Math.min(f.pad / e.layout.w, (f.h - f.foot - 6) / e.layout.h), w = e.layout.w * k, h = e.layout.h * k; return { x: (f.w - w) / 2, y: f.h - f.foot - h, w, h, k }; };
export const draw = (c: Config, e: Engine, st: Status, m: Motion, shapes: Template[], f: Frame) => {
  if (!anything(c, e, st)) return "";
  const { k, ...whole } = place(e, f), wide = Math.min(m.capsule, f.w - 20), small = { x: (f.w - wide) / 2, y: f.h - f.foot - CAPSULE_H, w: wide, h: CAPSULE_H }, t = m.pad;
  const r = { x: mix(small.x, whole.x, t), y: mix(small.y, whole.y, t), w: mix(small.w, whole.w, t), h: mix(small.h, whole.h, t) }, a = clamp((t - 0.6) / 0.35, 0, 1), b = clamp(1 - t * 2.5, 0, 1);
  return rect(r, 30, `fill="${PANEL}" fill-opacity="0.84" stroke="#fff" stroke-opacity="0.1" stroke-width="1"`) + (a > 0 ? `<g opacity="${n(a)}">${pad(c, e, st, m, shapes, whole, k)}</g>` : "") + (b > 0 ? `<g opacity="${n(b)}">${capsule(c, e, st, shapes, { x: small.x + 6, y: small.y + 6, w: small.w - 12, h: LEAD })}</g>` : "");
};
