import { describe, expect, it } from "vitest";
import { kinds, ofKind, type Kind } from "@/content/kinds";
import { projects } from "@/content/projects";

const all: Kind[] = ["agents", "bridges", "spaces", "people", "tools"];

describe("kinds of project", () => {
  it("covers every project once, and nothing else", () => {
    const listed = all.flatMap(ofKind);
    expect(new Set(listed).size).toBe(listed.length);
    expect([...listed].sort()).toEqual(projects.map((project) => project.slug).sort());
    for (const project of projects) expect(all).toContain(kinds[project.slug]);
  });
  it("gives every kind something to stand beside", () => {
    for (const kind of all) expect(ofKind(kind).length).toBeGreaterThan(0);
  });
});
