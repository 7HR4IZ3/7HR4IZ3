/** The library itself, carried over from sqlite_orm/: base.py, models.py, columns.py and helpers.py, method by method, so that the same model and the same call give the same SQL, in the same order. */
import { fn, Moment, python, typeOf } from "../wsgic-bridgeio/python/builtins";
import { Alias, builtinTypes, Bytes, defineError, Dict, exceptions, fault, Float, Fn, idOf, Inst, Mod, num, objectClass, PyClass, PyErr, repr, Tuple, typeName, type Kw, type Native, type Steps, type Vm } from "../wsgic-bridgeio/python/run";
import { Database, SqlError, type Cell } from "./engine";

const method = (name: string, go: (args: any[], kw: Kw) => any) => new Fn(name, go, "method");
if (!exceptions.DatabaseError) for (const [name, base] of [["DatabaseError", "Exception"], ["OperationalError", "DatabaseError"], ["IntegrityError", "DatabaseError"], ["ProgrammingError", "DatabaseError"]]) defineError(name, base);
/** py_to_sql */
const SQL: Record<string, string> = { float: "real", int: "integer", str: "text", bytes: "blob", date: "date", datetime: "timestamp" };
const sqlOf = (kind: any): string | undefined => (kind instanceof PyClass && builtinTypes.get(kind.name) === kind ? SQL[kind.name] : undefined);

/** helpers.List */
export class List extends Array<any> implements Native {
  static get [Symbol.species]() { return Array; } static of_(items: Iterable<any>) { const out = new List(); for (const one of items) out.push(one); return out; }
  get $type() { return "List"; } declare vm: Vm;
  $get(name: string): any {
    const { vm } = this; const self = this;
    switch (name) {
      case "first": return fn(name, () => { if (!self.length) throw fault("IndexError", "list index out of range"); return self[0]; }); case "last": return fn(name, () => { if (!self.length) throw fault("IndexError", "list index out of range"); return self.at(-1); });
      case "orderby": return fn(name, function* ([key]) { const sorted = vm.builtins.get("sorted"); return yield* vm.call(sorted, [[...self]], { key: fn("key", function* ([one]) { return yield* vm.item(one, key); }) }); });
      case "filter": return fn(name, function* ([go]) { const out = made(vm); for (const one of self) if (yield* vm.true(yield* vm.call(go, [one]))) out.push(one); return out; });
      case "asdict": case "serialize": return fn(name, function* () { const out = made(vm); for (const one of self) out.push(yield* vm.call(yield* vm.get(one, name), [])); return out; });
      case "json": return fn(name, () => dumps([...self], null));
    }
    return undefined;
  }
  *$op(op: string, other: any): Steps { if (op === "|") return List.of_(new Set([...this, ...other])); if (op === "&") { const out = made(this.vm); if (this.length) { for (const one of this) if (other.includes(one)) out.push(one); return out; } return other; } return null; }
}
const made = (vm: Vm, items: Iterable<any> = []) => { const out = List.of_(items); Object.defineProperty(out, "vm", { value: vm, enumerable: false }); return out; };
const dumps = (on: any, indent: number | null, deep = 0): string => {
  if (on === null) return "null"; if (typeof on === "string") return JSON.stringify(on).replace(/[\u007f-\uffff]/g, (one) => `\\u${one.charCodeAt(0).toString(16).padStart(4, "0")}`); if (typeof on === "boolean" || typeof on === "number") return String(on); if (on instanceof Float) return Number.isInteger(on.v) ? `${on.v}.0` : String(on.v);
  const wrap = (open: string, parts: string[], close: string) => (!parts.length ? open + close : indent === null ? open + parts.join(", ") + close : `${open}\n${parts.map((one) => " ".repeat(indent * (deep + 1)) + one).join(",\n")}\n${" ".repeat(indent * deep)}${close}`);
  if (Array.isArray(on)) return wrap("[", on.map((one) => dumps(one, indent, deep + 1)), "]"); if (on instanceof Dict) return wrap("{", [...on.entries()].map(([key, one]) => `${dumps(String(key), null)}: ${dumps(one, indent, deep + 1)}`), "}");
  throw fault("TypeError", `Object of type ${typeName(on)} is not JSON serializable`);
};
const loads = (on: any): any => (Array.isArray(on) ? on.map(loads) : on && typeof on === "object" ? Dict.from(Object.entries(on).map(([key, one]) => [key, loads(one)])) : typeof on === "number" && !Number.isInteger(on) ? new Float(on) : on);

