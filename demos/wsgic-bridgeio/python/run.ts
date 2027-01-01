/** Runs what parse.ts read. Every step is a JavaScript generator: a value it yields is something to wait for, so the same code can run at once or wait on another side. */
import { parse, parseLine, PySyntaxError, type Node } from "./parse";
export { PySyntaxError } from "./parse";

export type Kw = Record<string, any>;
export type Steps<T = any> = Generator<unknown, T, any>;
/** Something Python can hold that is made in JavaScript. Any of these may be a generator. */
export interface Native { $type?: string; $get?(name: string): any; $set?(name: string, value: any): any; $call?(args: any[], kw: Kw): any; $item?(key: any): any; $setItem?(key: any, value: any): any; $await?(): any; $repr?(): any; $str?(): any; $iter?(): any; $len?(): number; $bool?(): boolean; $compare?(op: string, other: any): any; $contains?(value: any): any; $enter?(): any; $exit?(): any; $json?: unknown }

export class Float { constructor(readonly v: number) {} }
export class Tuple extends Array<any> { static get [Symbol.species]() { return Array; } static of_(items: Iterable<any>) { const out = new Tuple(); for (const one of items) out.push(one); return out; } }
export class Bytes { constructor(readonly text: string) {} }
export class Range { constructor(readonly from: number, readonly to: number, readonly step: number) {} get length() { return Math.max(0, Math.ceil((this.to - this.from) / this.step)); } *[Symbol.iterator]() { for (let at = 0, n = this.length; at < n; at += 1) yield this.from + at * this.step; } }
export class Func {
  cls: PyClass | null = null; /** Which file it was written in. */ unit: string; more = new Map<string, any>();
  constructor(readonly vm: Vm, readonly name: string, readonly node: Node, readonly env: Env, readonly ors: Map<string, any>) { this.unit = vm.unit; }
}
export class Bound { constructor(readonly self: any, readonly fn: any) {} }
export class PyClass {
  order: PyClass[];
  constructor(readonly name: string, readonly bases: PyClass[], readonly ns: Map<string, any>) { this.order = [this, ...bases.flatMap((base) => base.order)].filter((one, at, all) => all.lastIndexOf(one) === at); }
  find(name: string) { for (const one of this.order) if (one.ns.has(name)) return one.ns.get(name); return undefined; }
  has(name: string) { return this.order.some((one) => one.ns.has(name)); }
  under(other: PyClass) { return this.order.includes(other); }
  /** Lets a class made in JavaScript say what calling it or reading it does. */
  $make?: (args: any[], kw: Kw) => any;
  $attr?: (name: string) => any;
  /** Called when a class is written under this one. */
  $sub?: (made: PyClass, notes: Map<string, any>) => any;
}
export class Inst { at = new Map<string, any>(); constructor(readonly cls: PyClass) {} $set?: (name: string, value: any) => any }
export class Property { set: any = null; constructor(readonly get: any) {} }
export class Plain { constructor(readonly fn: any, readonly onClass: boolean) {} }
export class Mod { constructor(readonly name: string, readonly ns: Map<string, any>) {} }
export class Fn { constructor(readonly name: string, readonly go: (args: any[], kw: Kw) => any, readonly type = "builtin_function_or_method") {} }
export class Coroutine { done = false; constructor(readonly name: string, readonly steps: Steps) {} }

const plain = (value: unknown): string => (typeof value === "string" ? `s${value}` : typeof value === "number" ? `n${value}` : value instanceof Float ? `n${value.v}` : typeof value === "boolean" ? `n${Number(value)}` : value === null ? "N" : value instanceof Tuple ? `t(${[...value].map(plain).join(",")})` : value instanceof Bytes ? `b${value.text}` : "");
const ids = new WeakMap<object, number>(); let nextId = 0x7f3a2c40;
export const idOf = (value: any): number => { if (value === null || typeof value !== "object") return 0x7f000000; if (!ids.has(value)) ids.set(value, (nextId += 48)); return ids.get(value)!; };
export const keyOf = (value: any) => { if (Array.isArray(value) && !(value instanceof Tuple)) throw fault("TypeError", "unhashable type: 'list'"); if (value instanceof Dict) throw fault("TypeError", "unhashable type: 'dict'"); return plain(value) || `o${idOf(value)}`; };
export class Dict {
  readonly map = new Map<string, [any, any]>();
  static from(items: Iterable<[any, any]>) { const out = new Dict(); for (const [key, value] of items) out.set(key, value); return out; }
  get(key: any) { return this.map.get(keyOf(key))?.[1]; } has(key: any) { return this.map.has(keyOf(key)); }
  set(key: any, value: any) { const id = keyOf(key); this.map.set(id, [this.map.get(id)?.[0] ?? key, value]); } delete(key: any) { return this.map.delete(keyOf(key)); }
  get size() { return this.map.size; } *entries() { yield* this.map.values(); } keys() { return [...this.map.values()].map(([key]) => key); } values() { return [...this.map.values()].map(([, value]) => value); }
}
export class PySet { readonly map = new Map<string, any>(); constructor(items: Iterable<any> = []) { for (const one of items) this.add(one); } add(one: any) { const id = keyOf(one); if (!this.map.has(id)) this.map.set(id, one); } has(one: any) { return this.map.has(keyOf(one)); } delete(one: any) { return this.map.delete(keyOf(one)); } get size() { return this.map.size; } values() { return [...this.map.values()]; } }

