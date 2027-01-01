/** The page under edit. VvvebJs keeps it in an iframe and reaches inside, which a locked frame forbids, so here it is a shadow tree that answers to the same names. */
import { pages } from "./site.ts";

const names = ["html", "head", "body"] as const;

export function frame(className: string) {
  const host = document.createElement("div") as Any;
  host.className = `page-frame ${className}`;
  const root = host.attachShadow({ mode: "open" }) as Any;
  const [html, head, body] = names.map((name) => document.createElement(name));
  html.append(head, body);
  root.append(html);

  const at = (name: string) => ({ get: () => html.querySelector(`:scope > ${name}`), configurable: true });
  Object.defineProperties(root, {
    documentElement: { value: html }, head: at("head"), body: at("body"), doctype: { value: { name: "html", publicId: "", systemId: "" } },
    scrollTop: { get: () => html.scrollTop }, scrollLeft: { get: () => html.scrollLeft },
    createTextNode: { value: (text: string) => document.createTextNode(text) }, createRange: { value: () => document.createRange() },
    execCommand: { value: (...given: [string]) => document.execCommand(...given) },
  });
  const inner = { document: root, getSelection: () => (root.getSelection ? root.getSelection() : document.getSelection()) };

  let source = "";
  Object.defineProperties(host, {
    contentDocument: { value: root }, contentWindow: { value: inner },
    src: { get: () => source, set: (next: string) => { source = next; fill(pages[next] ?? pages.blank); } },
    /** A pointer's place, counted from the corner of the page. */
    point: { value: (event: MouseEvent) => { const box = host.getBoundingClientRect(); return { x: event.clientX - box.left, y: event.clientY - box.top }; } },
  });

  function fill(text: string) {
    const made = new DOMParser().parseFromString(text, "text/html");
    for (const { name, value } of made.documentElement.attributes) html.setAttribute(name, value);
    root.head.innerHTML = made.head.innerHTML;
    root.body.innerHTML = made.body.innerHTML;
    for (const { name, value } of made.body.attributes) root.body.setAttribute(name, value);
    const sheets = [...root.head.querySelectorAll("link[rel=stylesheet]")] as HTMLLinkElement[];
    Promise.all(sheets.map((sheet) => new Promise((done) => { sheet.onload = sheet.onerror = done; }))).then(() => host.dispatchEvent(new Event("load")));
  }

  html.addEventListener("scroll", () => host.dispatchEvent(new Event("scroll")), { passive: true });
  new ResizeObserver(() => host.dispatchEvent(new Event("resize"))).observe(host);
  /** Links and forms on the page lead nowhere, in the editor and in the preview. */
  root.addEventListener("click", (event: MouseEvent) => { if ((event.target as Element).closest("a")) event.preventDefault(); });
  root.addEventListener("submit", (event: Event) => event.preventDefault());
  Demo.on("rest", () => html.toggleAttribute("data-rest", true));
  Demo.on("wake", () => html.toggleAttribute("data-rest", false));
  return host;
}
