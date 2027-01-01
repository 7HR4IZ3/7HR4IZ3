/** What the quick tools do (src/handlers/quickTools.js), for this demo's editor and terminal. */
import quickTools from "components/quickTools";
import { hideTooltip } from "components/tooltip";
import settings from "lib/settings";
type Name = "ctrl" | "shift" | "alt" | "meta";
const state: Record<Name, boolean> = { ctrl: false, shift: false, alt: false, meta: false }, ears: Record<string, ((on: boolean) => void)[]> = {};
export const key = { on(name: string, fn: (on: boolean) => void) { (ears[name] ??= []).push(fn); }, off() {} };
const turn = (name: Name, on: boolean) => { state[name] = on; ears[name]?.forEach((fn) => fn(on)); const { editor, activeFile } = window.editorManager; Object.assign(editor.mods, state); if (activeFile?.terminal) activeFile.terminal.mods.ctrl = state.ctrl; };
export const release = () => (Object.keys(state) as Name[]).forEach((name) => state[name] && turn(name, false));
export const cancelQuickToolsModifierInput = release;
export function setHeight(rows: number) { const root = window.root, all = [quickTools.$row1, quickTools.$row2].slice(0, rows); quickTools.$footer.content = all; if (rows) root.setAttribute("footer-height", String(rows)); else root.removeAttribute("footer-height"); }
let searching = false;
export function search(on = !searching) {
  const { editor } = window.editorManager; searching = on; hideTooltip(); const rows = [quickTools.$searchRow1, quickTools.$searchRow2], input = quickTools.$searchInput.el, total = () => { quickTools.$searchTotal.el.textContent = String(editor.find.hits.length); quickTools.$searchPos.el.textContent = String(editor.find.at + 1); };
  if (!on) { editor.search(""); setHeight(settings.value.quickTools); editor.focus(); return; }
  quickTools.$footer.content = rows; window.root.setAttribute("footer-height", "2"); quickTools.$searchRow1.classList.add("inline-close"); quickTools.$searchRow1.get('[data-id="search-settings"]')?.remove();
  const box = input; box.oninput = () => { editor.search(box.value); total(); }; box.onkeydown = (event: KeyboardEvent) => { if (event.key === "Enter") { event.preventDefault(); editor.hop(event.shiftKey ? -1 : 1); total(); box.focus(); } if (event.key === "Escape") { event.preventDefault(); search(false); } };
  const { text, from, to } = editor.current; if (from !== to && !text.slice(from, to).includes("\n")) box.value = text.slice(from, to); editor.search(box.value); total(); box.focus({ preventScroll: true }); box.select(); search.count = total;
}
search.count = () => {};
export default function actions(action: string, value?: string) {
  const { editor, activeFile } = window.editorManager, terminal = activeFile?.terminal; if (action in state) { turn(action as Name, !state[action as Name]); (terminal ?? editor).focus(); return; }
  if (action === "search") { if (!terminal) search(); return; } if (action === "toggle") return search(false);
  if (action.startsWith("search-")) { if (action === "search-prev") editor.hop(-1); if (action === "search-next") editor.hop(1); if (action.startsWith("search-replace")) editor.replace(quickTools.$replaceInput.el.value, action.endsWith("all")); search.count(); return; }
  if (terminal) { if (action === "insert") terminal.insert(value!); if (action === "key") terminal.press(Number(value)); terminal.focus(); return; } if (activeFile?.type !== "editor") return;
  if (action === "insert") { const event = new InputEvent("beforeinput", { inputType: "insertText", data: value, cancelable: true }); if (editor.contentDOM.dispatchEvent(event)) editor.edit(editor.current.from, editor.current.to, value!); }
  if (action === "key") editor.press(Number(value));
  if (action === "command") { if (value === "undo" || value === "redo") editor.step(value === "undo"); else if (/^(move|copy)lines/.test(value!)) editor.move(value!.endsWith("up") ? -1 : 1, value!.startsWith("copy")); else window.acode.exec(value!); }
  if (action !== "command" || value !== "openCommandPalette") editor.focus(); if (action !== "key" || !/^(3[3-9]|40)$/.test(value ?? "")) release();
}
