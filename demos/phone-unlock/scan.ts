/** Reads a QR code out of the pixels of a picture, the way a phone's camera does: find the three corner squares, lay a grid between them, sample it, undo the mask, repair errors with Reed-Solomon, and read the text. The tables are the qrcode package's. */
import Align from "./qrcode/core/alignment-pattern";
import Blocks from "./qrcode/core/error-correction-code";
import Format from "./qrcode/core/format-info";
import GF from "./qrcode/core/galois-field";
import Level from "./qrcode/core/error-correction-level";
import Utils from "./qrcode/core/utils";

interface Spot { x: number; y: number; size: number; seen: number }
export interface Found { text: string; corners: { x: number; y: number }[] }

/** Dark or light, compared with what is around each pixel, so a shadow or a dim screen doesn't matter. */
function dark(pixels: Uint8ClampedArray, w: number, h: number) {
  const grey = new Uint8Array(w * h);
  for (let i = 0; i < grey.length; i++) grey[i] = (pixels[i * 4]! * 77 + pixels[i * 4 + 1]! * 150 + pixels[i * 4 + 2]! * 29) >> 8;
  const sum = new Uint32Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) for (let x = 0, row = 0; x < w; x++) { row += grey[y * w + x]!; sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1]! + row; }
  const out = new Uint8Array(w * h); const r = Math.max(8, Math.round(Math.min(w, h) / 9));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    const mean = (sum[y1 * (w + 1) + x1]! - sum[y0 * (w + 1) + x1]! - sum[y1 * (w + 1) + x0]! + sum[y0 * (w + 1) + x0]!) / ((x1 - x0) * (y1 - y0));
    out[y * w + x] = grey[y * w + x]! < mean * 0.92 ? 1 : 0;
  }
  return out;
}

/** The corner squares: dark, light, dark, light, dark in the lengths 1 1 3 1 1, whichever way a line crosses them. */
function corners(bit: Uint8Array, w: number, h: number) {
  const ratio = (n: number[]) => { const one = (n[0]! + n[1]! + n[2]! + n[3]! + n[4]!) / 7; return one >= 1 && [1, 1, 3, 1, 1].every((want, i) => Math.abs(n[i]! - want * one) < want * one * 0.62) ? one : 0; };
  const across = (x: number, y: number, dx: number, dy: number, limit: number) => {
    const at = (i: number) => { const a = x + dx * i, b = y + dy * i; return a < 0 || b < 0 || a >= w || b >= h ? -1 : bit[b * w + a]!; };
    if (at(0) !== 1) return null;
    const n = [0, 0, 0, 0, 0]; let i = 0;
    while (at(i) === 1) { n[2]!++; i++; } while (at(i) === 0 && n[3]! < limit) { n[3]!++; i++; } while (at(i) === 1 && n[4]! < limit) { n[4]!++; i++; }
    const end = i - n[4]! - n[3]!; i = -1;
    while (at(i) === 1) { n[2]!++; i--; } const start = i + 1; while (at(i) === 0 && n[1]! < limit) { n[1]!++; i--; } while (at(i) === 1 && n[0]! < limit) { n[0]!++; i--; }
    const one = ratio(n); return one ? { middle: (start + end - 1) / 2, one } : null;
  };
  const spots: Spot[] = [];
  for (let y = 0; y < h; y++) {
    const runs: number[] = []; let from = 0;
    for (let x = 1; x <= w; x++) if (x === w || bit[y * w + x] !== bit[y * w + x - 1]) {
      runs.push(x - from); from = x;
      if (bit[y * w + x - 1] !== 1 || runs.length < 5) continue;
      const n = runs.slice(-5); const one = ratio(n); if (!one) continue;
      const cx = Math.round(x - n[4]! - n[3]! - n[2]! / 2); const down = across(cx, y, 0, 1, one * 4); if (!down) continue;
      const cy = Math.round(y + down.middle); const side = across(cx, cy, 1, 0, one * 4); if (!side) continue;
      const spot = { x: cx + side.middle + 0.5, y: y + down.middle + 0.5, size: (side.one + down.one) / 2, seen: 1 };
      const same = spots.find((s) => Math.hypot(s.x - spot.x, s.y - spot.y) < spot.size * 2.5);
      if (same) { same.x = (same.x * same.seen + spot.x) / (same.seen + 1); same.y = (same.y * same.seen + spot.y) / (same.seen + 1); same.size = (same.size * same.seen + spot.size) / (same.seen + 1); same.seen++; } else spots.push(spot);
    }
  }
  return spots.sort((a, b) => b.seen - a.seen).slice(0, 8);
}

