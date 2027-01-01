/** The Python half of the project: pybridge.py's AsyncMultiServer with its connection, proxies and message handling, and the parts of BridgeIO that a page needs (route, response, HTML). Same actions, same fields, same order, same JSON. */
import { Coroutine, Dict, fault, Float, Fn, Func, Bound, idOf, Inst, num, PyErr, Tuple, typeName, type Kw, type Native, type Steps, type Vm } from "./python/run";

const digits = (size: number) => Array.from({ length: size }, () => Math.floor(Math.random() * 10)).join("");
const fn = (name: string, go: (args: any[], kw: Kw) => any) => new Fn(name, go);
/** json.dumps: a space after each comma and colon, and everything outside ASCII escaped. */
const text = (value: string) => JSON.stringify(value).replace(/[\u007f-\uffff]/g, (one) => `\\u${one.charCodeAt(0).toString(16).padStart(4, "0")}`);
const dumps = (value: any, other: (value: any) => any): string => {
  if (value === null || value === undefined) return "null"; if (typeof value === "string") return text(value); if (typeof value === "boolean" || typeof value === "number") return String(value);
  if (value instanceof Float) return Number.isInteger(value.v) ? `${value.v}.0` : Number.isNaN(value.v) ? "NaN" : Number.isFinite(value.v) ? String(value.v) : value.v > 0 ? "Infinity" : "-Infinity";
  if (Array.isArray(value)) return `[${value.map((one) => dumps(one, other)).join(", ")}]`;
  if (value instanceof Dict) return `{${[...value.entries()].map(([key, one]) => `${text(String(key instanceof Float ? key.v : key === null ? "null" : key))}: ${dumps(one, other)}`).join(", ")}}`;
  if (Object.getPrototypeOf(value) === Object.prototype && !value.$type && !value.$get) return `{${Object.entries(value).map(([key, one]) => `${text(key)}: ${dumps(one, other)}`).join(", ")}}`;
  return dumps(other(value), other);
};
export type Wire = { /** A message leaves Python. line is where in the program it was sent from. */ sent: (json: string, line: number | null) => void };
const line = (vm: Vm) => vm.at;

export class Server {
  proxies = new Map<string, any>(); handlers = new Map<string, Connection>(); context = new Map<string, any>();
  private waiting = new Map<string, { resolve: (value: any) => void; reject: (error: unknown) => void }>();
  private expecting = new Map<string, (conn: Connection) => void>();
  constructor(readonly vm: Vm, readonly wire: Wire) {}
  newConnection() { const id = digits(10); return { id, script: `\nconst client = new JSBridge.JSBridgeClient({\n    host: location.hostname,\n    port: location.port || 80,\n    path: "/__web_route_ws__/${id}",\n    conn_id: "${id}",\n    reconnect: false,\n    debug: false\n});\nclient.set_mode("python")\nclient.start();\n` }; }
  /** The page's socket has opened. */
  connect(id: string, send: (text: string) => void) { const made = new Connection(this, id, send); this.handlers.set(id, made); this.expecting.get(id)?.(made); return made; }
  getConnection(id: string) { const open = this.handlers.get(id); return open ? Promise.resolve(open) : new Promise<Connection>((resolve) => this.expecting.set(id, resolve)); }

  proxyObject(on: any) { for (const [key, value] of this.proxies) if (value === on || (value instanceof Bound && on instanceof Bound && value.self === on.self && value.fn === on.fn)) return key; const key = digits(15) + idOf(on); this.proxies.set(key, on); return key; }
  generateProxy(on: any) { const type = typeName(on); return { type: "bridge_proxy", obj_type: ["function", "method", "lambda"].includes(type) ? "callable_proxy" : type, location: this.proxyObject(on) }; }
  /** get_encoder(server).default */
  encode = (message: object) => dumps(message, (on) => (on instanceof FarProxy ? { type: "bridge_proxy", location: on.data.location, reverse: true } : on instanceof Reach ? { type: "bridge_proxy", stack: on.stack, reverse: true } : this.generateProxy(on)));
  /** get_decoder(server).object_hook, from the inside out. */
  private *decode(value: any, conn: Connection, top = true): Steps {
    if (Array.isArray(value)) { const out: any[] = []; for (const one of value) out.push(yield* this.decode(one, conn, false)); return out; }
    if (value instanceof Real) return new Float(value.v);
    if (!value || typeof value !== "object") return value;
    const out: Record<string, any> = {}; for (const key of Object.keys(value)) out[key] = yield* this.decode(value[key], conn, false);
    if (out.type === "bridge_proxy" && out.location !== undefined) return out.reverse ? yield* this.handle_get_stack_attribute(out) : new FarProxy(conn, out);
    return top ? out : Dict.from(Object.entries(out));
  }

