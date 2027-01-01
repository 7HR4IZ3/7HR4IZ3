/** The editor itself: Ace in the place of VS Code's Monaco, in VS Code's own colours and with its keys. */
import { base, diff, git } from "./disk";
const w = window as any, ace = w.ace;
ace.define("ace/theme/dark_modern", ["require", "exports", "module"], (_: unknown, exports: any) => { exports.isDark = true; exports.cssClass = "ace-modern"; exports.cssText = ""; });
ace.config.set("basePath", ""); ace.config.setLoader((_: string, done: (error: null) => void) => done(null)); ace.config.setDefaultValue("session", "useWorker", false);
const modes: Record<string, string> = { js: "javascript", json: "json", css: "css", html: "html" };
export const languages: Record<string, string> = { js: "JavaScript", json: "JSON", css: "CSS", html: "HTML", md: "Markdown", sh: "Shell Script" };
const kind = (path: string) => path.split(".").pop()!;
export const language = (path: string) => languages[kind(path)] ?? "Plain Text";
export function session(path: string, text: string) { const made = ace.createEditSession(text, `ace/mode/${modes[kind(path)] ?? "text"}`); made.setOptions({ tabSize: 2, useSoftTabs: true, newLineMode: "unix" }); return made; }
export function create(el: HTMLElement, size: number) {
  ace.require("ace/ext/language_tools"); const editor = ace.edit(el); editor.setOptions({ theme: "ace/theme/dark_modern", fontSize: size, showPrintMargin: false, showFoldWidgets: true, highlightActiveLine: true, displayIndentGuides: true, scrollPastEnd: 0.4, enableBasicAutocompletion: true, enableLiveAutocompletion: true, enableKeyboardAccessibility: true, animatedScroll: !Demo.still, fixedWidthGutter: true, fadeFoldWidgets: true, highlightGutterLine: true });
  const { keyWordCompleter, textCompleter } = ace.require("ace/ext/language_tools"), word = (one: any) => ({ getCompletions: (on: any, text: any, at: any, start: string, done: (error: null, list: any[]) => void) => (/^[a-z_$]/i.test(start) ? one.getCompletions(on, text, at, start, (_: null, list: any[]) => done(null, list.filter((each) => /^[a-z_$]/i.test(each.caption ?? each.value)).map((each) => ({ ...each, meta: each.meta === "local" ? "" : each.meta })))) : done(null, [])) }); editor.completers = [word(keyWordCompleter), word(textCompleter)]; editor.textInput.getElement().setAttribute("aria-label", "Editor"); return editor;
}
/** Coloured bars beside the lines that changed since the last commit. */
export function bars(one: any, path: string) {
  const old = git.was(path), marks = new Map<number, string>(); if (old !== null) { const lines = diff(old, one.getValue()); let gone = 0; lines.forEach((line, i) => { if (line.kind === "-") gone++; else { if (line.kind === "+") { marks.set(line.row, gone ? "changed" : "added"); if (gone) gone--; } else { if (gone && line.row) marks.set(line.row - 1, marks.get(line.row - 1) ?? "cut"); gone = 0; } } void i; }); }
  (one.$bars ?? []).forEach(([row, name]: [number, string]) => one.removeGutterDecoration(row, name)); one.$bars = [...marks].map(([row, name]) => [row, `bar-${name}`]); one.$bars.forEach(([row, name]: [number, string]) => one.addGutterDecoration(row, name));
}
/** The working tree against the last commit, in one column, as VS Code shows it when there is little room. */
export function compare(path: string, now: string) { const lines = diff(git.was(path) ?? "", now), made = session(path, lines.map((one) => one.text).join("\n")), Range = ace.require("ace/range").Range; lines.forEach((one, row) => { if (one.kind !== " ") made.addMarker(new Range(row, 0, row, 1), one.kind === "+" ? "line-added" : "line-cut", "fullLine"); }); let n = 0; const numbers = lines.map((one) => (one.kind === "-" ? "−" : String(++n))); made.gutterRenderer = { getWidth: (_: unknown, last: number, config: any) => String(last).length * config.characterWidth, getText: (_: unknown, row: number) => numbers[row] ?? "" }; made.$first = Math.max(0, lines.findIndex((one) => one.kind !== " ")); return made; }
export { base };
