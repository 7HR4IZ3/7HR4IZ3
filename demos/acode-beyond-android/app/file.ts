/** Tabs and panes: the part of Acode's editorFile.js and editorManager.js that this demo needs, with the same markup. */
// @ts-ignore
import tile from "components/tile";
// @ts-ignore
import confirm from "dialogs/confirm";
// @ts-ignore
import helpers from "utils/helpers";
import { modeFor } from "../shims/utils-helpers";
import { disk, up } from "./disk";
import { Editor, session, type Session } from "./editor";
import type { Terminal } from "./terminal";
type Options = { id?: string; type?: "editor" | "page" | "terminal"; uri?: string; content?: HTMLElement; tabIcon?: string; hideQuickTools?: boolean; terminal?: Terminal; render?: boolean };
type Pane = { el: HTMLElement; tabs: HTMLElement; content: HTMLElement; file: EditorFile | null };
const el = (type: string, className: string, attrs: Record<string, unknown> = {}) => tag(type, { className, ...attrs }) as HTMLElement;
const ears: Record<string, ((value?: unknown) => void)[]> = {};
export const manager = {
  files: [] as EditorFile[], activeFile: null as EditorFile | null, editor: new Editor(), panes: [] as Pane[], root: el("div", "editor-pane-root"), container: el("div", "editor-container"), header: null as any, onupdate: () => {}, empty: () => {},
  on(names: string | string[], fn: (value?: unknown) => void) { for (const name of [names].flat()) (ears[name] ??= []).push(fn); }, emit(name: string, value?: unknown) { ears[name]?.forEach((fn) => fn(value)); },
  get split() { return innerWidth > 750; },
  pane(file: EditorFile) { return manager.split && file.type === "terminal" ? manager.panes[1] : manager.panes[0]; },
  /** One pane on a phone; files and terminal side by side when there is room, as Acode's split panes. */
  layout() {
    const many = manager.split; if (manager.panes.length === (many ? 2 : 1)) return; const make = (): Pane => { const pane = { el: el("section", "editor-pane"), tabs: el("ul", "open-file-list editor-pane-tabs", { "attr-role": "tablist" }), content: el("div", "editor-pane-content"), file: null }; pane.el.append(pane.tabs, pane.content); pane.el.addEventListener("focusin", () => { const { file } = pane; if (file && manager.activeFile !== file) { manager.activeFile = file; manager.fresh(); } }); return pane; };
    manager.panes = many ? [make(), make()] : [make()]; manager.root.classList.toggle("multi-pane", many); if (many) { const wrap = el("div", "editor-pane-split active-path", { dataset: { direction: "horizontal" } }); wrap.append(manager.panes[0].el, el("div", "editor-pane-split-handle", { dataset: { direction: "horizontal" } }), manager.panes[1].el); manager.root.replaceChildren(wrap); } else manager.root.replaceChildren(manager.panes[0].el);
    manager.container.append(manager.editor.dom); manager.panes[0].content.append(manager.container); const active = manager.activeFile; for (const file of manager.files) manager.pane(file).tabs.append(file.tab); if (many) { for (const pane of manager.panes) { const file = manager.files.find((one) => manager.pane(one) === pane && one !== active); if (file) manager.show(file, pane); } } if (active) { manager.activeFile = null; active.makeActive(); } },
  show(file: EditorFile, pane = manager.pane(file)) { for (const other of manager.files) if (manager.pane(other) === pane && other !== file) { other.tab.classList.remove("active"); other.tab.setAttribute("aria-selected", "false"); other.content?.remove(); } pane.file = file; file.tab.classList.add("active"); file.tab.setAttribute("aria-selected", "true"); if (pane === manager.panes[0]) manager.container.style.display = file.type === "editor" ? "block" : "none"; if (file.content) pane.content.append(file.content); if (file.session) manager.editor.open(file.session); file.terminal?.draw(); file.terminal?.end(); },
  fresh() { const file = manager.activeFile; for (const pane of manager.panes) pane.el.classList.toggle("active", !!file && manager.pane(file) === pane); if (file) { manager.header.text = file.name; manager.header.subText = file.subtitle; } manager.onupdate(); manager.emit("switch-file"); },
  getFile(uri: string) { return manager.files.find((file) => file.uri === uri); },
};
export default class EditorFile {
  id: string; type: "editor" | "page" | "terminal"; uri?: string; name: string; tab: any; content?: HTMLElement; session?: Session; terminal?: Terminal; saved: string | null = null; hideQuickTools: boolean; title = () => ""; wasFocused = false;
  constructor(name: string, options: Options = {}) {
    this.name = name; this.id = options.id ?? options.uri ?? name; this.type = options.type ?? "editor"; this.uri = options.uri; this.terminal = options.terminal; this.hideQuickTools = !!options.hideQuickTools;
    if (this.type === "editor") { this.saved = this.uri ? disk.read(this.uri) : null; this.session = session(this.saved ?? "", modeFor(name)); }
    if (options.content) { this.content = el("div", "tab-page-container"); const inner = el("div", "tab-page-content"); inner.append(options.content); this.content.append(inner); if (this.id === "welcome-tab") trim(options.content); }
    const icon = options.tabIcon ?? helpers.getIconForFile(name);
    this.tab = tile({ text: name, lead: tag("span", { className: icon, style: { paddingRight: "5px" } }), tail: tag("span", { className: "icon cancel", dataset: { action: "close-file" }, "attr-role": "button", "attr-aria-label": `Close ${name}` }) });
    Object.assign(this.tab, { tabIndex: 0, title: name }); this.tab.setAttribute("role", "tab"); this.tab.addEventListener("click", (event: MouseEvent) => { if ((event.target as HTMLElement).dataset.action === "close-file") void this.remove(); else this.makeActive(true); }); this.tab.addEventListener("keydown", (event: KeyboardEvent) => { if (event.key === "Delete") { event.preventDefault(); void this.remove(); } });
    manager.files.push(this); manager.pane(this).tabs.append(this.tab); this.mark(); if (options.render ?? true) this.makeActive();
  }
  get focused() { return this.type === "editor" && manager.editor.hasFocus; }
  get isUnsaved() { return !!this.session && this.session.text !== this.saved; }
  get subtitle() { const text = this.title() || (this.uri ? up(this.uri) : ""); return text.length > 30 ? `...${text.slice(-27)}` : text; }
  setCustomTitle(fn: () => string) { this.title = fn; if (manager.activeFile === this) manager.fresh(); }
  makeActive(touch = false) { const before = manager.activeFile; if (before === this && manager.pane(this).file === this) { if (touch) this.terminal?.focus(); return; } manager.activeFile = this; manager.show(this); manager.fresh(); this.tab.scrollIntoView({ block: "nearest", inline: "nearest" }); if (touch && (this.terminal || !matchMedia("(pointer: coarse)").matches)) (this.terminal ?? (this.session && manager.editor))?.focus(); }
  mark() { this.tab.classList.toggle("notice", this.isUnsaved); }
  save() { if (!this.session || !this.uri) return; this.saved = this.session.text; disk.write(this.uri, this.session.text); this.mark(); manager.emit("save-file"); }
  /** Something else changed the file on the disk. */
  reload() { if (!this.uri || !this.session) return; const text = disk.read(this.uri); if (text === this.saved) return; const clean = !this.isUnsaved; this.saved = text; if (clean && text !== null) { const now = this.session; now.undo.push({ text: now.text, from: now.from, to: now.to }); now.text = text; now.from = Math.min(now.from, text.length); now.to = now.from; if (manager.panes[0]?.file === this) manager.editor.open(now); } this.mark(); manager.emit("file-content-changed"); }
  async remove(force = false) { if (!force && this.isUnsaved && !(await confirm(strings.warning.toUpperCase(), strings["unsaved file"]))) return; const at = manager.files.indexOf(this); if (at < 0) return; const pane = manager.pane(this), held = pane.file === this, active = manager.activeFile === this; manager.files.splice(at, 1); this.tab.remove(); this.content?.remove(); if (held) pane.file = null; if (!manager.files.length) { manager.activeFile = null; manager.empty(); return; } const beside = manager.files.filter((one) => manager.pane(one) === pane), next = beside[Math.min(at, beside.length - 1)]; if (held && next) manager.show(next); if (active) { manager.activeFile = null; (next ?? manager.files[0]).makeActive(); } manager.emit("remove-file"); if (!next && pane === manager.panes[0]) manager.container.style.display = "none"; }
}
/* The welcome page's rows for things that aren't in this demo. */
function trim(page: HTMLElement) { const keep = ["new file", "open file", "open folder", "terminal", "command palette", "change theme"].map((name) => strings[name]); for (const row of page.getAll(".action-row") as HTMLElement[]) if (!keep.includes(row.querySelector(".action-label")!.textContent!)) row.remove(); else { row.tabIndex = 0; row.setAttribute("role", "button"); } for (const part of page.getAll(".welcome-section") as HTMLElement[]) if (!part.querySelector(".action-row")) part.remove(); }
