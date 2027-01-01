import { describe, expect, it } from "vitest";
import { shapeOf } from "@/apps/edgepad";

type Point = [number, number];
const along = (...stops: Point[]): Point[] => stops.slice(1).flatMap((to, index) => Array.from({ length: 10 }, (_, step): Point => { const from = stops[index]; return [from[0] + ((to[0] - from[0]) * (step + 1)) / 10, from[1] + ((to[1] - from[1]) * (step + 1)) / 10]; }));

describe("shapes drawn on the Edgepad", () => {
  it("knows a ring", () => expect(shapeOf(Array.from({ length: 30 }, (_, at): Point => [150 + Math.cos(at / 4.7) * 40, 95 + Math.sin(at / 4.7) * 44]))).toBe("ring"));
  it("knows a tick", () => expect(shapeOf(along([110, 90], [130, 115], [175, 55]))).toBe("tick"));
  it("knows a zed", () => expect(shapeOf(along([100, 50], [160, 50], [100, 130], [160, 130]))).toBe("zed"));
  it("leaves a plain line alone", () => { expect(shapeOf(along([80, 90], [200, 95]))).toBeNull(); expect(shapeOf([[1, 1], [2, 2]])).toBeNull(); });
});
