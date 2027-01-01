/**
 * bun demos/list.ts
 * Writes src/content/demos.json, the short list the site's own code carries, from every public/demos/<slug>/demo.json.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const out: Record<string, { kind: string; shape: string }> = {};
for (const slug of readdirSync(join(root, "public/demos")).sort()) {
  const file = join(root, "public/demos", slug, "demo.json");
  if (!existsSync(file)) continue;
  const { kind, shape } = JSON.parse(readFileSync(file, "utf8"));
  out[slug] = { kind, shape };
}
writeFileSync(join(root, "src/content/demos.json"), `${JSON.stringify(out, null, 2)}\n`);
console.log(Object.keys(out).length, "demos");
