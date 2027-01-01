import type { Metadata } from "next";
import { Capsule } from "@/components/window";

export const metadata: Metadata = { title: "Not found" };

export default function NotFound() {
  return <main id="main-content" tabIndex={-1}><Capsule icon="grid" title="404" line="Nothing here" back="/" /></main>;
}
