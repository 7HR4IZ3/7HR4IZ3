"use client";

import Link from "next/link";
import { useState } from "react";
import { Room } from "@/components/scene";
import { Capsule, MarkIcon, Window } from "@/components/window";
import type { Project } from "@/content/projects";
import { arrange } from "@/content/rooms";

/** Every project as its round mark, like the launcher in MACLand. What you point at shows in the capsule; on a phone the names sit underneath. */
export function Launcher({ items, title, line }: { items: Project[]; title: string; line: string }) {
  const [seen, setSeen] = useState<Project | null>(null);
  const across = Math.min(11, Math.ceil(Math.sqrt(items.length * 2.6)));
  const rows = Math.ceil(items.length / across);
  const [spot] = arrange([{ w: across * 92 + 20, h: rows * 100 + 30, ws: 352, hs: Math.min(500, Math.ceil(items.length / 4) * 96 + 20) }]);
  return (
    <main id="main-content" tabIndex={-1}>
      <Capsule icon="grid" title={title} line={line} />
      {seen && <Capsule mark={seen.slug} title={seen.title} line={seen.line} quiet />}
      <Room label={title}>
        <Window id="launcher" spot={spot} label={title} bare>
          <ul className="launcher" data-scroll="" onPointerLeave={() => setSeen(null)} style={{ ["--across" as string]: across }}>
            {items.map((item, index) => <li key={item.slug} style={{ ["--n" as string]: index }}><Link href={`/work/${item.slug}`} onPointerEnter={(event) => { if (event.pointerType === "mouse") setSeen(item); }} onFocus={() => setSeen(item)} onBlur={() => setSeen(null)} aria-label={`${item.title}. ${item.line}`}><MarkIcon slug={item.slug} size={60} /><span>{item.shortTitle}</span></Link></li>)}
          </ul>
        </Window>
      </Room>
    </main>
  );
}
