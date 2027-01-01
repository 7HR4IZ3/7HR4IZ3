/** The computer Acode would be connected to. Both plugins open a socket to it; here the socket ends in this page. */
export type Line = { url: string; say: (data: string) => void };
export type Server = { open?: (line: Line) => unknown; hear: (line: Line, data: string) => void; shut?: (line: Line) => unknown };
const servers: [RegExp, Server][] = [];
export const serve = (address: RegExp, server: Server) => { servers.push([address, server]); };
class Socket extends EventTarget {
  static CONNECTING = 0; static OPEN = 1; static CLOSING = 2; static CLOSED = 3; readyState = 0; onopen?: (e: Event) => void; onmessage?: (e: MessageEvent) => void; onclose?: (e: Event) => void; onerror?: (e: Event) => void; private line: Line; private server?: Server;
  constructor(public url: string) {
    super(); this.server = servers.find(([address]) => address.test(url))?.[1]; this.line = { url, say: (data) => setTimeout(() => this.readyState === 1 && this.tell("message", new MessageEvent("message", { data })), 8) };
    setTimeout(() => { if (this.readyState) return; if (!this.server) { this.readyState = 3; this.tell("error", new Event("error")); this.tell("close", new CloseEvent("close", { code: 1006 })); return; } this.readyState = 1; this.server.open?.(this.line); this.tell("open", new Event("open")); }, 60);
  }
  private tell(name: "open" | "message" | "close" | "error", event: any) { (this as any)[`on${name}`]?.(event); this.dispatchEvent(event); }
  send(data: string) { setTimeout(() => this.server?.hear(this.line, data), 4); }
  close() { if (this.readyState > 1) return; this.readyState = 3; this.server?.shut?.(this.line); this.tell("close", new CloseEvent("close", { code: 1000, wasClean: true })); }
}
(window as any).WebSocket = Socket;
