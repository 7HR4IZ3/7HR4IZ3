/** Reads the small part of Python that these demos speak: functions (async too), classes, annotations, decorators, f-strings, comprehensions, try, with, for, while. Written for the demos; it is not Python. */
export type Node = { t: string; line: number; [key: string]: any };
export class PySyntaxError extends Error { constructor(message: string, public line: number) { super(message); } }

type Token = { k: "name" | "num" | "str" | "op" | "nl" | "in" | "out" | "end"; v: string; line: number; raw?: boolean; f?: boolean; b?: boolean };
const OPS = ["**=", "//=", ">>=", "<<=", "...", "**", "//", "==", "!=", "<=", ">=", "->", "+=", "-=", "*=", "/=", "%=", "|=", "&=", ":=", "<<", ">>", ..."+-*/%=<>()[]{},:.;@|&^~"];
const KEYWORDS = new Set("False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield".split(" "));

export function tokens(source: string, firstLine = 1): Token[] {
  const out: Token[] = []; const indents = [0]; let at = 0; let line = firstLine; let depth = 0; let fresh = true;
  const push = (k: Token["k"], v: string, more = {}) => out.push({ k, v, line, ...more });
  while (at < source.length) {
    if (fresh && !depth) {
      let wide = 0;
      while (source[at] === " " || source[at] === "\t") { wide += source[at] === "\t" ? 8 - (wide % 8) : 1; at += 1; }
      if (source[at] === "\n") { at += 1; line += 1; continue; }
      if (source[at] === "#") { while (at < source.length && source[at] !== "\n") at += 1; continue; }
      if (at >= source.length) break;
      if (wide > indents.at(-1)!) { indents.push(wide); push("in", ""); }
      while (wide < indents.at(-1)!) { indents.pop(); push("out", ""); }
      if (wide !== indents.at(-1)) throw new PySyntaxError("unindent does not match any outer indentation level", line);
      fresh = false;
    }
    const char = source[at];
    if (char === "\n") { if (!depth) { push("nl", ""); fresh = true; } at += 1; line += 1; continue; }
    if (char === " " || char === "\t" || char === "\r") { at += 1; continue; }
    if (char === "\\" && source[at + 1] === "\n") { at += 2; line += 1; continue; }
    if (char === "#") { while (at < source.length && source[at] !== "\n") at += 1; continue; }
    const string = /^([rRbBfFuU]{0,2})("""|'''|"|')/.exec(source.slice(at, at + 5));
    if (string) {
      const [all, flags, quote] = string; const began = line; const raw = /r/i.test(flags);
      let end = at + all.length; let text = "";
      for (;;) {
        if (end >= source.length || (quote.length === 1 && source[end] === "\n")) throw new PySyntaxError("unterminated string literal", began);
        if (source.startsWith(quote, end)) break;
        if (source[end] === "\n") line += 1;
        if (source[end] === "\\") { text += source.slice(end, end + 2); if (source[end + 1] === "\n") line += 1; end += 2; } else { text += source[end]; end += 1; }
      }
      out.push({ k: "str", v: text, line: began, raw, f: /f/i.test(flags), b: /b/i.test(flags) });
      at = end + quote.length; continue;
    }
    const number = /^(0[xX][\da-fA-F_]+|0[bB][01_]+|(\d[\d_]*)?\.\d[\d_]*([eE][+-]?\d+)?|\d[\d_]*\.?([eE][+-]?\d+)?)/.exec(source.slice(at, at + 40));
    if (number && /[\d.]/.test(char) && number[0]) { push("num", number[0].replaceAll("_", "")); at += number[0].length; continue; }
    const name = /^[\p{L}_][\p{L}\p{N}_]*/u.exec(source.slice(at, at + 80));
    if (name) { push("name", name[0]); at += name[0].length; continue; }
    const op = OPS.find((one) => source.startsWith(one, at));
    if (!op) throw new PySyntaxError(`invalid character '${char}'`, line);
    if ("([{".includes(op)) depth += 1;
    if (")]}".includes(op)) { depth -= 1; if (depth < 0) throw new PySyntaxError(`unmatched '${op}'`, line); }
    push("op", op); at += op.length;
  }
  if (depth) throw new PySyntaxError("'(' was never closed", line);
  if (out.length && out.at(-1)!.k !== "nl") push("nl", "");
  while (indents.length > 1) { indents.pop(); push("out", ""); }
  push("end", "");
  return out;
}
const ESCAPES: Record<string, string> = { n: "\n", t: "\t", r: "\r", "\\": "\\", "'": "'", '"': '"', "0": "\0", "\n": "" };
const unescape = (text: string) => text.replace(/\\(u[\da-fA-F]{4}|x[\da-fA-F]{2}|[\s\S])/g, (all, one) => (one[0] === "u" || one[0] === "x") && one.length > 1 ? String.fromCharCode(parseInt(one.slice(1), 16)) : ESCAPES[one] ?? all);

class Parser {
  at = 0;
  constructor(readonly all: Token[]) {}
  get now(): Token { return this.all[this.at]; }
  is(v: string) { const { k, v: value } = this.now; return value === v && (k === "op" || (k === "name" && KEYWORDS.has(v))); }
  take(v: string) { if (!this.is(v)) return false; this.at += 1; return true; }
  need(v: string) { if (!this.take(v)) this.bad(v === ":" ? "expected ':'" : undefined); }
  bad(message = "invalid syntax"): never { throw new PySyntaxError(message, this.now.k === "end" || this.now.k === "in" ? this.all[Math.max(0, this.at - 1)].line : this.now.line); }
  name() { const one = this.now; if (one.k !== "name" || KEYWORDS.has(one.v)) this.bad(); this.at += 1; return one.v; }
  node(t: string, more: object = {}, line = this.now.line): Node { return { t, line, ...more }; }

  file() { const body: Node[] = []; while (this.now.k !== "end") { if (this.now.k === "nl") { this.at += 1; continue; } if ((this.now.k as string) === "in") this.bad("unexpected indent"); body.push(...this.statement()); } return body; }
  kind(): Token["k"] { return this.now.k; }
  block(): Node[] {
    this.need(":");
    if (this.kind() !== "nl") return this.simple();
    this.at += 1;
    if (this.kind() !== "in") this.bad("expected an indented block");
    this.at += 1; const body: Node[] = [];
    while (this.now.k !== "out" && this.now.k !== "end") { if (this.now.k === "in") this.bad("unexpected indent"); body.push(...this.statement()); }
    if (this.now.k === "out") this.at += 1;
    return body;
  }
  simple() { const body: Node[] = []; do { if (this.now.k === "nl") break; body.push(this.small()); } while (this.take(";")); if (this.now.k !== "nl") this.bad(); this.at += 1; return body; }
  statement(): Node[] {
    const line = this.now.line;
    if (this.is("@")) { const marks: Node[] = []; while (this.take("@")) { marks.push(this.expr()); if (this.now.k !== "nl") this.bad(); this.at += 1; } const [made] = this.statement(); if (!["def", "class"].includes(made?.t)) this.bad(); made.marks = marks; return [made]; }
    if (this.is("async")) { this.at += 1; const [made] = this.statement(); if (!["def", "with", "for"].includes(made.t)) this.bad(); made.async = true; return [made]; }
    if (this.take("def")) { const name = this.name(); this.need("("); const params = this.params(")"); this.need(")"); if (this.take("->")) this.expr(); return [this.def(name, params, this.block(), line)]; }
    if (this.take("class")) { const name = this.name(); const args = this.take("(") ? this.args() : []; const body = this.block(); return [this.node("class", { name, bases: args.filter((one) => one.t !== "kwarg"), body, marks: [] }, line)]; }
    if (this.take("if")) return [this.branch(line)];
    if (this.take("while")) { const test = this.expr(); return [this.node("while", { test, body: this.block() }, line)]; }
    if (this.take("for")) { const target = this.targets(); this.need("in"); const over = this.many(); return [this.node("for", { target, over, body: this.block() }, line)]; }
    if (this.take("with")) { const items: Node[] = []; do { const made = this.expr(); items.push(this.node("item", { made, as: this.take("as") ? this.postfix() : null })); } while (this.take(",")); return [this.node("with", { items, body: this.block() }, line)]; }
    if (this.take("try")) {
      const body = this.block(); const catches: Node[] = []; let last: Node[] = []; let fine: Node[] = [];
      while (this.take("except")) { const kind = this.is(":") ? null : this.expr(); const as = this.take("as") ? this.name() : null; catches.push(this.node("except", { kind, as, body: this.block() })); }
      if (this.take("else")) fine = this.block();
      if (this.take("finally")) last = this.block(); else if (!catches.length) this.bad("expected 'except' or 'finally' block");
      return [this.node("try", { body, catches, fine, last }, line)];
    }
    return this.simple();
  }
  def(name: string, params: Node[], body: Node[], line: number) { const outer = new Set<string>(); const own = new Set<string>(params.map((one) => one.name)); bound(body, own, outer); for (const one of outer) own.delete(one); return this.node("def", { name, params, body, own, marks: [], async: false }, line); }
  branch(line: number): Node { const test = this.expr(); const body = this.block(); const next = this.now.line; const other: Node[] = this.take("elif") ? [this.branch(next)] : this.take("else") ? this.block() : []; return this.node("if", { test, body, other }, line); }
  params(end: string): Node[] {
    const out: Node[] = []; let keyOnly = false;
    while (!this.is(end)) {
      const star = this.take("**") ? "**" : this.take("*") ? "*" : "";
      if (star === "*" && this.is(",")) { keyOnly = true; this.at += 1; continue; }
      if (this.take("/")) { this.take(","); continue; }
      const name = this.name(); const note = end === ")" && this.take(":") ? this.expr() : null;
      out.push(this.node("param", { name, star, note, keyOnly, or: this.take("=") ? this.expr() : null }));
      if (star === "*") keyOnly = true;
      if (!this.take(",")) break;
    }
    return out;
  }
  small(): Node {
    const line = this.now.line; const end = () => this.now.k === "nl" || this.is(";");
    if (this.take("pass")) return this.node("pass", {}, line);
    if (this.take("break")) return this.node("break", {}, line);
    if (this.take("continue")) return this.node("continue", {}, line);
    if (this.take("return")) return this.node("return", { value: end() ? null : this.many() }, line);
    if (this.take("raise")) { const value = end() ? null : this.expr(); if (this.take("from")) this.expr(); return this.node("raise", { value }, line); }
    if (this.take("global")) { const names = [this.name()]; while (this.take(",")) names.push(this.name()); return this.node("global", { names }, line); }
    if (this.take("nonlocal")) { const names = [this.name()]; while (this.take(",")) names.push(this.name()); return this.node("nonlocal", { names }, line); }
    if (this.take("del")) return this.node("del", { target: this.postfix() }, line);
    if (this.take("assert")) { const test = this.expr(); return this.node("assert", { test, say: this.take(",") ? this.expr() : null }, line); }
    if (this.take("import")) { const names: { name: string; as: string | null }[] = []; do { const name = this.dotted(); names.push({ name, as: this.take("as") ? this.name() : null }); } while (this.take(",")); return this.node("import", { names }, line); }
    if (this.take("from")) {
      let from = ""; while (this.take(".")) from += "."; if (!this.is("import")) from += this.dotted();
      this.need("import"); const round = this.take("("); const names: { name: string; as: string | null }[] = [];
      if (this.take("*")) names.push({ name: "*", as: null }); else do { if (this.is(")")) break; const name = this.name(); names.push({ name, as: this.take("as") ? this.name() : null }); } while (this.take(","));
      if (round) this.need(")");
      return this.node("from", { from, names }, line);
    }
    if (this.is("yield")) this.bad("'yield' is not in this small Python");
    const first = this.many();
    if (this.is(":") && ["name", "attr", "index"].includes(first.t)) { this.at += 1; const note = this.expr(); return this.node("set", { targets: [first], note, value: this.take("=") ? this.many() : null }, line); }
    const op = this.now.k === "op" && /^(\*\*|\/\/|>>|<<|[-+*/%|&])=$/.test(this.now.v) ? this.now.v : "";
    if (op) { this.at += 1; return this.node("aug", { target: first, op: op.slice(0, -1), value: this.many() }, line); }
    if (this.is("=")) { const all = [first]; while (this.take("=")) all.push(this.many()); const value = all.pop()!; for (const one of all) this.assignable(one); return this.node("set", { targets: all, value }, line); }
    return this.node("do", { value: first }, line);
  }
  assignable(one: Node) { if (one.t === "tuple" || one.t === "list") one.items.forEach((each: Node) => this.assignable(each)); else if (!["name", "attr", "index", "star"].includes(one.t)) throw new PySyntaxError(one.t === "call" ? "cannot assign to function call here. Maybe you meant '==' instead of '='?" : "cannot assign to expression", one.line); }
  dotted() { let name = this.name(); while (this.take(".")) name += `.${this.name()}`; return name; }
  targets(): Node { const one = this.postfix(); if (!this.is(",")) return one; const items = [one]; while (this.take(",")) { if (this.is("in")) break; items.push(this.postfix()); } return this.node("tuple", { items }); }
  /** One value, or several with commas between them, which make a tuple. */
  many(): Node { const line = this.now.line; const one = this.starred(); if (!this.is(",")) return one; const items = [one]; while (this.take(",")) { if (this.now.k === "nl" || this.is(")") || this.is("=") || this.is("]") || this.is(":") || this.is(";")) break; items.push(this.starred()); } return this.node("tuple", { items }, line); }
  starred(): Node { const line = this.now.line; return this.take("*") ? this.node("star", { value: this.binary(3) }, line) : this.expr(); }
  expr(): Node {
    const line = this.now.line;
    if (this.take("lambda")) { const params = this.params(":"); this.need(":"); const value = this.expr(); return this.node("lambda", { def: this.def("<lambda>", params, [this.node("return", { value }, line)], line) }, line); }
    const value = this.or();
    if (this.take("if")) { const test = this.or(); this.need("else"); return this.node("pick", { test, yes: value, no: this.expr() }, line); }
    return value;
  }
  or(): Node { const line = this.now.line; let left = this.and(); while (this.take("or")) left = this.node("or", { left, right: this.and() }, line); return left; }
  and(): Node { const line = this.now.line; let left = this.not(); while (this.take("and")) left = this.node("and", { left, right: this.not() }, line); return left; }
  not(): Node { const line = this.now.line; return this.take("not") ? this.node("not", { value: this.not() }, line) : this.compare(); }
  compare(): Node {
    const line = this.now.line; const first = this.binary(0); const rest: { op: string; value: Node }[] = [];
    for (;;) {
      let op = "";
      if (this.now.k === "op" && ["==", "!=", "<", ">", "<=", ">="].includes(this.now.v)) { op = this.now.v; this.at += 1; }
      else if (this.take("in")) op = "in";
      else if (this.take("is")) op = this.take("not") ? "is not" : "is";
      else if (this.is("not") && this.all[this.at + 1].v === "in") { this.at += 2; op = "not in"; }
      if (!op) return rest.length ? this.node("compare", { first, rest }, line) : first;
      rest.push({ op, value: this.binary(0) });
    }
  }
  static LEVELS = [["|"], ["^"], ["&"], ["<<", ">>"], ["+", "-"], ["*", "/", "//", "%", "@"]];
  binary(level: number): Node {
    if (level === Parser.LEVELS.length) return this.unary();
    const line = this.now.line; let left = this.binary(level + 1);
    while (this.now.k === "op" && Parser.LEVELS[level].includes(this.now.v)) { const op = this.now.v; this.at += 1; left = this.node("bin", { op, left, right: this.binary(level + 1) }, line); }
    return left;
  }
  unary(): Node { const line = this.now.line; for (const op of ["-", "+", "~"]) if (this.take(op)) return this.node("unary", { op, value: this.unary() }, line); return this.power(); }
  power(): Node { const line = this.now.line; const left = this.take("await") ? this.node("await", { value: this.postfix() }, line) : this.postfix(); return this.take("**") ? this.node("bin", { op: "**", left, right: this.unary() }, line) : left; }
  postfix(): Node {
    let left = this.atom();
    for (;;) {
      const line = this.now.line;
      if (this.take(".")) { const one = this.now; if (one.k !== "name") this.bad(); this.at += 1; left = this.node("attr", { on: left, name: one.v }, line); }
      else if (this.take("(")) left = this.node("call", { fn: left, args: this.args() }, line);
      else if (this.take("[")) { const key = this.slice(); this.need("]"); left = this.node("index", { on: left, key }, line); }
      else return left;
    }
  }
  slice(): Node {
    const line = this.now.line; const parts: (Node | null)[] = []; let colons = 0; let part: Node | null = null;
    while (!this.is("]")) { if (this.take(":")) { parts.push(part); part = null; colons += 1; } else part = this.many(); }
    if (!colons) { if (!part) this.bad(); return part!; }
    parts.push(part); return this.node("slice", { from: parts[0] ?? null, to: parts[1] ?? null, step: parts[2] ?? null }, line);
  }
  args(): Node[] {
    const out: Node[] = [];
    while (!this.is(")")) {
      const line = this.now.line;
      if (this.take("**")) out.push(this.node("kwargs", { value: this.expr() }, line));
      else if (this.take("*")) out.push(this.node("star", { value: this.expr() }, line));
      else if (this.now.k === "name" && this.all[this.at + 1].v === "=" && this.all[this.at + 1].k === "op") { const name = this.name(); this.at += 1; out.push(this.node("kwarg", { name, value: this.expr() }, line)); }
      else { const value = this.expr(); out.push(this.is("for") || this.is("async") ? this.comprehension("gen", value, null, line) : value); }
      if (!this.take(",")) break;
    }
    this.need(")"); return out;
  }
  comprehension(kind: string, value: Node, key: Node | null, line: number) { const loops: Node[] = []; while (this.take("for")) { const target = this.targets(); this.need("in"); const over = this.or(); const tests: Node[] = []; while (this.take("if")) tests.push(this.or()); loops.push(this.node("loop", { target, over, tests })); } return this.node("comp", { kind, value, key, loops }, line); }
  atom(): Node {
    const one = this.now; const { line } = one;
    if (one.k === "num") { this.at += 1; return /^0[xXbB]/.test(one.v) ? this.node("int", { value: Number(one.v) }, line) : this.node(/[.eE]/.test(one.v) ? "float" : "int", { value: Number(one.v) }, line); }
    if (one.k === "str") {
      const parts: (string | Node)[] = []; let bytes = false;
      while (this.now.k === "str") { const part = this.now; this.at += 1; bytes ||= !!part.b; if (part.f) parts.push(...this.formatted(part)); else parts.push(part.raw ? part.v : unescape(part.v)); }
      if (parts.every((part) => typeof part === "string")) return this.node(bytes ? "bytes" : "str", { value: parts.join("") }, line);
      return this.node("join", { parts }, line);
    }
    if (one.k === "name") {
      if (this.take("None")) return this.node("const", { value: null }, line);
      if (this.take("True")) return this.node("const", { value: true }, line);
      if (this.take("False")) return this.node("const", { value: false }, line);
      if (KEYWORDS.has(one.v)) this.bad();
      this.at += 1; return this.node("name", { name: one.v }, line);
    }
    if (this.take("(")) {
      if (this.take(")")) return this.node("tuple", { items: [] }, line);
      const first = this.starred();
      if (this.is("for")) { const made = this.comprehension("gen", first, null, line); this.need(")"); return made; }
      if (!this.is(",")) { this.need(")"); return first; }
      const items = [first]; while (this.take(",")) { if (this.is(")")) break; items.push(this.starred()); }
      this.need(")"); return this.node("tuple", { items }, line);
    }
    if (this.take("[")) {
      if (this.take("]")) return this.node("list", { items: [] }, line);
      const first = this.starred();
      if (this.is("for")) { const made = this.comprehension("list", first, null, line); this.need("]"); return made; }
      const items = [first]; while (this.take(",")) { if (this.is("]")) break; items.push(this.starred()); }
      this.need("]"); return this.node("list", { items }, line);
    }
    if (this.take("{")) {
      if (this.take("}")) return this.node("dict", { items: [] }, line);
      const entry = (): [Node | null, Node] => { if (this.take("**")) return [null, this.expr()]; const key = this.starred(); return this.take(":") ? [key, this.expr()] : [key, null as unknown as Node]; };
      const first = entry(); const dict = !first[0] || !!first[1];
      if (this.is("for")) { const made = this.comprehension(dict ? "dict" : "set", dict ? first[1] : first[0]!, dict ? first[0] : null, line); this.need("}"); return made; }
      const items = [first]; while (this.take(",")) { if (this.is("}")) break; items.push(entry()); }
      this.need("}"); return dict ? this.node("dict", { items }, line) : this.node("set_", { items: items.map(([key]) => key) }, line);
    }
    if (this.take("...")) return this.node("const", { value: null }, line);
    this.bad();
  }
  formatted(token: Token) {
    const out: (string | Node)[] = []; const text = token.v; let plain = ""; let at = 0;
    const flush = () => { if (plain) out.push(token.raw ? plain : unescape(plain)); plain = ""; };
    while (at < text.length) {
      if (text[at] === "{" && text[at + 1] === "{") { plain += "{"; at += 2; continue; }
      if (text[at] === "}") { if (text[at + 1] !== "}") throw new PySyntaxError("f-string: single '}' is not allowed", token.line); plain += "}"; at += 2; continue; }
      if (text[at] !== "{") { plain += text[at]; at += 1; continue; }
      flush(); let depth = 0; let end = at + 1; let quote = "";
      for (; end < text.length; end += 1) { const one = text[end]; if (quote) { if (one === quote) quote = ""; continue; } if (one === '"' || one === "'") quote = one; else if ("([{".includes(one)) depth += 1; else if (one === "}" && !depth) break; else if (")]}".includes(one)) depth -= 1; else if ((one === ":" || (one === "!" && text[end + 1] !== "=")) && !depth) break; }
      let code = text.slice(at + 1, end); let show = ""; let spec: (string | Node)[] = [];
      if (/[^=!<>]=\s*$/.test(code)) { out.push(code); code = code.replace(/=\s*$/, ""); show = "r"; }
      if (!code.trim()) throw new PySyntaxError("f-string: valid expression required before '}'", token.line);
      if (text[end] === "!") { show = text[end + 1]; end += 2; }
      if (text[end] === ":") { let close = end + 1; let inner = 0; while (close < text.length && (text[close] !== "}" || inner)) { if (text[close] === "{") inner += 1; if (text[close] === "}") inner -= 1; close += 1; } spec = this.formatted({ ...token, v: text.slice(end + 1, close) }); end = close; }
      if (text[end] !== "}") throw new PySyntaxError("f-string: expecting '}'", token.line);
      const inside = new Parser(tokens(code.trim(), token.line)); const value = inside.many(); if (inside.now.k !== "nl") inside.bad();
      out.push(this.node("show", { value, show, spec }, token.line)); at = end + 1;
    }
    flush(); return out;
  }
}
/** The names a function gives a value to are its own, unless it says global or nonlocal. */
function bound(body: Node[], own: Set<string>, outer: Set<string>) {
  const target = (one: Node) => { if (one.t === "name") own.add(one.name); else if (one.t === "star") target(one.value); else if (one.t === "tuple" || one.t === "list") one.items.forEach(target); };
  for (const one of body) {
    if (one.t === "set") one.targets.forEach(target);
    else if (one.t === "aug") target(one.target);
    else if (one.t === "def" || one.t === "class") own.add(one.name);
    else if (one.t === "global" || one.t === "nonlocal") one.names.forEach((name: string) => outer.add(name));
    else if (one.t === "import" || one.t === "from") one.names.forEach(({ name, as }: { name: string; as: string | null }) => own.add(as ?? name.split(".")[0]));
    else if (one.t === "if") { bound(one.body, own, outer); bound(one.other, own, outer); }
    else if (one.t === "for") { target(one.target); bound(one.body, own, outer); }
    else if (one.t === "while") bound(one.body, own, outer);
    else if (one.t === "with") { one.items.forEach(({ as }: Node) => as && target(as)); bound(one.body, own, outer); }
    else if (one.t === "try") { bound(one.body, own, outer); bound(one.fine, own, outer); bound(one.last, own, outer); one.catches.forEach((each: Node) => { if (each.as) own.add(each.as); bound(each.body, own, outer); }); }
  }
}
export const parse = (source: string) => new Parser(tokens(source)).file();
/** A line typed at the >>> prompt: one expression whose value is shown, or statements. */
export const parseLine = (source: string) => { const body = parse(source); return body.length === 1 && body[0].t === "do" ? { show: body[0].value as Node, body: null } : { show: null, body }; };
export { KEYWORDS };
