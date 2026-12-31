import type { Metadata } from "next";
import { ProjectIndex } from "@/components/project-index";
import { featuredProjects, projects } from "@/content/projects";

export const metadata: Metadata = { title: "Work", description: "Products, tools and experiments built by Thraize." };

export default function WorkPage() {
  const rest = projects.filter((project) => project.featuredOrder === null);
  const recent = rest.filter((project) => project.year === "2026");
  const earlier = rest.filter((project) => project.year !== "2026");
  return (
    <main id="main-content" className="page" tabIndex={-1}>
      <header className="page__intro">
        <h1>Everything I’ve built</h1>
        <p>{projects.length} projects, newest and best first. Each one says what it is, what was hard about it and how far along it is.</p>
      </header>
      <i className="shelf" data-ledge="shelf" aria-hidden="true" />
      <ProjectIndex title="Start here" id="best" items={featuredProjects} />
      <ProjectIndex title="Also from 2026" id="recent" items={recent} />
      <ProjectIndex title="Earlier work" id="earlier" items={earlier} />
    </main>
  );
}
