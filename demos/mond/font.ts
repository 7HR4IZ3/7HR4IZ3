/** bun demos/mond/font.ts : writes the two typefaces in letters.ts as TrueType files. Also exports subset(), which empties the letters a demo doesn't use out of a TrueType file. */
import { readFileSync, writeFileSync } from "node:fs";
import { heavy, thin, type Letter, type Stroke } from "./letters";
type Point = { x: number; y: number; on: boolean };
const rad = Math.PI / 180;

/** Every shape is wound the same way, so shapes that overlap join up. */
const turn = (points: Point[]) => { let sum = 0; points.forEach((a, i) => { const b = points[(i + 1) % points.length]; sum += (b.x - a.x) * (b.y + a.y); }); return sum < 0 ? points.toReversed() : points; };
function curve(x: number, y: number, r: number, from: number, to: number): Point[] {
  const steps = Math.max(1, Math.ceil(Math.abs(to - from) / 40)), step = (to - from) / steps, out: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (from + step * i) * rad; out.push({ x: x + r * Math.cos(a), y: y + r * Math.sin(a), on: true });
    if (i < steps) { const m = (from + step * (i + 0.5)) * rad, far = r / Math.cos(step / 2 * rad); out.push({ x: x + far * Math.cos(m), y: y + far * Math.sin(m), on: false }); }
  }
  return out;
}
const disc = (x: number, y: number, r: number) => turn(curve(x, y, r, 0, 360).slice(0, -1));
function shapes(stroke: Stroke, thick: number, round: boolean): Point[][] {
  const h = thick / 2;
  if (stroke[0] === "dot") return [disc(stroke[1], stroke[2], round ? h * 1.12 : stroke[3])];
  if (stroke[0] === "arc") {
    const [, x, y, r, from, to] = stroke, whole = to - from >= 360;
    if (whole) return [turn(curve(x, y, r + h, 0, 360).slice(0, -1)), turn(curve(x, y, r - h, 0, 360).slice(0, -1)).toReversed()];
    const out = [turn([...curve(x, y, r + h, from, to), ...curve(x, y, r - h, to, from)])];
    if (round) for (const a of [from, to]) out.push(disc(x + r * Math.cos(a * rad), y + r * Math.sin(a * rad), h));
    return out;
  }
  const raw = stroke.slice(1) as number[], at = Array.from({ length: raw.length / 2 }, (_, i) => [raw[i * 2], raw[i * 2 + 1]]);
  const side = (s: number) => at.map(([x, y], i) => {
    const before = at[i - 1], after = at[i + 1], next = after ?? before; if ((!before || !after) && y !== next[1]) { const up = (next[1] - y) * (after ? 1 : -1), long = Math.hypot(next[0] - x, next[1] - y); return { x: x - s * h * long / up, y, on: true }; }
    const unit = (a: number[], b: number[]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    const n1 = before ? unit(before, [x, y]) : unit([x, y], after), n2 = after ? unit([x, y], after) : n1, k = 1 + n1[0] * n2[0] + n1[1] * n2[1];
    return { x: x + s * h * (n1[0] + n2[0]) / k, y: y + s * h * (n1[1] + n2[1]) / k, on: true };
  });
  if (!round) return [turn([...side(1), ...side(-1).toReversed()])];
  const out: Point[][] = at.map(([x, y]) => disc(x, y, h));
  for (let i = 0; i + 1 < at.length; i++) { const [a, b] = [at[i], at[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * h, ny = (b[0] - a[0]) / l * h; out.push(turn([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]].map(([x, y]) => ({ x, y, on: true })))); }
  return out;
}

const pad = (b: Buffer) => b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - b.length % 4)]) : b;
const sum = (b: Buffer) => { let s = 0; for (let i = 0; i < b.length; i += 4) s = (s + b.readUInt32BE(i)) >>> 0; return s; };
function pack(tables: Record<string, Buffer>) {
  const names = Object.keys(tables).sort(), n = names.length, top = 2 ** Math.floor(Math.log2(n)) * 16, head = Buffer.alloc(12 + n * 16);
  head.writeUInt32BE(0x00010000, 0); head.writeUInt16BE(n, 4); head.writeUInt16BE(top, 6); head.writeUInt16BE(Math.log2(top / 16), 8); head.writeUInt16BE(n * 16 - top, 10);
  let at = head.length; const body: Buffer[] = [];
  names.forEach((name, i) => { const b = pad(tables[name]); head.write(name, 12 + i * 16, "latin1"); head.writeUInt32BE(sum(b), 16 + i * 16); head.writeUInt32BE(at, 20 + i * 16); head.writeUInt32BE(tables[name].length, 24 + i * 16); at += b.length; body.push(b); });
  return Buffer.concat([head, ...body]);
}
const nums = (...list: [number, 1 | 2 | 4 | -2][]) => { const b = Buffer.alloc(list.reduce((s, [, k]) => s + Math.abs(k), 0)); let at = 0; for (const [v, k] of list) { if (k === -2) b.writeInt16BE(v, at); else b.writeUIntBE(v, at, k); at += Math.abs(k); } return b; };

