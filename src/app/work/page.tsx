import type { Metadata } from "next";
import { Launcher } from "@/components/launcher";
import { projects } from "@/content/projects";

export const metadata: Metadata = { title: "Work", description: "Products, tools and experiments built by Thraize." };

export default function WorkPage() {
  const rank = (year: string) => (year === "2026" ? 0 : 1);
  return <Launcher items={[...projects].sort((a, b) => rank(a.year) - rank(b.year))} title="Work" line={`${projects.length} projects`} />;
}
