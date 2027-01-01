/** bun styles.ts : joins the app's own stylesheets with the demo's few lines into public/demos/whot-arena/style.css, leaving out rules for screens that aren't here. */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
const here = import.meta.dir; const read = (name: string) => readFileSync(`${here}/${name}`, "utf8");
const used = new Set([...readdirSync(`${here}/project/components`).filter((name) => name.endsWith("tsx")).map((name) => read(`project/components/${name}`)), read("main.tsx"), "card-circle card-sm card-md card-lg"].join(" ").match(/[\w-]+/g));
/** Splits a sheet into its top-level rules. */
const rules = (sheet: string) => { const out: [string, string][] = []; let at = 0; while (at < sheet.length) { const open = sheet.indexOf("{", at); if (open < 0) break; let deep = 1; let end = open + 1; while (deep && end < sheet.length) { if (sheet[end] === "{") deep += 1; if (sheet[end] === "}") deep -= 1; end += 1; } out.push([sheet.slice(at, open).trim(), sheet.slice(open + 1, end - 1)]); at = end; } return out; };
const keep = (sheet: string): string => rules(sheet.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@import[^;]+;/g, "")).map(([head, body]) => {
  if (head.startsWith("@media")) { const inner = keep(body); return inner && `${head}{${inner}}`; }
  if (head.startsWith("@")) return `${head}{${body}}`;
  const some = head.split(/,(?![^(]*\))/).filter((one) => (one.match(/\.[a-zA-Z][\w-]*/g) ?? []).every((name) => used.has(name.slice(1))));
  return some.length ? `${some.join(",")}{${body}}` : "";
}).join("");
const sheets = ["globals.css", "refinement.css", "online-game.css"].map((name) => keep(read(`project/components/${name}`))).join("\n");
const sheet = `${read("preflight.css")}${sheets}\n${read("demo.css")}`;
writeFileSync(`${here}/../../public/demos/whot-arena/style.css`, sheet); console.log(Math.round(sheet.length / 1024), "KB");
