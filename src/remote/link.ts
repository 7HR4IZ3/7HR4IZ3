/**
 * The line between a phone and a laptop. The two browsers talk to each other
 * directly. The site only passes one short note each way so they can meet.
 */
export type ToLaptop =
  | { t: "turn"; x: number; y: number }
  | { t: "pad"; x: number; y: number }
  | { t: "press"; b: "jump" | "use" | "carry" | "swap" | "cheer" }
  | { t: "hour"; h: number | null }
  | { t: "hold"; on: boolean };
export type ToPhone =
  | { t: "status"; name: string; hint: string; holding: boolean; hour: number; live: boolean; clock: string; held: boolean }
  | { t: "open"; href: string; label: string };
export type LinkState = "waiting" | "joining" | "on" | "lost" | "failed";

export const ROOM = /^[a-z2-9]{10}$/;
export function newRoom() {
  const letters = "abcdefghjkmnpqrstuvwxyz23456789";
  return [...crypto.getRandomValues(new Uint8Array(10))].map((value) => letters[value % letters.length]).join("");
}

const servers: RTCConfiguration = { iceServers: [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }] };
const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const slot = (room: string, name: string, round: number) => `/api/remote/${room}/${name}-${round}`;

async function leave(room: string, name: string, round: number, sdp: string) {
  const response = await fetch(slot(room, name, round), { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ sdp }) });
  if (!response.ok) throw new Error(`note ${response.status}`);
}
async function look(room: string, name: string, round: number): Promise<string | null> {
  const response = await fetch(slot(room, name, round)); // the answer itself says not to store it
  if (response.status !== 200) return null;
  const body = await response.json() as { sdp?: unknown };
  return typeof body.sdp === "string" ? body.sdp : null;
}
/** Wait until this browser knows its own addresses, so that one note is enough. */
function gathered(peer: RTCPeerConnection) {
  if (peer.iceGatheringState === "complete") return Promise.resolve();
  return Promise.race([sleep(2200), new Promise<void>((done) => { peer.addEventListener("icegatheringstatechange", () => { if (peer.iceGatheringState === "complete") done(); }); })]);
}
function opened(peer: RTCPeerConnection, channel: RTCDataChannel, ms: number) {
  return new Promise<boolean>((done) => {
    if (channel.readyState === "open") { done(true); return; }
    const timer = setTimeout(() => done(false), ms);
    channel.addEventListener("open", () => { clearTimeout(timer); done(true); });
    peer.addEventListener("connectionstatechange", () => { if (peer.connectionState === "failed") { clearTimeout(timer); done(false); } });
  });
}
/** Resolves once the other side is gone. */
function ended(peer: RTCPeerConnection, channel: RTCDataChannel) {
  return new Promise<void>((done) => {
    channel.addEventListener("close", () => done());
    peer.addEventListener("connectionstatechange", () => {
      if (peer.connectionState === "failed" || peer.connectionState === "closed") done();
      if (peer.connectionState === "disconnected") setTimeout(() => { if (peer.connectionState !== "connected") done(); }, 5000);
    });
  });
}
function parse<T>(data: unknown): T | null {
  if (typeof data !== "string" || data.length > 2000) return null;
  try { const value = JSON.parse(data) as unknown; return value && typeof value === "object" ? value as T : null; } catch { return null; }
}

class Line<Out, In> {
  protected peer: RTCPeerConnection | null = null;
  protected channel: RTCDataChannel | null = null;
  protected closed = false;
  state: LinkState = "waiting";
  constructor(protected room: string, private onState: (state: LinkState) => void, private onMessage: (message: In) => void) {}
  protected say(state: LinkState) { if (!this.closed && state !== this.state) { this.state = state; this.onState(state); } }
  protected use(peer: RTCPeerConnection, channel: RTCDataChannel) {
    this.peer = peer; this.channel = channel;
    channel.addEventListener("message", (event) => { const message = parse<In>(event.data); if (message && !this.closed) this.onMessage(message); });
  }
  send(message: Out) { if (this.channel?.readyState === "open" && this.channel.bufferedAmount < 16000) this.channel.send(JSON.stringify(message)); }
  close() { this.closed = true; this.channel?.close(); this.peer?.close(); }
}

/** The laptop's end. It leaves a note for each round and waits for the phone to answer it. */
export class LaptopLine extends Line<ToPhone, ToLaptop> {
  async run() {
    // A note can only be left once, so make sure this end is really staying.
    await sleep(60);
    for (let round = 0; round < 60 && !this.closed; round += 1) {
      const peer = new RTCPeerConnection(servers);
      const channel = peer.createDataChannel("remote");
      this.use(peer, channel);
      try {
        await peer.setLocalDescription(await peer.createOffer());
        await gathered(peer);
        if (this.closed) break;
        await leave(this.room, "offer", round, peer.localDescription!.sdp);
        let answer: string | null = null;
        for (let tries = 0; !answer && !this.closed; tries += 1) {
          await sleep(tries < 90 ? 1100 : 4000);
          if (document.hidden && tries > 90) continue;
          answer = await look(this.room, "answer", round).catch(() => null);
        }
        if (this.closed) return;
        this.say("joining");
        await peer.setRemoteDescription({ type: "answer", sdp: answer! });
        if (await opened(peer, channel, 14000)) { this.say("on"); await ended(peer, channel); this.say("lost"); } else this.say("failed");
      } catch { this.say("failed"); await sleep(1500); }
      peer.close();
    }
  }
}

/** The phone's end. It answers the newest note nobody has answered. */
export class PhoneLine extends Line<ToLaptop, ToPhone> {
  async run() {
    // A note can only be left once, so make sure this end is really staying.
    await sleep(60);
    let round = 0;
    for (let tries = 0; !this.closed && tries < 400; tries += 1) {
      const peer = new RTCPeerConnection(servers);
      try {
        while (await look(this.room, "answer", round)) round += 1;
        const offer = await look(this.room, "offer", round);
        if (this.closed) break;
        if (!offer) { peer.close(); if (tries > 12 && this.state === "waiting") this.say("lost"); await sleep(1100); continue; }
        this.say("joining");
        const channel = new Promise<RTCDataChannel>((done) => peer.addEventListener("datachannel", (event) => done(event.channel)));
        await peer.setRemoteDescription({ type: "offer", sdp: offer });
        await peer.setLocalDescription(await peer.createAnswer());
        await gathered(peer);
        if (this.closed) break;
        await leave(this.room, "answer", round, peer.localDescription!.sdp);
        round += 1;
        const made = await Promise.race([channel, sleep(14000).then(() => null)]);
        if (made) {
          this.use(peer, made);
          if (await opened(peer, made, 8000)) { this.say("on"); tries = 0; await ended(peer, made); this.say("lost"); } else this.say("failed");
        } else this.say("failed");
      } catch { this.say("failed"); await sleep(1500); }
      peer.close();
    }
  }
}
