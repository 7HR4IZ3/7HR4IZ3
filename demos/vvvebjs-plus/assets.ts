/** bun demos/vvvebjs-plus/assets.ts <copy of the vvvebjs-plus repo> : after building app.js, makes the demo's styles, icon font, tile icons and logo from the project's own, keeping only what is used. */
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const repo = process.argv[2], here = import.meta.dir, out = `${here}/../../public/demos/vvvebjs-plus`;
const read = (path: string) => readFileSync(path, "utf8");
const words = (text: string) => new Set(text.replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, " ").match(/[A-Za-z_][\w-]*/g) ?? []);

/** Keeps the rules whose classes and ids all appear in the words given. */
type Rule = { head: string; body?: string; rules?: Rule[] };
function parse(css: string): Rule[] {
  const rules: Rule[] = [];
  for (let i = 0; i < css.length;) {
    const open = css.indexOf("{", i), end = css.indexOf(";", i);
    if (open < 0) break;
    if (end >= 0 && end < open && css.slice(i, end).trim().startsWith("@")) { i = end + 1; continue; }
    let deep = 1, at = open + 1, quote = "";
    for (; deep; at++) { const c = css[at]; if (quote) { if (c === quote && css[at - 1] !== "\\") quote = ""; } else if (c === '"' || c === "'") quote = c; else if (c === "{") deep++; else if (c === "}") deep--; }
    const head = css.slice(i, open).trim().replace(/\s+/g, " "), body = css.slice(open + 1, at - 1);
    rules.push(/^@(media|supports)/.test(head) ? { head, rules: parse(body) } : { head, body });
    i = at;
  }
  return rules;
}
function split(text: string, by: string) { const parts: string[] = []; let deep = 0, quote = "", last = 0; [...text].forEach((c, i) => { if (quote) { if (c === quote) quote = ""; } else if (c === '"' || c === "'") quote = c; else if (c === "(") deep++; else if (c === ")") deep--; else if (c === by && !deep) { parts.push(text.slice(last, i)); last = i + 1; } }); parts.push(text.slice(last)); return parts.map((part) => part.trim()).filter(Boolean); }
const squeeze = (body: string) => split(body, ";").filter((one) => !/^(-moz-|-o-|-khtml-|-ms-|\*|-webkit-(transition|box-shadow|border-radius|transform|animation|touch-callout|tap))/.test(one)).map((one) => one.replace(/\s*:\s*/, ":").replace(/\s+/g, " ")).join(";");
function keep(rules: Rule[], used: Set<string>, drop: RegExp): string {
  return rules.map(({ head, body, rules: inner }) => {
    if (inner) { const kept = keep(inner, used, drop); return kept && `${head.replace(/: /g, ":")}{${kept}}`; }
    if (head.startsWith("@font-face")) return "";
    if (head.startsWith("@")) return `${head}{${body!.replace(/\s+/g, " ").trim()}}`;
    const heads = split(head, ",").filter((one) => !drop.test(one) && (one.replace(/\[[^\]]*\]|"[^"]*"/g, "").match(/[.#][A-Za-z_][\w-]*/g) ?? []).every((name) => used.has(name.slice(1))));
    const kept = squeeze(body!);
    return heads.length && kept ? `${heads.join(",")}{${kept}}` : "";
  }).filter(Boolean).join("\n");
}
/** Drops colour and size variables nothing reads, and key frames nothing plays. */
function trim(css: string, more: string) {
  for (let before = 0; before !== css.length;) {
    before = css.length;
    const asked = new Set([...(css + more).matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]));
    css = css.replace(/(--[\w-]+):[^;{}]*(?:"[^"]*"[^;{}]*)*(;|(?=}))/g, (all, name) => (asked.has(name) ? all : "")).replace(/[^{}\n]+\{;*\}\n?/g, "");
  }
  return css.replace(/@keyframes ([\w-]+)\{(?:[^{}]*\{[^{}]*\})*\s*\}\n?/g, (all, name) => (css.split(name).length > 2 ? all : ""));
}

const css = read(`${repo}/assets/css/editor.css`).replace(/\/\*[\s\S]*?\*\//g, "").replaceAll("/lib/builder/icons/", "icons/");
const first = (text: string) => { const at = css.indexOf(text); if (at < 0) throw new Error(text); return at; };
const boot = css.search(/:root,\s*\[data-bs-theme="?light/), build = first(".tree > ol"), last = css.lastIndexOf(".btn-icon {");
/** Indents inside the builder's own templates weigh as much as the templates. The page under edit keeps its own. */
const built = read(`${out}/app.js`), from = built.indexOf('"vvveb-input-textinput"'), to = built.indexOf('"vvveb-section"') + 2000;
writeFileSync(`${out}/app.js`, built.slice(0, from) + built.slice(from, to).replace(/\n[ \t]+/g, "\n").replace(/\n+/g, "\n") + built.slice(to));
const app = read(`${out}/app.js`), project = ["builder", "component", "gui", "utils", "templates", "inputs", "files"].map((name) => read(`${here}/project/${name}.js`)).join() + read(`${here}/host.ts`) + read(`${here}/main.ts`) + read(`${here}/project/plugins/plugin-utils.js`) + read(`${here}/extra.css`);
const made = read(`${here}/site.ts`) + read(`${here}/project/plugins/plugin-bootstrap5.js`) + read(`${here}/project/components/html.js`);

const glyphs = /^\.(la|lar|las|lab|fa)(-|$|:)/;
const editor = trim(keep(parse(css), words(project + "show active disabled header-arrow showing hiding"), /\.gallery|:focus-within:not|\.(btn|alert|text|bg|border|spinner)(-outline)?-(success|warning|info|dark|grow|white)\b|^\.(table|card|carousel|popover|accordion|progress|badge|blockquote|navbar|page|pagination)\b|\.was-validated|\.is-(in)?valid|:(in)?valid|\.dropdown-menu-dark|floating/), read(`${here}/extra.css`) + app);
writeFileSync(`${out}/style.css`, `/* VvvebJs, Apache 2.0, (c) 2017 Ziadin Givan. Bootstrap 5.3, MIT, (c) The Bootstrap Authors. Line Awesome, MIT, (c) Icons8. Only the rules this demo uses. See license.txt */\n@font-face{font-family:Line Awesome Free;font-weight:900;src:url(icons.woff) format("woff")}\n@font-face{font-family:Line Awesome Free;font-weight:400;src:url(icons-regular.woff) format("woff")}\n${editor}\n${read(`${here}/extra.css`)}`);

/** The page under edit: Bootstrap alone. It answers to the page's own width, as a frame would, and its root is <html>, not the editor's. */
const inner = trim(keep(parse(css.slice(boot, build) + css.slice(last)), words(made + "show active"), glyphs), made).replace(/@media \((m)/g, "@container ($1").replace(/:root/g, "html").replace(/html, ?html/g, "html");
writeFileSync(`${out}/page.css`, `/* Bootstrap 5.3, MIT, (c) The Bootstrap Authors, as built for VvvebJs. Only the rules this demo uses. */\n${inner}\n${read(`${here}/page-extra.css`)}`);

/** Keeps only the named characters of a TrueType font, and wraps it as WOFF. */
function subset(path: string, codes: number[]) {
  const d = readFileSync(path), u16 = (o: number) => d.readUInt16BE(o), u32 = (o: number) => d.readUInt32BE(o);
  const t: Record<string, { o: number; n: number }> = {};
  for (let i = 0; i < u16(4); i++) t[d.toString("latin1", 12 + i * 16, 16 + i * 16)] = { o: u32(20 + i * 16), n: u32(24 + i * 16) };
  const table = (name: string) => Buffer.from(d.subarray(t[name].o, t[name].o + t[name].n));
  const long = d.readInt16BE(t.head.o + 50), loca = (g: number) => (long ? u32(t.loca.o + g * 4) : u16(t.loca.o + g * 2) * 2);
  let map = 0; for (let i = 0; i < u16(t.cmap.o + 2); i++) { const at = t.cmap.o + u32(t.cmap.o + 8 + i * 8); if (u16(at) === 4) map = at; }
  const find = (code: number) => { const n = u16(map + 6) / 2; for (let i = 0; i < n; i++) if (u16(map + 14 + i * 2) >= code) { const s = u16(map + 16 + n * 2 + i * 2); if (s > code) return 0; const delta = u16(map + 16 + n * 4 + i * 2), at = map + 16 + n * 6 + i * 2, range = u16(at); if (!range) return (code + delta) & 65535; const g = u16(at + range + (code - s) * 2); return g && (g + delta) & 65535; } return 0; };
  const pairs = codes.sort((a, b) => a - b).map((code) => [code, find(code)]).filter(([, g]) => g), old = [0, ...pairs.map(([, g]) => g)];
  for (let i = 0; i < old.length; i++) { const at = t.glyf.o + loca(old[i]); if (loca(old[i]) === loca(old[i] + 1) || d.readInt16BE(at) >= 0) continue; for (let p = at + 10, flags = 32; flags & 32;) { flags = u16(p); if (!old.includes(u16(p + 2))) old.push(u16(p + 2)); p += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 64 ? 4 : flags & 128 ? 8 : 0); } }
  const shapes = old.map((g) => { const b = Buffer.from(d.subarray(t.glyf.o + loca(g), t.glyf.o + loca(g + 1))); if (b.length && b.readInt16BE(0) < 0) for (let p = 10, flags = 32; flags & 32;) { flags = b.readUInt16BE(p); b.writeUInt16BE(old.indexOf(b.readUInt16BE(p + 2)), p + 2); p += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 64 ? 4 : flags & 128 ? 8 : 0); } return Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]); });
  const where = Buffer.alloc((old.length + 1) * 4); let sum = 0; shapes.forEach((b, i) => { where.writeUInt32BE(sum, i * 4); sum += b.length; }); where.writeUInt32BE(sum, old.length * 4);
  const wide = u16(t.hhea.o + 34), hmtx = Buffer.alloc(old.length * 4);
  old.forEach((g, i) => { const k = Math.min(g, wide - 1); hmtx.writeUInt16BE(u16(t.hmtx.o + k * 4), i * 4); hmtx.writeUInt16BE(g < wide ? u16(t.hmtx.o + g * 4 + 2) : u16(t.hmtx.o + wide * 4 + (g - wide) * 2), i * 4 + 2); });
  const head = table("head"), hhea = table("hhea"), maxp = table("maxp"), post = Buffer.from(table("post").subarray(0, 32)), name = Buffer.from([0, 0, 0, 0, 0, 6]);
  head.writeInt16BE(1, 50); hhea.writeUInt16BE(old.length, 34); maxp.writeUInt16BE(old.length, 4); post.writeUInt32BE(0x30000, 0);
  const n = pairs.length + 1, cmap = Buffer.alloc(12 + 16 + n * 8);
  cmap.writeUInt16BE(1, 2); cmap.writeUInt16BE(3, 4); cmap.writeUInt16BE(1, 6); cmap.writeUInt32BE(12, 8);
  const pow = 2 ** Math.floor(Math.log2(n)); [4, 16 + n * 8, 0, n * 2, pow * 2, Math.log2(pow), n * 2 - pow * 2].forEach((v, i) => cmap.writeUInt16BE(v, 12 + i * 2));
  [...pairs, [65535, 0]].forEach(([code, g], i) => { cmap.writeUInt16BE(code, 26 + i * 2); cmap.writeUInt16BE(code, 28 + n * 2 + i * 2); cmap.writeUInt16BE(((code === 65535 ? 0 : old.indexOf(g)) - code) & 65535, 28 + n * 4 + i * 2); });
  const parts = Object.entries({ "OS/2": table("OS/2"), cmap, glyf: Buffer.concat(shapes), head, hhea, hmtx, loca: where, maxp, name, post });
  const check = (b: Buffer) => { let s = 0; for (let i = 0; i < b.length; i += 4) s = (s + ((b[i] << 24) | ((b[i + 1] ?? 0) << 16) | ((b[i + 2] ?? 0) << 8) | (b[i + 3] ?? 0))) >>> 0; return s; };
  const top = Buffer.alloc(44), rows: Buffer[] = [], data: Buffer[] = []; let at = 44 + parts.length * 20, full = 12 + parts.length * 16;
  for (const [tag, b] of parts) { const z = deflateSync(b, { level: 9 }), best = z.length < b.length ? z : b, row = Buffer.alloc(20); row.write(tag.padEnd(4), 0, "latin1"); [at, best.length, b.length, check(b)].forEach((v, i) => row.writeUInt32BE(v, 4 + i * 4)); rows.push(row); data.push(best, Buffer.alloc((4 - (best.length % 4)) % 4)); at += (best.length + 3) & ~3; full += (b.length + 3) & ~3; }
  top.write("wOFF", 0, "latin1"); top.writeUInt32BE(0x10000, 4); top.writeUInt32BE(at, 8); top.writeUInt16BE(parts.length, 12); top.writeUInt32BE(full, 16);
  return Buffer.concat([top, ...rows, ...data]);
}
const sheets = `${editor}${read(`${here}/extra.css`)}${read(`${here}/page-extra.css`)}`, codes = [...new Set([...sheets.matchAll(/content:\s*["']\\([0-9a-f]{4})["']/g)].map((m) => parseInt(m[1], 16)).filter((code) => code >= 0xf000))];
writeFileSync(`${out}/icons.woff`, subset(`${repo}/assets/fonts/line-awesome/la-solid-900.ttf`, [...codes]));
writeFileSync(`${out}/icons-regular.woff`, subset(`${repo}/assets/fonts/line-awesome/la-regular-400.ttf`, [...codes]));

/** The tile pictures, without the drawing program's notes. */
mkdirSync(`${out}/icons`, { recursive: true });
const tiles = new Set([...(app + editor).matchAll(/icons\/([\w-]+)\.svg/g)].map((m) => m[1]));
for (const name of tiles) {
  let svg: string; try { svg = read(`${repo}/lib/builder/icons/${name}.svg`); } catch { console.log("no icon", name); continue; }
  svg = svg.replace(/<\?xml[\s\S]*?\?>|<!DOCTYPE[^>]*(\[[\s\S]*?\])?>|<!--[\s\S]*?-->|<metadata[\s\S]*?<\/metadata>|<sodipodi:namedview[\s\S]*?(<\/sodipodi:namedview>|\/>)|<title>[\s\S]*?<\/title>|<desc>[\s\S]*?<\/desc>|<defs[^>]*\/>|<defs[^>]*>\s*<\/defs>/g, "").replace(/\s(sodipodi|inkscape|sketch):[\w-]+="[^"]*"/g, "").replace(/\sxmlns:(sodipodi|inkscape|sketch|dc|cc|rdf|svg)="[^"]*"/g, "").replace(/\d+\.\d{3,}/g, (n) => String(+(+n).toFixed(2))).replace(/>\s+</g, "><").replace(/\s+/g, " ").trim();
  writeFileSync(`${out}/icons/${name}.svg`, svg);
}
copyFileSync(`${here}/project/editor-helpers.css`, `${out}/editor-helpers.css`);
copyFileSync(`${repo}/assets/img/logo.png`, `${out}/logo.png`);
writeFileSync(`${out}/license.txt`, `${read(`${here}/license-notes.txt`)}\n${read(`${repo}/Credits.md`)}\n\n${read(`${repo}/LICENSE`)}`);
