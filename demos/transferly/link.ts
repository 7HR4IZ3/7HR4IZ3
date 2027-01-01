// The connection between the two screens: the browser's own RTCPeerConnection when two of them can find each other inside this page,
// and otherwise a channel in the page with the same calls. No outside server is ever asked for a route.
const Real = window.RTCPeerConnection as typeof RTCPeerConnection | undefined;
let works: Promise<boolean> | undefined;
let real = false;

/** Tries a real connection once, before the first pairing. */
export const tryReal = () => (works ??= new Promise<boolean>((done) => {
  if (!Real) { done(false); return; }
  const [a, b] = [new Real({ iceServers: [] }), new Real({ iceServers: [] })];
  const end = (yes: boolean) => { clearTimeout(timer); real = yes; (window as unknown as { __link: string }).__link = yes ? "webrtc" : "page"; done(yes); setTimeout(() => { a.close(); b.close(); }, 50); };
  const timer = setTimeout(() => end(false), 3000);
  a.onicecandidate = ({ candidate }) => void b.addIceCandidate(candidate ?? undefined).catch(() => undefined);
  b.onicecandidate = ({ candidate }) => void a.addIceCandidate(candidate ?? undefined).catch(() => undefined);
  const channel = a.createDataChannel("try", { negotiated: true, id: 0 });
  b.createDataChannel("try", { negotiated: true, id: 0 });
  channel.onopen = () => end(true);
  void (async () => {
    await a.setLocalDescription(await a.createOffer()); await b.setRemoteDescription(a.localDescription!);
    await b.setLocalDescription(await b.createAnswer()); await a.setRemoteDescription(b.localDescription!);
  })().catch(() => end(false));
}));

const peers = new Map<string, PagePeer>();
class PageChannel extends EventTarget {
  binaryType = "arraybuffer"; readyState = "connecting"; bufferedAmount = 0; bufferedAmountLowThreshold = 0;
  far?: PageChannel;
  private line: (string | ArrayBuffer)[] = []; private moving = false;
  constructor(readonly id: number) { super(); }
  state(next: "open" | "closed") { if (this.readyState === next || this.readyState === "closed") return; this.readyState = next; this.dispatchEvent(new Event(next === "open" ? "open" : "close")); }
  send(data: string | ArrayBuffer) { if (this.readyState !== "open") throw new Error("closed"); this.line.push(typeof data === "string" ? data : data.slice(0)); this.bufferedAmount += typeof data === "string" ? data.length : data.byteLength; this.move(); }
  private move() {
    if (this.moving || !this.line.length) return;
    this.moving = true;
    setTimeout(() => {
      this.moving = false;
      for (const data of this.line.splice(0, 2)) { const was = this.bufferedAmount; this.bufferedAmount -= typeof data === "string" ? data.length : data.byteLength; if (this.far?.readyState === "open") this.far.dispatchEvent(new MessageEvent("message", { data })); if (was > this.bufferedAmountLowThreshold && this.bufferedAmount <= this.bufferedAmountLowThreshold) this.dispatchEvent(new Event("bufferedamountlow")); }
      this.move();
    }, 4);
  }
}
class PagePeer extends EventTarget {
  iceGatheringState = "complete"; connectionState = "new"; sctp = { maxMessageSize: 262144 };
  localDescription: { type: string; sdp: string } | null = null; remoteDescription: { type: string; sdp: string } | null = null;
  private name = Math.random().toString(36).slice(2, 10); private channels = new Map<number, PageChannel>();
  constructor() { super(); peers.set(this.name, this); }
  createDataChannel(_label: string, { id }: { id: number }) { const channel = new PageChannel(id); this.channels.set(id, channel); return channel; }
  private describe(type: string) { return { type, sdp: ["v=0", "a=mid:0", `a=ice-ufrag:${this.name}`, "a=ice-pwd:inside-this-page", `a=fingerprint:sha-256 ${Array(32).fill("00").join(":")}`, `a=setup:${type === "offer" ? "actpass" : "active"}`, "a=candidate:1 1 udp 1 page.local 9 typ host", ""].join("\r\n") }; }
  async createOffer() { return this.describe("offer"); }
  async createAnswer() { return this.describe("answer"); }
  async setLocalDescription(description: { type: string; sdp: string }) { this.localDescription = description; this.join(); }
  async setRemoteDescription(description: { type: string; sdp: string }) { this.remoteDescription = description; this.join(); }
  private other() { return peers.get(/^a=ice-ufrag:(.+?)\r?$/m.exec(this.remoteDescription?.sdp ?? "")?.[1] ?? ""); }
  private join() {
    const other = this.other();
    if (!this.localDescription || !other?.localDescription || other.other() !== this || this.connectionState !== "new") return;
    for (const peer of [this, other]) { peer.connectionState = "connected"; peer.channels.forEach((channel, id) => { channel.far = (peer === this ? other : this).channels.get(id); }); }
    setTimeout(() => [this, other].forEach((peer) => peer.channels.forEach((channel) => channel.state("open"))), 120);
  }
  close() { const other = this.connectionState === "connected" ? this.other() : undefined; this.connectionState = "closed"; peers.delete(this.name); [this, other].forEach((peer) => peer?.channels.forEach((channel) => setTimeout(() => channel.state("closed"), 20))); }
  async getStats() { return new Map<string, unknown>([["pair", { id: "pair", type: "candidate-pair", nominated: true, state: "succeeded", localCandidateId: "near", remoteCandidateId: "far" }], ["near", { candidateType: "host" }], ["far", { candidateType: "host" }]]); }
}
/** With no server to wait for, every address a browser has is there in a moment, though some take seconds to say that was all. */
function direct(settings?: RTCConfiguration) {
  const peer = new Real!({ ...settings, iceServers: [] });
  let enough = false;
  const state = Object.getOwnPropertyDescriptor(Real!.prototype, "iceGatheringState")!.get!;
  Object.defineProperty(peer, "iceGatheringState", { get: () => (enough ? "complete" : state.call(peer)) });
  peer.addEventListener("icecandidate", () => { if (!enough) setTimeout(() => { enough = true; peer.dispatchEvent(new Event("icegatheringstatechange")); }, 350); }, { once: true });
  return peer;
}
/** What the app gets when it makes an RTCPeerConnection. */
export function startLink() {
  window.RTCPeerConnection = function Peer(settings?: RTCConfiguration) { return real && Real ? direct(settings) : new PagePeer(); } as unknown as typeof RTCPeerConnection;
}
