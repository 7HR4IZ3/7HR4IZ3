import type { CSSProperties } from "react";

/**
 * A project in 160 by 100 pixels: what its app does, drawn so it can be named
 * at a glance. Each has four frames side by side, and moves only where it's
 * asked to. They're drawn by art/previews/draw.py.
 */
export function Preview({ slug, className = "", moving = false }: { slug: string; className?: string; moving?: boolean }) {
  return <span className={`preview ${className}`} data-moving={moving || undefined} aria-hidden="true"><i style={{ "--preview": `url(/previews/${slug}.png)` } as CSSProperties} /></span>;
}