/* ---------- columns.py ---------- */
type Kind = { name: string; type: string; validate?: (this: Column, value: any) => any; format?: (this: Column, value: any) => any; take?: (args: any[], kw: Kw) => { args: any[]; more: Kw } };
export class Column implements Native {
  null: any; default: any; unique: any; pk: any; repr: any; name: any; max: any; validators: any[]; table: PyClass | null = null; more: Kw; type: string;
  constructor(readonly orm: Orm, readonly kind: Kind, args: any[], kw: Kw, more: Kw = {}) {
    const names = ["type", "null", "default", "primary_key", "unique", "repr", "name", "max_length", "label", "html_type", "html_attrs", "helper_text", "validators", "formatters", "serialize"]; const given: Kw = { null: true, repr: true }; if (args.length > names.length) throw fault("TypeError", `Column.__init__() takes from 1 to 16 positional arguments but ${args.length + 1} were given`); args.forEach((one, at) => { given[names[at]] = one; });
    for (const key of Object.keys(kw)) { if (!names.includes(key)) throw fault("TypeError", `Column.__init__() got an unexpected keyword argument '${key}'`); given[key] = kw[key]; }
    const type = given.type ?? kind.type; this.type = typeof type === "string" ? type : sqlOf(type)!; this.null = given.null; this.default = given.default || false; this.unique = given.unique ?? false; this.pk = given.primary_key ?? null; this.repr = given.repr; this.name = given.name ?? null; this.max = given.max_length ?? null; this.validators = given.validators ?? []; this.more = more;
  }
  get $type() { return this.kind.name; }
  get vm() { return this.orm.vm; }
  $repr() { return `<sqlite_orm.columns.${this.kind.name} object at 0x${idOf(this).toString(16)}>`; }
  get where() { return `${this.table?.name}.${this.name}`; }
  *save(value: any): Steps {
    if (value === null || value === undefined) return null;
    if (this.max && (typeof value === "string" || Array.isArray(value)) && value.length > this.max) throw fault("ValueError", `${this.where} value exceeds max length`);
    return yield* this.vm.let(this.kind.validate ? this.kind.validate.call(this, value) : value);
  }
  *format(value: any): Steps {
    if (this.kind.format) return yield* this.vm.let(this.kind.format.call(this, value));
    try { const how = { real: "float", integer: "int", text: "str", blob: "bytes" }[this.type]; if (how) return yield* this.vm.call(this.vm.builtins.get(how), [value]); if (this.type === "date" || this.type === "timestamp") return Moment.read(value, this.type === "timestamp"); return null; } catch (error) { if (error instanceof PyErr) return null; throw error; }
  }
  *formatted(value: any): Steps { return value === null ? null : yield* this.format(value); }
  *dtype(): Steps<string> {
    const { vm } = this; if (yield* vm.true(this.default)) this.default = yield* this.save(this.default); const or = (yield* vm.true(this.default)) ? (typeof this.default === "string" ? ` DEFAULT "${this.default}"` : ` DEFAULT ${yield* vm.str(this.default)}`) : "";
    return `${this.pk ? `${this.type} primary key` : this.type}${this.null ? "" : " NOT NULL"}${or}${this.unique || this.pk ? " UNIQUE" : ""}`;
  }
  *query(): Steps<string> { return `"${this.name}" ${yield* this.dtype()}`; }
  private *rows(): Steps<any[]> { return (yield* this.orm.get(this.table!, [], {})) ?? []; }
  private *pick(test: (one: any) => Steps<boolean>): Steps { const out = made(this.vm); for (const one of yield* this.rows()) if (yield* test(yield* this.vm.item(one, this.name))) out.push(one); return out; }
  *$compare(op: string, other: any): Steps {
    const { vm } = this; const self = this; const equal = function* (): Steps { const got = yield* self.orm.get(self.table!, [], { [self.name]: other }); if (got === null) throw fault("TypeError", "'NoneType' object is not iterable"); return made(vm, got); };
    if (op === "==") return yield* equal(); if (op === "!=") return !(yield* equal()).length;
    const first = op[0]; const kept = yield* this.pick(function* (one) { return yield* vm.true(yield* vm.compare(first, one, other)); }); return op.length === 1 ? kept : [...kept, ...(yield* equal())];
  }
  $get(name: string): any {
    const { vm } = this; const self = this;
    if (name === "contains") return fn(name, ([word]) => self.pick(function* (one) { return yield* vm.compare("in", word, one); })); if (name === "match") return fn(name, ([shape]) => self.pick(function* (one) { return new RegExp(shape).test(one); }));
    if (name === "like") return fn(name, function* ([word]) { return made(vm, (yield* self.orm.like(self.table!, [], { [self.name]: word }, "and")) ?? []); });
    const plain: Kw = { type: this.type, name: this.name, null: this.null, default: this.default, unique: this.unique, pk: this.pk, max_length: this.max, model: this.more.model }; return Object.hasOwn(plain, name) ? plain[name] ?? null : undefined;
  }
}
const regex = (name: string, shape: RegExp, invalid: string): Kind => ({ name, type: "text", validate(value) { if (typeof value !== "string") throw fault("TypeError", `expected string or bytes-like object, got '${typeName(value)}'`); if (shape.test(value)) return value; throw fault("ValueError", invalid); } });
const KINDS: Kind[] = [
  { name: "Column", type: "text" },
  { name: "SelectColumn", type: "text", take: (args, kw) => { const { options = [], form: _, ...rest } = kw; return { args, more: { options, rest } }; }, *validate(value) { if (yield* this.vm.compare("in", value, this.more.options)) return value; throw fault("ValueError", `${this.where} value must be in the specified options`); } },
  { name: "RegexColumn", type: "text", take: ([pattern, ...args], kw) => { const { invalid = "Invalid regex", ...rest } = kw; return { args, more: { pattern: kw.pattern ?? pattern, invalid, rest } }; }, validate(value) { if (new RegExp(`^(?:${this.more.pattern})`).test(value)) return value; throw fault("ValueError", this.more.invalid.replaceAll("{table}", this.table?.name).replaceAll("{column}", this.name)); } },
  regex("EmailColumn", /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/, "Invalid Email address"),
  regex("UUIDColumn", /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/, "Invalid UUID"),
  { name: "BytesColumn", type: "blob", take: ([encoding, ...args], kw) => { const { encoding: _, ...rest } = kw; return { args, more: { encoding, rest } }; }, validate(value) { if (value instanceof Bytes) return value; if (typeof value === "string") return new Bytes(value); throw fault("ValueError", `${this.where} value can't be converted to bytes`); }, format: (value) => value },
  { name: "DateColumn", type: "date", validate(value) { if (value instanceof Moment) return value.iso; if (typeof value !== "string") throw fault("TypeError", "fromisoformat: argument must be str"); if (Moment.read(value, false)) return value; this.vm.print(`Invalid isoformat string: ${repr(value)}\n`); throw fault("ValueError", `${this.where} value must be an instance of 'date' or datetime isoformat string`); }, format: (value) => readMoment(value, false) },
  { name: "DateTimeColumn", type: "timestamp", validate(value) { if (value instanceof Moment && value.timed) return value.iso; if (Moment.read(value instanceof Moment ? value.iso : String(value), true)) return value; throw fault("ValueError", `${this.where} value must be an instance of 'datetime' or datetime isoformat string`); }, format: (value) => readMoment(value, true) },
  { name: "IntegerColumn", type: "integer", take: (args, kw) => { const { min = null, max = null, ...rest } = kw; return { args, more: { min, max, rest } }; }, *validate(value) { const got = yield* this.vm.call(this.vm.builtins.get("int"), [value]); if (this.more.min !== null && got < num(this.more.min)!) throw fault("ValueError", `${this.where} value exceeds the minimum limit`); if (this.more.max !== null && got > num(this.more.max)!) throw fault("ValueError", `${this.where} value exceeds the maximum limit`); return got; } },
  { name: "BooleanColumn", type: "integer", validate(value) { if (num(value) === 0 || value === "off") return 0; if (num(value) === 1 || value === "on") return 1; throw fault("ValueError", `${this.where} value must be boolean`); }, format: (value) => (num(value) === 1 ? true : num(value) === 0 ? false : null) },
  { name: "JSONColumn", type: "text", take: (args, kw) => { const { dumpconfig = Dict.from([["indent", 2]]), loadconfig: _, ...rest } = kw; return { args, more: { dumpconfig, rest } }; }, validate(value) { if (value instanceof Dict || (Array.isArray(value) && !(value instanceof Tuple))) return dumps(value, this.more.dumpconfig.get("indent") ?? null); throw fault("ValueError", `${this.where} value must be json serializable`); }, format: (value) => { try { return loads(JSON.parse(value)); } catch { throw fault("ValueError", "Expecting value: line 1 column 1 (char 0)"); } } },
  { name: "ForeignKeyColumn", type: "integer", take: ([model, ...args], kw) => { const { model: other, display_columns: _, backref: __, ...rest } = kw; return { args, more: { model: model ?? other, rest } }; },
    *validate(value) { const { vm } = this; if ((yield* vm.str(value)).startsWith(`Select ${this.name}`)) return null; const own = yield* vm.find(value, "id"); const id = own === undefined ? value : own; const { model } = this.more; const found = yield* vm.compare("==", yield* vm.get(model, "id"), id); if (yield* vm.true(found)) return id; throw fault("ValueError", `${this.where}: ${model.name} object has no object with id ${yield* vm.str(id)}`); },
    *format(value) { const { vm } = this; const got = yield* vm.call(yield* vm.get(yield* vm.get(this.more.model, "objects"), "get"), [], { id: value }); return got?.length ? got[0] : null; } },
  { name: "OneToManyColumn", type: "text", take: ([model, ...args], kw) => { const { model: other, backref: __, ...rest } = kw; return { args, more: { model: model ?? other, rest } }; },
    *validate(value) { const { vm } = this; const ids: string[] = []; for (const one of yield* vm.iter(value)) { const own = yield* vm.find(one, "id"); ids.push(String(yield* vm.call(vm.builtins.get("int"), [own === undefined ? one : own]))); } return ids.join(","); },
    *format(value) { const { vm } = this; const out = made(vm); if (value) for (const id of String(value).split(",")) { const one = yield* vm.call(yield* vm.get(yield* vm.get(this.more.model, "objects"), "get_one"), [], { id: yield* vm.call(vm.builtins.get("int"), [id]) }); if (one !== null) out.push(one); } return out; } },
];
const readMoment = (value: any, timed: boolean) => { const got = typeof value === "string" ? Moment.read(value, timed) : null; if (!got) throw fault("ValueError", `Invalid isoformat string: ${repr(value)}`); return got; };

