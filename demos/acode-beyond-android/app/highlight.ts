/** Small readers for the languages in the project, and the colours from Acode's own editor themes. */
import { tags as t } from "@lezer/highlight";
// @ts-ignore Acode's theme files, unchanged
import * as noctisLilac from "../project/cm/themes/noctisLilac.js"; import * as tokyoNight from "../project/cm/themes/tokyoNight.js"; import * as monokai from "../project/cm/themes/monokai.js"; import * as solarizedDark from "../project/cm/themes/solarizedDark.js";
type Rule = { tag: string | string[]; color?: string; fontStyle?: string; fontWeight?: string };
export type Theme = { config: Record<string, any>; rules: Map<string, string>; brackets: string[] };
/* Acode's default, One Dark, comes from a CodeMirror package, so its colours are written out here. */
const oneDark = { config: { dark: true, background: "#282c34", foreground: "#abb2bf", cursor: "#528bff", selection: "#3e4451", activeLine: "#6699ff0b", lineNumber: "#7d8799", lineNumberActive: "#7d8799", activeGutter: "#2c313a", matchingBracket: "#bad0f847", keyword: "#c678dd", string: "#98c379", number: "#d19a66", function: "#61afef", variable: "#e06c75", type: "#e5c07b", class: "#e5c07b", constant: "#d19a66" },
  rules: [{ tag: t.keyword, color: "#c678dd" }, { tag: [t.name, t.deleted, t.character, t.propertyName, t.macroName], color: "#e06c75" }, { tag: [t.function(t.variableName), t.labelName], color: "#61afef" }, { tag: [t.color, t.constant(t.name), t.standard(t.name)], color: "#d19a66" }, { tag: [t.definition(t.name), t.separator], color: "#abb2bf" }, { tag: [t.typeName, t.className, t.number, t.changed, t.annotation, t.modifier, t.self, t.namespace], color: "#e5c07b" }, { tag: [t.operator, t.operatorKeyword, t.url, t.escape, t.regexp, t.link, t.special(t.string)], color: "#56b6c2" }, { tag: [t.meta, t.comment], color: "#7d8799" }, { tag: [t.atom, t.bool, t.special(t.variableName)], color: "#d19a66" }, { tag: [t.processingInstruction, t.string, t.inserted], color: "#98c379" }] as Rule[] };
