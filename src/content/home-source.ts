import { featuredProjects, projects, type Project } from "@/content/projects";
import { experience, education } from "@/content/experience";

/**
 * The home page is built from this text and from nothing else. The crew types it
 * in the little editor, and a visitor can change it on their own screen.
 */
const project = (item: Project, size?: "wide") => `<Project name="${item.title}"${size ? ` size="${size}"` : ""}
  line="${item.line}">
${wrap(item.premise)}
</Project>`;

function wrap(text: string, width = 50) {
  const lines: string[] = [""];
  for (const word of text.split(" ")) {
    if ((lines[lines.length - 1] + word).length > width) lines.push("");
    lines[lines.length - 1] += `${word} `;
  }
  return lines.map((line) => `  ${line.trim()}`).join("\n");
}

const wide = new Set(["macland", "openhub"]);

export const homeSource = `<Headline>
  I build software for ideas that do not fit a template.
</Headline>

<Text>
${wrap("I’m Alhassan Abdulazeez, a full-stack and mobile engineer in Nigeria. I’m open to full-stack roles, startup work and selected freelance projects.")}
</Text>

<Button to="#work">See the work</Button>
<Button to="#contact" look="plain">Get in touch</Button>

<Hours title="My year, hour by hour" />

<Section id="work" title="Things I’ve built" />

${featuredProjects.map((item) => project(item, wide.has(item.slug) ? "wide" : undefined)).join("\n\n")}

<More title="Also from 2026" />

<Section id="experience" title="Where I’ve worked" />

${experience.map((item) => `<Job at="${item.organization}" as="${item.role}">\n${wrap(item.summary)}\n</Job>`).join("\n\n")}

<Job at="${education.institution}" as="Engineering student">
  ${education.field}.
</Job>

<Contact title="Let’s build something useful." />
`;

export type Tag = "Headline" | "Text" | "Button" | "Hours" | "Section" | "Project" | "More" | "Job" | "Contact";
export type Block = { id: string; tag: Tag; props: Record<string, string>; body: string; raw: string };

const TAGS: Record<Tag, boolean> = { Headline: true, Text: true, Button: true, Hours: false, Section: false, Project: true, More: false, Job: true, Contact: false };
const known = Object.keys(TAGS) as Tag[];

/** Reads the text above. Anything it can't read is reported and left out, so a typo never empties the page. */
export function readSource(text: string): { blocks: Block[]; problems: string[] } {
  const blocks: Block[] = [];
  const problems: string[] = [];
  const seen = new Map<string, number>();
  const open = /<([A-Za-z]+)((?:\s+[a-z]+="[^"]*")*)\s*(\/?)>/g;
  let match: RegExpExecArray | null;
  let last = 0;
  const lineOf = (index: number) => text.slice(0, index).split("\n").length;
  const stray = (from: number, to: number) => {
    const rest = text.slice(from, to);
    if (rest.trim()) problems.push(`Line ${lineOf(from + rest.search(/\S/))}: the crew can’t read “${rest.trim().split("\n")[0].slice(0, 32)}”.`);
  };
  while ((match = open.exec(text))) {
    stray(last, match.index);
    const [all, name, attributes, closed] = match;
    let end = match.index + all.length;
    let body = "";
    if (!closed) {
      const close = text.indexOf(`</${name}>`, end);
      if (close < 0) {
        problems.push(`Line ${lineOf(match.index)}: <${name}> needs a closing </${name}>.`);
        // Someone may be half way through typing it. Take what is there up to the next piece.
        const next = text.slice(end).search(/\n\s*<[A-Za-z]/);
        const stop = next < 0 ? text.length : end + next;
        body = text.slice(end, stop).replace(/<[^<]*$/, "").replace(/\s+/g, " ").trim();
        end = stop;
      } else {
        body = text.slice(end, close).replace(/\s+/g, " ").trim();
        end = close + name.length + 3;
      }
    }
    open.lastIndex = last = end;
    if (!known.includes(name as Tag)) {
      problems.push(`Line ${lineOf(match.index)}: the crew can’t build <${name}>. Try ${known.map((tag) => `<${tag}>`).join(", ")}.`);
      continue;
    }
    const props: Record<string, string> = {};
    for (const [, key, value] of attributes.matchAll(/([a-z]+)="([^"]*)"/g)) props[key] = value;
    const raw = text.slice(match.index, end);
    const count = seen.get(raw) ?? 0;
    seen.set(raw, count + 1);
    blocks.push({ id: `${raw}#${count}`, tag: name as Tag, props, body, raw });
  }
  if (last < text.length) stray(last, text.length);
  return { blocks, problems };
}

export const projectNamed = (name: string) => projects.find((item) => item.title.toLowerCase() === name.trim().toLowerCase());
