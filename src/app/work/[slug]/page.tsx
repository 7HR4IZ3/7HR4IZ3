import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import { ProjectWindow } from "@/components/project-window";
import { Room } from "@/components/scene";
import { Capsule, MarkIcon, ProjectLinks, Window } from "@/components/window";
import { getProject, projects, type ProjectMedia } from "@/content/projects";
import { arrange, pictureSize, sizeOf, working } from "@/content/rooms";
import { siteConfig } from "@/content/site";

type ProjectPageProps = { params: Promise<{ slug: string }> };
export function generateStaticParams() { return projects.map((project) => ({ slug: project.slug })); }

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const project = getProject((await params).slug);
  if (!project) return {};
  return { title: project.title, description: `${project.line} ${project.premise}`, openGraph: { title: `${project.title} | ${siteConfig.alias}`, description: project.premise, type: "article" } };
}

/** How far along something is, as a colour and a word. */
const stage: Record<string, string> = { Shipped: "on", "Open source": "on", "Professional work": "on", Contribution: "on", "Active build": "soon", "Early build": "soon", Lab: "idea" };

function Part({ icon, name, children }: { icon: IconName; name: string; children: ReactNode }) {
  return <section><h2><Icon name={icon} size={22} /><span className="sr-only">{name}</span></h2><div>{children}</div></section>;
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const project = getProject((await params).slug);
  if (!project) notFound();
  const at = projects.indexOf(project);
  const next = projects[(at + 1) % projects.length];
  const pictures = [project.media, ...(project.gallery ?? [])].filter((item, index, all): item is ProjectMedia => !!item && all.findIndex((other) => other?.src === item.src) === index).slice(0, 6);
  const plays = project.slug in working && project.slug !== "openhub";
  const shown = plays ? pictures : pictures.slice(1);
  const own = project.challenge.startsWith("The project explores a real product");
  const facts = { w: 340, h: 372, ws: 312, hs: 372 };
  const story = { w: 560, h: 440, ws: 320, hs: 430 };
  const main = plays || pictures.length > 0;
  const sizes = [facts, ...(main ? [plays ? working[project.slug] : sizeOf({ ...project, slug: "" })] : []), ...shown.map((media) => pictureSize(media.width, media.height)), ...(own ? [] : [story])];
  const spots = arrange(sizes, main ? 1 : 0);
  const room = spots.slice(0, 2).map((spot, index) => ({ id: index ? project.slug : "facts", spot }));
  const first = main ? 2 : 1;
  const jsonLd = { "@context": "https://schema.org", "@type": "CreativeWork", name: project.title, description: project.premise, dateCreated: project.year, creator: { "@type": "Person", name: siteConfig.name, alternateName: [siteConfig.alias, siteConfig.handle] } };
  return (
    <main id="main-content" tabIndex={-1}>
      <Capsule mark={project.slug} title={project.title} line={project.line} back="/work" />
      <Room start={main ? project.slug : "facts"} label={`${project.title}, in windows around you. Left and right arrow keys turn.`}>
        <Window id="facts" spot={spots[0]} label="Facts" kind="is-facts" project={project} open={false} row={<span />}>
          <div className="facts">
            <MarkIcon slug={project.slug} size={84} />
            <p className="facts__state" data-state={stage[project.status] ?? "idea"}>{project.status}<time>{project.year.replace("—", "–")}</time></p>
            {project.stack.length > 0 && <ul className="chips" aria-label="Built with">{project.stack.slice(0, 7).map((item) => <li key={item}>{item}</li>)}</ul>}
            <div className="facts__go"><ProjectLinks project={project} /><Link className="knob knob--next" href={`/work/${next.slug}`} aria-label={`Next project: ${next.title}`}><MarkIcon slug={next.slug} size={30} /><Icon name="right" size={17} /></Link></div>
          </div>
        </Window>
        {main && <ProjectWindow project={project} id={project.slug} spot={spots[1]} room={room} open={false} />}
        {shown.map((media, index) => (
          <Window key={media.src} id={`picture-${index + 1}`} spot={spots[index + first]} label={project.title} project={project} open={false} row={<span />}>
            <Image className="window__picture" src={media.src} alt={media.alt} width={media.width} height={media.height} sizes="(max-width: 760px) 340px, 680px" unoptimized={media.src.endsWith(".svg")} draggable={false} />
          </Window>
        ))}
        {!own && (
          <Window id="story" spot={spots[spots.length - 1]} label="How it was made" kind="is-story" project={project} open={false} row={<span />}>
            <div className="story" data-scroll="" data-text="" tabIndex={0} role="group" aria-label="How it was made">
              <Part icon="eye" name="What it does"><p>{project.summary}</p></Part>
              <Part icon="hard" name="What was hard"><p>{project.challenge}</p></Part>
              <Part icon="bolt" name="What I did"><p>{project.intervention}</p><p>{project.decision}</p></Part>
              <Part icon="check" name="What works today"><ul>{project.proof.map((item) => <li key={item}>{item}</li>)}</ul></Part>
              <Part icon="bulb" name="What I learned"><p>{project.lessons}</p></Part>
              {project.visibility === "limited" && <Part icon="lock" name="What I left out"><p>This is a company’s product, so there is no source, customer data or internal detail here.</p></Part>}
            </div>
          </Window>
        )}
      </Room>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </main>
  );
}
