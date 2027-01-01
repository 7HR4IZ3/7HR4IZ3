import { describe, expect, it } from "vitest";
import { Temper } from "@/stage/temper";

describe("temper", () => {
  it("builds with every poke and settles when left alone", () => {
    const one = new Temper();
    expect([0, 0.5, 1, 1.5].map((at) => one.poke(at))).toEqual([1, 2, 3, 4]);
    expect(one.level(5)).toBe(4);
    expect(one.level(12)).toBeLessThan(3);
    expect(one.level(60)).toBe(0);
    expect(one.poke(60)).toBe(1);
  });
  it("never does the same thing twice running", () => {
    const one = new Temper();
    let before = "";
    for (let index = 0; index < 40; index += 1) { const now = one.vary(["a", "b", "c"], (index * 0.37) % 1); expect(now).not.toBe(before); before = now; }
  });
});
