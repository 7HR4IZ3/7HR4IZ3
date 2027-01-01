import { runDiff } from "./project/commands/diff";
import { runDoctor } from "./project/commands/doctor";
import { runInit } from "./project/commands/init";
import { runList } from "./project/commands/list";
import { runMerge } from "./project/commands/merge";
import { runReview } from "./project/commands/review";
import { runSpawn } from "./project/commands/spawn";
import { runStatus } from "./project/commands/status";
import { runTui } from "./project/commands/tui";
import type { CommandContext } from "./project/commands/types";
import { runReviewTui } from "./project/ui/review/run";
import { shared } from "./metadata-store";
import { screen, type KeyEvent } from "./opentui";
import { patch, project, Repo } from "./repo";

declare const Demo: { place: "tv" | "page"; still: boolean; every: (ms: number, fn: () => void) => () => void; after: (ms: number, fn: () => void) => () => void; ready: () => void; did: (mood?: string) => void };
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const shell = $("shell"); const log = $("log"); const input = $<HTMLInputElement>("input"); const keys = $("keys"); const tui = $("tui");
screen.el = tui;

const commands = { init: runInit, spawn: runSpawn, list: runList, status: runStatus, diff: runDiff, review: runReview, merge: runMerge, doctor: runDoctor, tui: runTui };
/** The review saves what you decided, as Snapshot's own review service does. */
const reviewService = {
  review: async ({ workspaceRef, approveAll }: { workspaceRef: string; approveAll?: boolean }) => {
    const { repo } = shared;
    const space = repo.find(workspaceRef);
    const files = repo.changes(space).map(({ status, path }) => ({ status, path, hunks: [patch(path, space.base[path], space.files[path]).hunk] }));
    const result = approveAll ? { save: true, decisions: files.map(({ path }) => ({ path, decision: "approved" })) } : await full(() => runReviewTui([{ workspaceId: space.workspaceId, workspaceLabel: space.label, files }]));
    return result.save ? { saved: true, record: repo.reviewed(space, result.decisions), preview: null } : { saved: false, record: null, preview: files };
  },
};
/** A full-screen program takes over the terminal until it ends. */
async function full<T>(run: () => Promise<T>) {
  shell.hidden = true; tui.hidden = false; drawKeys();
  try { return await run(); } finally { shell.hidden = false; tui.hidden = true; }
}
const ansi = (line: string) => {
  const out = document.createElement("div");
  let now = "";
  for (const part of line.split(/(\u001b\[\d+m)/)) {
    const code = /\u001b\[(\d+)m/.exec(part)?.[1];
    if (code) { now = code === "0" ? "" : `${now} a${code}`; continue; }
    if (part) { const span = document.createElement("span"); span.className = now; span.textContent = part; out.append(span); }
  }
  if (!out.childNodes.length) out.textContent = "\u00a0";
  return out;
};
const print = (text: string, kind = "") => { for (const line of text.split("\n")) { const row = ansi(line); if (kind) row.className = kind; log.append(row); } while (log.childElementCount > 160) log.firstElementChild!.remove(); shell.scrollTop = shell.scrollHeight; };

let busy = false;
async function enter(line: string) {
  if (busy || !line.trim()) return;
  busy = true; drawKeys();
  print(`$ ${line}`, "typed");
  const words = line.trim().split(/\s+/);
  if (words[0] === "clear") log.replaceChildren();
  else if (words[0] !== "snapshot") print(`sh: ${words[0]}: command not found`, "a31");
  else {
    const flags: Record<string, string | boolean> = {}; const positionals: string[] = [];
    for (let at = 2; at < words.length; at += 1) if (words[at].startsWith("--")) { const next = words[at + 1]; if (next && !next.startsWith("--")) { flags[words[at].slice(2)] = next; at += 1; } else flags[words[at].slice(2)] = true; } else positionals.push(words[at]);
    const run = commands[words[1] as keyof typeof commands];
    try {
      if (!run) print(`snapshot - git-only multi-agent workspace tool\n\nCommands:\n${Object.keys(commands).map((name) => `  snapshot ${name}`).join("\n")}`);
      else {
        const context = { cwd: project, useJson: false, flags, positionals, workspaceService: shared.repo.workspaceService, mergeService: shared.repo.mergeService, backendService: shared.repo.backendService, reviewService } as unknown as CommandContext;
        const result = await (words[1] === "tui" ? full(() => run(context)) : run(context));
        if ("lines" in result) print(result.lines.join("\n"));
        if (words[1] === "merge") Demo.did("yes");
        if (words[1] === "spawn") Demo.did("wow");
      }
    } catch (error) { print(`${(error as { code?: string }).code ?? "ERR"}: ${(error as Error).message}`, "a31"); }
  }
  print("");
  busy = false; drawKeys(); save();
}

/* ---------- the row of keys: what to type next, or the keys the full-screen program listens to ---------- */
const next = () => {
  const { repo } = shared;
  if (!repo.made) return ["snapshot init"];
  const open = repo.spaces.filter((one) => one.status === "active");
  const ref = (space: { workspacePath: string }) => `../${space.workspacePath.split("/").pop()}`;
  const list = [];
  for (const space of open) if (repo.changes(space).length) list.push(space.review === "approved" ? `snapshot merge ${ref(space)}` : `snapshot review ${ref(space)}`);
  for (const name of ["a", "b"]) if (!repo.spaces.some((one) => one.label === `agent-${name}`)) list.push(`snapshot spawn ../snake-${name} --label agent-${name}`);
  if (!open.length && repo.spaces.length > 1) list.push("start again");
  return [...list, "snapshot tui", "snapshot list"];
};
const key = (name: string, shown: string, say: string) => ({ name, shown, say });
const reviewKeys = [key("k", "↑", "Previous file"), key("j", "↓", "Next file"), key("a", "a", "Approve this file"), key("r", "r", "Reject this file"), key("s", "s", "Save the review"), key("q", "q", "Quit")];
const tuiKeys = [key("left", "←", "Previous tab"), key("right", "→", "Next tab"), key("k", "↑", "Up"), key("j", "↓", "Down"), key("r", "r", "Refresh"), key("q", "q", "Quit")];
const words: Record<string, string> = { a: "approve", r: "reject", s: "save", q: "quit" };
let shown = "";
function drawKeys() {
  const inside = !tui.hidden;
  const review = inside && /REVIEW/.test(tui.textContent ?? "");
  const list = inside ? (review ? reviewKeys : tuiKeys) : busy ? [] : next();
  const mark = JSON.stringify([list, review]);
  if (mark === shown) return;
  shown = mark;
  keys.dataset.kind = inside ? "keys" : "lines";
  keys.replaceChildren(...list.map((one) => {
    const button = document.createElement("button");
    button.type = "button";
    if (typeof one === "string") { button.textContent = one.replace(/^snapshot /, "").replace(/ --label.*/, ""); button.title = one; button.onclick = () => { if (one === "start again") { shared.repo = new Repo(); log.replaceChildren(); shown = ""; drawKeys(); } else void type(one); }; } else {
      const word = review || one.name === "q" ? words[one.name] : one.name === "r" ? "refresh" : undefined;
      button.innerHTML = `<kbd>${one.shown}</kbd>${word ? ` ${word}` : ""}`; button.setAttribute("aria-label", one.say); button.onclick = () => screen.press({ name: one.name, sequence: one.name, ctrl: false, shift: false });
    }
    return button;
  }));
}
screen.changed = () => drawKeys();
/** A suggested line is typed out, then run. */
async function type(line: string) {
  if (busy) return;
  busy = true;
  if (!Demo.still) for (let at = 1; at <= line.length; at += 2) { input.value = line.slice(0, at); await new Promise<void>((done) => { Demo.after(14, done); }); }
  input.value = ""; busy = false;
  await enter(line);
}
$("line").addEventListener("submit", (event) => { event.preventDefault(); const { value } = input; input.value = ""; void enter(value); });
addEventListener("keydown", (event) => {
  if (tui.hidden || event.metaKey || event.altKey || event.key === "Tab") return;
  if ((event.target as HTMLElement).closest("button") && (event.key === "Enter" || event.key === " ")) return;
  const names: Record<string, string> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", Enter: "return", Escape: "escape", Backspace: "backspace" };
  const name = names[event.key] ?? event.key.toLowerCase();
  if (event.key.length > 1 && !names[event.key]) return;
  event.preventDefault();
  const press: KeyEvent = { name, sequence: event.key.length === 1 ? event.key : "", ctrl: event.ctrlKey, shift: event.shiftKey };
  screen.press(press);
});
shell.addEventListener("click", () => { if (!getSelection()?.toString()) input.focus({ preventScroll: true }); });

/* ---------- agents at work in their copies ---------- */
let seen = 0;
function save() { const now = shared.repo.spaces.reduce((sum, one) => sum + shared.repo.changes(one).length, 0); if (now !== seen) { seen = now; drawKeys(); } }
Demo.every(900, () => { if (shared.repo.work()) save(); });

// The story starts after the first two lines, so there is something to review at once.
void (async () => {
  await enter("snapshot init");
  await enter("snapshot spawn ../snake-a --label agent-a");
  while (shared.repo.work()) save();
  Demo.ready();
})();