/* ---------- errors ---------- */
const object = new PyClass("object", [], new Map());
const exceptions: Record<string, PyClass> = {};
const family = (name: string, base: string | null) => { exceptions[name] = new PyClass(name, [base ? exceptions[base] : object], new Map()); };
family("BaseException", null); family("Exception", "BaseException"); family("KeyboardInterrupt", "BaseException");
for (const name of ["ArithmeticError", "AssertionError", "AttributeError", "ImportError", "LookupError", "NameError", "RuntimeError", "StopIteration", "SyntaxError", "TypeError", "ValueError", "OSError"]) family(name, "Exception");
for (const [name, base] of [["ZeroDivisionError", "ArithmeticError"], ["OverflowError", "ArithmeticError"], ["ModuleNotFoundError", "ImportError"], ["IndexError", "LookupError"], ["KeyError", "LookupError"], ["UnboundLocalError", "NameError"], ["RecursionError", "RuntimeError"], ["NotImplementedError", "RuntimeError"], ["TimeoutError", "OSError"]]) family(name, base);
export { exceptions, object as objectClass };
export const defineError = (name: string, base: string) => { family(name, base); return exceptions[name]; };
export class PyErr extends Error {
  frames: { line: number; name: string; unit?: string }[] = [];
  constructor(readonly value: Inst) { super(); this.message = `${value.cls.name}: ${this.say}`; }
  get cls() { return this.value.cls; }
  get args(): any[] { return [...(this.value.at.get("args") ?? [])]; }
  get say(): string { const { args } = this; return !args.length ? "" : args.length > 1 ? repr(Tuple.of_(args)) : this.cls.under(exceptions.KeyError) ? repr(args[0]) : str(args[0]); }
}
export const fault = (kind: string, ...args: any[]) => { const made = new Inst(exceptions[kind] ?? exceptions.Exception); made.at.set("args", Tuple.of_(args)); return new PyErr(made); };
/** As Python prints it, without the frames inside the library. */
export function traceback(error: unknown, source = "", file = "app.py", others: Record<string, string> = {}): string[] {
  const lines = source.split("\n"); const from = (unit: string | undefined) => (unit && unit in others ? others[unit].split("\n") : lines);
  if (error instanceof PySyntaxError) return [`  File "${file}", line ${error.line}`, ...(lines[error.line - 1]?.trim() ? [`    ${lines[error.line - 1].trim()}`] : []), `SyntaxError: ${error.message}`];
  if (!(error instanceof PyErr)) return [`RuntimeError: ${(error as Error)?.message ?? error}`];
  return ["Traceback (most recent call last):", ...error.frames.flatMap(({ line, name, unit }) => [`  File "${unit && unit in others ? unit : file}", line ${line}, in ${name}`, ...(from(unit)[line - 1]?.trim() ? [`    ${from(unit)[line - 1].trim()}`] : [])]), error.say ? `${error.cls.name}: ${error.say}` : error.cls.name];
}

/* ---------- what things are, and how they read ---------- */
export const typeName = (value: any): string => {
  if (value === null || value === undefined) return "NoneType";
  if (typeof value === "string") return "str"; if (typeof value === "boolean") return "bool"; if (typeof value === "number") return "int";
  if (value instanceof Float) return "float"; if (value instanceof Tuple) return "tuple"; if (Array.isArray(value)) return value.constructor === Array ? "list" : (value as any).$type ?? "list";
  if (value instanceof Dict) return "dict"; if (value instanceof PySet) return "set"; if (value instanceof Bytes) return "bytes"; if (value instanceof Range) return "range";
  if (value instanceof Func) return "function"; if (value instanceof Bound) return "method"; if (value instanceof PyClass) return "type"; if (value instanceof Inst) return value.cls.name;
  if (value instanceof Mod) return "module"; if (value instanceof Coroutine) return "coroutine"; if (value instanceof Fn) return value.type;
  return value.$type ?? "object";
};
const quoted = (text: string) => { const quote = text.includes("'") && !text.includes('"') ? '"' : "'"; return quote + text.replace(/[\\\n\t\r\0]/g, (one) => ({ "\\": "\\\\", "\n": "\\n", "\t": "\\t", "\r": "\\r", "\0": "\\x00" })[one]!).replaceAll(quote, quote === "'" ? "\\'" : '"') + quote; };
export const number = (v: number) => (Number.isInteger(v) && Math.abs(v) >= 1e16 && Math.abs(v) < 1e21 ? v.toExponential().replace(/e([+-])(\d)$/, "e$10$2") : Number.isInteger(v) && Math.abs(v) < 1e16 ? `${v}.0` : v === Infinity ? "inf" : v === -Infinity ? "-inf" : Number.isNaN(v) ? "nan" : String(v).replace(/e([+-])(\d)$/, "e$10$2"));
/** For code that can't wait: what has no Python method of its own behind it. Vm.repr and Vm.str ask the object too. */
export function repr(value: any): string {
  if (value === null || value === undefined) return "None"; if (value === true) return "True"; if (value === false) return "False";
  if (typeof value === "string") return quoted(value); if (typeof value === "number") return String(value); if (value instanceof Float) return number(value.v);
  if (value instanceof Tuple) return `(${[...value].map(repr).join(", ")}${value.length === 1 ? "," : ""})`; if (Array.isArray(value)) return `[${value.map(repr).join(", ")}]`;
  if (value instanceof Dict) return `{${[...value.entries()].map(([key, one]) => `${repr(key)}: ${repr(one)}`).join(", ")}}`;
  if (value instanceof PySet) return value.size ? `{${value.values().map(repr).join(", ")}}` : "set()"; if (value instanceof Bytes) return `b${quoted(value.text)}`;
  if (value instanceof Range) return `range(${value.from}, ${value.to}${value.step === 1 ? "" : `, ${value.step}`})`;
  if (value instanceof PyClass) return `<class '${Object.values(exceptions).includes(value) || builtinTypes.has(value.name) ? "" : "__main__."}${value.name}'>`;
  if (value instanceof Mod) return `<module '${value.name}'>`; if (value instanceof Func) return `<function ${value.name} at 0x${idOf(value).toString(16)}>`; if (value instanceof Fn) return `<built-in function ${value.name}>`;
  if (value instanceof Inst && value.cls.under(exceptions.BaseException)) return `${value.cls.name}(${[...(value.at.get("args") ?? [])].map(repr).join(", ")})`;
  if (typeof value.$repr === "function") { const said = value.$repr(); if (typeof said === "string") return said; }
  return `<${value instanceof Inst ? "__main__." : ""}${typeName(value)} object at 0x${idOf(value).toString(16)}>`;
}
export const str = (value: any): string => (typeof value === "string" ? value : value instanceof Inst && value.cls.under(exceptions.BaseException) ? new PyErr(value).say : typeof value?.$str === "function" && typeof value.$str() === "string" ? value.$str() : repr(value));
export const num = (value: any): number | null => (typeof value === "number" ? value : typeof value === "boolean" ? Number(value) : value instanceof Float ? value.v : null);
export const same = (a: any, b: any): boolean => {
  if (a === b) return true; const [x, y] = [num(a), num(b)]; if (x !== null && y !== null) return x === y;
  if (a instanceof Bytes && b instanceof Bytes) return a.text === b.text;
  if (Array.isArray(a) && Array.isArray(b)) return a instanceof Tuple === b instanceof Tuple && a.length === b.length && a.every((one, at) => same(one, b[at]));
  if (a instanceof Dict && b instanceof Dict) return a.size === b.size && [...a.entries()].every(([key, one]) => b.has(key) && same(one, b.get(key)));
  if (a instanceof PySet && b instanceof PySet) return a.size === b.size && a.values().every((one) => b.has(one));
  return false;
};
export const order = (op: string, a: any, b: any): boolean => {
  const [x, y] = [num(a), num(b)]; const go = (left: any, right: any) => (op === "<" ? left < right : op === ">" ? left > right : op === "<=" ? left <= right : left >= right);
  if (x !== null && y !== null) return go(x, y); if (typeof a === "string" && typeof b === "string") return go(a, b); if (a instanceof Bytes && b instanceof Bytes) return go(a.text, b.text);
  if (Array.isArray(a) && Array.isArray(b) && a instanceof Tuple === b instanceof Tuple) { for (let at = 0; at < Math.min(a.length, b.length); at += 1) if (!same(a[at], b[at])) return order(op, a[at], b[at]); return go(a.length, b.length); }
  throw fault("TypeError", `'${op}' not supported between instances of '${typeName(a)}' and '${typeName(b)}'`);
};
export const isSteps = (value: any): value is Steps => !!value && typeof value.next === "function" && typeof value.throw === "function";
export const float = (v: number) => new Float(v);
export const builtinTypes = new Map<string, PyClass>();

