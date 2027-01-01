import { start } from "./start";
import garden from "./garden";
import { STORAGE } from "./disk";
import { shop } from "./shims/ajax";
/* Acode's plugin server, with nothing on its shelves: plugins have a demo of their own. */
shop.answer = (path) => (path === "status" ? { status: "ok" } : []);
void (async () => {
  await start({ folder: `${STORAGE}/Projects/garden`, name: "garden", files: garden, open: ["index.html", "css/garden.css", "js/garden.js"], expand: ["js", "css"] });
  /* Tab writes a tab in the editor. Escape leaves it, so that the keyboard can go on to the rest of the page. */
  (window as any).editorManager.editor.setOption("enableKeyboardAccessibility", true);
  await document.fonts.load('12px "Roboto Mono"'); Demo.after(620, () => Demo.ready());
})();
