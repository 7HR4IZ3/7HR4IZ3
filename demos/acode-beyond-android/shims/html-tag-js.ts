/** Stand-in for the small html-tag-js library: JSX that makes real elements. */
function fill(el: Node, children: any[]) { for (const child of children) { if (Array.isArray(child)) fill(el, child); else if (child !== null && child !== undefined && child !== false && child !== true && child !== "") el.appendChild(child instanceof Node ? child : document.createTextNode(String(child))); } }
function tag(type: any, options?: any, ...children: any[]): any {
  if (typeof type === "function") return type({ ...options, children }, children);
  const el: any = document.createElement(type);
  for (const [name, value] of Object.entries<any>(options ?? {})) {
    if (value === undefined || name === "children") continue;
    if (name === "ref") value.el = el;
    else if (name === "style" && typeof value === "object") Object.assign(el.style, Object.fromEntries(Object.entries(value).filter(([, one]) => one !== undefined)));
    else if (name === "dataset") Object.assign(el.dataset, value);
    else if (name.startsWith("attr-")) el.setAttribute(name.slice(5), value);
    else if (name in el && !name.includes("-")) el[name] = value;
    else el.setAttribute(name, value);
  }
  fill(el, [options?.children ?? [], children]);
  return el;
}
tag.get = (query: string) => document.querySelector(query);
tag.getAll = (query: string) => [...document.querySelectorAll(query)];
export default tag;
