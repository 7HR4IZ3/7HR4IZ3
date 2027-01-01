import { python, strftime } from "../wsgic-bridgeio/python/builtins";
import { colour, editor } from "../wsgic-bridgeio/python/editor";
import { Bytes, Float, PyErr, PySyntaxError, repr, Stopped, traceback, type Vm } from "../wsgic-bridgeio/python/run";
import { Database, show, type Cell, type Touch } from "./engine";
import { library } from "./orm";

declare const Demo: { place: "tv" | "page"; still: boolean; after: (ms: number, fn: () => void) => () => void; ready: () => void; did: (mood?: string) => void };
void strftime;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const tv = Demo.place === "tv"; const log = $("log"); const entry = $<HTMLInputElement>("entry"); const sheets = $("sheets"); const reset = $("reset");
const SOURCE = `from sqlite_orm import SqliteDatabase
from sqlite_orm.columns import *

db = SqliteDatabase("space.db")

@db.on("error")
def error(e):
    raise e

class Planet(db.Model):
    name: str
    radius: int
    rings: bool = BooleanColumn()
    # gas: bool = BooleanColumn()

class Moon(db.Model):
    name: str
    planet: Planet
    radius: int = IntegerColumn(min=1)

if not Planet.objects.all():
    Planet(name="Mars", radius=3390, rings=False).save()
    Planet(name="Jupiter", radius=69911, rings=True).save()
    Planet(name="Saturn", radius=58232, rings=True).save()

mars = Planet.objects.get_one(name="Mars")
jupiter = Planet.objects.get_one(name="Jupiter")

if not Moon.objects.all():
    Moon(name="Phobos", planet=mars, radius=11).save()
    Moon(name="Deimos", planet=mars, radius=6).save()
    Moon(name="Io", planet=jupiter, radius=1822).save()
    Moon(name="Europa", planet=jupiter, radius=1561).save()
`;
const TRIES = ["Moon.objects.get(planet=mars)", "Planet.radius > 50000", 'Moon(name="Thebe", planet=jupiter, radius=49).save()', 'Moon.name.like("o")', "mars.radius += 1; mars.save()", 'Moon.objects.delete(name="Deimos")'];
const code = editor($("code"), { label: "Models", onInput: () => { reset.hidden = code.text === SOURCE && !changed; }, onRun: () => run() });
const safe = (text: string) => text.replace(/[&<>]/g, (one) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[one]!);

