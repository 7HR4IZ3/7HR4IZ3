"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { Icon, type IconName } from "@/components/icons";
import { useScene } from "@/components/scene";
import { MarkIcon } from "@/components/window";
import { projects } from "@/content/projects";
import { REACH, type Spot } from "@/content/rooms";

const skies: [label: string, hour: number, icon: IconName][] = [["Sunrise", 6.6, "rise"], ["Day", 12.5, "sun"], ["Sunset", 18.45, "set"], ["Night", 22, "moon"]];

/** MACLand, as a map of this room: every window, standing where it stands, and the four skies. */
export function Macland({ room }: { room: { id: string; spot: Spot }[] }) {
  const { stage, status } = useScene();
  const ring = useRef<HTMLDivElement>(null);
  useEffect(() => stage?.watch((now) => {
    if (!ring.current) return;
    ring.current.style.transform = `translateZ(${now.small ? 168 : 250}px) rotateX(.1rad) rotateY(${(now.angle * 0.62).toFixed(4)}rad)`;
    for (const el of ring.current.children as HTMLCollectionOf<HTMLElement>) { const one = now.windows.get(el.dataset.id!); if (one) el.style.setProperty("--a", `${((one.x / now.reach) * 0.62).toFixed(4)}rad`); }
  }), [stage]);
  const hour = status?.hour ?? 12;
  return (
    <div className="macland">
      <div className="macland__world">
        <div className="macland__ring" ref={ring}>
          {room.map(({ id, spot }) => {
            const slug = id === "code" ? "openhub" : id.replace(/-\d+$/, "");
            const name = id === "code" ? "the code of this page" : projects.find((item) => item.slug === slug)?.title ?? id;
            return (
              <button type="button" key={id} data-id={id} aria-label={`Go to ${name}`} data-here={status?.here === id || undefined} onClick={() => stage?.go(id)}
                style={{ "--a": `${((spot.x / REACH.wide) * 0.62).toFixed(4)}rad`, "--tw": `${Math.round(spot.w * 0.17)}px`, "--th": `${Math.round(spot.h * 0.17)}px`, "--tws": `${Math.round(spot.ws * 0.158)}px`, "--ths": `${Math.round(spot.hs * 0.17)}px` } as CSSProperties}>
                <MarkIcon slug={slug} size={30} />
              </button>
            );
          })}
        </div>
      </div>
      <div className="macland__bar">
        <button type="button" className="macland__sky" data-on={status?.live || undefined} aria-label="The time in Nigeria now" aria-pressed={!!status?.live} onClick={() => void stage?.slideTo(null)}><Icon name="live" size={18} /></button>
        {skies.map(([label, at, icon]) => <button type="button" className="macland__sky" key={label} data-sky={icon} data-on={(!status?.live && Math.abs(hour - at) < 0.2) || undefined} aria-label={label} onClick={() => void stage?.slideTo(at)}><Icon name={icon} size={18} /></button>)}
      </div>
    </div>
  );
}
