import { Children, Fragment, cloneElement, type ReactElement, type ReactNode } from "react";
import { ImageResponse } from "next/og";
import { Icon, type IconName } from "@/components/icons";
import { markOf } from "@/content/marks";
import { getProject } from "@/content/projects";

export const alt = "A project by Thraize";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The image maker can't read fragments, so the lines of an icon go straight into its svg. */
const flat = (node: ReactNode): ReactNode[] => Children.toArray(node).flatMap((one) => ((one as ReactElement).type === Fragment ? flat((one as ReactElement<{ children: ReactNode }>).props.children) : [one]));
const drawn = (name: IconName) => { const svg = Icon({ name, size: 74 }) as ReactElement<{ children: ReactNode }>; return cloneElement(svg, { stroke: "currentColor" } as object, ...flat(svg.props.children)); };

export default async function ProjectOpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  const title = project?.title ?? "Thraize";
  const premise = project?.line ?? "Software for ideas that do not fit a template.";

  const mark = markOf(slug);

  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(#33305f, #b0688a 52%, #56406f 52.2%, #1b2048)", color: "#fff" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 860, padding: "58px 60px 54px", borderRadius: 56, background: "rgba(20, 28, 56, 0.86)", border: "2px solid rgba(255, 255, 255, 0.34)", textAlign: "center" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 150, height: 150, borderRadius: 75, color: mark.ink ?? "#fff", background: `linear-gradient(160deg, ${mark.from}, ${mark.to})` }}>{drawn(mark.icon)}</div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 34, fontSize: title.length > 18 ? 58 : 82, lineHeight: 1.05, letterSpacing: "-2px" }}>{title}</div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 18, fontSize: 33, lineHeight: 1.3, color: "#d3daf2" }}>{premise}</div>
      </div>
    </div>,
    size,
  );
}