export class Env { readonly vars = new Map<string, any>(); own: Set<string> | null = null; outer: Map<string, Env> = new Map(); frame: Frame; constructor(readonly up: Env | null, readonly kind: "module" | "function" | "class" | "inner", frame?: Frame) { this.frame = frame ?? up!.frame; } }
type Frame = { line: number; name: string; fn: Func | null; self: any };
class Return { constructor(readonly value: any) {} }
const BREAK = Symbol("break"); const CONTINUE = Symbol("continue");
/** Thrown into everything a program left running when it is stopped. */
export class Stopped extends Error {}

export class Vm {
  readonly builtins = new Map<string, any>();
  readonly modules = new Map<string, Mod>();
  print: (text: string) => void = () => {};
  warn: (line: number, text: string) => void = () => {};
  /** The line the program is on, and the name of the file being read. */
  at = 0; unit = "";
  stopped = false; private steps = 0; private depth = 0;
  readonly globals = new Env(null, "module", { line: 0, name: "<module>", fn: null, self: null });

  /** Runs to the end at once. What has to wait can't be used here. */
  now<T>(steps: Steps<T>): T { for (;;) { const { done, value } = steps.next(); if (done) return value as T; if (value !== TICK) throw fault("RuntimeError", "can't wait here"); } }
  /** Runs, waiting wherever it has to. */
  async run<T>(steps: Steps<T>): Promise<T> {
    let send: any; let failed = false;
    for (;;) {
      if (this.stopped) { try { steps.return(undefined as T); } catch { /* it is over either way */ } throw new Stopped(); }
      const { done, value } = failed ? steps.throw(send) : steps.next(send);
      if (done) return value as T;
      failed = false; send = undefined;
      if (value === TICK) { await new Promise<void>((resolve) => { const line = new MessageChannel(); line.port1.onmessage = () => { line.port1.close(); resolve(); }; line.port2.postMessage(0); }); continue; }
      try { send = await value; } catch (error) { send = error; failed = true; }
    }
  }
  *file(source: string): Steps { return yield* this.module(parse(source)); }
  *module(body: Node[]): Steps { const { frame } = this.globals; try { return yield* this.body(body, this.globals); } catch (error) { if (error instanceof PyErr) error.frames.unshift({ line: frame.line, name: frame.name }); throw error; } }
  /** One line at the >>> prompt. Gives back the value of an expression, or undefined. */
  *prompt(source: string): Steps { const { show, body } = parseLine(source); if (body) { yield* this.module(body); return undefined; } const { frame } = this.globals; frame.line = 1; try { return yield* this.ev(show!, this.globals); } catch (error) { if (error instanceof PyErr) error.frames.unshift({ line: 1, name: frame.name }); throw error; } }

  *body(nodes: Node[], env: Env): Steps { for (const one of nodes) { env.frame.line = one.line; const left = yield* this.do(one, env); if (left !== undefined) return left; } return undefined; }
  private *tick(): Steps { this.steps += 1; if (this.steps % 3000 === 0) yield TICK; }

  look(name: string, env: Env): any {
    if (env.outer.has(name)) return this.look(name, env.outer.get(name)!);
    for (let one: Env | null = env, first = true; one; one = one.up, first = false) {
      if (one.kind === "class" && !first) continue;
      if (one.vars.has(name)) return one.vars.get(name);
      if (one.outer.has(name)) return this.look(name, one.outer.get(name)!);
      if (one.own?.has(name)) throw one.frame === env.frame ? fault("UnboundLocalError", `cannot access local variable '${name}' where it is not associated with a value`) : fault("NameError", `cannot access free variable '${name}' where it is not associated with a value in enclosing scope`);
    }
    if (this.builtins.has(name)) return this.builtins.get(name);
    const near = [...this.globals.vars.keys(), ...this.builtins.keys()].find((one) => one.length > 2 && close(one, name));
    throw fault("NameError", `name '${name}' is not defined${near ? `. Did you mean: '${near}'?` : ""}`);
  }
  put(name: string, value: any, env: Env) { const to = env.outer.get(name); if (to) this.put(name, value, to); else if (env.kind === "inner" && !env.own?.has(name)) this.put(name, value, env.up!); else env.vars.set(name, value); }