export function makeFont(name: string, letters: Record<string, Letter>, { thick, round, side, space }: { thick: number; round: boolean; side: number; space: number }) {
  const glyphs = [{ code: 0, wide: 500, sets: [] as Point[][] }, { code: 32, wide: space, sets: [] as Point[][] }, ...Object.entries(letters).map(([c, l]) => ({ code: c.codePointAt(0)!, wide: l.wide + side * 2, sets: l.strokes.flatMap((s) => shapes(s, thick, round)).map((set) => set.map((p) => ({ ...p, x: Math.round(p.x + side), y: Math.round(p.y) }))) }))].sort((a, b) => a.code - b.code);
  const bodies = glyphs.map(({ sets }) => {
    if (!sets.length) return Buffer.alloc(0);
    const all = sets.flat(), xs = all.map((p) => p.x), ys = all.map((p) => p.y); let end = -1;
    const head = nums([sets.length, -2], [Math.min(...xs), -2], [Math.min(...ys), -2], [Math.max(...xs), -2], [Math.max(...ys), -2], ...sets.map((s): [number, 2] => [end += s.length, 2]), [0, 2]);
    let px = 0, py = 0; const dx = nums(...all.map((p): [number, -2] => { const d = p.x - px; px = p.x; return [d, -2]; })), dy = nums(...all.map((p): [number, -2] => { const d = p.y - py; py = p.y; return [d, -2]; }));
    const b = Buffer.concat([head, Buffer.from(all.map((p, i) => (p.on ? 1 : 0) | (i ? 0 : 0x40))), dx, dy]); return pad(b);
  });
  let at = 0; const loca = nums(...[...bodies, Buffer.alloc(0)].map((b): [number, 4] => { const here = at; at += b.length; return [here, 4]; }));
  const box = glyphs.flatMap((g) => g.sets.flat()), x0 = Math.min(...box.map((p) => p.x)), x1 = Math.max(...box.map((p) => p.x)), y0 = Math.min(...box.map((p) => p.y)), y1 = Math.max(...box.map((p) => p.y));
  const map: [number, number][] = glyphs.flatMap((g, i): [number, number][] => !i ? [] : g.code >= 65 && g.code <= 90 ? [[g.code, i], [g.code + 32, i]] : [[g.code, i]]).sort((a, b) => a[0] - b[0]);
  const segs = [...map.map(([c, g]) => ({ c, d: (g - c + 65536) % 65536 })), { c: 65535, d: 1 }], n = segs.length, top = 2 ** Math.floor(Math.log2(n)) * 2;
  const sub = nums([4, 2], [16 + n * 8, 2], [0, 2], [n * 2, 2], [top, 2], [Math.log2(top / 2), 2], [n * 2 - top, 2], ...segs.map((s): [number, 2] => [s.c, 2]), [0, 2], ...segs.map((s): [number, 2] => [s.c, 2]), ...segs.map((s): [number, 2] => [s.d, 2]), ...segs.map((): [number, 2] => [0, 2]));
  const words = { 0: "Drawn for the demos on this site", 1: name, 2: "Regular", 3: `${name} 1`, 4: name, 5: "Version 1.0", 6: name }, texts = Object.values(words).map((w) => Buffer.from(w, "utf16le").swap16()); let off = 0;
  const wides = glyphs.map((g) => g.wide);
  const tables: Record<string, Buffer> = {
    glyf: Buffer.concat(bodies), loca, cmap: Buffer.concat([nums([0, 2], [1, 2], [3, 2], [1, 2], [12, 4]), sub]),
    head: nums([1, 2], [0, 2], [1, 2], [0, 2], [0, 4], [0x5f0f3cf5, 4], [3, 2], [1000, 2], [0, 4], [3800000000, 4], [0, 4], [3800000000, 4], [x0, -2], [y0, -2], [x1, -2], [y1, -2], [0, 2], [8, 2], [2, -2], [1, -2], [0, -2]),
    hhea: nums([1, 2], [0, 2], [950, -2], [-250, -2], [0, -2], [Math.max(...wides), 2], [0, -2], [0, -2], [x1, -2], [1, -2], [0, -2], [0, -2], [0, 4], [0, 4], [0, -2], [wides.length, 2]),
    hmtx: nums(...glyphs.flatMap((g): [number, 2 | -2][] => [[g.wide, 2], [g.sets.length ? Math.min(...g.sets.flat().map((p) => p.x)) : 0, -2]])),
    maxp: nums([1, 2], [0, 2], [glyphs.length, 2], [Math.max(...glyphs.map((g) => g.sets.flat().length)), 2], [Math.max(...glyphs.map((g) => g.sets.length)), 2], [0, 2], [0, 2], [1, 2], ...Array.from({ length: 8 }, (): [number, 2] => [0, 2])),
    name: Buffer.concat([nums([0, 2], [texts.length, 2], [6 + texts.length * 12, 2], ...Object.keys(words).flatMap((id, i): [number, 2][] => { const here = off; off += texts[i].length; return [[3, 2], [1, 2], [0x409, 2], [+id, 2], [texts[i].length, 2], [here, 2]]; })), ...texts]),
    post: nums([3, 2], [0, 2], [0, 4], [-100, -2], [50, -2], [0, 4], [0, 4], [0, 4], [0, 4], [0, 4]),
    "OS/2": Buffer.concat([nums([4, 2], [600, -2], [round ? 400 : 700, 2], [5, 2], [0, 2], ...Array.from({ length: 11 }, (): [number, 2] => [50, 2])), Buffer.alloc(10), nums([1, 4], [0, 4], [0, 4], [0, 4]), Buffer.from("DEMO"), nums([64, 2], [32, 2], [122, 2], [800, -2], [-200, -2], [150, -2], [950, 2], [250, 2], [1, 4], [0, 4], [500, -2], [800, -2], [0, 2], [32, 2], [0, 2])]),
  };
  const file = pack(tables); return file;
}

