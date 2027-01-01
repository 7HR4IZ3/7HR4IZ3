/** bun demos/acode-ionic/pack.ts <acode-ionic checkout> : makes app.bin (Acode's styles and code and the Ace editor it ships, zipped) and the cut fonts. main.ts unpacks app.bin. */
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { ace, bundle } from "./build-app";
import { cut, plain, points } from "./styles";
export const modules = ["ace", "ext-language_tools", "ext-beautify", "ext-code_lens", "ext-emmet", "ext-elastic_tabstops_lite", "ext-hardwrap", "ext-rtl", "ext-spellcheck", "ext-whitespace", "ext-error_marker", "mode-javascript", "mode-css", "mode-html", "mode-json", "mode-markdown"];
export const themes = ["chrome", "cobalt", "dracula", "github", "github_dark", "gruvbox", "merbivore", "monokai", "nord_dark", "one_dark", "solarized_dark", "solarized_light", "terminal", "tomorrow", "tomorrow_night", "twilight", "xcode"];
export const latin = new Set([...Array(95).keys()].map((i) => i + 32).concat([..."…·•–—‘’“”→←↑↓█▀▄░▒▓─│┌┐└┘├┤×°✓○●¬¶"].map((c) => c.codePointAt(0)!)));
export const faces = (list: [string, string][]) => list.map(([name, file]) => `@font-face{font-family:"${name}";src:url(${file}.woff) format("woff");font-display:block}`).join("\n");
/** Acode's own styles made plain, its fonts cut to what is used, its pictures copied. */
export function dress(code: string, res: string, out: string, more = "", logo = `${res}/logo/logo.png`) {
  const here = import.meta.dir, { css, glyphs } = plain(`${code} ${readFileSync(`${here}/browser.ts`, "utf8")}`, [`${res}/icons/style.css`, `${res}/file-icons/style.css`]);
  cut(`${res}/icons/icons.ttf`, "icons", points(css), out); cut(`${res}/file-icons/file-icons.ttf`, "file-icons", points(glyphs[1]), out); cut(`${res}/fonts/RobotoMono.ttf`, "roboto-mono", latin, out);
  copyFileSync(logo, `${out}/logo.png`); copyFileSync(`${res}/tail-spin.svg`, `${out}/tail-spin.svg`); copyFileSync(`${res}/verified.svg`, `${out}/verified.svg`);
  return `${faces([["code-editor-icon", "icons"], ["file-icons", "file-icons"], ["Roboto Mono", "roboto-mono"]])}\n${css.replace(/\b100vh\b/g, "var(--tall)")}\n${readFileSync(`${here}/demo.css`, "utf8")}\n${more}`.replace(/https:\/\/localhost\/__cdvfile_assets__\/www\/res\/(logo\/favicon\.ico|[\w-]+\.svg)/g, (_, file) => (/^(verified|tail-spin)\.svg$/.test(file) ? file : "logo.png"));
}
/** Styles and code in one zipped file: the styles go in first. */
export const zip = (css: string, code: string) => Bun.gzipSync(new TextEncoder().encode(`{const s=document.createElement("style");s.textContent=${JSON.stringify(css)};document.head.append(s)}\n${code}`), { level: 9 });
if (import.meta.main) {
  const repo = resolve(process.argv[2]), here = import.meta.dir, out = resolve(here, "../../public/demos/acode-ionic"), assets = `${repo}/src/assets`;
  const editor = await ace(`${assets}/js/ace`, [...modules, ...themes.map((one) => `theme-${one}`), "ext-themelist"]), app = await bundle(`${here}/app.ts`, {}, !process.env.PLAIN), worker = await bundle(`${here}/project/sidebarApps/searchInFiles/worker.js`);
  if (process.env.PLAIN) await Bun.write("/tmp/acode/app.js", app);
  const packed = zip(dress(app, `${assets}/res`, out), `${editor}\nwindow.searchWorker=${JSON.stringify(worker)};\n${app}`); writeFileSync(`${out}/app.bin`, packed); console.log("app.bin", Math.round(packed.length / 1024), "KB");
}