  *do(one: Node, env: Env): Steps {
    yield* this.tick(); this.at = one.line;
    switch (one.t) {
      case "do": { const left = yield* this.ev(one.value, env); if (left instanceof Coroutine && !left.done) this.warn(one.line, `coroutine '${left.name}' was never awaited`); return; }
      case "set": {
        if (one.note && env.kind !== "function" && one.targets[0].t === "name") { const notes: Map<string, any> = env.vars.get("__annotations__") ?? new Map(); notes.set(one.targets[0].name, yield* this.ev(one.note, env)); env.vars.set("__annotations__", notes); }
        if (!one.value) return; const value = yield* this.ev(one.value, env); this.at = one.line; for (const target of one.targets) yield* this.assign(target, value, env); return;
      }
      case "aug": {
        const { target } = one; if (!["name", "attr", "index"].includes(target.t)) throw new PySyntaxError("illegal expression for augmented assignment", one.line);
        if (target.t === "name") { const left = this.look(target.name, env); this.put(target.name, yield* this.op(one.op, left, yield* this.ev(one.value, env), true), env); }
        else if (target.t === "attr") { const on = yield* this.ev(target.on, env); const left = yield* this.get(on, target.name); yield* this.set(on, target.name, yield* this.op(one.op, left, yield* this.ev(one.value, env), true)); }
        else { const on = yield* this.ev(target.on, env); const key = yield* this.ev(target.key, env); const left = yield* this.item(on, key); yield* this.setItem(on, key, yield* this.op(one.op, left, yield* this.ev(one.value, env), true)); }
        return;
      }
      case "if": return yield* this.body((yield* this.true(yield* this.ev(one.test, env))) ? one.body : one.other, env);
      case "while": while (yield* this.true(yield* this.ev(one.test, env))) { const left = yield* this.body(one.body, env); if (left === BREAK) break; if (left instanceof Return) return left; yield* this.tick(); env.frame.line = one.line; } return;
      case "for": for (const each of yield* this.iter(yield* this.ev(one.over, env))) { yield* this.assign(one.target, each, env); const left = yield* this.body(one.body, env); if (left === BREAK) break; if (left instanceof Return) return left; yield* this.tick(); } return;
      case "break": return BREAK;
      case "continue": return CONTINUE;
      case "pass": return;
      case "return": return new Return(one.value ? yield* this.ev(one.value, env) : null);
      case "def": { let made: any = yield* this.make(one, env); for (const mark of [...one.marks].reverse()) made = yield* this.call(yield* this.ev(mark, env), [made]); this.put(one.name, made, env); return; }
      case "class": { let made: any = yield* this.class(one, env); for (const mark of [...one.marks].reverse()) made = yield* this.call(yield* this.ev(mark, env), [made]); this.put(one.name, made, env); return; }
      case "global": for (const name of one.names) env.outer.set(name, this.globals); return;
      case "nonlocal": for (const name of one.names) { let up = env.up; while (up && !(up.kind === "function" && (up.own?.has(name) || up.vars.has(name)))) up = up.up; if (!up) throw new PySyntaxError(`no binding for nonlocal '${name}' found`, one.line); env.outer.set(name, up); } return;
      case "del": { const { target } = one; if (target.t === "name") { if (!env.vars.delete(target.name)) this.look(target.name, env); } else if (target.t === "index") { const on = yield* this.ev(target.on, env); const key = yield* this.ev(target.key, env); if (on instanceof Dict ? !on.delete(key) : false) throw fault("KeyError", key); if (Array.isArray(on)) on.splice(at(on, key), 1); } else { const on = yield* this.ev(target.on, env); if (on instanceof Inst) on.at.delete(target.name); } return; }
      case "assert": if (!(yield* this.true(yield* this.ev(one.test, env)))) throw one.say ? fault("AssertionError", yield* this.ev(one.say, env)) : fault("AssertionError"); return;
      case "raise": {
        if (!one.value) { const last = this.handling.at(-1); if (last) throw last; throw fault("RuntimeError", "No active exception to reraise"); }
        let made = yield* this.ev(one.value, env); if (made instanceof PyClass) made = yield* this.call(made, []);
        if (!(made instanceof Inst && made.cls.under(exceptions.BaseException))) throw fault("TypeError", "exceptions must derive from BaseException"); throw new PyErr(made);
      }
      case "try": return yield* this.try(one, env);
      case "with": {
        const open: any[] = []; for (const { made, as } of one.items) { const it = yield* this.ev(made, env); const got = yield* this.ask(it, "__enter__", "$enter", []); open.push(it); if (as) yield* this.assign(as, got === undefined ? it : got, env); }
        try { return yield* this.body(one.body, env); } finally { for (const it of open.reverse()) yield* this.ask(it, "__exit__", "$exit", [null, null, null]); }
      }
      case "import": for (const { name, as } of one.names) { const made = this.import(name); this.put(as ?? name.split(".")[0], as || !name.includes(".") ? made : this.import(name.split(".")[0]), env); } return;
      case "from": { const from = this.import(one.from); for (const { name, as } of one.names) { if (name === "*") { for (const [key, value] of from.ns) if (!key.startsWith("_")) this.put(key, value, env); continue; } if (!from.ns.has(name)) throw fault("ImportError", `cannot import name '${name}' from '${one.from}'`); this.put(as ?? name, from.ns.get(name), env); } return; }
    }
    throw new PySyntaxError("invalid syntax", one.line);
  }
  import(name: string) { const found = this.modules.get(name); if (!found) throw fault("ModuleNotFoundError", `No module named '${name}'`); return found; }
  private handling: PyErr[] = [];
  private *try(one: Node, env: Env): Steps {
    let left: any;
    try {
      try { left = yield* this.body(one.body, env); if (left === undefined) left = yield* this.body(one.fine, env); } catch (error) {
        const wrong = error instanceof RangeError ? fault("RecursionError", "maximum recursion depth exceeded") : error; if (!(wrong instanceof PyErr)) throw wrong;
        let caught: Node | null = null;
        for (const each of one.catches) { const kinds = each.kind ? yield* this.ev(each.kind, env) : exceptions.BaseException; if ((kinds instanceof Tuple ? [...kinds] : [kinds]).some((kind) => kind instanceof PyClass && wrong.cls.under(kind))) { caught = each; break; } }
        if (!caught) throw wrong;
        if (!wrong.frames.length) wrong.frames.push({ line: env.frame.line, name: env.frame.name });
        if (caught.as) this.put(caught.as, wrong.value, env);
        this.handling.push(wrong); try { left = yield* this.body(caught.body, env); } finally { this.handling.pop(); }
      }
    } finally { const last = yield* this.body(one.last, env); if (last !== undefined) left = last; }
    return left;
  }
  *assign(target: Node, value: any, env: Env): Steps {
    if (target.t === "name") this.put(target.name, value, env);
    else if (target.t === "attr") yield* this.set(yield* this.ev(target.on, env), target.name, value);
    else if (target.t === "index") yield* this.setItem(yield* this.ev(target.on, env), yield* this.ev(target.key, env), value);
    else {
      const all = [...(yield* this.iter(value))]; const { items } = target; const star = items.findIndex((one: Node) => one.t === "star");
      if (star < 0 ? all.length !== items.length : all.length < items.length - 1) throw fault("ValueError", all.length < items.length ? `not enough values to unpack (expected ${star < 0 ? "" : "at least "}${star < 0 ? items.length : items.length - 1}, got ${all.length})` : `too many values to unpack (expected ${items.length}, got ${all.length})`);
      for (let i = 0; i < items.length; i += 1) { if (i === star) { yield* this.assign(items[i].value, all.slice(star, all.length - (items.length - star - 1)), env); continue; } yield* this.assign(items[i], star >= 0 && i > star ? all[all.length - (items.length - i)] : all[i], env); }
    }
  }
  *make(node: Node, env: Env): Steps<Func> { const ors = new Map<string, any>(); for (const one of node.params) if (one.or) ors.set(one.name, yield* this.ev(one.or, env)); return new Func(this, node.name, node, env, ors); }
  *class(node: Node, env: Env): Steps<PyClass> {
    const bases: PyClass[] = []; for (const one of node.bases) { const base = yield* this.ev(one, env); if (!(base instanceof PyClass)) throw fault("TypeError", `bases must be types`); bases.push(base); }
    const inside = new Env(env, "class"); const was = env.frame.line; yield* this.body(node.body, inside); env.frame.line = was;
    const made = new PyClass(node.name, bases.length ? bases : [object], inside.vars);
    for (const value of inside.vars.values()) for (const fn of value instanceof Property ? [value.get, value.set] : [value instanceof Plain ? value.fn : value]) if (fn instanceof Func) fn.cls = made;
    const notes: Map<string, any> = inside.vars.get("__annotations__") ?? new Map();
    for (const base of made.order.slice(1)) if (base.$sub) { yield* this.let(base.$sub(made, notes)); break; }
    return made;
  }
  /** Follows a value made in JavaScript if it turns out to be steps. */
  *let(value: any): Steps { return isSteps(value) ? yield* value : value === undefined ? null : value; }

