/**
 * bun demos/one.ts [slug ...]
 * Makes each demo one file. A locked frame sends no cookies, so behind a sign-in (every preview of this site)
 * it can load its page and nothing else. With everything inside the page there is nothing else to load.
 *
 * The parts, as built, move to demos/<slug>/built. What's left in public/demos/<slug> is index.html, demo.json and any licence.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { extname, join, relative } from "node:path";

const root = join(import.meta.dir, "..");
const open = join(root, "public/demos");
const types: Record<string, string> = { ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".otf": "font/otf", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".bin": "application/octet-stream", ".html": "text/html" };
const stays = (name: string) => name === "demo.json" || /licen[cs]e|OFL/i.test(name);
const walk = (dir: string): string[] => readdirSync(dir).flatMap((name) => { const at = join(dir, name); return statSync(at).isDirectory() ? walk(at) : [at]; });

/** Runs first in the page: a file asked for by its old name is answered from the page itself. */
const shelf = `(function(F){
var find=function(u){if(typeof u!=="string"||/^(data|blob|https?|about):/.test(u)&&u.indexOf(location.origin)!==0&&u.indexOf("http")!==0)return null;var p=u.split(/[?#]/)[0].replace(/^https?:\\/\\/[^/]+/,"").replace(/^\\/demos\\/[^/]+\\//,"").replace(/^(\\.?\\/)+/,"");return Object.prototype.hasOwnProperty.call(F,p)?F[p]:null};window.__shelf=find;
var swap=function(h){return typeof h==="string"&&/src|href|url\\(/.test(h)?h.replace(/((?:src|href)=["']?|url\\(["']?)([^"'()\\s>]+)/g,function(a,b,c){return b+(find(c)||c)}):h};
var set=Element.prototype.setAttribute;Element.prototype.setAttribute=function(n,v){return set.call(this,n,(n==="src"||n==="href"||n==="poster")&&find(String(v))||(n==="style"||n==="srcdoc"?swap(v):v))};
var body=Object.getOwnPropertyDescriptor(Node.prototype,"textContent");Object.defineProperty(Node.prototype,"textContent",{configurable:true,enumerable:true,get:body.get,set:function(v){body.set.call(this,this.nodeName==="STYLE"?swap(v):v)}});
var words=document.createTextNode;document.createTextNode=function(v){return words.call(document,typeof v==="string"&&v.indexOf("@font-face")>=0?swap(v):v)};
["background","backgroundImage","maskImage","webkitMaskImage"].forEach(function(n){var D=CSSStyleDeclaration.prototype,d=Object.getOwnPropertyDescriptor(D,n);if(d&&d.set)Object.defineProperty(D,n,{configurable:true,enumerable:true,get:d.get,set:function(v){d.set.call(this,swap(v))}})});
var add=Element.prototype.append;Element.prototype.append=function(){var a=[].slice.call(arguments);if(this.nodeName==="STYLE")a=a.map(swap);return add.apply(this,a)};
var sheet=window.CSSStyleSheet&&CSSStyleSheet.prototype.replaceSync;if(sheet)CSSStyleSheet.prototype.replaceSync=function(v){return sheet.call(this,swap(v))};
(function(d){Object.defineProperty(HTMLIFrameElement.prototype,"srcdoc",{configurable:true,enumerable:true,get:d.get,set:function(v){d.set.call(this,swap(v))}})})(Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype,"srcdoc"));
[[HTMLImageElement,"src"],[HTMLScriptElement,"src"],[HTMLSourceElement,"src"]].forEach(function(x){var d=Object.getOwnPropertyDescriptor(x[0].prototype,x[1]);Object.defineProperty(x[0].prototype,x[1],{configurable:true,enumerable:true,get:d.get,set:function(v){d.set.call(this,find(String(v))||v)}})});
[[Element.prototype,"innerHTML"],[Element.prototype,"outerHTML"],[window.ShadowRoot&&ShadowRoot.prototype,"innerHTML"]].forEach(function(x){if(!x[0])return;var d=Object.getOwnPropertyDescriptor(x[0],x[1]);if(d)Object.defineProperty(x[0],x[1],{configurable:true,enumerable:true,get:d.get,set:function(v){d.set.call(this,swap(v))}})});
var put=Element.prototype.insertAdjacentHTML;Element.prototype.insertAdjacentHTML=function(w,h){return put.call(this,w,swap(h))};
var get=window.fetch;window.fetch=function(u,o){var f=find(typeof u==="string"?u:u&&u.url||String(u));return f?get.call(window,f):get.call(window,u,o)};
var Face=window.FontFace;window.FontFace=function(n,s,d){return new Face(n,typeof s==="string"?swap(s):s,d)};window.FontFace.prototype=Face.prototype;
})`;

