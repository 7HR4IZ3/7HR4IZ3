// Tailwind isn't installed here, so this turns the class names these projects use (Tailwind 3, shadcn's colour names and tailwindcss-animate) into the CSS Tailwind would give them.
// It names any class it doesn't know. Used by the styles.ts of time-tracker, socially and oauth-helper.
import { readFileSync, writeFileSync } from "node:fs";

const THEME = ["background", "foreground", "card", "card-foreground", "popover", "popover-foreground", "primary", "primary-foreground", "secondary", "secondary-foreground", "muted", "muted-foreground", "accent", "accent-foreground", "destructive", "destructive-foreground", "border", "input", "ring"];
const PALETTE: Record<string, string> = { black: "0 0 0", white: "255 255 255", "green-50": "240 253 244", "green-200": "187 247 208", "green-500": "34 197 94", "green-600": "22 163 74", "green-800": "22 101 52", "blue-100": "219 234 254", "blue-400": "96 165 250", "blue-500": "59 130 246", "blue-600": "37 99 235", "blue-800": "30 64 175", "purple-500": "168 85 247", "orange-500": "249 115 22", "sky-50": "240 249 255", "sky-300": "125 211 252", "yellow-200": "254 240 138", "red-50": "254 242 242", "red-300": "252 165 165", "red-500": "239 68 68", "slate-700": "51 65 85", "slate-900": "15 23 42" };
const color = (name: string): string | null => {
  const [base, alpha] = name.split("/") as [string, string?];
  const part = alpha ? ` / ${alpha.startsWith("[") ? alpha.slice(1, -1) : Number(alpha) / 100}` : "";
  return base === "transparent" ? "transparent" : base === "current" ? "currentColor" : THEME.includes(base) ? `hsl(var(--${base})${part})` : PALETTE[base] ? `rgb(${PALETTE[base]}${part})` : null;
};
const any = (value: string) => value.slice(1, -1).replace(/_/g, " ");
const size = (value: string): string | null => value.startsWith("[") ? any(value) : /^\d+(\.5)?$/.test(value) ? (value === "0" ? "0px" : `${Number(value) / 4}rem`) : value === "px" ? "1px" : value === "full" ? "100%" : value === "auto" ? "auto" : /^\d+\/\d+$/.test(value) ? `${(Number(value.split("/")[0]) / Number(value.split("/")[1])) * 100}%` : null;
const WIDE: Record<string, string> = { xs: "20rem", sm: "24rem", md: "28rem", lg: "32rem", xl: "36rem", "2xl": "42rem", "3xl": "48rem", "4xl": "56rem", none: "none", fit: "fit-content" };
const ROUND: Record<string, string> = { "": ".25rem", none: "0", sm: "calc(var(--radius) - 4px)", md: "calc(var(--radius) - 2px)", lg: "var(--radius)", xl: ".75rem", "2xl": "1rem", full: "9999px" };
const TEXT: Record<string, string> = { xs: ".75rem;line-height:1rem", sm: ".875rem;line-height:1.25rem", base: "1rem;line-height:1.5rem", lg: "1.125rem;line-height:1.75rem", xl: "1.25rem;line-height:1.75rem", "2xl": "1.5rem;line-height:2rem", "3xl": "1.875rem;line-height:2.25rem", "4xl": "2.25rem;line-height:2.5rem" };
const SHADOW: Record<string, string> = { sm: "0 1px 2px 0 rgb(0 0 0/.05)", "": "0 1px 3px 0 rgb(0 0 0/.1),0 1px 2px -1px rgb(0 0 0/.1)", md: "0 4px 6px -1px rgb(0 0 0/.1),0 2px 4px -2px rgb(0 0 0/.1)", lg: "0 10px 15px -3px rgb(0 0 0/.1),0 4px 6px -4px rgb(0 0 0/.1)" };
const PAINT = "box-shadow:var(--rg),var(--sh)"; const MOVE = "transform:translate(var(--tx),var(--ty)) scale(var(--sc))";
const EASE = "cubic-bezier(.4,0,.2,1)";
const FIXED: Record<string, string> = {
  block: "display:block", inline: "display:inline", flex: "display:flex", "inline-flex": "display:inline-flex", grid: "display:grid", hidden: "display:none", "table-cell": "display:table-cell", fixed: "position:fixed", static: "position:static", absolute: "position:absolute", relative: "position:relative", sticky: "position:sticky", invisible: "visibility:hidden",
  "flex-col": "flex-direction:column", "flex-row": "flex-direction:row", "flex-col-reverse": "flex-direction:column-reverse", "flex-wrap": "flex-wrap:wrap", "flex-1": "flex:1 1 0%", "shrink-0": "flex-shrink:0", grow: "flex-grow:1", "grow-0": "flex-grow:0",
  "items-start": "align-items:flex-start", "items-center": "align-items:center", "items-end": "align-items:flex-end", "justify-start": "justify-content:flex-start", "justify-center": "justify-content:center", "justify-end": "justify-content:flex-end", "justify-between": "justify-content:space-between",
  truncate: "overflow:hidden;text-overflow:ellipsis;white-space:nowrap", "whitespace-nowrap": "white-space:nowrap", "break-words": "overflow-wrap:break-word", "break-all": "word-break:break-all", "text-left": "text-align:left", "text-center": "text-align:center", "text-right": "text-align:right", uppercase: "text-transform:uppercase", capitalize: "text-transform:capitalize", underline: "text-decoration-line:underline",
  "font-normal": "font-weight:400", "font-medium": "font-weight:500", "font-semibold": "font-weight:600", "font-bold": "font-weight:700", "font-extrabold": "font-weight:800", "font-mono": 'font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono","Courier New",monospace', "tracking-tight": "letter-spacing:-.025em", "tracking-widest": "letter-spacing:.1em", "leading-none": "line-height:1", "leading-relaxed": "line-height:1.625",
  "overflow-hidden": "overflow:hidden", "overflow-auto": "overflow:auto", "overflow-y-auto": "overflow-y:auto", "select-none": "-webkit-user-select:none;user-select:none", "pointer-events-none": "pointer-events:none", "pointer-events-auto": "pointer-events:auto", "cursor-pointer": "cursor:pointer", "cursor-default": "cursor:default", "cursor-not-allowed": "cursor:not-allowed", "resize-none": "resize:none",
  border: "border-width:1px", "border-0": "border-width:0", "border-dashed": "border-style:dashed", "border-none": "border-style:none", "border-collapse": "border-collapse:collapse", "outline-none": "outline:2px solid transparent;outline-offset:2px", "object-cover": "object-fit:cover", "aspect-square": "aspect-ratio:1/1", "align-middle": "vertical-align:middle", "caption-bottom": "caption-side:bottom", "box-content": "box-sizing:content-box",
  "sr-only": "position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border-width:0", "not-sr-only": "position:static;width:auto;height:auto;padding:0;margin:0;overflow:visible;clip:auto;white-space:normal",
  "transition-colors": `transition:color .15s ${EASE},background-color .15s ${EASE},border-color .15s ${EASE},fill .15s,stroke .15s`, "transition-opacity": `transition:opacity .15s ${EASE}`, "transition-transform": `transition:transform .15s ${EASE}`, "transition-all": `transition:all .15s ${EASE}`, "transition-none": "transition:none",
  "animate-spin": "animation:spin 1s linear infinite", "animate-in": "animation:enter .15s;--eo:initial;--es:initial;--ex:initial;--ey:initial", "mx-auto": "margin-inline:auto", "ml-auto": "margin-left:auto", "mt-auto": "margin-top:auto", "min-h-screen": "min-height:100vh", "max-h-screen": "max-height:100vh", "h-auto": "height:auto", "w-auto": "width:auto", "bg-clip-text": "-webkit-background-clip:text;background-clip:text",
  "border-t-transparent": "border-top-color:transparent", "list-disc": "list-style-type:disc", "list-inside": "list-style-position:inside", container: "width:100%;margin-inline:auto;padding-inline:2rem", group: "", peer: "", "bg-gradient-to-r": "background-image:linear-gradient(to right,var(--stops))", "bg-gradient-to-br": "background-image:linear-gradient(to bottom right,var(--stops))",
};
const SIDES: Record<string, string[]> = { m: ["margin"], mx: ["margin-left", "margin-right"], my: ["margin-top", "margin-bottom"], mt: ["margin-top"], mr: ["margin-right"], mb: ["margin-bottom"], ml: ["margin-left"], p: ["padding"], px: ["padding-left", "padding-right"], py: ["padding-top", "padding-bottom"], pt: ["padding-top"], pr: ["padding-right"], pb: ["padding-bottom"], pl: ["padding-left"], w: ["width"], h: ["height"], size: ["width", "height"], "min-w": ["min-width"], "min-h": ["min-height"], "max-w": ["max-width"], "max-h": ["max-height"], gap: ["gap"], "gap-x": ["column-gap"], "gap-y": ["row-gap"], inset: ["inset"], "inset-x": ["left", "right"], "inset-y": ["top", "bottom"], top: ["top"], right: ["right"], bottom: ["bottom"], left: ["left"] };
function rule(name: string): string | null {
  if (name in FIXED) return FIXED[name]!;
  const minus = name.startsWith("-"); const word = minus ? name.slice(1) : name; let m: RegExpExecArray | null;
  if ((m = /^(min-w|min-h|max-w|max-h|gap-x|gap-y|gap|inset-x|inset-y|inset|size|mx|my|mt|mr|mb|ml|m|px|py|pt|pr|pb|pl|p|w|h|top|right|bottom|left)-(.+)$/.exec(word))) { const value = (/^(min-w|max-w|w)$/.test(m[1]!) && WIDE[m[2]!]) || size(m[2]!); return value === null ? null : SIDES[m[1]!]!.map((one) => `${one}:${minus ? `calc(${value} * -1)` : value}`).join(";"); }
  if ((m = /^text-\[([\d.]+(?:px|rem|em))\]$/.exec(word))) return `font-size:${m[1]}`;
  if ((m = /^text-(xs|sm|base|lg|xl|[234]xl)$/.exec(word))) return `font-size:${TEXT[m[1]!]}`;
  if ((m = /^shadow(?:-(sm|md|lg|\[.+\]))?$/.exec(word))) return `--sh:${m[1]?.startsWith("[") ? any(m[1]) : SHADOW[m[1] ?? ""]};${PAINT}`;
  if (word === "shadow-none") return `--sh:0 0 #0000;${PAINT}`;
  if ((m = /^ring-([12])$/.exec(word))) return `--rg:0 0 0 var(--ro) hsl(var(--background)),0 0 0 calc(${m[1]}px + var(--ro)) var(--rc);${PAINT}`;
  if ((m = /^ring-offset-(\d)$/.exec(word))) return `--ro:${m[1]}px`;
  if (word === "ring-offset-background") return "";
  if ((m = /^ring-(.+)$/.exec(word))) { const value = color(m[1]!); return value && `--rc:${value}`; }
  if ((m = /^(from|via|to)-(.+)$/.exec(word))) { const value = color(m[2]!); return value && (m[1] === "from" ? `--from:${value};--stops:var(--from),var(--to,transparent)` : m[1] === "via" ? `--stops:var(--from),${value},var(--to)` : `--to:${value}`); }
  if ((m = /^(text|bg|border|fill|stroke)-(.+)$/.exec(word))) { const value = color(m[2]!); if (value) return `${{ text: "color", bg: "background-color", border: "border-color", fill: "fill", stroke: "stroke" }[m[1]!]}:${value}`; }
  if ((m = /^border-([trblxy])(?:-(\d))?$/.exec(word))) { const wide = `${m[2] ?? 1}px`; return { t: ["top"], r: ["right"], b: ["bottom"], l: ["left"], x: ["left", "right"], y: ["top", "bottom"] }[m[1]!]!.map((one) => `border-${one}-width:${wide}`).join(";"); }
  if ((m = /^border-([248])$/.exec(word))) return `border-width:${m[1]}px`;
  if ((m = /^rounded(?:-([trbl]))?(?:-(none|sm|md|lg|xl|2xl|full))?$/.exec(word))) { const value = ROUND[m[2] ?? ""]!; return m[1] ? { t: ["top-left", "top-right"], b: ["bottom-left", "bottom-right"], l: ["top-left", "bottom-left"], r: ["top-right", "bottom-right"] }[m[1]]!.map((one) => `border-${one}-radius:${value}`).join(";") : `border-radius:${value}`; }
  if ((m = /^leading-(\d+)$/.exec(word))) return `line-height:${size(m[1]!)}`;
  if ((m = /^opacity-(\d+)$/.exec(word))) return `opacity:${Number(m[1]) / 100}`;
  if ((m = /^z-(?:(\d+)|\[(\d+)\])$/.exec(word))) return `z-index:${m[1] ?? m[2]}`;
  if ((m = /^duration-(\d+)$/.exec(word))) return `transition-duration:${m[1]}ms;animation-duration:${m[1]}ms`;
  if ((m = /^scale-(\d+)$/.exec(word))) return `--sc:${Number(m[1]) / 100};${MOVE}`;
  if ((m = /^translate-([xy])-(.+)$/.exec(word))) return `--t${m[1]}:${minus ? `calc(${size(m[2]!)} * -1)` : size(m[2]!)};${MOVE}`;
  if ((m = /^line-clamp-(\d+)$/.exec(word))) return `overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${m[1]}`;
  if ((m = /^grid-cols-(\d+)$/.exec(word))) return `grid-template-columns:repeat(${m[1]},minmax(0,1fr))`;
  if ((m = /^col-span-(\d+)$/.exec(word))) return `grid-column:span ${m[1]}/span ${m[1]}`;
  if ((m = /^underline-offset-(\d)$/.exec(word))) return `text-underline-offset:${m[1]}px`;
  if ((m = /^fade-in-(\d+)$/.exec(word))) return `--eo:${Number(m[1]) / 100}`;
  if ((m = /^zoom-in-(\d+)$/.exec(word))) return `--es:${Number(m[1]) / 100}`;
  if ((m = /^slide-in-from-(top|bottom|left|right)-(.+)$/.exec(word))) { const value = size(m[2]!); return `--e${/top|bottom/.test(m[1]!) ? "y" : "x"}:${/top|left/.test(m[1]!) ? `calc(${value} * -1)` : value}`; }
  return null;
}
const WHEN: Record<string, [number, string | null, string?]> = {
  "group-hover": [1, ".group:hover &", "@media (hover:hover)"], placeholder: [1, "&::placeholder"], file: [1, "&::file-selector-button"], first: [1, "&:first-child"], last: [1, "&:last-child"], "focus-within": [2, "&:focus-within"], hover: [3, "&:hover", "@media (hover:hover)"], focus: [4, "&:focus"], "focus-visible": [5, "&:focus-visible"], active: [6, "&:active"], disabled: [7, "&:disabled"], "peer-disabled": [1, ".peer:disabled ~ &"], "aria-selected": [6, "&[aria-selected=true]"],
  sm: [14, null, "@media (min-width:640px)"], md: [15, null, "@media (min-width:768px)"], lg: [16, null, "@media (min-width:1024px)"],
};
const ORDER = [/^(inset|m|p|size|border|rounded|gap|overflow|transition|flex|line-clamp|container|animate)(-|$)(?![trblxy](-|$))/, /^-?(inset-[xy]|m[xy]|p[xy]|gap-[xy]|border-[xy]|w|h|rounded-[trbl]|text-(xs|sm|base|lg|[234]?xl))(-|$)/];
const rank = (name: string) => (name === "container" ? 0 : ORDER[0]!.test(name.replace(/^-/, "")) ? 1 : ORDER[1]!.test(name) ? 2 : 3);
const escape = (name: string) => name.replace(/[^\w-]/g, (letter) => `\\${letter}`).replace(/^(\d)/, "\\3$1 ");