  *ev(one: Node, env: Env): Steps {
    switch (one.t) {
      case "int": case "str": case "const": return one.value;
      case "float": return new Float(one.value);
      case "bytes": return new Bytes(one.value);
      case "name": return this.look(one.name, env);
      case "attr": { const on = yield* this.ev(one.on, env); return yield* this.get(on, one.name); }
      case "index": { const on = yield* this.ev(one.on, env); return yield* this.item(on, yield* this.ev(one.key, env)); }
      case "slice": { const part = function* (this: Vm, each: Node | null): Steps { return each ? yield* this.ev(each, env) : null; }; return new Slice(yield* part.call(this, one.from), yield* part.call(this, one.to), yield* part.call(this, one.step)); }
      case "call": {
        const fn = yield* this.ev(one.fn, env); const args: any[] = []; const kw: Kw = {};
        for (const each of one.args as Node[]) {
          if (each.t === "star") args.push(...(yield* this.iter(yield* this.ev(each.value, env))));
          else if (each.t === "kwarg") kw[each.name] = yield* this.ev(each.value, env);
          else if (each.t === "kwargs") { const more = yield* this.ev(each.value, env); if (!(more instanceof Dict)) throw fault("TypeError", "argument after ** must be a mapping"); for (const [key, value] of more.entries()) kw[key] = value; }
          else args.push(yield* this.ev(each, env));
        }
        if (fn === SUPER && !args.length) { let up = env; while (up.kind !== "function" && up.up) up = up.up; return new Super(up.frame.fn?.cls ?? null, up.frame.self); }
        return yield* this.call(fn, args, kw);
      }
      case "await": { const value = yield* this.ev(one.value, env); env.frame.line = one.line; this.at = one.line; return yield* this.await(value); }
      case "or": { const left = yield* this.ev(one.left, env); return (yield* this.true(left)) ? left : yield* this.ev(one.right, env); }
      case "and": { const left = yield* this.ev(one.left, env); return (yield* this.true(left)) ? yield* this.ev(one.right, env) : left; }
      case "not": return !(yield* this.true(yield* this.ev(one.value, env)));
      case "pick": return yield* this.ev((yield* this.true(yield* this.ev(one.test, env))) ? one.yes : one.no, env);
      case "compare": { let left = yield* this.ev(one.first, env); let said: any = true; for (const { op, value } of one.rest) { const right = yield* this.ev(value, env); said = yield* this.compare(op, left, right); if (one.rest.length > 1 && !(yield* this.true(said))) return said; left = right; } return said; }
      case "bin": { const left = yield* this.ev(one.left, env); return yield* this.op(one.op, left, yield* this.ev(one.right, env)); }
      case "unary": { const value = yield* this.ev(one.value, env); const n = num(value); if (n === null) throw fault("TypeError", `bad operand type for unary ${one.op}: '${typeName(value)}'`); return one.op === "~" ? ~n : value instanceof Float ? new Float(one.op === "-" ? -n : n) : one.op === "-" ? -n || 0 : n; }
      case "tuple": return Tuple.of_(yield* this.each(one.items, env));
      case "list": return yield* this.each(one.items, env);
      case "set_": return new PySet(yield* this.each(one.items, env));
      case "dict": { const out = new Dict(); for (const [key, value] of one.items) { const got = yield* this.ev(value, env); if (key) out.set(yield* this.ev(key, env), got); else for (const [k, v] of (got as Dict).entries()) out.set(k, v); } return out; }
      case "lambda": return yield* this.make(one.def, env);
      case "join": { let out = ""; for (const part of one.parts) out += typeof part === "string" ? part : yield* this.ev(part, env); return out; }
      case "show": {
        const value = yield* this.ev(one.value, env); let spec = ""; for (const part of one.spec) spec += typeof part === "string" ? part : yield* this.ev(part, env);
        if (one.show === "r") return format(yield* this.repr(value), spec); return spec ? format(num(value) !== null || typeof value === "string" ? value : typeof value?.$format === "function" ? value.$format(spec) : yield* this.str(value), typeof value?.$format === "function" ? "" : spec) : yield* this.str(value);
      }
      case "comp": {
        const inside = new Env(env, "inner"); inside.own = new Set(); const names = (target: Node) => { if (target.t === "name") inside.own!.add(target.name); else target.items?.forEach(names); }; one.loops.forEach((loop: Node) => names(loop.target));
        const out: any[] = []; const dict = new Dict(); const self = this;
        const loop = function* (at: number): Steps { if (at === one.loops.length) { const value = yield* self.ev(one.value, inside); if (one.kind === "dict") dict.set(yield* self.ev(one.key, inside), value); else out.push(value); return; } const { target, over, tests } = one.loops[at]; next: for (const each of yield* self.iter(yield* self.ev(over, at ? inside : env))) { yield* self.assign(target, each, inside); for (const test of tests) if (!(yield* self.true(yield* self.ev(test, inside)))) continue next; yield* loop(at + 1); } };
        yield* loop(0); return one.kind === "dict" ? dict : one.kind === "set" ? new PySet(out) : out;
      }
    }
    throw new PySyntaxError("invalid syntax", one.line);
  }
  private *each(items: Node[], env: Env): Steps<any[]> { const out: any[] = []; for (const one of items) if (one.t === "star") out.push(...(yield* this.iter(yield* this.ev(one.value, env)))); else out.push(yield* this.ev(one, env)); return out; }

