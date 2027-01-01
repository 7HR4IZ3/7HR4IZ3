import { readFileSync } from "node:fs";
import { join } from "node:path";

/** What in a demo is the real thing and what isn't. Read while the site is built, never in the browser. */
export type DemoNotes = { line: string; real: string; standIn: string; madeUp: string };
export function demoNotes(slug: string): DemoNotes {
  const { line, real, standIn, madeUp } = JSON.parse(readFileSync(join(process.cwd(), "public", "demos", slug, "demo.json"), "utf8"));
  return { line, real, standIn, madeUp };
}
