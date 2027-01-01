// bun demos/openhub/styles.ts : writes public/demos/openhub/style.css. Tailwind isn't installed here, so this turns the class names the project uses into the
// CSS Tailwind 4 would give them, and keeps the project's own globals.css after it. It names any class it doesn't know.
import { Glob } from "bun";
import { readFileSync, writeFileSync } from "node:fs";
const here = import.meta.dir;
const COLORS = "bg surface sunken ink ink-2 ink-3 line line-strong accent accent-soft like til bug clean wow mark mark-edge danger added removed avatar-1 avatar-1-ink avatar-2 avatar-2-ink avatar-3 avatar-3-ink avatar-4 avatar-4-ink avatar-5 avatar-5-ink avatar-6 avatar-6-ink".split(" ");
const color = (name: string): string | null => {
  const [base, alpha] = name.split("/") as [string, string?];
  const plain = base === "transparent" ? "transparent" : base === "black" ? "#000" : base === "white" ? "#fff" : base === "current" ? "currentColor" : COLORS.includes(base) ? `var(--${base})` : null;
  return plain && (alpha ? `color-mix(in oklab, ${plain} ${alpha.replace(/[[\]]/g, "")}${alpha.startsWith("[") ? "" : "%"}, transparent)` : plain);
};
const any = (value: string) => value.slice(1, -1).replace(/(?<!\\)_/g, " ");
/** Tailwind puts the spaces back that calc() needs. */
const sums = (value: string) => (/calc|min\(|max\(|clamp/.test(value) ? value.replace(/([\w)%])\+(?=[\w(])/g, "$1 + ").replace(/([\d)%]|rem|px)-(?=[\d(]|var)/g, "$1 - ").replace(/\*(?=\S)/g, " * ") : value);
const size = (value: string): string | null => value.startsWith("[") ? sums(any(value)) : /^\d+(\.5)?$/.test(value) ? (value === "0" ? "0" : `${Number(value) / 4}rem`) : value === "px" ? "1px" : value === "full" ? "100%" : value === "auto" ? "auto" : /^\d+\/\d+$/.test(value) ? `${(Number(value.split("/")[0]) / Number(value.split("/")[1])) * 100}%` : null;
const WIDE: Record<string, string> = { xs: "20rem", sm: "24rem", md: "28rem", lg: "32rem", xl: "36rem", none: "none", max: "max-content", fit: "fit-content", min: "min-content" };
const ROUND: Record<string, string> = { "": ".25rem", none: "0", sm: ".25rem", md: ".375rem", lg: ".5rem", xl: ".75rem", "2xl": "1rem", full: "calc(infinity * 1px)" };
const TEXT: Record<string, string> = { xs: ".75rem;line-height:calc(1/.75)", sm: ".875rem;line-height:calc(1.25/.875)", base: "1rem;line-height:1.5", lg: "1.125rem;line-height:calc(1.75/1.125)", xl: "1.25rem;line-height:calc(1.75/1.25)", "2xl": "1.5rem;line-height:calc(2/1.5)" };
const MOVE = "translate:var(--tx,0) var(--ty,0)";
const FIXED: Record<string, string> = {
  block: "display:block", "inline-block": "display:inline-block", inline: "display:inline", flex: "display:flex", "inline-flex": "display:inline-flex", grid: "display:grid", hidden: "display:none", contents: "display:contents", static: "position:static", fixed: "position:fixed", absolute: "position:absolute", relative: "position:relative", sticky: "position:sticky",
  "flex-col": "flex-direction:column", "flex-row": "flex-direction:row", "flex-wrap": "flex-wrap:wrap", "flex-nowrap": "flex-wrap:nowrap", "flex-1": "flex:1", "flex-none": "flex:none", "shrink-0": "flex-shrink:0", shrink: "flex-shrink:1", "grow-0": "flex-grow:0", grow: "flex-grow:1",
  "items-start": "align-items:flex-start", "items-center": "align-items:center", "items-end": "align-items:flex-end", "items-stretch": "align-items:stretch", "items-baseline": "align-items:baseline", "self-center": "align-self:center", "self-start": "align-self:flex-start", "self-end": "align-self:flex-end", "self-stretch": "align-self:stretch", "justify-start": "justify-content:flex-start", "justify-center": "justify-content:center", "justify-end": "justify-content:flex-end", "justify-between": "justify-content:space-between", "justify-items-center": "justify-items:center", "place-items-center": "place-items:center", "place-content-center": "place-content:center",
  truncate: "overflow:hidden;text-overflow:ellipsis;white-space:nowrap", "whitespace-nowrap": "white-space:nowrap", "whitespace-pre": "white-space:pre", "whitespace-pre-wrap": "white-space:pre-wrap", "whitespace-normal": "white-space:normal", "break-words": "overflow-wrap:break-word", "break-all": "word-break:break-all", "text-left": "text-align:left", "text-center": "text-align:center", "text-right": "text-align:right", uppercase: "text-transform:uppercase", "tabular-nums": "font-variant-numeric:tabular-nums", underline: "text-decoration-line:underline", "no-underline": "text-decoration-line:none", "line-through": "text-decoration-line:line-through", italic: "font-style:italic",
  "font-normal": "font-weight:400", "font-medium": "font-weight:500", "font-semibold": "font-weight:600", "font-bold": "font-weight:700", "font-sans": "font-family:var(--font-sans)", "font-mono": "font-family:var(--font-mono)", "font-serif": "font-family:var(--font-serif)", "tracking-tight": "letter-spacing:-.025em", "leading-none": "line-height:1", "leading-tight": "line-height:1.25", "leading-snug": "line-height:1.375", "leading-normal": "line-height:1.5", "leading-relaxed": "line-height:1.625",
  "overflow-hidden": "overflow:hidden", "overflow-auto": "overflow:auto", "overflow-x-auto": "overflow-x:auto", "overflow-y-auto": "overflow-y:auto", "overflow-y-hidden": "overflow-y:hidden", "overscroll-contain": "overscroll-behavior:contain", "select-none": "-webkit-user-select:none;user-select:none", "pointer-events-none": "pointer-events:none", "pointer-events-auto": "pointer-events:auto", "cursor-pointer": "cursor:pointer", "cursor-default": "cursor:default", "cursor-not-allowed": "cursor:not-allowed", "resize-none": "resize:none", "appearance-none": "appearance:none",
  border: "border-width:1px", "border-0": "border-width:0", "border-dashed": "border-style:dashed", "border-none": "border-style:none", "border-collapse": "border-collapse:collapse", "outline-none": "--o:none;outline-style:none", "object-cover": "object-fit:cover", "object-contain": "object-fit:contain", "backdrop-blur-xl": "-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px)", "backdrop-blur": "backdrop-filter:blur(8px)", "aspect-video": "aspect-ratio:16/9", "aspect-square": "aspect-ratio:1",
  "sr-only": "position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border-width:0", "not-sr-only": "position:static;width:auto;height:auto;padding:0;margin:0;overflow:visible;clip-path:none;white-space:normal",
  "transition-colors": "transition:color .15s,background-color .15s,border-color .15s,fill .15s,stroke .15s", "transition-opacity": "transition:opacity .15s", "transition-transform": "transition:transform .15s,translate .15s,scale .15s,rotate .15s", transition: "transition:color .15s,background-color .15s,border-color .15s,opacity .15s,box-shadow .15s,translate .15s,scale .15s", "ease-out": "transition-timing-function:cubic-bezier(0,0,.2,1)", "animate-pulse": "animation:pulse 2s cubic-bezier(.4,0,.6,1) infinite", "animate-spin": "animation:spin 1s linear infinite",
  "shadow-sm": "box-shadow:0 1px 3px 0 rgb(0 0 0/.1),0 1px 2px -1px rgb(0 0 0/.1)", "no-scrollbar": "scrollbar-width:none", "bg-gradient-to-t": "background-image:linear-gradient(to top,var(--stops,var(--from),var(--to)))", "to-transparent": "--to:transparent", invisible: "visibility:hidden", "list-disc": "list-style:disc", "mx-auto": "margin-inline:auto", "col-span-2": "grid-column:span 2", "min-h-dvh": "min-height:100dvh", "h-dvh": "height:100dvh", "max-h-dvh": "max-height:100dvh", "ring-bg": "--ring:var(--bg)", "divide-line": "--divide:var(--line)", "inset-x-0": "left:0;right:0", "inset-y-0": "top:0;bottom:0", "touch-none": "touch-action:none", "break-inside-avoid": "break-inside:avoid", "-translate-x-full": `--tx:-100%;${MOVE}`, "-translate-y-full": `--ty:-100%;${MOVE}`, "translate-x-0": `--tx:0px;${MOVE}`, "translate-y-full": `--ty:100%;${MOVE}`, "-translate-x-1/2": `--tx:-50%;${MOVE}`, "-translate-y-1/2": `--ty:-50%;${MOVE}`, "max-h-none": "max-height:none", "w-dvw": "width:100dvw", "text-pretty": "text-wrap:pretty", "overflow-visible": "overflow:visible", "border-t-white": "border-top-color:#fff", "shadow-lg": "box-shadow:0 10px 15px -3px rgb(0 0 0/.1),0 4px 6px -4px rgb(0 0 0/.1)", "capitalize": "text-transform:capitalize", "isolate": "isolation:isolate", "align-middle":"vertical-align:middle", "align-top":"vertical-align:top", "group": "", "peer": "",
};
const SIDES: Record<string, string[]> = { m: ["margin"], mx: ["margin-inline"], my: ["margin-block"], mt: ["margin-top"], mr: ["margin-right"], mb: ["margin-bottom"], ml: ["margin-left"], p: ["padding"], px: ["padding-inline"], py: ["padding-block"], pt: ["padding-top"], pr: ["padding-right"], pb: ["padding-bottom"], pl: ["padding-left"], w: ["width"], h: ["height"], size: ["width", "height"], "min-w": ["min-width"], "min-h": ["min-height"], "max-w": ["max-width"], "max-h": ["max-height"], gap: ["gap"], "gap-x": ["column-gap"], "gap-y": ["row-gap"], inset: ["inset"], "inset-x": ["left", "right"], "inset-y": ["top", "bottom"], top: ["top"], right: ["right"], bottom: ["bottom"], left: ["left"], "scroll-mt": ["scroll-margin-top"] };
function rule(name: string): string | null {
  if (name in FIXED) return FIXED[name]!;
  const minus = name.startsWith("-"); const word = minus ? name.slice(1) : name; let m: RegExpExecArray | null;
  if ((m = /^(min-w|min-h|max-w|max-h|gap-x|gap-y|gap|inset-x|inset-y|inset|scroll-mt|size|mx|my|mt|mr|mb|ml|m|px|py|pt|pr|pb|pl|p|w|h|top|right|bottom|left)-(.+)$/.exec(word))) { const value = (/^(min-w|max-w|w)$/.test(m[1]!) && WIDE[m[2]!]) || size(m[2]!); return value === null ? null : SIDES[m[1]!]!.map((one) => `${one}:${minus ? `calc(${value} * -1)` : value}`).join(";"); }
  if ((m = /^text-\[([\d.]+(?:px|rem|em))\]$/.exec(word))) return `font-size:${m[1]}`;
  if ((m = /^text-(xs|sm|base|lg|xl|2xl)$/.exec(word))) return `font-size:${TEXT[m[1]!]}`;
  if ((m = /^(text|bg|border|fill|stroke|caret|accent|from|via|decoration)-(.+)$/.exec(word))) { const value = color(m[2]!); if (value) return ({ text: "color", bg: "background-color", border: "border-color", fill: "fill", stroke: "stroke", caret: "caret-color", accent: "accent-color", decoration: "text-decoration-color" } as Record<string, string>)[m[1]!] ? `${({ text: "color", bg: "background-color", border: "border-color", fill: "fill", stroke: "stroke", caret: "caret-color", accent: "accent-color", decoration: "text-decoration-color" } as Record<string, string>)[m[1]!]}:${value}` : m[1] === "from" ? `--from:${value}` : `--stops:var(--from),${value},var(--to)`; }
  if ((m = /^border-([trblxy])(?:-(\d))?$/.exec(word))) { const wide = `${m[2] ?? 1}px`; return { t: ["top"], r: ["right"], b: ["bottom"], l: ["left"], x: ["left", "right"], y: ["top", "bottom"] }[m[1]!]!.map((one) => `border-${one}-width:${wide}`).join(";"); }
  if ((m = /^border-([248])$/.exec(word))) return `border-width:${m[1]}px`;
  if ((m = /^rounded(?:-([trbl]))?(?:-(none|sm|md|lg|xl|2xl|full))?$/.exec(word))) { const value = ROUND[m[2] ?? ""]!; return m[1] ? { t: ["top-left", "top-right"], b: ["bottom-left", "bottom-right"], l: ["top-left", "bottom-left"], r: ["top-right", "bottom-right"] }[m[1]]!.map((one) => `border-${one}-radius:${value}`).join(";") : `border-radius:${value}`; }
  if ((m = /^rounded-(\[.+\])$/.exec(word))) return `border-radius:${any(m[1]!)}`;
  if ((m = /^leading-(\d+|\[.+\])$/.exec(word))) return `line-height:${m[1]!.startsWith("[") ? any(m[1]!) : size(m[1]!)}`;
  if ((m = /^tracking-(\[.+\])$/.exec(word))) return `letter-spacing:${any(m[1]!)}`;
  if ((m = /^opacity-(\d+)$/.exec(word))) return `opacity:${Number(m[1]) / 100}`;
  if ((m = /^z-(\d+)$/.exec(word))) return `z-index:${m[1]}`;
  if ((m = /^duration-(\d+)$/.exec(word))) return `transition-duration:${m[1]}ms`;
  if ((m = /^delay-(\d+)$/.exec(word))) return `transition-delay:${m[1]}ms`;
  if ((m = /^scale-(\d+|\[.+\])$/.exec(word))) return `scale:${m[1]!.startsWith("[") ? any(m[1]!) : Number(m[1]) / 100}`;
  if ((m = /^rotate-(\d+)$/.exec(word))) return `rotate:${minus ? "-" : ""}${m[1]}deg`;
  if ((m = /^translate-([xy])-(.+)$/.exec(word))) return `--t${m[1]}:${minus ? `calc(${size(m[2]!)} * -1)` : size(m[2]!)};${MOVE}`;
  if ((m = /^line-clamp-(\d+)$/.exec(word))) return `overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${m[1]}`;
  if ((m = /^grid-(cols|rows)-(.+)$/.exec(word))) return `grid-template-${m[1] === "cols" ? "columns" : "rows"}:${m[2]!.startsWith("[") ? any(m[2]!) : `repeat(${m[2]},minmax(0,1fr))`}`;
  if ((m = /^(col|row)-span-(\d+)$/.exec(word))) return `grid-${m[1] === "col" ? "column" : "row"}:span ${m[2]}`;
  if ((m = /^shadow-(\[.+\])$/.exec(word))) return `box-shadow:${any(m[1]!)}`;
  if ((m = /^ring-(\d)$/.exec(word))) return `box-shadow:0 0 0 ${m[1]}px var(--ring,currentColor)`;
  if ((m = /^outline-offset-(\d|\[.+\])$/.exec(word))) return `outline-offset:${m[1]!.startsWith("[") ? any(m[1]!) : `${m[1]}px`}`;
  if ((m = /^underline-offset-(\d)$/.exec(word))) return `text-underline-offset:${m[1]}px`;
  if ((m = /^(from|to)-(.+)$/.exec(word))) { const value = color(m[2]!); return value && `--${m[1]}:${value}`; }
  if ((m = /^\[([a-z-]+):(.+)\]$/.exec(word))) return `${m[1]}:${m[2]!.replace(/_/g, " ")}`;
  return null;
}
/** Things that style children rather than the element. */
const CHILDREN: Record<string, [string, string]> = { "divide-y": [" > :not(:last-child)", "border-bottom-width:1px;border-color:var(--divide,var(--line))"], "space-y-2": [" > :not(:last-child)", "margin-bottom:.5rem"], "space-y-2.5": [" > :not(:last-child)", "margin-bottom:.625rem"], "space-y-3": [" > :not(:last-child)", "margin-bottom:.75rem"], "space-y-4": [" > :not(:last-child)", "margin-bottom:1rem"], "space-y-1.5": [" > :not(:last-child)", "margin-bottom:.375rem"], "space-y-1": [" > :not(:last-child)", "margin-bottom:.25rem"] };
const WHEN: Record<string, [number, string | null, string?]> = {
  "group-hover": [1, ".group:hover &", "@media (hover:hover)"], "group-active": [1, ".group:active &"], placeholder: [1, "&::placeholder"], "focus-visible": [3, "&:focus-visible"], hover: [2, "&:hover", "@media (hover:hover)"], focus: [3, "&:focus"], "focus-within": [1, "&:focus-within"], active: [4, "&:active"], disabled: [5, "&:disabled"], backdrop: [1, "&::backdrop"], file: [1, "&::file-selector-button"], first: [1, "&:first-child"], last: [1, "&:last-child"], "data-highlighted": [3, "&[data-highlighted]"], "data-[state=open]": [3, "&[data-state=open]"], open: [3, "&[open]"],
  "max-xl": [10, null, "@media (width < 80rem)"], "max-lg": [11, null, "@media (width < 64rem)"], "max-md": [12, null, "@media (width < 48rem)"], "max-sm": [13, null, "@media (width < 40rem)"], sm: [14, null, "@media (width >= 40rem)"], md: [15, null, "@media (width >= 48rem)"], lg: [16, null, "@media (width >= 64rem)"], xl: [17, null, "@media (width >= 80rem)"], dark: [18, null, "@media (prefers-color-scheme: dark)"], "motion-reduce": [19, null, "@media (prefers-reduced-motion: reduce)"],
};
/** Shorthands first, so the narrower class wins, as Tailwind sorts them. */
const ORDER = [/^(inset|m|p|size|border|rounded|gap|overflow|transition|flex|line-clamp)(-|$)(?![trblxy]-)/, /^-?(inset-[xy]|m[xy]|p[xy]|gap-[xy]|border-[xy]|w|h)(-|$)/];
const rank = (name: string) => { const bare = name.replace(/^-/, ""); return ORDER[0]!.test(bare) ? 0 : ORDER[1]!.test(name) ? 1 : 2; };

const words = new Set<string>();
for (const file of [...new Glob("project/**/*.{ts,tsx}").scanSync(here), ...new Glob("parts/*.{ts,tsx}").scanSync(here), "serve.tsx"]) {
  const text = readFileSync(`${here}/${file}`, "utf8").replace(/^import .*$/gm, "");
  for (const quote of text.matchAll(/"([^"\n]*)"|`([^`]*)`/g)) for (const word of (quote[1] ?? quote[2] ?? "").split(/[\s$]+/)) if (/^[!\w[\]&:>*./()%#,+='~@-]+$/.test(word)) words.add(word);
}
const out: { order: number; at: string | undefined; css: string }[] = []; const unknown: string[] = [];
const escape = (name: string) => name.replace(/[^\w-]/g, (letter) => `\\${letter}`).replace(/^(\d)/, "\\3$1 ");
for (const word of [...words].sort()) {
  const parts: string[] = []; let depth = 0; let last = 0;
  for (let at = 0; at < word.length; at += 1) { if ("[(".includes(word[at]!)) depth += 1; if ("])".includes(word[at]!)) depth -= 1; if (word[at] === ":" && !depth) { parts.push(word.slice(last, at)); last = at + 1; } }
  const name = word.slice(last); const kid = CHILDREN[name]; const body = kid ? kid[1] : rule(name);
  if (body === "") continue;
  const known = parts.every((part) => part in WHEN || /^\[.*&.*\]$/.test(part));
  if (body === null || !known) { if (parts.length && known || /^(text|bg|border|flex|grid|rounded|items|justify|font|m[trblxy]?|p[trblxy]?|w|h|gap|size|min|max|overflow|shadow|ring|leading|tracking|opacity|z|translate|scale|inset|space|divide|line|object|self|place|whitespace|break|cursor|select|transition|duration|animate|col|row)-[\w[\].%/-]+$/.test(name)) unknown.push(word); continue; }
  let selector = `.${escape(word)}`; let at: string | undefined; let order = 0;
  for (const part of parts.reverse()) { const rule = WHEN[part]; if (rule) { order += rule[0] * (rule[0] >= 10 ? 100 : 1); if (rule[1]) selector = rule[1].replace("&", selector); if (rule[2]) at = at ? `${at} and ${rule[2].slice(7)}` : rule[2]; } else { order += 6; selector = part.slice(1, -1).replace(/_/g, " ").replace(/&/g, selector); } }
  out.push({ order: order * 10 + rank(name), at, css: `${selector}${kid?.[0] ?? ""}{${body}}` });
}
out.sort((a, b) => a.order - b.order);
let sheet = ""; let open: string | undefined;
for (const { at, css } of out) { if (at !== open) { if (open) sheet += "}"; if (at) sheet += `${at}{`; open = at; } sheet += css; }
if (open) sheet += "}";

const globals = readFileSync(`${here}/project/globals.css`, "utf8").replace(/@import "tailwindcss";|@custom-variant[^;]*;/g, "").replace(/@theme inline \{[\s\S]*?\n\}/, "").replace(/@utility no-scrollbar \{[\s\S]*?\n\}/, ".no-scrollbar::-webkit-scrollbar{display:none}").replace(/\/\* Contribution calendar[\s\S]*$/, "");
const base = `/* OpenHub's own look: app/globals.css and the Tailwind classes its components use, made by demos/openhub/styles.ts. */
@layer reset,base,utilities;
@font-face{font-family:Geist;src:url(geist.woff2) format("woff2");font-weight:100 900;font-display:block}
@font-face{font-family:"Geist Mono";src:url(geist-mono.woff) format("woff");font-weight:100 900;font-display:block}
@font-face{font-family:Newsreader;src:url(newsreader.woff) format("woff");font-weight:100 900;font-display:block}
:root{--font-sans:Geist,ui-sans-serif,system-ui,sans-serif;--font-mono:"Geist Mono",ui-monospace,"SF Mono",Menlo,monospace;--font-serif:Newsreader,"Iowan Old Style",Georgia,serif}
@layer reset{*,::before,::after,::backdrop,::file-selector-button{box-sizing:border-box;margin:0;padding:0;border:0 solid;border-color:currentColor}html{line-height:1.5}hr{height:0;color:inherit;border-top-width:1px}h1,h2,h3,h4{font-size:inherit;font-weight:inherit}a{color:inherit;text-decoration:inherit}b,strong{font-weight:bolder}code,pre{font-family:var(--font-mono);font-size:1em}table{text-indent:0;border-color:inherit;border-collapse:collapse}ol,ul,menu{list-style:none}img,svg,video,canvas{display:block;vertical-align:middle}img,video{max-width:100%;height:auto}button,input,select,textarea{font:inherit;letter-spacing:inherit;color:inherit;border-radius:0;background-color:transparent;opacity:1}button{cursor:pointer}button:disabled{cursor:default}::placeholder{opacity:1}textarea{resize:vertical}::-webkit-search-decoration{-webkit-appearance:none}[hidden]{display:none!important}@keyframes pulse{50%{opacity:.5}}@keyframes spin{to{transform:rotate(360deg)}}}
`;
const own = readFileSync(`${here}/demo.css`, "utf8");
const sheets = `${base}@layer utilities{${sheet}}${globals}${own}`.replace(/\/\*(?! OpenHub's own)[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "\n").replace(/\n+/g, "\n").replace(/([{;,:]) /g, (all, one, at, whole) => all).trim();
writeFileSync(`${here}/../../public/demos/openhub/style.css`, `${sheets}\n`);
console.log(out.length, "classes,", Math.round(sheets.length / 1024), "KB"); if (unknown.length) console.log("unknown:", unknown.join("  "));
