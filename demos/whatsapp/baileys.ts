/** Stands in for Baileys: the same calls, events and message shapes, with a made-up network of two behind them. */
import EventEmitter from "./events";
import { Demo } from "./demo";
export type Key = { remoteJid: string; fromMe: boolean; id: string };
export type Message = { key: Key; message: Record<string, any>; pushName?: string; messageTimestamp: number };
export const DisconnectReason = { loggedOut: 401, connectionClosed: 428 };
export const fetchLatestBaileysVersion = async () => ({ version: [2, 3000, 0], isLatest: true });
export const AMA = "ama@s.whatsapp.net";
let last = 2906;
const newId = (from: string) => `3EB0${from}${((last = (last * 48271) % 2147483647) >>> 0).toString(16).toUpperCase().padStart(8, "0")}`;
const now = () => Math.floor(Date.now() / 1000);

/** The line between the phone and the program. */
export const line = {
  socket: null as Socket | null,
  /** The phone gets everything the program sends. */
  arrive: (_message: Message) => {},
  state: (_state: "connecting" | "open" | "close") => {},
  sent: (_content: unknown, _stack: string) => {},
  /** From the phone. While the program is away it waits, and comes in later marked as old, which the wrapper leaves alone. */
  waiting: [] as Message[],
  send(message: Record<string, any>): Message {
    const one: Message = { key: { remoteJid: AMA, fromMe: false, id: newId("A") }, message, messageTimestamp: now(), pushName: "Ama" };
    if (line.socket?.open) Demo.after(160, () => line.socket?.ev.emit("messages.upsert", { type: "notify", messages: [one] })); else line.waiting.push(one);
    return one;
  },
  crash() { if (line.socket) line.socket.open = false; line.socket = null; line.state("close"); },
  drop() { line.socket?.end(DisconnectReason.connectionClosed); },
};
const shape = (content: any, options: any): Record<string, any> => {
  const context = options?.quoted ? { contextInfo: { quotedMessage: options.quoted.message, stanzaId: options.quoted.key?.id } } : {};
  if ("react" in content) return { reactionMessage: { key: content.react.key, text: content.react.text } };
  if ("pin" in content) return { pinInChatMessage: { key: content.pin, type: content.type } };
  if ("delete" in content) return { protocolMessage: { key: content.delete, type: 0 } };
  if ("forward" in content) return content.forward.message;
  if ("text" in content) return { extendedTextMessage: { text: String(content.text), ...context } };
  if ("location" in content) return { locationMessage: content.location };
  if ("image" in content) return { imageMessage: { caption: content.caption } };
  throw new Error("Invalid media type");
};
class Socket {
  ev = new EventEmitter(); open = false; user: { id: string; name: string } | undefined; authState: any;
  constructor(config: any) {
    this.authState = config.auth; if (line.socket) line.socket.open = false; line.socket = this; line.state("connecting");
    Demo.after(30, () => this.ev.emit("connection.update", { connection: "connecting" }));
    Demo.after(650, () => { if (line.socket !== this) return; this.open = true; this.user = { id: "pebble@s.whatsapp.net", name: "Pebble" }; line.state("open"); this.ev.emit("connection.update", { connection: "open" }); if (line.waiting.length) this.ev.emit("messages.upsert", { type: "append", messages: line.waiting.splice(0) }); });
  }
  async sendMessage(jid: string, content: any, options?: any): Promise<Message> {
    line.sent(content, new Error().stack ?? "");
    if (!this.open) throw new Error("Connection Closed");
    const message: Message = { key: { remoteJid: jid, fromMe: true, id: newId("B") }, message: shape(content, options), messageTimestamp: now() };
    await new Promise<void>((done) => { Demo.after(420, done); });
    if (jid === AMA) line.arrive(message);
    this.ev.emit("messages.upsert", { type: "append", messages: [message] });
    return message;
  }
  async requestPairingCode() { return "PEBB-LE42"; }
  end(statusCode: number) { if (!this.open) return; this.open = false; line.state("close"); this.ev.emit("connection.update", { connection: "close", lastDisconnect: { error: { output: { statusCode } } } }); }
}
export const makeWASocket = (config: any) => new Socket(config);
export default makeWASocket;
export function makeInMemoryStore(_options: unknown) {
  const messages = new Map<string, Message>();
  return { bind(ev: EventEmitter) { ev.on("messages.upsert", ({ messages: all }: { messages: Message[] }) => all.forEach((one) => messages.set(one.key.id, one))); }, readFromFile(_path: string) {}, writeToFile(_path: string) {}, loadMessage: async (_jid: string, id: string) => messages.get(id) };
}
