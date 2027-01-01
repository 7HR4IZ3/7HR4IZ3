import type { Kind } from "@/content/kinds";
import { codeFor, frame, PIECES, readPiece, tilt, type Piece } from "@/stage/crooked";
import { duckling, icon, pass, scatter, type Icon } from "@/stage/emotes";
import type { Agent, Ledge, Stage, Step } from "@/stage/engine";
import { cast, kindOf, names, type Who } from "@/stage/sprites";
import { Temper } from "@/stage/temper";

/**
 * What the five do to the page, to each other and to a visitor who bothers them.
 * Things get knocked crooked, Thraize notices and types them straight again, and
 * anyone who is clicked reacts. None of it covers the page: clicks are read from
 * the document, after links and controls have had theirs.
 */
type By = "mouse" | "touch" | "key";
type Point = { x: number; y: number };
export type Feeling = "good" | "bad" | "ask";

const between = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const play = (anim: string, seconds: number, flip?: boolean): Step => ({ do: "play", anim, for: seconds, flip });
/** Anything that has its own use for a click. */
const CONTROLS = "a, button, input, textarea, select, option, summary, label, iframe, video, audio, [contenteditable], [role=button], [role=slider], [role=application], .bcast__screen, .deck, .pad, .site-header";
const SEATED = new Set(["type", "sit", "peek", "spot", "shoo", "shut", "duck", "hide", "smug", "rest", "sleep", "cheer", "talk", "work"]);
const FEELS: Record<string, string> = { peek: "looks up", sip: "looks up", spot: "is startled", shoo: "waves you off", shut: "shuts the laptop", duck: "throws a rubber duck", hide: "turns away", off: "walks off", curse: "turns your pointer into a duck", poke: "reacts", burst: "has had enough" };

export class Mischief {
  /** Everything big enough to be knocked, and what is crooked now. */
  private pieces: Piece[] = [];
  private broken: Piece[] = [];
  private mending = false;
  private writing = "";
  private tempers = new Map<Agent, Temper>();
  private until = new Map<Agent, number>();
  private emotes = new Map<Agent, { el: HTMLElement; timer: number }>();
  private tag = document.createElement("code");
  private nextSlip = 9;
  private nextGlance = 0;
  private moved = 0;
  private reacted = -9;
  private pointer: (Point & { at: number; fine: boolean }) | null = null;
  private down: (Point & { at: number; target: Element | null; piece: Piece | null; from: number; dragging: boolean }) | null = null;
  private timers = new Set<number>();
  /** The focusable control that follows whoever is picked, for people without a mouse. */
  private hand: HTMLElement | null = null;
  picked: Who = "thraize";
  said = "";
  /** The line he is typing to put something right, for the television. */
  onFix: ((line: string | null) => void) | null = null;

  constructor(private stage: Stage) {
    this.tag.className = "fix-tag"; this.tag.hidden = true;
    stage.root.layer.append(this.tag);
    this.listen(true);
  }
  dispose() {
    this.listen(false);
    this.timers.forEach((timer) => clearTimeout(timer));
    this.straighten();
    this.tag.remove();
    this.emotes.forEach(({ el }) => el.remove());
    for (const name of ["poke", "duck", "grab"]) delete document.documentElement.dataset[name];
  }
  private later(seconds: number, run: () => void) { const timer = window.setTimeout(() => { this.timers.delete(timer); run(); }, seconds * 1000); this.timers.add(timer); return timer; }
  private get thraize() { return this.stage.agents.find((one) => one.who === "thraize"); }
  /** Still in the middle of taking something personally. */
  cross(agent: Agent) { return (this.until.get(agent) ?? 0) > this.stage.time; }
  private temper(agent: Agent) { let one = this.tempers.get(agent); if (!one) { one = new Temper(); this.tempers.set(agent, one); } return one; }
  private seated(agent: Agent) { return agent.here && !!agent.ledge && !agent.rope && !agent.air && SEATED.has(agent.anim); }
  /** Sitting where his legs can hang, and standing where they can't. */
  private sits(me: Agent) { return !!me.ledge?.sit.some(([a, b]) => me.x >= a - 2 && me.x <= b + 2); }
  private keys(me: Agent) { return this.sits(me) ? "type" : "work"; }
  private act(agent: Agent, steps: Step[]) {
    this.until.set(agent, this.stage.time + steps.reduce((sum, step) => sum + ("for" in step ? step.for : 0.6), 0));
    void this.stage.run(agent, steps);
  }
  private screen(agent: Agent): Point { return { x: agent.x, y: agent.y - this.stage.top }; }
  private head(agent: Agent): Point { return { x: agent.x, y: agent.y + agent.puppet.box.top * 0.7 }; }
  private seen(agent: Agent) { return agent.here && agent.shy >= 0 && !agent.puppet.el.hidden; }