  *await(value: any): Steps {
    if (value instanceof Coroutine) { if (value.done) throw fault("RuntimeError", "cannot reuse already awaited coroutine"); value.done = true; return yield* value.steps; }
    if (typeof value?.$await === "function") return yield* this.let(value.$await());
    if (value instanceof Promise) { const got = yield value; return got === undefined ? null : got; }
    throw fault("TypeError", `'${typeName(value)}' object can't be awaited`);
  }
  *call(fn: any, args: any[], kw: Kw = {}): Steps {
    if (fn instanceof Bound) return yield* this.call(fn.fn, [fn.self, ...args], kw);
    if (fn instanceof Func) { const env = this.enter(fn, args, kw); if (!fn.node.async) return yield* this.inside(fn, env); return new Coroutine(fn.name, this.inside(fn, env)); }
    if (fn instanceof Fn) return yield* this.let(fn.go(args, kw));
    if (fn instanceof PyClass) {
      if (fn.$make) return yield* this.let(fn.$make(args, kw));
      const maker = fn.order.find((one) => one.$make); if (maker && maker !== object) return yield* this.let(maker.$make!.call(fn, args, kw));
      const made = new Inst(fn); if (fn.under(exceptions.BaseException)) made.at.set("args", Tuple.of_(args));
      const init = fn.find("__init__"); if (init) yield* this.call(init, [made, ...args], kw); else if (args.length && !fn.under(exceptions.BaseException)) throw fault("TypeError", `${fn.name}() takes no arguments`);
      return made;
    }
    if (fn instanceof Plain) return yield* this.call(fn.fn, args, kw);
    if (fn instanceof Inst) { const call = fn.cls.find("__call__"); if (call) return yield* this.call(call, [fn, ...args], kw); }
    if (typeof fn?.$call === "function") return yield* this.let(fn.$call(args, kw));
    throw fault("TypeError", `'${typeName(fn)}' object is not callable`);
  }
  private enter(fn: Func, args: any[], kw: Kw) {
    const env = new Env(fn.env, "function", { line: fn.node.line, name: fn.name, fn, self: args[0] ?? null }); env.own = fn.node.own; const left = { ...kw }; const rest = [...args]; const missing: string[] = []; const named: string[] = []; const params = fn.node.params as Node[];
    for (const one of params) {
      if (one.star === "*") { env.vars.set(one.name, Tuple.of_(rest.splice(0))); continue; }
      if (one.star === "**") { env.vars.set(one.name, Dict.from(Object.entries(left))); for (const key of Object.keys(left)) delete left[key]; continue; }
      if (rest.length && !one.keyOnly) { if (one.name in left) throw fault("TypeError", `${fn.name}() got multiple values for argument '${one.name}'`); env.vars.set(one.name, rest.shift()); } else if (one.name in left) { env.vars.set(one.name, left[one.name]); delete left[one.name]; } else if (fn.ors.has(one.name)) env.vars.set(one.name, fn.ors.get(one.name)); else (one.keyOnly ? named : missing).push(one.name);
    }
    const title = `${fn.cls ? `${fn.cls.name}.` : ""}${fn.name}()`; const takes = params.filter((one) => !one.star && !one.keyOnly).length;
    for (const [kind, all] of [["positional", missing], ["keyword-only", named]] as const) if (all.length) throw fault("TypeError", `${title} missing ${all.length} required ${kind} argument${all.length > 1 ? "s" : ""}: ${all.length > 2 ? `${all.slice(0, -1).map((one) => `'${one}'`).join(", ")}, and '${all.at(-1)}'` : all.map((one) => `'${one}'`).join(" and ")}`);
    if (rest.length) throw fault("TypeError", `${title} takes ${takes} positional argument${takes === 1 ? "" : "s"} but ${args.length} ${args.length === 1 ? "was" : "were"} given`);
    const [odd] = Object.keys(left); if (odd) throw fault("TypeError", `${title} got an unexpected keyword argument '${odd}'`);
    return env;
  }
  private *inside(fn: Func, env: Env): Steps {
    this.depth += 1; if (this.depth > 180) { this.depth -= 1; throw fault("RecursionError", "maximum recursion depth exceeded"); }
    try { const left = yield* this.body(fn.node.body, env); return left instanceof Return ? left.value : null; } catch (error) { if (error instanceof PyErr) error.frames.unshift({ line: env.frame.line, name: fn.name, unit: fn.unit }); throw error; } finally { this.depth -= 1; }
  }
  /** Asks an object for one of its own special methods, in Python or in JavaScript. undefined when it has none. */
  *ask(on: any, name: string, native: keyof Native, args: any[]): Steps { if (on instanceof Inst) { const own = on.cls.find(name); if (own) return yield* this.call(own, [on, ...args]); } if (typeof on?.[native] === "function") return yield* this.let(on[native](...args)); return undefined; }

