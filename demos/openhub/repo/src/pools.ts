import { extremes } from "./extremes";
import { height, type Harbour } from "./tides";

export type Window = { from: Date; to: Date; lowest: number };

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

/** The pools show once the sea is below this, in metres. */
export const POOLS = 0.9;

/** When the pools can be reached on a day. */
export function windows(harbour: Harbour, day: Date): Window[] {
  const end = new Date(day.getTime() + DAY);
  return extremes(harbour, day, end)
    .filter((e) => e.kind === "low" && e.height < POOLS)
    .map((low) => ({
      from: edge(harbour, low.at, -1),
      to: edge(harbour, low.at, 1),
      lowest: low.height,
    }));
}

/** Steps away from a low until the sea covers the pools again. */
function edge(harbour: Harbour, low: Date, direction: 1 | -1): Date {
  let t = low.getTime();
  while (height(harbour, new Date(t)) < POOLS) {
    t += direction * MINUTE;
  }
  return new Date(t);
}
