import { python } from "./python/builtins";
import { editor } from "./python/editor";
import { PyErr, PySyntaxError, Stopped, traceback, type Vm } from "./python/run";
import { App, library, Response_, Server, type Connection } from "./bridge";
import { dress } from "./page";
import { programs } from "./programs";

declare const Demo: { place: "tv" | "page"; still: boolean; frame: (fn: () => void) => () => void; after: (ms: number, fn: () => void) => () => void; ready: () => void; did: (mood?: string) => void };
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const tv = Demo.place === "tv"; const web = $<HTMLIFrameElement>("web"); const term = $("term"); const said = $("said"); const tries = $("tries"); const entry = $<HTMLInputElement>("entry"); const reset = $("reset"); const address = $("address");
const written = programs.map(({ source }) => source); let at = 0; let touched = false;
const code = editor($("code"), { label: "Python program", onInput: () => { written[at] = code.text; reset.hidden = code.text === programs[at].source; }, onRun: () => run() });

/* ---------- what crosses ---------- */
type From = "py" | "js"; type Row = { from: From; json: string; fresh: boolean };
const rail = $("rail"); const total = $("total"); let count = 0; let waiting: Row[] = []; const kinds = new Map<string, string>();
const short = (text: string, most = 46) => (text.length > most ? `${text.slice(0, most - 1)}…` : text);
const named = (location: string) => `${kinds.get(location) ?? "object"}·${String(location).slice(-4)}`;
const value = (on: any): string => on && typeof on === "object" ? (Array.isArray(on) ? `[${on.map(value).join(", ")}]` : on.type === "bridge_proxy" && on.location ? (on.reverse ? "" : kinds.set(on.location, on.obj_type), named(on.location)) : `{${Object.entries(on).map(([key, one]) => `${key}: ${value(one)}`).join(", ")}}`) : typeof on === "string" ? JSON.stringify(short(on, 32)) : typeof on === "number" && !Number.isInteger(on) ? String(Number(on.toFixed(2))) : String(on);
function describe(json: string) {
  const one = JSON.parse(json);
  if (one.action) {
    const on = one.location ? named(one.location) : ""; const path = [on, ...(one.stack ?? [])].filter((part) => part !== "").join("."); const { this: _, ...kwargs } = one.kwargs ?? {}; const inside = [...(one.args ?? []).map(value), ...Object.entries(kwargs).map(([key, each]) => `${key}=${value(each)}`)].join(", ");
    const text = one.action === "exec" ? `${one.target}(${inside})` : /^call/.test(one.action) ? `${one.new ? "new " : ""}${path}(${inside})` : /^set/.test(one.action) ? `${path}.${one.target ?? ""} = ${value(one.value)}` : path || String(one.value ?? "");
    return { kind: "ask", title: one.action as string, text };
  }
  if ("error" in one) return { kind: "bad", title: "error", text: String(one.error).trim().split("\n").pop()! };
  return { kind: "answer", title: "response", text: value(one.response ?? one.value ?? null) };
}
/** Drawn once a frame at most, because a program can send hundreds of messages a second. */
let drawing = false;
function cross(from: From, json: string) {
  count += 1; waiting.push({ from, json, fresh: streak < 16 && waiting.length < 3 }); if (waiting.length > 60) waiting.shift();
  if (drawing) return; drawing = true;
  requestAnimationFrame(() => {
    drawing = false; const end = rail.scrollHeight - rail.scrollTop - rail.clientHeight < 40; const all = document.createDocumentFragment();
    for (const row of waiting) { const { kind, title, text } = describe(row.json); const one = document.createElement("button"); one.type = "button"; one.className = `${row.from} ${kind}${row.fresh && !Demo.still ? " fresh" : ""}`; one.setAttribute("aria-expanded", "false"); one.setAttribute("aria-label", `${row.from === "py" ? "Python to JavaScript" : "JavaScript to Python"}: ${title} ${text}`); const name = document.createElement("b"); name.textContent = title; const say = document.createElement("span"); say.textContent = short(text, tv ? 60 : 90); one.append(name, say); one.addEventListener("click", () => open(one, row.json)); all.append(one); }
    waiting = []; rail.append(all); while (rail.childElementCount > 90) rail.firstElementChild!.remove(); total.textContent = String(count); if (end) rail.scrollTop = rail.scrollHeight;
  });
}
function open(one: HTMLElement, json: string) {
  const next = one.nextElementSibling; const shown = next?.matches("pre"); rail.querySelectorAll("pre").forEach((each) => each.remove()); rail.querySelectorAll("[aria-expanded=true]").forEach((each) => each.setAttribute("aria-expanded", "false"));
  if (shown) return; const raw = document.createElement("pre"); raw.tabIndex = 0; raw.innerHTML = json.replace(/[&<>]/g, (each) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[each]!).replace(/("(?:\\.|[^"\\])*")(\s*:)?/g, (_, text, colon) => (colon ? `<i class="key">${text}</i>${colon}` : `<i class="s">${text}</i>`)); one.after(raw); one.setAttribute("aria-expanded", "true"); raw.scrollIntoView({ block: "nearest" });
}

