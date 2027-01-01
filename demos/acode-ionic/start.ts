/** Starts Acode's own src/lib/main.js on the phone that phone.ts stands in for. Used by this demo and by acode-plugins. */
import "./phone"; import { App, onbar } from "./phone";
import tag from "./shims/html-tag-js";
import { CACHE, EXTERNAL, disk } from "./disk";
import { back } from "./browser";
import english from "./project/lang/en-us.json";
import spin from "./project/res/tail-spin.svg.txt";
const w = window as any, html = document.documentElement, touch = matchMedia("(pointer: coarse)").matches;
type Start = { folder: string; name: string; files: Record<string, string>; open: string[]; settings?: Record<string, unknown>; expand?: string[] };
export async function start({ folder, name, files, open, settings = {}, expand = [] }: Start) {
  w.ace.config.setLoader((_: string, done: (error: null, module?: unknown) => void) => done(null)); w.ace.config.set("basePath", ""); w.ace.config.setDefaultValue("session", "useWorker", false);
  w.tag = tag; w.strings = english; if (Demo.still) document.body.classList.add("no-animation");
  const tv = Demo.place === "tv", wide = innerWidth > 768;
  for (const [path, text] of Object.entries(files)) disk.put(`${folder}/${path}`, text);
  disk.folder(CACHE); disk.folder(`${EXTERNAL}/plugins`); disk.put("/res/tail-spin.svg", spin);
  /* Acode's own settings file. Only what differs from its defaults is written here: the rest it fills in itself. */
  disk.put(`${EXTERNAL}/settings.json`, JSON.stringify({ quickToolsTriggerMode: touch ? "touch" : "click", quickTools: tv ? 1 : wide ? 1 : 2, lineHeight: tv ? 1.6 : 2, floatingButton: false, textWrap: false, appTheme: "ocean", editorTheme: "ace/theme/dracula", ...settings }));
  Object.assign(w.localStorage, { "quicktools-tutorials": "true", "run-preview": "true", __init_runPreview: "true", storageList: JSON.stringify([{ name: "Internal storage", url: "file:///storage/emulated/0", uuid: "internal-storage" }]), versionCode: "1", sidebarShown: wide ? "1" : "0", folders: JSON.stringify([{ url: folder, opts: { name, listFiles: true, saveState: true, listState: Object.fromEntries([folder, ...expand.map((one) => `${folder}/${one}`)].map((one) => [one, true])) } }]), files: JSON.stringify(open.map((path, i) => ({ id: `f${i}`, filename: path.split("/").pop(), uri: `${folder}/${path}`, render: i === open.length - 1, editable: true, encoding: "UTF-8" }))) });
  const nav = document.createElement("nav"); nav.id = "nav"; nav.setAttribute("aria-label", "Phone"); nav.innerHTML = '<button type="button" aria-label="Back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 5.200v13.600L6 12z"/></svg></button><i aria-hidden="true"></i><b aria-hidden="true"></b>'; html.append(nav);
  nav.querySelector("button")!.onclick = () => { if (!back()) App.tell("backbutton"); };
  onbar((color) => html.style.setProperty("--bar", color));
  addEventListener("keydown", (event) => { const el = event.target as HTMLElement; if ((event.key === "Enter" || event.key === " ") && el.matches?.('[role="button"],[role="tab"],[role="treeitem"],[role="menuitem"]')) { event.preventDefault(); el.click(); } });
  const { initEncodings } = await import("@/utils/encodings"); await initEncodings();
  /* The app's own pictures sit beside its page, not in the phone's storage. */
  const { default: fsOperation } = await import("@/fileSystem"); fsOperation.extend((url: string) => /^\/+(res|js)\//.test(url) || /^blob:/.test(url), (url: string) => ({ exists: async () => url[0] !== "/" || disk.has(url.replace(/^\/+/, "/")), readFile: async (encoding?: string) => (encoding ? disk.text(url.replace(/^\/+/, "/")) : (await fetch(url)).arrayBuffer()) }));
  await import("@/lib/main"); await w.onload(); w.onload = null;
  names();
}
/** Acode's icons carry no names, so a screen reader would say nothing. This gives them the words of its own menus. */
const called: Record<string, string> = { "toggle-sidebar": "Files", "toggle-menu": "Menu", "toggle-edit-menu": "File menu", run: "Run", "go-back": "Back", search: "Search", add: "Add", settings: "Settings", "add-source": "Add", "open-settings": "Settings", "new-project": "New", "add-to-favorites": "Save" };
const icons: Record<string, string> = { cancel: "Close", letters: "", info: "About this", add: "Add", delete: "Delete", clearclose: "Close", keyboard_arrow_left: "Left", keyboard_arrow_right: "Right", keyboard_arrow_up: "Up", keyboard_arrow_down: "Down", keyboard_tab: "Tab", undo: "Undo", redo: "Redo", search: "Search", save: "Save", arrow_back: "Back", arrow_forward: "Next", replace: "Replace", replace_all: "Replace all", settings: "Settings", documents: "Files", extension: "Plugins", expand_more: "More", more_vert: "Menu" };
function names() {
  const look = (el: HTMLElement) => { el.querySelectorAll("textarea:not([aria-label])").forEach((box) => (box as HTMLTextAreaElement).placeholder || box.setAttribute("aria-label", box.classList.contains("ace_text-input") ? "Editor" : "Clipboard")); const say = (one: HTMLElement) => { if (one.hasAttribute("aria-label") || one.closest(".context-menu, .select, .list-item")) return; const action = one.getAttribute("action") ?? one.dataset.action ?? "", id = one.dataset.id, kind = [...one.classList].find((name) => name in icons); const name = one.title || called[action] || one.dataset.letters || (kind && icons[kind]) || (id ?? action).replace(/-/g, " "); if (!name) return; one.setAttribute("aria-label", name); if (one.tagName !== "BUTTON") { one.setAttribute("role", "button"); one.tabIndex = 0; } };
    el.querySelectorAll<HTMLElement>("span.icon[action], span.icon[data-action], button.icon, .apps .icon, .open-file-list .icon.cancel").forEach(say);
    el.querySelectorAll<HTMLElement>(".open-file-list > .tile").forEach((tab) => { tab.setAttribute("role", "tab"); tab.tabIndex = 0; tab.setAttribute("aria-selected", String(tab.classList.contains("active"))); });
    el.querySelectorAll<HTMLElement>(".tile[data-type]").forEach((row) => { row.setAttribute("role", "treeitem"); row.tabIndex = 0; }); el.querySelectorAll<HTMLElement>(".context-menu li").forEach((row) => { row.setAttribute("role", "menuitem"); row.tabIndex = 0; }); el.querySelectorAll<HTMLElement>(".list-item, #plugin-list .list-item, .select li").forEach((row) => { if (row.getAttribute("role")) return; row.setAttribute("role", "button"); row.tabIndex = 0; }); };
  let due = false; const again = () => { if (due) return; due = true; setTimeout(() => { due = false; look(document.body); }, 60); }; new MutationObserver(again).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] }); look(document.body);
}