  recieve(conn: Connection, data: Record<string, any>) {
    const { vm } = this; const self = this;
    return new Coroutine("AsyncMultiServer.recieve", (function* (): Steps {
      const id = digits(20); const answer = new Promise((resolve, reject) => self.waiting.set(id, { resolve, reject }));
      conn.send({ ...data, message_id: id }, line(vm)); return yield answer;
    })());
  }
  async onMessage(json: string, conn: Connection) {
    const message = await this.vm.run(this.decode(JSON.parse(json, real), conn)); const waiting = this.waiting.get(message.message_id);
    if ("error" in message) { this.waiting.delete(message.message_id); waiting?.reject(fault("Exception", message.error)); return; }
    if ("action" in message) { const response = await this.process(message, conn); conn.send({ ...response, message_id: message.message_id }, null); return; }
    this.waiting.delete(message.message_id); waiting?.resolve("response" in message ? message.response : "value" in message ? message.value : message);
  }
  private async process(message: Record<string, any>, conn: Connection) {
    try { const handle = (this as any)[`handle_${message.action}`] as ((message: any, conn: Connection) => Steps) | undefined; if (!handle) throw fault("AttributeError", `'AsyncMultiServer' object has no attribute 'handle_${message.action}'`); return { response: await this.vm.run(handle.call(this, message, conn)) }; }
    catch (error) { if (!(error instanceof PyErr)) throw error; this.failed(error); return { error: this.formatted(error) }; }
  }
  failed: (error: PyErr) => void = () => {};
  /** "\n".join(traceback.format_exception(e)), without the frames inside the library. */
  formatted: (error: PyErr) => string = (error) => error.message;
  private *walk(on: any, stack: any[]): Steps { for (const one of stack) { if (typeof one !== "string") throw fault("TypeError", `attribute name must be string, not '${typeName(one)}'`); on = yield* this.vm.get(on, one); } return on; }
  /** run_sync: call it, and if that gives a coroutine, wait for what it returns. */
  private *through(on: any, args: any[], kw: Kw): Steps { const got = yield* this.vm.call(on, args, kw); return got instanceof Coroutine ? yield* this.vm.await(got) : got; }
  private start(stack: any[]) { const name = stack[0]; return this.vm.builtins.has(name) ? this.vm.builtins.get(name) : null; }

  *handle_exec({ target, args = [] }: any): Steps { const go = this.context.get(target); return go ? yield* this.through(go, args, {}) : null; }
  *handle_evaluate({ value }: any): Steps { return this.start([value]); }
  *handle_evaluate_stack_attribute({ stack }: any): Steps { return yield* this.walk(this.start(stack), stack.slice(1)); }
  *handle_get_stack_attribute({ stack, location }: any): Steps { return yield* this.walk(this.proxies.get(String(location)) ?? null, stack ?? []); }
  *handle_get_stack_attributes({ stack, location }: any): Steps { return yield* this.vm.call(this.vm.builtins.get("dir"), [yield* this.walk(this.proxies.get(String(location)) ?? null, stack ?? [])]); }
  *handle_set_stack_attribute({ stack, location, value }: any): Steps { const on = yield* this.walk(this.proxies.get(String(location)) ?? null, stack.slice(0, -1)); if (!stack.length) throw fault("IndexError", "list index out of range"); yield* this.vm.set(on, stack.at(-1), value); return true; }
  *handle_call_stack_attribute({ stack, location, args, kwargs }: any): Steps {
    const on = location ? yield* this.walk(this.proxies.get(String(location)) ?? null, stack) : yield* this.walk(this.start(stack), stack.slice(1));
    const kw: Kw = kwargs instanceof Dict ? Object.fromEntries(kwargs.entries()) : {}; const own = on instanceof Bound ? on.fn : on; if (!(own instanceof Func && own.node.params.some(({ name }: { name: string }) => name === "this"))) delete kw.this;
    return yield* this.through(on, args ?? [], kw);
  }
  *handle_call_proxy({ location, args, kwargs }: any): Steps { const on = this.proxies.get(String(location)); return on ? yield* this.through(on, args ?? [], kwargs instanceof Dict ? Object.fromEntries(kwargs.entries()) : {}) : null; }
  *handle_has_proxy_attribute({ location, target }: any): Steps { return (yield* this.vm.find(this.proxies.get(String(location)), target)) !== undefined; }
}
/** JSON.parse loses whether a number was written 2 or 2.0, and Python tells them apart. */
class Real { constructor(readonly v: number) {} }
const real = (_: string, value: unknown, { source = "" }: { source?: string } = {}) => (typeof value === "number" && (/[.eE]/.test(source) || !Number.isInteger(value)) ? new Real(value) : value);

