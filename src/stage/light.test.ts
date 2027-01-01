import { describe, expect, it } from "vitest";
import { commitsByHour } from "@/content/commits";
import { lightAt, lightVariables } from "@/stage/light";

const shine = (hex: string) => {
  const parts = /^#/.test(hex) ? [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) : (hex.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
  const [r, g, b] = parts.map((value) => { const part = value / 255; return part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => { const [x, y] = [shine(a), shine(b)].sort((one, two) => two - one); return (x + 0.05) / (y + 0.05); };

describe("the light of the day", () => {
  it("keeps white words readable on the glass at every quarter of an hour", () => {
    for (let hour = 0; hour < 24; hour += 0.25) {
      const values = lightVariables(lightAt(hour));
      const [red, green, blue, alpha] = (values["--glass"].match(/[\d.]+/g) ?? []).map(Number);
      // A cloud by day is the brightest thing that can show through.
      const behind = Number(values["--day"]) > 0.3 ? [255, 255, 255] : (values["--sky-low"].match(/[\d.]+/g) ?? []).map(Number);
      const seen = [red, green, blue].map((value, at) => (value * alpha + behind[at] * (100 - alpha)) / 100);
      expect(contrast("rgb(255 255 255)", `rgb(${seen.join(" ")})`), `glass at ${hour}`).toBeGreaterThan(4.5);
    }
  });
  it("counts the same year of commits everywhere", () => {
    expect(commitsByHour).toHaveLength(24);
    expect(commitsByHour.reduce((sum, [count]) => sum + count, 0)).toBe(451);
  });
});
