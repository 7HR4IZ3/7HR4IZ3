"use client";

import { featuredProjectEvidence, featuredProjects } from "@/content/projects";

const posterLabels = ["INIT", "SPAWN", "KAIZEN CODE", "SNAPSHOT", "VRMAC", "MOTION CUES", "OPENCODE ANNOTATE", "ACODE", "MERGE"] as const;

function posterEvidence(chapter: number) {
  // Feature one build when a chapter is resolved; otherwise show the constellation opener.
  const index = chapter >= 2 && chapter <= 7 ? chapter - 2 : 0;
  return {
    primary: featuredProjectEvidence[index],
    title: featuredProjects[index]?.title ?? "",
    label: chapter >= 2 && chapter <= 7 ? "SIGNAL RESOLVED" : posterLabels[Math.min(posterLabels.length - 1, Math.max(0, chapter))],
    sats: [featuredProjectEvidence[(index + 1) % featuredProjectEvidence.length], featuredProjectEvidence[(index + 3) % featuredProjectEvidence.length]],
  };
}

/**
 * Static atlas fallback for WebGL-less and reduced-motion devices.
 * Keeps the same evidence-first language as the live scene without WebGL cost.
 */
export function CartographyPoster({ chapter = 0, hint }: { chapter?: number; hint?: string }) {
  const evidence = posterEvidence(chapter);
  return (
    <div className="atlas-poster" aria-hidden="true">
      <span className="atlas-poster__line atlas-poster__line--one" />
      <span className="atlas-poster__line atlas-poster__line--two" />
      <span className="atlas-poster__line atlas-poster__line--three" />
      <span className="atlas-poster__node atlas-poster__node--a" />
      <span className="atlas-poster__node atlas-poster__node--b" />
      <span className="atlas-poster__node atlas-poster__node--c" />
      <span className="atlas-poster__node atlas-poster__node--d" />
      <figure className="atlas-poster__plate" style={{ backgroundImage: `url(${evidence.primary.src})` }}>
        <figcaption>{evidence.label} · {evidence.title}</figcaption>
      </figure>
      <span className="atlas-poster__sat atlas-poster__sat--a" style={{ backgroundImage: `url(${evidence.sats[0].src})` }} />
      <span className="atlas-poster__sat atlas-poster__sat--b" style={{ backgroundImage: `url(${evidence.sats[1].src})` }} />
      {hint ? <span className="atlas-poster__hint">{hint}</span> : null}
    </div>
  );
}
