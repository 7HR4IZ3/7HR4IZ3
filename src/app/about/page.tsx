import type { Metadata } from "next";
import { capabilities, education, experience } from "@/content/experience";
import { contactHref, siteConfig } from "@/content/site";

export const metadata: Metadata = { title: "About", description: `About ${siteConfig.name}, the full-stack engineer behind ${siteConfig.alias}.` };

const principles = [
  ["Begin with the real problem", "I follow how people actually do the thing before I choose a framework or polish what’s on the surface."],
  ["Think about the whole product", "Screens, data, permissions, deployment and support are all one experience to the person using it."],
  ["Say what it costs", "A decision is more useful when everyone can see the trade and the other option."],
  ["Build for change", "Clear contracts and an easy way back matter more than architecture that looks impressive."],
  ["Stay for the awkward middle", "Integration, debugging, release, documentation and maintenance are part of the work."],
] as const;

export default function AboutPage() {
  return (
    <main id="main-content" className="page" tabIndex={-1}>
      <header className="page__intro">
        <h1>{siteConfig.name}</h1>
        <p>I’m a full-stack engineer in Nigeria. I build AI developer tools, web products, native apps and the odd thing that doesn’t fit a category. Online I go by Thraize.</p>
      </header>
      <i className="shelf" data-ledge="shelf" aria-hidden="true" />
      <section className="story" aria-labelledby="both-ways">
        <h2 id="both-ways">I work in both directions</h2>
        <div>
          <p>Down into runtimes, native bridges, protocols, databases and build systems.</p>
          <p>Up into interfaces, wording, reliability and the moment someone decides whether a tool makes sense.</p>
        </div>
      </section>
      <section className="story" aria-labelledby="do">
        <h2 id="do">What I do</h2>
        <ul>{capabilities.map(([title, copy]) => <li key={title}><h3>{title}</h3>{copy}</li>)}</ul>
      </section>
      <section id="experience" aria-labelledby="where">
        <h2 id="where">Where I’ve worked</h2>
        <div className="jobs">
          {experience.map((item) => (
            <article key={item.organization}>
              <div><h3>{item.organization}</h3><p>{item.role}</p><p>{item.period.replace(" — ", " to ")}</p></div>
              <p>{item.summary}</p>
            </article>
          ))}
          <article>
            <div><h3>{education.institution}</h3><p>{education.programme}, {education.level.toLowerCase()}</p></div>
            <p>{education.field}. {education.summary}</p>
          </article>
        </div>
      </section>
      <section className="story" aria-labelledby="how">
        <h2 id="how">How I work</h2>
        <ul>{principles.map(([title, copy]) => <li key={title}><h3>{title}</h3>{copy}</li>)}</ul>
      </section>
      <section id="contact" aria-labelledby="talk">
        <h2 id="talk">Let’s build something useful.</h2>
        <p className="contact__text">{siteConfig.availability}</p>
        <div className="contact__links">
          <a className="button" href={contactHref}>{siteConfig.contact.email}</a>
          <a className="button button--plain" href={siteConfig.contact.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          <a className="button button--plain" href={siteConfig.contact.github} target="_blank" rel="noreferrer">GitHub</a>
        </div>
      </section>
    </main>
  );
}
