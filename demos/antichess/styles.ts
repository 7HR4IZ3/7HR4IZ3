/** bun styles.ts : the project is styled with Tailwind, which isn't installed here, so this writes out the rules for just the classes its screens use, then adds the demo's own lines. */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
const here = import.meta.dir; const read = (name: string) => readFileSync(`${here}/${name}`, "utf8");
const source = [...readdirSync(`${here}/project/web`).filter((name) => name.endsWith("tsx")).map((name) => `project/web/${name}`), "arena.tsx", "main.tsx"].map(read).join("\n");
const words = [...new Set(source.split(/['"`\s{}]+/))].filter(Boolean);
const colour: Record<string, string> = {
  white: "#fff", black: "#000", transparent: "transparent",
  "zinc-100": "oklch(96.7% .001 286.375)", "zinc-200": "oklch(92% .004 286.32)", "zinc-300": "oklch(87.1% .006 286.286)", "zinc-400": "oklch(70.5% .015 286.067)", "zinc-500": "oklch(55.2% .016 285.938)", "zinc-600": "oklch(44.2% .017 285.786)", "zinc-700": "oklch(37% .013 285.805)", "zinc-800": "oklch(27.4% .006 286.033)", "zinc-900": "oklch(21% .006 285.885)",
  "emerald-300": "oklch(84.5% .143 164.978)", "emerald-400": "oklch(76.5% .177 163.223)", "emerald-500": "oklch(69.6% .17 162.48)", "emerald-600": "oklch(59.6% .145 163.225)", "emerald-950": "oklch(26.2% .051 172.552)",
  "amber-200": "oklch(92.4% .12 95.746)", "amber-300": "oklch(87.9% .169 91.605)", "amber-400": "oklch(82.8% .189 84.429)", "amber-500": "oklch(76.9% .188 70.08)", "orange-500": "oklch(70.5% .213 47.604)",
  "rose-200": "oklch(89.2% .058 10.001)", "rose-300": "oklch(81% .117 11.638)", "rose-400": "oklch(71.2% .194 13.428)", "rose-500": "oklch(64.5% .246 16.439)",
  "violet-300": "oklch(81.1% .111 293.571)", "violet-500": "oklch(60.6% .25 292.717)", "violet-600": "oklch(54.1% .281 293.009)", "blue-400": "oklch(70.7% .165 254.624)", "blue-500": "oklch(62.3% .214 259.815)",
  ...Object.fromEntries(["background", "foreground", "primary", "primary-foreground", "secondary", "secondary-foreground", "destructive", "destructive-foreground", "accent", "accent-foreground", "muted", "muted-foreground", "border", "input", "ring"].map((name) => [name, `hsl(var(--${name}))`])),
};
const tint = (value: string) => { const [name, part] = value.split("/"); const base = name.startsWith("[#") ? name.slice(1, -1) : colour[name]; if (!base) return; const amount = part && (part.startsWith("[") ? Number(part.slice(1, -1)) * 100 : Number(part)); return amount === undefined ? base : `color-mix(in oklab,${base} ${+amount.toFixed(2)}%,transparent)`; };
const size = (value: string) => value === "full" ? "100%" : value === "px" ? "1px" : value === "screen" ? "100vh" : value === "auto" ? "auto" : /^\[.+\]$/.test(value) ? value.slice(1, -1) : /^\d+\/\d+$/.test(value) ? `${(100 * Number(value.split("/")[0])) / Number(value.split("/")[1])}%` : /^[\d.]+$/.test(value) ? `${Number(value) / 4}rem` : undefined;
const fixed: Record<string, string> = {
  flex: "display:flex", grid: "display:grid", block: "display:block", hidden: "display:none", "inline-flex": "display:inline-flex", relative: "position:relative", absolute: "position:absolute", fixed: "position:fixed", sticky: "position:sticky",
  "flex-1": "flex:1", "flex-col": "flex-direction:column", "flex-wrap": "flex-wrap:wrap", "items-center": "align-items:center", "items-start": "align-items:flex-start", "justify-between": "justify-content:space-between", "justify-center": "justify-content:center", "justify-end": "justify-content:flex-end",
  border: "border-width:1px", "border-2": "border-width:2px", "border-b": "border-bottom-width:1px", "border-t": "border-top-width:1px", "border-r": "border-right-width:1px", "border-dashed": "border-style:dashed",
  rounded: "border-radius:.25rem", "rounded-md": "border-radius:calc(var(--radius) - 2px)", "rounded-lg": "border-radius:var(--radius)", "rounded-xl": "border-radius:calc(var(--radius) + 4px)", "rounded-2xl": "border-radius:1rem", "rounded-3xl": "border-radius:1.5rem", "rounded-full": "border-radius:999px", "rounded-r-full": "border-radius:0 999px 999px 0",
  "text-xs": "font-size:.75rem;line-height:1rem", "text-sm": "font-size:.875rem;line-height:1.25rem", "text-base": "font-size:1rem;line-height:1.5rem", "text-lg": "font-size:1.125rem;line-height:1.75rem", "text-xl": "font-size:1.25rem;line-height:1.75rem", "text-5xl": "font-size:3rem;line-height:1", "text-left": "text-align:left", "text-center": "text-align:center", "text-right": "text-align:right",
  "font-medium": "font-weight:500", "font-semibold": "font-weight:600", "font-bold": "font-weight:700", "font-black": "font-weight:900", "font-mono": "font-family:ui-monospace,Menlo,Consolas,monospace", "tracking-tight": "letter-spacing:-.025em", "tracking-wide": "letter-spacing:.025em", "tracking-wider": "letter-spacing:.05em", "tracking-widest": "letter-spacing:.1em", uppercase: "text-transform:uppercase", truncate: "overflow:hidden;text-overflow:ellipsis;white-space:nowrap", "whitespace-nowrap": "white-space:nowrap", underline: "text-decoration-line:underline", "underline-offset-4": "text-underline-offset:4px",
  "overflow-hidden": "overflow:hidden", "overflow-y-auto": "overflow-y:auto", "cursor-pointer": "cursor:pointer", "cursor-not-allowed": "cursor:not-allowed", "pointer-events-none": "pointer-events:none", "shrink-0": "flex-shrink:0", "outline-none": "outline:none",
  shadow: "box-shadow:0 1px 3px #0000001a,0 1px 2px -1px #0000001a", "shadow-sm": "box-shadow:0 1px 3px #0000001a,0 1px 2px -1px #0000001a", "shadow-lg": "box-shadow:0 10px 15px -3px var(--glow,#0000001a),0 4px 6px -4px var(--glow,#0000001a)", "shadow-2xl": "box-shadow:0 25px 50px -12px var(--glow,#00000040)", "ring-1": "box-shadow:0 0 0 1px hsl(var(--ring))",
  "backdrop-blur-sm": "backdrop-filter:blur(8px)", "backdrop-blur-xl": "backdrop-filter:blur(24px)", "blur-2xl": "filter:blur(40px)", "blur-3xl": "filter:blur(64px)", "bg-clip-text": "-webkit-background-clip:text;background-clip:text",
  "bg-gradient-to-br": "background-image:linear-gradient(to bottom right,var(--from),var(--via,var(--to,transparent)),var(--to,transparent))", "bg-gradient-to-r": "background-image:linear-gradient(to right,var(--from),var(--via,var(--to,transparent)),var(--to,transparent))",
  "transition-all": "transition:all .15s cubic-bezier(.4,0,.2,1)", "transition-colors": "transition:color .15s,background-color .15s,border-color .15s", "transition-opacity": "transition:opacity .15s", "transition-transform": "transition:transform .15s", "duration-200": "transition-duration:.2s", "duration-300": "transition-duration:.3s",
  "animate-pulse": "animation:pulse 2s cubic-bezier(.4,0,.6,1) infinite", "animate-spin": "animation:spin 1s linear infinite", "animate-in": "animation:arrive .2s ease-out",
  "scale-105": "scale:1.05", "scale-95": "scale:.95", "-translate-y-1/2": "translate:0 -50%", "translate-x-1": "translate:.25rem 0", "mx-auto": "margin-inline:auto", "max-w-md": "max-width:28rem", "max-w-2xl": "max-width:42rem", "max-w-7xl": "max-width:80rem", "min-h-screen": "min-height:100vh", "-z-10": "z-index:-10",
};
const sides: Record<string, string> = { p: "padding", px: "padding-inline", py: "padding-block", pt: "padding-top", pl: "padding-left", m: "margin", mt: "margin-top", mb: "margin-bottom", mr: "margin-right", w: "width", h: "height", gap: "gap", top: "top", bottom: "bottom", left: "left", right: "right", inset: "inset", "inset-y": "inset-block", "max-h": "max-height", "max-w": "max-width" };
const plain = (name: string): string | undefined => {
  if (fixed[name]) return fixed[name];
  const cut = name.match(/^(-?[a-z]+(?:-[xyhw](?=-))?)-(.+)$/); if (!cut) return;
  const [, kind, value] = cut;
  if (kind === "size") return `width:${size(value)};height:${size(value)}`;
  if (kind === "space-y") return `>*+*:margin-top:${size(value)}`;
  if (kind === "grid" && value.startsWith("cols-")) { const many = value.slice(5); return `grid-template-columns:${many.startsWith("[") ? many.slice(1, -1).replaceAll("_", " ") : `repeat(${many},minmax(0,1fr))`}`; }
  if (kind === "z") return `z-index:${value}`;
  if (kind === "opacity") return `opacity:${Number(value) / 100}`;
  if (kind === "text" && /^\[\d+px\]$/.test(value)) return `font-size:${value.slice(1, -1)}`;
  const shade = tint(value);
  if (shade) { const to: Record<string, string> = { bg: "background-color", text: "color", border: "border-color", fill: "fill", from: "--from", via: "--via", to: "--to", shadow: "--glow", ring: "--ring-colour" }; if (to[kind]) return `${to[kind]}:${shade}`; }
  if (sides[kind] && size(value) !== undefined) return `${sides[kind]}:${size(value)}`;
  return undefined;
};
const missing: string[] = []; const out: Record<string, string[]> = { base: [], hover: [], sm: [], md: [], lg: [] };
const order = Object.keys(fixed);
for (const word of words.sort((a, b) => (order.indexOf(a.split(":").pop()!) + 1 || 999) - (order.indexOf(b.split(":").pop()!) + 1 || 999))) {
  const name = word.match(/^((?:[a-z-]+:|\[&_svg\]:)*)(.+)$/); if (!name) continue;
  const rule = plain(name[2]); const marks = name[1].split(":").filter(Boolean);
  if (!rule) { if (/^(?:[a-z-]+:)*(?:bg|text|border|from|to|via|h|w|p[xytl]?|m[xytbr]?|gap|rounded|max|min|z|top|left|right|bottom|flex|items|justify|hover|md|sm|lg|shadow|ring|tracking|font|opacity)-[\w./[\]#%(),-]+$/.test(word)) missing.push(word); continue; }
  let at = `.${word.replace(/[^\w-]/g, "\\$&")}`; let sheet = "base";
  for (const mark of marks) { if (["sm", "md", "lg"].includes(mark)) sheet = mark; else if (mark === "[&_svg]") at += " svg"; else if (mark === "group-hover") { at = `.group:hover ${at}`; sheet = "hover"; } else if (["hover", "active", "disabled", "focus-visible", "focus"].includes(mark)) { at += `:${mark}`; if (mark === "hover") sheet = "hover"; } }
  const [inner, declared] = rule.startsWith(">*+*:") ? [`${at}>*+*`, rule.slice(5)] : [at, rule];
  out[sheet].push(`${inner}{${declared}}`);
}
const sheet = `${read("preflight.css").trim()}
${read("theme.css").trim()}
${out.base.join("")}@media(hover:hover){${out.hover.join("")}}@media(min-width:40rem){${out.sm.join("")}}@media(min-width:48rem){${out.md.join("")}}@media(min-width:64rem){${out.lg.join("")}}
${read("demo.css").trim()}
`;
writeFileSync(`${here}/../../public/demos/antichess/style.css`, sheet);
console.log(Math.round(sheet.length / 1024), "KB", missing.length ? `no rule for: ${missing.join(" ")}` : "");
