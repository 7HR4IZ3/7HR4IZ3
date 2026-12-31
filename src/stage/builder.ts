import type { Stage } from "@/stage/engine";

/** One piece of the page's text, and the element it becomes. */
export type Piece = { key: string; raw: string };
export type Desk = { pre: HTMLElement; scroll: HTMLElement };

/** Short, stable names for blocks, so an edit only replaces what changed. */
export function keyOf(text: string) {
  let hash = 5381;
  for (let index = 0; index < text.length; index += 1) hash = ((hash * 33) ^ text.charCodeAt(index)) >>> 0;
  return hash.toString(36);
}

/** Colours a piece of code. Text goes in as text, never as markup. */
export function paintCode(into: HTMLElement, code: string) {
  into.textContent = "";
  const tokens = /(<\/?)([A-Za-z]\w*)|([a-z]+)(=)("[^"]*"?)|(\/?>)/g;
  let at = 0;
  let match: RegExpExecArray | null;
  const add = (kind: string, text: string) => { const span = document.createElement("span"); span.className = kind; span.textContent = text; into.append(span); };
  while ((match = tokens.exec(code))) {
    if (match.index > at) into.append(code.slice(at, match.index));
    at = tokens.lastIndex;
    if (match[2]) { add("c-mark", match[1]); add("c-tag", match[2]); }
    else if (match[3]) { add("c-key", match[3]); add("c-mark", "="); add("c-text", match[5]); }
    else add("c-mark", match[0]);
  }
  if (at < code.length) into.append(code.slice(at));
}

export const partsIn = (block: Element) => (block.matches("[data-part]") ? [block as HTMLElement] : [...block.querySelectorAll<HTMLElement>("[data-part]")]);
/** A headline comes down a line at a time, the lowest line first, so that no line has to pass another. */
function loads(block: Element): HTMLElement[][] {
  const out: HTMLElement[][] = [];
  const lines = new Map<number, HTMLElement[]>();
  const words: HTMLElement[][] = [];
  for (const part of partsIn(block)) {
    if (part.dataset.word === undefined) { out.push([part]); continue; }
    const line = lines.get(part.offsetTop);
    if (line) line.push(part); else { const made = [part]; lines.set(part.offsetTop, made); words.push(made); }
  }
  return [...words.reverse(), ...out];
}
/** Where a block is on screen. Its own box can be empty when a grid lays out its parts. */
export function boxOf(block: Element) {
  const boxes = partsIn(block).map((part) => part.getBoundingClientRect());
  return { top: Math.min(...boxes.map((box) => box.top)), bottom: Math.max(...boxes.map((box) => box.bottom)) };
}
export const blockFor = (key: string) => document.querySelector(`[data-block="${key}"]`);

export class Builder {
  private stopped = false;
  private skipping = false;
  onTyping: (typing: boolean) => void = () => undefined;
  onProgress: (done: number, of: number) => void = () => undefined;
  constructor(private stage: Stage, private desk: Desk) {}

  /** Marks everything as not built yet. */
  static clear(pieces: Piece[]) {
    for (const piece of pieces) {
      const block = blockFor(piece.key);
      if (!block) continue;
      for (const load of loads(block)) for (const el of load) { el.dataset.wait = ""; delete el.dataset.on; }
    }
  }
  static finish() {
    document.querySelectorAll<HTMLElement>("[data-wait]").forEach((el) => { delete el.dataset.wait; el.dataset.on = ""; });
    document.querySelectorAll(".cargo").forEach((el) => el.remove());
    document.documentElement.classList.remove("building");
  }
  skip() { this.skipping = true; this.stage.rush = 1; if (!this.stage.built) this.stage.hurry = true; }
  stop() { this.stopped = true; this.stage.hurry = false; }

  private async type(piece: Piece, fast: boolean) {
    const { pre, scroll } = this.desk;
    const line = document.createElement("span");
    line.className = "code-block is-typing";
    pre.append(line, "\n\n");
    if (fast) { paintCode(line, piece.raw); line.className = "code-block"; scroll.scrollTop = scroll.scrollHeight; return line; }
    this.onTyping(true);
    let count = 0;
    let owed = 0;
    while (count < piece.raw.length && !this.skipping && !this.stopped) {
      const before = performance.now();
      await this.stage.wait(0.028);
      owed += Math.min(0.12, (performance.now() - before) / 1000) * 118 * this.stage.rush * (0.6 + Math.random() * 0.8);
      const step = Math.max(1, Math.floor(owed));
      owed -= step;
      count = Math.min(piece.raw.length, count + step);
      paintCode(line, piece.raw.slice(0, count));
      scroll.scrollTop = scroll.scrollHeight;
    }
    paintCode(line, piece.raw);
    line.className = "code-block is-out";
    this.onTyping(false);
    return line;
  }

  async run(pieces: Piece[]) {
    const { stage } = this;
    const running = new Set<Promise<void>>();
    stage.building = true; stage.built = false; stage.tell();
    const onScreen = () => pieces.filter((piece) => { const block = blockFor(piece.key); if (!block) return false; const box = boxOf(block); return box.top < innerHeight - 40 && box.bottom > 0 && partsIn(block).some((part) => part.dataset.wait !== undefined); }).length;
    for (let index = 0; index < pieces.length; index += 1) {
      const piece = pieces[index];
      const block = blockFor(piece.key);
      if (this.stopped) return;
      if (!block) continue;
      let far = false;
      // Build what the reader can see. The rest waits for them.
      for (;;) {
        if (this.skipping || this.stopped) break;
        const box = boxOf(block);
        if (box.bottom < -40) { far = true; break; }
        if (box.top < innerHeight - 70 || stage.mode !== "page") break;
        if (stage.building) { stage.building = false; stage.rush = 1; stage.tell(); }
        await stage.wait(0.1);
      }
      if (this.stopped) return;
      if (!stage.building) { stage.building = true; stage.tell(); }
      const all = loads(block);
      if (this.skipping || far) {
        const line = await this.type(piece, true);
        all.forEach((load) => stage.settle(load));
        line.className = "code-block is-set";
        this.onProgress(index + 1, pieces.length);
        continue;
      }
      stage.rush = Math.min(3, 1 + Math.max(0, onScreen() - 3) * 0.3);
      const typing = this.type(piece, false);
      await Promise.race([typing, stage.wait(Math.min(0.9, piece.raw.length / 190))]);
      const job = (async () => {
        const loading: Promise<void>[] = [];
        for (const load of all) { loading.push(stage.deliver(load)); await stage.wait(0.34); }
        await Promise.all(loading);
        (await typing).className = "code-block is-set";
      })();
      running.add(job);
      void job.then(() => running.delete(job));
      await typing;
      while (running.size > 2 && !this.skipping) await Promise.race(running);
      this.onProgress(index + 1, pieces.length);
    }
    await Promise.all(running);
    stage.hurry = false;
    if (this.stopped) return;
    stage.building = false; stage.built = true; stage.rush = 1;
    if (!this.skipping) stage.cheer();
    stage.tell();
  }

  /** Bring in only what an edit changed. */
  async replace(keys: string[]) {
    const { stage } = this;
    stage.building = true; stage.rush = 1.25; stage.tell();
    const jobs: Promise<void>[] = [];
    for (const key of keys) {
      const block = blockFor(key);
      if (!block) continue;
      for (const load of loads(block)) { load.forEach((el) => { el.dataset.wait = ""; }); jobs.push(stage.deliver(load)); await stage.wait(0.22); }
    }
    await Promise.all(jobs);
    stage.building = false; stage.rush = 1; stage.measure(); stage.tell();
  }
}
