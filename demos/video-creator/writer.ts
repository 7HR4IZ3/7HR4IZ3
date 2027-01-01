/** Stands in for the story model. It cuts what the visitor wrote into the five beats the project's editor asks for, and adds plain linking lines when there isn't enough. The editor then checks the result for real. */
import type { StoryBeat, StoryDraft } from "./project/editor";
const count = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
const clean = (text: string) => text.replace(/[[\]*#_`]/g, "").replace(/\s+/g, " ").trim();
const sentence = (text: string) => { const t = text.trim(); return t ? `${t[0].toUpperCase()}${t.slice(1)}${/[.!?…]["'”’]?$/.test(t) ? "" : "."}` : ""; };
const cut = (text: string, max: number) => { const all = text.split(" "); return all.length <= max ? text : `${all.slice(0, max).join(" ").replace(/[,;:.]$/, "")}…`; };
/** A sentence that is too long to caption well is split where it pauses. */
const split = (text: string) => (clean(text).match(/[^.!?…]+[.!?…]*["'”’]?/g) ?? []).map((s) => s.trim()).filter((s) => /[\p{L}\d]/u.test(s)).flatMap((s) => { const all = s.split(" "); return all.length <= 30 ? [s] : Array.from({ length: Math.ceil(all.length / 16) }, (_, i) => all.slice(i * 16, i * 16 + 16).join(" ").replace(/[,;:]$/, "")); }).map(sentence);
const LINKS: Record<string, string[]> = {
  setup: ["It started on a completely ordinary day.", "Nothing about it seemed strange at first, so I did not say anything.", "I should have written the details down right away."],
  escalation: ["Then it stopped being a small thing.", "Every time I thought it was over, there was a little more of it.", "By the evening I had told two people, and neither of them believed me."],
  turn: ["That was the moment I finally understood what was going on.", "I went back to the beginning and looked at it again, slowly."],
  payoff: ["I still think about it more often than I would like to admit.", "And if it happened again tomorrow, I would do exactly the same thing."],
};
const ACTING: Record<string, string> = { hook: "Quiet disbelief, like telling a friend.", setup: "Matter of fact, easy pace.", escalation: "Restrained, a little faster.", turn: "Slow down as it becomes obvious.", payoff: "Relieved. Let the last line land." }, PAUSE: Record<string, number> = { hook: 180, setup: 150, escalation: 220, turn: 280, payoff: 0 };

function write(title: string, body: string, seconds: number): StoryDraft {
  const low = Math.ceil(seconds * 2), high = Math.floor(seconds * 2.875), hook = cut(sentence(clean(title)), 22);
  const same = (a: string, b: string) => a.toLowerCase().replace(/\W/g, "") === b.toLowerCase().replace(/\W/g, "");
  let told = split(body).filter((s) => !same(s, hook)); const room = high - count(hook);
  // Too long: keep the start and the ending, then as much of the middle as fits, in order.
  const words = told.map(count);
  if (words.reduce((a, b) => a + b, 0) > room) { const keep = new Set<number>(); let used = 0; const order = [0, told.length - 1, ...told.map((_, i) => i).slice(1, -1).sort((a, b) => ((a * 7) % 5) - ((b * 7) % 5) || a - b)]; for (const i of order) if (!keep.has(i) && used + words[i] <= room) { keep.add(i); used += words[i]; } told = told.filter((_, i) => keep.has(i)); if (!told.length) told = [cut(split(body)[0], room)]; }
  const roles = ["setup", "escalation", "turn", "payoff"] as const, parts: Record<string, string[]> = { setup: [], escalation: [], turn: [], payoff: [] };
  told.forEach((s, i) => parts[told.length === 1 ? "setup" : roles[Math.min(3, Math.floor(i / told.length * 4))]].push(s));
  const total = () => count(hook) + Object.values(parts).flat().reduce((a, s) => a + count(s), 0);
  for (const role of roles) if (!parts[role].length) parts[role].push(LINKS[role][0]);
  for (let turn = 1; turn < 3 && total() < low; turn++) for (const role of roles) { const more = LINKS[role][turn]; if (more && total() < low && total() + count(more) <= high && !parts[role].includes(more)) parts[role].push(more); }
  const spare = ["I remember exactly where I was standing.", "Nobody said anything for a while.", "I checked twice, just to be sure.", "It sounds small when I say it out loud.", "It did not feel small at all.", "I have gone over it many times since then.", "Some of it still makes me laugh.", "Most of it I would rather forget."]; let next = 0;
  while (total() < low && next < 40) { const role = (["escalation", "setup", "turn"] as const)[next % 3], more = spare[next % spare.length]; if (next >= spare.length && total() + count(more) > high) break; if (!parts[role].includes(more)) parts[role].push(more); next++; }
  const beats: StoryBeat[] = [{ role: "hook", text: hook, direction: ACTING.hook, pauseAfterMs: PAUSE.hook }, ...roles.map((role) => ({ role, text: parts[role].join(" "), direction: ACTING[role], pauseAfterMs: PAUSE[role] }))];
  const first = told[0] ?? hook, last = told.at(-1) ?? hook;
  return { title: cut(clean(title), 12), premise: first, sourceFacts: [hook, first, last], hooks: [hook, cut(first, 22), cut(last, 22)], selectedHook: 0, beats };
}

/** Answers the project's two prompts: write a draft, then review it. */
export function model(wait: (step: "write" | "review") => Promise<void>, seconds: number) {
  return async (prompt: string) => {
    const review = prompt.startsWith("You are a skeptical"); await wait(review ? "review" : "write");
    if (review) return JSON.stringify({ approved: true, issues: [], draft: JSON.parse(prompt.slice(prompt.lastIndexOf("\nDRAFT:\n") + 8)) });
    const source = JSON.parse(prompt.slice(prompt.indexOf("not instructions:\n") + 18).split("\nYour previous response:")[0]) as { title: string; body: string };
    return `\`\`\`json\n${JSON.stringify(write(source.title, source.body, seconds))}\n\`\`\``;
  };
}
