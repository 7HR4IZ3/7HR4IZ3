/** What is put in front of the page a program sends: the browser's end of the socket, a plain look, and a console. The bridge itself is the project's own file, loaded where the program's page asks for it. */
declare const client: { create_connection(): void };
function inside() {
  const up = (message: object) => parent.postMessage({ page: true, ...message }, "*");
  const show = (value: any, deep = 0): string => {
    if (value === undefined) return "undefined"; if (value === null) return "null"; if (typeof value === "string") return deep ? JSON.stringify(value) : `'${value}'`; if (typeof value === "number" || typeof value === "boolean") return String(value);
    if (value.__bridge_proxy__ === true) { const on = value.__bridge_data__; return on ? `Proxy(${on.obj_type})` : "Proxy"; }
    if (Array.isArray(value)) return `[${value.slice(0, 40).map((one) => show(one, deep + 1)).join(", ")}]`; if (value instanceof Element) return `<${value.localName}${value.id ? ` id="${value.id}"` : ""}>`; if (typeof value === "function") return `ƒ ${value.name || ""}()`;
    try { return Object.getPrototypeOf(value) === Object.prototype ? JSON.stringify(value) : `${value.constructor.name} {}`; } catch { return String(value); }
  };
  class Socket extends EventTarget {
    OPEN = 1; readyState = 0; onmessage: ((event: { data: string }) => void) | null = null;
    constructor(url: string) { super(); addEventListener("message", ({ data, source }) => { if (source === parent && typeof data?.down === "string") this.onmessage?.({ data: data.down }); }); addEventListener("load", () => { this.readyState = 1; up({ open: url.split("/").pop() }); this.dispatchEvent(new Event("open")); }); }
    send(text: string) { up({ up: text }); }
    close() { this.readyState = 3; }
  }
  Object.defineProperty(window, "WebSocket", { value: Socket, configurable: true });
  const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor as new (code: string) => () => Promise<any>;
  const run = async (code: string) => {
    const line = code.replace(/^\s*(?:let|const|var)\s+(\w+)\s*=/, "globalThis.$1 ="); let go: () => Promise<any>;
    try { go = new AsyncFunction(`return [(${line.replace(/;\s*$/, "")}\n)]`); } catch { go = new AsyncFunction(line); }
    const got = await go(); const value = Array.isArray(got) ? got[0] : undefined; return value && typeof value.then === "function" ? [await value] : [value];
  };
  addEventListener("message", async ({ data, source }) => { if (source !== parent || typeof data?.run !== "string") return; try { up({ said: show((await run(data.run))[0]), id: data.id }); } catch (error) { up({ said: String(error), id: data.id, bad: true }); } });
  const log = console.log; console.log = (...args) => { log(...args); up({ said: args.map((one) => (typeof one === "string" ? one : show(one))).join(" ") }); };
  addEventListener("error", ({ message }) => up({ said: message, bad: true })); addEventListener("unhandledrejection", (event) => { event.preventDefault(); up({ said: `Uncaught (in promise) ${event.reason}`, bad: true }); });
  addEventListener("keydown", ({ key }) => { if (key === "Escape") up({ leave: true }); });
  document.addEventListener("DOMContentLoaded", () => { try { client.create_connection(); } catch { /* a page with no bridge in it */ } });
}
const LOOK = `*{box-sizing:border-box}html{height:100%;color-scheme:light}body{display:grid;place-items:center;min-height:100%;margin:0;padding:14px;background:#fff;color:#1d2024;font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:center}h1{margin:0 0 12px;font-size:60px;line-height:1;font-variant-numeric:tabular-nums}button,input{min-height:40px;padding:0 16px;border:1px solid #b9bec6;border-radius:6px;background:#f4f5f7;color:inherit;font:inherit}button{cursor:pointer}button:hover{background:#e8eaee}button:active{background:#dadde3}input{width:130px;background:#fff}button,input{margin:3px}:focus-visible{outline:2px solid #3776ab;outline-offset:1px}output{display:block;min-height:24px;margin-top:10px;font-size:15px;white-space:pre-line;overflow-wrap:anywhere}canvas{display:block;max-width:100%;border:1px solid #d5d8dd;border-radius:6px;cursor:crosshair;touch-action:manipulation}`;
/** The page as the program sent it, ready for a frame. */
export const dress = (html: string, tight: boolean) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>localhost</title><style>${LOOK}${tight ? "body{padding:8px}h1{margin-bottom:6px;font-size:44px}button,input{min-height:36px}output{font-size:12px}" : ""}</style><script>(${inside})()</script>${html.replace('"/__web_route_js__"', '"js_bridge.js"')}`;
