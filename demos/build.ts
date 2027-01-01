/** bun demos/build.ts [name ...] : bundles demos/<name>/main.ts into public/demos/<name>/app.js. A demo can list stand-ins for modules in demos/<name>/stand-ins.ts. */
import { existsSync, readdirSync, statSync } from "node:fs";
import { resolve } from "node:path";
const here = import.meta.dir;
const names = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(here).filter((name) => existsSync(`${here}/${name}/main.ts`) || existsSync(`${here}/${name}/main.tsx`));
for (const name of names) {
  const from = `${here}/${name}`;
  const standIns: Record<string, string> = existsSync(`${from}/stand-ins.ts`) ? (await import(`${from}/stand-ins.ts`)).default : {};
  const made = await Bun.build({
    entrypoints: [existsSync(`${from}/main.tsx`) ? `${from}/main.tsx` : `${from}/main.ts`], target: "browser", format: "iife", minify: true, banner: 'var process=globalThis.process||{env:{},stdin:{isTTY:true},stdout:{isTTY:true},platform:"linux"};', naming: "app.js", outdir: resolve(here, `../public/demos/${name}`), define: { "process.env.NODE_ENV": '"production"' },
    plugins: [{ name: "stand-ins", setup(build) { build.onResolve({ filter: /.*/ }, ({ path }) => { const hit = Object.keys(standIns).find((one) => path === one || (one.startsWith("*") && path.endsWith(one.slice(1)))); return hit ? { path: resolve(from, standIns[hit]) } : undefined; }); } }],
  });
  if (!made.success) { console.error(name, made.logs); process.exitCode = 1; } else console.log(name, `${Math.round(statSync(resolve(here, `../public/demos/${name}/app.js`)).size / 1024)} KB`);
}
