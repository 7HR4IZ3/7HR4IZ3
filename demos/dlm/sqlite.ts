/** Stands in for bun:sqlite: tables in memory, and just the SQL that dlm's own storage files send. Anything else is refused. */
type Row = Record<string, any>;
type Table = { columns: string[]; defaults: Row; rows: Row[] };
const list = (text: string) => text.split(",").map((one) => one.trim());
const value = (text: string | undefined) => (text === undefined ? null : /^'/.test(text) ? text.slice(1, -1) : Number(text));

export class Database {
  private tables = new Map<string, Table>();
  private made = new Map<string, { run: (...values: any[]) => void; get: (...values: any[]) => any; all: (...values: any[]) => any[] }>();
  constructor(_path: string, _options?: unknown) {}
  exec(sql: string) { this.run(sql); }
  run(sql: string) { this.query(sql).run(); }
  transaction<T extends (...args: any[]) => any>(fn: T) { return fn; }
  query<_Row = any, _Values = any>(sql: string): { run: (...values: any[]) => void; get: (...values: any[]) => _Row | null; all: (...values: any[]) => _Row[] } {
    let made = this.made.get(sql);
    if (!made) { made = this.prepare(sql.replace(/\s+/g, " ").replace(/;\s*$/, "").trim()); this.made.set(sql, made); }
    return made as any;
  }
  private table(name: string) { const table = this.tables.get(name); if (!table) throw new Error(`no such table: ${name}`); return table; }
  private where(text: string | undefined): (row: Row, values: any[]) => boolean {
    if (!text) return () => true;
    const same = /^(\w+) = \?$/.exec(text);
    if (same) { const [, column] = same; return (row, values) => row[column] === values[0]; }
    const among = /^(\w+) (NOT )?IN \((.+)\)$/.exec(text);
    if (among) { const set = new Set(list(among[3]).map(value)); return (row) => set.has(row[among[1]]) !== Boolean(among[2]); }
    throw new Error(`unsupported WHERE: ${text}`);
  }
  private prepare(sql: string) {
    const write = (run: (...values: any[]) => void) => ({ run, get: () => null, all: () => [] as any[] });
    let hit: RegExpExecArray | null;
    if (/^(PRAGMA|VACUUM|CREATE INDEX)/.test(sql)) return write(() => {});
    if ((hit = /^CREATE TABLE IF NOT EXISTS (\w+) \((.+)\)$/.exec(sql))) {
      const [, name, body] = hit;
      return write(() => { if (!this.tables.has(name)) { const table: Table = { columns: [], defaults: {}, rows: [] }; this.tables.set(name, table); for (const line of list(body)) this.column(table, line); } });
    }
    if ((hit = /^ALTER TABLE (\w+) ADD COLUMN (.+)$/.exec(sql))) { const [, name, line] = hit; return write(() => this.column(this.table(name), line)); }
    if ((hit = /^INSERT INTO (\w+) \((.+?)\) VALUES \([?, ]+\)(?: ON CONFLICT\((\w+)\) DO UPDATE SET (.+))?$/.exec(sql))) {
      const [, name, names, key, sets] = hit; const columns = list(names); const update = sets ? list(sets).map((one) => one.split(" = ")[0]) : [];
      return write((...values) => {
        const table = this.table(name); const row: Row = { ...table.defaults };
        columns.forEach((column, at) => { row[column] = values[at] ?? null; });
        const old = key && table.rows.find((one) => one[key] === row[key]);
        if (old) for (const column of update) old[column] = row[column]; else table.rows.push(row);
      });
    }
    if ((hit = /^UPDATE (\w+) SET (.+) WHERE (\w+) = \?$/.exec(sql))) {
      const [, name, sets, key] = hit; const columns = list(sets).map((one) => one.split(" = ")[0]);
      return write((...values) => { for (const row of this.table(name).rows) if (row[key] === values[columns.length]) columns.forEach((column, at) => { row[column] = values[at] ?? null; }); });
    }
    if ((hit = /^DELETE FROM (\w+) WHERE (.+)$/.exec(sql))) { const [, name, text] = hit; const test = this.where(text); return write((...values) => { const table = this.table(name); table.rows = table.rows.filter((row) => !test(row, values)); }); }
    if ((hit = /^SELECT (.+?) FROM (\w+)(?: WHERE (.+?))?(?: ORDER BY (.+?))?( LIMIT \?)?$/.exec(sql))) {
      const [, what, name, text, order, limit] = hit; const test = this.where(text); const count = /^COUNT\(\*\) as (\w+)$/.exec(what);
      const keys = order ? list(order).map((one) => one.split(" ")) : [];
      const all = (...values: any[]) => {
        let rows = this.table(name).rows.filter((row) => test(row, values));
        if (count) return [{ [count[1]]: rows.length }];
        if (keys.length) rows = [...rows].sort((a, b) => { for (const [column, way] of keys) if (a[column] !== b[column]) return (a[column] < b[column] ? -1 : 1) * (way === "DESC" ? -1 : 1); return 0; });
        if (limit) rows = rows.slice(0, values[values.length - 1]);
        return rows.map((row) => (what === "*" ? { ...row } : Object.fromEntries(list(what).map((column) => [column, row[column]]))));
      };
      return { run: () => {}, all, get: (...values: any[]) => all(...values)[0] ?? null };
    }
    throw new Error(`unsupported SQL: ${sql}`);
  }
  private column(table: Table, line: string) { const name = line.split(" ")[0]; table.columns.push(name); table.defaults[name] = value(/DEFAULT ('[^']*'|\d+)/.exec(line)?.[1]); for (const row of table.rows) row[name] ??= table.defaults[name]; }
}