const parent: Record<string, string> = { lineComment: "comment", blockComment: "comment", docComment: "comment", variableName: "name", typeName: "name", tagName: "typeName", propertyName: "name", attributeName: "propertyName", className: "name", labelName: "name", namespace: "name", macroName: "name", attributeValue: "string", character: "string", integer: "number", bool: "literal", color: "literal", url: "literal", self: "keyword", null: "keyword", atom: "keyword", unit: "keyword", modifier: "keyword", operatorKeyword: "keyword", controlKeyword: "keyword", definitionKeyword: "keyword", moduleKeyword: "keyword", derefOperator: "operator", arithmeticOperator: "operator", logicOperator: "operator", compareOperator: "operator", definitionOperator: "operator", separator: "punctuation", bracket: "punctuation", angleBracket: "bracket", squareBracket: "bracket", paren: "bracket", brace: "bracket", documentMeta: "meta", annotation: "meta", processingInstruction: "meta" };
const up = (name: string): string[] => name ? [name, ...up(parent[name])] : [];
/* As in CodeMirror: a changed tag falls back through its simpler forms, then through its parents. */
const chain = (tag: string) => { const mods: string[] = []; let inner = tag, hit; while ((hit = inner.match(/^(\w+)\((.*)\)$/))) { mods.push(hit[1]); inner = hit[2]; } return up(inner).flatMap((name) => mods.length === 2 ? [`${mods[0]}(${mods[1]}(${name}))`, `${mods[0]}(${name})`, `${mods[1]}(${name})`, name] : mods.length ? [`${mods[0]}(${name})`, name] : [name]); };
function made(config: any, rules: Rule[]): Theme {
  const map = new Map<string, string>(); for (const { tag, color } of rules) if (color) for (const one of [tag].flat()) if (typeof one === "string") map.set(one, color);
  /* Acode's rainbow brackets (src/cm/rainbowBrackets.ts) */
  const colors: string[] = []; for (const key of ["keyword", "type", "class", "function", "string", "number", "constant", "variable", "foreground"]) { const color = String(config[key] ?? "").toLowerCase(); if (/^#([\da-f]{3}|[\da-f]{6})$/.test(color) && !colors.includes(color) && colors.length < 6) colors.push(color); }
  return { config, rules: map, brackets: colors };
}
const read = (file: any) => made(file.config, file[Object.keys(file).find((key) => /HighlightStyle$/.test(key))!]);
export const themes: Record<string, Theme> = { one_dark: made(oneDark.config, oneDark.rules), noctisLilac: read(noctisLilac), tokyoNight: read(tokyoNight), monokai: read(monokai), solarizedDark: read(solarizedDark) };

type Token = [number, number, string]; type Reader = (text: string, from: number, to: number, out: Token[]) => void;
const definers = /^(const|let|var|function|class|extends|default)$/, control = /^(return|if|else|for|while|do|switch|case|break|continue|throw|try|catch|finally|await|yield|of)$/, moduleWord = /^(import|export|from|as)$/, opWord = /^(new|typeof|instanceof|in|delete|void|async|static|get|set)$/;
const js: Reader = (text, from, to, out) => {
  const look = /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\[\s\S]|[^`\\])*`?|0x[\da-f]+|\d[\d_]*\.?\d*(?:e[+-]?\d+)?|[A-Za-z_$][\w$]*|=>|[+\-*%&|^!~<>=?]+|\/|[()[\]{}.,;:]/gi; look.lastIndex = from; let hit, before = "", last = "";
  while ((hit = look.exec(text)) && hit.index < to) {
    let word = hit[0], at = hit.index, tag = ""; const put = (size: number, name: string) => name && out.push([at, Math.min(at + size, to), name]);
    if (word === "/" ) { const rest = text.slice(at, to).match(/^\/(?![*/\s])(?:\\.|\[(?:\\.|[^\]\n])*\]|[^/\\\n])+\/[a-z]*/); if (rest && !/[\w$)\]]$/.test(before)) { word = rest[0]; look.lastIndex = at + word.length; tag = "regexp"; } else tag = "arithmeticOperator"; }
    else if (word.startsWith("//") || word.startsWith("/*")) { put(word.length, "comment"); continue; }
    else if (word[0] === "`") {
      let pos = 0; for (const part of word.matchAll(/\$\{([^}]*)\}/g)) { out.push([at + pos, at + part.index!, "special(string)"]); js(text, at + part.index! + 2, at + part.index! + 2 + part[1].length, out); pos = part.index! + part[0].length; } out.push([at + pos, at + word.length, "special(string)"]);
    }
    else if (/^["']/.test(word)) tag = /^\s*:/.test(text.slice(look.lastIndex, look.lastIndex + 4)) && /[{,]$/.test(before) ? "propertyName" : "string";
    else if (/^\d/.test(word)) tag = "number";
    else if (/^[A-Za-z_$]/.test(word)) {
      const next = text.slice(look.lastIndex).match(/^\s*(=>|[(:=])/)?.[1];
      if (before === ".") tag = next === "(" ? "function(propertyName)" : "propertyName";
      else if (/^(true|false)$/.test(word)) tag = "bool"; else if (word === "null") tag = "null"; else if (word === "this") tag = "self";
      else if (next === ":" && /[{,]$/.test(before) ) tag = "definition(propertyName)";
      else if (definers.test(word)) tag = "definitionKeyword"; else if (control.test(word)) tag = "controlKeyword"; else if (moduleWord.test(word)) tag = "moduleKeyword"; else if (opWord.test(word) && next !== "(" && next !== "=") tag = /^(async|static|get|set)$/.test(word) ? "modifier" : "operatorKeyword";
      else if (last === "function") tag = "function(definition(variableName))"; else if (/^(const|let|var)$/.test(last) && before === last) tag = "definition(variableName)"; else if (last === "class") tag = "definition(className)";
      else tag = next === "(" ? "function(variableName)" : "variableName";
      last = word;
    }
    else if (word === "=>") tag = "function(punctuation)"; else if (word === ".") tag = "derefOperator"; else if (/[,;]/.test(word)) tag = "separator"; else if (/[()[\]{}:]/.test(word)) tag = ""; else tag = "operator";
    put(word.length, tag); before = word;
  }
};
const css: Reader = (text, from, to, out) => {
  const look = /\/\*[\s\S]*?(?:\*\/|$)|"[^"\n]*"?|'[^'\n]*'?|#[\w-]+|@[\w-]+|--[\w-]+|-?(?:\d+\.?\d*|\.\d+)([a-z%]*)|[.:]{1,2}[a-zA-Z_][\w-]*|[a-zA-Z_-][\w-]*|[{}();:,>+~*=[\]!]/gi; look.lastIndex = from; let hit, depth = 0, value = false;
  while ((hit = look.exec(text)) && hit.index < to) {
    const word = hit[0], at = hit.index; let tag = "";
    if (word === "{") { depth++; value = false; } else if (word === "}") { depth--; value = false; } else if (word === ":" && depth) value = true; else if (word === ";") { value = false; tag = "separator"; }
    else if (word.startsWith("/*")) tag = "comment"; else if (/^["']/.test(word)) tag = "string"; else if (word[0] === "@") tag = "definitionKeyword"; else if (word.startsWith("--")) tag = "variableName"; else if (word === ",") tag = "separator"; else if (/^[>+~*=]$/.test(word)) tag = "definitionOperator";
    else if (/^-?[\d.]/.test(word) && /\d/.test(word)) { const unit = hit[1].length; out.push([at, at + word.length - unit, "number"]); if (unit) out.push([at + word.length - unit, at + word.length, "unit"]); continue; }
    else if (value) tag = word[0] === "#" ? "color" : /^[.:]/.test(word) ? "" : "atom";
    else if (/^[.:]/.test(word)) { const dots = word.match(/^[.:]+/)![0].length; out.push([at, at + dots, "derefOperator"]); out.push([at + dots, at + word.length, word[0] === "." ? "className" : "constant(className)"]); if (depth && word[0] === ":") value = true; continue; }
    else if (word[0] === "#") { out.push([at, at + 1, "derefOperator"]); out.push([at + 1, at + word.length, "labelName"]); continue; }
    else if (/^[a-z-]/i.test(word)) tag = depth ? "propertyName" : "tagName";
    if (tag) out.push([at, at + word.length, tag]);
  }
};
const html: Reader = (text, from, to, out) => {
  const look = /<!--[\s\S]*?(?:-->|$)|<![^>]*>?|<\/?([a-zA-Z][\w-]*)?|&[#\w]+;/g; look.lastIndex = from; let hit;
  while ((hit = look.exec(text)) && hit.index < to) {
    const at = hit.index, word = hit[0], name = hit[1] ?? "";
    if (word.startsWith("<!--")) { out.push([at, look.lastIndex, "blockComment"]); continue; } if (word.startsWith("<!")) { out.push([at, look.lastIndex, "documentMeta"]); continue; } if (word[0] === "&") { out.push([at, look.lastIndex, "character"]); continue; }
    const open = word.length - name.length; out.push([at, at + open, "angleBracket"]); if (name) out.push([at + open, at + word.length, "tagName"]);
    const part = /\s+|\/?>|=|"[^"]*"?|'[^']*'?|[^\s=>"'/]+|\//g; part.lastIndex = look.lastIndex; let bit, after = ""; while ((bit = part.exec(text)) && bit.index < to) { const spot = bit.index, piece = bit[0]; if (piece.endsWith(">") && !/^["']/.test(piece)) { out.push([spot, part.lastIndex, "angleBracket"]); break; } if (piece === "<") { part.lastIndex = spot; break; } if (piece === "=") out.push([spot, spot + 1, "definitionOperator"]); else if (/\S/.test(piece)) out.push([spot, part.lastIndex, /^["']/.test(piece) || after === "=" ? "attributeValue" : "attributeName"]); if (/\S/.test(piece)) after = piece; }
    look.lastIndex = Math.max(look.lastIndex, part.lastIndex || to);
    if (open === 1 && /^(script|style)$/i.test(name)) { const end = text.toLowerCase().indexOf(`</${name.toLowerCase()}`, look.lastIndex), stop = end < 0 ? to : end; (/script/i.test(name) ? js : css)(text, look.lastIndex, stop, out); look.lastIndex = stop; }
  }
};
const sh: Reader = (text, from, to, out) => {
  const look = /#[^\n]*|'[^']*'?|"(?:\\.|[^"\\])*"?|\$\(\(|\$\(|\$\{[^}]*\}|\$[\w@#?*$!]+|\b\d+\b|[A-Za-z_][\w.-]*|[|&;<>=]+/g; look.lastIndex = from; let hit;
  while ((hit = look.exec(text)) && hit.index < to) { const word = hit[0], at = hit.index; if (word[0] === "#" && at && /\S/.test(text[at - 1])) continue;
    const tag = word[0] === "#" ? (text[at + 1] === "!" ? "meta" : "comment") : /^["']/.test(word) ? "string" : word[0] === "$" ? "definition(variableName)" : /^\d/.test(word) ? "number" : /^(if|then|else|elif|fi|for|in|do|done|while|until|case|esac|function)$/.test(word) ? "keyword" : /^(echo|cd|ls|cat|wc|rm|cp|mv|mkdir|touch|grep|sed|sort|head|tail|node|sh|date|exit|export|set)$/.test(word) ? "standard(variableName)" : /^[|&;<>=]/.test(word) ? "operator" : text[at + word.length] === "=" ? "definition(variableName)" : "";
    if (tag) out.push([at, look.lastIndex, tag]); }
};
const readers: Record<string, Reader> = { html, css, javascript: js, json: js, sh };
const safe = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
/** One string of HTML for each line. */
export function paint(text: string, mode: string, theme: Theme): string[] {
  const tokens: Token[] = []; readers[mode]?.(text, 0, text.length, tokens); tokens.sort((a, b) => a[0] - b[0]);
  let result = "", at = 0, depth = 0; const colour = (tag: string) => { for (const one of chain(tag)) { const hit = theme.rules.get(one); if (hit) return hit; } return ""; };
  const plain = (piece: string) => mode === "text" ? safe(piece) : piece.split(/([()[\]{}])/).map((bit) => { if (!/^[()[\]{}]$/.test(bit)) return safe(bit); const level = /[([{]/.test(bit) ? depth++ : depth = Math.max(0, depth - 1); return `<span style="color:${theme.brackets[level % theme.brackets.length]}">${bit}</span>`; }).join("");
  for (const [from, to, tag] of tokens) { if (from < at || to <= from) continue; result += plain(text.slice(at, from)); const hue = colour(tag), body = safe(text.slice(from, to)); result += hue ? body.split("\n").map((line) => `<span style="color:${hue}">${line}</span>`).join("\n") : body; at = to; }
  return (result + plain(text.slice(at))).split("\n");
}
