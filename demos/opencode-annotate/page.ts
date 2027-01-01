import { init } from "./project/client/index";
import { PageSocket } from "./relay";
/** Runs inside the made-up web page: the project's own client, switched on, with the first comment already begun. */
export function runPage() {
  const memory = new Map<string, string>();
  const store = { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => { memory.set(key, value); }, removeItem: (key: string) => { memory.delete(key); } };
  Object.defineProperty(window, "sessionStorage", { value: store, configurable: true });
  Object.defineProperty(window, "WebSocket", { value: PageSocket, configurable: true });
  /* the client puts the caret in its comment box; until someone is here that would take it from the site around us */
  const focus = HTMLElement.prototype.focus; let here = false;
  HTMLElement.prototype.focus = function (options) { if (here) focus.call(this, options); };
  for (const name of ["pointerdown", "keydown"]) addEventListener(name, () => { here = true; }, { capture: true });

  const start = (session: string, first?: { on: string; say: string }) => {
    const scope = `${location.origin && location.origin !== "null" ? location.origin : "file://"}${location.pathname}`;
    if (first) store.setItem(`opencode-annotate:mode:${session}:${scope}`, "steer");
    init({ session, server: "ws://localhost:10300", captureScreenshots: true, hotkeys: true });
    document.querySelector("[data-annotate-orb-btn]")!.setAttribute("aria-label", "Annotations");
    document.querySelector("[data-annotate-orb-btn]")!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    const target = first && document.querySelector(first.on);
    if (!target) return;
    target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    setTimeout(() => { const box = document.querySelector<HTMLTextAreaElement>(".ac-popup-textarea"); if (box) box.value = first.say; parent.postMessage({ shown: true }, "*"); }, 30);
  };
  addEventListener("message", ({ data, source }) => {
    if (source !== parent || !data) return;
    if (data.start) start(data.start, data.first);
    if (data.files) {
      const root = document.documentElement;
      if (!data.still) { root.classList.add("hmr"); setTimeout(() => root.classList.remove("hmr"), 600); }
      document.querySelector("#css")!.textContent = data.files["styles.css"];
      const next = new DOMParser().parseFromString(data.files["index.html"], "text/html").body;
      const now = [...document.body.children].filter((one) => one.matches("header, main"));
      [...next.children].forEach((one) => { const old = now.find((other) => other.tagName === one.tagName); if (old) same(old, one); else document.body.prepend(document.adoptNode(one)); });
      now.filter((one) => ![...next.children].some((other) => other.tagName === one.tagName)).forEach((one) => one.remove());
      document.querySelectorAll("[data-annotate-selected-highlight]").forEach((one) => one.remove());
      setTimeout(() => dispatchEvent(new Event("scroll")), data.still ? 0 : 400);
    }
  });
  addEventListener("keydown", (event) => { if (event.key === "Escape" && !document.querySelector("[data-annotate-popup]")) parent.postMessage({ leave: true }, "*"); }, { capture: true });
  parent.postMessage({ page: true }, "*");
}
/** Hot reload: only what differs is touched, so a badge keeps its element. */
function same(old: Element, next: Element) {
  if (old.outerHTML === next.outerHTML) return;
  if (old.children.length !== next.children.length) {
    const gone = [...old.children].findIndex((one, at) => one.outerHTML !== next.children[at]?.outerHTML);
    if (old.children.length === next.children.length + 1 && gone >= 0) { old.children[gone].remove(); if (old.children.length) { [...old.children].forEach((one, at) => same(one, next.children[at])); return; } }
    old.replaceWith(document.importNode(next, true)); return;
  }
  if (!old.children.length) { old.textContent = next.textContent; return; }
  [...old.children].forEach((one, at) => same(one, next.children[at]));
}
