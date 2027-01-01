/** Acode's JSX makes real elements, so the bundler's JSX calls come here and not to React. */
import tag from "./html-tag-js";
export const jsx = (type: any, { children, ...props }: any) => (typeof type === "function" ? type({ ...props, children: children === undefined ? [] : [children].flat() }, children === undefined ? [] : [children].flat()) : tag(type, props, ...(children === undefined ? [] : [children])));
export const jsxs = jsx, jsxDEV = jsx;
/** One piece of text stays changeable through its value, as in html-tag-js. */
export const Fragment = ({ children }: any) => { const all = [children ?? []].flat(); if (all.length > 1 || all[0] instanceof Node) return all; const text: any = document.createTextNode(all[0] ?? ""); Object.defineProperty(text, "value", { get: () => text.data, set: (next) => { text.data = String(next); } }); return text; };
