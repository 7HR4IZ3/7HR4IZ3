/** Bundles an app that runs Acode's source: its "@/" names, its .hbs views as text, its .scss left out (pack.ts reads those), its libraries answered by shims. */
import { existsSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
const here = import.meta.dir, project = `${here}/project`;
const shims = new Set(readdirSync(`${here}/shims`).map((one) => one.replace(".ts", "")));
const named: Record<string, string> = { "html-tag-js/ref": "shims/ref.ts", "html-tag-js/dist/polyfill": "shims/none.ts", "@ungap/custom-elements": "shims/none.ts", "core-js/stable": "shims/none.ts", "@deadlyjack/ajax": "shims/ajax.ts", "@capacitor/app": "phone.ts", "@capacitor/device": "phone.ts", "@capacitor/filesystem": "disk.ts", "react/jsx-runtime": "shims/jsx.ts", "react/jsx-dev-runtime": "shims/jsx.ts", "@/lib/startAd": "shims/none.ts", "@/plugins/browser": "project/plugins/browser/index.js" };
const file = (path: string) => [path, `${path}.js`, `${path}/index.js`, `${path}.txt`].find((one) => existsSync(one) && (one !== path || /\.\w+$/.test(path)));
export async function bundle(entry: string, extra: Record<string, string> = {}, minify = true) {
  const all = { ...named, ...extra };
  const made = await Bun.build({ entrypoints: [entry], target: "browser", format: "iife", minify, define: { "process.env.NODE_ENV": '"production"' }, loader: { ".txt": "text" },
    plugins: [{ name: "acode", setup(build) {
      /* The project's own build turns const into var (babel's block scoping), and this page leans on that. */
      build.onLoad({ filter: /themeSetting\.js$/ }, async ({ path }) => ({ contents: (await Bun.file(path).text()).replace(/const (check|star) =/g, "var $1 ="), loader: "jsx" }));
      build.onResolve({ filter: /.*/ }, ({ path, importer }) => {
      if (/\.scss$|views\/console\.hbs$/.test(path)) return { path: `${here}/shims/none.ts` }; if (all[path]) return { path: resolve(here, all[path]) }; if (shims.has(path)) return { path: `${here}/shims/${path}.ts` };
      if (/^\.\.\/lang\//.test(path)) { const own = `${project}/${path.slice(3)}`; return { path: existsSync(own) ? own : `${project}/lang/en-us.json` }; }
      const at = path.startsWith("@/") ? `${project}/${path.slice(2)}` : path.startsWith(".") && importer.startsWith(project) ? resolve(dirname(importer), path) : /^(components|lib|dialogs|pages|settings|fileSystem)(\/|$)/.test(path) && importer.startsWith(project) ? `${project}/${path}` : ""; const hit = at && file(at); return hit ? { path: hit } : undefined; }); } }] });
  if (!made.success) { console.error(made.logs.slice(0, 20)); process.exit(1); } return made.outputs[0].text();
}
/** Ace's files, each module once: the packaged modes repeat the ones they build on. */
export async function ace(folder: string, names: string[]) { const seen = new Set<string>(); let out = ""; for (const name of names) { const source = await Bun.file(`${folder}/${name}.js`).text(); if (name === "ace") { for (const [, id] of source.matchAll(/define\(\s*"(ace\/[^"]+)"/g)) seen.add(id); out += `${source};\n`; continue; } for (const part of source.split(/(?=(?:^|[;,\s])(?:ace\.)?define\(\s*"ace\/)/)) { const id = part.match(/define\(\s*"(ace\/[^"]+)"/)?.[1]; if (!id || seen.has(id)) continue; seen.add(id); const end = part.search(/[;\s]*\(function\(\)\s*{\s*(?:ace\.)?require\(\[/); out += `${(end > 0 ? part.slice(0, end) : part).replace(/^[;,\s]+/, "").replace(/[;,\s]+$/, "")};\n`; } } return out; }
