/** vscode-ws-jsonrpc: JSON-RPC 2.0 over a socket, as far as the language client calls it. */
type Fn = (params: any) => unknown;
export function listen({ webSocket, onConnection }: { webSocket: any; onConnection: (connection: any) => void }) {
  const begin = () => {
    const asked = new Map<number, [(value: unknown) => void, (error: Error) => void]>(), notes: Record<string, Fn> = {}, requests: Record<string, Fn> = {}; let id = 0, closed: () => void = () => {};
    const send = (message: object) => webSocket.send(JSON.stringify({ jsonrpc: "2.0", ...message }));
    webSocket.onmessage = async ({ data }: MessageEvent) => {
      const { id: of, method, params, result, error } = JSON.parse(data);
      if (method && of !== undefined) send({ id: of, result: (await requests[method]?.(params)) ?? null }); else if (method) notes[method]?.(params);
      else { const wait = asked.get(of); asked.delete(of); error ? wait?.[1](new Error(error.message)) : wait?.[0](result); }
    };
    webSocket.addEventListener("close", () => closed());
    onConnection({ listen() {}, dispose() { asked.clear(); }, sendRequest: (method: string, params: unknown) => new Promise((yes, no) => { asked.set(++id, [yes, no]); send({ id, method, params }); }), sendNotification: async (method: string, params: unknown) => send({ method, params }), onNotification: (method: string, fn: Fn) => { notes[method] = fn; }, onRequest: (method: string, fn: Fn) => { requests[method] = fn; }, onError() {}, onClose: (fn: () => void) => { closed = fn; } });
  };
  webSocket.addEventListener("open", begin, { once: true }); webSocket.connect?.();
}
