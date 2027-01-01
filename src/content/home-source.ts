import { featuredProjects, projects } from "@/content/projects";

/**
 * The home page, in the order it has always been in. The coder types this on the
 * television, the crew brings in what each line asks for, and a visitor can
 * change it on their own screen.
 */
export const homeSource = `<Light at="now" />
<Crew pace="now" />
<Headline>I build software for ideas that do not fit a template.</Headline>
<Record />
${featuredProjects.map((project) => `<Project app="${project.title}" />`).join("\n")}
<Experience />
<Lab />
<About />
<Contact />
`;

export type Tag = "Light" | "Crew" | "Headline" | "Record" | "Project" | "Experience" | "Lab" | "About" | "Contact";
export type Block = { tag: Tag; line: number; id: string; props: Record<string, string>; body: string };
export type Home = { blocks: Block[]; problem: { line: number; text: string } | null };

const tags: Tag[] = ["Light", "Crew", "Headline", "Record", "Project", "Experience", "Lab", "About", "Contact"];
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
    let id = tag.toLowerCase();
    if (tag === "Project") {
      const known = projectNamed(props.app ?? "");
      if (!known) return wrong(line, `${(props.app ?? "").slice(0, 18) || "app"}?`);
      id = known.slug;
    }
    const count = (seen.get(id) ?? 0) + 1;
    seen.set(id, count);
    if (count > 1 && tag !== "Project") return wrong(line, "1 max");
    if (blocks.length > 40) return wrong(line, "40 max");
    blocks.push({ tag, line, id: count > 1 ? `${id}-${count}` : id, props, body: body.trim() });
  });
  return { blocks, problem };
}

const lights: Record<string, number> = { sunrise: 6.7, morning: 9, day: 12.5, noon: 12.5, afternoon: 15.5, sunset: 18.4, dusk: 19, night: 22 };
/** An hour for what someone wrote: a word, a clock time, or null for now. */
export function hourFor(at = "now"): number | null {
  const word = at.trim().toLowerCase();
  if (word in lights) return lights[word];
  const time = /^(\d{1,2})(?::(\d{2}))?$/.exec(word);
  return time && Number(time[1]) < 24 ? Number(time[1]) + Number(time[2] ?? 0) / 60 : null;
}
/** How fast the crew lives, if someone wrote it. Otherwise the hour decides. */
export const paceFor = (pace = "now") => { const word = pace.trim().toLowerCase(); return word === "calm" || word === "busy" ? word : null; };
