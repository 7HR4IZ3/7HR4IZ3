/** Turns finger positions into gestures. Positions are millimetres from the touchpad's top left corner. Ported from edgepad/engine.blood. */
import { length, type Pt } from "./shape";
export type Zone = "Top" | "Left" | "Right" | "Bottom" | "Middle";
export interface Touch { x: number; y: number; id: number }
export interface Layout { w: number; h: number; top: number; left: number; right: number; bottom: number; buttons: number }
export type Mode = "Idle" | "Slide" | "Press" | "Draw" | "Pass" | "Spent";
export type Event = { is: "SlideStart" | "SlideEnd"; zone: Zone } | { is: "SlideMove"; zone: Zone; mm: number } | { is: "Hover"; button: number | null } | { is: "Run"; button: number } | { is: "Drawn" } | { is: "Tap"; at: Touch } | { is: "PassStart" | "PassEnd" };
/** A second finger this soon after the first is a two-finger gesture, not a resting palm. */
const SECOND_FINGER_MS = 120, SECOND_FINGER_MM = 3, TAP_MS = 250, TAP_MM = 2.5;
/** Shorter strokes than this are a slip, not a shape. */
export const SHAPE_MM = 12;
export class Engine {
  mode: Mode = "Idle"; zone: Zone = "Middle"; trail: Pt[] = []; finger: Touch | null = null; hover: number | null = null;
  private start: Touch = { x: 0, y: 0, id: 0 }; private last: Touch = { x: 0, y: 0, id: 0 }; private began = 0;
  constructor(public layout: Layout) {}
  /** The top edge reaches into both corners. The bottom edge lies between the side edges. */
  zoneOf(t: Touch): Zone { const l = this.layout; return l.buttons > 0 && t.y < l.top ? "Top" : t.x < l.left ? "Left" : t.x > l.w - l.right ? "Right" : t.y > l.h - l.bottom ? "Bottom" : "Middle"; }
  /** The button under a finger. Below the strip there's some slack, then none. */
  button(t: Touch) { const l = this.layout; if (l.buttons === 0 || t.y > l.top * 1.8) return null; return Math.min(Math.floor(Math.max(t.x, 0) / l.w * l.buttons), l.buttons - 1); }
  private begin(t: Touch, now: number, out: Event[]) {
    this.start = t; this.last = t; this.began = now; this.trail = [];
    const zone = this.zoneOf(t); this.zone = zone;
    if (zone === "Top") { this.mode = "Press"; this.hover = this.button(t); out.push({ is: "Hover", button: this.hover }); }
    else if (zone === "Middle") { this.mode = "Draw"; this.trail.push({ x: t.x, y: t.y }); }
    else { this.mode = "Slide"; out.push({ is: "SlideStart", zone }); }
  }
  private follow(t: Touch, out: Event[]) {
    if (this.mode === "Slide") { const mm = this.zone === "Bottom" ? t.x - this.last.x : this.last.y - t.y; if (mm !== 0) out.push({ is: "SlideMove", zone: this.zone, mm }); }
    else if (this.mode === "Press") { const now = this.button(t); if (now !== this.hover) { this.hover = now; out.push({ is: "Hover", button: now }); } }
    else if (this.mode === "Draw" && (t.x !== this.last.x || t.y !== this.last.y)) this.trail.push({ x: t.x, y: t.y });
    this.last = t;
  }
  /** Ends the gesture. `finish` is false when the key was let go first, which cancels it. */
  private end(finish: boolean, now: number, out: Event[]) {
    if (this.mode === "Slide") out.push({ is: "SlideEnd", zone: this.zone });
    else if (this.mode === "Press") { if (finish && this.hover !== null) out.push({ is: "Run", button: this.hover }); this.hover = null; out.push({ is: "Hover", button: null }); }
    else if (this.mode === "Draw") { const len = length(this.trail); if (finish && len >= SHAPE_MM) out.push({ is: "Drawn" }); if (finish && len < TAP_MM && now - this.began <= TAP_MS) out.push({ is: "Tap", at: this.start }); }
    else if (this.mode === "Pass") out.push({ is: "PassEnd" });
  }
  /** Takes one frame: the fingers that are down, the longest first, and whether the key is held. */
  step(touches: Touch[], held: boolean, now: number): Event[] {
    const out: Event[] = [];
    if (!touches.length) { this.end(held, now, out); this.mode = "Idle"; this.finger = null; return out; }
    const t = touches[0]; this.finger = t;
    if (this.mode === "Pass" || this.mode === "Spent") return out;
    // The finger that began this is up, but another one, such as a palm, is still down.
    if (this.mode !== "Idle" && t.id !== this.last.id) { this.end(held, now, out); this.mode = "Spent"; return out; }
    if (!held) { this.end(false, now, out); this.mode = "Spent"; return out; }
    const fresh = this.mode === "Idle" || (now - this.began <= SECOND_FINGER_MS && Math.hypot(this.last.x - this.start.x, this.last.y - this.start.y) < SECOND_FINGER_MM);
    if (touches.length > 1 && fresh) { this.end(false, now, out); this.trail = []; this.mode = "Pass"; out.push({ is: "PassStart" }); return out; }
    if (this.mode === "Idle") this.begin(t, now, out); else this.follow(t, out);
    return out;
  }
}
