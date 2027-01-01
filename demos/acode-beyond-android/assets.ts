/** bun demos/acode-beyond-android/assets.ts <acode checkout> : after app.js is built, turns Acode's own SCSS into one plain style.css and cuts its fonts down to the glyphs used. */
import { readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { resolve } from "node:path";
const repo = process.argv[2], here = import.meta.dir, out = resolve(here, "../../public/demos/acode-beyond-android");
const project = (path: string) => readFileSync(`${here}/project/${path}`, "utf8");

/* ---- SCSS, the part of it that Acode uses ---- */
type Node = { head: string; body: Node[]; text?: string };
const mixins: Record<string, { args: string[]; body: Node[] }> = {};
const bare = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'(])\/\/.*$/gm, "$1").replace(/@use .*?;/g, "");
function parse(source: string): Node[] {
  let at = 0;
  const block = (): Node[] => {
    const nodes: Node[] = []; let text = "", depth = 0, quote = "";
    for (; at < source.length; at++) {
      const c = source[at];
      if (quote) { text += c; if (c === "\\") text += source[++at]; else if (c === quote) quote = ""; continue; }
      if (c === '"' || c === "'") { quote = c; text += c; continue; }
      if (c === "(") depth++; if (c === ")") depth--;
      if (!depth && c === ";") { if (text.trim()) nodes.push({ head: "", body: [], text: text.trim() }); text = ""; continue; }
      if (!depth && c === "{") { at++; nodes.push({ head: text.trim().replace(/\s+/g, " "), body: block() }); text = ""; continue; }
      if (!depth && c === "}") break;
      text += c;
    }
    if (text.trim()) nodes.push({ head: "", body: [], text: text.trim() });
    return nodes;
  };
  return block();
}
const split = (list: string) => { const parts: string[] = []; let depth = 0, one = ""; for (const c of list) { if (c === "(" || c === "[") depth++; if (c === ")" || c === "]") depth--; if (c === "," && !depth) { parts.push(one.trim()); one = ""; } else one += c; } if (one.trim()) parts.push(one.trim()); return parts; };
type Rule = { at: string[]; selector: string; lines: string[] };
function flatten(nodes: Node[], parents: string[] = [], at: string[] = [], vars: Record<string, string> = {}, rules: Rule[] = [], raw: string[] = []) {
  const own: string[] = []; const fill = (value: string) => value.replace(/rgba\(\$color: #000000, \$alpha: ([\d.]+)\)/g, "rgba(0,0,0,$1)").replace(/\$[\w-]+/g, (name) => vars[name] ?? name);
  const mine: Rule = { at, selector: parents.join(","), lines: own }; if (parents.length) rules.push(mine);
  for (const node of nodes) {
    if (node.text !== undefined) {
      const inc = node.text.match(/^@include mixins\.([\w-]+)(?:\((.*)\))?$/s);
      if (inc) { const mixin = mixins[inc[1]]; const args = split(inc[2] ?? ""); flatten(mixin.body, parents, at, { ...vars, ...Object.fromEntries(mixin.args.map((name, i) => [name, fill(args[i] ?? "")])) }, rules, raw); continue; }
      const set = node.text.match(/^(\$[\w-]+):\s*(.*)$/s); if (set) { vars = { ...vars, [set[1]]: fill(set[2]) }; continue; }
      const line = fill(node.text).replace(/\s+/g, " ").replace(/^([\w-]+): /, "$1:"); const name = line.split(":")[0];
      const before = own.findIndex((one) => one.split(":")[0] === name && !one.startsWith("--")); if (before > -1 && /var\(/.test(line)) own.splice(before, 1); own.push(line); continue;
    }
    if (node.head.startsWith("@mixin")) { const [, name, args] = node.head.match(/^@mixin ([\w-]+)\((.*)\)/)!; mixins[name] = { args: split(args), body: node.body }; continue; }
    if (/^@(keyframes|font-face)/.test(node.head)) { raw.push(`${node.head}{${node.body.map((step) => step.text ?? `${step.head}{${step.body.map((one) => one.text!.replace(/\s+/g, " ")).join(";")}}`).join(node.head.startsWith("@font") ? ";" : "")}}`); continue; }
    if (node.head.startsWith("@")) { if (!/not \(gap/.test(node.head)) flatten(node.body, parents, [...at, node.head], vars, rules, raw); continue; }
    const heads = split(node.head); const next = parents.length ? parents.flatMap((parent) => heads.map((head) => head.includes("&") ? head.replace(/&/g, parent) : `${parent} ${head}`)) : heads;
    flatten(node.body, next, at, vars, rules, raw);
  }
  return { rules, raw };
}
flatten(parse(bare(project("styles/mixins.scss"))));
const app = readFileSync(`${out}/app.js`, "utf8"), words = new Set(app.match(/[\w-]+/g));
const fileTypes = ["default", "html", "css", "javascript", "js", "json", "text", "txt", "sh", "shell", "image", "svg"];
const known = (selector: string) => [...selector.replace(/\[[^\]]*\]/g, "").replace(/:not\([^)]*\)/g, "").matchAll(/[.#]([a-zA-Z_][\w-]*)/g)].every(([, name]) => words.has(name) || (name.startsWith("file_type_") && fileTypes.includes(name.slice(10))));
const write = ({ rules, raw }: ReturnType<typeof flatten>) => rules.map(({ at, selector, lines }) => { const kept = split(selector).filter((one) => known(one) && !/ace_/.test(one)).join(","); return lines.length && kept ? at.reduceRight((css, rule) => `${rule}{${css}}`, `${kept}{${lines.join(";")}}`) : ""; }).filter(Boolean).join("\n") + "\n" + raw.filter((one) => !one.startsWith("@keyframes") || words.size).join("\n");
const files = ["styles/main.scss", "styles/page.scss", "styles/list.scss", "styles/keyframes.scss", "styles/codemirror.scss", "components/tile/style.scss", "components/quickTools/style.scss", "components/contextmenu/style.scss", "components/fileTree/style.scss", "components/sidebar/style.scss", "components/palette/style.scss", "components/inputhints/style.scss", "components/toast/style.scss", "components/tooltip/style.scss", "sidebarApps/files/style.scss", "dialogs/style.scss", "palettes/style.scss", "styles/wideScreen.scss", "pages/welcome/welcome.scss"];
/* Later files win, as in Acode's own bundle: page and list first, then main. */
const order = [...files.filter((one) => /page|list|keyframes|codemirror/.test(one)), ...files.filter((one) => !/page|list|keyframes|codemirror/.test(one))];
const icons = ["res/icons.css", "res/file-icons.css"].map((one) => write(flatten(parse(bare(project(one).replace(/@font-face\s*{[^}]*}/, "")))))).join("\n");
let css = order.map((one) => write(flatten(parse(bare(project(one)))))).join("\n") + icons;
const used = new Set([...css.matchAll(/animation:\s*([\w-]+)|,\s*([\w-]+) \d+m?s/g)].map((one) => one[1] ?? one[2]));
css = css.split("\n").filter((line) => { const frames = line.match(/^@keyframes ([\w-]+)/); return !frames || css.replace(line, "").includes(frames[1]); }).join("\n");

/* ---- Fonts ---- */
function cut(path: string, name: string, want: Set<number>) {
  const font = readFileSync(path), tables: Record<string, Buffer> = {};
  for (let i = 0; i < font.readUInt16BE(4); i++) { const at = 12 + i * 16; tables[font.toString("latin1", at, at + 4)] = font.subarray(font.readUInt32BE(at + 8), font.readUInt32BE(at + 8) + font.readUInt32BE(at + 12)); }
  const cmap = tables.cmap, map = new Map<number, number>();
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const t = cmap.subarray(cmap.readUInt32BE(8 + i * 8)), format = t.readUInt16BE(0);
    if (format === 4) { const n = t.readUInt16BE(6) / 2; for (let s = 0; s < n; s++) { const end = t.readUInt16BE(14 + s * 2), start = t.readUInt16BE(16 + n * 2 + s * 2), delta = t.readUInt16BE(16 + n * 4 + s * 2), ro = 16 + n * 6 + s * 2, range = t.readUInt16BE(ro); for (let c = start; c <= end && c < 0xffff; c++) { let g = range ? t.readUInt16BE(ro + range + (c - start) * 2) : c; if (range && !g) continue; g = (g + delta) & 0xffff; if (g && !map.has(c)) map.set(c, g); } } }
  }
  const long = tables.head.readInt16BE(50), loca = (g: number) => long ? tables.loca.readUInt32BE(g * 4) : tables.loca.readUInt16BE(g * 2) * 2;
  const order = [0], chars = [...want].filter((c) => map.has(c)).sort((a, b) => a - b); const index = new Map([[0, 0]]); const need = (g: number) => { if (!index.has(g)) { index.set(g, order.length); order.push(g); } return index.get(g)!; };
  chars.forEach((c) => need(map.get(c)!));
  const glyphs: Buffer[] = [];
  for (let i = 0; i < order.length; i++) {
    let g = Buffer.from(tables.glyf.subarray(loca(order[i]), loca(order[i] + 1)));
    if (g.length && g.readInt16BE(0) >= 0) { const n = g.readInt16BE(0), at = 10 + n * 2, size = g.readUInt16BE(at); g = Buffer.concat([g.subarray(0, at), Buffer.from([0, 0]), g.subarray(at + 2 + size)]); }
    else if (g.length) { let at = 10, flags; do { flags = g.readUInt16BE(at); g.writeUInt16BE(flags & ~0x100, at); g.writeUInt16BE(need(g.readUInt16BE(at + 2)), at + 2); at += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 0x40 ? 4 : flags & 0x80 ? 8 : 0); } while (flags & 0x20); g = g.subarray(0, at); }
    glyphs.push(Buffer.concat([g, Buffer.alloc((4 - (g.length % 4)) % 4)]));
  }
  const count = order.length, newLoca = Buffer.alloc((count + 1) * 4); let sum = 0; glyphs.forEach((g, i) => { newLoca.writeUInt32BE(sum, i * 4); sum += g.length; }); newLoca.writeUInt32BE(sum, count * 4);
  const metrics = tables.hhea.readUInt16BE(34), hmtx = Buffer.alloc(count * 4); order.forEach((g, i) => { const m = Math.min(g, metrics - 1); hmtx.writeUInt16BE(tables.hmtx.readUInt16BE(m * 4), i * 4); hmtx.writeInt16BE(g < metrics ? tables.hmtx.readInt16BE(g * 4 + 2) : tables.hmtx.readInt16BE(metrics * 4 + (g - metrics) * 2), i * 4 + 2); });
  const head = Buffer.from(tables.head); head.writeInt16BE(1, 50); head.writeUInt32BE(0, 8); const hhea = Buffer.from(tables.hhea); hhea.writeUInt16BE(count, 34); const maxp = Buffer.from(tables.maxp); maxp.writeUInt16BE(count, 4);
  const segs = chars.map((c) => [c, index.get(map.get(c)!)!]), n = segs.length + 1, sub = Buffer.alloc(16 + n * 8); sub.writeUInt16BE(4, 0); sub.writeUInt16BE(sub.length, 2); sub.writeUInt16BE(n * 2, 6); const pow = 2 ** Math.floor(Math.log2(n)); sub.writeUInt16BE(pow * 2, 8); sub.writeUInt16BE(Math.log2(pow), 10); sub.writeUInt16BE((n - pow) * 2, 12);
  [...segs, [0xffff, 0]].forEach(([c, g], i) => { sub.writeUInt16BE(c, 14 + i * 2); sub.writeUInt16BE(c, 16 + n * 2 + i * 2); sub.writeUInt16BE((g - c) & 0xffff, 16 + n * 4 + i * 2); });
  const cm = Buffer.alloc(12); cm.writeUInt16BE(1, 2); cm.writeUInt16BE(3, 4); cm.writeUInt16BE(1, 6); cm.writeUInt32BE(12, 8);
  const post = Buffer.alloc(32); tables.post.copy(post, 0, 0, 32); post.writeUInt32BE(0x30000, 0);
  const made: Record<string, Buffer> = { "OS/2": tables["OS/2"], cmap: Buffer.concat([cm, sub]), glyf: Buffer.concat(glyphs), head, hhea, hmtx, loca: newLoca, maxp, name: tables.name, post };
  const names = Object.keys(made).sort(), check = (b: Buffer) => { let total = 0; for (let i = 0; i < b.length; i += 4) total = (total + ((b[i] ?? 0) * 16777216 + ((b[i + 1] ?? 0) << 16) + ((b[i + 2] ?? 0) << 8) + (b[i + 3] ?? 0))) >>> 0; return total; };
  const header = Buffer.alloc(44 + names.length * 20), bodies: Buffer[] = []; let at = header.length, plain = 12 + names.length * 16;
  names.forEach((tag, i) => { const b = made[tag], z = deflateSync(b, { level: 9 }), body = z.length < b.length ? z : b, o = 44 + i * 20; header.write(tag.padEnd(4), o, "latin1"); header.writeUInt32BE(at, o + 4); header.writeUInt32BE(body.length, o + 8); header.writeUInt32BE(b.length, o + 12); header.writeUInt32BE(check(b), o + 16); const pad = Buffer.alloc((4 - (body.length % 4)) % 4); bodies.push(body, pad); at += body.length + pad.length; plain += Math.ceil(b.length / 4) * 4; });
  header.write("wOFF", 0, "latin1"); header.writeUInt32BE(0x10000, 4); header.writeUInt32BE(at, 8); header.writeUInt16BE(names.length, 12); header.writeUInt32BE(plain, 16); header.writeUInt16BE(1, 20);
  const file = Buffer.concat([header, ...bodies]); writeFileSync(`${out}/${name}.woff`, file); console.log(name, `${(file.length / 1024).toFixed(1)} KB`, chars.length, "characters");
}
const points = (text: string) => new Set([...text.matchAll(/content:\s*"\\([0-9a-fA-F]+)"/g)].map((one) => parseInt(one[1], 16)));
const latin = new Set([...Array(95).keys()].map((i) => i + 32).concat([..."…·•–—‘’“”→←↑↓█▀▄░▒▓─│┌┐└┘├┤×°✓○●"].map((c) => c.codePointAt(0)!)));
const all = points(css);
cut(`${repo}/src/res/icons/icons.ttf`, "icons", all); cut(`${repo}/src/res/file-icons/file-icons.ttf`, "file-icons", points(icons));
cut(`${repo}/src/res/fonts/RobotoMono.ttf`, "roboto-mono", latin); cut(`${repo}/src/res/fonts/MesloLGSNFRegular.ttf`, "meslo", latin);
const faces = [["code-editor-icon", "icons"], ["file-icons", "file-icons"], ["Roboto Mono", "roboto-mono"], ["MesloLGS NF Regular", "meslo"]].map(([name, file]) => `@font-face{font-family:"${name}";src:url(${file}.woff) format("woff");font-display:block}`).join("\n");
writeFileSync(`${out}/style.css`, `/* Acode's own styles (MIT, see license.txt), made plain by demos/acode-beyond-android/assets.ts */\n${faces}\n${css.replace(/\n+/g, "\n")}\n/* This demo's own */\n${readFileSync(`${here}/demo.css`, "utf8")}`);
copyFileSync(`${here}/project/license.txt`, `${out}/license.txt`); copyFileSync(`${repo}/src/components/logo/logo.png`, `${out}/logo.png`);
