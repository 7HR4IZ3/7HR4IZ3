/** The bits of Python the spider leans on: json.loads, dict.get, int(), float() and how they complain. */
export class PyError extends Error { constructor(public kind: string, message: string, public line = 0) { super(message); } }
export class Float { constructor(public value: number) {} toString() { const { value } = this; return Number.isInteger(value) && Math.abs(value) < 1e16 ? value.toFixed(1) : String(value); } }
export type Dict = { [key: string]: unknown };
export const isDict = (value: unknown): value is Dict => typeof value === "object" && value !== null && !Array.isArray(value) && !(value instanceof Float);
const typeName = (value: unknown) => (value === null || value === undefined ? "NoneType" : typeof value === "string" ? "str" : typeof value === "boolean" ? "bool" : value instanceof Float ? "float" : typeof value === "number" ? "int" : Array.isArray(value) ? "list" : "dict");
/** value.get(key, otherwise) */
export const get = (value: unknown, key: string, otherwise: unknown = null): unknown => { if (!isDict(value)) throw new PyError("AttributeError", `'${typeName(value)}' object has no attribute 'get'`); return Object.hasOwn(value, key) ? value[key] : otherwise; };
/** part in value */
export const within = (part: string, value: unknown): boolean => {
  if (typeof value === "string") return value.includes(part);
  if (Array.isArray(value)) return value.includes(part);
  if (isDict(value)) return Object.hasOwn(value, part);
  throw new PyError("TypeError", `argument of type '${typeName(value)}' is not iterable`);
};
export const each = (value: unknown): unknown[] => { if (Array.isArray(value)) return value; if (typeof value === "string") return [...value]; if (isDict(value)) return Object.keys(value); throw new PyError("TypeError", `'${typeName(value)}' object is not iterable`); };
const repr = (text: string) => (text.includes("'") && !text.includes('"') ? `"${text}"` : `'${text.replaceAll("\\", "\\\\").replaceAll("'", "\\'").replaceAll("\n", "\\n")}'`);
export function int(value: unknown): number {
  if (typeof value === "number") return value;
  if (value instanceof Float) return Math.trunc(value.value);
  if (typeof value === "boolean") return Number(value);
  if (typeof value !== "string") throw new PyError("TypeError", `int() argument must be a string, a bytes-like object or a real number, not '${typeName(value)}'`);
  if (!/^\s*[+-]?\d+(_\d+)*\s*$/.test(value)) throw new PyError("ValueError", `invalid literal for int() with base 10: ${repr(value)}`);
  return Number(value.replaceAll("_", ""));
}
export function float(value: unknown): Float {
  if (value instanceof Float) return value;
  if (typeof value === "number" || typeof value === "boolean") return new Float(Number(value));
  if (typeof value !== "string") throw new PyError("TypeError", `float() argument must be a string or a real number, not '${typeName(value)}'`);
  if (!/^\s*[+-]?(\d+(_\d+)*\.?\d*|\.\d+)(e[+-]?\d+)?\s*$/i.test(value)) throw new PyError("ValueError", `could not convert string to float: ${repr(value)}`);
  return new Float(Number(value.replaceAll("_", "")));
}
/** text.strip(any of these letters) */
export const strip = (text: string, letters?: string) => { if (letters === undefined) return text.replace(/^\s+|\s+$/g, ""); let from = 0; let to = text.length; while (from < to && letters.includes(text[from])) from += 1; while (to > from && letters.includes(text[to - 1])) to -= 1; return text.slice(from, to); };

/** json.loads, with Python's own words for what is wrong and where. */
export function loads(text: string): unknown {
  const fail = (what: string, at: number): never => { const before = text.slice(0, at); const line = before.split("\n").length; throw new PyError("json.decoder.JSONDecodeError", `${what}: line ${line} column ${at - before.lastIndexOf("\n")} (char ${at})`); };
  const space = (at: number) => { while (at < text.length && " \t\n\r".includes(text[at])) at += 1; return at; };
  const string = (start: number): [string, number] => {
    let out = ""; let at = start + 1;
    for (;;) {
      if (at >= text.length) fail("Unterminated string starting at", start);
      const letter = text[at];
      if (letter === '"') return [out, at + 1];
      if (letter === "\\") {
        const next = text[at + 1]; const plain: Record<string, string> = { '"': '"', "\\": "\\", "/": "/", b: "\b", f: "\f", n: "\n", r: "\r", t: "\t" };
        if (next === undefined) fail("Unterminated string starting at", start);
        if (next === "u") { const code = text.slice(at + 2, at + 6); if (!/^[\da-f]{4}$/i.test(code)) fail("Invalid \\uXXXX escape", at + 1); out += String.fromCharCode(parseInt(code, 16)); at += 6; continue; }
        if (!(next in plain)) fail("Invalid \\escape", at);
        out += plain[next]; at += 2; continue;
      }
      if (letter < " ") fail("Invalid control character at", at);
      out += letter; at += 1;
    }
  };
  const value = (at: number): [unknown, number] => {
    const letter = text[at];
    if (letter === '"') return string(at);
    if (letter === "{") {
      const out: Dict = {}; at = space(at + 1);
      if (text[at] === "}") return [out, at + 1];
      if (text[at] !== '"') fail("Expecting property name enclosed in double quotes", at);
      for (;;) {
        const [key, after] = string(at); at = space(after);
        if (text[at] !== ":") fail("Expecting ':' delimiter", at);
        const [one, end] = value(space(at + 1)); out[key] = one; at = space(end);
        if (text[at] === "}") return [out, at + 1];
        if (text[at] !== ",") fail("Expecting ',' delimiter", at);
        const comma = at; at = space(at + 1);
        if (text[at] !== '"') { if (text[at] === "}") fail("Illegal trailing comma before end of object", comma); fail("Expecting property name enclosed in double quotes", at); }
      }
    }
    if (letter === "[") {
      const out: unknown[] = []; at = space(at + 1);
      if (text[at] === "]") return [out, at + 1];
      for (;;) {
        const [one, end] = value(at); out.push(one); at = space(end);
        if (text[at] === "]") return [out, at + 1];
        if (text[at] !== ",") fail("Expecting ',' delimiter", at);
        const comma = at; at = space(at + 1);
        if (text[at] === "]") fail("Illegal trailing comma before end of array", comma);
      }
    }
    for (const [word, one] of [["null", null], ["true", true], ["false", false]] as const) if (text.startsWith(word, at)) return [one, at + word.length];
    const number = /^-?(?:0|[1-9]\d*)(\.\d+)?([eE][-+]?\d+)?/.exec(text.slice(at, at + 64));
    if (number) return [number[1] || number[2] ? new Float(Number(number[0])) : Number(number[0]), at + number[0].length];
    return fail("Expecting value", at);
  };
  const [out, end] = value(space(0)); const last = space(end);
  if (last !== text.length) fail("Extra data", last);
  return out;
}
/** How Scrapy's feed writes it, with an indent of four. */
export function dumps(value: unknown, pad = ""): string {
  const more = `${pad}    `;
  if (value === null || value === undefined) return "null";
  if (value instanceof Float) return value.toString();
  if (Array.isArray(value)) return value.length ? `[\n${value.map((one) => more + dumps(one, more)).join(",\n")}\n${pad}]` : "[]";
  if (isDict(value)) { const keys = Object.keys(value); return keys.length ? `{\n${keys.map((key) => `${more}${JSON.stringify(key)}: ${dumps(value[key], more)}`).join(",\n")}\n${pad}}` : "{}"; }
  return JSON.stringify(value);
}
