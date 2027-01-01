import { height, type Harbour } from "./tides";

export type Extreme = { kind: "high" | "low"; at: Date; height: number };

const MINUTE = 60 * 1000;

/**
 * Every high and low between two times. Walks the curve in steps and looks
 * at three heights at once: when the middle one stands out, the tide turned.
 */
export function extremes(harbour: Harbour, from: Date, to: Date, step = 10 * MINUTE): Extreme[] {
  const found: Extreme[] = [];
  let before = height(harbour, new Date(from.getTime() - step));
  let here = height(harbour, from);

  for (let t = from.getTime(); t <= to.getTime(); t += step) {
    const after = height(harbour, new Date(t + step));
    const high = here > before && here >= after;
    const low = here < before && here <= after;

    if (high || low) {
      // Three points make a parabola. Its tip is where the water really turned.
      const bend = before - 2 * here + after;
      const shift = (before - after) / (2 * bend);
      const at = new Date(t + shift * step);
      found.push({ kind: high ? "high" : "low", at, height: height(harbour, at) });
    }

    before = here;
    here = after;
  }

  return found;
}
