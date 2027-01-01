import { projects } from "@/content/projects";

/**
 * The home page is this text and nothing else. The coder types it, the crew
 * brings in each window it names, and a visitor can change it on their own screen.
 */
export const homeSource = `<Sky light="now" />
<Crew size="now" />
<Name>Thraize</Name>
<Does>Full-stack engineer</Does>
<Code />
<Right app="MACLand" />
<Left app="Edgepad" />
<Left app="Hoot" />
<Right app="Kaizen Code" />
<Right app="Satchel" />
<Left app="Whot Arena" />
<Left app="Cashflow" />
<Right app="Motion Cues" />
`;

export type Tag = "Sky" | "Crew" | "Name" | "Does" | "Left" | "Right" | "Code";
export type Block = { tag: Tag; line: number; id: string | null; props: Record<string, string>; body: string };
export type Home = { blocks: Block[]; problem: { line: number; text: string } | null };

const tags: Tag[] = ["Sky", "Crew", "Name", "Does", "Left", "Right", "Code"];
export const CODE = "code";
const key = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
export const projectNamed = (name: string) => projects.find((item) => key(item.title) === key(name) || key(item.shortTitle) === key(name) || item.slug === name.trim().toLowerCase());

/** Reads the text above, a line at a time. A line it can't read is reported and left out, so a typo never empties the page. */
export function readSource(text: string): Home {
  const blocks: Block[] = [];
  let problem: Home["problem"] = null;
  const seen = new Map<string, number>();
  const wrong = (line: number, say: string) => { problem ??= { line, text: say }; };
  text.split("\n").forEach((raw, index) => {
    const line = index + 1;
    if (!raw.trim()) return;
    const match = /^\s*<([A-Za-z]+)((?:\s+[a-z]+="[^"]*")*)\s*(?:\/>|>([^<]*)<\/\1>)\s*$/.exec(raw);
    if (!match) return wrong(line, "?");
    const [, name, attributes, body = ""] = match;
    const tag = tags.find((item) => item === name);
    if (!tag) return wrong(line, `<${name.slice(0, 14)}>?`);
    const props: Record<string, string> = {};
    for (const [, prop, value] of attributes.matchAll(/([a-z]+)="([^"]*)"/g)) props[prop] = value;
    let id: string | null = null;
    if (tag === "Left" || tag === "Right") {
      const known = projectNamed(props.app ?? "");
      if (!known) return wrong(line, `${(props.app ?? "").slice(0, 18) || "app"}?`);
      const count = (seen.get(known.slug) ?? 0) + 1;
      seen.set(known.slug, count);
      if (blocks.length > 40) return wrong(line, "40 max");
      id = count > 1 ? `${known.slug}-${count}` : known.slug;
    }
    if (tag === "Code") { if (seen.has(CODE)) return wrong(line, "1 max"); seen.set(CODE, 1); id = CODE; }
    blocks.push({ tag, line, id, props, body: body.trim() });
  });
  // The editor itself can't be edited away.
  if (!seen.has(CODE)) blocks.push({ tag: "Code", line: 0, id: CODE, props: {}, body: "" });
  return { blocks, problem };
}

/** The windows as they stand, left to right: each one goes on the end of its side, with the code in the middle. */
export const ringOf = (blocks: Block[]) => {
  const on = (tag: Tag) => blocks.filter((block) => block.tag === tag);
  return [...on("Left").reverse(), ...on("Code"), ...on("Right")];
};

const lights: Record<string, number> = { sunrise: 6.7, morning: 9, day: 12.5, noon: 12.5, afternoon: 15.5, sunset: 18.4, dusk: 18.9, night: 22 };
/** An hour for what someone wrote: a word, a clock time, or null for now. */
export function hourFor(light = "now"): number | null {
  const word = light.trim().toLowerCase();
  if (word in lights) return lights[word];
  const time = /^(\d{1,2})(?::(\d{2}))?$/.exec(word);
  return time && Number(time[1]) < 24 ? Number(time[1]) + Number(time[2] ?? 0) / 60 : null;
}
export const crewFor = (size = "now"): number | null => (/^\d{1,3}$/.test(size.trim()) ? Number(size) : null);
