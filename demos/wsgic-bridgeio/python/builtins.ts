/** The everyday names a Python program expects to find, and the methods of str, list, dict and set. */
import { builtinTypes, Bytes, Coroutine, Dict, exceptions, fault, Float, Fn, format, Func, Bound, Inst, Mod, num, objectClass, order, Plain, Property, PyClass, PySet, Range, repr, same, str, SUPER, Tuple, typeName, Vm, idOf, type Kw, type Steps } from "./run";

const type = (name: string, $make: (args: any[], kw: Kw) => any, ns: Record<string, any> = {}) => { const made = new PyClass(name, [objectClass], new Map(Object.entries(ns))); made.$make = $make; builtinTypes.set(name, made); return made; };
export const fn = (name: string, go: (args: any[], kw: Kw) => any) => new Fn(name, go);
export const typeOf = (value: any): PyClass | null => (value instanceof Inst ? value.cls : builtinTypes.get(typeName(value)) ?? null);

/** A new Python with nothing in it but the built-in names. after(ms) is how it waits. */
export function python(after: (ms: number, go: () => void) => void, now: () => Date = () => new Date()) {
  const vm = new Vm(); const list = function* (on: any): Steps<any[]> { return [...(yield* vm.iter(on))]; };
  const sorted = function* (items: any[], kw: Kw): Steps<any[]> {
    const keyed: [any, any][] = []; for (const one of items) keyed.push([kw.key ? yield* vm.call(kw.key, [one]) : one, one]);
    const less = function* (a: any, b: any): Steps<boolean> { return a instanceof Inst ? yield* vm.true(yield* vm.compare("<", a, b)) : order("<", a, b); };
    for (let i = 1; i < keyed.length; i += 1) { const one = keyed[i]; let at = i; while (at > 0 && (yield* less(one[0], keyed[at - 1][0]))) { keyed[at] = keyed[at - 1]; at -= 1; } keyed[at] = one; }
    const out = keyed.map(([, one]) => one); return kw.reverse ? out.reverse() : out;
  };
  const best = (word: string, op: string) => fn(word, function* (args, kw) { const all = args.length === 1 ? yield* list(args[0]) : args; if (!all.length) { if ("default" in kw) return kw.default; throw fault("ValueError", `${word}() iterable argument is empty`); } let top = all[0]; let key = kw.key ? yield* vm.call(kw.key, [top]) : top; for (const one of all.slice(1)) { const next = kw.key ? yield* vm.call(kw.key, [one]) : one; if (order(op, next, key)) { top = one; key = next; } } return top; });
  const whole = (value: any, base = 10) => { const n = num(value); if (n !== null) { if (!Number.isFinite(n)) throw fault("OverflowError", "cannot convert float infinity to integer"); return Math.trunc(n); } if (typeof value === "string" && (base === 10 ? /^\s*[+-]?\d[\d_]*\s*$/ : /^\s*[+-]?\w+\s*$/).test(value)) return parseInt(value.replaceAll("_", ""), base); if (typeof value === "string") throw fault("ValueError", `invalid literal for int() with base ${base}: ${repr(value)}`); return undefined; };

  const all: Record<string, any> = {
    print: fn("print", function* (args, kw) { const parts: string[] = []; for (const one of args) parts.push(yield* vm.str(one)); vm.print(parts.join(kw.sep ?? " ") + (kw.end ?? "\n")); return null; }),
    len: fn("len", function* ([on]) { if (typeof on === "string") return [...on].length; if (Array.isArray(on) || on instanceof Range) return on.length; if (on instanceof Dict || on instanceof PySet) return on.size; if (on instanceof Bytes) return on.text.length; const got = yield* vm.ask(on, "__len__", "$len", []); if (got === undefined) throw fault("TypeError", `object of type '${typeName(on)}' has no len()`); return got; }),
    sum: fn("sum", function* ([on, start = 0]) { let total = start; for (const one of yield* list(on)) total = yield* vm.op("+", total, one); return total; }),
    min: best("min", "<"), max: best("max", ">"),
    sorted: fn("sorted", function* ([on], kw) { return yield* sorted(yield* list(on), kw); }),
    reversed: fn("reversed", function* ([on]) { return (yield* list(on)).reverse(); }),
    enumerate: fn("enumerate", function* ([on, start = 0], kw) { return (yield* list(on)).map((one: any, at: number) => Tuple.of_([at + (kw.start ?? start), one])); }),
    zip: fn("zip", function* (args) { const rows: any[][] = []; for (const one of args) rows.push(yield* list(one)); const n = rows.length ? Math.min(...rows.map((row) => row.length)) : 0; return Array.from({ length: n }, (_, at) => Tuple.of_(rows.map((row) => row[at]))); }),
    map: fn("map", function* ([go, ...ons]) { const rows: any[][] = []; for (const one of ons) rows.push(yield* list(one)); const out: any[] = []; for (let at = 0; at < Math.min(...rows.map((row) => row.length)); at += 1) out.push(yield* vm.call(go, rows.map((row) => row[at]))); return out; }),
    filter: fn("filter", function* ([go, on]) { const out: any[] = []; for (const one of yield* list(on)) if (yield* vm.true(go === null ? one : yield* vm.call(go, [one]))) out.push(one); return out; }),
    any: fn("any", function* ([on]) { for (const one of yield* list(on)) if (yield* vm.true(one)) return true; return false; }),
    all: fn("all", function* ([on]) { for (const one of yield* list(on)) if (!(yield* vm.true(one))) return false; return true; }),
    abs: fn("abs", ([on]) => { const n = num(on); if (n === null) throw fault("TypeError", `bad operand type for abs(): '${typeName(on)}'`); return on instanceof Float ? new Float(Math.abs(n)) : Math.abs(n); }),
    round: fn("round", ([on, digits]) => { const n = num(on); if (n === null) throw fault("TypeError", `type ${typeName(on)} doesn't define __round__ method`); const even = (v: number) => { const low = Math.floor(v); return v - low === 0.5 ? (low % 2 ? low + 1 : low) : Math.round(v); }; if (digits === undefined || digits === null) return even(n); return on instanceof Float ? new Float(Number(n.toFixed(digits))) : n; }),
    divmod: fn("divmod", function* ([a, b]) { return Tuple.of_([yield* vm.op("//", a, b), yield* vm.op("%", a, b)]); }),
    pow: fn("pow", function* ([a, b]) { return yield* vm.op("**", a, b); }),
    chr: fn("chr", ([n]) => String.fromCodePoint(n)), ord: fn("ord", ([one]) => one.codePointAt(0)), id: fn("id", ([on]) => idOf(on)),
    repr: fn("repr", function* ([on]) { return yield* vm.repr(on); }), format: fn("format", ([on, spec = ""]) => format(on, spec)),
    callable: fn("callable", ([on]) => on instanceof Func || on instanceof Bound || on instanceof Fn || on instanceof PyClass || typeof on?.$call === "function" || (on instanceof Inst && on.cls.has("__call__"))),
    isinstance: fn("isinstance", ([on, kinds]) => (kinds instanceof Tuple ? [...kinds] : [kinds]).some((kind) => kind === objectClass || (kind?.name === "int" && typeof on === "boolean") || typeOf(on)?.under(kind))),
    issubclass: fn("issubclass", ([on, kinds]) => (kinds instanceof Tuple ? [...kinds] : [kinds]).some((kind) => on.under(kind))),
    getattr: fn("getattr", function* ([on, name, ...or]) { const got = yield* vm.find(on, name); return got !== undefined ? got : or.length ? or[0] : yield* vm.get(on, name); }),
    setattr: fn("setattr", function* ([on, name, value]) { yield* vm.set(on, name, value); return null; }),
    hasattr: fn("hasattr", function* ([on, name]) { return (yield* vm.find(on, name)) !== undefined; }),
    dir: fn("dir", ([on]) => (on instanceof Inst ? [...new Set([...on.at.keys(), ...on.cls.order.flatMap((one) => [...one.ns.keys()])])].sort() : on instanceof PyClass || on instanceof Mod ? [...on.ns.keys()].sort() : [])),
    vars: fn("vars", ([on]) => Dict.from(on.at ?? on.ns)),
    property: fn("property", ([go]) => new Property(go)), staticmethod: fn("staticmethod", ([go]) => new Plain(go, false)), classmethod: fn("classmethod", ([go]) => new Plain(go, true)),
    super: SUPER, object: objectClass,
    int: type("int", ([on = 0, base = 10]) => { const got = whole(on, base); if (got === undefined) { if (typeof on?.$number === "number") return on.$number; throw fault("TypeError", `int() argument must be a string, a bytes-like object or a real number, not '${typeName(on)}'`); } return got; }),
    float: type("float", ([on = 0]) => { const n = num(on); if (n !== null) return new Float(n); const read = typeof on === "string" ? on.trim().toLowerCase() : ""; if (/^[+-]?(\d[\d_]*\.?\d*|\.\d+)(e[+-]?\d+)?$/.test(read)) return new Float(Number(read.replaceAll("_", ""))); if (/^[+-]?inf(inity)?$/.test(read)) return new Float(read[0] === "-" ? -Infinity : Infinity); if (read === "nan") return new Float(NaN); throw typeof on === "string" ? fault("ValueError", `could not convert string to float: ${repr(on)}`) : fault("TypeError", `float() argument must be a string or a real number, not '${typeName(on)}'`); }),
    str: type("str", function* ([on = ""]) { return yield* vm.str(on); }), bool: type("bool", function* ([on = false]) { return yield* vm.true(on); }),
    list: type("list", function* ([on]) { return on === undefined ? [] : yield* list(on); }), tuple: type("tuple", function* ([on]) { return Tuple.of_(on === undefined ? [] : yield* list(on)); }),
    set: type("set", function* ([on]) { return new PySet(on === undefined ? [] : yield* list(on)); }),
    dict: type("dict", function* ([on], kw) { const out = new Dict(); if (on instanceof Dict) for (const [key, value] of on.entries()) out.set(key, value); else if (on !== undefined) for (const pair of yield* list(on)) { const [key, value] = yield* list(pair); out.set(key, value); } for (const key of Object.keys(kw)) out.set(key, kw[key]); return out; }),
    bytes: type("bytes", ([on = ""]) => { if (on instanceof Bytes) return on; if (typeof on === "string") return new Bytes(on); if (Array.isArray(on)) return new Bytes(String.fromCharCode(...on)); throw fault("TypeError", `cannot convert '${typeName(on)}' object to bytes`); }),
    range: type("range", (args) => { const [a, b, step = 1] = args.map((one) => { if (num(one) === null || one instanceof Float) throw fault("TypeError", `'${typeName(one)}' object cannot be interpreted as an integer`); return Number(one); }); if (!step) throw fault("ValueError", "range() arg 3 must not be zero"); return b === undefined ? new Range(0, a, 1) : new Range(a, b, step); }),
    ...exceptions, __name__: "__main__",
  };
  const kind = new PyClass("type", [objectClass], new Map()); kind.$make = ([on]) => typeOf(on) ?? kind; all.type = kind;
  for (const [name, value] of Object.entries(all)) vm.builtins.set(name, value);

  /* ---------- methods ---------- */
  const text: Record<string, (on: string, args: any[], kw: Kw) => any> = {
    upper: (on) => on.toUpperCase(), lower: (on) => on.toLowerCase(), title: (on) => on.toLowerCase().replace(/\p{L}+/gu, (one) => one[0].toUpperCase() + one.slice(1)), capitalize: (on) => on.slice(0, 1).toUpperCase() + on.slice(1).toLowerCase(), swapcase: (on) => on.replace(/\p{L}/gu, (one) => (one === one.toUpperCase() ? one.toLowerCase() : one.toUpperCase())),
    strip: (on, [set]) => cut(on, set, 3), lstrip: (on, [set]) => cut(on, set, 1), rstrip: (on, [set]) => cut(on, set, 2),
    split: (on, [by, most = -1]) => { if (by === undefined || by === null) return on.trim() ? on.trim().split(/\s+/) : []; if (by === "") throw fault("ValueError", "empty separator"); const parts = on.split(by); return most < 0 || parts.length <= most + 1 ? parts : [...parts.slice(0, most), parts.slice(most).join(by)]; },
    splitlines: (on) => on.replace(/\n$/, "").split("\n"), replace: (on, [a, b]) => on.replaceAll(a, b), startswith: (on, [by]) => (by instanceof Tuple ? [...by] : [by]).some((one) => on.startsWith(one)), endswith: (on, [by]) => (by instanceof Tuple ? [...by] : [by]).some((one) => on.endsWith(one)),
    find: (on, [what]) => on.indexOf(what), rfind: (on, [what]) => on.lastIndexOf(what), index: (on, [what]) => { const at = on.indexOf(what); if (at < 0) throw fault("ValueError", "substring not found"); return at; }, count: (on, [what]) => on.split(what).length - 1,
    isdigit: (on) => /^\d+$/.test(on), isnumeric: (on) => /^\d+$/.test(on), isalpha: (on) => /^\p{L}+$/u.test(on), isalnum: (on) => /^[\p{L}\d]+$/u.test(on), isspace: (on) => /^\s+$/.test(on), isupper: (on) => on !== on.toLowerCase() && on === on.toUpperCase(), islower: (on) => on !== on.toUpperCase() && on === on.toLowerCase(),
    zfill: (on, [n]) => (/^[+-]/.test(on) ? on[0] + on.slice(1).padStart(n - 1, "0") : on.padStart(n, "0")), ljust: (on, [n, pad = " "]) => on.padEnd(n, pad), rjust: (on, [n, pad = " "]) => on.padStart(n, pad), center: (on, [n, pad = " "]) => format(on, `${pad}^${n}`),
    encode: (on) => new Bytes(on), removeprefix: (on, [by]) => (on.startsWith(by) ? on.slice(by.length) : on), removesuffix: (on, [by]) => (by && on.endsWith(by) ? on.slice(0, -by.length) : on),
    join: function* (on, [items]) { const parts = yield* list(items); const at = parts.findIndex((one) => typeof one !== "string"); if (at >= 0) throw fault("TypeError", `sequence item ${at}: expected str instance, ${typeName(parts[at])} found`); return parts.join(on); },
    format: function* (on, args, kw) { let n = 0; const out: string[] = []; for (const part of on.split(/(\{\{|\}\}|\{[^{}]*\})/)) { if (part === "{{") out.push("{"); else if (part === "}}") out.push("}"); else if (part[0] === "{" && part.endsWith("}")) { const [name, spec = ""] = part.slice(1, -1).split(":"); const value = name === "" ? args[n++] : /^\d+$/.test(name) ? args[Number(name)] : kw[name]; if (value === undefined) throw /^\d*$/.test(name) ? fault("IndexError", "Replacement index out of range for positional args tuple") : fault("KeyError", name); out.push(spec ? format(value, spec) : yield* vm.str(value)); } else out.push(part); } return out.join(""); },
  };
  const rows: Record<string, (on: any[], args: any[], kw: Kw) => any> = {
    append: (on, [one]) => { on.push(one); return null; }, extend: function* (on, [more]) { on.push(...(yield* list(more))); return null; }, insert: (on, [at, one]) => { on.splice(at, 0, one); return null; },
    pop: (on, [at = -1]) => { if (!on.length) throw fault("IndexError", "pop from empty list"); const i = at < 0 ? at + on.length : at; if (i < 0 || i >= on.length) throw fault("IndexError", "pop index out of range"); return on.splice(i, 1)[0]; },
    remove: (on, [one]) => { const at = on.findIndex((each) => same(each, one)); if (at < 0) throw fault("ValueError", "list.remove(x): x not in list"); on.splice(at, 1); return null; },
    index: (on, [one]) => { const at = on.findIndex((each) => same(each, one)); if (at < 0) throw fault("ValueError", `${repr(one)} is not in list`); return at; }, count: (on, [one]) => on.filter((each) => same(each, one)).length,
    clear: (on) => { on.length = 0; return null; }, copy: (on) => [...on], reverse: (on) => { on.reverse(); return null; }, sort: function* (on, _, kw) { const done = yield* sorted([...on], kw); on.splice(0, on.length, ...done); return null; },
  };
  const maps: Record<string, (on: Dict, args: any[], kw: Kw) => any> = {
    get: (on, [key, or = null]) => (on.has(key) ? on.get(key) : or), keys: (on) => on.keys(), values: (on) => on.values(), items: (on) => [...on.entries()].map(([key, value]) => Tuple.of_([key, value])),
    pop: (on, [key, ...or]) => { if (!on.has(key)) { if (or.length) return or[0]; throw fault("KeyError", key); } const got = on.get(key); on.delete(key); return got; }, setdefault: (on, [key, or = null]) => { if (!on.has(key)) on.set(key, or); return on.get(key); },
    update: (on, [more], kw) => { if (more instanceof Dict) for (const [key, value] of more.entries()) on.set(key, value); for (const key of Object.keys(kw)) on.set(key, kw[key]); return null; }, copy: (on) => Dict.from(on.entries()), clear: (on) => { on.map.clear(); return null; },
  };
  const sets: Record<string, (on: PySet, args: any[]) => any> = { add: (on, [one]) => { on.add(one); return null; }, discard: (on, [one]) => { on.delete(one); return null; }, remove: (on, [one]) => { if (!on.delete(one)) throw fault("KeyError", one); return null; }, union: function* (on, [more]) { return new PySet([...on.values(), ...(yield* list(more))]); }, copy: (on) => new PySet(on.values()) };
  const own = <T,>(table: Record<string, (on: T, args: any[], kw: Kw) => any>, on: T, name: string) => (Object.hasOwn(table, name) ? new Fn(name, (args, kw) => table[name](on, args, kw)) : undefined);
  vm.method = (on, name) => typeof on === "string" ? own(text, on, name) : on instanceof Tuple ? (name === "index" || name === "count" ? own(rows, on, name) : undefined) : Array.isArray(on) ? (on.constructor !== Array && typeof (on as any).$get === "function" ? (on as any).$get(name) : undefined) ?? own(rows, on, name) : on instanceof Dict ? own(maps, on, name) : on instanceof PySet ? own(sets, on, name) : on instanceof Bytes ? (name === "decode" ? fn("decode", () => on.text) : name === "hex" ? fn("hex", () => [...new TextEncoder().encode(on.text)].map((one) => one.toString(16).padStart(2, "0")).join("")) : undefined) : on instanceof Float && name === "is_integer" ? fn(name, () => Number.isInteger(on.v)) : undefined;

  /* ---------- modules ---------- */
  const mod = (name: string, ns: Record<string, any>) => { const made = new Mod(name, new Map(Object.entries(ns))); vm.modules.set(name, made); return made; };
  const real = (name: string, go: (...n: number[]) => number) => fn(name, (args) => { const got = go(...args.map((one) => { const n = num(one); if (n === null) throw fault("TypeError", `must be real number, not ${typeName(one)}`); return n; })); if (Number.isNaN(got)) throw fault("ValueError", "math domain error"); return new Float(got); });
  mod("math", { pi: new Float(Math.PI), e: new Float(Math.E), tau: new Float(Math.PI * 2), inf: new Float(Infinity), floor: fn("floor", ([n]) => Math.floor(num(n)!)), ceil: fn("ceil", ([n]) => Math.ceil(num(n)!)), ...Object.fromEntries((["sqrt", "sin", "cos", "tan", "atan2", "hypot", "log", "log2", "log10", "exp", "pow"] as const).map((name) => [name, real(name, Math[name] as any)])) });
  const pick = (from: number, to: number) => from + Math.floor(Math.random() * (to - from + 1));
  mod("random", { random: fn("random", () => new Float(Math.random())), randint: fn("randint", ([a, b]) => pick(a, b)), uniform: fn("uniform", ([a, b]) => new Float(num(a)! + Math.random() * (num(b)! - num(a)!))), choice: fn("choice", function* ([on]) { const all = yield* list(on); if (!all.length) throw fault("IndexError", "Cannot choose from an empty sequence"); return all[pick(0, all.length - 1)]; }), shuffle: fn("shuffle", ([on]) => { for (let at = on.length - 1; at > 0; at -= 1) { const to = pick(0, at); [on[at], on[to]] = [on[to], on[at]]; } return null; }) });
  const wait = (seconds: any) => new Promise<null>((resolve) => after(Math.max(0, (num(seconds) ?? 0) * 1000), () => resolve(null)));
  const running = (value: any) => { const going = vm.run(vm.await(value)); going.catch(() => {}); return { $type: "Task", $await: () => going.then((got) => got), $get: (name: string) => (name === "cancel" ? fn("cancel", () => null) : undefined) }; };
  const doing = (name: string, go: (args: any[], kw: Kw) => Steps) => fn(name, (args, kw) => new Coroutine(name, go(args, kw)));
  mod("asyncio", {
    sleep: doing("sleep", function* ([seconds]) { yield wait(seconds); return null; }), create_task: fn("create_task", ([one]) => running(one)),
    gather: doing("gather", function* (args) { const going = args.map((one) => running(one).$await()); return yield Promise.all(going); }),
    run: fn("run", function* ([one]) { return yield* vm.await(one); }),
  });
  mod("time", { time: fn("time", () => new Float(now().getTime() / 1000)), perf_counter: fn("perf_counter", () => new Float(performance.now() / 1000)), sleep: fn("sleep", function* ([seconds]) { yield wait(seconds); return null; }), strftime: fn("strftime", ([shape]) => strftime(now(), shape)) });
  const { datetime, date } = clock(now); mod("datetime", { datetime, date }); builtinTypes.set("datetime", datetime); builtinTypes.set("date", date);
  return { vm, mod, list, types: all as Record<string, PyClass>, datetime, date };
}
const cut = (on: string, set: string | null | undefined, ends: number) => { const has = (one: string) => (set ? set.includes(one) : /\s/.test(one)); let from = 0; let to = on.length; if (ends & 1) while (from < to && has(on[from])) from += 1; if (ends & 2) while (to > from && has(on[to - 1])) to -= 1; return on.slice(from, to); };

