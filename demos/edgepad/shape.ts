/** Recognizes a shape drawn with one finger by comparing it with templates. Ported from edgepad/shape.blood. */
export interface Pt { x: number; y: number }
export interface Template { name: string; points: Pt[]; closed: boolean; directed: boolean }
export const POINTS = 48;
/** The worst score that still counts as a match. */
export const ACCEPT = 0.17;
/** The next best shape with another name has to score at least this many times worse. */
export const MARGIN = 1.2;
export const distance = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
export const length = (stroke: Pt[]) => { let sum = 0; for (let i = 1; i < stroke.length; i++) sum += distance(stroke[i - 1], stroke[i]); return sum; };
const resample = (stroke: Pt[]) => {
  const out: Pt[] = []; if (!stroke.length) return out;
  const step = length(stroke) / (POINTS - 1); let last = stroke[0]; out.push(last);
  if (step > 0) {
    let walked = 0, i = 1;
    while (i < stroke.length && out.length < POINTS) {
      const d = distance(last, stroke[i]);
      if (d > 0 && walked + d >= step) { const t = (step - walked) / d; last = { x: last.x + t * (stroke[i].x - last.x), y: last.y + t * (stroke[i].y - last.y) }; out.push(last); walked = 0; }
      else { walked += d; last = stroke[i]; i++; }
    }
  }
  while (out.length < POINTS) out.push(stroke[stroke.length - 1]);
  return out;
};
/** `POINTS` points around (0, 0), with the longer side of their box scaled to 1. */
export const normalize = (stroke: Pt[]) => {
  const pts = resample(stroke); if (!pts.length) return pts;
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), cx = xs.reduce((a, b) => a + b) / pts.length, cy = ys.reduce((a, b) => a + b) / pts.length;
  const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 0.000001);
  return pts.map((p) => ({ x: (p.x - cx) / size, y: (p.y - cy) / size }));
};
const meanDistance = (a: Pt[], b: Pt[], shift: number, reversed: boolean, tilt: number) => {
  const sin = Math.sin(tilt), cos = Math.cos(tilt); let sum = 0;
  for (let i = 0; i < POINTS; i++) { const k = (i + shift) % POINTS, q = reversed ? b[POINTS - 1 - k] : b[k]; sum += Math.hypot(a[i].x - (q.x * cos - q.y * sin), a[i].y - (q.x * sin + q.y * cos)); }
  return sum / POINTS;
};
/** The score of an already normalized stroke against one template. 0 is a perfect match. */
export const score = (stroke: Pt[], t: Template) => {
  let best = Infinity; const shifts = t.closed ? POINTS / 2 : 1;
  for (let n = 0; n < 5; n++) { const tilt = (n - 2) * 0.15; for (let shift = 0; shift < shifts; shift++) { best = Math.min(best, meanDistance(stroke, t.points, shift * 2, false, tilt)); if (!t.directed) best = Math.min(best, meanDistance(stroke, t.points, shift * 2, true, tilt)); } }
  return best;
};
/** The template that fits best, if it fits well enough and no other shape is about as good. */
export const recognize = (stroke: Pt[], templates: Template[]) => {
  if (stroke.length < 2) return null;
  const pts = normalize(stroke), scores = templates.map((t) => score(pts, t)); let b = -1;
  scores.forEach((n, i) => { if (b < 0 || n < scores[b]) b = i; });
  if (b < 0 || scores[b] > ACCEPT) return null;
  if (scores.some((n, i) => templates[i].name !== templates[b].name && n < scores[b] * MARGIN)) return null;
  return { name: templates[b].name, score: scores[b] };
};
/** A template learned from one example stroke. */
export const learned = (name: string, stroke: Pt[]): Template => { const points = normalize(stroke); return { name, points, closed: points.length > 0 && distance(points[0], points[points.length - 1]) < 0.3, directed: false }; };
export const BUILTIN = ["circle", "tick", "z", "square", "triangle", "caret", "v", "up", "down", "left", "right"];
const lines: Record<string, [number[][], boolean, boolean]> = {
  tick: [[[0, 0.55], [0.35, 1], [1, 0]], false, false], z: [[[0, 0], [1, 0], [0, 1], [1, 1]], false, false], square: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]], true, false],
  triangle: [[[0.5, 0], [1, 0.87], [0, 0.87], [0.5, 0]], true, false], caret: [[[0, 1], [0.5, 0], [1, 1]], false, false], v: [[[0, 0], [0.5, 1], [1, 0]], false, false],
  up: [[[0, 1], [0, 0]], false, true], down: [[[0, 0], [0, 1]], false, true], left: [[[1, 0], [0, 0]], false, true], right: [[[0, 0], [1, 0]], false, true],
  circle: [Array.from({ length: 65 }, (_, i) => [Math.cos(i / 64 * 2 * Math.PI), Math.sin(i / 64 * 2 * Math.PI)]), true, false],
};
/** The shapes edgepad knows without being taught. */
export const builtin = (name: string): Template | null => { const one = lines[name]; return one ? { name, points: normalize(one[0].map(([x, y]) => ({ x, y }))), closed: one[1], directed: one[2] } : null; };
