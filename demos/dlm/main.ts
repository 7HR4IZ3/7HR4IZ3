import { desktop } from "./world";
import { Demo } from "./demo";
import { disk } from "./disk";
import { address, MB, net, served, type Served } from "./net";
import { screen } from "./opentui";
import { startApiServer } from "./project/api/server";
import { ApiClient } from "./project/api/client";
import { runCli } from "./project/cli/run";
import { DaemonService } from "./project/daemon/service";
import { Logger } from "./project/lib/logger";
import { getAppPaths } from "./project/lib/paths";
import { formatBytes, formatSpeed } from "./project/lib/units";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const make = (tag: string, kind = "", text = "") => { const el = document.createElement(tag); if (kind) el.className = kind; if (text) el.textContent = text; return el; };
const tui = $("tui"); const shell = $("shell"); const log = $("log"); const input = $<HTMLInputElement>("input"); const keys = $("keys"); const right = $("right"); const note = $("note");
screen.el = tui;

/* ---------- the daemon, as dlmd starts it ---------- */
const paths = getAppPaths();
const service = new DaemonService(paths, new Logger(paths.logPath));
const client = new ApiClient(paths.socketPath);

/* ---------- the server's side: what it has, and where each byte has landed ---------- */
const CELL = 128 * 1024;
type Shelf = { file: Served; el: HTMLElement; map: HTMLCanvasElement; cells: Uint8Array; id: string; say: HTMLElement; add: HTMLButtonElement; wires: HTMLElement; drawn: string; lines: string };
const shelves: Shelf[] = [];
const paint = { text: "#f0f0f0", empty: "#2a2a2a", accent: "#00d4aa", tones: ["#00d4aa", "#5bb8ff", "#ffb84d", "#c792ff"] };
const scissors = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.6 5.6 13 13M5.6 10.4 13 3" /><circle cx="3.9" cy="4" r="2.1"/><circle cx="3.9" cy="12" r="2.1"/></svg>';

const bar = make("header", "bar");
const rate = make("input") as HTMLInputElement; rate.type = "range"; rate.min = "1"; rate.max = "16"; rate.value = "4"; rate.setAttribute("aria-label", "Speed of each connection");
const rated = make("output", "", "");
const pace = () => { net.speed = Number(rate.value) * CELL; rated.textContent = formatSpeed(net.speed); rate.style.setProperty("--at", `${((Number(rate.value) - 1) / 15) * 100}%`); };
rate.addEventListener("input", pace);
const limit = make("button", "limit", "limit 256 KB/s") as HTMLButtonElement; limit.type = "button"; limit.setAttribute("aria-pressed", "false");
bar.append(rate, rated, limit);
const ran = make("div", "ran");
const racks = make("div", "racks");
right.append(bar, racks, ran);

for (const file of served) {
  const el = make("article", "file"); const head = make("div", "head"); const name = make("div", "name", file.name); const size = make("span", "size", formatBytes(file.size)); const say = make("span", "say");
  const add = make("button", "add", "dlm add") as HTMLButtonElement; add.type = "button"; add.setAttribute("aria-label", `dlm add ${address(file)}`);
  const map = make("canvas", "map") as HTMLCanvasElement; map.setAttribute("role", "img"); map.setAttribute("aria-label", `Pieces of ${file.name}`);
  const wires = make("div", "wires");
  if (Demo.place === "tv") head.append(name, size, wires, say, add); else head.append(name, size, say, add);
  el.append(head, map, ...(Demo.place === "tv" ? [] : [wires])); racks.append(el);
  const shelf: Shelf = { file, el, map, cells: new Uint8Array(Math.ceil(file.size / CELL)), id: "", say, add, wires, drawn: "", lines: "" };
  add.onclick = () => { void command(["add", address(file), "--checksum", `sha256:${file.sha}`, "--verify"]); Demo.did("wow"); };
  shelves.push(shelf);
}
const part = (path: string) => { const id = path.split("/").pop()!.replace(".part", ""); return shelves.find((one) => one.id === id); };
disk.wrote = (path, at, length) => {
  const shelf = part(path); if (!shelf) return;
  const piece = service.getRepository().listSegments(shelf.id).find((one) => at >= one.startByte && at <= (one.endByte ?? Infinity))?.segmentIndex ?? 0;
  for (let cell = Math.floor(at / CELL); cell * CELL < at + length; cell += 1) shelf.cells[cell] = piece + 1;
};
disk.cleared = (path) => { part(path)?.cells.fill(0); };