  *get(on: any, name: string): Steps { const got = yield* this.find(on, name); if (got === undefined) throw on instanceof Mod ? fault("AttributeError", `module '${on.name}' has no attribute '${name}'`) : on instanceof PyClass ? fault("AttributeError", `type object '${on.name}' has no attribute '${name}'`) : fault("AttributeError", `'${typeName(on)}' object has no attribute '${name}'`); return got; }
  *find(on: any, name: string): Steps {
    if (on instanceof Inst) {
      const own = on.cls.find(name);
      if (own instanceof Property) return yield* this.call(own.get, [on]);
      if (on.at.has(name)) return on.at.get(name);
      if (own !== undefined) return own instanceof Func || (own instanceof Fn && own.type === "method") ? new Bound(on, own) : own instanceof Plain ? (own.onClass ? new Bound(on.cls, own.fn) : own.fn) : own;
      if (name === "__class__") return on.cls; if (name === "__dict__") return Dict.from(on.at);
      const attr = on.cls.order.find((one) => one.$attr)?.$attr?.(name); if (attr !== undefined) return yield* this.let(attr);
      const other = on.cls.find("__getattr__"); return other ? yield* this.call(other, [on, name]) : undefined;
    }
    if (on instanceof PyClass) { const own = on.find(name); if (own instanceof Plain) return own.onClass ? new Bound(on, own.fn) : own.fn; if (own !== undefined) return own; if (name === "__name__") return on.name; const maker = on.order.find((one) => one.$attr); const got = maker?.$attr!.call(on, name); return got === undefined ? undefined : yield* this.let(got); }
    if (on instanceof Mod) return on.ns.get(name);
    if (on instanceof Func) return name === "__name__" ? on.name : on.more.get(name);
    if (on instanceof Super) { const order: PyClass[] = on.self instanceof Inst ? on.self.cls.order : []; const next = order.slice(order.indexOf(on.cls!) + 1).find((one) => one.ns.has(name)); if (next) return new Bound(on.self, next.ns.get(name)); return name === "__init__" ? new Fn("__init__", (args) => { if (on.self instanceof Inst && on.self.cls.under(exceptions.BaseException)) on.self.at.set("args", Tuple.of_(args)); return null; }) : undefined; }
    if (on instanceof Property) return name === "setter" ? new Fn("setter", ([fn]) => { on.set = fn; return on; }) : undefined;
    const method = this.method?.(on, name); if (method !== undefined) return method;
    if (typeof on?.$get === "function") { const got = on.$get(name); return isSteps(got) ? yield* got : got; }
    return undefined;
  }
  /** The methods of str, list, dict and the rest. Filled in by builtins.ts. */
  method: ((on: any, name: string) => any) | null = null;
  *set(on: any, name: string, value: any): Steps {
    if (on instanceof Inst) { const own = on.cls.find(name); if (own instanceof Property) { if (!own.set) throw fault("AttributeError", `property '${name}' of '${on.cls.name}' object has no setter`); yield* this.call(own.set, [on, value]); return; } if (on.$set) { yield* this.let(on.$set(name, value)); return; } on.at.set(name, value); return; }
    if (on instanceof PyClass) { on.ns.set(name, value); return; }
    if (on instanceof Func) { on.more.set(name, value); return; }
    if (on instanceof Mod) { on.ns.set(name, value); return; }
    if (typeof on?.$set === "function") { yield* this.let(on.$set(name, value)); return; }
    throw fault("AttributeError", `'${typeName(on)}' object has no attribute '${name}'`);
  }
  *item(on: any, key: any): Steps {
    if (key instanceof Slice && (Array.isArray(on) || typeof on === "string" || on instanceof Range)) { const all = typeof on === "string" ? [...on] : [...on]; const got = key.of(all); return typeof on === "string" ? got.join("") : on instanceof Tuple ? Tuple.of_(got) : got; }
    if (Array.isArray(on) || on instanceof Range) { const all = Array.isArray(on) ? on : [...on]; return all[at(all, key, typeName(on))]; }
    if (typeof on === "string") { const all = [...on]; return all[at(all, key, "string")]; }
    if (on instanceof Dict) { if (!on.has(key)) throw fault("KeyError", key); return on.get(key); }
    if (on instanceof PyClass) return new Alias(on, key instanceof Tuple ? [...key] : [key]);
    const got = yield* this.ask(on, "__getitem__", "$item", [key]); if (got === undefined) throw fault("TypeError", `'${typeName(on)}' object is not subscriptable`); return got;
  }
  *setItem(on: any, key: any, value: any): Steps {
    if (Array.isArray(on) && !(on instanceof Tuple)) { on[at(on, key, "list assignment")] = value; return; }
    if (on instanceof Dict) { on.set(key, value); return; }
    if ((yield* this.ask(on, "__setitem__", "$setItem", [key, value])) === undefined) throw fault("TypeError", `'${typeName(on)}' object does not support item assignment`);
  }
  *iter(on: any): Steps<Iterable<any>> {
    if (Array.isArray(on) || typeof on === "string" || on instanceof Range) return on; if (on instanceof Dict) return on.keys(); if (on instanceof PySet) return on.values();
    const got = yield* this.ask(on, "__iter__", "$iter", []); if (got === undefined || got === on) throw fault("TypeError", `'${typeName(on)}' object is not iterable`); return got[Symbol.iterator] && !(got instanceof Dict) ? got : yield* this.iter(got);
  }
  *true(on: any): Steps<boolean> {
    if (on === null || on === undefined || on === false || on === 0 || on === "") return false; if (on === true || typeof on === "number" || typeof on === "string") return true; if (on instanceof Float) return on.v !== 0;
    if (Array.isArray(on) || on instanceof Range) return on.length > 0; if (on instanceof Dict || on instanceof PySet) return on.size > 0; if (on instanceof Bytes) return on.text.length > 0;
    const said = yield* this.ask(on, "__bool__", "$bool", []); if (said !== undefined) return !!said; const long = yield* this.ask(on, "__len__", "$len", []); return long === undefined ? true : long > 0;
  }
  *repr(on: any): Steps<string> {
    if (on instanceof Inst || (on && typeof on === "object" && typeof on.$repr === "function")) { const said = yield* this.ask(on, "__repr__", "$repr", []); if (said !== undefined) return said; }
    if (Array.isArray(on)) { const all: string[] = []; for (const one of on) all.push(yield* this.repr(one)); return on instanceof Tuple ? `(${all.join(", ")}${on.length === 1 ? "," : ""})` : `[${all.join(", ")}]`; }
    if (on instanceof Dict) { const all: string[] = []; for (const [key, one] of on.entries()) all.push(`${yield* this.repr(key)}: ${yield* this.repr(one)}`); return `{${all.join(", ")}}`; }
    return repr(on);
  }
  *str(on: any): Steps<string> { if (typeof on === "string") return on; if (on instanceof Inst || (on && typeof on === "object" && typeof on.$str === "function")) { const said = yield* this.ask(on, "__str__", "$str", []); if (said !== undefined) return said; if (on instanceof Inst && on.cls.under(exceptions.BaseException)) return str(on); } return yield* this.repr(on); }
  *compare(op: string, a: any, b: any): Steps {
    if (op === "is") return a === b || (a === undefined && b === null); if (op === "is not") return a !== b;
    if (op === "in" || op === "not in") {
      let has: boolean;
      if (typeof b === "string") { if (typeof a !== "string") throw fault("TypeError", `'in <string>' requires string as left operand, not ${typeName(a)}`); has = b.includes(a); } else if (b instanceof Dict || b instanceof PySet) has = b.has(a);
      else { const said = yield* this.ask(b, "__contains__", "$contains", [a]); if (said !== undefined) has = !!said; else { has = false; for (const one of yield* this.iter(b)) if (yield* this.true(yield* this.compare("==", one, a))) { has = true; break; } } }
      return op === "in" ? has : !has;
    }
    const names: Record<string, string> = { "==": "__eq__", "!=": "__ne__", "<": "__lt__", ">": "__gt__", "<=": "__le__", ">=": "__ge__" }; const turned: Record<string, string> = { "<": ">", ">": "<", "<=": ">=", ">=": "<=" };
    for (const [one, other, way] of [[a, b, op], [b, a, turned[op] ?? op]] as const) { if (one instanceof Inst) { const own = one.cls.find(names[way]); if (own) return yield* this.call(own, [one, other]); if (way === "!=") { const eq = one.cls.find("__eq__"); if (eq) return !(yield* this.true(yield* this.call(eq, [one, other]))); } } if (typeof one?.$compare === "function") { const said = yield* this.let(one.$compare(way, other)); if (said !== null) return said; } }
    if (op === "==") return same(a, b); if (op === "!=") return !same(a, b); return order(op, a, b);
  }
  *op(op: string, a: any, b: any, inPlace = false): Steps {
    const [x, y] = [num(a), num(b)];
    if (x !== null && y !== null) {
      const real = a instanceof Float || b instanceof Float; const back = (v: number) => (real ? new Float(v) : v);
      switch (op) {
        case "+": return back(x + y); case "-": return back(x - y); case "*": return back(x * y);
        case "/": if (!y) throw fault("ZeroDivisionError", real ? "float division by zero" : "division by zero"); return new Float(x / y);
        case "//": if (!y) throw fault("ZeroDivisionError", real ? "float floor division by zero" : "integer division or modulo by zero"); return back(Math.floor(x / y));
        case "%": if (!y) throw fault("ZeroDivisionError", real ? "float modulo" : "integer modulo by zero"); return back(((x % y) + y) % y || 0);
        case "**": return !real && y >= 0 ? x ** y : new Float(x ** y);
        case "|": case "&": case "^": case "<<": case ">>": if (!real) return op === "|" ? x | y : op === "&" ? x & y : op === "^" ? x ^ y : op === "<<" ? x * 2 ** y : Math.floor(x / 2 ** y);
      }
    }
    if (op === "+") { if (typeof a === "string" && typeof b === "string") return a + b; if (a instanceof Bytes && b instanceof Bytes) return new Bytes(a.text + b.text); if (Array.isArray(a) && Array.isArray(b) && a instanceof Tuple === b instanceof Tuple) { if (inPlace && !(a instanceof Tuple)) { a.push(...b); return a; } return a instanceof Tuple ? Tuple.of_([...a, ...b]) : [...a, ...b]; } if (typeof a === "string") throw fault("TypeError", `can only concatenate str (not "${typeName(b)}") to str`); }
    if (op === "*") { const [many, times] = typeof b === "number" ? [a, b] : [b, a]; if (typeof times === "number") { if (typeof many === "string") return many.repeat(Math.max(0, times)); if (Array.isArray(many)) { const out: any[] = []; for (let n = 0; n < times; n += 1) out.push(...many); return many instanceof Tuple ? Tuple.of_(out) : out; } } }
    if (op === "%" && typeof a === "string") { const args = b instanceof Tuple ? [...b] : [b]; let n = 0; const shown: string[] = []; for (const one of args) shown.push(one instanceof Dict ? "" : yield* this.str(one)); return a.replace(/%(?:\((\w+)\))?(\.\d+)?([sdrf%])/g, (_, key, digits, kind) => { if (kind === "%") return "%"; const at = n++; const value = key ? (args[0] as Dict).get(key) : args[at]; return kind === "f" ? (num(value) ?? 0).toFixed(digits ? Number(digits.slice(1)) : 6) : kind === "r" ? repr(value) : key ? str(value) : shown[at]; }); }
    if (a instanceof PySet && b instanceof PySet) return new PySet(op === "|" ? [...a.values(), ...b.values()] : op === "&" ? a.values().filter((one) => b.has(one)) : op === "-" ? a.values().filter((one) => !b.has(one)) : []);
    if (a instanceof Dict && b instanceof Dict && op === "|") return Dict.from([...a.entries(), ...b.entries()]);
    if (op === "|" && (a instanceof PyClass || a instanceof Alias)) return a;
    const names: Record<string, string> = { "+": "add", "-": "sub", "*": "mul", "/": "truediv", "//": "floordiv", "%": "mod", "**": "pow", "|": "or", "&": "and" };
    if (a instanceof Inst) { const own = a.cls.find(`__${names[op]}__`); if (own) return yield* this.call(own, [a, b]); } if (b instanceof Inst) { const own = b.cls.find(`__r${names[op]}__`); if (own) return yield* this.call(own, [b, a]); }
    if (typeof a?.$op === "function") { const got = yield* this.let(a.$op(op, b)); if (got !== null) return got; }
    throw fault("TypeError", `unsupported operand type(s) for ${op}${inPlace ? "=" : ""}: '${typeName(a)}' and '${typeName(b)}'`);
  }
}
const TICK = Symbol("tick");
export const SUPER = new Fn("super", () => null);
class Super { constructor(readonly cls: PyClass | null, readonly self: any) {} }
/** list[User] and the like, as an annotation holds them. */
export class Alias { $type = "GenericAlias"; constructor(readonly origin: PyClass, readonly args: any[]) {} }
export class Slice { constructor(readonly from: number | null, readonly to: number | null, readonly step: number | null) {} of(all: any[]) { const step = this.step ?? 1; if (!step) throw fault("ValueError", "slice step cannot be zero"); const n = all.length; const clamp = (v: number | null, or: number) => (v === null ? or : Math.min(step < 0 ? n - 1 : n, Math.max(step < 0 ? -1 : 0, v < 0 ? v + n : v))); const out: any[] = []; if (step > 0) for (let i = clamp(this.from, 0); i < clamp(this.to, n); i += step) out.push(all[i]); else for (let i = clamp(this.from, n - 1); i > clamp(this.to, -1); i += step) out.push(all[i]); return out; } }
function at(all: any[], key: any, kind = "list") { const n = num(key); if (n === null || key instanceof Float) throw fault("TypeError", `${kind.replace(" assignment", "")} indices must be integers or slices, not ${typeName(key)}`); const i = n < 0 ? n + all.length : n; if (i < 0 || i >= all.length) throw fault("IndexError", `${kind} index out of range`); return i; }
function close(a: string, b: string) { if (Math.abs(a.length - b.length) > 1 || a === b) return false; let i = 0; while (i < a.length && a[i] === b[i]) i += 1; let j = 0; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j += 1; return Math.max(a.length, b.length) - i - j <= 1 || (a.length === b.length && a.length - i - j === 2 && a[i] === b[i + 1] && a[i + 1] === b[i]); }
/** format(value, spec), for the specs people write. */
export function format(value: any, spec: string): string {
  const found = /^(?:(.)?([<>^=]))?([-+ ])?(#)?(0)?(\d+)?([,_])?(?:\.(\d+))?([bcdeEfFgGnosxX%])?$/su.exec(spec); if (!found) throw fault("ValueError", `Invalid format specifier '${spec}' for object of type '${typeName(value)}'`);
  const [, fill, align, sign, , zero, width, comma, digits, kind] = found; const n = num(value); let text: string;
  if (n === null || (typeof value === "string")) { if (kind && kind !== "s") throw fault("ValueError", `Unknown format code '${kind}' for object of type '${typeName(value)}'`); text = digits ? str(value).slice(0, Number(digits)) : str(value); }
  else {
    const size = Math.abs(n); text = kind === "%" ? `${(size * 100).toFixed(Number(digits ?? 6))}%` : kind === "x" ? size.toString(16) : kind === "X" ? size.toString(16).toUpperCase() : kind === "b" ? size.toString(2) : kind === "o" ? size.toString(8) : kind === "e" ? size.toExponential(Number(digits ?? 6)).replace(/e([+-])(\d)$/, "e$10$2") : kind === "f" || kind === "F" || (digits && !kind) ? size.toFixed(Number(digits ?? 6)) : value instanceof Float ? number(size) : String(size);
    if (comma) { const [whole, ...rest] = text.split("."); text = [whole.replace(/\B(?=(\d{3})+$)/g, comma), ...rest].join("."); }
    const mark = n < 0 ? "-" : sign === "+" ? "+" : sign === " " ? " " : ""; if (zero && width) text = text.padStart(Number(width) - mark.length, "0"); text = mark + text;
  }
  const gap = Number(width ?? 0) - [...text].length; if (gap <= 0) return text; const pad = fill ?? " "; const way = align ?? (n !== null && typeof value !== "string" ? ">" : "<");
  return way === "<" ? text + pad.repeat(gap) : way === "^" ? pad.repeat(Math.floor(gap / 2)) + text + pad.repeat(Math.ceil(gap / 2)) : pad.repeat(gap) + text;
}
