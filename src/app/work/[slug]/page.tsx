import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProject, projects, type ProjectMedia } from "@/content/projects";
import { siteConfig } from "@/content/site";

type ProjectPageProps = { params: Promise<{ slug: string }> };
export function generateStaticParams() { return projects.map((project) => ({ slug: project.slug })); }

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const project = getProject((await params).slug);
  if (!project) return {};
  return { title: project.title, description: `${project.line} ${project.premise}`, openGraph: { title: `${project.title} | ${siteConfig.alias}`, description: project.premise, type: "article" } };
}

const ratio = (media: ProjectMedia) => media.width / media.height;
/** Pictures share shelves, a few to each, so tall phones and wide windows sit well together. */
function shelves(all: ProjectMedia[]) {
  const rows: ProjectMedia[][] = [];
  let row: ProjectMedia[] = [];
  for (const media of all) {
    if (row.length && row.reduce((sum, item) => sum + ratio(item), 0) + ratio(media) > 2.7) { rows.push(row); row = []; }
    row.push(media);
  }
  if (row.length) rows.push(row);
  return rows;
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const project = getProject((await params).slug);
  if (!project) notFound();
  const next = projects[(projects.indexOf(project) + 1) % projects.length];
  const pictures = [project.media, ...(project.gallery ?? [])].filter((item, index, all): item is ProjectMedia => !!item && all.findIndex((other) => other?.src === item.src) === index).slice(0, 6);
  const jsonLd = { "@context": "https://schema.org", "@type": "CreativeWork", name: project.title, description: project.premise, dateCreated: project.year, creator: { "@type": "Person", name: siteConfig.name, alternateName: [siteConfig.alias, siteConfig.handle] } };
  return (
    <main id="main-content" className="page" tabIndex={-1}>
      <article>
        <header className="page__intro">
          <Link className="back" href="/work">All work</Link>
          <h1>{project.title}</h1>
          <p><strong>{project.line}</strong></p>
          {project.premise !== project.line && <p>{project.premise}</p>}
          {(project.links.length > 0 || project.privateCode) && (
            <div className="buttons">
              {project.links.map((link, index) => <a className={index ? "button button--plain" : "button"} key={link.href} href={link.href} target="_blank" rel="noreferrer">{link.label}</a>)}
              {project.privateCode && <p>The code is private.</p>}
            </div>
          )}
          <dl className="facts">
            <div><dt>My part</dt><dd>{project.ownership}</dd></div>
            <div><dt>Where it stands</dt><dd>{project.status}</dd></div>
            <div><dt>When</dt><dd>{project.year.replace("—", " to 20")}</dd></div>
          </dl>
        </header>
        {pictures.length > 0 ? (
          <div className="gallery" role="group" aria-label={`Pictures of ${project.title}`}>
            {shelves(pictures).map((row) => (
              <div className="gallery__shelf" key={row[0].src}>
                <div className="gallery__row">
                  {row.map((media) => (
                    <figure key={media.src} style={{ ["--ratio" as string]: ratio(media) }}>
                      <div className="frame" data-ledge="top" data-lamp=""><Image src={media.src} alt={media.alt} width={media.width} height={media.height} sizes="(max-width: 900px) 92vw, 1100px" priority={media === pictures[0]} unoptimized={media.src.endsWith(".svg")} /></div>
                      <figcaption>{media.alt}</figcaption>
                    </figure>
                  ))}
                </div>
                <i className="shelf" data-ledge="shelf" aria-hidden="true" />
              </div>
            ))}
          </div>
        ) : <i className="shelf" data-ledge="shelf" aria-hidden="true" />}
        <section className="story" aria-labelledby="what"><h2 id="what">What it does</h2><div><p>{project.summary}</p></div></section>
        <section className="story" aria-labelledby="hard"><h2 id="hard">What was hard</h2><div><p>{project.challenge}</p><p>{project.intervention}</p></div></section>
        <section className="story" aria-labelledby="choice"><h2 id="choice">The choice that shaped it</h2><div><p>{project.decision}</p></div></section>
        <section className="story" aria-labelledby="works"><h2 id="works">What works today</h2><div><ul>{project.proof.map((item) => <li key={item}>{item}</li>)}</ul><p>{project.maturity}.</p></div></section>
        <section className="story" aria-labelledby="learned"><h2 id="learned">What I learned</h2><div><p>{project.lessons}</p></div></section>
        {project.stack.length > 0 && <section className="story" aria-labelledby="with"><h2 id="with">Built with</h2><ul className="tools">{project.stack.map((item) => <li key={item}>{item}</li>)}</ul></section>}
        {project.visibility === "limited" && <section className="story" aria-labelledby="limits"><h2 id="limits">What I left out</h2><div><p>This is a company’s product, so there is no source, customer data or internal detail here.</p></div></section>}
        <section><Link className="next" href={`/work/${next.slug}`}><span>Next project</span><strong>{next.title}</strong></Link></section>
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </main>
  );
}