function drawMap(shelf: Shelf, done: boolean, off: boolean) {
  const { map, cells } = shelf; const wide = map.clientWidth; if (!wide) return;
  const step = innerWidth < 720 ? 6 : 9; const across = Math.floor((wide + 1) / step); const rows = Math.ceil(cells.length / across); const high = rows * step - 1; const scale = Math.min(3, devicePixelRatio || 1);
  const heads = net.wires.filter((wire) => wire.file === shelf.file).map((wire) => Math.floor(wire.at / CELL));
  const mark = `${wide} ${done} ${off} ${heads} ${cells.reduce((sum, one, at) => (sum * 31 + one * (at + 1)) | 0, 7)}`;
  if (mark === shelf.drawn) return; shelf.drawn = mark;
  map.width = Math.round(wide * scale); map.height = Math.round(high * scale); map.style.height = `${high}px`;
  const pen = map.getContext("2d")!; pen.scale(scale, scale);
  const size = (wide + 1) / across - 1;
  for (let at = 0; at < cells.length; at += 1) {
    const x = (at % across) * (size + 1); const y = Math.floor(at / across) * step;
    pen.globalAlpha = off && cells[at] ? 0.45 : 1;
    pen.fillStyle = heads.includes(at) ? paint.text : !cells[at] ? paint.empty : done ? paint.accent : paint.tones[cells[at] - 1];
    pen.fillRect(x, y, size, step - 1);
  }
}
/** The name of the download that dlm's own list has its cursor on. */
const chosen = () => tui.querySelector(".scroll .edged .text")?.textContent ?? "";
let seen = ""; let held: Element | null = null;
function look() {
  const all = service.listDownloads(); const at = chosen();
  let any = false;
  for (const shelf of shelves) {
    const now = all.find((one) => one.url === address(shelf.file));
    if ((now?.id ?? "") !== shelf.id) { shelf.id = now?.id ?? ""; shelf.cells.fill(0); }
    const over = !now || ["completed", "failed", "canceled"].includes(now.status); const done = now?.status === "completed";
    const here = Boolean(now) && now!.fileName === at; any ||= here;
    shelf.el.classList.toggle("here", here); shelf.el.classList.toggle("fresh", over); shelf.el.classList.toggle("blank", !now);
    shelf.add.hidden = !over;
    const say = done ? `sha256 ${shelf.file.sha.slice(0, 8)}` : !now ? "" : now.status === "downloading" ? `${Math.floor((now.downloadedBytes / shelf.file.size) * 100)}%` : now.status.replaceAll("_", " ");
    if (shelf.say.textContent !== say) { shelf.say.textContent = say; }
    shelf.say.dataset.state = now?.status ?? "";
    const wires = net.wires.filter((wire) => wire.file === shelf.file).sort((a, b) => a.from - b.from); const lines = wires.map((wire) => wire.id).join();
    if (lines !== shelf.lines) {
      shelf.lines = lines;
      shelf.wires.replaceChildren(...wires.map((wire) => {
        const cut = make("button", "wire") as HTMLButtonElement; cut.type = "button"; cut.title = "Cut this connection"; cut.setAttribute("aria-label", `Cut the connection for bytes ${wire.from} to ${wire.to} of ${shelf.file.name}`);
        const pieces = service.getRepository().listSegments(shelf.id); const piece = Math.max(0, pieces.findIndex((one) => one.endByte === wire.to));
        cut.style.setProperty("--tone", paint.tones[piece]);
        cut.innerHTML = `<i></i><span>${wire.range || "200 OK"}</span>${scissors}`;
        cut.onclick = () => { wire.cut(); Demo.did("no"); };
        return cut;
      }));
    }
    drawMap(shelf, done, now?.status === "paused");
  }
  right.classList.toggle("none", !any);
  const next = any || !screen.open ? undefined : shelves.find((one) => one.el.classList.contains("blank")) ?? shelves.find((one) => one.el.classList.contains("fresh"));
  for (const shelf of shelves) shelf.el.classList.toggle("next", shelf === next);
  $("term").classList.toggle("form", Boolean(screen.open && tui.querySelector('[data-wide^="7"]')));
  const field = tui.querySelector('[data-wide^="7"] [style*="--line: rgb(0, 212, 170)"], [data-wide^="7"] [style*="--line: #00d4aa"]'); if (field && field !== held) field.scrollIntoView({ block: "nearest" }); held = field;
  const cursor = tui.querySelector<HTMLElement>(".scroll .edged"); const key = `${at} ${cursor?.offsetTop}`;
  if (cursor && key !== seen) { seen = key; const box = cursor.parentElement!; const top = cursor.offsetTop - 8; if (top < box.scrollTop || top + cursor.offsetHeight + 16 > box.scrollTop + box.clientHeight) box.scrollTop = top; }
  drawKeys();
}
net.changed = () => {};

