import type { Block } from "@/content/home-source";
import type { Stage } from "@/stage/engine";

type Say = { typed: (count: number) => void; line: (line: string | null) => void; landed: (line: number) => void; opening: (on: boolean) => void };

const blockFor = (id: string) => document.querySelector<HTMLElement>(`[data-block="${id}"]`);
const partsIn = (block: Element) => [...block.querySelectorAll<HTMLElement>("[data-part]")];
/** A headline comes down a line at a time, the lowest line first, so that no line has to pass another. */
function loads(block: Element): HTMLElement[][] {
  const out: HTMLElement[][] = [];
  const lines = new Map<number, HTMLElement[]>();
  const words: HTMLElement[][] = [];
  for (const part of partsIn(block)) {
    if (part.dataset.part !== "words") { out.push([part]); continue; }
    const line = lines.get(part.offsetTop);
    if (line) line.push(part); else { const made = [part]; lines.set(part.offsetTop, made); words.push(made); }
  }
  return [...words.reverse(), ...out];
}

/** Thraize types the page a line at a time, and the crew brings in what each line asks for. */
export class Builder {
  private stopped = false;
  private skipping = false;
  constructor(private stage: Stage, private say: Say) {}

  static clear(blocks: Block[]) {
    for (const { id } of blocks) blockFor(id)?.querySelectorAll<HTMLElement>("[data-part]").forEach((el) => { el.dataset.wait = ""; delete el.dataset.on; });
  }
  static finish() {
    document.querySelectorAll<HTMLElement>("[data-wait]").forEach((el) => { delete el.dataset.wait; el.dataset.on = ""; });
    document.querySelectorAll(".cargo").forEach((el) => el.remove());
    document.documentElement.classList.remove("building");
  }
  skip() { this.skipping = true; this.stage.rush = 1; if (!this.stage.built) this.stage.hurry = true; }
  stop() { this.stopped = true; this.stage.hurry = false; this.stage.building = false; }
  private get over() { return this.skipping || this.stopped; }

  private async type(text: string, from: number, say: (count: number) => void) {
    let count = 0;
    let owed = 0;
    while (count < text.length && !this.over) {
      const before = performance.now();
      await this.stage.wait(0.03);
      owed += Math.min(0.14, (performance.now() - before) / 1000) * 58 * this.stage.rush * (0.6 + Math.random() * 0.8);
      const step = Math.floor(owed);
      owed -= step;
      count = Math.min(text.length, count + step);
      if (step) say(from + count);
    }
    say(from + text.length);
  }

  private async bring(block: HTMLElement) {
    const jobs: Promise<void>[] = [];
    for (const load of loads(block)) { jobs.push(this.stage.deliver(load)); await this.stage.wait(0.26); }
    await Promise.all(jobs);
  }

  async run(text: string, blocks: Block[]) {
    const { stage, say } = this;
    const lines = text.split("\n");
    const running = new Set<Promise<void>>();
    stage.building = true; stage.built = false; stage.seat("type"); stage.tell();
    say.opening(true); say.typed(0);
    await stage.wait(0.5);
    const start = (line: number) => lines.slice(0, line - 1).reduce((sum, one) => sum + one.length + 1, 0);
    let opening = true;
    for (const block of blocks) {
      if (this.stopped) return;
      const el = blockFor(block.id);
      const boxOf = () => el!.getBoundingClientRect();
      // The first screen is typed out in full. Below it, each part waits for the reader and gets a line of its own.
      if (opening && el && boxOf().top > innerHeight - 60) {
        opening = false;
        await Promise.all(running);
        stage.rush = 1;
        if (!this.over) { await stage.wait(0.35); stage.cheer(); }
        say.opening(false);
      }
      if (opening) {
        if (!this.over) await this.type(`${lines[block.line - 1]}\n`, start(block.line), say.typed); else say.typed(start(block.line) + lines[block.line - 1].length + 1);
      } else if (el) {
        let passed = false;
        for (;;) {
          if (this.over) break;
          const box = boxOf();
          if (box.bottom < 60) { passed = true; break; }
          if (box.top < innerHeight * 0.72) break;
          if (stage.building) { stage.building = false; stage.seat("sit"); stage.tell(); }
          await stage.wait(0.08);
        }
        if (this.stopped) return;
        if (passed) { for (const load of loads(el)) stage.settle(load); say.landed(block.line); continue; }
        if (!this.over) {
          stage.building = true; stage.seat("type"); stage.rush = 1.5; stage.tell();
          const line = lines[block.line - 1];
          const typing = this.type(line, 0, (count) => say.line(line.slice(0, count))).then(() => stage.wait(0.45)).then(() => say.line(null));
          running.add(typing); void typing.then(() => running.delete(typing));
          await stage.wait(0.2);
        }
      }
      if (this.stopped) return;
      if (!el) { say.landed(block.line); continue; }
      if (this.skipping) { for (const load of loads(el)) stage.settle(load); say.landed(block.line); continue; }
      const job = this.bring(el).then(() => say.landed(block.line));
      running.add(job); void job.then(() => running.delete(job));
      while (running.size > 2 && !this.over) await Promise.race([...running, stage.wait(0.2)]);
    }
    await Promise.all(running);
    if (this.stopped) return;
    say.opening(false); say.line(null);
    stage.hurry = false; stage.building = false; stage.built = true; stage.rush = 1; stage.seat("wave");
    stage.tell();
    void stage.wait(2.2).then(() => { if (!this.stopped) stage.seat("sit"); });
  }

  /** Bring in only what an edit changed. */
  static async replace(stage: Stage, ids: string[]) {
    if (ids.length) stage.mischief.edited();
    for (const id of ids) {
      const el = blockFor(id);
      if (!el) continue;
      for (const load of loads(el)) { load.forEach((part) => { part.dataset.wait = ""; }); void stage.deliver(load); await stage.wait(0.2); }
    }
  }
}
