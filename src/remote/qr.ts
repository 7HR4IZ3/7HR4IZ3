/**
 * A small QR code maker: bytes only, error correction level M, versions 1 to 8.
 * That is room for 152 characters, which is plenty for one address.
 */
const EC_WORDS = [10, 16, 26, 18, 24, 16, 18, 22];
const BLOCKS = [1, 1, 1, 2, 2, 4, 4, 4];
const TOTAL = [26, 44, 70, 100, 134, 172, 196, 242];
const ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42]];

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let index = 0, value = 1; index < 255; index += 1) { EXP[index] = value; LOG[value] = index; value = (value << 1) ^ (value & 128 ? 0x11d : 0); }
for (let index = 255; index < 512; index += 1) EXP[index] = EXP[index - 255];
const times = (a: number, b: number) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function remainder(data: number[], degree: number) {
  let divisor = [1];
  for (let index = 0; index < degree; index += 1) {
    const next = new Array<number>(divisor.length + 1).fill(0);
    divisor.forEach((value, at) => { next[at] ^= value; next[at + 1] ^= times(value, EXP[index]); });
    divisor = next;
  }
  const work = [...data, ...new Array<number>(degree).fill(0)];
  for (let index = 0; index < data.length; index += 1) {
    const lead = work[index];
    if (lead) divisor.forEach((value, at) => { work[index + at] ^= times(value, lead); });
  }
  return work.slice(data.length);
}

/** The code as rows of dark and light. */
export function qrModules(text: string): boolean[][] {
  const bytes = [...new TextEncoder().encode(text)];
  const version = TOTAL.findIndex((total, index) => total - EC_WORDS[index] * BLOCKS[index] >= bytes.length + 2) + 1;
  if (!version) throw new Error("Too long for a QR code");
  const at = version - 1;
  const room = TOTAL[at] - EC_WORDS[at] * BLOCKS[at];
  const bits: number[] = [];
  const add = (value: number, count: number) => { for (let bit = count - 1; bit >= 0; bit -= 1) bits.push((value >> bit) & 1); };
  add(4, 4); add(bytes.length, 8); bytes.forEach((byte) => add(byte, 8));
  add(0, Math.min(4, room * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const words: number[] = [];
  for (let index = 0; index < bits.length; index += 8) words.push(parseInt(bits.slice(index, index + 8).join(""), 2));
  for (let pad = 0xec; words.length < room; pad ^= 0xec ^ 0x11) words.push(pad);

  const short = Math.floor(room / BLOCKS[at]);
  const long = room % BLOCKS[at];
  const data: number[][] = [];
  for (let index = 0, start = 0; index < BLOCKS[at]; index += 1) { const size = short + (index >= BLOCKS[at] - long ? 1 : 0); data.push(words.slice(start, start + size)); start += size; }
  const extra = data.map((block) => remainder(block, EC_WORDS[at]));
  const stream: number[] = [];
  for (let index = 0; index <= short; index += 1) data.forEach((block) => { if (index < block.length) stream.push(block[index]); });
  for (let index = 0; index < EC_WORDS[at]; index += 1) extra.forEach((block) => stream.push(block[index]));

  const size = 17 + version * 4;
  const dark = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const fixed = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const set = (x: number, y: number, on: boolean) => { if (x >= 0 && y >= 0 && x < size && y < size) { dark[y][x] = on; fixed[y][x] = true; } };
  for (let index = 0; index < size; index += 1) { set(6, index, index % 2 === 0); set(index, 6, index % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let y = -4; y <= 4; y += 1) for (let x = -4; x <= 4; x += 1) { const far = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, far !== 2 && far !== 4); }
  const spots = ALIGN[at];
  spots.forEach((cy, row) => spots.forEach((cx, column) => {
    if ((!row && !column) || (!row && column === spots.length - 1) || (row === spots.length - 1 && !column)) return;
    for (let y = -2; y <= 2; y += 1) for (let x = -2; x <= 2; x += 1) set(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  }));
  const format = (mask: number) => {
    const value = mask; // level M is 00
    let rest = value;
    for (let index = 0; index < 10; index += 1) rest = (rest << 1) ^ ((rest >> 9) * 0x537);
    const code = ((value << 10) | rest) ^ 0x5412;
    const bit = (index: number) => ((code >> index) & 1) === 1;
    for (let index = 0; index <= 5; index += 1) set(8, index, bit(index));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let index = 9; index < 15; index += 1) set(14 - index, 8, bit(index));
    for (let index = 0; index < 8; index += 1) set(size - 1 - index, 8, bit(index));
    for (let index = 8; index < 15; index += 1) set(8, size - 15 + index, bit(index));
    set(8, size - 8, true);
  };
  format(0);
  if (version >= 7) {
    let rest = version;
    for (let index = 0; index < 12; index += 1) rest = (rest << 1) ^ ((rest >> 11) * 0x1f25);
    const code = (version << 12) | rest;
    for (let index = 0; index < 18; index += 1) { const on = ((code >> index) & 1) === 1; const a = size - 11 + (index % 3); const b = Math.floor(index / 3); set(a, b, on); set(b, a, on); }
  }
  let index = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step += 1) for (let side = 0; side < 2; side += 1) {
      const x = right - side;
      const y = ((right + 1) & 2) === 0 ? size - 1 - step : step;
      if (!fixed[y][x] && index < stream.length * 8) { dark[y][x] = ((stream[index >> 3] >> (7 - (index & 7))) & 1) === 1; index += 1; }
    }
  }
  const masks: ((x: number, y: number) => boolean)[] = [
    (x, y) => (x + y) % 2 === 0, (_, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ];
  const flip = (mask: number) => { for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) if (!fixed[y][x] && masks[mask](x, y)) dark[y][x] = !dark[y][x]; };
  let best = 0;
  let least = Infinity;
  for (let mask = 0; mask < 8; mask += 1) {
    flip(mask); format(mask);
    const cost = penalty(dark);
    if (cost < least) { least = cost; best = mask; }
    flip(mask);
  }
  flip(best); format(best);
  return dark;
}

function penalty(dark: boolean[][]) {
  const size = dark.length;
  let cost = 0;
  let total = 0;
  for (const turned of [false, true]) for (let a = 0; a < size; a += 1) {
    let run = 0;
    let line = "";
    for (let b = 0; b < size; b += 1) {
      const on = turned ? dark[b][a] : dark[a][b];
      run = b && on === (turned ? dark[b - 1][a] : dark[a][b - 1]) ? run + 1 : 1;
      if (run === 5) cost += 3; else if (run > 5) cost += 1;
      line += on ? "1" : "0";
      if (!turned && on) total += 1;
      if (!turned && a && b && on === dark[a - 1][b] && on === dark[a][b - 1] && on === dark[a - 1][b - 1]) cost += 3;
    }
    for (const mark of ["10111010000", "00001011101"]) for (let from = line.indexOf(mark); from >= 0; from = line.indexOf(mark, from + 1)) cost += 40;
  }
  return cost + Math.floor(Math.abs((total / (size * size)) * 20 - 10)) * 10;
}

/** The dark squares as one SVG path, one unit to a square. */
export const qrPath = (text: string) => {
  const rows = qrModules(text);
  return { size: rows.length, path: rows.map((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : "")).join("")).join("") };
};
