import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { ProjectRow } from "@/components/project-row";
import { projects } from "@/content/projects";

export const metadata: Metadata = { title: "Lab", description: "Early products and local experiments from Thraize, labeled by verified maturity." };

export default function LabPage() {
  return (
    <PageShell>
      <header className="index-intro index-intro--lab">
        <div><span>{String(projects.length).padStart(2, "0")} RECORDS</span></div>
        <h1>Work before the launch story.</h1>
      </header>
      <section data-ledge="shelf" className="project-index" aria-label="All projects">
        {projects.map((project) => <ProjectRow project={project} key={project.slug} />)}
      </section>
    </PageShell>
  );
}
