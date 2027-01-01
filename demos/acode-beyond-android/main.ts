import "./shims/first";
import settings from "lib/settings";
// @ts-ignore
import tile from "components/tile"; import Contextmenu from "components/contextmenu"; import Sidebar from "components/sidebar"; import collapsableList from "components/collapsableList"; import FileTree from "components/fileTree"; import quickTools from "components/quickTools"; import palette from "components/palette"; import toast from "components/toast"; import prompt from "dialogs/prompt"; import themes from "theme/list"; import appThemes from "./project/theme/preInstalled.js"; import quickToolsInit from "./project/handlers/quickToolsInit.js"; import changeTheme from "./project/palettes/changeTheme.js"; import openWelcomeTab from "./project/pages/welcome/welcome.js";
import mainMenu from "./project/views/menu.hbs" with { type: "text" }; import fileMenu from "./project/views/file-menu.hbs" with { type: "text" };
import EditorFile, { manager } from "./app/file";
import { PROJECT, base, disk, up } from "./app/disk";
import { search, setHeight } from "./app/keys";
import { preview } from "./app/preview";
import { Terminal } from "./app/terminal";
import filesAppOf from "./app/sidebar";

const at = (id: string) => document.getElementById(id)!;
window.app = at("app"); window.root = at("root"); window.editorManager = manager; window.toast = toast; document.documentElement.classList.add("ios"); document.body.classList.add("ios"); if (Demo.still) document.body.classList.add("no-animation");
(window.root as any).appendOuter = window.root.append; if (innerWidth > 750) (localStorage as any).sidebarShown = 1;