/** Puts right what the camera got wrong. Returns null when too much is missing. */
function repair(block: Uint8Array, extra: number) {
  const syndromes = new Uint8Array(extra); let wrong = false;
  for (let i = 0; i < extra; i++) { let sum = 0; for (const byte of block) sum = GF.mul(sum, GF.exp(i)) ^ byte; syndromes[i] = sum; if (sum) wrong = true; }
  if (!wrong) return block;
  let sigma = [1], old = [1];
  for (let i = 0; i < extra; i++) {
    old.push(0); let delta = syndromes[i]!;
    for (let j = 1; j < sigma.length; j++) delta ^= GF.mul(sigma[sigma.length - 1 - j]!, syndromes[i - j]!);
    if (!delta) continue;
    if (old.length > sigma.length) { const next = old.map((v) => GF.mul(v, delta)); old = sigma.map((v) => GF.mul(v, GF.exp(255 - GF.log(delta)))); sigma = next; }
    const gap = sigma.length - old.length; sigma = sigma.map((v, i) => i >= gap ? v ^ GF.mul(old[i - gap]!, delta) : v);
  }
  while (sigma.length && !sigma[0]) sigma.shift();
  const errors = sigma.length - 1; if (errors * 2 > extra) return null;
  const at: number[] = []; const value = (poly: number[], x: number) => poly.reduce((sum, v) => GF.mul(sum, x) ^ v, 0);
  for (let i = 0; i < block.length; i++) if (!value(sigma, GF.exp((255 - i) % 255))) at.push(i);
  if (at.length !== errors) return null;
  const low = [...sigma].reverse(); const omega = new Array(extra).fill(0) as number[];
  for (let i = 0; i < extra; i++) for (let j = 0; j <= i && j < low.length; j++) omega[i]! ^= GF.mul(low[j]!, syndromes[i - j]!);
  const fixed = Uint8Array.from(block);
  for (const i of at) {
    const inverse = GF.exp((255 - i) % 255); let top = 0, below = 0;
    for (let k = omega.length - 1; k >= 0; k--) top = GF.mul(top, inverse) ^ omega[k]!;
    for (let k = low.length - 1; k >= 1; k--) { below = GF.mul(below, inverse) ^ (k & 1 ? low[k]! : 0); }
    if (!below) return null;
    fixed[block.length - 1 - i]! ^= GF.mul(GF.mul(GF.exp(i), top), GF.exp(255 - GF.log(below)));
  }
  for (let i = 0; i < extra; i++) { let sum = 0; for (const byte of fixed) sum = GF.mul(sum, GF.exp(i)) ^ byte; if (sum) return null; }
  return fixed;
}

const masks = [(i: number, j: number) => (i + j) % 2, (i: number) => i % 2, (_: number, j: number) => j % 3, (i: number, j: number) => (i + j) % 3, (i: number, j: number) => (Math.floor(i / 2) + Math.floor(j / 3)) % 2, (i: number, j: number) => ((i * j) % 2) + ((i * j) % 3), (i: number, j: number) => (((i * j) % 2) + ((i * j) % 3)) % 2, (i: number, j: number) => (((i * j) % 3) + ((i + j) % 2)) % 2];
const levels = [Level.M, Level.L, Level.H, Level.Q];

