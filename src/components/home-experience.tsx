"use client";

import Link from "next/link";
import { Preview } from "@/components/preview";
import { Fragment } from "react";
import { useDesk } from "@/components/desk";
import { ProjectLinks } from "@/components/project-links";
import { Social } from "@/components/social";
import { Read } from "@/components/read";
import { education, experience } from "@/content/experience";
import type { Block } from "@/content/home-source";
import { kinds } from "@/content/kinds";
import { labProjects, type Project } from "@/content/projects";
import { contactHref, siteConfig } from "@/content/site";

const record = [
  ["01", "Lead Engineer", "CheckAroundMe"],
  ["02", "Software Engineer", "Lunary.ai"],
  ["03", "Top Rated", "Upwork since 2023"],
  ["04", "Engineering", "University of Benin"],
] as const;

function Words({ text }: { text: string }) {
  return text.split(/\s+/).map((word, index) => <Fragment key={`${word}${index}`}><span data-part="words" className="word">{word}</span>{" "}</Fragment>);
}

function Hero({ text }: { text: string }) {
  return (
    <section className="frontpage-hero" id="home" data-block="headline" data-chapter="0" aria-labelledby="home-title">
      <div className="frontpage-hero__identity"><span data-part="plate">{siteConfig.title} / {siteConfig.location}</span></div>
      <div className="frontpage-hero__copy">
        <p className="frontpage-hero__brand" data-part="plate">THRAIZE</p>
        <h1 id="home-title"><Words text={text} /></h1>
        <div className="frontpage-hero__actions">
          <a href="#featured-work" data-part="plate">See what I build</a>
          <a href={contactHref} data-part="plate">Contact me</a>
        </div>
      </div>
    </section>
  );
}

function Record() {
  return (
    <section className="frontpage-record" id="record" data-block="record" data-chapter="1" data-cover="" data-ledge="shelf" aria-labelledby="record-title">
      <div className="frontpage-record__intro"><h2 id="record-title" data-part="text">A range of systems. One working style.</h2></div>
      <div className="frontpage-record__list">
        {record.map(([index, title, context]) => <div key={index} data-part="text" data-ledge="row"><span>{index}</span><strong>{title}</strong><span>{context}</span></div>)}
      </div>
    </section>
  );
}

function ProjectChapter({ id, project, chapter }: { id: string; project: Project; chapter: number }) {
  return (
    <section className="frontpage-project" id={`project-${id}`} data-block={id} data-chapter={chapter} data-kind={kinds[project.slug]} data-ledge="shelf" aria-labelledby={`${id}-title`}>
      <div className="frontpage-project__index" aria-hidden="true">{project.index}</div>
      <article className="frontpage-project__copy">
        <div className="frontpage-project__meta" data-part="plate"><span>{project.status}</span><span>{project.year}</span></div>
        <h2 id={`${id}-title`} data-part="text">{project.title}</h2>
        <p className="frontpage-project__premise" data-part="text">{project.line}</p>
        <p className="frontpage-project__go" data-part="plate"><Link href={`/work/${project.slug}`} aria-label={`${project.title} case study`}>Case study <span aria-hidden="true">↗</span></Link><ProjectLinks project={project} /></p>
      </article>
    </section>
  );
}

function Experience() {
  return (
    <section className="experience-chapter" id="experience" data-block="experience" data-chapter="1" data-cover="" data-ledge="shelf" aria-labelledby="experience-title">
      <div className="experience-chapter__intro">
        <span>Professional experience</span>
        <div className="experience-chapter__statement"><h2 id="experience-title" data-part="text">The work continues after the interesting prototype.</h2></div>
        <div className="experience-chapter__summary" data-part="text">
          <div><strong>{String(experience.length).padStart(2, "0")}</strong><span>Professional tracks</span></div>
          <div><strong>2023</strong><span>Professional work began</span></div>
          <div><strong>END TO END</strong><span>Product through operations</span></div>
        </div>
      </div>
      <div className="experience-ledger">
        {experience.map((item) => (
          <article key={item.organization} data-ledge="row">
            <div className="experience-ledger__rail" aria-hidden="true"><span>{item.index}</span><i /></div>
            <header className="experience-ledger__identity"><h3>{item.organization}</h3><p>{item.role}</p><time>{item.period}</time></header>
            <div className="experience-ledger__record">
              <div className="experience-ledger__systems">{item.systems.map((system) => <span key={system}>{system}</span>)}</div>
              <Read label={`More about ${item.organization}`}><p>{item.summary}</p><ul>{item.proof.map((proof) => <li key={proof}>{proof}</li>)}</ul></Read>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function WorkingSet() {
  return (
    <section className="working-set" data-block="lab" data-cover="" data-ledge="shelf" aria-labelledby="working-set-title">
      <div className="working-set__heading"><h2 id="working-set-title" data-part="text">The working set</h2></div>
      <div className="working-set__list">
        {labProjects.map((project) => <Link key={project.slug} data-ledge="row" data-kind={kinds[project.slug]} href={`/work/${project.slug}`}><span>{project.index}</span><strong>{project.title}</strong><span>{project.line}</span><Preview slug={project.slug} className="working-set__picture" /><span aria-hidden="true">↗</span></Link>)}
      </div>
      <Link className="working-set__all" href="/lab">The complete lab</Link>
    </section>
  );
}

function About() {
  return (
    <section className="home-about" id="about" data-block="about" data-cover="" data-ledge="shelf" aria-labelledby="home-about-title">
      <div className="home-about__identity"><strong>THRAIZE</strong><span>{siteConfig.name}</span></div>
      <div className="home-about__copy">
        <h2 id="home-about-title" data-part="text">Full-stack engineer. Product builder. Persistent problem solver.</h2>
        <p>{education.field}, {education.institution}</p>
        <Link href="/about">About Alhassan <span aria-hidden="true">↗</span></Link>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section className="contact-chapter" id="contact" data-block="contact" data-cover="" data-ledge="shelf" aria-labelledby="contact-title">
      <h2 id="contact-title"><Words text="Let’s build something useful." /></h2>
      <p>{siteConfig.availability}</p>
      <a href={contactHref} data-part="plate">{siteConfig.contact.email} <span aria-hidden="true">↗</span></a>
      <Social email={false} />
    </section>
  );
}

/** The home page, built from its own text. Everything stands where it always has unless a visitor moves it. */
export function HomeExperience() {
  const { home, projects } = useDesk();
  const draw = (block: Block) => {
    if (block.tag === "Headline") return <Hero key="headline" text={block.body || "…"} />;
    if (block.tag === "Record") return <Record key="record" />;
    if (block.tag === "Experience") return <Experience key="experience" />;
    if (block.tag === "Lab") return <WorkingSet key="lab" />;
    if (block.tag === "About") return <About key="about" />;
    if (block.tag === "Contact") return <Contact key="contact" />;
    const at = projects.findIndex((one) => one.id === block.id);
    return at < 0 ? null : <Fragment key={block.id}>{at === 0 && <i id="featured-work" className="anchor" />}<ProjectChapter id={block.id} project={projects[at].project} chapter={at + 2} /></Fragment>;
  };
  return <main id="main-content" className="home-experience" tabIndex={-1}>{home.blocks.map(draw)}</main>;
}