/* ---------- the prompt and what came of it ---------- */
const WORDS = /\b(SELECT|FROM|WHERE|AND|OR|NOT|NULL|INSERT INTO|VALUES|UPDATE|SET|DELETE|CREATE TABLE IF NOT EXISTS|ALTER TABLE|ADD COLUMN|DROP COLUMN|DROP|LIKE|IN|IS|BETWEEN|ORDER BY|DESC|ASC|LIMIT|UNIQUE|DEFAULT|PRIMARY KEY|COUNT|SUM|AVG|AS)\b/gi;
const value = (one: any) => { const text = repr(one); return safe(text.length > 30 ? `${text.slice(0, 29)}…` : text); };
/** The statement as it was sent, with each value shown beside its question mark. */
const sql = (text: string, args: any[]) => { let at = 0; return text.split(/("[^"]*"|'[^']*'|\?)/).map((part) => (part === "?" ? `<q>?<u>${value(args[at++])}</u></q>` : /^["']/.test(part) ? `<i class="n">${safe(part)}</i>` : safe(part).replace(WORDS, "<b>$1</b>"))).join(""); };
type Said = { touches: Touch[]; line: HTMLElement };
let block: HTMLElement; let now: Said | null = null; let all: Touch[] = [];
/** To the end, unless that would push the question itself out of sight. */
const bottom = () => { log.scrollTop = Math.min(log.scrollHeight - log.clientHeight, block.offsetTop - log.offsetTop - 6); };
const begin = (typed: string, prompt: string) => { block = document.createElement("section"); const line = document.createElement("div"); line.className = "typed"; line.innerHTML = `<s>${prompt}</s>${prompt === "$" ? safe(typed) : colour(typed)}`; block.append(line); log.append(block); while (log.childElementCount > 40) log.firstElementChild!.remove(); all = []; now = null; };
const say = (html: string, kind: string) => { const line = document.createElement("div"); line.className = kind; line.innerHTML = html; block.append(line); return line; };
function sent(text: string, args: any[]) {
  const line = document.createElement("button"); line.type = "button"; line.className = "sql"; line.innerHTML = sql(text, args); block.append(line); const mine: Said = { touches: [], line }; now = mine;
  line.addEventListener("click", () => { log.querySelectorAll(".sql.on").forEach((one) => one.classList.remove("on")); line.classList.add("on"); draw(mine.touches, true); });
}

/* ---------- the file ---------- */
let file = new Database("space.db"); let changed = false; const gone = new Map<string, Map<number, Map<string, Cell>>>();
function watch(db: Database) { db.touched = (touch) => { all.push(touch); now?.touches.push(touch); if (touch.kind === "delete") { const rows = gone.get(touch.table) ?? new Map(); for (const id of touch.ids) rows.set(id, db.tables.get(touch.table)!.rows.get(id)!); gone.set(touch.table, rows); } }; }
/** Every table in the file, with the rows the last thing touched lit up. */
function draw(touches: Touch[], again = false) {
  const names = [...file.tables.keys()]; for (const one of [...sheets.children] as HTMLElement[]) if (!names.includes(one.dataset.name!)) one.remove(); let first: HTMLElement | null = null;
  for (const name of names) {
    const table = file.tables.get(name)!; let card = [...sheets.children].find((one) => (one as HTMLElement).dataset.name === name) as HTMLElement | undefined; if (!card) { card = document.createElement("figure"); card.dataset.name = name; card.innerHTML = `<figcaption>${safe(name)}</figcaption><div tabindex="0" role="group"><table></table></div>`; card.querySelector("div")!.setAttribute("aria-label", name); sheets.append(card); }
    const mine = touches.filter((one) => one.table === name); const has = (kind: Touch["kind"], id: number, column?: string) => mine.some((one) => one.kind === kind && one.ids.includes(id) && (!column || one.columns?.includes(column))); const fresh = new Set(mine.filter((one) => one.kind === "schema").flatMap((one) => one.columns ?? []));
    const lost = again ? new Map() : gone.get(name) ?? new Map(); const rows = [...table.rows, ...lost].sort(([a], [b]) => a - b);
    const cell = (one: Cell, title: string, id: number) => `<td class="${one === null ? "null" : typeof one === "number" || one instanceof Float ? "num" : ""}${has("update", id, title) ? " new" : ""}${fresh.has(title) ? " new" : ""}">${one === null ? "NULL" : safe(one instanceof Bytes ? repr(one) : show(one))}</td>`;
    card.querySelector("table")!.innerHTML = `<thead><tr>${table.columns.map(({ name: title, decl }) => `<th scope="col"${fresh.has(title) ? ' class="new"' : ""}>${safe(title)}<small>${safe(decl.toLowerCase())}</small></th>`).join("")}</tr></thead><tbody>${rows.map(([id, row]: [number, Map<string, Cell>]) => `<tr class="${lost.has(id) ? "lost" : has("insert", id) ? "new" : has("read", id) ? "read" : ""}">${table.columns.map(({ name: title }) => cell(row.get(title) ?? null, title, id)).join("")}</tr>`).join("")}</tbody>`;
    const lit = card.querySelector<HTMLElement>("tr.new, tr.lost, tr.read, td.new"); const roll = card.querySelector<HTMLElement>("div")!; if (lit) { const row = lit.closest("tr")!; const top = row.offsetTop - 30; if (top < roll.scrollTop || top + 60 > roll.scrollTop + roll.clientHeight) roll.scrollTop = top; }
    if (mine.some((one) => one.kind !== "read") || (!first && mine.length)) first = card;
  }
  if (first && sheets.scrollWidth > sheets.clientWidth + 4) sheets.scrollTo({ left: first.offsetLeft - sheets.offsetLeft - 8, behavior: Demo.still ? "auto" : "smooth" });
  if (gone.size && !again) { gone.clear(); Demo.after(Demo.still ? 400 : 1100, () => draw(touches, true)); }
}

/* ---------- running ---------- */
let vm: Vm | null = null; let busy: Promise<void> = Promise.resolve(); let touched = false; let ran = "";
const wrong = (error: unknown, source: string, name: string) => { if (error instanceof Stopped) return; if (!(error instanceof PyErr || error instanceof PySyntaxError)) console.error(error); const lines = traceback(error, source, name, { "models.py": ran }); say(safe((tv ? lines.slice(-1) : lines).join("\n")), "bad"); if (touched) Demo.did("no"); };
async function run() {
  if (vm) vm.stopped = true; log.replaceChildren(); code.mark(null, "wrong", true); const source = code.text; begin("python -i models.py", "$");
  const py = python((ms, go) => Demo.after(ms, go)); const mine = py.vm; vm = mine; mine.unit = "models.py"; ran = source; let text = ""; mine.print = (more) => { text += more; if (text.endsWith("\n")) { say(safe(text.slice(0, -1)), "print"); text = ""; } }; mine.warn = (line, what) => say(safe(`models.py:${line}: RuntimeWarning: ${what}`), "print");
  library(py, (path) => { if (path !== file.path) file = new Database(path === ":memory:" ? path : String(path)); else if (path === ":memory:") file = new Database(path); watch(file); return file; }, { query: (one, args) => { if (!mine.stopped) sent(one, args); }, answer: () => {} });
  busy = (async () => { try { await mine.run(mine.file(source)); } catch (error) { wrong(error, source, "models.py"); code.mark(error instanceof PySyntaxError ? error.line : error instanceof PyErr ? error.frames[0]?.line ?? null : null, "wrong", true); } if (text) say(safe(text), "print"); if (mine.stopped) return; mine.unit = "<stdin>"; draw(all); bottom(); })();
  await busy;
}
function type(line: string) {
  if (!line.trim()) return; past.push(line); back = past.length;
  busy = busy.then(async () => {
    const mine = vm!; begin(line, ">>>"); bottom();
    try { const got = await mine.run(mine.prompt(line)); if (got !== undefined && got !== null) say(colour(await mine.run(mine.repr(got))), "back"); } catch (error) { wrong(error, line, "<stdin>"); }
    if (mine.stopped) return; changed ||= all.some(({ kind }) => kind !== "read"); reset.hidden = code.text === SOURCE && !changed; draw(all); bottom(); if (touched && all.length && !block.querySelector(".bad")) Demo.did(all.some(({ kind }) => kind !== "read") ? "wow" : "yes");
  });
}
const past: string[] = []; let back = 0;
$("prompt").addEventListener("submit", (event) => { event.preventDefault(); type(entry.value); entry.value = ""; });
entry.addEventListener("keydown", (event) => { if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return; event.preventDefault(); back = Math.min(past.length, Math.max(0, back + (event.key === "ArrowUp" ? -1 : 1))); entry.value = past[back] ?? ""; });
$("tries").append(...TRIES.map((text) => { const one = document.createElement("button"); one.type = "button"; one.textContent = text; one.addEventListener("click", () => type(text)); return one; }));
addEventListener("pointerdown", () => { touched = true; }, { capture: true }); addEventListener("keydown", () => { touched = true; }, { capture: true });
if (tv) $("tries").addEventListener("wheel", (event) => { if (event.deltaY && !event.deltaX) $("tries").scrollLeft += event.deltaY; }, { passive: true });
$("run").addEventListener("click", () => run());
async function start() { file = new Database("space.db"); changed = false; code.text = SOURCE; reset.hidden = true; if (code.roll.clientHeight < 300) code.show(10); await run(); type(TRIES[0]); await busy; }
reset.addEventListener("click", () => { $("run").focus({ preventScroll: true }); start(); });
start().then(() => Demo.ready());