/* ---------- base.py and models.py ---------- */
const PLAIN = ["get", "create", "update", "delete", "like"];
export type Report = { query: (sql: string, args: any[]) => void; answer: (rows: number) => void };
export class Orm implements Native {
  $type = "SqliteDatabase"; models = new Map<string, PyClass>(); hooks = new Map<string, any[]>(); Model: PyClass; lastQuery: string | null = null; lastArgs: any = null;
  constructor(readonly vm: Vm, readonly db: Database, readonly kinds: Map<string, PyClass>, readonly report: Report) { this.Model = this.base(); }
  /** Hooks.on and Hooks.trigger */
  private on = fn("on", ([event, go]) => { const wrap = ([one]: any[]) => { this.hooks.set(event, [...(this.hooks.get(event) ?? []), one]); return null; }; return go ? wrap([go]) : fn("wrap", wrap); });
  *trigger(event: string, args: any[], kw: Kw = {}): Steps { for (const one of this.hooks.get(event) ?? []) yield* this.vm.call(one, args, kw); return null; }
  private *safe(go: () => Steps, or: any = null): Steps { try { return yield* go(); } catch (error) { if (!(error instanceof PyErr)) throw error; yield* this.trigger("error", [error.value]); return or; } }
  *execute(sql: string, given: any[] | null = null, table: PyClass | null = null): Steps {
    const args = given ?? []; const told = { args: given && made(this.vm, given) };
    this.report.query(sql, args); yield* this.trigger("query", [sql], told);
    const cells = args.map((one, at): Cell => { if (one === null || typeof one === "string" || typeof one === "number" || one instanceof Float || one instanceof Bytes) return one; if (typeof one === "boolean") return Number(one); if (one instanceof Moment) return one.timed ? one.$str() : one.iso; throw fault("ProgrammingError", `Error binding parameter ${at + 1}: type '${typeName(one)}' is not supported`); });
    let found: { columns: string[]; rows: Cell[][] }; try { found = this.db.run(sql, cells); } catch (error) { if (error instanceof SqlError) throw fault(error.kind, error.message); throw error; }
    this.lastQuery = sql; this.lastArgs = args; this.report.answer(found.rows.length); const data = yield* this.serialize(found, table); yield* this.trigger("after_query", [sql], { ...told, data }); return data;
  }
  *serialize({ columns, rows }: { columns: string[]; rows: Cell[][] }, table: PyClass | null): Steps {
    const { vm } = this; const self = this;
    return yield* this.safe(function* () { const out = made(vm); for (const row of rows) { if (!table) { out.push(Dict.from(columns.map((name, at) => [name, row[at]]))); continue; } const one = yield* vm.call(table, []); for (const [at, key] of columns.entries()) { const column = table.find(self.alt(table).get(key) ?? key); if (!(column instanceof Column)) throw fault("AttributeError", `type object '${table.name}' has no attribute '${key}'`); self.fill(one, { [key]: yield* column.formatted(row[at]) }); } out.push(one); } return out; });
  }
  columns = (model: PyClass): Map<string, Column> => model.find("__columns__"); alt = (model: PyClass): Map<string, string> => (model.find("Meta") as Meta).alt; tableName = (model: PyClass): string => (model.find("Meta") as Meta).own("table_name") ?? model.name;
  private *validate(model: PyClass, data: Kw): Steps<Map<string, any>> { const out = new Map<string, any>(); for (const [key, column] of this.columns(model)) { const got = yield* column.save(data[key]); if (got !== null) out.set(key, got); } return out; }
  private where = (model: PyClass, keys: Iterable<string>) => `WHERE ${[...keys].map((key) => `${this.columns(model).get(key)?.name ?? key} = ?`).join(" AND ")}`;
  *create(model: PyClass, data: Kw): Steps { const self = this; return yield* this.safe(function* () { if (!Object.keys(data).length) return null; const all = yield* self.validate(model, data); const names = [...all.keys()].map((key) => self.columns(model).get(key)!.name); yield* self.execute(`INSERT INTO ${self.tableName(model)} (${names.join(", ")}) VALUES (${names.map(() => "?").join(", ")})`, [...all.values()]); return null; }); }
  *get(model: PyClass, select: string[], where: Kw): Steps { const self = this; const { as_json: json, ...rest } = where; return yield* this.safe(function* () { const all = yield* self.validate(model, rest); const data = yield* self.execute(`SELECT ${select.length ? select.join(",") : "*"} FROM ${self.tableName(model)} ${all.size ? self.where(model, all.keys()) : ""}`, [...all.values()], model); return json ? dumps([...data], null) : data; }); }
  *update(model: PyClass, data: any, where: Kw): Steps { const self = this; return yield* this.safe(function* () { const all = yield* self.validate(model, data instanceof Dict ? Object.fromEntries(data.entries()) : data ?? {}); if (!all.size) return null; const keys = Object.keys(where); yield* self.execute(`UPDATE ${self.tableName(model)} SET ${[...all.keys()].map((key) => `${key} = ?`).join(", ")} ${keys.length ? self.where(model, keys) : ""}`, [...all.values(), ...Object.values(where)]); return null; }); }
  *like(model: PyClass, select: string[], where: Kw, sep: string): Steps { const self = this; const { vm } = this; return yield* this.safe(function* () { const all = yield* self.validate(model, where); const args: string[] = []; for (const one of all.values()) args.push(`%${yield* vm.str(one)}%`); return yield* self.execute(`select ${select.length ? select.join(",") : "*"} from ${self.tableName(model)} where ${[...all.keys()].map((key) => `${key} like ? ${sep} `).join("").slice(0, -(2 + sep.length))}`, args, model); }); }
  *delete(model: PyClass, where: Kw): Steps { const self = this; return yield* this.safe(function* () { const all = yield* self.validate(model, where); yield* self.execute(`DELETE FROM ${self.tableName(model)}${all.size ? ` ${self.where(model, all.keys())}` : ""}`, [...all.values()]); return true; }, false); }

