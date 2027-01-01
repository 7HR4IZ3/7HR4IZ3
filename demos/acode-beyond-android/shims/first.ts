/** Runs before any of Acode's modules: the globals and the small DOM additions they count on. */
import strings from "../strings";
import tag from "./html-tag-js";
const keep: Record<string, string> = {};
/* A locked frame has no localStorage, so this one forgets everything when the page closes. */
Object.defineProperty(window, "localStorage", { configurable: true, value: new Proxy({ getItem: (key: string) => keep[key] ?? null, setItem: (key: string, value: unknown) => { keep[key] = String(value); }, removeItem: (key: string) => { delete keep[key]; } } as any, { get: (own, key: string) => own[key] ?? keep[key], set: (_, key: string, value) => { keep[key] = String(value); return true; } }) });
const w = window as any;
w.tag = tag; w.strings = strings; w.DOES_SUPPORT_THEME = true; w.log = () => {};
w.system = { setUiTheme: (color: string) => document.documentElement.style.setProperty("--bar", color), setInputType: () => {}, openInBrowser: () => {} };
if (!navigator.vibrate) Object.defineProperty(navigator, "vibrate", { value: () => false });
for (const part of [Element.prototype, DocumentFragment.prototype] as any[]) {
  Object.defineProperty(part, "get", { configurable: true, writable: true, value(query: string) { return this.querySelector(query); } });
  Object.defineProperty(part, "getAll", { value(query: string) { return [...this.querySelectorAll(query)]; } });
  Object.defineProperty(part, "content", { configurable: true, get() { return [...this.children]; }, set(next) { this.replaceChildren(...[next].flat()); } });
}
Object.defineProperty(String.prototype, "capitalize", { value(this: string) { return this.replace(/^./, (c) => c.toUpperCase()); } });
