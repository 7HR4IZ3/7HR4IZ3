/** Stands in for SQLite: tables in memory, and the part of SQL that the library writes, with a little more for a curious hand. Messages are SQLite's own. */
import { Bytes, Float } from "../wsgic-bridgeio/python/run";

export type Cell = null | number | string | Float | Bytes;
export type Column = { name: string; decl: string; affinity: "INTEGER" | "TEXT" | "REAL" | "BLOB" | "NUMERIC"; text: string; notNull: boolean; unique: boolean; key: boolean; or: Cell };
export type Table = { name: string; columns: Column[]; sql: string; rows: Map<number, Map<string, Cell>> };
export type Touch = { table: string; kind: "read" | "insert" | "update" | "delete" | "schema"; ids: number[]; columns?: string[] };
export class SqlError extends Error { constructor(readonly kind: "OperationalError" | "IntegrityError" | "ProgrammingError", message: string) { super(message); } }
const bad = (message: string) => new SqlError("OperationalError", message);

type Tok = { k: "word" | "name" | "str" | "num" | "op" | "ask" | "blob" | "end"; v: string; at: number; end: number };
function read(sql: string): Tok[] {
  const out: Tok[] = []; const shape = /\s+|--[^\n]*|\/\*[\s\S]*?\*\/|([xX]'(?:[\da-fA-F]{2})*')|([A-Za-z_\u0080-\uffff][\w$\u0080-\uffff]*)|"((?:[^"]|"")*)"|\[([^\]]*)\]|`([^`]*)`|'((?:[^']|'')*)'|(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)|(\?\d*)|(\|\||<>|<=|>=|==|!=|[-+*/%(),.;=<>])|([\s\S])/g;
  for (const hit of sql.matchAll(shape)) { const at = hit.index; const end = at + hit[0].length; const [, blob, word, double, square, tick, text, number, ask, op, odd] = hit; const name = double?.replaceAll('""', '"') ?? square ?? tick; if (odd) throw bad(`unrecognized token: "${odd}"`); if (blob) out.push({ k: "blob", v: blob.slice(2, -1), at, end }); else if (word) out.push({ k: "word", v: word, at, end }); else if (name !== undefined) out.push({ k: "name", v: name, at, end }); else if (text !== undefined) out.push({ k: "str", v: text.replaceAll("''", "'"), at, end }); else if (number) out.push({ k: "num", v: number, at, end }); else if (ask) out.push({ k: "ask", v: ask, at, end }); else if (op) out.push({ k: "op", v: op, at, end }); }
  out.push({ k: "end", v: "", at: sql.length, end: sql.length }); return out;
}
type Ctx = { table: Table | null; id: number; row: Map<string, Cell> | null; group?: [number, Map<string, Cell>][] };
type Ex = { run: (ctx: Ctx) => Cell; column?: string; affinity?: Column["affinity"]; sums?: boolean; text: string };
const AFFINITY = (decl: string): Column["affinity"] => (/INT/i.test(decl) ? "INTEGER" : /CHAR|CLOB|TEXT/i.test(decl) ? "TEXT" : /BLOB/i.test(decl) || !decl ? "BLOB" : /REAL|FLOA|DOUB/i.test(decl) ? "REAL" : "NUMERIC");
export const plain = (one: Cell): number | null => (typeof one === "number" ? one : one instanceof Float ? one.v : null);
const numeric = (text: string) => /^\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?\s*$/.test(text);
const settle = (one: Cell, affinity: Column["affinity"]): Cell => {
  if (one === null || one instanceof Bytes || affinity === "BLOB") return one;
  if (affinity === "TEXT") return typeof one === "string" ? one : show(one);
  if (typeof one === "string") { if (!numeric(one)) return one; const n = Number(one); one = Number.isInteger(n) ? n : new Float(n); }
  if (affinity === "REAL") return new Float(plain(one)!); return one instanceof Float && Number.isInteger(one.v) ? one.v : one;
};
export const show = (one: Cell): string => (one === null ? "NULL" : one instanceof Float ? (Number.isInteger(one.v) ? `${one.v}.0` : String(one.v)) : one instanceof Bytes ? one.text : String(one));
const rank = (one: Cell) => (one === null ? 0 : typeof one === "string" ? 2 : one instanceof Bytes ? 3 : 1);
const compare = (a: Cell, b: Cell) => { const [x, y] = [rank(a), rank(b)]; if (x !== y) return x - y; if (x === 0) return 0; if (x === 1) return plain(a)! - plain(b)!; const [s, t] = [show(a), show(b)]; return s < t ? -1 : s > t ? 1 : 0; };
const truth = (one: Cell): boolean | null => (one === null ? null : typeof one === "string" ? parseFloat(one) !== 0 && !Number.isNaN(parseFloat(one)) : one instanceof Bytes ? false : plain(one) !== 0);
const bool = (one: boolean | null): Cell => (one === null ? null : Number(one));
const like = (text: string, shape: string) => new RegExp(`^${shape.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replaceAll("%", "[\\s\\S]*").replaceAll("_", "[\\s\\S]")}$`, "i").test(text);
/** Words SQLite won't take as a name without quotes. */
const RESERVED = new Set("ADD ALL ALTER AND AS AUTOINCREMENT BETWEEN CASE CHECK COLLATE COMMIT CONSTRAINT CREATE DEFAULT DEFERRABLE DELETE DISTINCT DROP ELSE ESCAPE EXISTS FOREIGN FROM GROUP HAVING IN INDEX INSERT INTERSECT INTO IS ISNULL JOIN LIMIT NOT NOTNULL NULL ON OR ORDER PRIMARY REFERENCES SELECT SET TABLE THEN TO TRANSACTION UNION UNIQUE UPDATE USING VALUES WHEN WHERE".split(" "));
const STOP = new Set("FROM WHERE ORDER LIMIT GROUP HAVING AND OR NOT AS ASC DESC SET VALUES ON JOIN INNER LEFT UNION OFFSET IS IN LIKE BETWEEN NULL THEN ELSE END".split(" ").concat([...RESERVED]));

