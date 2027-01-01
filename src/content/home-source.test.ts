import { describe, expect, it } from "vitest";
import { homeSource, hourFor, paceFor, readSource } from "@/content/home-source";

describe("the home page's own code", () => {
  it("reads back without a problem, in the page's usual order", () => {
    const { blocks, problem } = readSource(homeSource);
    expect(problem).toBeNull();
    expect(blocks.map((block) => block.id)).toEqual(["light", "crew", "headline", "record", "kaizen-code", "snapshot", "vrmac", "motion-cues", "opencode-annotate", "acode-beyond-android", "experience", "lab", "about", "contact"]);
  });
  it("reports a line it can't read and keeps the rest", () => {
    const home = readSource(homeSource.replace('app="VRMac"', 'app="Nope"').replace("<Record />", "<Record"));
    expect(home.problem?.line).toBe(4);
    expect(home.blocks.map((block) => block.id)).not.toContain("vrmac");
    expect(home.blocks).toHaveLength(12);
  });
  it("treats what a visitor types as text, never as markup", () => {
    expect(readSource("<Headline><img src=x onerror=alert(1)></Headline>").blocks).toHaveLength(0);
    expect(readSource("<script>alert(1)</script>").problem).not.toBeNull();
  });
  it("understands times and how fast the crew goes", () => {
    expect(hourFor("sunset")).toBeGreaterThan(17);
    expect(hourFor("now")).toBeNull();
    expect(paceFor("now")).toBeNull();
    expect(paceFor("busy")).toBe("busy");
  });
});