/* ---------- dates ---------- */
const two = (n: number) => String(n).padStart(2, "0");
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]; const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const strftime = (on: Date, shape: string) => shape.replace(/%([a-zA-Z%])/g, (all, one: string) => ({ Y: String(on.getFullYear()), m: two(on.getMonth() + 1), d: two(on.getDate()), H: two(on.getHours()), M: two(on.getMinutes()), S: two(on.getSeconds()), I: two(on.getHours() % 12 || 12), p: on.getHours() < 12 ? "AM" : "PM", A: DAYS[on.getDay()], a: DAYS[on.getDay()].slice(0, 3), B: MONTHS[on.getMonth()], b: MONTHS[on.getMonth()].slice(0, 3), y: two(on.getFullYear() % 100), f: `${on.getMilliseconds()}000`.padStart(6, "0"), "%": "%" })[one] ?? all);
/** A date, or a date with a time, as Python's datetime module has them. */
export class Moment {
  constructor(readonly on: Date, readonly timed: boolean) {}
  get $type() { return this.timed ? "datetime" : "date"; }
  get iso() { const day = `${String(this.on.getFullYear()).padStart(4, "0")}-${two(this.on.getMonth() + 1)}-${two(this.on.getDate())}`; const ms = this.on.getMilliseconds(); return this.timed ? `${day}T${two(this.on.getHours())}:${two(this.on.getMinutes())}:${two(this.on.getSeconds())}${ms ? `.${String(ms * 1000).padStart(6, "0")}` : ""}` : day; }
  static read(text: string, timed: boolean) { const found = /^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d)(?:\.(\d{1,6}))?)?)?$/.exec(text); if (!found || (!timed && found[4])) return null; const [, y, m, d, hour = 0, minute = 0, second = 0, part = "0"] = found; const on = new Date(+y, +m - 1, +d, +hour, +minute, +second, Number(part.padEnd(6, "0")) / 1000); return on.getMonth() === +m - 1 && on.getDate() === +d ? new Moment(on, timed) : null; }
  $repr() { const { on } = this; const parts = [on.getFullYear(), on.getMonth() + 1, on.getDate(), ...(this.timed ? [on.getHours(), on.getMinutes(), ...(on.getSeconds() || on.getMilliseconds() ? [on.getSeconds()] : []), ...(on.getMilliseconds() ? [on.getMilliseconds() * 1000] : [])] : [])]; return `datetime.${this.$type}(${parts.join(", ")})`; }
  $str() { return this.iso.replace("T", " "); }
  $format(spec: string) { return spec ? strftime(this.on, spec) : this.$str(); }
  $compare(op: string, other: any) { if (!(other instanceof Moment)) return null; const [a, b] = [this.on.getTime(), other.on.getTime()]; return op === "==" ? a === b : op === "!=" ? a !== b : op === "<" ? a < b : op === ">" ? a > b : op === "<=" ? a <= b : a >= b; }
  $get(name: string): any { const { on } = this; const parts: Record<string, any> = { year: on.getFullYear(), month: on.getMonth() + 1, day: on.getDate(), ...(this.timed ? { hour: on.getHours(), minute: on.getMinutes(), second: on.getSeconds(), microsecond: on.getMilliseconds() * 1000, date: fn("date", () => new Moment(new Date(on.getFullYear(), on.getMonth(), on.getDate()), false)) } : {}), isoformat: fn("isoformat", () => this.iso), strftime: fn("strftime", ([shape]) => strftime(on, shape)), weekday: fn("weekday", () => (on.getDay() + 6) % 7), ctime: fn("ctime", () => `${strftime(on, "%a %b")} ${String(on.getDate()).padStart(2)} ${strftime(on, "%H:%M:%S %Y")}`) }; return Object.hasOwn(parts, name) ? parts[name] : undefined; }
}
function clock(now: () => Date) {
  const make = (timed: boolean, base: PyClass) => {
    const name = timed ? "datetime" : "date"; const read = fn("fromisoformat", ([text]) => { if (typeof text !== "string") throw fault("TypeError", "fromisoformat: argument must be str"); const got = Moment.read(text, timed); if (!got) throw fault("ValueError", (timed ? /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])([T ]([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d+)?)?)?$/ : /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/).test(text) ? "day is out of range for month" : `Invalid isoformat string: ${repr(text)}`); return got; });
    const today = () => { const on = now(); return timed ? new Moment(on, true) : new Moment(new Date(on.getFullYear(), on.getMonth(), on.getDate()), false); };
    const made = new PyClass(name, [base], new Map<string, any>([["fromisoformat", read], ["today", fn("today", today)], ...(timed ? [["now", fn("now", today)] as [string, any]] : [])]));
    made.$make = (args) => { const [y, m, d, hour = 0, minute = 0, second = 0] = args; const on = new Date(y, m - 1, d, hour, minute, second); if (on.getMonth() !== m - 1 || on.getDate() !== d) throw fault("ValueError", m < 1 || m > 12 ? "month must be in 1..12" : "day is out of range for month"); return new Moment(on, timed); };
    return made;
  };
  const date = make(false, objectClass); return { date, datetime: make(true, date) };
}