/** Keeps a TrueType file's tables and numbering and empties every letter that isn't in `keep`. */
export function subset(file: string, keep: string) {
  const d = readFileSync(file), tables: Record<string, Buffer> = {};
  for (let i = 0; i < d.readUInt16BE(4); i++) { const at = 12 + i * 16; tables[d.toString("latin1", at, at + 4)] = d.subarray(d.readUInt32BE(at + 8), d.readUInt32BE(at + 8) + d.readUInt32BE(at + 12)); }
  const { cmap, glyf, loca } = tables, long = tables.head.readInt16BE(50) === 1, place = (i: number) => long ? loca.readUInt32BE(i * 4) : loca.readUInt16BE(i * 2) * 2, count = tables.maxp.readUInt16BE(4);
  let sub = 0; for (let i = 0; i < cmap.readUInt16BE(2); i++) { const o = cmap.readUInt32BE(8 + i * 8); if (cmap.readUInt16BE(o) === 4) sub = o; }
  const n = cmap.readUInt16BE(sub + 6) / 2, find = (c: number) => { for (let i = 0; i < n; i++) { const end = cmap.readUInt16BE(sub + 14 + i * 2); if (c > end) continue; const start = cmap.readUInt16BE(sub + 16 + n * 2 + i * 2); if (c < start) return 0; const delta = cmap.readUInt16BE(sub + 16 + n * 4 + i * 2), ro = sub + 16 + n * 6 + i * 2, r = cmap.readUInt16BE(ro); if (!r) return (c + delta) % 65536; const g = cmap.readUInt16BE(ro + r + (c - start) * 2); return g ? (g + delta) % 65536 : 0; } return 0; };
  const pairs = [...new Set(keep)].map((c): [number, number] => [c.codePointAt(0)!, find(c.codePointAt(0)!)]).filter(([, g]) => g).sort((a, b) => a[0] - b[0]), want = new Set([0, ...pairs.map(([, g]) => g)]);
  for (const g of want) { const b = glyf.subarray(place(g), place(g + 1)); if (b.length && b.readInt16BE(0) < 0) { let at = 10, flags: number; do { flags = b.readUInt16BE(at); want.add(b.readUInt16BE(at + 2)); at += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 64 ? 4 : flags & 128 ? 8 : 0); } while (flags & 32); } }
  const order = [...want].sort((a, b) => a - b), to = new Map(order.map((g, i) => [g, i])), bodies: Buffer[] = [], where: [number, 4][] = []; let at = 0;
  for (const g of order) { const b = Buffer.from(glyf.subarray(place(g), place(g + 1))); if (b.length && b.readInt16BE(0) < 0) { let p = 10, flags: number; do { flags = b.readUInt16BE(p); b.writeUInt16BE(to.get(b.readUInt16BE(p + 2))!, p + 2); p += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 64 ? 4 : flags & 128 ? 8 : 0); } while (flags & 32); } where.push([at, 4]); bodies.push(pad(b)); at += pad(b).length; }
  where.push([at, 4]); void count;
  const metrics = tables.hhea.readUInt16BE(34), wide = (g: number) => [tables.hmtx.readUInt16BE(Math.min(g, metrics - 1) * 4), g < metrics ? tables.hmtx.readInt16BE(g * 4 + 2) : tables.hmtx.readInt16BE(metrics * 4 + (g - metrics) * 2)];
  const segs = [...pairs.map(([c, g]) => ({ c, d: (to.get(g)! - c + 65536) % 65536 })), { c: 65535, d: 1 }], s = segs.length, top = 2 ** Math.floor(Math.log2(s)) * 2;
  const head = Buffer.from(tables.head), hhea = Buffer.from(tables.hhea), maxp = Buffer.from(tables.maxp); head.writeInt16BE(1, 50); hhea.writeUInt16BE(order.length, 34); maxp.writeUInt16BE(order.length, 4);
  const out: Record<string, Buffer> = { head, hhea, maxp, glyf: Buffer.concat(bodies), loca: nums(...where), hmtx: nums(...order.flatMap((g): [number, 2 | -2][] => { const [w, l] = wide(g); return [[w, 2], [l, -2]]; })), name: tables.name, "OS/2": tables["OS/2"], post: nums([3, 2], [0, 2], [0, 4], [tables.post.readInt16BE(8), -2], [tables.post.readInt16BE(10), -2], [0, 4], [0, 4], [0, 4], [0, 4], [0, 4]),
    cmap: Buffer.concat([nums([0, 2], [1, 2], [3, 2], [1, 2], [12, 4]), nums([4, 2], [16 + s * 8, 2], [0, 2], [s * 2, 2], [top, 2], [Math.log2(top / 2), 2], [s * 2 - top, 2], ...segs.map((x): [number, 2] => [x.c, 2]), [0, 2], ...segs.map((x): [number, 2] => [x.c, 2]), ...segs.map((x): [number, 2] => [x.d, 2]), ...segs.map((): [number, 2] => [0, 2]))]) };
  return pack(out);
}

if (import.meta.main) {
  const to = `${import.meta.dir}/../../public/demos/mond/fonts`;
  writeFileSync(`${to}/halfmoon.ttf`, makeFont("Halfmoon", heavy, { thick: 128, round: false, side: 62, space: 250 }));
  writeFileSync(`${to}/tideline.ttf`, makeFont("Tideline", thin, { thick: 94, round: true, side: 88, space: 330 }));
}
