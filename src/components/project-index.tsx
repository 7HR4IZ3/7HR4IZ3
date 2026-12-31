import Link from "next/link";
import type { Project } from "@/content/projects";

export function ProjectIndex({ title, id, items }: { title: string; id: string; items: Project[] }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <ul className="index">
        {items.map((project) => (
          <li key={project.slug}>
            <Link href={`/work/${project.slug}`}><strong>{project.title}</strong><span>{project.line}</span><span>{project.status}</span></Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