/* ---- The header, as in src/main.js ---- */
const button = (className: string, label: string, attrs = {}) => tag("span", { className: `icon ${className}`, tabIndex: 0, "attr-role": "button", "attr-aria-label": label, ...attrs }) as HTMLElement;
const $nav = button("menu", strings.files ?? "Files", { "attr-action": "toggle-sidebar" }), $more = button("more_vert", "Menu", { "attr-action": "toggle-menu" }), $edit = button("edit", "File menu", { "attr-action": "toggle-edit-menu", style: { fontSize: "1.2em" } }), $run = button("play_arrow", "Run", { "attr-action": "run", style: { fontSize: "1.2em" }, onclick: () => window.acode.exec("run") });
const $header = tile({ type: "header", text: "Acode", lead: $nav, tail: $more }), $main = tag("main"); manager.header = $header; $header.subText = "";
const sidebar: any = Sidebar({ container: $main, toggler: $nav });
/** The little of mustache that Acode's two menus use. */
const fill = (text: string, values: Record<string, unknown>): string => text.replace(/\{\{([#^])([^}]+)\}\}([\s\S]*?)\{\{\/\2\}\}/g, (_, kind, name, body) => (!!values[name] === (kind === "#") ? fill(body, values) : "")).replace(/\{\{([^}]+)\}\}/g, (_, name) => String(values[name] ?? name));
function menu(source: string, toggler: HTMLElement, keep: string[], values: () => Record<string, unknown>) {
  const el: any = Contextmenu({ top: "6px", toggler, transformOrigin: "top right", innerHTML: () => { const box = document.createElement("ul"); box.innerHTML = fill(source, { ...strings, ...values() }); for (const row of [...box.querySelectorAll("li")]) if (!keep.includes(row.getAttribute("action")!)) row.remove(); for (const rule of [...box.querySelectorAll("hr")]) if (!rule.previousElementSibling || !rule.nextElementSibling || rule.nextElementSibling.tagName === "HR") rule.remove(); return box.innerHTML; } });
  if (toggler === $more) el.style.right = "6px"; el.addEventListener("click", (event: MouseEvent) => { const action = (event.target as HTMLElement).getAttribute("action"); if (!action) return; el.hide(); window.acode.exec(action); }); el.addEventListener("keydown", (event: KeyboardEvent) => { const row = event.target as HTMLElement, rows = el.getAll("li"); if (event.key === "Escape") { event.preventDefault(); el.hide(); toggler.focus(); } if (/^Arrow(Up|Down)$/.test(event.key)) { event.preventDefault(); rows[(rows.indexOf(row) + (event.key === "ArrowUp" ? -1 : 1) + rows.length) % rows.length]?.focus(); } }); el.setAttribute("role", "menu"); return el;
}
menu(mainMenu, $more, ["new-file", "save", "close-current-tab", "find-file", "new-terminal"], () => ({ can_save_file: !!manager.activeFile?.isUnsaved }));
menu(fileMenu, $edit, ["rename", "close-other-tabs", "find", "goto", "select-all"], () => ({ is_editor: true, file_on_disk: true, file_id: "", close_other_tabs_text: strings["close other tabs"] || "Close Others" }));
manager.onupdate = () => { const file = manager.activeFile, editor = file?.type === "editor"; if (editor) { $header.insertBefore($edit, $header.lastChild); $header.insertBefore($run, $header.lastChild); } else { $edit.remove(); $run.remove(); } setHeight(file?.hideQuickTools ? 0 : settings.value.quickTools); };
manager.empty = () => { if (!manager.files.length) openWelcomeTab(); };

/* ---- Commands ---- */
let shells = 0;
const open = (path: string) => { const file = manager.getFile(path); if (file) return file.makeActive(); if (disk.read(path) !== null) new EditorFile(base(path), { uri: path }); };
function terminal(say = true) { const name = `Terminal ${++shells}`; let file: EditorFile; const screen = new Terminal({ open: (path) => (disk.isDir(path) ? sidebar.activated || sidebar.show() : open(path)), run: () => run(), quit: () => void file.remove(true) }); file = new EditorFile(name, { type: "terminal", id: name, tabIcon: "icon square-terminal", content: screen.dom, terminal: screen, render: say }); file.setCustomTitle(() => `PID: ${400 + Number(name.slice(9)) * 12}`); return screen; }
const page = () => disk.has(`${PROJECT}/index.html`) || manager.getFile(`${PROJECT}/index.html`) ? `${PROJECT}/index.html` : null;
/* As in Acode: any file of a folder that has an index.html runs that page. */
function run() { const file = manager.activeFile, own = file?.name.endsWith(".html") ? file.uri! : null, path = own ?? page(); if (path) preview(path); else Demo.did("no"); }
const commands: Record<string, [string, string, () => void]> = {
  run: ["Run", "", run], saveFile: [strings.save, "Ctrl-S", () => { const file = manager.activeFile; if (!file?.session) return; file.save(); toast(strings["file saved"], 1200); }],
  newFile: [strings["new file"], "Ctrl-N", async () => { const name: string | null = await prompt(strings["enter file name"], "untitled.txt", "filename", { match: /^((?![:<>"\\|?*]).)+$/, required: true, capitalize: false }); if (!name) return; const path = `${PROJECT}/${name.replace(/^\/+/, "")}`; if (disk.has(path) || manager.getFile(path)) return open(path); new EditorFile(base(path), { uri: path }); manager.editor.focus(); }],
  openFile: [strings["find file"], "Ctrl-P", () => palette(async (_: unknown, query = "") => disk.under(PROJECT).filter((path) => !disk.isDir(path) && path.slice(PROJECT.length).toLowerCase().includes(query.toLowerCase())).map((path) => ({ value: path, text: `<div style="display: flex; flex-direction: column;"><strong style="font-size: 1rem;">${base(path)}</strong><span style="font-size: 0.8rem; opacity: 0.8;">${up(path)}</span></div>` })), (path: string) => path && open(path), strings["type filename"], () => {}, { dynamic: true })],
  find: [strings.search, "Ctrl-F", () => search(true)], openTerminal: [strings.terminal, "Ctrl-`", () => terminal().focus()],
  closeCurrentTab: [strings["close file"], "Ctrl-Q", () => void manager.activeFile?.remove()], toggleSidebar: [strings["open folder"], "Ctrl-B", () => sidebar.toggle()],
  changeTheme: [strings["change theme"], "", () => changeTheme("app")], selectall: [strings["select all"], "", () => { manager.editor.focus(); manager.editor.select(0, manager.editor.current.text.length); }],
  gotoLine: [strings.goto, "Ctrl-G", async () => { const line = await prompt(strings["enter line number"] ?? strings.goto, "", "number", { placeholder: "1" }); if (line) { const { editor } = manager; editor.select(editor.index(Number(line) - 1, 0)); editor.focus(); } }],
  rename: [strings.rename, "F2", async () => { const file = manager.activeFile; if (!file?.uri) return; const name: string | null = await prompt(strings.rename, file.name, "filename", { required: true, capitalize: false }); if (!name || name === file.name) return; const next = `${up(file.uri)}/${name}`; if (disk.has(next)) return Demo.did("no"); const text = file.session!.text; const old = file.uri; void file.remove(true); disk.write(next, text); disk.remove(old); open(next); }],
  closeOthers: [strings["close other tabs"] ?? "Close Others", "", () => { const keep = manager.activeFile; [...manager.files].filter((file) => file !== keep && !file.isUnsaved).forEach((file) => void file.remove()); }],
  openCommandPalette: [strings["command palette"], "Ctrl-Shift-P", () => palette(() => Object.entries(commands).filter(([name]) => name !== "openCommandPalette").map(([value, [text, key]]) => ({ value, text: `<span>${text}</span><small>${key}</small>` })), (name: string) => { setTimeout(() => commands[name]?.[2](), 0); }, strings["type command"], () => {})],
};
const names: Record<string, string> = { "new-file": "newFile", save: "saveFile", "close-current-tab": "closeCurrentTab", "find-file": "openFile", "open-file": "openFile", "new-terminal": "openTerminal", "open-folder": "toggleSidebar", "command-palette": "openCommandPalette", "change-app-theme": "changeTheme", "select-all": "selectall", goto: "gotoLine", "close-other-tabs": "closeOthers" };
window.acode = { exec: (name) => void commands[names[name] ?? name]?.[2]() };
addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase(), hit = event.ctrlKey || event.metaKey ? Object.values(commands).find(([, one]) => { const parts = one.toLowerCase().split("-"); return parts.length > 1 && parts.at(-1) === key && parts.includes("shift") === event.shiftKey; }) : event.key === "F2" ? commands.rename : undefined;
  if (hit && !(manager.activeFile?.terminal && /^[a-z]$/.test(key) && event.ctrlKey && !event.shiftKey && !/^[sp]$/.test(key)) && !at("device").querySelector(".safari")) { event.preventDefault(); hit[2](); return; }
  const el = event.target as HTMLElement; if ((event.key === "Enter" || event.key === " ") && el.matches('[role="button"],[role="tab"],[role="treeitem"],.context-menu li')) { event.preventDefault(); el.click(); }
});

/* ---- Put together ---- */
appThemes.splice(appThemes.findIndex((theme: any) => theme.id === "custom"), 1); themes.init(); manager.editor.setTheme(settings.value.editorTheme);
$main.append(manager.root); window.root.append($header, $main); manager.layout();
manager.editor.onchange = () => { manager.panes[0].file?.mark(); manager.emit("file-content-changed"); }; manager.editor.onmove = () => manager.emit("editor-state-changed"); manager.editor.oncommand = () => { search(false); return true; };
quickToolsInit(); quickTools.$footer.setAttribute("role", "toolbar"); quickTools.$footer.setAttribute("aria-label", "Quick tools"); Object.assign(quickTools.$input, { tabIndex: -1, ariaHidden: "true", title: "Keys" }); quickTools.$footer.addEventListener("mousedown", (event: Event) => { if (!(event.target instanceof HTMLInputElement)) event.preventDefault(); });
const tree = filesAppOf(sidebar, { collapsableList, FileTree, open });
disk.on((path) => { for (const file of manager.files) if (file.uri && (file.uri === path || file.uri.startsWith(`${path}/`))) file.reload(); tree(path); });
for (const name of ["index.html", "style.css", "app.js"]) new EditorFile(name, { uri: `${PROJECT}/${name}`, render: false });
const shell = terminal(false); shell.past.push("cd ~/moonrise", "ls"); void (async () => { for (const line of ["cd ~/moonrise", "ls"]) { shell.input.value = line; await shell.enter(true); } shell.at = shell.past.length; })();
const first = manager.files[0]; const text = first.session!.text, caret = text.indexOf("</h1>"); Object.assign(first.session!, { from: caret, to: caret }); first.makeActive(); if (manager.split) { manager.show(manager.files[3]); first.makeActive(); }
/* A tab is 30px tall, so on touch the strip just above it counts too. */
$header.addEventListener("click", (event: MouseEvent) => { const box = $header.getBoundingClientRect(); if (!matchMedia("(pointer: coarse)").matches || event.target !== $header && !(event.target as HTMLElement).classList.contains("text") || event.clientY < box.bottom - 10) return; (document.elementFromPoint(event.clientX, box.bottom + 8)?.closest("li.tile") as HTMLElement | null)?.click(); });
addEventListener("resize", () => manager.layout());
const clock = () => { at("time").textContent = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/ .*/, ""); }; clock(); Demo.every(20000, clock);
void document.fonts.load('12px "Roboto Mono"').then(() => { manager.editor.measure(); manager.editor.reveal(); manager.editor.scroller.scrollLeft = 0; shell.draw(); Demo.ready(); });
