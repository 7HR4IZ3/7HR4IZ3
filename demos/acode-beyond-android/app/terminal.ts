/** The terminal tab: Acode's dark terminal theme and its font settings, drawn as text. A hidden text box holds the line being typed. */
// @ts-ignore
import manager from "components/terminal/terminalThemeManager";
import { DEFAULT_TERMINAL_SETTINGS as defaults } from "../project/components/terminal/terminalDefaults.js";
import { disk, base, resolvePath, up } from "./disk";
import { Shell, commands, type Host } from "./shell";
import { runScript } from "./script";
const theme = manager.getTheme ? manager.getTheme("dark") : manager.themes.dark;
const hues = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"]; const hue = (n: number) => n < 8 ? theme[hues[n]] : theme[`bright${hues[n - 8][0].toUpperCase()}${hues[n - 8].slice(1)}`];
const safe = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
/** Turns the colour codes programs print into spans. */
function ansi(text: string) { let style = "", color = "", bold = false; return text.split(/(\x1b\[[\d;]*[A-Za-z])/).map((part) => { const code = part.match(/^\x1b\[([\d;]*)([A-Za-z])$/); if (!code) return part ? style ? `<span style="${style}">${safe(part)}</span>` : safe(part) : ""; if (code[2] === "m") { for (const one of (code[1] || "0").split(";").map(Number)) { if (!one) { color = ""; bold = false; } else if (one === 1) bold = true; else if (one >= 30 && one < 38) color = hue(one - 30); else if (one >= 90 && one < 98) color = hue(one - 82); else if (one === 39) color = ""; } style = (color ? `color:${color};` : "") + (bold ? "font-weight:700" : ""); } return ""; }).join(""); }
export class Terminal {
  dom = document.createElement("div"); screen = document.createElement("div"); log = document.createElement("div"); line = document.createElement("div"); input = document.createElement("textarea");
  shell: Shell; past: string[] = []; at = 0; draft = ""; busy = false; tail = ""; mods = { ctrl: false }; kept: string[] = []; onkey = () => {};
  constructor(host: Pick<Host, "open" | "run" | "quit">) {
    this.dom.className = "terminal-container"; this.screen.className = "xterm scroll"; this.dom.style.background = theme.background; Object.assign(this.screen.style, { color: theme.foreground, fontSize: `${defaults.fontSize}px` }); this.dom.style.setProperty("--cursor", theme.cursor); this.dom.style.setProperty("--cursor-text", theme.cursorAccent); this.dom.style.setProperty("--pick", theme.selectionBackground);
    this.log.className = "log"; this.log.setAttribute("role", "log"); this.line.className = "line"; Object.assign(this.input, { spellcheck: false, autocomplete: "off", rows: 1 }); this.input.setAttribute("autocorrect", "off"); this.input.setAttribute("autocapitalize", "off"); this.input.setAttribute("aria-label", "Terminal"); this.input.enterKeyHint = "go";
    this.screen.append(this.log, this.line, this.input); this.dom.append(this.screen);
    this.shell = new Shell({ ...host, columns: () => this.columns, clear: () => { this.log.textContent = ""; this.tail = ""; }, history: () => this.past, script: runScript });
    this.input.addEventListener("input", () => { if (this.input.value.includes("\n")) { const lines = this.input.value.split("\n"); this.input.value = lines.join("; ").replace(/(; )+$/, ""); this.draw(); if (this.input.value && lines.at(-1) === "") void this.enter(); } this.at = this.past.length; this.draw(); });
    this.input.addEventListener("keydown", (event) => this.key(event)); document.addEventListener("selectionchange", () => { if (document.activeElement === this.input) this.draw(); });
    for (const name of ["focus", "blur"]) this.input.addEventListener(name, () => { this.dom.classList.toggle("focused", name === "focus"); this.draw(); });
    this.screen.addEventListener("click", () => { if (getSelection()?.isCollapsed !== false) this.focus(); }); this.draw();
  }
  get columns() { const probe = document.createElement("span"); probe.textContent = "0".repeat(20); probe.style.position = "absolute"; this.screen.append(probe); const wide = probe.getBoundingClientRect().width / 20; probe.remove(); return wide ? Math.floor((this.screen.clientWidth - 12) / wide) : 50; }
  focus() { this.input.focus({ preventScroll: true }); this.end(); }
  end() { this.screen.scrollTop = this.screen.scrollHeight; }
  /* Acode's prompt (PS1 in init-alpine.sh) */
  get prompt() { return `\x1b[1;32mroot\x1b[0m@localhost \x1b[1;34m${this.shell.place}\x1b[0m ${this.shell.code ? "\x1b[31m" : ""}$\x1b[0m `; }
  write(text: string) { const all = (this.tail + text.replace(/\r\n/g, "\n")).split("\n"); if (this.tail && this.log.lastElementChild) this.log.lastElementChild.remove(); this.tail = all.pop()!; const made = document.createDocumentFragment(); for (const one of [...all, ...(this.tail ? [this.tail] : [])]) { const row = document.createElement("div"); row.innerHTML = ansi(one) || "<br>"; made.append(row); } this.log.append(made); while (this.log.children.length > defaults.scrollback) this.log.firstElementChild!.remove(); this.end(); }
  draw() { const { value, selectionStart: at } = this.input, text = this.busy ? "" : value, spot = this.busy ? 0 : at ?? text.length; this.line.innerHTML = `${this.busy ? "" : ansi(this.prompt)}${safe(text.slice(0, spot))}<b class="cursor">${safe(text[spot] ?? " ")}</b>${safe(text.slice(spot + 1))}`; const keep = this.line.offsetTop; this.input.style.top = `${keep}px`; if (document.activeElement === this.input) this.end(); }
  set(text: string) { this.input.value = text; this.input.setSelectionRange(text.length, text.length); this.draw(); }
  async enter(quiet = false) { const text = this.input.value; if (this.busy) return; this.write(`${this.prompt}${text}\n`); this.input.value = ""; if (text.trim()) { if (this.past.at(-1) !== text) this.past.push(text); this.at = this.past.length; this.busy = true; this.draw(); const out = (more: string) => this.write(more); this.shell.tty = out; try { await this.shell.run(text, out); } catch (error) { out(`sh: ${(error as Error).message}\n`); } this.busy = false; if (this.tail) this.write("\n"); } this.draw(); this.end(); if (!quiet && text.trim()) Demo.did(this.shell.code ? "no" : "yes"); }
  interrupt() { if (this.busy) { this.write("^C\n"); this.shell.stop(); } else { this.write(`${this.prompt}${this.input.value}^C\n`); this.shell.code = 130; this.set(""); } }
  insert(text: string) { this.input.setRangeText(text, this.input.selectionStart, this.input.selectionEnd, "end"); this.draw(); }
  press(code: number) { const { selectionStart: at, value } = this.input; if (code === 9) this.complete(); if (code === 38 || code === 40) this.recall(code === 38 ? -1 : 1); if (code === 37 || code === 39) { const to = Math.max(0, Math.min(value.length, at + (code === 37 ? -1 : 1))); this.input.setSelectionRange(to, to); } if (code === 36) this.input.setSelectionRange(0, 0); if (code === 35) this.input.setSelectionRange(value.length, value.length); if (code === 46) this.input.setRangeText("", at, at + 1, "start"); this.draw(); }
  recall(way: number) { if (!this.past.length) return; if (this.at >= this.past.length) this.draft = this.input.value; this.at = Math.max(0, Math.min(this.past.length, this.at + way)); this.set(this.past[this.at] ?? this.draft); }
  key(event: KeyboardEvent) {
    const ctrl = event.ctrlKey || this.mods.ctrl, key = event.key.toLowerCase(); const done = (fn: () => void) => { event.preventDefault(); fn(); if (this.mods.ctrl) this.onkey(); };
    if (event.key === "Enter" && !event.isComposing) return done(() => void this.enter()); if (event.key === "Tab" && !event.shiftKey && this.input.value) return done(() => this.complete());
    if (key === "arrowup" || key === "arrowdown") return done(() => this.recall(key === "arrowup" ? -1 : 1)); if (!ctrl || event.metaKey) return;
    if (key === "c" && !(getSelection()?.toString() && !this.mods.ctrl)) return done(() => this.interrupt()); if (key === "l") return done(() => { this.log.textContent = ""; this.tail = ""; }); if (key === "u") return done(() => this.set(this.input.value.slice(this.input.selectionStart))); if (key === "a") return done(() => this.press(36)); if (key === "e") return done(() => this.press(35)); if (key === "d" && !this.input.value) return done(() => this.shell.host.quit());
  }
  complete() {
    const { value, selectionStart: at } = this.input, word = value.slice(0, at).match(/[^\s|;&<>]*$/)![0], first = !/\S/.test(value.slice(0, at - word.length).split(/[|;&]/).at(-1)!), cut = word.lastIndexOf("/") + 1, dir = resolvePath(this.shell.cwd, (word.slice(0, cut) || ".").replace(/^~/, this.shell.env.HOME)), names = first && !cut ? commands.map((one) => `${one} `) : disk.list(dir).map((one) => one + (disk.isDir(resolvePath(dir, one)) ? "/" : " "));
    const hits = names.filter((one) => one.startsWith(word.slice(cut)) && (word.slice(cut) || one[0] !== ".")); if (!hits.length) return; let same = hits[0]; for (const one of hits) while (!one.startsWith(same)) same = same.slice(0, -1); if (same.length > word.length - cut) return this.insert(same.slice(word.length - cut)); if (hits.length > 1) { this.write(`${this.prompt}${value}\n${hits.map((one) => one.trim()).join("  ")}\n`); this.draw(); }
  }
}
export { base, up };
