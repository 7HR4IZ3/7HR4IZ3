"use client";

import { useScene } from "@/components/scene";
import { models } from "@/models";

export const hasModel = (slug: string) => slug in models;
/** The same small working model the television shows, on the project's own page. */
export function WorkingModel({ slug, title }: { slug: string; title: string }) {
  const { stage } = useScene();
  const Model = models[slug];
  return Model ? <div className="case-model bcast__screen"><div className="bcast__live" role="group" aria-label={`A small working model of ${title}`}><Model stage={stage} /></div><span className="bcast__scanlines" aria-hidden="true" /></div> : null;
}
