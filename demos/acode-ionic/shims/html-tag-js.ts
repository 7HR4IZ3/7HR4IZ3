/** Stand-in for the small html-tag-js library: JSX and tag() that make real elements. */
import { link, linkAll } from "../disk";
export function fill(el: Node, children: any[]) { for (const child of children) { if (Array.isArray(child)) fill(el, child); else if (child !== null && child !== undefined && child !== false && child !== true && child !== "") el.appendChild(child instanceof Node ? child : document.createTextNode(String(child))); } }
/** Pages ask for files at the phone's own address. Here they are in memory, so the address is swapped for one the browser can open. */
function point(el: any, name: string, value: string) { const url = link(value); if (typeof url === "string") el[name] = url; else void url.then((ready) => { el[name] = ready; }); }
function tag(type: any, ...rest: any[]): any {
  if (typeof type === "function") { const [options, ...children] = rest; return type({ ...options, children }, children); }
  const options = typeof rest[0] === "string" ? { className: rest.shift(), ...(rest.shift() ?? {}) } : rest.shift() ?? {}, el: any = document.createElement(type);
  for (const [name, value] of Object.entries<any>(options)) {
    if (value === undefined || name === "children" || name === "child") continue;
    if (name === "ref") value.el = el;
    else if (name === "style" && value && typeof value === "object") for (const [key, one] of Object.entries<any>(value)) { if (one === undefined) continue; if (key.startsWith("--")) el.style.setProperty(key, one); else el.style[key] = typeof one === "string" ? linkAll(one) : one; }
    else if (name === "dataset") Object.assign(el.dataset, value);
    else if (name === "attr") Object.entries<any>(value).forEach(([key, one]) => el.setAttribute(key, one));
    else if (name.startsWith("attr-")) el.setAttribute(name.slice(5), value);
    else if (name.startsWith("on:")) el.addEventListener(name.slice(3), value);
    else if (name === "src" || name === "href") point(el, name, value);
    else if ((name in el && !name.includes("-")) || (value && /^(object|function)$/.test(typeof value))) el[name] = value;
    else el.setAttribute(name, value);
  }
  fill(el, [options.child ?? [], options.children ?? [], rest]);
  return el;
}
tag.get = (query: string) => document.querySelector(query);
tag.getAll = (query: string) => [...document.querySelectorAll(query)];
tag.parse = (html: string) => { const box = document.createElement("div"); box.innerHTML = html; return box.children.length > 1 ? [...box.children] : box.firstElementChild; };
export default tag;
