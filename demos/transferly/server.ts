// Runs the project's own pairing Worker (project/worker/index.ts) inside the page. Only the Cloudflare runtime around it is a stand-in:
// objects found by name, their small storage, and sockets that go from one part of the page to another.
import worker, { Budget, Mailbox } from "./project/worker/index";

/** The time a message would take on the way. */
const HOP = 45;
const later = (fn: () => void) => setTimeout(fn, HOP);

class ServerSocket {
  open = true;
  client!: InPageSocket;
  constructor(public room: Room | null) {}
  send(data: string) { later(() => this.client.take(data)); }
  close(code = 1000) { if (!this.open) return; this.open = false; later(() => this.client.ended(code)); }
}
class Room {
  sockets: ServerSocket[] = [];
  private kept = new Map<string, unknown>();
  private alarm: ReturnType<typeof setTimeout> | undefined;
  object!: { alarm?: () => Promise<void> };
  storage = {
    get: async (key: string) => this.kept.get(key),
    put: async (key: string, value: unknown) => void this.kept.set(key, value),
    delete: async (key: string) => this.kept.delete(key),
    deleteAll: async () => this.kept.clear(),
    setAlarm: async (at: number) => { clearTimeout(this.alarm); this.alarm = setTimeout(() => void this.object.alarm?.(), at - Date.now()); },
    deleteAlarm: async () => clearTimeout(this.alarm),
  };
  setWebSocketAutoResponse() { /* "ping" is answered in InPageSocket.send */ }
  acceptWebSocket(socket: ServerSocket) { socket.room = this; this.sockets.push(socket); }
  getWebSockets() { return this.sockets.filter((socket) => socket.open); }
}
/** One object for each name, as Cloudflare keeps them. */
const rooms = (make: new (ctx: never, env: never) => unknown, env: () => unknown) => {
  const all = new Map<string, unknown>();
  return { idFromName: (name: string) => name, get: (name: string) => { if (!all.has(name)) { const room = new Room(); room.object = new make(room as never, env() as never) as Room["object"]; all.set(name, room.object); } return all.get(name); } };
};
const env: Record<string, unknown> = {};
env.MAILBOX = rooms(Mailbox as never, () => env);
env.BUDGET = rooms(Budget as never, () => env);

const PlainResponse = globalThis.Response;
/** A browser refuses to make the "switching protocols" answer that carries a socket. */
class WorkerResponse extends PlainResponse {
  webSocket?: InPageSocket;
  constructor(body?: BodyInit | null, init?: ResponseInit & { webSocket?: InPageSocket }) { super(body, init?.status === 101 ? { headers: init.headers } : init); this.webSocket = init?.webSocket; }
}
const ask = (url: string, init: { method?: string; headers?: Record<string, string>; body?: string }) => {
  const headers = new Map(Object.entries(init.headers ?? {}).map(([name, value]) => [name.toLowerCase(), value]));
  return worker.fetch({ url, method: init.method ?? "GET", headers: { get: (name: string) => headers.get(name.toLowerCase()) ?? null }, json: async () => JSON.parse(init.body ?? "") } as unknown as Request, env as never);
};

class InPageSocket {
  static readonly CONNECTING = 0; static readonly OPEN = 1; static readonly CLOSING = 2; static readonly CLOSED = 3;
  readyState = 0;
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: ((event: { code: number }) => void) | null = null;
  onerror: (() => void) | null = null;
  private far!: ServerSocket;
  constructor(url: string) {
    later(() => void (async () => {
      const answer = (await ask(url, { headers: { Upgrade: "websocket" } })) as WorkerResponse;
      if (!answer.webSocket) { this.readyState = 3; this.onerror?.(); return; }
      this.readyState = this.readyState === 0 ? 1 : this.readyState;
      this.far = (answer.webSocket as unknown as { server: ServerSocket }).server;
      this.far.client = this;
      for (const data of waiting.get(this.far)?.splice(0) ?? []) this.take(data);
    })());
  }
  take(data: string) { if (this.readyState === 1) this.onmessage?.({ data }); }
  ended(code: number) { if (this.readyState === 3) return; this.readyState = 3; this.onclose?.({ code }); }
  send(data: string) { later(() => { if (data === "ping") this.take("pong"); else void (this.far?.room?.object as unknown as Mailbox).webSocketMessage(this.far as unknown as WebSocket, data); }); }
  close(code = 1000) {
    this.readyState = 3;
    later(() => { if (!this.far) return; this.far.open = false; void (this.far.room?.object as unknown as Mailbox).webSocketClose(this.far as unknown as WebSocket, code); });
  }
}
/** What the Worker says before the page's end of the socket is there. */
const waiting = new Map<ServerSocket, string[]>();
class SocketPair {
  0: { server: ServerSocket; take: (data: string) => void; ended: () => void }; 1: ServerSocket;
  constructor() { const server = new ServerSocket(null); const early: string[] = []; waiting.set(server, early); this[1] = server; this[0] = { server, take: (data) => void early.push(data), ended: () => undefined }; server.client = this[0] as unknown as InPageSocket; }
}

/** Puts the Worker where the app looks for it, for both screens. `ready` is asked before relay details are given out. */
export function startServer(home: string, ready: () => Promise<unknown>) {
  const browserFetch = window.fetch.bind(window);
  Object.assign(window, {
    Response: WorkerResponse, WebSocketPair: SocketPair, WebSocketRequestResponsePair: class {}, WebSocket: InPageSocket,
    fetch: async (input: RequestInfo | URL, init: RequestInit = {}) => {
      if (!String(input).startsWith(home)) return browserFetch(input, init);
      await new Promise<void>((done) => { later(done); });
      if (String(input).endsWith("/ice")) await ready();
      return ask(String(input), init as never);
    },
  });
}
