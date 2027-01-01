import type { Block } from "@/content/home-source";
import { CODE } from "@/content/home-source";
import type { Stage } from "@/stage/engine";

type Say = { typed: (count: number) => void; landed: (line: number) => void };

/** The coder types the page a line at a time, and the crew brings in what each line asks for. */
export class Builder {
  private stopped = false;
  private skipping = false;
  constructor(private stage: Stage, private say: Say) {}

  /** Anything still waiting goes straight to its place. */
  static finish() {
    document.querySelectorAll<HTMLElement>("[data-window][data-wait]").forEach((el) => { delete el.dataset.wait; });
    document.documentElement.classList.remove("building");
  }
  skip() { this.skipping = true; this.stage.rush = 1; if (!this.stage.built) this.stage.hurry = true; }
  stop() { this.stopped = true; this.stage.hurry = false; this.stage.building = false; }

  async run(text: string, blocks: Block[]) {
    const { stage, say } = this;
    const lines = text.split("\n");
    const running = new Set<Promise<void>>();
    stage.building = true; stage.built = false; stage.touched = false; stage.coder = "type"; stage.tell();
    // Start close to the code, and step back as the room fills up on both sides of it.
    stage.face(0);
    const far = stage.small ? [0.35, 1.3] : [0.12, 0.86];
    const total = blocks.filter((one) => one.id && one.id !== CODE).length || 1;
    let count = 0;
    stage.back(far[0]);
    let typed = 0;
    say.typed(0);
    await stage.wait(0.7);
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      const block = blocks.find((one) => one.line === index + 1);
      const end = typed + line.length + 1;
      while (typed < end && !this.skipping && !this.stopped) {
        typed = Math.min(end, typed + Math.max(1, Math.round((1.6 + Math.random() * 2.2) * stage.rush)));
        say.typed(typed);
        await stage.wait(0.03);
      }
      if (this.stopped) return;
      typed = end;
      say.typed(typed);
      if (!block) continue;
      if (!block.id || block.id === CODE) { say.landed(block.line); continue; }
      const { id } = block;
      const one = stage.windows.get(id);
      if (this.skipping || !one) { stage.settle(id); say.landed(block.line); continue; }
      count += 1;
      if (!stage.touched) { stage.face(one.home * (0.34 + 0.2 * count / total)); stage.back(far[0] + (far[1] - far[0]) * Math.sqrt(Math.min(1, count / (total - 2)))); }
      // The view takes a moment to take in where the window will stand.
      for (let tries = 0; tries < 12 && !stage.sees(id) && !stage.touched && !this.skipping && !this.stopped; tries += 1) await stage.wait(0.08);
      const job = stage.bring(id).then(() => { say.landed(block.line); });
      running.add(job);
      void job.then(() => running.delete(job));
      await stage.wait(stage.small ? 0.5 : 0.32);
      while (running.size > 2 && !this.skipping && !this.stopped) await Promise.race([...running, stage.wait(0.2)]);
    }
    await Promise.all(running);
    if (this.stopped) return;
    stage.hurry = false;
    stage.building = false; stage.built = true; stage.rush = 1; stage.coder = "wave";
    if (stage.touched) stage.back(0); else { stage.settleBack(); stage.face(0); }
    if (!this.skipping) stage.everyone("cheer", 1.8);
    stage.tell();
    void stage.wait(2.4).then(() => { if (!this.stopped) stage.coder = "sit"; });
  }
}
