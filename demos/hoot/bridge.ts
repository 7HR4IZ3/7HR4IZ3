/** Stands in for hoot-bridge, which has the radio: the same commands in and the same events out, with made-up devices on the other end. */
import { ASK_SECONDS, type Cmd, type Event, type File } from "./state";
import { Demo } from "./demo";

interface Going { id: string; device: string; peer: string; title: string; count: number; total: number; incoming: boolean; left: number; done: number; speed: number; going: boolean; at: number; bytes: number; rate: number; shown: number; tell?: (what: string, level: number) => void }
/** What the README measured: about 23 MB/s in, about 5 MB/s out. */
const IN = 23e6, OUT = 5e6;
const pause = (ms: number, fn: () => void) => Demo.after(ms, fn);

export class Bridge {
  going: Going[] = []; files: File[] = []; last = 0; up = false; visible: number | null = null; looking = false; found = false;
  constructor(private say: (e: Event) => void, private hands: { pick: () => void; folder: () => void; open: (f: File) => void; ask: (t: Going, answer: (yes: boolean) => void) => void; got: (t: Going) => void; gone: (t: Going) => void }) {}
  start() { this.say({ event: "hello", name: "my-laptop" }); this.say({ event: "radio", title: "up" }); this.up = true; this.visible = 581; this.tellVisible(); Demo.every(1000, () => this.tick()); Demo.every(40, () => this.move()); }
  private tellVisible() { this.say({ event: "visible", on: this.visible !== null && this.up, seconds: this.visible ?? 0 }); }
  private out(t: Going, event: string, more: Partial<Event> = {}): Event { return { event, id: t.id, name: t.peer, title: t.title, count: t.count, total: t.total, incoming: t.incoming, device: t.device, ...more }; }
  private raise(then: () => void) { if (this.up) return then(); this.say({ event: "radio", title: "starting" }); pause(1500, () => { this.up = true; this.say({ event: "radio", title: "up" }); then(); }); }
  private tick() {
    if (this.visible) { this.visible--; if (this.visible === 0) this.visible = null; this.tellVisible(); }
    for (const t of [...this.going]) if (t.incoming && !t.going && t.left > 0) {
      t.left--;
      if (t.left > 0) this.say(this.out(t, "asking", { seconds: t.left }));
      else { this.take(t); this.say(this.out(t, "withdrawn")); t.tell?.("none", 0); }
    }
  }
  private take(t: Going) { this.going = this.going.filter((one) => one !== t); }
  private move() {
    const now = performance.now();
    for (const t of [...this.going]) {
      if (!t.going) continue;
      const share = this.going.filter((one) => one.going && one.incoming === t.incoming).length;
      t.done = Math.min(t.total, t.done + t.speed * 0.04 * (0.75 + Math.random() * 0.5) / Math.sqrt(share));
      // The bridge's own meter: a new rate every quarter of a second, and about 15 words a second.
      const span = (now - t.at) / 1000;
      if (span >= 0.25) { const rate = (t.done - t.bytes) / span; t.rate = t.rate ? t.rate * 0.7 + rate * 0.3 : rate; t.at = now; t.bytes = t.done; }
      if (t.done < t.total) { if (now - t.shown > 66) { t.shown = now; this.say(this.out(t, "progress", { done: Math.round(t.done), rate: Math.round(t.rate) })); t.tell?.("moving", t.done / t.total); } continue; }
      this.take(t); this.say(this.out(t, "done", { done: t.total })); t.tell?.("done", 1); this.hands.got(t);
    }
  }
  /** Someone wants to send something here. */
  offer(peer: string, title: string, count: number, total: number, tell?: Going["tell"]) {
    if (this.visible === null) return false;
    const t: Going = { id: `in-${++this.last}`, device: "", peer, title, count, total, incoming: true, left: ASK_SECONDS, done: 0, speed: IN, going: false, at: 0, bytes: 0, rate: 0, shown: 0, tell };
    this.going.push(t); this.say(this.out(t, "asking", { seconds: ASK_SECONDS })); tell?.("waiting", 0); return true;
  }
  private begin(t: Going) { t.going = true; t.at = performance.now(); this.say(this.out(t, "progress")); t.tell?.("moving", 0); }
  add(files: Omit<File, "id">[]) {
    for (const f of files) if (!this.files.some((one) => one.name === f.name && one.folder === f.folder)) this.files.push({ ...f, id: ++this.last });
    this.tellFiles(); if (this.files.length && !this.looking) this.look();
  }
  private tellFiles() { this.say({ event: "files", files: this.files }); }
  private look() {
    this.looking = true;
    this.raise(() => { if (this.found) return; this.found = true; ["Jane’s iPhone", "MacBook Pro", "iPad"].forEach((name, i) => pause(900 + i * 650, () => this.say({ event: "device", id: `fe80::${i + 1}`, name, on: true }))); });
  }
  private send(device: string, name: string) {
    if (!this.files.length || this.going.some((t) => t.device === device)) return;
    const t: Going = { id: `out-${++this.last}`, device, peer: name, title: this.files[0].name, count: this.files.length, total: this.files.reduce((n, f) => n + f.size, 0), incoming: false, left: 0, done: 0, speed: OUT, going: false, at: 0, bytes: 0, rate: 0, shown: 0 };
    this.say(this.out(t, "waiting", { total: 0 })); this.going.push(t);
    const answer = (yes: boolean) => { if (!this.going.includes(t) || t.going) return; if (yes) this.begin(t); else { this.take(t); this.say(this.out(t, "declined")); } };
    this.hands.ask(t, answer);
  }
  do(c: Cmd, nameOf: (device: string) => string) {
    const t = this.going.find((one) => one.id === c.id);
    switch (c.cmd) {
      case "visible": this.raise(() => { this.visible = c.seconds ?? 0; this.tellVisible(); }); break;
      case "hide": this.visible = null; this.tellVisible(); if (!this.files.length && !this.going.length) { this.up = false; this.say({ event: "radio", title: "off" }); } break;
      case "answer": if (!t) break; if (c.accept) this.begin(t); else { this.take(t); t.tell?.("declined", 0); } break;
      case "pick": this.hands.pick(); break;
      case "remove": this.files = this.files.filter((f) => f.id !== c.file); this.tellFiles(); break;
      case "open": { const f = this.files.find((one) => one.id === c.file); if (f) this.hands.open(f); break; }
      case "clear": this.files = []; this.looking = false; this.tellFiles(); break;
      case "send": this.send(c.device!, nameOf(c.device!)); break;
      case "cancel": if (t) { this.take(t); this.say(this.out(t, "cancelled")); t.tell?.("failed", 0); this.hands.gone(t); } break;
      case "open_folder": this.hands.folder();
    }
  }
}
