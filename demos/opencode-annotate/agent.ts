import type { Files } from "./site";
/** A scripted coding agent. It gets the prompt the plugin writes, and nothing else, and edits the page's two files. */
export type Edit = { file: keyof Files; before: string; after: string };
export type Turn = { edits: Edit[]; say: string; could: boolean };

const colours: Record<string, string> = { orange: "#ea6a2a", red: "#d63f3a", green: "#2f9459", blue: "#2f6fe0", navy: "#1c2a4f", yellow: "#f6c944", purple: "#7a4fd0", violet: "#7a4fd0", pink: "#ef7fa9", teal: "#1f8f88", turquoise: "#35b8b0", brown: "#8a5a3a", black: "#16181d", white: "#ffffff", grey: "#8a8f9b", gray: "#8a8f9b", gold: "#dba62c", cream: "#fbf4df", lilac: "#b9a4ea", mint: "#9fdcc0", peach: "#f9bd98" };
const flat = (text: string) => text.replace(/\s+/g, "").toLowerCase();

/** What the plugin wrote, read back. */
export function read(prompt: string) {
  return prompt.split(/\*\*Element\*\*: /).slice(1).map((part) => ({
    selector: /^`([^`]*)`/.exec(part)?.[1] ?? "",
    text: /\*\*Element Text\*\*: "([\s\S]*?)"\n\*\*Element Position/.exec(part)?.[1] ?? "",
    wish: (/\*\*User Annotation\*\*:\n([\s\S]*?)\n(?:\n### Annotation \d+\n?$|\n\n---\n)/.exec(part)?.[1] ?? part.split("**User Annotation**:\n")[1] ?? "").trim(),
  }));
}

class Source {
  doc: Document;
  constructor(public files: Files) { this.doc = new DOMParser().parseFromString(files["index.html"], "text/html"); }
  /** The client counts an element among its own kind, so its nth-child is looked up that way. */
  find(selector: string, text: string): Element[] {
    if (selector.startsWith("area selection")) {
      const all = flat(text); if (!all) return [];
      const inside = [...this.doc.body.querySelectorAll("*")].filter((one) => { const own = flat(one.textContent ?? ""); return own && all.includes(own); });
      return inside.filter((one) => !inside.some((other) => other !== one && other.contains(one)));
    }
    if (!selector || selector === "html") return [this.doc.body];
    try { const one = this.doc.querySelector(selector.replace(/:nth-child\((\d+)\)/g, ":nth-of-type($1)")); if (one) return [one]; } catch { /* not a selector */ }
    return [...this.doc.body.querySelectorAll("*")].filter((one) => text && flat(one.textContent ?? "") === flat(text)).slice(-1);
  }
  rules() { return [...this.files["styles.css"].matchAll(/([^{}]+)\{([^}]*)\}/g)].map((hit) => ({ selector: hit[1].trim(), body: hit[2], at: hit.index + hit[1].length + 1 })); }
  get(element: Element, name: string, passed = false): string | undefined {
    const hit = this.rules().filter((rule) => element.matches(rule.selector)).map((rule) => new RegExp(`(?:^|[\\s;])${name}:\\s*([^;]+)`).exec(rule.body)?.[1]).filter(Boolean).pop();
    return hit ?? (passed && element.parentElement ? this.get(element.parentElement, name, true) : undefined);
  }
  name(element: Element) {
    let out = ""; let now: Element | null = element;
    while (now && now !== this.doc.body) {
      const tag = now.classList[0] ? `.${now.classList[now.classList.length - 1]}` : now.tagName.toLowerCase();
      const same = [...(now.parentElement?.children ?? [])].filter((one) => one.matches(tag));
      const part = same.length > 1 ? `${tag}:nth-of-type(${[...now.parentElement!.children].filter((one) => one.tagName === now!.tagName).indexOf(now) + 1})` : tag;
      out = out ? `${part} ${out}` : part;
      if (this.doc.querySelectorAll(out).length === 1) return out;
      now = now.parentElement;
    }
    return out || "body";
  }
  set(element: Element, name: string, value: string) {
    const css = this.files["styles.css"];
    const rule = this.rules().filter((one) => element.matches(one.selector) && this.doc.querySelectorAll(one.selector).length === 1).pop();
    if (!rule) { this.files["styles.css"] = `${css}${this.name(element)} {\n  ${name}: ${value};\n}\n`; return; }
    const has = new RegExp(`(^|[\\s;])(${name}:\\s*)[^;]+`);
    const body = has.test(rule.body) ? rule.body.replace(has, `$1$2${value}`) : rule.body.includes("\n") ? `${rule.body}  ${name}: ${value};\n` : `${rule.body.trimEnd()} ${name}: ${value}; `;
    this.files["styles.css"] = css.slice(0, rule.at) + body + css.slice(rule.at + rule.body.length);
  }
  /** Changes the words where they stand, and leaves the rest of the file alone. */
  write(element: Element, make: (html: string) => string) {
    const html = this.files["index.html"]; const open = `<${element.tagName.toLowerCase()}`;
    const nth = [...this.doc.body.querySelectorAll(element.tagName)].indexOf(element); if (nth < 0) return false;
    let at = -1; for (let n = 0; n <= nth; n += 1) { at += 1; do at = html.indexOf(open, at + (n ? 1 : 0)); while (at >= 0 && /[\w-]/.test(html[at + open.length]) && (at += 1)); if (at < 0) return false; }
    const close = `</${element.tagName.toLowerCase()}>`; const end = html.indexOf(close, at);
    if (end < 0) return false;
    this.files["index.html"] = html.slice(0, at) + make(html.slice(at, end + close.length)) + html.slice(end + close.length);
    this.doc = new DOMParser().parseFromString(this.files["index.html"], "text/html");
    return true;
  }
}
const light = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 158; };
const shade = (hex: string, by: number) => `#${[1, 3, 5].map((at) => Math.round(Math.max(0, Math.min(255, parseInt(hex.slice(at, at + 2), 16) * (by < 0 ? 1 + by : 1 - by) + (by > 0 ? 255 * by : 0)))).toString(16).padStart(2, "0")).join("")}`;
const grow = (value: string, by: number) => value.replace(/[\d.]+(?=px)|(?<![\d.])0(?![\d.a-z])/g, (n) => (Number(n) ? String(Math.max(1, Math.round(Number(n) * by))) : n));

/** One comment on one element. Returns what was done, in words, or nothing. */
function grant(source: Source, element: Element, wish: string): string[] {
  const done: string[] = [];
  /* new words are set apart first, so that “say Red kite” is not taken for a colour */
  const asked = (words: RegExp) => words.test(wish.toLowerCase());
  const quoted = /["“'‘]([^"”]+?)["”'’](?=$|[\s.,!])/.exec(wish)?.[1];
  const to = quoted && asked(/\b(say|says|read|reads|text|word|wording|label|title|name|call|rename|change|replace|write|to)\b/) ? quoted : /\b(?:(?:should |to )?(?:say|read)s?|call (?:it|this|that)|re(?:name|word|write) (?:it |this |that )?(?:to|as)|(?:text|wording|label|name|words?|title|heading|copy) (?:should be|to|into|=))[:\s]+(.+)$/i.exec(wish)?.[1]?.replace(/[.”"']+$/, "");
  const said = (to ? wish.replace(to, " ") : wish).toLowerCase();
  const is = (words: RegExp) => words.test(said);
  const drawn = element.namespaceURI?.endsWith("svg") ?? false; const path = drawn && element.tagName.toLowerCase() === "path";
  const words = [...element.childNodes].some((one) => one.nodeType === 3 && one.textContent?.trim());

  if (is(/\b(remove|delete|get rid of|drop|take (this|it|that) (out|away|off))\b/) && !is(/\b(border|shadow|underline|space|padding|gap|bold)\b/)) { if (source.write(element, () => "")) { source.files["index.html"] = source.files["index.html"].replace(/\n[ \t]*(?=\n)/g, ""); return ["removed"]; } }
  if (is(/\b(hide|hidden|invisible)\b/)) { source.set(element, "display", "none"); return ["hidden"]; }

  /* colour */
  const hex = /#(?:[\da-f]{6}|[\da-f]{3})\b/i.exec(wish)?.[0]; const named = Object.keys(colours).find((one) => new RegExp(`\\b${one}\\b`).test(said));
  const fullHex = hex && (hex.length === 4 ? `#${[...hex.slice(1)].map((c) => c + c).join("")}` : hex).toLowerCase();
  const ground = source.get(element, "background");
  const behind = !path && (is(/\b(background|behind|fill)\b/) || (ground !== undefined && !is(/\b(text|words?|letters?|font)\b/)));
  const property = path ? "fill" : behind ? "background" : "color";
  const parts = drawn && !path ? [...element.querySelectorAll("path:not(.tail)")] : [element];
  let colour = fullHex ?? (named && colours[named]);
  if (!colour && is(/\b(darker|lighter|brighter|stronger contrast|more contrast|stand out|pop)\b/)) { const now = (behind ? ground : source.get(element, property, true)) ?? "#1c2a4f"; colour = is(/\b(stand out|pop)\b/) ? colours.orange : shade(now, is(/darker|contrast/) ? -0.35 : 0.35); }
  if (colour) {
    for (const part of parts) source.set(part, path || drawn ? "fill" : property, colour);
    if (property === "background" && element.textContent?.trim()) { /* the words on it stay readable */
      const inkNow = light(colour) ? "#1c2a4f" : "#ffffff";
      for (const one of [element, ...element.querySelectorAll("*")]) if (one === element || (source.get(one, "color") && !source.get(one, "background"))) if (words || !light(colour)) source.set(one, "color", inkNow);
    }
    done.push(named ?? (fullHex ? fullHex : is(/darker|contrast/) ? "darker" : is(/stand out|pop/) ? "orange" : "lighter"));
  }

  /* size */
  const px = /(\d{1,3})\s*px\b/.exec(said)?.[1]; const spacing = is(/\b(space|spacing|spaced|padding|margin|gap|room|breath\w*|air|airy|tight\w*|cramped|crowded|closer|apart)\b/);
  const up = is(/\b(bigger|larger|big|large|huge|enlarge|increase|taller|wider|grow)\b/); const down = is(/\b(smaller|small|tiny|shrink|reduce|decrease|less tall|narrower)\b/);
  if (!spacing && !is(/\bradius|corner|round/) && (up || down || px)) {
    const by = is(/\b(huge|much|way|a lot)\b/) ? (up ? 1.7 : 0.6) : up ? 1.35 : 0.78;
    if (path) { /* one piece of a drawing has no size of its own */ } else if (drawn) { source.set(element, "width", px ? `${px}px` : grow(source.get(element, "width") ?? "60px", by)); done.push(px ? `${px}px wide` : up ? "bigger" : "smaller"); } else if (words) {
      source.set(element, "font-size", px ? `${px}px` : grow(source.get(element, "font-size", true) ?? "15px", by));
      const pad = source.get(element, "padding"); if (pad && !px) source.set(element, "padding", grow(pad, by));
      done.push(px ? `${px}px` : up ? "bigger" : "smaller");
    } else { source.set(element, "zoom", px ? "1" : String(Math.round((up ? 1.2 : 0.85) * 100) / 100)); if (!px) done.push(up ? "bigger" : "smaller"); }
  }
  /* spacing */
  if (spacing && !drawn) {
    const less = is(/\b(less|tight\w*|closer|reduce|smaller|remove|no)\b/) && !is(/\btoo (tight|close)|cramped|crowded/); const by = less ? 0.5 : 1.7;
    const gap = source.get(element, "gap"); const name = is(/\bmargin|above|below|under\b/) ? (is(/\babove\b/) ? "margin-top" : "margin-bottom") : gap && !is(/\bpadding|inside\b/) ? "gap" : "padding";
    source.set(element, name, px ? `${px}px` : grow(source.get(element, name) ?? (less ? "4px" : "10px"), by)); done.push(less ? "tighter" : "more space");
  }
  /* shape and letters */
  if (!drawn) {
    if (is(/\b(round|rounder|rounded|pill|corners?)\b/) && !is(/\bsquare|sharp/)) { source.set(element, "border-radius", px ? `${px}px` : is(/pill|fully/) ? "99px" : grow(source.get(element, "border-radius") ?? "8px", 2.5)); done.push("rounder"); } else if (is(/\b(square|sharp)\b/)) { source.set(element, "border-radius", "0"); done.push("square"); }
    if (is(/\b(bold|bolder|heavier)\b/)) { source.set(element, "font-weight", is(/\b(not|less|no|un)\b/) ? "400" : "800"); done.push(is(/\b(not|less|no)\b/) ? "lighter" : "bold"); } else if (is(/\b(thin|thinner|light weight|regular)\b/)) { source.set(element, "font-weight", "400"); done.push("lighter"); }
    if (is(/\bitalic\b/)) { source.set(element, "font-style", "italic"); done.push("italic"); }
    if (is(/\b(uppercase|upper case|all caps|capitals)\b/)) { source.set(element, "text-transform", "uppercase"); done.push("in capitals"); }
    if (is(/\bunderline\b/)) { const off = is(/\b(remove|no|without|drop)\b/); source.set(element, "text-decoration", off ? "none" : "underline"); done.push(off ? "no underline" : "underlined"); }
    if (is(/\bshadow\b/)) { source.set(element, "box-shadow", "0 6px 18px rgba(28, 42, 79, 0.22)"); done.push("with a shadow"); }
    if (is(/\b(border|outline)\b/)) { const off = is(/\b(remove|no|without|drop)\b/); source.set(element, "border", off ? "none" : "2px solid currentColor"); done.push(off ? "no border" : "with a border"); }
  }
  if (is(/\b(transparent|faded?|fainter|see.?through)\b/)) { source.set(element, "opacity", "0.5"); done.push("fainter"); }
  /* wording, last, as it reads the file again */
  if (to) {
    const inside = words ? element : [...element.querySelectorAll("*")].find((one) => !one.children.length && one.textContent?.trim());
    const safe = to.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    if (inside && source.write(inside, (html) => html.replace(/>[\s\S]*</, () => `>${safe}<`))) done.push(`says “${to}”`);
  }
  return done;
}

const list = (all: string[]) => (all.length < 2 ? all.join("") : `${all.slice(0, -1).join(", ")} and ${all[all.length - 1]}`);
const can = "I can change colour, size, spacing, wording, corners and bold, or hide something.";
export function work(prompt: string, files: Files): { turn: Turn; files: Files } {
  const source = new Source({ ...files }); const lines: string[] = []; let could = true;
  const asks = read(prompt);
  for (const ask of asks) {
    const found = source.find(ask.selector, ask.text);
    const what = found.length === 1 ? source.name(found[0]) : `${found.length} elements`;
    const done = found.length ? [...new Set(found.map((one) => source.name(one)).reverse().flatMap((name) => { const one = source.doc.querySelector(name); return one ? grant(source, one, ask.wish) : []; }))] : [];
    if (done.length) lines.push(`\`${what}\`: ${list(done)}.`); else { could = false; lines.push(found.length ? `\`${what}\`: I can't do “${ask.wish.slice(0, 80)}”. I'm a small script, not a real model.` : "I couldn't find that in the page's files."); }
  }
  if (!could) lines.push(can);
  const edits = (["index.html", "styles.css"] as const).filter((file) => files[file] !== source.files[file]).map((file) => ({ file, before: files[file], after: source.files[file] }));
  return { turn: { edits, say: lines.join("\n"), could }, files: source.files };
}
/** The changed lines of a file with one line around them. */
export function diff(before: string, after: string) {
  const a = before.split("\n"); const b = after.split("\n");
  const long = a.map(() => new Uint16Array(b.length + 1)); long.push(new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i -= 1) for (let j = b.length - 1; j >= 0; j -= 1) long[i][j] = a[i] === b[j] ? long[i + 1][j + 1] + 1 : Math.max(long[i + 1][j], long[i][j + 1]);
  const all: { kind: " " | "-" | "+"; line: number; text: string }[] = []; let i = 0; let j = 0;
  while (i < a.length || j < b.length) { if (i < a.length && j < b.length && a[i] === b[j]) { all.push({ kind: " ", line: j + 1, text: a[i] }); i += 1; j += 1; } else if (i < a.length && (j >= b.length || long[i + 1][j] >= long[i][j + 1])) { all.push({ kind: "-", line: i + 1, text: a[i] }); i += 1; } else { all.push({ kind: "+", line: j + 1, text: b[j] }); j += 1; } }
  return all.filter((_, at) => all.slice(Math.max(0, at - 1), at + 2).some((one) => one.kind !== " "));
}
