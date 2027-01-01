import { describe, expect, it } from "vitest";
import { ROOM, newRoom } from "@/remote/link";
import { qrModules } from "@/remote/qr";
import { turned } from "@/remote/tilt";

describe("the phone remote", () => {
  it("names rooms that are hard to guess and easy to type", () => {
    const rooms = new Set(Array.from({ length: 200 }, newRoom));
    expect(rooms.size).toBe(200);
    rooms.forEach((room) => expect(room).toMatch(ROOM));
  });

  it("draws a QR code big enough for the address", () => {
    expect(qrModules("hi")).toHaveLength(21);
    const rows = qrModules("https://thraize.vercel.app/remote/abcdefghjk");
    expect(rows).toHaveLength(33);
    // The three finder squares.
    for (const [x, y] of [[0, 0], [26, 0], [0, 26]]) expect(rows[y].slice(x, x + 7)).toEqual(new Array(7).fill(true));
    expect(() => qrModules("x".repeat(200))).toThrow();
  });

  it("turns the page the way the phone turns", () => {
    const base: [number, number, number] = [30, 45, 0];
    expect(turned(base, base)).toEqual({ x: expect.closeTo(0), y: expect.closeTo(0) });
    // Tipping the top of the phone toward you tips the page back.
    expect(turned(base, [30, 65, 0]).x).toBeCloseTo(-20);
    expect(turned(base, [30, 25, 0]).x).toBeCloseTo(20);
    const flat: [number, number, number] = [0, 0, 0];
    expect(turned(flat, [0, 0, 25]).y).toBeCloseTo(25);
  });
});
