import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import { markOf, tintOf } from "@/content/marks";
import type { Project } from "@/content/projects";
import { boxOf, standing, type Spot } from "@/content/rooms";

type WindowProps = { id: string; spot: Spot; label: string; children: ReactNode; tint?: string; coder?: boolean; bare?: boolean; fixed?: boolean; kind?: string; row?: ReactNode; project?: Project; open?: boolean };

/** One glass window. Its controls sit under it, as they do in MACLand, and its name shows when you point at them. */
export function Window({ id, spot, label, children, tint, coder, bare, fixed, kind, row, project, open = true }: WindowProps) {
  return (
    <section className={`window${bare ? " window--bare" : ""}`} data-window={id} data-box={boxOf(spot)} data-tint={tint ?? (project ? tintOf(project.slug) : "120,150,255")} data-coder={coder ? "" : undefined} data-bare={bare ? "" : undefined} data-fixed={fixed ? "" : undefined} aria-label={label} style={standing(spot) as CSSProperties}>
      {bare ? children : (
        <>
          <div className="window__glass"><div className={`window__app${kind ? ` ${kind}` : ""}`}>{children}</div></div>
          <div className="window__row">
            <span className="window__side">{row ?? (project && <ProjectLinks project={project} />)}</span>
            <i className="window__bar" data-bar="" aria-hidden="true"><span>{label}</span></i>
            <span className="window__side">{project && open && <Link className="knob" data-open="" href={`/work/${project.slug}`} aria-label={`Open ${project.title}`}><Icon name="open" size={17} /></Link>}</span>
          </div>
        </>
      )}
    </section>
  );
}

const codeLink = (href: string) => href.includes("github.com");
/** The ways out of a project: the thing itself and its code. */
export function ProjectLinks({ project }: { project: Project }) {
  const live = project.links.find((link) => !codeLink(link.href));
  const code = project.links.find((link) => codeLink(link.href));
  return (
    <>
      {code && <a className="knob" href={code.href} target="_blank" rel="noreferrer" aria-label={`${project.title} code on GitHub`}><Icon name="github" size={17} /></a>}
      {project.privateCode && <span className="knob knob--still" role="img" aria-label="The code is private"><Icon name="lock" size={16} /></span>}
      {live && <a className="knob" href={live.href} target="_blank" rel="noreferrer" aria-label={`${live.label}: ${project.title}`}><Icon name="away" size={17} /></a>}
    </>
  );
}

/** A project's round mark. */
export function MarkIcon({ slug, size = 40 }: { slug: string; size?: number }) {
  const mark = markOf(slug);
  return <i className="mark" style={{ "--from": mark.from, "--to": mark.to, "--size": `${size}px`, color: mark.ink ?? "#fff" } as CSSProperties} aria-hidden="true"><Icon name={mark.icon} size={Math.round(size * 0.5)} /></i>;
}

/** Who or what this page is, in one small capsule. */
export function Capsule({ mark, icon, title, line, back, free, quiet }: { mark?: string; icon?: IconName; title: string; line: string; back?: string; free?: boolean; quiet?: boolean }) {
  return (
    <header className={`capsule${quiet ? " capsule--quiet" : ""}`} aria-hidden={quiet || undefined}>
      {back ? <Link className="capsule__back" href={back} aria-label="Back to all work"><Icon name="left" size={18} /></Link> : null}
      {mark ? <MarkIcon slug={mark} size={38} /> : icon ? <i className="mark mark--plain"><Icon name={icon} size={19} /></i> : <Logo />}
      <div>{quiet ? <strong>{title}</strong> : <h1>{title}</h1>}<p>{line}</p></div>
      {free && <i className="capsule__free"><span className="sr-only">Open to work</span></i>}
    </header>
  );
}
/** The mark this site has always had. */
export function Logo({ size = 38 }: { size?: number }) {
  return <svg className="logo" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#11110f" /><circle cx="32" cy="32" r="21" fill="none" stroke="#8b9078" strokeWidth="5" /><path d="M13 32h9m20 0h9M32 13v9m0 20v9" stroke="#e8e2d6" strokeWidth="4" /><rect x="23.5" y="23.5" width="17" height="17" transform="rotate(45 32 32)" fill="#f05a28" /><path d="M28 27.5h7.5V37" fill="none" stroke="#11110f" strokeWidth="3" /></svg>;
}
