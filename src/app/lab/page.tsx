import type { Metadata } from "next";
import { Launcher } from "@/components/launcher";
import { labProjects } from "@/content/projects";

export const metadata: Metadata = { title: "Lab", description: "Early builds and experiments by Thraize." };

export default function LabPage() {
  return <Launcher items={labProjects} title="Lab" line={`${labProjects.length} early builds`} />;
}
