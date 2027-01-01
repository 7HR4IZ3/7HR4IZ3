import Image from "next/image";
import type { ReactNode } from "react";
import { Cashflow } from "@/apps/cashflow";
import { Edgepad } from "@/apps/edgepad";
import { Hoot } from "@/apps/hoot";
import { Kaizen } from "@/apps/kaizen";
import { Macland } from "@/apps/macland";
import { MotionCues } from "@/apps/motion";
import { Satchel } from "@/apps/satchel";
import { Whot } from "@/apps/whot";
import { MarkIcon, Window } from "@/components/window";
import type { Project } from "@/content/projects";
import type { Spot } from "@/content/rooms";

export type Standing = { id: string; spot: Spot };

/** What a project's window holds: the small working version where there is one, and otherwise its picture or its mark. */
function inside(project: Project, room: Standing[]): ReactNode {
  switch (project.slug) {
    case "edgepad": return <Edgepad />;
    case "macland": return <Macland room={room} />;
    case "whot-arena": return <Whot />;
    case "satchel": return <Satchel />;
    case "hoot": return <Hoot />;
    case "kaizen-code": return <Kaizen />;
    case "cashflow": return <Cashflow />;
    case "motion-cues": return <MotionCues />;
    default: return project.media
      ? <Image className="window__picture" src={project.media.src} alt={project.media.alt} width={project.media.width} height={project.media.height} sizes="(max-width: 760px) 340px, 680px" unoptimized={project.media.src.endsWith(".svg")} draggable={false} />
      : <div className="window__mark"><MarkIcon slug={project.slug} size={132} /></div>;
  }
}

export function ProjectWindow({ project, id, spot, room, open }: { project: Project; id: string; spot: Spot; room: Standing[]; open?: boolean }) {
  return <Window id={id} spot={spot} label={project.title} project={project} open={open}>{inside(project, room)}</Window>;
}