export class Database {
  readonly tables = new Map<string, Table>();
  touched: (touch: Touch) => void = () => {};
  constructor(readonly path: string) {}
  find(name: string) { const key = [...this.tables.keys()].find((one) => one.toLowerCase() === name.toLowerCase()); if (!key) throw bad(`no such table: ${name}`); return this.tables.get(key)!; }

  run(sql: string, args: Cell[]): { columns: string[]; rows: Cell[][] } {
    const all = read(sql); let at = 0; let asks = 0; const none = { columns: [] as string[], rows: [] as Cell[][] };
    const now = () => all[at]; const word = (v: string, ahead = 0) => all[at + ahead]?.k === "word" && all[at + ahead].v.toUpperCase() === v; const op = (v: string) => now().k === "op" && now().v === v;
    const near = () => bad(now().k === "end" ? "incomplete input" : `near "${sql.slice(now().at, now().end)}": syntax error`);
    const take = (v: string) => { if (word(v) || op(v)) { at += 1; return true; } return false; }; const need = (...vs: string[]) => { for (const v of vs) if (!take(v)) throw near(); };
    const name = () => { const one = now(); if (one.k !== "name" && one.k !== "str" && !(one.k === "word" && !RESERVED.has(one.v.toUpperCase()))) throw near(); at += 1; return one.v; };
    const done = () => { take(";"); if (now().k !== "end") throw near(); if (asks !== args.length) throw new SqlError("ProgrammingError", `Incorrect number of bindings supplied. The current statement uses ${asks}, and there are ${args.length} supplied.`); };
    let scope: Table | null = null; const columnOf = (v: string, table = scope) => table?.columns.find((one) => one.name.toLowerCase() === v.toLowerCase());

    const atom = (): Ex => {
      const one = now(); const from = one.at; const text = () => sql.slice(from, all[at - 1].end); const fixed = (value: Cell): Ex => ({ run: () => value, text: text() });
      if (one.k === "num") { at += 1; return fixed(/[.eE]/.test(one.v) ? new Float(Number(one.v)) : Number(one.v)); }
      if (one.k === "str") { at += 1; return fixed(one.v); } if (one.k === "blob") { at += 1; return fixed(new Bytes(one.v.replace(/../g, (two) => String.fromCharCode(parseInt(two, 16))))); }
      if (one.k === "ask") { at += 1; const value = args[asks++] ?? null; return fixed(value); }
      if (take("(")) { const inside = expr(); need(")"); return { ...inside, text: text() }; }
      if (take("-")) { const inside = atom(); return { ...inside, affinity: undefined, column: undefined, run: (ctx) => { const got = inside.run(ctx); const n = plain(got) ?? (got === null ? null : Number(got) || 0); return n === null ? null : got instanceof Float ? new Float(-n) : -n; }, text: text() }; }
      if (take("NULL")) return fixed(null); if (take("TRUE")) return fixed(1); if (take("FALSE")) return fixed(0);
      if (one.k === "word" && all[at + 1].k === "op" && all[at + 1].v === "(") {
        const fn = one.v.toLowerCase(); at += 2; if (fn === "count" && take("*")) { need(")"); return { sums: true, run: (ctx) => ctx.group?.length ?? 1, text: text() }; }
        const inside: Ex[] = []; if (!op(")")) do inside.push(expr()); while (take(",")); need(")"); const [first] = inside; const values = (ctx: Ctx) => (ctx.group ?? []).map(([id, row]) => first.run({ ...ctx, id, row })).filter((each) => each !== null); const real = (list: Cell[]) => list.some((each) => each instanceof Float); const total = (list: Cell[]) => list.reduce<number>((sum, each) => sum + (plain(each) ?? (parseFloat(show(each)) || 0)), 0);
        const sums: Record<string, (ctx: Ctx) => Cell> = { count: (ctx) => values(ctx).length, sum: (ctx) => { const list = values(ctx); return list.length ? (real(list) ? new Float(total(list)) : total(list)) : null; }, total: (ctx) => new Float(total(values(ctx))), avg: (ctx) => { const list = values(ctx); return list.length ? new Float(total(list) / list.length) : null; }, min: (ctx) => values(ctx).sort(compare)[0] ?? null, max: (ctx) => values(ctx).sort(compare).at(-1) ?? null };
        if (sums[fn] && inside.length === 1) return { sums: true, run: sums[fn], text: text() };
        const ones: Record<string, (...got: Cell[]) => Cell> = { length: (v) => (v === null ? null : show(v).length), upper: (v) => (v === null ? null : show(v).toUpperCase()), lower: (v) => (v === null ? null : show(v).toLowerCase()), abs: (v) => { const n = plain(v); return n === null ? null : v instanceof Float ? new Float(Math.abs(n)) : Math.abs(n); }, round: (v, d) => (v === null ? null : new Float(Number((plain(v) ?? 0).toFixed(plain(d ?? 0) ?? 0)))), coalesce: (...got) => got.find((each) => each !== null) ?? null, ifnull: (a, b) => a ?? b, typeof: (v) => (v === null ? "null" : typeof v === "string" ? "text" : v instanceof Float ? "real" : v instanceof Bytes ? "blob" : "integer") };
        if (!ones[fn]) throw bad(`no such function: ${one.v}`); return { sums: inside.some((each) => each.sums), run: (ctx) => ones[fn](...inside.map((each) => each.run(ctx))), text: text() };
      }
      if (one.k === "name" || (one.k === "word" && !RESERVED.has(one.v.toUpperCase()))) {
        at += 1; let v = one.v; if (op(".")) { at += 1; if (scope && v.toLowerCase() !== scope.name.toLowerCase()) throw bad(`no such column: ${v}.${now().v}`); v = name(); }
        const column = columnOf(v); if (!column) { if (one.k === "name") return fixed(one.v); if (v.toLowerCase() === "rowid" && scope) return { run: (ctx) => ctx.id, column: "rowid", affinity: "INTEGER", text: text() }; throw bad(`no such column: ${v}`); }
        return { column: column.name, affinity: column.affinity, run: (ctx) => ctx.row?.get(column.name) ?? null, text: text() };
      }
      throw near();
    };
    const sum = (level: number): Ex => {
      if (level === 3) return atom(); const ops = [["+", "-"], ["*", "/", "%"], ["||"]][level]; let left = sum(level + 1);
      while (now().k === "op" && ops.includes(now().v)) { const how = all[at++].v; const a = left; const b = sum(level + 1); left = { sums: a.sums || b.sums, text: `${a.text}${how}${b.text}`, run: (ctx) => { const [x, y] = [a.run(ctx), b.run(ctx)]; if (x === null || y === null) return null; if (how === "||") return show(x) + show(y); const real = x instanceof Float || y instanceof Float; const [n, m] = [plain(x) ?? (parseFloat(show(x)) || 0), plain(y) ?? (parseFloat(show(y)) || 0)]; if ((how === "/" || how === "%") && !m) return null; const got = how === "+" ? n + m : how === "-" ? n - m : how === "*" ? n * m : how === "/" ? (real ? n / m : Math.trunc(n / m)) : Math.trunc(n) % Math.trunc(m); return real ? new Float(got) : got; } }; }
      return left;
    };
    const pair = (a: Ex, b: Ex, ctx: Ctx): [Cell, Cell] => { let [x, y] = [a.run(ctx), b.run(ctx)]; const num = (one?: string) => one === "INTEGER" || one === "REAL" || one === "NUMERIC"; if (num(a.affinity) && typeof y === "string") y = settle(y, "NUMERIC"); else if (num(b.affinity) && typeof x === "string") x = settle(x, "NUMERIC"); else if (a.affinity === "TEXT" && plain(y) !== null) y = show(y); else if (b.affinity === "TEXT" && plain(x) !== null) x = show(x); return [x, y]; };
    const check = (): Ex => {
      const left = sum(0); const from = left.text; const not = word("NOT") && (word("LIKE", 1) || word("IN", 1) || word("BETWEEN", 1)) ? take("NOT") : false; const turn = (one: boolean | null) => bool(one === null ? null : one !== not);
      if (take("IS")) { const no = take("NOT"); const right = sum(0); return { sums: left.sums, text: from, run: (ctx) => bool((compare(...pair(left, right, ctx)) === 0) !== no) }; }
      if (take("LIKE")) { const right = sum(0); return { sums: left.sums, text: from, run: (ctx) => { const [x, y] = [left.run(ctx), right.run(ctx)]; return x === null || y === null ? null : turn(like(show(x), show(y))); } }; }
      if (take("BETWEEN")) { const low = sum(0); need("AND"); const high = sum(0); return { sums: left.sums, text: from, run: (ctx) => { const [x, a] = pair(left, low, ctx); const [z, b] = pair(left, high, ctx); return x === null || a === null || b === null ? null : turn(compare(x, a) >= 0 && compare(z, b) <= 0); } }; }
      if (take("IN")) { need("("); const list: Ex[] = []; if (!op(")")) do list.push(expr()); while (take(",")); need(")"); return { sums: left.sums, text: from, run: (ctx) => (left.run(ctx) === null ? null : turn(list.some((one) => compare(...pair(left, one, ctx)) === 0))) }; }
      if (now().k === "op" && ["=", "==", "!=", "<>", "<", ">", "<=", ">="].includes(now().v)) { const how = all[at++].v; const right = sum(0); return { sums: left.sums || right.sums, text: `${from}${how}${right.text}`, run: (ctx) => { const [x, y] = pair(left, right, ctx); if (x === null || y === null) return null; const c = compare(x, y); return bool(how === "=" || how === "==" ? c === 0 : how === "!=" || how === "<>" ? c !== 0 : how === "<" ? c < 0 : how === ">" ? c > 0 : how === "<=" ? c <= 0 : c >= 0); } }; }
      return left;
    };
    const not = (): Ex => { if (!take("NOT")) return check(); const one = not(); return { ...one, run: (ctx) => { const got = truth(one.run(ctx)); return bool(got === null ? null : !got); } }; };
    const and = (): Ex => { let left = not(); while (take("AND")) { const [a, b] = [left, not()]; left = { sums: a.sums || b.sums, text: `${a.text} AND ${b.text}`, run: (ctx) => { const [x, y] = [truth(a.run(ctx)), truth(b.run(ctx))]; return bool(x === false || y === false ? false : x === null || y === null ? null : true); } }; } return left; };
    const expr = (): Ex => { let left = and(); while (take("OR")) { const [a, b] = [left, and()]; left = { sums: a.sums || b.sums, text: `${a.text} OR ${b.text}`, run: (ctx) => { const [x, y] = [truth(a.run(ctx)), truth(b.run(ctx))]; return bool(x || y ? true : x === null || y === null ? null : false); } }; } return left; };
    const matching = (table: Table, where: Ex | null) => [...table.rows].filter(([id, row]) => !where || truth(where.run({ table, id, row })) === true);
    const define = (): Column => {
      const from = now().at; const title = name(); let decl = ""; while (now().k === "word" && !/^(NOT|NULL|DEFAULT|UNIQUE|PRIMARY|CHECK|REFERENCES|COLLATE|CONSTRAINT)$/i.test(now().v)) { decl += `${decl ? " " : ""}${now().v}`; at += 1; } if (take("(")) { while (!take(")")) { if (now().k === "end") throw near(); at += 1; } }
      const made: Column = { name: title, decl, affinity: AFFINITY(decl), text: "", notNull: false, unique: false, key: false, or: null };
      for (;;) { if (take("NOT")) { need("NULL"); made.notNull = true; } else if (take("NULL")) { /* the usual */ } else if (take("UNIQUE")) made.unique = true; else if (take("PRIMARY")) { need("KEY"); made.key = true; take("AUTOINCREMENT"); } else if (take("DEFAULT")) { const or = now(); if (or.k === "name" || (or.k === "word" && !/^(NULL|TRUE|FALSE)$/i.test(or.v))) { at += 1; made.or = or.v; } else made.or = atom().run({ table: null, id: 0, row: null }); } else break; }
      made.text = sql.slice(from, all[at - 1].end); return made;
    };
    const keep = (table: Table, id: number, row: Map<string, Cell>) => {
      for (const column of table.columns) { const value = row.get(column.name) ?? null; if (value === null && column.notNull && !(column.key && column.affinity === "INTEGER")) throw new SqlError("IntegrityError", `NOT NULL constraint failed: ${table.name}.${column.name}`); if ((column.unique || column.key) && value !== null) for (const [other, each] of table.rows) if (other !== id && compare(each.get(column.name) ?? null, value) === 0) throw new SqlError("IntegrityError", `UNIQUE constraint failed: ${table.name}.${column.name}`); }
    };

    if (take("SELECT")) {
      take("DISTINCT"); let end = at; let deep = 0; while (all[end].k !== "end" && !(deep === 0 && all[end].k === "word" && all[end].v.toUpperCase() === "FROM")) { if (all[end].v === "(" && all[end].k === "op") deep += 1; if (all[end].v === ")" && all[end].k === "op") deep -= 1; end += 1; }
      const from = at; if (all[end].k !== "end") { at = end + 1; const table = name(); scope = /^sqlite_(master|schema)$/i.test(table) ? this.master() : this.find(table); if (take("AS") || (now().k === "word" && !STOP.has(now().v.toUpperCase()))) scope = { ...scope, name: name() }; if (op(",") || word("JOIN") || word("INNER") || word("LEFT")) throw bad("this small SQLite reads one table at a time"); } const after = at; at = from;
      const items: { title: string; ex: Ex }[] = []; do { if (take("*")) { if (!scope) throw bad("no tables specified"); for (const column of scope.columns) items.push({ title: column.name, ex: { column: column.name, text: column.name, run: (ctx) => ctx.row?.get(column.name) ?? null } }); } else { const spot = now().at; const ex = expr(); const text = sql.slice(spot, all[at - 1].end); items.push({ title: take("AS") || now().k === "name" || (now().k === "word" && !STOP.has(now().v.toUpperCase())) ? name() : ex.column ?? text, ex }); } } while (take(",")); if (at !== end) throw near(); at = after;
      const where = take("WHERE") ? expr() : null; if (word("GROUP")) throw bad("this small SQLite can't GROUP BY"); const sorts: { ex: Ex; down: boolean }[] = []; if (take("ORDER")) { need("BY"); do { const spot = now(); const ex = spot.k === "num" ? (at += 1, items[Number(spot.v) - 1]?.ex) : items.find(({ title }) => spot.k === "word" && title === spot.v && !columnOf(title)) ? (at += 1, items.find(({ title }) => title === spot.v)!.ex) : expr(); if (!ex) throw bad("ORDER BY term out of range"); sorts.push({ ex, down: take("DESC") || (take("ASC"), false) }); } while (take(",")); }
      const count = take("LIMIT") ? plain(atom().run({ table: null, id: 0, row: null })) ?? -1 : -1; const skip = take("OFFSET") ? plain(atom().run({ table: null, id: 0, row: null })) ?? 0 : 0; done();
      const columns = items.map(({ title }) => title); if (!scope) return { columns, rows: [items.map(({ ex }) => ex.run({ table: null, id: 0, row: null }))] };
      const table = scope; let found = matching(table, where); if (this.tables.has(table.name)) this.touched({ table: table.name, kind: "read", ids: found.map(([id]) => id) });
      if (items.some(({ ex }) => ex.sums)) return { columns, rows: [items.map(({ ex }) => ex.run({ table, id: 0, row: found[0]?.[1] ?? null, group: found }))] };
      if (sorts.length) found.sort(([a, x], [b, y]) => { for (const { ex, down } of sorts) { const c = compare(ex.run({ table, id: a, row: x }), ex.run({ table, id: b, row: y })); if (c) return down ? -c : c; } return 0; }); found = found.slice(skip, count < 0 ? undefined : skip + count);
      return { columns, rows: found.map(([id, row]) => items.map(({ ex }) => ex.run({ table, id, row }))) };
    }
    if (take("CREATE")) {
      need("TABLE"); let soft = false; if (take("IF")) { need("NOT", "EXISTS"); soft = true; } const spot = now().at; const title = name(); need("("); const columns: Column[] = []; do columns.push(define()); while (take(",")); need(")"); done();
      if ([...this.tables.keys()].some((one) => one.toLowerCase() === title.toLowerCase())) { if (soft) return none; throw bad(`table ${title} already exists`); } const twice = columns.find((one, n) => columns.findIndex((each) => each.name.toLowerCase() === one.name.toLowerCase()) !== n); if (twice) throw bad(`duplicate column name: ${twice.name}`);
      this.tables.set(title, { name: title, columns, sql: `CREATE TABLE ${sql.slice(spot).replace(/;\s*$/, "").trim()}`, rows: new Map() }); this.touched({ table: title, kind: "schema", ids: [] }); return none;
    }
    if (take("ALTER")) {
      need("TABLE"); const table = this.find(name());
      if (take("ADD")) { take("COLUMN"); const column = define(); done(); if (columnOf(column.name, table)) throw bad(`duplicate column name: ${column.name}`); if (column.unique || column.key) throw bad(`Cannot add a ${column.key ? "PRIMARY KEY" : "UNIQUE"} column`); if (column.notNull && column.or === null && table.rows.size) throw bad("Cannot add a NOT NULL column with default value NULL"); table.columns.push(column); table.sql = table.sql.replace(/\)\s*$/, `, ${column.text})`); const or = settle(column.or, column.affinity); for (const row of table.rows.values()) row.set(column.name, or); this.touched({ table: table.name, kind: "schema", ids: [], columns: [column.name] }); return none; }
      if (take("DROP")) { take("COLUMN"); const title = name(); done(); const column = columnOf(title, table); if (!column) throw bad(`no such column: "${title}"`); if (column.key) throw bad(`cannot drop PRIMARY KEY column: "${title}"`); if (column.unique) throw bad(`cannot drop UNIQUE column: "${title}"`); if (table.columns.length === 1) throw bad(`cannot drop column "${title}": no other columns exist`); table.columns = table.columns.filter((one) => one !== column); const spot = table.sql.indexOf(column.text); table.sql = table.sql.slice(0, spot).replace(/,\s*$/, "") + table.sql.slice(spot + column.text.length); for (const row of table.rows.values()) row.delete(column.name); this.touched({ table: table.name, kind: "schema", ids: [] }); return none; }
      if (take("RENAME")) { take("COLUMN"); const old = name(); need("TO"); const next = name(); done(); const column = columnOf(old, table); if (!column) throw bad(`no such column: "${old}"`); for (const row of table.rows.values()) { row.set(next, row.get(column.name) ?? null); row.delete(column.name); } const text = column.text.replace(/^("[^"]*"|\w+)/, `"${next}"`); table.sql = table.sql.replace(column.text, text); column.name = next; column.text = text; this.touched({ table: table.name, kind: "schema", ids: [], columns: [next] }); return none; }
      throw near();
    }
    if (take("INSERT")) {
      need("INTO"); const table = this.find(name()); const names: string[] = []; if (take("(")) { do names.push(name()); while (take(",")); need(")"); } else names.push(...table.columns.map((one) => one.name)); for (const one of names) if (!columnOf(one, table)) throw bad(`table ${table.name} has no column named ${one}`);
      need("VALUES"); const lists: Ex[][] = []; do { need("("); const list: Ex[] = []; do list.push(expr()); while (take(",")); need(")"); if (list.length !== names.length) throw bad(`${list.length} values for ${names.length} columns`); lists.push(list); } while (take(",")); done(); const ids: number[] = [];
      for (const list of lists) { const row = new Map<string, Cell>(); for (const column of table.columns) { const spot = names.findIndex((one) => one.toLowerCase() === column.name.toLowerCase()); row.set(column.name, settle(spot < 0 ? column.or : list[spot].run({ table: null, id: 0, row: null }), column.affinity)); } const key = table.columns.find((one) => one.key && one.affinity === "INTEGER"); const given = key ? row.get(key.name) ?? null : null; if (given !== null && typeof given !== "number") throw new SqlError("IntegrityError", "datatype mismatch"); const id = given ?? Math.max(0, ...table.rows.keys()) + 1; if (key) { if (table.rows.has(id)) throw new SqlError("IntegrityError", `UNIQUE constraint failed: ${table.name}.${key.name}`); row.set(key.name, id); } keep(table, id, row); table.rows.set(id, row); ids.push(id); }
      this.touched({ table: table.name, kind: "insert", ids }); return none;
    }
    if (take("UPDATE")) {
      const table = this.find(name()); scope = table; need("SET"); const sets: { column: Column; ex: Ex }[] = []; do { const title = name(); const column = columnOf(title); if (!column) throw bad(`no such column: ${title}`); need("="); sets.push({ column, ex: expr() }); } while (take(",")); const where = take("WHERE") ? expr() : null; done(); const found = matching(table, where); const changed = new Set<string>();
      const next = found.map(([id, row]) => { const made = new Map(row); for (const { column, ex } of sets) { const value = settle(ex.run({ table, id, row }), column.affinity); if (compare(value, row.get(column.name) ?? null)) changed.add(column.name); made.set(column.name, value); } return [id, made] as const; }); for (const [id, row] of next) { keep(table, id, row); table.rows.set(id, row); }
      this.touched({ table: table.name, kind: "update", ids: found.map(([id]) => id), columns: [...changed] }); return none;
    }
    if (take("DELETE")) { need("FROM"); const table = this.find(name()); scope = table; const where = take("WHERE") ? expr() : null; done(); const found = matching(table, where); this.touched({ table: table.name, kind: "delete", ids: found.map(([id]) => id) }); for (const [id] of found) table.rows.delete(id); return none; }
    if (take("DROP")) { need("TABLE"); if (take("IF")) { need("EXISTS"); const title = name(); done(); if (!this.tables.has(title)) return none; this.tables.delete(title); this.touched({ table: title, kind: "schema", ids: [] }); return none; } const table = this.find(name()); done(); this.tables.delete(table.name); this.touched({ table: table.name, kind: "schema", ids: [] }); return none; }
    throw near();
  }
  private master(): Table { const columns = ["type", "name", "tbl_name", "rootpage", "sql"].map((name): Column => ({ name, decl: "text", affinity: name === "rootpage" ? "INTEGER" : "TEXT", text: name, notNull: false, unique: false, key: false, or: null })); return { name: "sqlite_master", columns, sql: "", rows: new Map([...this.tables.values()].map((table, at) => [at + 1, new Map<string, Cell>([["type", "table"], ["name", table.name], ["tbl_name", table.name], ["rootpage", at + 2], ["sql", table.sql]])])) }; }
}