const inScript = (code: string) => code.replace(/<\/(script)/gi, "<\\/$1").replace(/<!--/g, "<\\!--");
const only = process.argv.slice(2);
for (const slug of only.length ? only : readdirSync(open).filter((name) => existsSync(join(open, name, "demo.json")))) {
  const dir = join(open, slug);
  const parts = join(root, "demos", slug, "built");
  const fresh = existsSync(join(dir, "app.js")); // built again since the last time
  if (fresh) { rmSync(parts, { recursive: true, force: true }); mkdirSync(parts, { recursive: true }); cpSync(dir, parts, { recursive: true }); }
  const files = Object.fromEntries(walk(parts).map((file) => [relative(parts, file), file]));
  const as = (name: string) => `data:${types[extname(name)] ?? "application/octet-stream"};base64,${readFileSync(files[name]).toString("base64")}`;
  const used = new Set<string>();
  const css = (name: string) => readFileSync(files[name], "utf8").replace(/url\((["']?)([^"')]+)\1\)/g, (all, _q, to) => { const at = to.split(/[?#]/)[0].replace(/^\.\//, ""); if (!files[at]) return all; used.add(at); return `url(${as(at)})`; }).replace(/<\/style/gi, "<\\/style");
  const HERE = "<!--shelf-->";
  const linked: string[] = [];
  let html = readFileSync(files["index.html"], "utf8");
  html = /<head[^>]*>/.test(html) ? html.replace(/<head[^>]*>/, (head) => `${head}<meta charset="utf-8">${HERE}`) : html.replace(/<!doctype html>(\s*<html[^>]*>)?/i, (all) => `${all}<meta charset="utf-8">${HERE}`);
  html = html.replace(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (_all, name) => { linked.push(name); return `<style>${css(name)}</style>`; });
  const kit = readFileSync(join(open, "kit.js"), "utf8");
  const code = readFileSync(files["app.js"], "utf8");
  const calls = html.match(/<script\b[^>]*src="app\.js"[^>]*><\/script>/g) ?? [];
  html = html.replace(/<script src="\.\.\/kit\.js"><\/script>/, () => `<script>${inScript(kit)}</script>`);
  const again = calls.length > 1 || code.includes("app-code");
  html = html.replace(/<script\b([^>]*?)\s*src="app\.js"([^>]*)><\/script>/g, (_all, a, b) => again ? `<script${a}${b}>(0,eval)(document.getElementById("app-code").textContent)</script>` : `<script${a}${b}>${inScript(code)}</script>`);
  // Whatever the page or its code still asks for by name.
  const rest = Object.keys(files).filter((name) => !stays(name) && !["index.html", "app.js"].includes(name) && !linked.includes(name) && !used.has(name));
  const shelved: Record<string, string> = {};
  const packed = rest.some((name) => name.endsWith(".bin")); // its words can't be searched
  for (const name of [...used]) if (packed || code.includes(name) || html.replace(/url\([^)]*\)/g, "").includes(name)) shelved[name] = as(name);
  for (const name of rest) shelved[name] = as(name);
  html = html.replace(/(<(?:img|source|image)\b[^>]*?(?:src|href)=")([^"]+)"/g, (all, a, name) => (files[name] ? `${a}${as(name)}"` : all)).replace(/<link\b[^>]*rel="(?:icon|preload)"[^>]*>/g, "");
  const first = `${again ? `<script type="text/plain" id="app-code">${inScript(code)}</script>` : ""}${Object.keys(shelved).length ? `<script>${shelf}(${inScript(JSON.stringify(shelved))})</script>` : ""}`;
  html = html.replace(HERE, () => first);
  for (const file of walk(dir)) if (!stays(relative(dir, file))) rmSync(file);
  for (const name of readdirSync(dir)) if (statSync(join(dir, name)).isDirectory() && !walk(join(dir, name)).length) rmSync(join(dir, name), { recursive: true });
  writeFileSync(join(dir, "index.html"), html);
  console.log(slug.padEnd(24), `${Math.round(html.length / 1024)} KB`.padStart(8), `${Math.round(Bun.gzipSync(Buffer.from(html)).length / 1024)} KB sent`.padStart(13), again ? "code shared" : "", Object.keys(shelved).length || "");
}
