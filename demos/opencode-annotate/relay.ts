/** Stands in for the WebSocket between the browser and the plugin. Both ends are the project's own; only the wire is different: messages between two frames. */
type Ear = (value: never) => unknown;

/** The plugin's end: `ws`. */
export class WebSocket {
  private ears: Record<string, Ear[]> = {};
  constructor(private out: (data: string) => void) {}
  on(name: string, ear: Ear) { (this.ears[name] ??= []).push(ear); }
  hear(name: string, value?: unknown) { this.ears[name]?.forEach((ear) => ear(value as never)); }
  send(data: string) { this.out(data); }
  close() { this.hear("close"); }
}
export class WebSocketServer {
  private meet: ((socket: WebSocket) => void)[] = [];
  private socket: WebSocket | null = null;
  constructor(_: { port: number }, ready: () => void) {
    queueMicrotask(ready);
    addEventListener("message", ({ data, source }) => {
      if (!data || typeof data.wire !== "string") return;
      if (data.wire === "open") { this.socket?.close(); this.socket = new WebSocket((text) => (source as Window).postMessage({ wire: "message", text }, "*")); this.meet.forEach((one) => one(this.socket!)); (source as Window).postMessage({ wire: "open" }, "*"); }
      if (data.wire === "message") this.socket?.hear("message", data.text);
      if (data.wire === "close") { this.socket?.close(); this.socket = null; }
    });
  }
  on(name: string, one: (socket: WebSocket) => void) { if (name === "connection") this.meet.push(one); }
  close(done: () => void) { this.socket?.close(); done(); }
}

/** The browser's end: what `new WebSocket(url)` makes in the page. The page has no address of its own in here, so it is given the one a dev server would. */
export class PageSocket {
  static CONNECTING = 0; static OPEN = 1; static CLOSING = 2; static CLOSED = 3;
  readyState = 0;
  onopen: (() => void) | null = null; onclose: ((event: unknown) => void) | null = null; onerror: ((event: unknown) => void) | null = null; onmessage: ((event: { data: string }) => void) | null = null;
  private hear = ({ data }: MessageEvent) => {
    if (!data || this.readyState === 3) return;
    if (data.wire === "open" && this.readyState === 0) { this.readyState = 1; this.onopen?.(); }
    if (data.wire === "message") this.onmessage?.({ data: data.text });
  };
  constructor() { addEventListener("message", this.hear); parent.postMessage({ wire: "open" }, "*"); }
  send(text: string) { parent.postMessage({ wire: "message", text: text.replaceAll(JSON.stringify(location.href), '"http://localhost:5173/"') }, "*"); }
  close() { this.readyState = 3; removeEventListener("message", this.hear); parent.postMessage({ wire: "close" }, "*"); }
}
