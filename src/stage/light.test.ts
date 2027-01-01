import { describe, expect, it } from "vitest";
import { commitsByHour } from "@/content/commits";
import { phaseAt } from "@/stage/engine";
import { lightAt, lightVariables } from "@/stage/light";

const shine = (hex: string) => {
  const parts = /^#/.test(hex) ? [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) : (hex.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
  const [r, g, b] = parts.map((value) => { const part = value / 255; return part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => { const [x, y] = [shine(a), shine(b)].sort((one, two) => two - one); return (x + 0.05) / (y + 0.05); };

describe("the light of the day", () => {
  it("keeps words readable at every quarter of an hour", () => {
    for (let hour = 0; hour < 24; hour += 0.25) {
      const values = lightVariables(lightAt(hour));
      for (const paper of ["--stage", "--record", "--bone", "--putty", "--card", "--head"]) {
        expect(contrast(values["--ink"], values[paper]), `ink on ${paper} at ${hour}`).toBeGreaterThan(7);
        for (const small of ["--ink-soft", "--ink-dim", "--spot"]) expect(contrast(values[small], values[paper]), `${small} on ${paper} at ${hour}`).toBeGreaterThan(4.5);
        expect(contrast(values["--ink-soft"], values[paper]), `soft ink on ${paper} at ${hour}`).toBeGreaterThan(4.5);
      }
    }
  });
  it("has a job for the crew at every hour", () => {
    for (let hour = 0; hour < 24; hour += 1) expect(phaseAt(hour)[1].length).toBeGreaterThan(5);
  });
  it("counts the same year of commits everywhere", () => {
    expect(commitsByHour).toHaveLength(24);
    expect(commitsByHour.reduce((sum, [count]) => sum + count, 0)).toBe(451);
  });
});