  /** ModelMetaclass: runs when a class is written under db.Model. */
  private *build(model: PyClass, notes: Map<string, any>): Steps {
    const meta = new Meta(model.ns.get("Meta")); meta.objects = new Objects(this, model); meta.database = this; model.ns.set("Meta", meta); const columns = new Map<string, Column>(); for (const base of model.bases) for (const [key, one] of (base.find("__columns__") as Map<string, Column> | undefined) ?? []) columns.set(key, one);
    const own = new Map<string, Column>();
    for (const key of [...new Set([...model.ns.keys(), ...notes.keys()])].sort((a, b) => (a < b ? -1 : 1))) {
      if (key.startsWith("__")) continue; const note = notes.get(key); let data = model.ns.get(key);
      if (!(yield* this.vm.true(data ?? null)) && note) { data = this.typed(note, { null: false }); model.ns.set(key, data); }
      if (!(data instanceof Column) && !(["str", "int", "float", "bytes", "date", "datetime", "bool"].includes(typeName(data ?? null)) && !["objects", "_hooks", "_table_name", "db"].includes(key))) continue;
      if (!(data instanceof Column)) { if (!note) throw fault("AttributeError", `'${typeName(data)}' object has no attribute 'type'`); data = this.typed(note, { default: data }); model.ns.set(key, data); }
      own.set(key, data); data.type = sqlOf(note) ?? data.type; if (data.name) meta.alt.set(data.name, key); else data.name = key; data.table = model;
    }
    if (!own.has("id")) { const id = this.column("IntegerColumn", ["integer"], { primary_key: true, null: false, html_type: "integer", name: "id" }); id.table = model; model.ns.set("id", id); columns.set("id", columns.get("id") ?? id); columns.set("id", id); } for (const [key, one] of own) columns.set(key, one);
    model.ns.set("__columns__", columns); if (!model.find("objects")) model.ns.set("objects", new Objects(this, model)); yield* this.install(model); yield* this.trigger("init_model", [model]);
  }
  column(name: string, args: any[], kw: Kw): Column { const kind = KINDS.find((one) => one.name === name)!; if (!kind.take) return new Column(this, kind, args, kw); const { args: left, more } = kind.take(args, kw); const { rest, ...own } = more; return new Column(this, kind, left, rest, own); }
  /** get_column_from_type */
  private typed(note: any, kw: Kw): Column {
    if (note instanceof Alias) { const [arg] = note.args; if (!(note.origin.name === "list" || note.origin.name === "List")) throw fault("TypeError", "Invalid type"); if (!(arg instanceof PyClass && arg.under(this.Model))) throw fault("AssertionError", "Invalid Type."); return this.column("OneToManyColumn", [arg], kw); }
    const name = note instanceof PyClass && builtinTypes.get(note.name) === note ? { str: "Column", date: "DateColumn", datetime: "DateTimeColumn", int: "IntegerColumn", bytes: "BytesColumn" }[note.name] : undefined; if (name) return this.column(name, [], kw);
    if (!(note instanceof PyClass)) throw fault("TypeError", "issubclass() arg 1 must be a class"); if (note.under(this.Model)) return this.column("ForeignKeyColumn", [note], kw); const kind = [...this.kinds].find(([, one]) => one === note)?.[0]; if (kind) return this.column(kind, [], kw); throw fault("TypeError", "Invalid type");
  }
  private tableSql = (name: string) => this.db.tables.get(name)?.sql ?? "";
  /** BaseDatabase.__create: makes the table, or brings one that is there into line with the class. */
  private *install(model: PyClass): Steps {
    const { vm } = this; const self = this; for (const one of model.ns.values()) if (one instanceof Column && typeof one.more.model === "string") { const found = this.models.get(one.more.model); if (!found) throw fault("ValueError", `${model.name}.${one.name}: Database has no model '${one.more.model}'`); one.more.model = found; }
    const name = this.tableName(model); const columns = this.columns(model); const written: string[] = []; for (const one of columns.values()) written.push(yield* one.query());
    if (!this.db.tables.has(name)) yield* this.safe(function* () { yield* self.execute(`CREATE TABLE IF NOT EXISTS ${name} (${written.join(",")})`); });
    else if (this.tableSql(name).trim() !== `CREATE TABLE ${name} (${written.join(",")})`.trim()) {
      const next = new Map<string, string>(); for (const [key, one] of columns) next.set(one.name ?? key, (yield* one.dtype()).trim()); const { added, removed, renamed } = compare(this.columnsOf(name), next);
      if (removed.length) yield* this.safe(function* () { for (const one of removed) yield* self.execute(`ALTER TABLE ${name} DROP COLUMN ${one}`); }); if (renamed.length) throw fault("AttributeError", "'SqliteDatabase' object has no attribute 'rename_column'");
      if (added.length) { for (const one of added) if (!columns.has(one)) throw fault("KeyError", one); yield* this.safe(function* () { for (const one of added) yield* self.execute(`ALTER TABLE ${name} ADD COLUMN ${yield* columns.get(one)!.query()}`); }); }
    }
    void vm; this.models.set(name, model);
  }
  /** _columns_: reads the names and types back out of the SQL that made the table. */
  private columnsOf(name: string) { const out = new Map<string, string>(); const sql = this.tableSql(name); if (sql) for (const one of sql.split("(")[1].split(")")[0].split(",")) { const [key, ...rest] = one.trim().split(" "); out.set(key.replaceAll('"', ""), rest.join(" ")); } return out; }

