import "./globals.ts";
import { ask, drawer } from "./host.ts";
import VvvebJS, { BuilderPage, Folder, StorageHandler } from "./project/index.js";
import { ClipboardPlugin, SearchBarPlugin } from "./project/plugins/plugin-utils.js";
import { Bootstrap5Plugin } from "./project/plugins/plugin-bootstrap5.js";
import { touch } from "./touch.ts";

/** Runs after the project's own components are in. Leaves out tiles that have no picture or that only make sense inside another element. */
const tidy = { init(builder: Any) {
  for (const group of Object.keys(builder.ComponentsGroup)) builder.ComponentsGroup[group] = builder.ComponentsGroup[group].filter((type: string) => { const one = builder.Components.get(type); return one?.image && one.html && !/\/(body|list|video|audio|br|grid_column|flex|pagination|table_.*)$/.test(type); });
} };

const builder = new VvvebJS({ storage: new StorageHandler(), plugins: [new ClipboardPlugin(), new SearchBarPlugin(), new Bootstrap5Plugin()], components: [], blocks: [], sections: [] });
builder.config.plugins.push({ init: () => builder.config.components.push(tidy) });
builder.imgBaseUrl = builder.baseUrl = "";
builder.dragIcon = "icon";

const { Builder, FileManager: files, Undo, Gui } = builder;
files.addPages(new BuilderPage("index.html", { contentUrl: "index.html" }), new BuilderPage("care.html", { contentUrl: "care.html" }), new Folder("journal", [new BuilderPage("pots.html", { contentUrl: "journal/pots.html" })]));
builder.mount("#root");

/** The text bar's B, I and U are drawings that were made as plain elements. Read again as markup, they show. */
for (const sign of document.querySelectorAll("#wysiwyg-editor svg")) sign.outerHTML = sign.outerHTML;
for (const twin of ["Bold", "Italic", "Underline"]) { const [first, ...more] = document.querySelectorAll(`#wysiwyg-editor #${twin.toLowerCase()}-btn`); first.setAttribute("aria-label", twin); first.setAttribute("title", twin); for (const one of more) one.remove(); }
document.querySelector("#blocks")!.classList.remove("show", "active");
/** The list of the page's own sections, kept up with the page. */
const sections = () => { if (document.querySelector("#sections-list.active")) builder.SectionList.loadSections(); };
document.addEventListener("click", (event) => { if ((event.target as Element).closest("[href='#sections-list'], #sections-tab, #undo-btn, #redo-btn")) queueMicrotask(sections); });

/** Saving has no server to go to, so it opens the builder's own export. What a locked frame can't do is left out. */
document.querySelector<HTMLElement>("#save-btn")!.dataset.vvvebAction = "save";
for (const gone of ["#fullscreen-btn", "#download-btn", ".btn-preview-url", ".component-configuration-tab", "#toggleEditorJsExecute"]) document.querySelector(gone)?.remove();
for (const [which, name] of Object.entries({ ".btn-dark-mode": "Light or dark", "#configuration-tab": "Configuration", ".expand button:first-child": "Expand all", ".clear-backspace": "Clear search" })) $(which).attr({ title: name, "aria-label": name });
$("#textarea-modal textarea, #vvveb-code-editor textarea").attr({ "aria-label": "Page code", spellcheck: "false" });

/** A tile that is clicked, tapped or chosen with Enter goes in after the selected element. Dragging puts it anywhere. */
const kinds: Record<string, string> = { component: "Components", block: "Blocks", section: "Sections" };
function add(tile: HTMLElement) {
  const made = builder[kinds[tile.dataset.dragType!]].get(tile.dataset.type), picked = Builder.selectedEl?.get(0) as Element | undefined;
  const near = picked?.isConnected && !/^(HTML|HEAD|BODY)$/.test(picked.tagName) ? picked : Builder.frameBody.children().last().get(0);
  const node = $(made.html.node ?? made.html).clone();
  if (near) $(near).after(node); else Builder.frameBody.append(node);
  const one = node.get(0) as HTMLElement;
  Undo.addMutation({ type: "childList", target: one.parentNode, addedNodes: [one], nextSibling: one.nextSibling });
  Builder.selectNode(one); Builder.loadNodeComponent(one);
  drawer(document.querySelector("#left-sidebar"), false);
}
document.addEventListener("click", (event) => { const tile = (event.target as Element).closest<HTMLElement>("#left-panel li[data-drag-type]"); if (tile) { event.preventDefault(); add(tile); } });

