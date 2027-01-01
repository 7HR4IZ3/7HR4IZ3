import { expect, test } from "vitest";
import { extremes } from "../src/extremes";

const moonOnly = {
  name: "Moon only",
  datum: 2,
  waves: [{ name: "M2", amplitude: 1, speed: 28.984, phase: 0 }],
};

test("one wave turns four times a day", () => {
  const from = new Date("2026-03-01T00:30:00Z");
  const to = new Date("2026-03-02T01:00:00Z");
  const turns = extremes(moonOnly, from, to);

  expect(turns.map((t) => t.kind)).toEqual(["low", "high", "low", "high"]);
});

test("the turn isn't rounded to a step", () => {
  const from = new Date("2026-03-01T01:00:00Z");
  const to = new Date("2026-03-01T12:00:00Z");
  const fine = extremes(moonOnly, from, to, 60_000);
  const rough = extremes(moonOnly, from, to, 30 * 60_000);

  const apart = Math.abs(fine[0]!.at.getTime() - rough[0]!.at.getTime());
  expect(apart).toBeLessThan(5_000);
});
