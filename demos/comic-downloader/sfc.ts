/** bun demos/comic-downloader/sfc.ts : turns the app's .vue files into plain modules in made/, doing the part of Vue's own compiler that they need (script setup, defineModel, defineProps, defineEmits, scoped styles, v-bind in styles). */
import { parse, type Node } from "acorn";
import postcss from "postcss";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname } from "node:path";
const here = import.meta.dir, from = `${here}/project`, to = `${here}/made`;
const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => f.isDirectory() ? files(`${d}/${f.name}`) : f.name.endsWith(".vue") ? [`${d}/${f.name}`] : []);
type Any = Node & Record<string, any>;
const names = (p: Any): string[] => p.type === "Identifier" ? [p.name] : p.type === "ObjectPattern" ? p.properties.flatMap((x: Any) => names(x.value ?? x.argument)) : p.type === "ArrayPattern" ? p.elements.flatMap((x: Any) => x ? names(x) : []) : [];
rmSync(to, { recursive: true, force: true }); let styles = "", count = 0;
for (const file of files(from)) {
  const text = readFileSync(file, "utf8").replace(/\r/g, "").replaceAll("$bookmark", "toggleBookmark"), id = `v-${++count}`, name = basename(file, ".vue"), lines: string[] = [], shown: string[] = [], vues: string[] = [], seen = new Set<string>(), binds: string[] = [];
  const template = text.match(/^<template>([\s\S]*?)^<\/template>/m)![1];
  let base = "{}", setup = "", props: string[] = [], emits: string[] = [], isSetup = false;
  for (const [, tag, body] of text.matchAll(/^<script([^>]*)>([\s\S]*?)^<\/script>/gm)) {
    const tree = parse(body, { ecmaVersion: "latest", sourceType: "module" }) as Any, own = tag.includes("setup"); let rest = "";
    for (const n of tree.body as Any[]) {
      const code = body.slice(n.start, n.end);
      if (n.type === "ImportDeclaration") { const key = n.specifiers.map((s: Any) => s.local.name).join(); if (seen.has(key)) continue; seen.add(key); lines.push(code.replace(/\s+/g, " ")); for (const s of n.specifiers) { if (n.source.value.endsWith(".vue")) vues.push(s.local.name); else if (own) shown.push(s.local.name); } continue; }
      if (n.type === "ExportDefaultDeclaration") { base = body.slice(n.declaration.start, n.declaration.end); continue; }
      if (!own) { lines.push(code); continue; }
      const call = n.type === "VariableDeclaration" && n.declarations[0].init?.callee?.name;
      if (call === "defineProps") { const list = JSON.parse(body.slice(n.declarations[0].init.arguments[0].start, n.declarations[0].init.arguments[0].end).replace(/'/g, '"')); props.push(...list); rest += `${code.replace(/defineProps\([^)]*\)/, "__props")}\n`; continue; }
      if (call === "defineEmits") { emits.push(...JSON.parse(body.slice(n.declarations[0].init.arguments[0].start, n.declarations[0].init.arguments[0].end).replace(/'/g, '"'))); rest += "const emit = __ctx.emit;\n"; shown.push("emit"); continue; }
      if (call === "defineModel") { const model = n.declarations[0].init.arguments[0]?.value ?? "modelValue"; props.push(model); emits.push(`update:${model}`); rest += `const ${n.declarations[0].id.name} = __useModel(__props, ${JSON.stringify(model)});\n`; shown.push(n.declarations[0].id.name); continue; }
      if (n.type === "VariableDeclaration") shown.push(...n.declarations.flatMap((d: Any) => names(d.id))); else if (n.type === "FunctionDeclaration") shown.push(n.id.name);
      rest += `${code}\n`;
    }
    if (own) { isSetup = true; setup = rest; }
  }
  for (const [, tag, css] of text.matchAll(/^<style([^>]*)>([\s\S]*?)^<\/style>/gm)) {
    const root = postcss.parse(css.replace(/v-bind\(([^)]*)\)/g, (_, e) => { binds.push(e.trim()); return `var(--${id}-${binds.length})`; }).replace(/^\s*\/\/.*$/gm, ""));
    if (tag.includes("scoped")) root.walkRules((r) => { r.selectors = r.selectors.map((s) => `${s}[${id}]`); }); styles += `${root.toString()}\n`;
  }
  const out = `${to}${file.slice(from.length)}.js`; mkdirSync(dirname(out), { recursive: true });
  const taken = new Set(props.filter((p) => !shown.includes(p)));
  const code = `${lines.join("\n").replace(/(["'])(\.[^"']*)\.vue\1/g, '"$2.vue.js"').replace(/(["'])(\.\.?\/[^"']*?)(\.ts)?\1/g, (all, _q, path, ts) => path.endsWith(".vue.js") ? all : `"${"../".repeat(file.slice(from.length + 1).split("/").length)}project/${new URL(path + (ts ?? ""), `file:///${file.slice(from.length + 1)}`).pathname.slice(1)}"`)}
import { useModel as __useModel, bindStyles as __bind } from "vue";
const __base = ${base};
export default { ...__base, name: ${JSON.stringify(name)}, __scopeId: ${JSON.stringify(id)}, components: { ...(__base.components || {}), ${[...new Set(vues)].join(", ")} },
  mixins: [__bind(${JSON.stringify(Object.fromEntries(binds.map((e, i) => [`--${id}-${i + 1}`, e])))})],
  template: ${JSON.stringify(template.replace(/\n\s+/g, " "))},${isSetup ? `
  props: ${JSON.stringify(props)}, emits: ${JSON.stringify(emits)},
  setup(__props, __ctx) {
${setup}
    return { ${[...new Set(shown)].filter((s) => !taken.has(s) && !/^(defineModel)$/.test(s)).join(", ")} };
  },` : ""}
};
`;
  writeFileSync(out, code);
}
const routes = readFileSync(`${from}/router/index.ts`, "utf8").replace(/\.vue"/g, '.vue.js"'); writeFileSync(`${to}/router/index.ts`, routes);
const tidy = `${readFileSync(`${here}/look.css`, "utf8")}\n/* the app's own */\n${readFileSync(`${from}/css/style.css`, "utf8")}\n${styles}\n${readFileSync(`${here}/frame.css`, "utf8")}`;
writeFileSync(`${here}/../../public/demos/comic-downloader/style.css`, tidy.replace(/\n\s*/g, "\n").replace(/\n+/g, "\n"));