/** AsyncMultiBridgeConnection: what a program calls `browser`. */
export class Connection implements Native {
  $type = "AsyncMultiBridgeConnection";
  constructor(readonly server: Server, readonly id: string, private readonly out: (text: string) => void) {}
  send(message: object, from: number | null) { const json = this.server.encode(message); this.server.wire.sent(json, from); this.out(`${json};[::];`); }
  recieve(data: Record<string, any>) { return this.server.recieve(this, data); }
  $get(name: string) { return name === "require" ? fn("require", ([script]) => this.recieve({ action: "import_script", script })) : new Reach([name], { server: this }); }
  $item(name: any) { return this.$get(String(name)); }
}
/** AsyncProxyIntermediate: a path into the other side that hasn't been sent for yet. */
class Reach implements Native {
  $type = "AsyncProxyIntermediate";
  constructor(readonly stack: any[], readonly data: { server: Connection; location?: string }) {}
  get where() { return this.data.location ?? null; }
  $str() { return "[You must await proxy item]"; }
  $get(name: any): any { return name === "__set__" ? fn("__set__", ([name, ...rest]) => this.store(name, ...rest)) : new Reach([...this.stack, name], this.data); }
  $item(name: any) { return this.$get(name); }
  private store(name: any, ...rest: any[]) { let value = rest[0]; if (!rest.length) { value = name; name = this.stack.pop(); if (!this.stack.length && !this.where) this.stack.push("window"); } return this.data.server.recieve({ action: "set_stack_attribute", location: this.where, target: name, value, stack: this.stack }); }
  *$set(name: string, value: any): Steps { return yield* this.data.server.server.vm.await(this.store(name, value)); }
  *$setItem(name: string, value: any): Steps { return yield* this.$set(name, value); }
  *$await(): Steps { return yield* this.data.server.server.vm.await(this.data.server.recieve({ action: "get_stack_attribute", location: this.where, stack: this.stack })); }
  $call(args: any[], kwargs: Kw) { const made = this.stack.at(-1) === "new"; if (made) this.stack.pop(); return this.data.server.recieve({ action: "call_stack", new: made, location: this.where, stack: this.stack, args, kwargs }); }
}
/** AsyncBridgeProxy: something that lives in the page, held in Python. */
class FarProxy implements Native {
  $type = "AsyncBridgeProxy";
  constructor(readonly server: Connection, readonly data: Record<string, any>) {}
  $repr() { return `<bridgeio.io.pybridge.AsyncBridgeProxy object at 0x${idOf(this).toString(16)}>`; }
  private ask(action: string, more: object = {}) { return this.server.recieve({ action, location: this.data.location, ...more }); }
  $get(name: string): any { return name === "new" ? fn("new", (args, kwargs) => this.ask("call_proxy_constructor", { args, kwargs })) : name === "__set__" ? fn("__set__", ([target, value]) => this.ask("set_proxy_attribute", { target, value })) : new Reach([name], { server: this.server, location: this.data.location }); }
  $item(name: any) { return new Reach([name], { server: this.server, location: this.data.location }); }
  *$set(target: string, value: any): Steps { return yield* this.server.server.vm.await(this.ask("set_proxy_attribute", { target, value })); }
  *$setItem(target: string, value: any): Steps { return yield* this.$set(target, value); }
  $call(args: any[], kwargs: Kw) { return this.ask("call_proxy", { args, kwargs }); }
  *$await(): Steps { return yield* this.server.server.vm.await(this.ask("await_proxy")); }
}

