/** html-tag-js/ref: stands for an element before it is made. */
export default function Ref(this: any) {
  const own: any = { el: null, onref: null };
  return new Proxy(own, {
    get(_, key) { if (key in own) return own[key]; const value = own.el ? own.el[key] : key === "style" ? {} : undefined; return typeof value === "function" ? value.bind(own.el) : value; },
    set(_, key, value) { if (key === "el") { own.el = value; if (own.onref) Promise.resolve().then(() => own.onref(value)); } else if (key in own || !own.el) own[key] = value; else own.el[key] = value; return true; },
  });
}
