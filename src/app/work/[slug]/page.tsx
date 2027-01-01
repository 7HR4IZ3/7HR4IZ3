import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DemoStage } from "@/components/demo";
import { Icon } from "@/components/icons";
import { PageShell } from "@/components/page-shell";
import { ProjectLinks } from "@/components/project-links";
import { Read } from "@/components/read";
import { SystemDiagram } from "@/components/system-diagram";
import { demoNotes } from "@/content/demo-notes";
import { demos, hasDemo } from "@/content/demos";
import { getProject, projects } from "@/content/projects";
import { siteConfig } from "@/content/site";

type ProjectPageProps = { params: Promise<{ slug: string }> };
export function generateStaticParams() { return projects.map((project) => ({ slug: project.slug })); }

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const project = getProject((await params).slug);
  if (!project) return {};
  return { title: project.title, description: project.line, openGraph: { title: `${project.title} | ${siteConfig.alias}`, description: project.premise, type: "article" } };
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const project = getProject((await params).slug);
  if (!project) notFound();
  const currentIndex = projects.findIndex((item) => item.slug === project.slug);
  const nextProject = projects[(currentIndex + 1) % projects.length];
  const notes = hasDemo(project.slug) ? demoNotes(project.slug) : null;
  const evidence = [project.media, ...(project.gallery ?? [])].filter((item, index, all): item is NonNullable<typeof item> => Boolean(item) && all.findIndex((candidate) => candidate?.src === item?.src) === index).slice(0, 5);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "CreativeWork", name: project.title, description: project.premise,
    dateCreated: project.year, creator: { "@type": "Person", name: siteConfig.name, alternateName: [siteConfig.alias, siteConfig.handle] },
  };

  return (
    <PageShell>
      <article className="case-study">
        <header className="case-hero case-hero--reframed">
          <div className="case-hero__meta"><span>{project.index}</span><span>{project.status}</span><span>{project.year}</span></div>
          <div className="case-hero__heading"><div><h1>{project.title}</h1><p>{project.line}</p></div><Link href="/work">All work <span aria-hidden="true">↗</span></Link></div>
          <ProjectLinks project={project} />
        </header>

        {notes && <section className="case-evidence case-demo" data-shape={demos[project.slug].shape} data-ledge="shelf" aria-label={`Try ${project.title}`}>
          <DemoStage slug={project.slug} title={project.title} />
          <div className="demo-notes">
            <p>{notes.line}</p>
            <details><summary aria-label="What is real in this demo"><Icon name="plus" size={18} /></summary><dl><div><dt>Real</dt><dd>{notes.real}</dd></div><div><dt>Stand-in</dt><dd>{notes.standIn}</dd></div><div><dt>Made up</dt><dd>{notes.madeUp}</dd></div></dl></details>
          </div>
        </section>}

        {evidence.length > 0 && <section className="case-evidence case-evidence--gallery" data-ledge="shelf" aria-label={`${project.title} in pictures`}>
          <div className="case-gallery">
            {evidence.map((item, index) => (
              <figure className={`case-gallery__item case-gallery__item--${index + 1} case-evidence__frame--${item.kind}`} key={item.src}>
                <div className="case-evidence__image"><Image src={item.src} alt={item.alt} width={item.width} height={item.height} sizes="(max-width: 680px) 92vw, (max-width: 1100px) 46vw, 32vw" priority={index === 0} /></div>
              </figure>
            ))}
          </div>
        </section>}

        <aside className="case-facts" data-ledge={notes || evidence.length > 0 ? undefined : "shelf"} aria-label="Project facts">
          <div><span>STATE</span><strong>{project.status}</strong></div>
          <div><span>CONTRIBUTION</span><strong>{project.ownership}</strong></div>
          <div><span>MATURITY</span><strong>{project.maturity}</strong></div>
        </aside>

        <section className="case-machine" aria-labelledby="architecture-title">
          <h2 id="architecture-title">{project.domains.join(" ↔ ")}</h2>
          <SystemDiagram domains={project.domains} module={project.module} />
        </section>

        <section className="case-overview" data-ledge="shelf" aria-label="How it was made">
          <article><h2>What exists.</h2><Read text={project.summary} label="More about what exists" /></article>
          <article><h2>Where it resisted.</h2><Read text={project.challenge} label="More about what was hard" /></article>
          <article><h2>What I changed.</h2><Read text={project.intervention} label="More about what I changed" /></article>
        </section>

        <section className="case-decision" aria-labelledby="decision-title"><h2 id="decision-title">The hard decision.</h2><Read text={project.decision} label="More about the decision" /></section>

        <section className="case-proof" data-ledge="shelf" aria-labelledby="proof-title">
          <div className="section-heading"><h2 id="proof-title">Current proof</h2><span>{String(project.proof.length).padStart(2, "0")}</span></div>
          <ol>{project.proof.map((item) => <li key={item}>{item}</li>)}</ol>
        </section>

        <section className="case-lessons" aria-labelledby="lessons-title"><h2 id="lessons-title">What it changed.</h2><Read text={project.lessons} label="More about what it changed" /></section>

        {project.stack.length > 0 && (
          <section className="case-stack-block" aria-labelledby="stack-title">
            <h2 id="stack-title">Built with.</h2>
            <div className="case-stack">{project.stack.map((item) => <span key={item}>{item}</span>)}</div>
          </section>
        )}

        <Link className="next-project" data-ledge="shelf" href={`/work/${nextProject.slug}`}><span>Next</span><strong>{nextProject.title}</strong><span aria-hidden="true">→</span></Link>
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </PageShell>
  );
}
