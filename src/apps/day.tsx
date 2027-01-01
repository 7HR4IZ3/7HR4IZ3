"use client";

import type { KeyboardEvent, PointerEvent } from "react";
import { useScene } from "@/components/scene";
import { MarkIcon } from "@/components/window";
import { commitsByHour, mostCommitsInAnHour } from "@/content/commits";
import { projectNamed } from "@/content/home-source";

const spoken = (hour: number) => `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`;
const at = (hour: number, r: number) => { const angle = (hour / 24) * Math.PI * 2 + Math.PI / 2; return [(200 + Math.cos(angle) * r).toFixed(2), (200 + Math.sin(angle) * r).toFixed(2)] as const; };

/** My 451 public commits of 2026 round a clock, midnight at the bottom. Turn it and the sun, the crew and the commit follow. */
export function Day() {
  const { stage, status } = useScene();
  const hour = status ? Math.floor(status.hour) : 12;
  const [count, date, project, message] = commitsByHour[hour];
  const known = projectNamed(project);
  const set = (event: PointerEvent<SVGSVGElement>) => {
    if (event.type === "pointerdown") event.currentTarget.setPointerCapture(event.pointerId);
    else if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const box = event.currentTarget.getBoundingClientRect();
    const angle = Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - box.width / 2);
    stage?.setHour((((angle - Math.PI / 2) / (Math.PI * 2)) * 24 + 48) % 24);
  };
  const key = (event: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (by) { event.preventDefault(); stage?.setHour((hour + by + 24) % 24 + 0.5); }
  };
  return (
    <div className="day">
      <svg viewBox="0 0 400 400" role="slider" tabIndex={0} data-hold="" data-keys="" aria-label="Commits by hour in 2026" aria-valuemin={0} aria-valuemax={23} aria-valuenow={hour} aria-valuetext={`${spoken(hour)}, ${count} commits`} onPointerDown={set} onPointerMove={set} onKeyDown={key}>
        {commitsByHour.map(([value], index) => { const [x0, y0] = at(index + 0.5, 118); const [x1, y1] = at(index + 0.5, 124 + (value / mostCommitsInAnHour) * 58); return <line key={index} x1={x0} y1={y0} x2={x1} y2={y1} className={index === hour ? "is-now" : undefined} style={{ ["--n" as string]: index }} />; })}
        <text x="200" y="176" textAnchor="middle">{count}</text>
      </svg>
      <div className="day__one" aria-live="polite">
        <p>{known ? <MarkIcon slug={known.slug} size={26} /> : <MarkIcon slug="" size={26} />}<time>{date}</time></p>
        <p className="day__said">{message}</p>
      </div>
    </div>
  );
}
