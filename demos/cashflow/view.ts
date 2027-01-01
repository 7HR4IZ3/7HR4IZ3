/** A very small keyed view: h() describes, draw() brings the page in line with it. */
export interface V { t: string; k?: string; p: Record<string, any>; c: V[]; x?: string; el?: any }
type Kid = V | string | number | false | null | undefined | Kid[];
const flat = (kids: Kid[], out: V[] = []): V[] => {
  for (const kid of kids) {
    if (Array.isArray(kid)) flat(kid, out);
    else if (kid === false || kid === null || kid === undefined) continue;
    else if (typeof kid === "object") out.push(kid);
    else out.push({ t: "#", p: {}, c: [], x: String(kid) });
  }
  return out;
};
export const h = (t: string, p: Record<string, any> | null, ...kids: Kid[]): V => ({ t, k: p?.key, p: p ?? {}, c: flat(kids) });

const set = (el: any, name: string, now: any, was: any) => {
  if (name === "key" || name === "ref" || now === was) return;
  if (name.startsWith("on")) el[name] = now || null;
  else if (name === "value") { if (el.value !== now) el.value = now; }
  else if (name === "html") el.innerHTML = now;
  else if (now === false || now === null || now === undefined) el.removeAttribute(name);
  else el.setAttribute(name, now === true ? "" : String(now));
};
const patch = (host: Element, old: V[], next: V[], svg: boolean) => {
  const spare = new Map<string, V>(); const seen: Record<string, number> = {}; const name = (v: V, n: Record<string, number>) => v.k !== undefined ? `k${v.k}|${v.t}` : `${v.t}|${n[v.t] = (n[v.t] ?? 0) + 1}`;
  for (const v of old) spare.set(name(v, seen), v);
  const count: Record<string, number> = {}; let at: ChildNode | null = host.firstChild;
  const made: V[] = [];
  for (const v of next) {
    const key = name(v, count); const was = spare.get(key); const inSvg = svg || v.t === "svg"; spare.delete(key);
    if (v.t === "#") { v.el = was?.el ?? document.createTextNode(v.x!); if (was && was.x !== v.x) v.el.data = v.x; }
    else {
      v.el = was?.el ?? (inSvg ? document.createElementNS("http://www.w3.org/2000/svg", v.t) : document.createElement(v.t));
      const before = was?.p ?? {};
      for (const prop in before) if (!(prop in v.p)) set(v.el, prop, null, before[prop]);
      for (const prop in v.p) if (prop !== "value") set(v.el, prop, v.p[prop], before[prop]);
      if (!("html" in v.p)) patch(v.el, was?.c ?? [], v.c, inSvg);
      if ("value" in v.p) set(v.el, "value", v.p.value, undefined);
      if (!was && v.p.ref) made.push(v);
    }
    if (v.el === at) at = at!.nextSibling; else host.insertBefore(v.el, at);
  }
  for (const gone of spare.values()) gone.el.remove();
  for (const v of made) v.p.ref(v.el);
};
const roots = new WeakMap<Element, V[]>();
export const draw = (host: Element, ...kids: Kid[]) => { const next = flat(kids); patch(host, roots.get(host) ?? [], next, false); roots.set(host, next); };