function read(get: (row: number, col: number) => number, size: number): string | null {
  const version = (size - 17) / 4; let bits = 0;
  for (let i = 0; i < 15; i++) bits |= get(i < 6 ? i : i < 8 ? i + 1 : size - 15 + i, 8) << i;
  let best = { off: 4, level: 0, mask: 0 };
  for (let level = 0; level < 4; level++) for (let mask = 0; mask < 8; mask++) { let x = Format.getEncodedBits(levels[level], mask) ^ bits, off = 0; while (x) { off += x & 1; x >>>= 1; } if (off < best.off) best = { off, level, mask }; }
  if (best.off > 3) return null;
  const level = levels[best.level]; const masked = masks[best.mask]!; const marks: [number, number][] = Align.getPositions(version);
  const fixed = (r: number, c: number) => (r < 9 && c < 9) || (r < 9 && c >= size - 8) || (r >= size - 8 && c < 9) || r === 6 || c === 6 || marks.some(([a, b]) => Math.abs(a - r) < 3 && Math.abs(b - c) < 3) || (version > 6 && ((r < 6 && c >= size - 11) || (c < 6 && r >= size - 11)));
  const total = Utils.getSymbolTotalCodewords(version) as number; const words = new Uint8Array(total); let n = 0, up = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let i = 0; i < size; i++) { const row = up ? size - 1 - i : i; for (let c = 0; c < 2; c++) { if (fixed(row, col - c) || n >= total * 8) continue; const bit = get(row, col - c) ^ (masked(row, col - c) === 0 ? 1 : 0); words[n >> 3]! |= bit << (7 - (n & 7)); n++; } }
    up = !up;
  }
  const extras = Blocks.getTotalCodewordsCount(version, level) as number, count = Blocks.getBlocksCount(version, level) as number;
  const data = total - extras, short = Math.floor(data / count), long = data % count, extra = extras / count; let at = 0;
  const blocks = Array.from({ length: count }, (_, i) => new Uint8Array(short + (i >= count - long ? 1 : 0) + extra));
  for (let i = 0; i <= short; i++) for (const block of blocks) if (i < block.length - extra) block[i] = words[at++]!;
  for (let i = 0; i < extra; i++) for (const block of blocks) block[block.length - extra + i] = words[at++]!;
  const stream: number[] = [];
  for (const block of blocks) { const good = repair(block, extra); if (!good) return null; stream.push(...good.subarray(0, good.length - extra)); }
  let bit = 0; const take = (len: number) => { let v = 0; for (let i = 0; i < len; i++, bit++) v = v * 2 + ((stream[bit >> 3]! >> (7 - (bit & 7))) & 1); return v; };
  const group = version < 10 ? 0 : version < 27 ? 1 : 2; const bytes: number[] = []; const put = (text: string) => { for (const c of text) bytes.push(c.charCodeAt(0)); };
  const letters = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
  while (stream.length * 8 - bit >= 4) {
    const mode = take(4); if (!mode) break;
    if (mode === 1) { let left = take([10, 12, 14][group]!); while (left > 0) { const some = Math.min(3, left); put(String(take([0, 4, 7, 10][some]!)).padStart(some, "0")); left -= some; } }
    else if (mode === 2) { let left = take([9, 11, 13][group]!); while (left > 0) { if (left > 1) { const v = take(11); put(letters[Math.floor(v / 45)]! + letters[v % 45]!); left -= 2; } else { put(letters[take(6)]!); left--; } } }
    else if (mode === 4) { const len = take([8, 16, 16][group]!); for (let i = 0; i < len; i++) bytes.push(take(8)); }
    else return null;
  }
  return new TextDecoder().decode(Uint8Array.from(bytes));
}

export function scan(picture: ImageData): Found | null {
  const { width: w, height: h } = picture; const bit = dark(picture.data, w, h); const spots = corners(bit, w, h);
  for (let a = 0; a < spots.length; a++) for (let b = a + 1; b < spots.length; b++) for (let c = b + 1; c < spots.length; c++) {
    const three = [spots[a]!, spots[b]!, spots[c]!]; const big = Math.max(...three.map((s) => s.size)), small = Math.min(...three.map((s) => s.size)); if (big > small * 1.5) continue;
    for (let i = 0; i < 3; i++) {
      const o = three[i]!; let p = three[(i + 1) % 3]!, q = three[(i + 2) % 3]!; const d1 = Math.hypot(p.x - o.x, p.y - o.y), d2 = Math.hypot(q.x - o.x, q.y - o.y);
      const dot = ((p.x - o.x) * (q.x - o.x) + (p.y - o.y) * (q.y - o.y)) / (d1 * d2); if (Math.abs(dot) > 0.3 || d1 > d2 * 1.3 || d2 > d1 * 1.3) continue;
      if ((p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x) < 0) [p, q] = [q, p];
      const turn = Math.atan2(p.y - o.y, p.x - o.x); const straight = Math.max(Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn)));
      const guess = Math.round(((d1 + d2) / 2 / (o.size + p.size + q.size) * 3 / straight + 7 - 17) / 4);
      for (const version of [guess, guess + 1, guess - 1, guess + 2, guess - 2]) {
        if (version < 1 || version > 20) continue; const size = version * 4 + 17, span = size - 7;
        const spot = (row: number, col: number) => { const u = (col + 0.5 - 3.5) / span, v = (row + 0.5 - 3.5) / span; return { x: o.x + (p.x - o.x) * u + (q.x - o.x) * v, y: o.y + (p.y - o.y) * u + (q.y - o.y) * v }; };
        const get = (row: number, col: number) => { const at = spot(row, col); const x = Math.floor(at.x), y = Math.floor(at.y); return x < 0 || y < 0 || x >= w || y >= h ? 0 : bit[y * w + x]!; };
        let beat = 0; for (let k = 8; k < size - 8; k++) { if (get(6, k) === (k % 2 ? 0 : 1)) beat++; if (get(k, 6) === (k % 2 ? 0 : 1)) beat++; }
        if (beat < (size - 16) * 2 * 0.8) continue;
        const text = read(get, size); if (text !== null) return { text, corners: [spot(-0.5, -0.5), spot(-0.5, size - 0.5), spot(size - 0.5, size - 0.5), spot(size - 0.5, -0.5)] };
      }
    }
  }
  return null;
}
