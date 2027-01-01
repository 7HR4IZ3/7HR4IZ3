/** Stands in for @opentui/core, which draws to a real terminal. The same boxes and text, laid out in the same cells, as HTML. */
export const TextAttributes = { BOLD: 1 } as const;
type Size = number | string | undefined;
type Options = Record<string, unknown> & { width?: Size; height?: Size };
const cells = (value: Size, way: "x" | "y") => (value === undefined ? "" : typeof value === "string" ? value : `calc(${value} * var(--${way}))`);

export class Renderable {
  el = document.createElement("div");
  ctx: unknown;
  private kids: Renderable[] = [];
  constructor(ctx: unknown, options: Options = {}) {
    this.ctx = ctx;
    const { style } = this.el;
    const set = (name: string, value: unknown) => { if (value !== undefined && value !== "") style.setProperty(name, String(value)); };
    set("width", cells(options.width, "x")); set("height", cells(options.height, "y"));
    set("min-width", cells(options.minWidth as Size, "x")); set("min-height", cells(options.minHeight as Size, "y"));
    set("flex-grow", options.flexGrow); set("flex-shrink", options.flexShrink); set("flex-direction", options.flexDirection); set("align-items", options.alignItems);
    if (options.gap) set("gap", `calc(${options.gap} * var(--y)) calc(${options.gap} * var(--x))`);
    set("background", options.backgroundColor);
    const inner = options.border ? 1 : 0;
    const x = Number(options.paddingX ?? options.padding ?? 0) + inner;
    const y = Number(options.paddingY ?? options.padding ?? 0);
    if (x || y) set("padding", `calc(${y} * var(--y) * .5) calc(${x} * var(--x))`);
    if (options.border) { set("--line", options.borderColor); this.el.className = "boxed"; }
  }
  add(child: Renderable) { this.kids.push(child); this.el.append(child.el); }
  remove(child: Renderable) { this.kids = this.kids.filter((one) => one !== child); child.el.remove(); }
  getChildren() { return this.kids; }
  destroyRecursively() { this.el.remove(); }
}
export class BoxRenderable extends Renderable { constructor(ctx: unknown, options: Options = {}) { super(ctx, { flexDirection: "column", ...options }); this.el.classList.add("box"); } }
export class TextRenderable extends Renderable {
  constructor(ctx: unknown, options: Options = {}) {
    super(ctx, { ...options, width: undefined });
    this.el.classList.add("text");
    this.el.textContent = String(options.content ?? "");
    this.el.style.color = String(options.fg ?? "");
    if (options.attributes) this.el.style.fontWeight = "700";
  }
}
export type KeyEvent = { name: string; sequence: string; ctrl: boolean; shift: boolean };
type Listener = (key: KeyEvent) => void;
export type CliRenderer = Renderable & { root: Renderable };

/** Whoever is asked for a screen gets the one in the page. Keys come from the keyboard and from the row of keys under it. */
export const screen = { el: null as HTMLElement | null, listeners: new Set<Listener>(), press(key: KeyEvent) { [...screen.listeners].forEach((listener) => listener(key)); }, changed: () => {} };
export async function createCliRenderer() {
  const root = new BoxRenderable(null, { width: "100%", height: "100%" });
  screen.el!.replaceChildren(root.el);
  const listeners = new Set<Listener>();
  const renderer = {
    root, add: root.add.bind(root), setTerminalTitle() {}, start() { screen.changed(); }, requestRender() { screen.changed(); },
    keyInput: { on: (_: string, listener: Listener) => { listeners.add(listener); screen.listeners.add(listener); }, off: (_: string, listener: Listener) => { listeners.delete(listener); screen.listeners.delete(listener); } },
    destroy() { listeners.forEach((listener) => screen.listeners.delete(listener)); root.el.remove(); screen.changed(); },
  };
  return renderer as unknown as CliRenderer & typeof renderer;
}
