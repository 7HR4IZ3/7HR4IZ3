import { ImageResponse } from "next/og";
import { getProject } from "@/content/projects";

export const alt = "A project by Thraize";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function ProjectOpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  const title = project?.title ?? "Thraize";
  const premise = project?.line ?? "Software for ideas that do not fit a template.";

  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#eccfc0", color: "#1c1822", padding: "68px", borderTop: "26px solid #ef5b2a" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28 }}>
        <span>Thraize</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        <div style={{ display: "flex", fontSize: 112, lineHeight: 0.95, letterSpacing: "-6px", maxWidth: 1040 }}>{title}</div>
        <div style={{ display: "flex", fontSize: 34, lineHeight: 1.35, maxWidth: 900, color: "#3b3440" }}>{premise}</div>
      </div>
      <div style={{ display: "flex", fontSize: 24 }}>thraize.vercel.app</div>
    </div>,
    size,
  );
}
