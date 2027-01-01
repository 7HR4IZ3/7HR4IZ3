import { describe, expect, it } from "vitest";
import { CODE, hourFor, homeSource, projectNamed, readSource, ringOf } from "@/content/home-source";

describe("the editable home page", () => {
  it("reads its own source with nothing left over", () => {
    const { blocks, problem } = readSource(homeSource);
    expect(problem).toBeNull();
    expect(blocks).toHaveLength(homeSource.trim().split("\n").length);
  });
  it("stands the windows on both sides of the code", () => {
    const ring = ringOf(readSource(homeSource).blocks).map((block) => block.id);
    expect(ring.indexOf(CODE)).toBe(4);
    expect(ring).toHaveLength(9);
    expect(ring[3]).toBe("edgepad");
    expect(ring[5]).toBe("macland");
  });
  it("keeps every other line when one can't be read, and says which", () => {
    const { blocks, problem } = readSource(homeSource.replace('<Left app="Hoot" />', '<Left app="Hoot"'));
    expect(problem?.line).toBe(8);
    expect(blocks).toHaveLength(readSource(homeSource).blocks.length - 1);
  });
  it("never loses the editor", () => expect(readSource("").blocks.map((block) => block.id)).toEqual([CODE]));
  it("takes any project by name, twice if asked", () => {
    expect(projectNamed("snapshot")).toBeTruthy();
    expect(readSource('<Left app="Hoot" />\n<Right app="Hoot" />').blocks.map((block) => block.id)).toEqual(["hoot", "hoot-2", CODE]);
  });
  it("reads a time of day as a word or a clock", () => {
    expect(hourFor("now")).toBeNull();
    expect(hourFor("night")).toBe(22);
    expect(hourFor("17:30")).toBe(17.5);
    expect(hourFor("25:00")).toBeNull();
  });
});