export function makeSheet({ files, globals, own, out: to, name }: { files: string[]; globals: string; own: string; out: string; name: string }) {
  const words = new Set<string>();
  for (const file of files) for (const quote of readFileSync(file, "utf8").replace(/^import .*$/gm, "").matchAll(/"([^"]*)"|`([^`]*)`/g)) for (const word of (quote[1] ?? quote[2] ?? "").split(/[\s$'{}?]+/)) if (/^[\w[\]&:>*./()%#,+='~@-]+$/.test(word)) words.add(word);
  const out: { order: number; at?: string; css: string }[] = []; const unknown: string[] = [];
  for (const word of [...words].sort()) {
    const parts: string[] = []; let depth = 0; let last = 0;
    for (let at = 0; at < word.length; at += 1) { if ("[(".includes(word[at]!)) depth += 1; if ("])".includes(word[at]!)) depth -= 1; if (word[at] === ":" && !depth) { parts.push(word.slice(last, at)); last = at + 1; } }
    const bare = word.slice(last);
    if (parts.includes("dark") || parts.some((one) => /state=closed|swipe/.test(one)) || /^(slide|fade|zoom)-out/.test(bare) || bare === "animate-out") continue;
    const space = /^space-([xy])-(.+)$/.exec(bare);
    const body = space && size(space[2]!) ? `margin-${space[1] === "x" ? "left" : "top"}:${size(space[2]!)}` : rule(bare);
    if (body === "") continue;
    const known = parts.every((part) => part in WHEN || /^\[.*&.*\]$/.test(part) || /^(data|aria)-\[.+\]$/.test(part) || /^group-\[/.test(part));
    if (body === null || !known) { if ((parts.length && known) || /^(text|bg|border|flex|grid|rounded|items|justify|font|m[trblxy]?|p[trblxy]?|w|h|gap|size|min|max|overflow|shadow|ring|leading|tracking|opacity|z|translate|scale|space|divide|object|whitespace|cursor|transition|duration|animate|col)-[\w[\].%/-]+$/.test(bare)) unknown.push(word); continue; }
    let selector = `.${escape(word)}`; let at: string | undefined; let order = 0;
    for (const part of parts.reverse()) {
      const when = WHEN[part];
      if (when) { order += when[0] * (when[0] >= 10 ? 100 : 1); if (when[1]) selector = when[1].replace("&", selector); if (when[2]) at = at ? `${at} and ${when[2].slice(7)}` : when[2]; }
      else if (part.startsWith("group-[")) { order += 6; selector = `.group${part.slice(7, -1)} ${selector}`; }
      else if (/^(data|aria)-\[/.test(part)) { order += 6; selector = `${selector}[${part.replace(/^(data|aria)-\[([^\]=]+)=?(.*)\]$/, (_, kind: string, key: string, value: string) => `${kind}-${key}${value && `="${value}"`}`)}]`; }
      else { order += 2; selector = part.slice(1, -1).replace(/_/g, " ").replace(/&/g, selector); }
    }
    out.push({ order: order * 10 + rank(bare), at, css: `${selector}${space ? " > :not([hidden]) ~ :not([hidden])" : ""}{${body}}` });
  }
  out.sort((a, b) => a.order - b.order);
  let sheet = ""; let open: string | undefined;
  for (const { at, css } of out) { if (at !== open) { if (open) sheet += "}"; if (at) sheet += `${at}{`; open = at; } sheet += css; }
  if (open) sheet += "}";
  const light = /:root\s*\{[^}]*\}/.exec(globals)![0].replace(/\s+/g, " ");
  const reset = `*,::before,::after{--sh:0 0 #0000;--rg:0 0 #0000;--ro:0px;--rc:hsl(var(--ring));--tx:0;--ty:0;--sc:1;box-sizing:border-box;border:0 solid hsl(var(--border))}html{line-height:1.5;-webkit-text-size-adjust:100%;tab-size:4;font-family:ui-sans-serif,system-ui,sans-serif,"Apple Color Emoji","Segoe UI Emoji","Segoe UI Symbol","Noto Color Emoji"}body{margin:0;line-height:inherit;background:hsl(var(--background));color:hsl(var(--foreground))}h1,h2,h3,h4,h5{font-size:inherit;font-weight:inherit}h1,h2,h3,h4,h5,p,pre,ul,ol,hr,figure{margin:0;padding:0}a{color:inherit;text-decoration:inherit}b,strong{font-weight:bolder}code,pre{font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono","Courier New",monospace;font-size:1em}table{text-indent:0;border-color:inherit;border-collapse:collapse}th{font-weight:inherit}ol,ul{list-style:none}img,svg{display:block;vertical-align:middle}button,input,select,textarea{font:inherit;color:inherit;margin:0;padding:0;border-radius:0}button{background:transparent;cursor:pointer}:disabled{cursor:default}::placeholder{opacity:1;color:#9ca3af}[hidden]{display:none!important}input[type=search]{-webkit-appearance:none}input[type=search]::-webkit-search-cancel-button{display:none}@keyframes spin{to{transform:rotate(360deg)}}@keyframes enter{from{opacity:var(--eo,1);transform:translate3d(var(--ex,0),var(--ey,0),0) scale3d(var(--es,1),var(--es,1),var(--es,1))}}`;
  const text = `/* ${name}: its own colours and the Tailwind classes its components use, made by styles.ts. */\n${light}\n${reset}\n${sheet}\n${own.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "\n").trim()}\n`;
  writeFileSync(to, text);
  console.log(name, out.length, "classes,", Math.round(text.length / 1024), "KB"); if (unknown.length) console.log("unknown:", unknown.join("  "));
}
