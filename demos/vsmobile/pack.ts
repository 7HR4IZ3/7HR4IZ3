/** bun demos/vsmobile/pack.ts <folder with the repos> : makes app.bin: the app, and the Ace editor (from the acode-ionic repo), zipped. main.ts unpacks it. */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { ace } from "../acode-ionic/build-app";
import { zip } from "../acode-ionic/pack";
const here = import.meta.dir, out = resolve(here, "../../public/demos/vsmobile"), made = await Bun.build({ entrypoints: [`${here}/app.ts`], target: "browser", format: "iife", minify: !process.env.PLAIN, plugins: [{ name: "phone", setup(build) { build.onResolve({ filter: /^\.\/web$/ }, () => ({ path: `${here}/phone/capacitor.ts` })); build.onResolve({ filter: /^@capacitor\// }, () => ({ path: `${here}/phone/capacitor.ts` })); } }] });
if (!made.success) { console.error(made.logs); process.exit(1); }
const editor = await ace(`${resolve(process.argv[2])}/acode-ionic/src/assets/js/ace`, ["ace", "ext-language_tools", "ext-searchbox", "mode-javascript", "mode-json", "mode-css", "mode-html"]);
writeFileSync(`${out}/app.bin`, zip(readFileSync(`${here}/demo.css`, "utf8"), `${editor}\n${await made.outputs[0].text()}`)); console.log("app.bin", Math.round(readFileSync(`${out}/app.bin`).length / 1024), "KB");
