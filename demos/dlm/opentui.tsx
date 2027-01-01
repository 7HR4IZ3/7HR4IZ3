/** Stands in for OpenTUI, which draws React to a real terminal. The same boxes, text and fields, laid out in the same cells, as HTML. */
import { createElement, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { jsx as make, jsxs as makes } from "react/jsx-runtime";
import { createRoot as domRoot, type Root } from "react-dom/client";
export { Fragment } from "react";

export type Key = { name: string; sequence?: string; ctrl?: boolean; shift?: boolean };
type Size = number | string | undefined;
const cells = (value: Size, way: "x" | "y") => (value === undefined ? undefined : typeof value === "string" ? value : `calc(${value} * var(--${way}))`);

function Box(props: any) {
  const edge = props.border ? 1 : 0; const pad = (side: string) => (props[`padding${side}`] ?? props.padding ?? 0) + edge;
  return (createElement("div", {
    className: `box${edge ? " edged" : ""}${props.scroll ? " scroll" : ""}`, "data-title": props.title, "data-wide": typeof props.width === "string" && props.width.endsWith("%") ? props.width : undefined,
    style: {
      width: cells(props.width, "x"), height: cells(props.height, "y"), flexDirection: props.flexDirection ?? "column", flexGrow: props.flexGrow, background: props.backgroundColor, "--line": props.borderColor,
      padding: `${cells(pad("Top"), "y")} ${cells(pad("Right"), "x")} ${cells(pad("Bottom"), "y")} ${cells(pad("Left"), "x")}`, marginTop: cells(props.marginTop, "y"), marginBottom: cells(props.marginBottom, "y"),
      columnGap: cells(props.columnGap, "x"), rowGap: cells(props.rowGap, "y"), position: props.position, left: props.left, top: cells(props.top, "y"),
    },
  }, props.title ? createElement("span", { className: "title" }, props.title) : null, props.scroll ? createElement("div", { className: "inside" }, props.children) : props.children));
}
/** dlm's dimmest grey is lifted a little, as a browser draws it thinner than a terminal does. */
const Text = (props: any) => createElement("div", { className: "text", style: { color: props.fg === "#707070" ? "#8b8b8b" : props.fg } }, props.children);
const Scroll = (props: any) => Box({ ...props, scroll: true });
function Field(props: any) {
  const ref = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => { if (props.focused) ref.current?.focus({ preventScroll: true }); else if (document.activeElement === ref.current) ref.current?.blur(); }, [props.focused]);
  return createElement("input", { ref, value: props.value, placeholder: props.placeholder, "aria-label": props.placeholder, autoComplete: "off", autoCapitalize: "off", spellCheck: false, "data-focused": props.focused || undefined, onChange: (event: any) => props.onInput(event.target.value), onKeyDown: (event: any) => { if (event.key === "Enter") { event.preventDefault(); event.stopPropagation(); event.nativeEvent.stopImmediatePropagation(); props.onSubmit(); } } });
}
const kinds: Record<string, any> = { box: Box, text: Text, scrollbox: Scroll, input: Field };
export const jsx = (type: any, props: any, key?: any) => make(kinds[type] ?? type, props, key);
export const jsxs = (type: any, props: any, key?: any) => makes(kinds[type] ?? type, props, key);
export const jsxDEV = (type: any, props: any, key?: any) => make(kinds[type] ?? type, props, key);

/** Whoever asks for a screen gets the one in the page. */
export const screen = { el: null as HTMLElement | null, open: false, ears: new Set<(key: Key) => void>(), press: (key: Key) => { for (const ear of [...screen.ears]) ear(key); }, changed: () => {}, closed: () => {} };
let root: Root | null = null;
const renderer = { destroy() { root?.unmount(); root = null; screen.open = false; screen.closed(); } };
export async function createCliRenderer(_options?: unknown) { screen.open = true; screen.changed(); return renderer; }
export const createRoot = (_renderer: unknown) => ({ render(app: ReactNode) { root = domRoot(screen.el!); root.render(app); } });
export const useRenderer = () => renderer;
export function useKeyboard(ear: (key: Key) => void) {
  const now = useRef(ear); now.current = ear;
  useEffect(() => { const call = (key: Key) => now.current(key); screen.ears.add(call); return () => { screen.ears.delete(call); }; }, []);
}