/* ---------- the command line: dlm's own, typed for you ---------- */
const quote = (word: string) => (/^[\w./:@=-]+$/.test(word) ? word : `'${word}'`);
async function command(words: string[], print: (line: string) => void = () => {}) {
  ran.textContent = `$ dlm ${words.map(quote).join(" ")}`;
  const was = console.log; console.log = (...all: unknown[]) => print(all.join(" "));
  try { await runCli(words, paths); } catch (error) { print(error instanceof Error ? error.message : String(error)); } finally { console.log = was; }
  look();
}
limit.onclick = () => { const on = service.getSettings().globalRateLimitBytesPerSec === null; limit.setAttribute("aria-pressed", String(on)); void command(["config", "set", "--json", JSON.stringify({ globalRateLimitBytesPerSec: on ? 256 * 1024 : null })]); };
const print = (text: string, kind = "") => { for (const line of text.split("\n")) log.append(make("div", kind, line || "\u00a0")); while (log.childElementCount > 220) log.firstElementChild!.remove(); shell.scrollTop = shell.scrollHeight; };
let busy = false;
async function enter(line: string) {
  if (busy || !line.trim()) return;
  busy = true; print(`$ ${line}`, "typed");
  const words = (line.match(/'[^']*'|"[^"]*"|\S+/g) ?? []).map((word) => word.replace(/^(['"])(.*)\1$/, "$2"));
  if (words[0] === "clear") log.replaceChildren();
  else if (words[0] !== "dlm") print(`sh: ${words[0]}: command not found`, "bad");
  else if (words[1] === "watch") void command(words.slice(1), (one) => print(one));
  else await command(words.slice(1), (one) => print(one));
  busy = false; drawKeys();
}
$("line").addEventListener("submit", (event) => { event.preventDefault(); const { value } = input; input.value = ""; void enter(value); });
shell.addEventListener("click", () => { if (!getSelection()?.toString()) input.focus({ preventScroll: true }); });
screen.changed = () => { tui.hidden = false; shell.hidden = true; drawKeys(); };
screen.closed = () => { tui.hidden = true; shell.hidden = false; drawKeys(); };

/* ---------- the row of keys ---------- */
const har = JSON.stringify({ log: { entries: [served[3], served[1]].map((file) => ({ request: { method: "GET", url: address(file), headers: [] } })) } });
const pastes: Record<string, string> = { url: address(served[2]), curl: `curl '${address(served[1])}' -H 'Accept: application/zip' -o drums.zip`, fetch: `fetch("${address(served[3])}", { method: "GET" })`, har };
type Cap = { cap: string; word?: string; say: string; run: () => void };
const tap = (name: string, cap: string, word: string, say = word): Cap => ({ cap, word, say, run: () => screen.press({ name }) });
function paste(text: string) { const field = tui.querySelector<HTMLInputElement>("[data-wide] input"); if (!field) return; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, text); field.dispatchEvent(new Event("input", { bubbles: true })); }
const submit = () => { const field = tui.querySelector<HTMLInputElement>("input[data-focused]"); if (field) field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); else screen.press({ name: "return" }); };
let shown = "";
function drawKeys() {
  let caps: Cap[];
  if (!screen.open) caps = ["dlm tui", "dlm list", "dlm list --history", "dlm status"].map((line) => ({ cap: "", word: line, say: line, run: () => void enter(line) }));
  else {
    const title = tui.querySelector('[data-wide="72%"] .text')?.textContent ?? ""; const help = tui.querySelector('[data-wide="70%"]');
    const page = tui.querySelector(".scroll .title")?.textContent ?? "Queue"; const state = shelves.find((one) => one.el.classList.contains("here"))?.say.dataset.state ?? "";
    if (title === "Quit") caps = [tap("y", "Y", "quit"), tap("n", "N", "stay")];
    else if (title) caps = [...(/Add|Import/.test(title) && tui.querySelector("input[data-focused]") === tui.querySelector("[data-wide] input") ? Object.keys(pastes).filter((kind) => kind !== "har" || /Import|Add/.test(title)).map((kind): Cap => ({ cap: "", word: kind, say: `Paste a ${kind}`, run: () => paste(pastes[kind]) })) : []), { cap: "Enter", say: "Enter", run: submit }, tap("tab", "Tab", "", "Next field"), tap("left", "←", "", "Previous choice"), tap("right", "→", "", "Next choice"), tap("escape", "Esc", "close")];
    else if (help) caps = [tap("?", "?", "close")];
    else {
      const queue = page === "Queue" || page === "History";
      caps = [tap("up", "↑", "", "Up"), tap("down", "↓", "", "Down"), ...(queue ? [tap("p", "P", ["paused", "restart_required"].includes(state) ? "resume" : "pause"), tap("x", "X", "cancel"), tap("r", "R", "retry"), tap("d", "D", "rm", "remove")] : []), tap("a", "A", page === "Settings" ? "edit" : "add"), tap("i", "I", "import"), tap("/", "/", "filter"), tap("left", "←", "", "Previous page"), tap("right", "→", "", "Next page"), tap("?", "?", "", "Help"), tap("q", "Q", "quit")];
    }
  }
  const mark = caps.map((one) => one.cap + one.word).join("|"); if (mark === shown) return; shown = mark;
  keys.replaceChildren(...caps.map((one) => { const button = make("button") as HTMLButtonElement; button.type = "button"; button.setAttribute("aria-label", one.say); if (one.cap) button.append(make("kbd", one.word ? "with" : "", one.cap)); if (one.word) button.append(one.word); button.onclick = () => { one.run(); Demo.after(30, look); }; return button; }));
}
const names: Record<string, string> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", Enter: "return", Escape: "escape", Tab: "tab" };
addEventListener("keydown", (event) => {
  if (!screen.open || event.metaKey || event.altKey || event.ctrlKey) return;
  const target = event.target as HTMLElement; const inside = Boolean(tui.querySelector('[data-wide="72%"]')); const typing = target.matches("#tui input");
  if (target === rate || (target.closest("button") && (event.key === "Enter" || event.key === " "))) return;
  // Tab moves through a form of dlm's, as it does there. Anywhere else it moves through the page.
  if (event.key === "Tab" && !(inside && (typing || target === document.body))) return;
  if (event.key === "Escape" && !inside) return;
  if (event.key.length > 1 && !names[event.key]) return;
  if (!typing || event.key === "Tab" || event.key === "Escape") event.preventDefault();
  screen.press({ name: names[event.key] ?? event.key.toLowerCase(), sequence: event.key, shift: event.shiftKey });
  Demo.after(30, look);
});