  emote(agent: Agent, name: Icon, seconds = 1.5) {
    const old = this.emotes.get(agent);
    if (old) { clearTimeout(old.timer); old.el.remove(); }
    const el = icon(name);
    this.emotes.set(agent, { el, timer: this.later(seconds, () => { el.remove(); if (this.emotes.get(agent)?.el === el) this.emotes.delete(agent); }) });
    this.stage.wake();
  }
  private throwBits(agent: Agent, kind: Parameters<typeof scatter>[1], count: number, reach?: number) {
    if (this.stage.calm) return;
    const { x, y } = this.head(agent);
    scatter(this.stage.root.layer, kind, x, y, count, reach);
  }

  /* ---------- things that go crooked, and the one who puts them right ---------- */

  /** Called when the page has been read again. What is crooked keeps the place it had. */
  measured() {
    const { top, mode } = this.stage;
    if (mode === "held") { this.straighten(); return; }
    this.broken = this.broken.filter((piece) => { if (piece.el.isConnected) return true; piece.box?.remove(); return false; });
    this.pieces = [...this.stage.root.sheet.querySelectorAll<HTMLElement>(PIECES)].flatMap((el) => this.broken.find((one) => one.el === el) ?? readPiece(el, top) ?? []);
  }
  private straighten() { for (const piece of this.broken) { tilt(piece, 0); piece.box?.remove(); piece.box = null; } this.broken = []; this.say(""); }
  /** A new page has come. */
  arrive() { this.straighten(); }
  private say(line: string) {
    if (line === this.writing) return;
    this.writing = line;
    this.tag.textContent = /rotate="[^"]*"?/.exec(line)?.[0] ?? "";
    this.onFix?.(line || null);
  }

  /** Something has been bumped. It swings a little and stays crooked until it is fixed. */
  knock(piece: Piece, way = Math.random() < 0.5 ? -1 : 1, hard = 1) {
    const { stage } = this;
    if (stage.calm || stage.mode === "held" || !piece.el.isConnected || stage.time - piece.knocked < 0.5 || (!this.broken.includes(piece) && this.broken.length > 2)) return false;
    piece.knocked = stage.time;
    if (!this.broken.includes(piece)) this.broken.push(piece);
    const from = piece.turn;
    const to = clamp(from + way * piece.most * between(0.7, 1) * hard, -piece.most, piece.most);
    void stage.tween(0.5, (k) => { if (this.broken.includes(piece)) tilt(piece, from + (to - from) * (1 - Math.cos(k * 14) * (1 - k) ** 2)); });
    void this.mend();
    return true;
  }
  /** A piece that has just been brought in is sometimes put down crooked. */
  landed(els: HTMLElement[]) {
    if (this.broken.length || Math.random() > 0.3) return;
    this.later(0.1, () => { const piece = this.pieces.find((one) => els.includes(one.el)); if (piece) this.knock(piece, undefined, 0.7); });
  }

  private async mend() {
    if (this.mending) return;
    this.mending = true;
    const { stage } = this;
    let waited = 0;
    while (this.broken.length && !stage.stopped) {
      await stage.wait(0.35);
      waited += 0.35;
      const piece = this.broken.find((one) => stage.inView(one.y + one.h / 2, 20)) ?? this.broken[0];
      if (!piece || this.down?.dragging) continue;
      if (!piece.el.isConnected) { this.broken = this.broken.filter((one) => one !== piece); continue; }
      const far = !stage.inView(piece.y + piece.h / 2, stage.height);
      const me = this.thraize;
      // Nobody is looking, or he isn't free to come, so it just gets done.
      if (far || waited > 14 || !me || me === stage.me) { if (!far && waited < 3) continue; await this.back(piece, null); waited = 0; continue; }
      if (stage.building || !stage.inView(piece.y + piece.h / 2, 20) || this.cross(me)) { if (this.cross(me)) waited = 0; continue; }
      if (!this.seated(me)) { if (!me.steps.length || me.shy < 0) this.code(me); continue; }
      if (stage.time - piece.knocked < 0.7) continue;
      waited = 0;
      this.emote(me, "bang", 1.3);
      const side = piece.x + piece.w / 2 < me.x;
      void stage.run(me, [play("spot", 0.6), play("peek", 0.5, side), play(this.keys(me), 90, side)]);
      await stage.wait(1);
      await this.back(piece, me);
      if (!this.cross(me) && me !== stage.me) { this.emote(me, "tick", 1.2); void stage.run(me, [play("smug", 1.4)]); }
      this.nextSlip = stage.time + between(12, 24);
      this.later(0.7, () => { if (!this.broken.length) this.say(""); });
    }
    this.mending = false;
  }
  /** The number in the line runs down to nothing, and the piece goes with it. */
  private async back(piece: Piece, me: Agent | null) {
    const { stage } = this;
    const away = () => !!me && (this.cross(me) || !this.seated(me) || me.anim !== this.keys(me));
    if (me) {
      frame(piece, stage.root.layer);
      const line = codeFor(piece);
      await stage.tween(0.7, (k) => this.say(line.slice(0, Math.max(1, Math.round(k * line.length)))));
      await stage.wait(0.2);
    }
    let stuck = 0;
    while (Math.abs(piece.turn) > 0.04 && piece.el.isConnected && this.broken.includes(piece)) {
      if (away() || this.down?.piece === piece) {
        await stage.wait(0.2);
        if (me && !this.cross(me) && me !== stage.me && (stuck += 0.2) > 0.6) { if (this.seated(me)) void stage.run(me, [play(this.keys(me), 90)]); else if (!me.steps.length) this.code(me); if (stuck > 8) break; }
        if (me === stage.me) break;
        continue;
      }
      stuck = 0;
      const before = piece.turn;
      const by = Math.min(Math.abs(before), Math.max(0.5, Math.abs(before) * 0.16));
      await stage.tween(me ? 0.09 : 0.03, (k) => { if (Math.abs(piece.turn - before) <= by + 0.01) tilt(piece, before - Math.sign(before) * by * k); });
      if (me) this.say(codeFor(piece));
    }
    tilt(piece, 0);
    if (me) this.say(codeFor(piece));
    this.broken = this.broken.filter((one) => one !== piece);
    const { box } = piece;
    piece.box = null;
    if (box) { box.dataset.done = ""; this.later(0.45, () => box.remove()); }
  }

  /** The visitor is changing the code, and it is his code. */
  edited() {
    const me = this.thraize;
    if (!me || !this.seated(me) || this.cross(me)) return;
    this.emote(me, "ask", 1.4);
    void this.stage.run(me, [play("spot", 0.5), play("peek", 1), play(this.keys(me), 3)]);
  }

  /* ---------- Thraize, who is always coding ---------- */

  /** Find him an edge and keep him at it. */
  code(me: Agent) {
    const { stage } = this;
    if (stage.calm) { if (!stage.inView(me.y - 20, 10) || !me.ledge || !me.here) stage.sitDown(me); me.anim = this.keys(me); me.hold = 0.5; return; }
    const ledge = me.ledge;
    const ok = me.here && ledge && stage.inView(me.y - 30, 0) && me.y - stage.unit * 1.5 > stage.top + stage.head - 4 && stage.spanAt(ledge, me.x);
    const seat = ok && ledge.stuck === undefined && stage.time - this.moved > 6 ? stage.seatFor() : undefined;
    const better = !!seat && ok && (seat.ledge.stuck !== undefined || (!this.sits(me) && seat.ledge.sit.some(([a, b]) => seat.x >= a && seat.x <= b)));
    if (!ok || better) { this.moved = stage.time; stage.sitDown(me); return; }
    if (stage.coder === "type" || this.writing) { void stage.run(me, [play(this.keys(me), 90)]); return; }
    if (!this.sits(me)) { void stage.run(me, [play("work", between(5, 9), false)]); return; }
    if (stage.coder === "sip") { void stage.run(me, [play(Math.random() < 0.6 ? "rest" : "peek", between(1.5, 3))]); return; }
    const late = stage.now < 4.6;
    const roll = Math.random();
    const steps = roll < 0.6 ? [play("type", between(6, 13), false)] : roll < 0.8 ? [play("sit", between(2.5, 4.5))] : late && roll > 0.93 ? [play("sleep", between(7, 12))] : [play("rest", 2.7), play("type", between(4, 7))];
    void stage.run(me, steps);
  }

  /* ---------- what each of the others likes to do ---------- */

  private friends(agent: Agent, reach: number) {
    return this.stage.agents.filter((one) => one !== agent && one !== this.stage.me && this.seen(one) && !one.busy && !one.rope && !one.air && !this.cross(one) && one.steps[0]?.do !== "walk" && Math.hypot(one.x - agent.x, (one.y - agent.y) * 1.3) < reach).sort((a, b) => Math.abs(a.x - agent.x) - Math.abs(b.x - agent.x));
  }
  private thank(friend: Agent, name: Icon, by: Agent) {
    if (!this.seen(friend) || friend.busy || this.cross(friend)) return;
    this.emote(friend, name);
    if (friend.who === "thraize") { if (!this.writing) void this.stage.run(friend, [play("peek", 1.2, by.x < friend.x)]); } else void this.stage.run(friend, [play("cheer", 1, by.x < friend.x)]);
  }
  /** Returns true if they found something of their own to do. */
  habit(agent: Agent): boolean {
    const { stage } = this;
    const { ledge } = agent;
    if (stage.calm || stage.building || !ledge) return false;
    if ((agent.who === "mac" || agent.who === "hoot") && stage.time > this.nextSlip && !this.broken.length && this.slip(agent)) return true;
    if (Math.random() > 0.4) return false;
    const friend = this.friends(agent, 420)[0];
    if (agent.who === "kai") {
      // He asks first, and waits for an answer.
      this.emote(agent, "ask", 2.6);
      const side = friend ? friend.x < agent.x : undefined;
      void stage.run(agent, [play("rest", 2.8, side), { do: "call", run: () => { if (friend && this.seen(friend)) this.thank(friend, "tick", agent); } }, play("rest", 0.8, side), ...(friend ? [play("cheer", 1.1)] : [play("idle", 1)])]);
      return true;
    }
    if (agent.who === "hoot" && friend) {
      // A letter from one of them to another.
      const give: Step[] = [play("work", 0.5, friend.x < agent.x), { do: "call", run: () => { if (this.seen(friend)) { const from = this.head(agent); void pass(stage.root.layer, icon("letter"), from, this.head(friend), 46, 0.7).then(() => this.thank(friend, "letter", agent)); this.clearIcons(1); } } }, play("work", 0.6), play("idle", 0.8)];
      void stage.run(agent, give);
      return true;
    }
    if (agent.who === "mac") {
      // Panels that only he can see, nearly.
      void stage.run(agent, [play("work", between(3, 5))]);
      this.panels(agent);
      return true;
    }
    if (agent.who === "whot" && friend) {
      void stage.run(agent, [play("rest", 0.6, friend.x < agent.x), { do: "call", run: () => { if (this.seen(friend)) { void pass(stage.root.layer, icon("card"), this.head(agent), this.head(friend), 30, 0.6).then(() => this.thank(friend, "card", agent)); this.clearIcons(1); } } }, play("rest", 1.2), play("idle", 0.6)]);
      return true;
    }
    return false;
  }
  /** Thrown icons end where they land. */
  private clearIcons(seconds: number) { this.later(seconds, () => this.stage.root.layer.querySelectorAll(":scope > .emote:not([data-held])").forEach((el) => el.remove())); }
  private panels(agent: Agent) {
    const { unit } = this.stage;
    for (let index = 0; index < 3; index += 1) {
      const el = document.createElement("i");
      el.className = "bit"; el.dataset.bit = "panel";
      this.stage.root.layer.append(el);
      const side = agent.flip ? -1 : 1;
      const x = agent.x + side * unit * (0.75 + index * 0.45) - 15;
      const y = agent.y - unit * (1.55 - (index % 2) * 0.5);
      const gone = () => el.remove();
      void el.animate([{ transform: `translate(${x - side * 20}px,${y + 12}px) scale(.3)`, opacity: 0 }, { transform: `translate(${x}px,${y}px) scale(1)`, opacity: 0.9, offset: 0.2 }, { transform: `translate(${x}px,${y - 4}px) scale(1)`, opacity: 0.9, offset: 0.8 }, { transform: `translate(${x}px,${y - 10}px) scale(.8)`, opacity: 0 }], { duration: 2600, delay: 300 + index * 450, easing: "ease-out", fill: "backwards" }).finished.then(gone, gone);
    }
  }

  /** Mac, who can't see where the hands go, or Hoot, who lands on things. */
  private slip(agent: Agent): boolean {
    const { stage } = this;
    const { ledge } = agent;
    if (!ledge) return false;
    const span = stage.spanAt(ledge, agent.x);
    const ready = this.pieces.filter((piece) => stage.inView(piece.y + piece.h / 2, -10) && !piece.turn && piece.el.isConnected);
    const oops = (piece: Piece, way: number): Step => ({ do: "call", run: () => { if (!this.broken.length && stage.time > this.nextSlip && this.knock(piece, way)) { this.emote(agent, agent.who === "mac" ? "spark" : "sweat", 1.3); this.until.set(agent, stage.time + 0.9); } } });
    if (span) {
      const [low, high] = stage.lane(agent, ledge, span);
      for (const piece of ready) {
        // Along the same line, as far as they can go towards it.
        const level = piece.y < agent.y + 8 && piece.y + piece.h > agent.y - stage.unit * 1.7;
        if (!level) continue;
        const middle = piece.x + piece.w / 2;
        const x = clamp(middle, Math.max(low, 20), Math.max(low, 20, Math.min(high, stage.width - 20)));
        const gap = x < piece.x ? piece.x - x : x > piece.x + piece.w ? x - piece.x - piece.w : 0;
        if (gap > stage.unit * 1.1) continue;
        const way = x < middle ? 1 : -1;
        void stage.run(agent, [{ do: "walk", x, quick: 1.5 }, oops(piece, way), play("poke", 0.8, way < 0), play("idle", 1)]);
        return true;
      }
    }
    // Or from above, onto the top of the letters.
    const spots = stage.spots(agent).filter((spot) => spot.ledge !== ledge && spot.ledge.key.startsWith("t"));
    for (const spot of spots) {
      const x = stage.spotIn(agent, spot.ledge, spot.span);
      const piece = x === null ? undefined : ready.find((one) => x > one.x - 10 && x < one.x + one.w + 10 && Math.abs(one.y - spot.ledge.y) < one.h * 0.6);
      if (x === null || !piece || (stage.wardrobe?.flies(agent.who) ? stage.passes(agent.x, agent.y, x, spot.ledge.y) > 4 : !stage.clear(agent, x, stage.top + stage.head, spot.ledge.y - 2))) continue;
      const way = x < piece.x + piece.w / 2 ? -1 : 1;
      if (agent.who === "mac") stage.warp(agent, x, stage.top + stage.head - 6, null);
      void stage.run(agent, [{ do: "climb", x, y: spot.ledge.y, to: spot.ledge }, { do: "call", run: () => { const now = stage.fresh(spot.ledge); agent.ledge = now; agent.y = now.y; } }, oops(piece, way), play("poke", 0.8), play("idle", 1)]);
      return true;
    }
    return false;
  }

  /* ---------- being bothered ---------- */

  poke(agent: Agent, by: By, at: Point | null = null) {
    const { stage } = this;
    if (agent === stage.me || !this.seen(agent)) return;
    const { time } = stage;
    const temper = this.temper(agent);
    const heat = temper.poke(time);
    stage.wardrobe?.want(agent.who);
    // With their hands full they only have time for a look.
    if (agent.busy || agent.rope || agent.air || !agent.ledge) { this.emote(agent, heat > 2 ? "cross" : "sweat"); this.tell(agent, "poke", by); return; }
    if (agent.who === "thraize") { this.pester(agent, heat, temper, by, at); return; }
    const side = at ? at.x < agent.x : undefined;
    if (heat < 3) {
      this.act(agent, [play("poke", 0.9, side)]);
      this.emote(agent, ({ kai: "ask", hoot: "bang", mac: "sweat", whot: "card" } as const)[agent.who as "kai"]);
      if (agent.who === "whot" && at && by !== "key" && !stage.calm) { void pass(stage.root.layer, icon("card"), this.head(agent), { x: at.x, y: at.y + stage.top - 30 }, 30, 0.5); this.clearIcons(0.9); }
      this.tell(agent, "poke", by);
      return;
    }
    temper.settle(time);
    this.act(agent, [play("burst", 1.5), play("idle", 1.2)]);
    this.emote(agent, ({ kai: "cross", hoot: "cross", mac: "spark", whot: "heart" } as const)[agent.who as "kai"], 2);
    this.throwBits(agent, ({ kai: "bolt", hoot: "letter", mac: "star", whot: "card" } as const)[agent.who as "kai"], agent.who === "whot" ? 11 : 8);
    this.tell(agent, "burst", by);
  }

  private pester(me: Agent, heat: number, temper: Temper, by: By, at: Point | null) {
    const { stage } = this;
    if (!this.seated(me)) { this.emote(me, heat > 2 ? "cross" : "dots"); this.tell(me, "peek", by); return; }
    const side = at ? at.x < me.x : undefined;
    const most = stage.building ? 4 : 7;
    const mood = Math.min(heat, most);
    const what = mood === 1 ? temper.vary(["peek", "sip"]) : mood === 2 ? temper.vary(["spot", "peek"]) : mood === 3 ? temper.vary(["shoo", "spot"]) : mood === 4 ? temper.vary(["shut", "shoo"]) : mood === 5 ? "duck" : mood === 6 ? temper.vary(["hide", "off"]) : "curse";
    if (what === "peek") { this.act(me, [play("peek", 1.3, side)]); this.emote(me, mood > 1 ? "ask" : "dots"); }
    else if (what === "sip") { this.act(me, [play("peek", 0.5, side), play("rest", 1.4, side)]); this.emote(me, "dots"); }
    else if (what === "spot") { this.act(me, [play("spot", 0.7, side), play("peek", 0.7, side)]); this.emote(me, "bang"); }
    else if (what === "shoo") { this.act(me, [play("shoo", 1.5, side)]); this.emote(me, mood > 3 ? "cross" : "sweat"); }
    else if (what === "shut") { this.act(me, [play("shut", 2.4, side)]); this.emote(me, "cross", 2.2); }
    else if (what === "duck") { this.act(me, [play("duck", 0.9, side), play("shut", 1.1, side)]); this.emote(me, "cross"); this.fling(me, at, 0.4); }
    else if (what === "hide") { this.act(me, [play("hide", 4)]); this.emote(me, "dots", 3.4); }
    else if (what === "off") this.walkOff(me);
    else {
      this.act(me, [play("duck", 0.8, side), play("smug", 2.6, side)]);
      this.emote(me, "duck", 2.6);
      temper.settle(stage.time, 2);
      if (by === "mouse" && !stage.calm && matchMedia("(pointer: fine)").matches) {
        document.documentElement.dataset.duck = "";
        this.later(5, () => { delete document.documentElement.dataset.duck; });
      } else for (let index = 0; index < 3; index += 1) this.fling(me, at, 0.3 + index * 0.16);
    }
    this.tell(me, what === "curse" && by !== "mouse" ? "duck" : what, by);
  }
  private walkOff(me: Agent) {
    const { stage } = this;
    const { ledge } = me;
    const span = ledge && stage.spanAt(ledge, me.x);
    this.emote(me, "cross", 2);
    if (!ledge || stage.calm) { this.act(me, [play("hide", 3)]); return; }
    const [low, high] = span ? stage.lane(me, ledge, span) : [me.x - 60, me.x + 60];
    const left = me.x - low > high - me.x;
    const to = clamp(left ? low : high, Math.max(ledge.x0, me.x - 320), Math.min(ledge.x1, me.x + 320));
    this.act(me, [{ do: "walk", x: to, quick: 1.9 }, play("idle", 0.4), { do: "call", run: () => { this.moved = stage.time; stage.slip(me, 2.4); } }]);
    this.until.set(me, stage.time + Math.abs(to - me.x) / 90 + 1.5);
  }
  /** A rubber duck, thrown at the pointer. It bounces off and falls out of view. */
  private fling(me: Agent, at: Point | null, wait: number) {
    const { stage } = this;
    if (stage.calm) return;
    this.later(wait, () => {
      if (!this.seen(me)) return;
      const from = this.screen(me);
      from.y += me.puppet.box.top * 0.9;
      const now = this.pointer && stage.time - this.pointer.at < 6 ? this.pointer : at;
      const to = { x: (now?.x ?? from.x + (me.flip ? -160 : 160)) - 15, y: (now?.y ?? from.y + 30) - 15 };
      const el = duckling();
      const home = stage.root.pin;
      void pass(home, el, { x: from.x - 15, y: from.y - 15 }, to, 70, 0.5).then(() => {
        const way = Math.sign(to.x - from.x) || 1;
        const drop = window.innerHeight - to.y + 60;
        return el.animate([{ transform: `translate(${to.x}px,${to.y}px) scale(1.25,.75)`, easing: "ease-out" }, { transform: `translate(${to.x - way * 34}px,${to.y - 46}px) rotate(${-way * 120}deg)`, offset: 0.3, easing: "ease-in" }, { transform: `translate(${to.x - way * 96}px,${to.y + drop}px) rotate(${-way * 460}deg)` }], { duration: 1000, fill: "forwards" }).finished;
      }).then(() => el.remove(), () => el.remove());
    });
  }

  /** The television, or anything else, can tell the crew how something went. Whoever's kind it is comes to see. */
  react(kind: Kind, mood: Feeling) {
    const { stage } = this;
    if (stage.time - this.reacted < 2.5 || stage.building) return;
    const agent = stage.agents.find((one) => kindOf[one.who] === kind) ?? this.thraize;
    if (!agent || agent === stage.me || agent.busy || agent.air || this.cross(agent)) return;
    this.reacted = stage.time;
    const show = () => {
      this.emote(agent, mood === "good" ? "spark" : mood === "bad" ? "sweat" : "ask", 1.8);
      if (agent.who === "thraize") { if (!this.writing) void stage.run(agent, [play(mood === "good" ? "smug" : mood === "bad" ? "spot" : "peek", 1.3)]); }
      else void stage.run(agent, [play(mood === "good" ? "cheer" : mood === "bad" ? "poke" : "rest", 1.5)]);
    };
    const set = stage.ledges.find((ledge) => ledge.stuck !== undefined);
    if (stage.calm || !set || !stage.inView(set.y - 20) || agent.ledge === set || agent.who === "thraize" || agent.rope) { if (this.seen(agent)) show(); return; }
    const spot = stage.spots(agent).find((one) => one.ledge === set);
    const x = spot && stage.spotIn(agent, set, spot.span);
    if (x === undefined || x === null) { if (this.seen(agent)) show(); return; }
    // Hoot can fly from where they are. The others come down from above.
    if (!stage.wardrobe?.flies(agent.who) || !agent.here) stage.warp(agent, x, stage.top + stage.head - 6, null);
    void stage.run(agent, [{ do: "climb", x, y: set.y, to: set }, { do: "call", run: () => { const now = stage.fresh(set); agent.ledge = now; agent.y = now.y; show(); } }]);
  }

  /* ---------- the mouse, a finger, or the keyboard ---------- */

  private listen(on: boolean) {
    const change = on ? "addEventListener" : "removeEventListener";
    document[change]("pointerdown", this.onDown as EventListener);
    document[change]("pointermove", this.onMove as EventListener, { passive: true } as AddEventListenerOptions);
    document[change]("pointerup", this.onUp as EventListener);
    document[change]("pointercancel", this.onCancel);
    document[change]("mousedown", this.onPress);
    document.documentElement[change]("pointerleave", this.onLeave);
  }
  /** Who is drawn at this point of the screen. */
  private under(x: number, y: number) {
    const { top } = this.stage;
    return this.stage.agents.findLast((one) => { const { box } = one.puppet; return this.seen(one) && one !== this.stage.me && x > one.x + box.left - 5 && x < one.x + box.right + 5 && y > one.y - top + box.top - 5 && y < one.y - top + box.bottom + 3; });
  }
  private busyWith(target: EventTarget | null) { return !(target instanceof Element) || !!target.closest(CONTROLS); }
  private numeralAt(x: number, y: number, target: Element) {
    if (target.closest("p, h1, h2, h3, h4, li, dl, .frontpage-project__copy")) return null;
    const at = y + this.stage.top;
    return this.pieces.find((piece) => piece.kind === "Number" && x > piece.x && x < piece.x + piece.w && at > piece.y && at < piece.y + piece.h) ?? null;
  }
  private onDown = (event: PointerEvent) => {
    this.down = null;
    if (!event.isPrimary || event.button !== 0 || this.stage.mode === "held" || this.busyWith(event.target)) return;
    const target = event.target as Element;
    const { clientX: x, clientY: y } = event;
    const piece = this.stage.calm || this.under(x, y) ? null : this.numeralAt(x, y, target);
    this.down = { x, y, at: performance.now(), target, piece, from: piece?.turn ?? 0, dragging: false };
  };
  /** Pulling a numeral mustn't select the page. Everything else selects as it always did. */
  private onPress = (event: Event) => { if (this.down?.piece && (event as MouseEvent).button === 0) event.preventDefault(); };
  private onMove = (event: PointerEvent) => {
    const { down, stage } = this;
    const { clientX: x, clientY: y } = event;
    if (event.pointerType !== "mouse") return;
    this.pointer = { x, y, at: stage.time, fine: true };
    if (down?.piece && event.buttons) {
      const { piece } = down;
      if (!down.dragging && Math.hypot(x - down.x, y - down.y) > 4) { down.dragging = true; if (!this.broken.includes(piece)) this.broken.push(piece); this.hint("grab", true); }
      if (down.dragging) { piece.knocked = stage.time; tilt(piece, clamp(down.from + (x - down.x) * 0.09 + (y - down.y) * 0.05, -24, 24)); }
      return;
    }
    const over = !this.busyWith(event.target) && stage.mode !== "held" ? this.under(x, y) : undefined;
    this.hint("poke", !!over || (!stage.calm && !this.busyWith(event.target) && !!this.numeralAt(x, y, event.target as Element)));
    // He notices someone hovering about.
    const me = this.thraize;
    if (!me || stage.calm || stage.building || this.writing || stage.time < this.nextGlance || !this.seated(me) || me.anim !== this.keys(me) || this.cross(me)) return;
    const at = this.screen(me);
    if (Math.hypot(at.x - x, at.y - stage.unit * 0.7 - y) < stage.unit * 2.6) { this.nextGlance = stage.time + between(5, 9); void stage.run(me, [play("peek", 0.9, x < at.x), play(this.keys(me), between(4, 7), false)]); }
  };
  private hint(name: "poke" | "grab", on: boolean) { const { dataset } = document.documentElement; if ((dataset[name] !== undefined) !== on) { if (on) dataset[name] = ""; else delete dataset[name]; } }
  private onLeave = () => { this.pointer = null; this.hint("poke", false); };
  private onCancel = () => { this.down = null; this.hint("grab", false); };
  private onUp = (event: PointerEvent) => {
    const { down, stage } = this;
    this.down = null;
    if (!down) return;
    if (down.dragging) { this.hint("grab", false); void this.mend(); return; }
    const { clientX: x, clientY: y } = event;
    if (performance.now() - down.at > 500 || Math.hypot(x - down.x, y - down.y) > 7 || this.busyWith(event.target) || getSelection()?.isCollapsed === false) return;
    const by = event.pointerType === "mouse" ? "mouse" : "touch";
    const agent = this.under(x, y);
    if (agent) { this.poke(agent, by, { x, y }); return; }
    if (stage.calm || stage.building) return;
    const el = (event.target as Element).closest<HTMLElement>(PIECES);
    const piece = down.piece ?? this.pieces.find((one) => one.el === el);
    if (piece) this.knock(piece, x < piece.x + piece.w / 2 ? -1 : 1);
  };

  /** Hand over the control that follows them about. */
  hold(hand: HTMLElement | null) { this.hand = hand; }
  focus() { const first = this.stage.agents.find((one) => one.who === this.picked); if (!first || !this.seen(first) || !this.stage.inView(first.y - 20)) this.choose(1); this.stage.wake(); }
  /** The next of them, or the one before, among those in view. */
  choose(way: 1 | -1) {
    const from = cast.indexOf(this.picked);
    for (let index = 1; index <= cast.length; index += 1) {
      const who = cast[(from + way * index + cast.length * 2) % cast.length];
      const agent = this.stage.agents.find((one) => one.who === who);
      if (agent && this.seen(agent) && this.stage.inView(agent.y - 20)) { this.picked = who; break; }
    }
    this.stage.tell(); this.stage.wake();
  }
  pokePicked() {
    const agent = this.stage.agents.find((one) => one.who === this.picked);
    if (agent && this.seen(agent)) this.poke(agent, "key"); else this.choose(1);
  }
  private tell(agent: Agent, what: string, by: By) {
    if (by !== "key") return;
    this.said = `${names[agent.who]} ${FEELS[what] ?? "reacts"}`;
    this.stage.tell();
  }

  /* ---------- drawing ---------- */

  paint() {
    const { stage } = this;
    for (const [agent, { el }] of this.emotes) {
      const seen = this.seen(agent);
      el.hidden = !seen;
      if (!seen) continue;
      const home = agent.puppet.el.parentElement;
      if (home && el.parentElement !== home) { el.dataset.held = ""; home.append(el); }
      const y = agent.y + agent.puppet.box.top - (home === stage.root.pin ? stage.top : 0);
      el.style.translate = `${(agent.x - 16).toFixed(1)}px ${(y - 36).toFixed(1)}px`;
    }
    const me = this.thraize;
    const near = !!this.writing && !!me && this.seen(me) && (me.ledge?.stuck === undefined || !this.onFix) && this.tag.textContent !== "";
    this.tag.hidden = !near;
    if (near) this.tag.style.transform = `translate(${clamp(me.x + stage.unit * 0.8, 8, stage.width - 130).toFixed(1)}px,${(me.y - stage.unit * 0.62).toFixed(1)}px)`;
    const { hand } = this;
    if (hand && hand === document.activeElement) {
      const agent = stage.agents.find((one) => one.who === this.picked);
      if (agent && this.seen(agent)) { const { box } = agent.puppet; const at = this.screen(agent); Object.assign(hand.style, { transform: `translate(${(at.x + box.left - 5).toFixed(0)}px,${(at.y + box.top - 5).toFixed(0)}px)`, width: `${(box.right - box.left + 10).toFixed(0)}px`, height: `${(box.bottom - box.top + 10).toFixed(0)}px` }); }
    }
  }
}
export type { Ledge };