/* ---------- the program ---------- */
let now: { vm: Vm; server: Server; route: [string, any]; conn: Connection | null; id: string } | null = null;
const print = (text: string, kind = "") => { const last = term.lastElementChild; if (last && !kind && !last.className && !last.textContent!.endsWith("\n")) last.textContent += text; else { const one = document.createElement("span"); one.className = kind; one.textContent = text; term.append(one); } while (term.childElementCount > 120) term.firstElementChild!.remove(); term.scrollTop = term.scrollHeight; term.classList.toggle("bad", kind === "bad"); };
const wrong = (error: unknown) => { if (error instanceof Stopped) return; print(`${traceback(error, code.text, programs[at].file).join("\n")}\n`, "bad"); code.mark(error instanceof PySyntaxError ? error.line : error instanceof PyErr ? error.frames.at(-1)?.line ?? null : null, "wrong", true); if (!(error instanceof PyErr || error instanceof PySyntaxError)) console.error(error); if (touched) Demo.did("no"); };

/** Each message takes a moment to cross so it can be seen, unless a program is in full flow. */
let streak = 0; let before = 0; let line: Promise<void> = Promise.resolve();
function carry(go: () => void) { const time = performance.now(); streak = time - before > 450 ? 1 : streak + 1; before = time; const pause = streak > 30 ? 0 : streak > 14 ? 24 : tv ? 110 : 150; line = line.then(() => (pause ? new Promise<void>((done) => Demo.after(pause, done)) : undefined)).then(go).catch(wrong); }