document.addEventListener("click", (event) => { const row = (event.target as Element).closest("#sections-new-tab li[data-type]"); if (!row) return; if (!(event.target as Element).closest(".add-section-btn")) $(row).find(".add-section-btn").trigger("click"); drawer(document.querySelector("#left-sidebar"), false); });
/** Words being edited are kept before anything else happens to the page. */
document.addEventListener("click", (event) => { if (builder.WysiwygEditor.isActive && (event.target as Element).closest("#left-panel li, #save-btn, #preview-btn, #code-editor-btn, .breadcrumb")) { const words = Builder.texteditEl.get(0); Builder.selectNode(words.parentElement); Builder.selectNode(words); } }, true);

/** What the host of the builder does when a page is renamed, copied or deleted. */
const owner = (id: string, list: Any[] = files.$pages): Any[] | undefined => (list.some((one) => one.$pageID === id) ? list : list.map((one) => one.children && owner(id, one.children)).find(Boolean));
builder.on("files:rename", (_: unknown, { page, newName, duplicate }: Any) => {
  const list = owner(page.file), one = list?.find((each) => each.$pageID === page.file);
  if (!list || !one) return;
  if (duplicate) { const copy = new BuilderPage(newName, { ...one.config }); copy.init(builder); list.splice(list.indexOf(one) + 1, 0, copy); }
  else { one.name = newName; $(`#editormanager li[data-page="${page.file}"] label > span`).text(newName); }
  files.buildFolderList();
});
builder.on("files:delete", (_: unknown, page: Any) => { const list = owner(page.file); list?.splice(list.findIndex((each) => each.$pageID === page.file), 1); $(`#editormanager li[data-page="${page.file}"] .close`).trigger("click"); });
const list = files.buildFolderList.bind(files);
files.buildFolderList = () => { list(); $(`#filemanager li[data-file="${Builder.currentPageID}"]`).addClass("active"); };
files.addPage = async (page: Any) => { page.config.contentUrl ??= "blank"; files.$pages.push(page); page.init(builder); files.buildFolderList(); };

addEventListener("keydown", (event) => {
  if (!(event.ctrlKey || event.metaKey) || event.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((event.target as Element).tagName)) return;
  const key = event.key.toLowerCase();
  if (key === "z" && !builder.WysiwygEditor.isActive) { event.preventDefault(); if (event.shiftKey) Gui.redo(); else Gui.undo(); }
  if (key === "e") { event.preventDefault(); Gui.save(); }
});

const note = Undo.addMutation.bind(Undo);
let told = 0;
Undo.addMutation = (change: Any) => {
  if (change.type === "characterData" && change.oldValue === change.newValue) return;
  note(change);
  const moved = change.type === "move" ? change.target : change.addedNodes?.[0];
  if (moved) Demo.after(30, () => { if (moved.isConnected) moved.scrollIntoView({ block: "nearest" }); });
  if (performance.now() - told > 1500) { told = performance.now(); Demo.did(change.type === "childList" ? "wow" : "yes"); }
};

/** Keeps the selected element's tools on the page: inside its top edge when there is no room above, and never past the left edge. */
const pick = Builder.selectNode.bind(Builder);
const settle = () => {
  const box = document.querySelector("#select-box")!.getBoundingClientRect(), bar = document.querySelector<HTMLElement>("#select-actions")!, edge = Builder.page?.iframe.get(0).getBoundingClientRect();
  if (!edge || !box.width) return;
  const over = box.right - bar.offsetWidth - edge.left, high = box.top - bar.offsetHeight < edge.top;
  Object.assign(bar.style, { right: `${Math.min(-1, over - 2)}px`, top: high ? `${Math.max(0, Math.round(edge.top - box.top))}px` : "", bottom: high ? "auto" : "" });
};
/** The outline under the pointer follows its element when a change moves or removes it. */
const follow = () => {
  const mark = document.querySelector<HTMLElement>("#highlight-box")!, on = Builder.highlightEl?.get(0) as Element | undefined;
  if (mark.style.display !== "block") return;
  if (!on?.isConnected) { mark.style.display = "none"; return; }
  const { top, left, width, height } = on.getBoundingClientRect();
  Object.assign(mark.style, { top: `${top}px`, left: `${left}px`, width: `${width}px`, height: `${height}px` });
};
Builder.selectNode = (node: Any) => { pick(node); settle(); follow(); };

touch(builder);
builder.on("breadcrumb:init", () => { if (!files.currentPage) files.loadPage(files.$pages[0].$pageID); });
let begun = false;
builder.on("builder:iframe.loaded", () => {
  sections();
  Builder.page.iframe.off(".settle").on("scroll.settle resize.settle", settle);
  if (begun) return;
  begun = true;
  $("#components-tab").tab("show");
  Builder.adjustListsHeight();
  const words = Builder.frameBody.find("h1").get(0);
  Builder.selectNode(words); Builder.loadNodeComponent(words);
  Demo.ready();
});
Object.assign(window, { builder, ask });