  /* an object of a model */
  fill(one: Inst, data: Kw) { const alt = this.alt(one.cls); const columns = this.columns(one.cls); for (const key of Object.keys(data)) { const column = alt.get(key) ?? key; if (columns.has(column)) one.at.set(column, column in data ? data[column] : data[key]); } }
  private *read(one: Inst): Steps<Dict> { const out = new Dict(); for (const key of this.columns(one.cls).keys()) { const value = yield* this.vm.get(one, key); if (!(value instanceof Column)) out.set(key, value); } return out; }
  private base() {
    const { vm } = this; const self = this; const objects = (one: Inst) => (one.cls.find("Meta") as Meta).objects!;
    const reload = function* (one: Inst): Steps { const all = yield* self.read(one); const id = all.get("id"); const found = yield* self.get(objects(one).model, [], (yield* vm.true(id ?? null)) ? { id } : Object.fromEntries(all.entries())); if (found?.length) self.fill(one, Object.fromEntries((yield* self.read(found[0])).entries())); return true; };
    const print = function* (one: Inst): Steps { const parts: string[] = []; for (const [key, column] of self.columns(one.cls)) if (column.repr) parts.push(`${key}=${yield* vm.repr(yield* vm.get(one, key))}`); return `${one.cls.name}(${parts.join(", ")})`; };
    const serialize = function* (one: Inst, skip: any): Steps { const out = new Dict(); for (const key of self.columns(one.cls).keys()) if (!skip?.includes?.(key)) out.set(key, yield* vm.str(yield* vm.get(one, key))); return out; };
    const model = new PyClass("Model", [objectClass], new Map<string, any>([
      ["__init__", method("__init__", ([one], kw) => { self.fill(one, kw); return null; })], ["__repr__", method("__repr__", ([one]) => print(one))], ["__str__", method("__str__", function* ([one]) { return yield* vm.repr(one); })],
      ["__getitem__", method("__getitem__", ([one, key]) => vm.get(one, key))], ["__setitem__", method("__setitem__", function* ([one, key, value]) { yield* vm.set(one, key, value); return null; })],
      ["asdict", method("asdict", function* ([one, skip], kw) { const out = yield* self.read(one); for (const key of (skip ?? kw.skip ?? []) as string[]) out.delete(key); return out; })], ["serialize", method("serialize", ([one, skip], kw) => serialize(one, skip ?? kw.skip))], ["json", method("json", function* ([one]) { return dumps(yield* serialize(one, null), null); })], ["reload", method("reload", ([one]) => reload(one))],
      ["save", method("save", function* ([one]) { const all = yield* self.read(one); all.delete("id"); const id = yield* vm.get(one, "id"); const data = Object.fromEntries(all.entries()); if ((yield* vm.true(id)) && !(id instanceof Column)) yield* self.update(objects(one).model, data, { id }); else yield* self.create(objects(one).model, data); yield* reload(one); return null; })],
    ]));
    model.$sub = (made, notes) => self.build(made, notes); return model;
  }
  $get(name: string): any {
    const { vm } = this; const self = this; const model = (title: any) => { const found = this.models.get(title); if (!found) throw fault("KeyError", title); return found; };
    switch (name) {
      case "Model": return this.Model; case "Column": return this.kinds.get("Column"); case "on": return this.on; case "path": return this.db.path; case "last_query": return this.lastQuery; case "last_query_args": return this.lastArgs; case "models": return Dict.from(this.models);
      case "execute": return fn(name, function* ([sql, args, ...rest], kw) { const table = kw.table ?? rest[2]; const given = args ?? kw.args; return yield* self.execute(sql, given ? [...(yield* vm.iter(given))] : null, table ? model(table) : null); });
      case "get": return fn(name, ([table, ...select], kw) => self.get(model(table), select, kw)); case "create": return fn(name, ([table], kw) => self.create(model(table), kw)); case "update": return fn(name, ([table, data], kw) => self.update(model(table), data, kw)); case "delete": return fn(name, ([table], kw) => self.delete(model(table), kw)); case "like": return fn(name, ([table, ...select], { sep = "and", ...kw }) => self.like(model(table), select, kw, sep));
      case "drop": return fn(name, function* ([table]) { yield* self.execute(`DROP ${table}`); return null; }); case "commit": return fn(name, () => null); case "_tables": return fn(name, () => [...self.db.tables.keys()]); case "_table_sql": return fn(name, ([table]) => self.tableSql(table)); case "_columns_": return fn(name, ([table]) => Dict.from(self.columnsOf(table)));
      case "init": return fn(name, function* (models) { for (const one of models) yield* self.install(one); return null; });
    }
    return undefined;
  }
}
/** MetaManager */
class Meta implements Native { $type = "MetaManager"; alt = new Map<string, string>(); objects: Objects | null = null; database: Orm | null = null; constructor(readonly of: PyClass | undefined) {} own(name: string) { return (this.of instanceof PyClass ? this.of.ns.get(name) : undefined) ?? null; } $get(name: string): any { return name === "objects" ? this.objects : name === "database" ? this.database : this.own(name); } }
/** BaseObjects: what User.objects is. */
class Objects implements Native {
  $type = "BaseObjects"; constructor(readonly orm: Orm, readonly model: PyClass) {} $repr() { return `<sqlite_orm.helpers.BaseObjects object at 0x${idOf(this).toString(16)}>`; }
  $get(name: string): any {
    const { orm, model } = this;
    switch (name) {
      case "all": return fn(name, () => orm.get(model, [], {})); case "get": return fn(name, (select, kw) => orm.get(model, select, kw)); case "get_one": return fn(name, function* (select, kw) { const got = yield* orm.get(model, select, kw); return got?.length ? got[0] : null; });
      case "create": return fn(name, (_, kw) => orm.create(model, kw)); case "update": return fn(name, ([data], kw) => orm.update(model, data ?? kw.data, kw)); case "delete": return fn(name, (_, kw) => orm.delete(model, kw)); case "model": return model; case "db": return orm;
      case "like": return fn(name, (select, { sep = "and", ...kw }) => orm.like(model, select, kw, sep));
    }
    return PLAIN.includes(name) || name.startsWith("__") ? undefined : null;
  }
}
/** BaseDatabase._compare */
function compare(old: Map<string, string>, next: Map<string, string>) {
  const added: string[] = []; const removed: string[] = []; const renamed: [string, string][] = [];
  for (const [key, type] of old) { if (next.has(key) && next.get(key) === type) continue; const types = [...next.values()]; if (types.includes(type) && !next.has(key)) { const at = types.indexOf(type); if (at > 0) { const to = [...next.keys()][at]; renamed.push([key, to]); next.delete(to); } } else removed.push(key); }
  for (const [key, type] of next) if (!(old.has(key) && old.get(key) === type)) added.push(key); return { added, removed, renamed };
}
/** What `import sqlite_orm` finds. open(path) gives the file, which is still there the next time the program runs. */
export function library({ mod, vm, types, date, datetime }: ReturnType<typeof python>, open: (path: string) => Database, report: Report) {
  const kinds = new Map<string, PyClass>(); let last: Orm | null = null;
  for (const { name } of KINDS) { const made = new PyClass(name, name === "Column" ? [objectClass] : [kinds.get(name === "EmailColumn" || name === "UUIDColumn" ? "RegexColumn" : "Column")!], new Map()); made.$make = (args, kw) => { const orm = last ?? new Orm(vm, new Database(":memory:"), kinds, report); return orm.column(name, args, kw); }; kinds.set(name, made); builtinTypes.set(name, made); }
  const database = fn("SqliteDatabase", ([path], kw) => { last = new Orm(vm, open(path ?? kw.path), kinds, report); return last; }); const names = { ...Object.fromEntries(kinds), SqliteDatabase: database };
  mod("sqlite_orm", names); mod("sqlite_orm.columns", { ...Object.fromEntries(kinds), date, datetime }); mod("sqlite3", Object.fromEntries(["OperationalError", "IntegrityError", "ProgrammingError", "DatabaseError"].map((name) => [name, exceptions[name]])));
  void Mod; void typeOf; void types; return { kinds, get orm() { return last; } };
}
