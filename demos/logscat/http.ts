/** http and ws in one page: the browser's WebSocket on one end, the server's on the other. */
type Ear = (...all: any[]) => void;
class Ears { private ears: Record<string, Ear[]> = {}; on(what: string, fn: Ear) { (this.ears[what] ??= []).push(fn); return this; } emit(what: string, ...all: any[]) { for (const fn of this.ears[what] ?? []) fn(...all); } }
const soon = (fn: () => void) => queueMicrotask(fn);

/** The server's end. */
export default class Peer extends Ears { static OPEN = 1; readyState = 1; constructor(private page: PageSocket) { super(); } send(text: string) { soon(() => this.page.hear("message", { data: text })); } }
export class WebSocketServer extends Ears { constructor(_options: unknown) { super(); } handleUpgrade(_request: unknown, socket: PageSocket, _head: unknown, done: (peer: Peer) => void) { const peer = new Peer(socket); socket.peer = peer; socket.hear("open", {}); done(peer); } }
let server: Ears | undefined;
const http = { createServer(_answer: unknown) { const made = Object.assign(new Ears(), { listen(_port: number, _host: string, ready: () => void) { server = made; ready(); } }); return made; } };
export { http };
/** The page's end. */
export class PageSocket {
  peer?: Peer; private ears: Record<string, Ear[]> = {};
  constructor(url: string) { soon(() => server?.emit("upgrade", { url: new URL(url).pathname, headers: { host: "localhost:4321" } }, this, null)); }
  addEventListener(what: string, fn: Ear) { (this.ears[what] ??= []).push(fn); }
  hear(what: string, event: unknown) { for (const fn of this.ears[what] ?? []) fn(event); }
  send(text: string) { soon(() => this.peer?.emit("message", text)); }
  destroy() {}
}
