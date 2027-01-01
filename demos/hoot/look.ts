/** Hoot's colours and drawn shapes, ported from hoot/app/look.blood. */
export const MOON = "#F5F5F7", DUSK = "#8D919C", AMBER = "#FFB84D", MINT = "#5FD6A2", CORAL = "#FF7E6B", NIGHT = "#0F1013", RAISED = "#282A31";
type C = CanvasRenderingContext2D;
const part = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
export const mix = (a: string, b: string, by: number) => "#" + [0, 1, 2].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * by).toString(16).padStart(2, "0")).join("");
/** A device's colour, the same each time it's seen. */
export const hue = (name: string) => { let sum = 7; for (const c of name) sum = (sum * 31 + c.codePointAt(0)!) % 1_000_003; return ["#5B8DEF", "#2FA7A0", "#E0765E", "#A57BDB", "#D4699A"][sum % 5]; };

const disc = (c: C, x: number, y: number, r: number, ink: string) => { if (r > 0.2) { c.fillStyle = ink; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } };
const line = (c: C, x: number, y: number, x2: number, y2: number) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); };
const arc = (c: C, x: number, y: number, r: number, a: number, b: number) => { c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
const pen = (c: C, width: number, ink: string, cap: CanvasLineCap = "round") => { c.lineWidth = width; c.strokeStyle = ink; c.lineCap = cap; c.lineJoin = "round"; };

/** The owl, `k` being its size: 1 is 150 points across. `open` is how awake it is, from 0 to 1. */
export const owl = (c: C, x: number, y: number, k: number, open: number) => {
  const coat = mix("#363E55", "#5F6DA6", open), belly = mix(coat, NIGHT, 0.22);
  for (const side of [-1, 1]) {
    c.fillStyle = coat; pen(c, 9 * k, coat); c.beginPath();
    c.moveTo(x + side * 16 * k, y - 55 * k); c.lineTo(x + side * 57 * k, y - (72 + 6 * open) * k); c.lineTo(x + side * 55 * k, y - 29 * k); c.stroke(); c.fill();
  }
  disc(c, x, y, 68 * k, coat);
  for (const side of [-1, 1]) disc(c, x + side * 25 * k, y - 4 * k, 33 * k, belly);
  for (const side of [-1, 1]) {
    const ex = x + side * 25 * k, ey = y - 4 * k;
    if (open > 0.12) {
      disc(c, ex, ey, 25 * k * open, MOON); disc(c, ex, ey, 18.5 * k * open, AMBER); disc(c, ex, ey, 11 * k * open, NIGHT);
      disc(c, ex + 4.5 * k, ey - 5 * k, 3.6 * k * open, MOON);
    }
    const shut = Math.min(1, Math.max(0, 1 - open * 3));
    if (shut > 0) { c.globalAlpha = shut; pen(c, 4.5 * k, DUSK); arc(c, ex, ey - 6 * k, 17 * k, Math.PI * 0.18, Math.PI * 0.82); c.globalAlpha = 1; }
  }
  pen(c, 7 * k, mix(DUSK, AMBER, open)); c.beginPath(); c.moveTo(x - 4 * k, y + 21 * k); c.lineTo(x, y + 28 * k); c.lineTo(x + 4 * k, y + 21 * k); c.stroke();
};
/** How open the eyes are for a moment every few seconds. */
export const blink = (ms: number) => { const p = (ms % 5200) / 5200; if (p > 0.035) return 1; const q = Math.abs(p / 0.035 - 0.5) * 2; return q * q; };
/** Waves running outwards from the owl while it listens. */
export const waves = (c: C, ms: number, size: number, live: number) => {
  if (live < 0.01) return;
  const m = size / 2;
  for (let i = 0; i < 3; i++) {
    const p = ((ms % 5400) / 5400 + i / 3) % 1, grown = 1 - (1 - p) * (1 - p), seen = Math.min(p * 5, 1) * (1 - p) * live;
    pen(c, 1.25, `rgba(245,245,247,${0.16 * seen})`, "butt"); arc(c, m, m, m * (0.44 + 0.54 * grown), 0, 7);
  }
};
/** A ring filled to `level`. */
export const dial = (c: C, size: number, width: number, level: number, ink: string) => {
  const m = size / 2, r = (size - width) / 2;
  pen(c, width, RAISED, "butt"); arc(c, m, m, r, 0, 7);
  if (level > 0.001) { pen(c, width, ink); arc(c, m, m, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, level)); }
};
/** A piece of ring that goes round, for when there's no telling how far. */
export const chase = (c: C, ms: number, size: number, width: number, ink: string) => {
  const a = (ms % 1300) / 1300 * 2 * Math.PI, m = size / 2, r = (size - width) / 2;
  pen(c, width, RAISED, "butt"); arc(c, m, m, r, 0, 7); pen(c, width, ink); arc(c, m, m, r, a, a + 1.4);
};
export const GLYPH = {
  Cross: "M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5", Up: "M4 10L8 6L12 10", Folder: "M2.5 12.5H13.5M2.5 12.5V4H6L7.5 5.8H13.5V12.5",
};
export type Shape = "Phone" | "Tablet" | "Laptop" | "Other";
/** What kind of device a name suggests. */
export const shapeOf = (name: string): Shape => /iPhone|Pixel|Galaxy/.test(name) ? "Phone" : name.includes("iPad") ? "Tablet" : name.includes("Mac") ? "Laptop" : "Other";
const box = (x: number, y: number, w: number, hh: number, r: number) => `<rect x="${x - w / 2}" y="${y - hh / 2}" width="${w}" height="${hh}" rx="${r}"/>`;
/** A line drawing of the device, in a box 100 across. */
export const device = (shape: Shape) => shape === "Phone" ? box(50, 50, 27, 50, 7) + `<path d="M46.5 32.5H53.5"/>` : shape === "Tablet" ? box(50, 50, 38, 50, 6) + `<path d="M45 67.5H55"/>` : box(50, 46, 44, 30, 5) + `<path d="M21 69H79"/>`;
