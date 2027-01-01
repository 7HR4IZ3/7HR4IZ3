/**
 * How someone takes being bothered. Every poke adds to it, and it cools on its
 * own once they are left alone, so nobody stays cross for long.
 */
export class Temper {
  private heat = 0;
  private at = 0;
  private last = "";
  constructor(private patience = 4, private cooling = 0.3) {}
  level(now: number) { return Math.max(0, this.heat - Math.max(0, now - this.at - this.patience) * this.cooling); }
  poke(now: number) { this.heat = Math.floor(this.level(now)) + 1; this.at = now; return this.heat; }
  /** After the worst of it, start again from here. */
  settle(now: number, to = 0) { this.heat = to; this.at = now; }
  /** One of a few, never the same twice running. */
  vary<T extends string>(list: readonly T[], roll = Math.random()): T {
    const fresh = list.length > 1 ? list.filter((one) => one !== this.last) : list;
    const one = fresh[Math.min(fresh.length - 1, Math.floor(roll * fresh.length))];
    this.last = one;
    return one;
  }
}
