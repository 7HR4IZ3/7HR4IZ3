import type { ReactNode } from "react";

/** next/link: a page that is part of the demo opens here. In a practice game, "Leave" and "Back to play" lead to the house rules. */
export const road = { go: (href: string) => void href };
export default function Link({ href, children, ...rest }: { href: string; children?: ReactNode; className?: string }) {
  const named = children === "Leave" ? "House rules" : children === "Back to play" && !rest.className?.includes("button") ? "House rules" : children;
  return <a {...rest} href={`#${href}`} draggable={false} onClick={(event) => { event.preventDefault(); road.go(href); }}>{named}</a>;
}
