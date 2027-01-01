/** bun demos/portfolio/styles.ts : the site's own style sheets with everything its pages never use taken out, its icon font cut to the icons it uses, and its pictures made smaller. */
import postcss from "postcss";
import sharp from "sharp";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { transform } from "lightningcss";
import { subset } from "../mond/font";
const here = import.meta.dir, out = `${here}/../../public/demos/portfolio`, read = (f: string) => readFileSync(`${here}/${f}`, "utf8");
const files = (d: string): string[] => readdirSync(`${here}/${d}`, { withFileTypes: true }).flatMap((f) => f.isDirectory() ? files(`${d}/${f.name}`) : [`${d}/${f.name}`]);
const words = new Set([...files("project").map(read), read("vendor/owl.js"), read("main.ts"), readFileSync(`${out}/index.html`, "utf8"), "show collapse collapsing active disabled modal-open router-link-active animated"].join(" ").match(/[\w-]+/g));
const used = (one: string) => { const plain = one.replace(/:not\([^)]*\)/g, ""); return [...plain.matchAll(/\.((?:\\.|[\w-])+)/g)].every((m) => words.has(m[1])) && [...plain.matchAll(/#([\w-]+)/g)].every((m) => words.has(m[1])); };
const moves = new Set(["fadeInUp", "fadeInRight", "fadeInLeft", "zoomIn", "fadeIn", "fadeOut"]);
let css = ""; for (const f of ["animate", "bootstrap", "maicons", "owl.carousel", "theme"]) {
  const root = postcss.parse(read(`css/${f}.css`));
  root.walkAtRules((a) => { if (a.name === "import" || a.name === "charset" || a.name === "font-face" || a.name.startsWith("-") || (a.name === "keyframes" && !moves.has(a.params) && f === "animate") || (a.name === "media" && a.params.includes("print"))) a.remove(); });
  root.walkRules((r) => { if (r.parent?.type === "atrule" && (r.parent as postcss.AtRule).name === "keyframes") return; r.selectors = r.selectors.filter(used).length ? r.selectors.filter(used) : [".gone"]; if (r.selector === ".gone") r.remove(); });
  root.walkDecls((d) => { if (/^-(webkit|ms|o|moz)-(transform|animation|transition|box|flex|order|justify|align)/.test(d.prop)) d.remove(); });
  root.walkAtRules((a) => { if (a.nodes && !a.nodes.length) a.remove(); }); css += root.toString();
}
const icons = [...new Set([...css.matchAll(/content:\s*"\\(e[0-9a-f]{3})"/g)].map((m) => String.fromCodePoint(parseInt(m[1], 16))))].join("");
writeFileSync(`${out}/maicons.ttf`, subset(`${here}/css/maicons.ttf`, icons));
css = `@font-face{font-family:maicons;src:url(maicons.ttf)}${css}\n${read("extra.css")}`;
writeFileSync(`${out}/style.css`, Buffer.concat([Buffer.from("/* Template: MACode ID, macodeid.com, CC BY 4.0. Bootstrap, animate.css, Owl Carousel: MIT. Cut down to what these pages use. */\n"), transform({ filename: "style.css", code: Buffer.from(css), minify: true, errorRecovery: true }).code]));
const S = "/home/user/repos/portfolio/assets/img"; for (const n of [1, 2, 3]) await sharp(`${S}/bg_image_${n}.png`).webp({ quality: 82, alphaQuality: 90 }).toFile(`${out}/assets/img/bg_image_${n}.webp`);
