import Image from "next/image";
import Link from "next/link";
import { kinds } from "@/content/kinds";
import type { Project } from "@/content/projects";

export function ProjectRow({ project }: { project: Project }) {
  return (
    <Link className="project-row" data-ledge="row" data-kind={kinds[project.slug]} href={`/work/${project.slug}`}>
      <span className="project-row__index">{project.index}</span>
      <span className="project-row__identity"><strong>{project.title}</strong><span>{project.status}</span></span>
      <span className="project-row__premise">{project.line}</span>
      <span className="project-row__picture">{project.media && <Image src={project.media.src} alt="" width={project.media.width} height={project.media.height} sizes="180px" />}</span>
      <span className="project-row__arrow" aria-hidden="true">↗</span>
    </Link>
  );
}