async function run() {
  if (now) now.vm.stopped = true; now = null; clear(); term.replaceChildren(); term.classList.remove("bad"); said.replaceChildren(); code.mark(null, "wrong", true);
  const program = programs[at]; print(`$ python ${program.file}\n`, "typed"); web.srcdoc = "<!doctype html>"; address.textContent = "localhost:8080";
  const { vm, mod } = python((ms, go) => Demo.after(ms, go)); const apps: App[] = []; const source = code.text;
  const server = new Server(vm, { sent: (json, from) => { if (vm.stopped) return; cross("py", json); if (from && streak < 40) code.mark(from, "sent"); } });
  vm.print = (text) => print(text); vm.warn = (from, text) => print(`${program.file}:${from}: RuntimeWarning: ${text}\n`, "dim"); server.failed = (error) => { if (!vm.stopped) wrong(error); }; server.formatted = (error) => { const all = traceback(error, source, program.file); return all.map((one, n) => one + (n < all.length - 1 && /^ {4}/.test(all[n + 1]) ? "" : "\n")).join("\n"); };
  const names = library(server, apps); mod("bridgeio", {}); mod("bridgeio.io", names);
  try { await vm.run(vm.file(source)); } catch (error) { wrong(error); Demo.ready(); return; }
  if (vm.stopped) return; const app = apps.find(({ running }) => running); if (!app?.routes.length) { Demo.ready(); return; }
  print("* Starting server...\n", "dim"); now = { vm, server, route: app.routes[0], conn: null, id: "" }; serve();
}
function clear() { rail.replaceChildren(); waiting = []; count = 0; total.textContent = "0"; kinds.clear(); streak = 0; line = Promise.resolve(); }
/** Someone asks for the page: a new response, a new connection, and the same program behind it. */
async function serve() {
  const mine = now; if (!mine) return; const { vm, server, route: [path, go] } = mine; address.textContent = `localhost:8080${path}`; mine.conn = null; $("live").classList.remove("on");
  const response = new Response_(server, (html, id) => { mine.id = id; web.srcdoc = dress(html, tv || web.clientHeight < 190); });
  const request = { $type: "Request", $get: (name: string) => (name === "method" ? "GET" : name === "path" ? path : undefined) };
  try { await vm.run(vm.await(await vm.run(vm.call(go, [request, response])))); } catch (error) { if (!vm.stopped) wrong(error); }
}
addEventListener("message", ({ data, source }) => {
  if (source !== web.contentWindow || !data?.page) return; const mine = now;
  if (data.leave) { parent.postMessage({ demo: true, escape: true }, "*"); return; }
  if (data.said !== undefined) { tell(data.said, data.bad ? "bad" : data.id === undefined ? "log" : "back"); return; }
  if (!mine) return;
  if (data.open) { if (data.open !== mine.id) return; const frame = web.contentWindow!; mine.conn = mine.server.connect(data.open, (text) => carry(() => { if (now === mine && web.contentWindow === frame) frame.postMessage({ down: text }, "*"); })); $("live").classList.add("on"); Demo.ready(); return; }
  const { conn } = mine; if (!data.up || !conn) return;
  for (const json of String(data.up).split(";[::];")) if (json) { cross("js", json); carry(() => { if (now !== mine) return; mine.server.onMessage(json, conn).then(() => { if (touched && /^\{"action"/.test(json)) happened(); }, (error) => { if (!mine.vm.stopped) wrong(error); }); }); }
});
let last = 0; const happened = () => { if (Date.now() - last < 2500) return; last = Date.now(); Demo.did(at === 2 ? "wow" : "yes"); };
/* a press inside the page's own frame is a visit too */
addEventListener("blur", () => { touched = true; }); addEventListener("pointerdown", () => { touched = true; }, { capture: true }); addEventListener("keydown", () => { touched = true; }, { capture: true });

/* ---------- the page's console ---------- */
const tell = (text: string, kind: string) => { const one = document.createElement("div"); one.className = kind; one.textContent = text.trim(); said.append(one); while (said.childElementCount > 80) said.firstElementChild!.remove(); said.scrollTop = said.scrollHeight; };
const past: string[] = []; let back = 0; let ids = 0;
const type = (text: string) => { if (!text.trim()) return; tell(text, "typed"); past.push(text); back = past.length; web.contentWindow?.postMessage({ run: text, id: (ids += 1) }, "*"); };
$("prompt").addEventListener("submit", (event) => { event.preventDefault(); type(entry.value); entry.value = ""; });
entry.addEventListener("keydown", (event) => { if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return; event.preventDefault(); back = Math.min(past.length, Math.max(0, back + (event.key === "ArrowUp" ? -1 : 1))); entry.value = past[back] ?? ""; });

function choose(next: number) {
  at = next; code.text = written[at]; reset.hidden = written[at] === programs[at].source; if (tv || code.roll.clientHeight < 260) code.show(code.text.split("\n").findIndex((one) => one.startsWith(programs[at].from)) + 1);
  [...$("files").children].forEach((one, n) => one.setAttribute("aria-pressed", String(n === at)));
  tries.replaceChildren(...programs[at].tries.map((text) => { const one = document.createElement("button"); one.type = "button"; one.textContent = text; one.addEventListener("click", () => type(text)); return one; }));
  run();
}
programs.forEach(({ file }, n) => { const one = document.createElement("button"); one.type = "button"; one.textContent = file; one.addEventListener("click", () => choose(n)); $("files").append(one); });
$("run").addEventListener("click", () => run()); $("reload").addEventListener("click", () => { clear(); said.replaceChildren(); serve(); });
reset.addEventListener("click", () => { written[at] = programs[at].source; choose(at); code.box.focus({ preventScroll: true }); });
choose(0);
