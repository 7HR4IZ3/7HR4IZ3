import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { featuredProjects, projects } from "@/content/projects";

describe("project content", () => {
  it("uses unique, URL-safe slugs", () => {
    const slugs = projects.map((project) => project.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });

  it("puts the newest and best work first", () => {
    expect(featuredProjects.map((project) => project.slug)).toEqual(["macland", "kaizen-code", "hoot", "openhub", "transferly", "motion-cues", "whot-arena"]);
    expect(featuredProjects.map((project) => project.featuredOrder)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("only shows pictures that exist, with their real shape and a description", async () => {
    const seen = projects.flatMap((project) => [project.media, ...(project.gallery ?? [])]).filter((media) => !!media);
    expect(seen.length).toBeGreaterThan(20);
    for (const media of seen) {
      expect(media.approved).toBe(true);
      expect(existsSync(join(process.cwd(), "public", media.src)), media.src).toBe(true);
      expect(media.alt.length).toBeGreaterThan(20);
      expect(media.width).toBeGreaterThan(0);
      expect(media.height).toBeGreaterThan(0);
    }
  });

  it("gives every project one plain line and no code link when the code is private", () => {
    for (const project of projects) {
      expect(project.line.length).toBeGreaterThan(8);
      if (project.privateCode) expect(project.links.some((link) => link.href.includes("github.com"))).toBe(false);
    }
  });

  it("requires complete case-study content", () => {
    for (const project of projects) {
      expect(project.title.length).toBeGreaterThan(1);
      expect(project.premise.length).toBeGreaterThan(20);
      expect(project.summary.length).toBeGreaterThan(20);
      expect(project.challenge.length).toBeGreaterThan(20);
      expect(project.intervention.length).toBeGreaterThan(20);
      expect(project.decision.length).toBeGreaterThan(20);
      expect(project.lessons.length).toBeGreaterThan(20);
      expect(project.proof.length).toBeGreaterThanOrEqual(3);
      expect(project.domains.length).toBeGreaterThan(0);
      expect(project.ownership.length).toBeGreaterThan(2);
      expect(project.maturity.length).toBeGreaterThan(4);
    }
  });

  it("does not expose source links for limited work", () => {
    for (const project of projects.filter((project) => project.visibility === "limited")) expect(project.links).toEqual([]);
  });

  it("uses secure external URLs", () => {
    for (const link of projects.flatMap((project) => project.links)) {
      expect(link.href).toMatch(/^https:\/\//);
    }
  });
});
