import type { Metadata } from "next";
import Link from "next/link";
import { ProjectIndex } from "@/components/project-index";
import { labProjects } from "@/content/projects";

export const metadata: Metadata = { title: "Lab", description: "Early products and experiments from Thraize, labelled by how far they got." };

export default function LabPage() {
  return (
    <main id="main-content" className="page" tabIndex={-1}>
      <header className="page__intro">
        <h1>The lab</h1>
        <p>Early products and experiments, labelled by how far they got. Some of them turn into real things.</p>
      </header>
      <i className="shelf" data-ledge="shelf" aria-hidden="true" />
      <ProjectIndex title="Still early" id="early" items={labProjects} />
      <section className="story" aria-labelledby="studies">
        <h2 id="studies">Studies</h2>
        <div><p><Link href="/showcase/ink-blueprint">The ink study</Link> is an earlier way of drawing six of these projects on one sheet of paper.</p></div>
      </section>
      <section className="story" aria-labelledby="private">
        <h2 id="private">What stays private</h2>
        <div><p>Private work gets a short description and no link to its code. Customer data and unreleased details never appear here.</p></div>
      </section>
    </main>
  );
}
