import Link from "next/link";
import { Preview } from "@/components/preview";
import { kinds } from "@/content/kinds";
import type { Project } from "@/content/projects";

export function ProjectRow({ project }: { project: Project }) {
  return (
    <Link className="project-row" data-ledge="row" data-kind={kinds[project.slug]} href={`/work/${project.slug}`}>
      <span className="project-row__index">{project.index}</span>
      <span className="project-row__identity"><strong>{project.title}</strong><span>{project.status}</span></span>
      <span className="project-row__premise">{project.line}</span>
      <Preview slug={project.slug} className="project-row__picture" />
      <span className="project-row__arrow" aria-hidden="true">↗</span>
    </Link>
  );
}
