import { Icon } from "@/components/icons";
import type { Project } from "@/content/projects";

/** Where a project can be seen or read, as icons. A lock means the code is private. */
export function ProjectLinks({ project }: { project: Project }) {
  return (
    <span className="project-links">
      {project.links.map((link) => { const code = /github\.com/.test(link.href); return <a key={link.href} href={link.href} target="_blank" rel="noreferrer" aria-label={`${project.title}: ${link.label}`} data-name={code ? "Code" : link.label}><Icon name={code ? "github" : "open"} size={20} /></a>; })}
      {project.privateCode && <span role="img" aria-label="Private code" data-name="Private code"><Icon name="lock" size={18} /></span>}
    </span>
  );
}