/* ---------- ui.py: HTML built by calling its names ---------- */
const SINGLE = ["input", "hr", "br", "img", "area", "link", "col", "meta", "base", "param", "wbr", "keygen", "source", "track", "embed"];
const NAMES: Record<string, string> = { klass: "class", Class: "class", class_: "class", async_: "async", Async: "async", for_: "for", For: "for", In: "in", in_: "in", xmlns_xlink: "xmlns:xlink", fill_opacity: "fill-opacity", stroke_width: "stroke-width", stroke_dasharray: " stroke-dasharray", stroke_opacity: "stroke-opacity", stroke_dashoffset: "stroke-dashoffset", stroke_linejoin: "stroke-linejoin", stroke_linecap: "stroke-linecap", stroke_miterlimit: "stroke-miterlimit" };
const callable = (on: any) => on instanceof Func || on instanceof Bound || on instanceof Fn || (on instanceof Inst && on.cls.has("__call__"));
class Element implements Native {
  $type = "Element"; children: any[] = []; attributes: Kw = {}; parent: Element | null = null;
  constructor(readonly name: string, readonly html: Html) {}
  $repr() { return `Element(name=${this.name})`; }
  append(...children: any[]) { for (const one of children) { if (one instanceof Element) one.parent = this; this.children.push(one); } }
  $call(children: any[], attrs: Kw) { Object.assign(this.attributes, attrs); this.append(...children); return this; }
  $get(name: string) { return name === "append" ? fn(name, (args) => { this.append(...args); return null; }) : name === "name" ? this.name : undefined; }
  *compile(): Steps<string> {
    const { vm } = this.html.response.server; let attrs = " "; let body = " ";
    for (const attr of Object.keys(this.attributes)) {
      const name = (NAMES[attr] ?? attr).replaceAll("_", "-"); const value = this.attributes[attr];
      if (value instanceof Dict || (Array.isArray(value) && !(value instanceof Tuple))) throw fault("TypeError", `unhashable type: '${typeName(value)}'`);
      if (callable(value)) { attrs += `${name}="${this.html.response.callback(value)}" `; continue; }
      if (yield* vm.true(value)) attrs += value === true || num(value) === 1 ? `${name} ` : `${name}="${yield* vm.str(value)}" `;
    }
    this.html.indent += 1;
    const single = SINGLE.includes(this.name); let end = "";
    if (!single) { for (const one of this.children) body += `\n${"  ".repeat(this.html.indent)}${one instanceof Element ? yield* one.compile() : yield* vm.str(one)}`; body += `\n${"  ".repeat(this.html.indent - 1)}`; end = `</${this.name}>`; }
    this.html.indent -= 1;
    return `<${this.name}${attrs.trimEnd()}${single ? "/>" : ">"}${body}${end}`;
  }
}
class Html implements Native { $type = "HTML"; main: Element | null = null; indent = 0; constructor(readonly response: Response_) {} $get(name: string) { const made = new Element(name, this); this.main ??= made; return made; } $item(name: any) { return new Element(String(name), this); } }
export class Response_ implements Native {
  $type = "BridgeResponse"; private sent = false; private browser: Promise<Connection> | null = null; readonly link: { id: string; script: string };
  constructor(readonly server: Server, private readonly page: (html: string, id: string) => void) { this.link = server.newConnection(); }
  /** build_client_callback: the function is kept under a name, and the page calls it by that name. */
  callback(on: any) { let name = (on instanceof Bound ? on.fn : on)?.name; if (!name || name === "<lambda>") name = `func_${digits(7)}`; name = `${name}_${this.link.id}`; this.server.context.set(name, on); return `client.exec('${name}', event)`; }
  private getBrowser = () => new Coroutine("BridgeResponse.get_browser", (function* (self: Response_): Steps { self.browser ??= self.server.getConnection(self.link.id); return yield self.browser; })(this));
  private send = (data: any) => new Coroutine("BridgeResponse.send", (function* (self: Response_): Steps {
    const { vm } = self.server; if (self.sent) return data; self.sent = true;
    if (data instanceof Html || data instanceof Element) {
      const html = data instanceof Html ? data : data.html; let top = data instanceof Html ? data.main! : data; const wrap = (name: string, ...inside: any[]) => { const made = new Element(name, html); made.append(...inside); return made; };
      if (top.name !== "html") top = ["head", "body"].includes(top.name) ? wrap("html", top) : wrap("html", wrap("head"), wrap("body", top));
      const script = wrap("script"); script.attributes.src = "/__web_route_js__"; top.append(script, wrap("script", self.link.script)); self.page(yield* top.compile(), self.link.id);
    } else self.page(`<script src="/__web_route_js__"></script><script>${self.link.script}</script>${yield* vm.str(data)}`, self.link.id);
    return data;
  })(this));
  $get(name: string) { return name === "send" ? fn(name, ([data]) => this.send(data)) : name === "get_browser" ? fn(name, () => this.getBrowser()) : name === "id" ? this.link.id : name === "register" ? fn(name, ([key, go]) => { this.server.context.set(key, go); return null; }) : undefined; }
}
/** BridgeIO itself: remembers the pages, and serves one when asked. */
export class App implements Native { $type = "BridgeIO"; routes: [string, any][] = []; running = false; $get(name: string) { return name === "route" ? fn(name, ([path]) => fn("wrapper", ([go]) => { this.routes.push([path, go]); return go; })) : name === "run" ? fn(name, () => { this.running = true; return null; }) : undefined; } }
export const library = (server: Server, apps: App[]) => ({ BridgeIO: fn("BridgeIO", () => { const made = new App(); apps.push(made); return made; }), HTML: fn("HTML", ([response]) => new Html(response)) });
