import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { demoKind, demos } from "@/content/demos";
import { projects } from "@/content/projects";

const root = join(process.cwd(), "public", "demos");
const built = readdirSync(root).filter((name) => existsSync(join(root, name, "demo.json")));
const files = (dir: string): string[] => readdirSync(dir).flatMap((name) => { const at = join(dir, name); return statSync(at).isDirectory() ? files(at) : [at]; });

describe("the demos", () => {
  it("are all on the site's list, and each belongs to a project", () => {
    expect(Object.keys(demos).sort()).toEqual(built.sort());
    for (const slug of built) expect(projects.some((project) => project.slug === slug), slug).toBe(true);
  });
  it.each(built)("%s says what it is, and keeps to itself", (slug) => {
    const notes = JSON.parse(readFileSync(join(root, slug, "demo.json"), "utf8"));
    expect(Object.keys(demoKind)).toContain(notes.kind);
    expect(demos[slug]).toEqual({ kind: notes.kind, shape: notes.shape });
    for (const key of ["line", "real", "standIn", "madeUp"]) expect(notes[key], key).toBeTruthy();
    expect(notes.reveals, "what a private project gives away is for its owner, not for the site").toBeUndefined();
    const all = files(join(root, slug));
    expect(all.reduce((sum, file) => sum + statSync(file).size, 0)).toBeLessThan(700_000);
    expect(all.map((file) => file.slice(root.length)).filter((file) => /\.(env|pem|key|map)$|creds|auth_info/i.test(file))).toEqual([]);
  });
});