let quiet = () => {};
desktop.notify = (title, text) => { note.replaceChildren(make("b", "", title), make("span", "", text)); note.hidden = false; quiet(); quiet = Demo.after(3600, () => { note.hidden = true; }); };

/* ---------- start with the day under way ---------- */
void (async () => {
  await service.init();
  service.startBackgroundLoops();
  startApiServer(service, paths.socketPath);
  service.subscribe((event) => {
    if (event.type !== "download.completed") return;
    Demo.did("yes");
    // The finished file has been checked; its bytes are let go, so the page stays light.
    const file = disk.files.get(String(event.payload.path)); if (file) file.bytes = new Uint8Array(0);
    look();
  });
  pace(); const { speed } = net; net.speed = 60 * MB;
  const queue = async (file: Served) => { await client.addDownload({ source: address(file), checksum: { algorithm: "sha256", value: file.sha }, postprocess: { verify: true } }); await new Promise<void>((done) => { Demo.after(4, done); }); };
  await queue(served[1]); await queue(served[0]);
  look();
  await runCli(["tui"], paths);
  ran.textContent = "$ dlm tui";
  Demo.after(620, () => { net.speed = speed; });
  Demo.every(90, look);
  Demo.after(200, () => { look(); Demo.ready(); });
  addEventListener("resize", look);
})();
