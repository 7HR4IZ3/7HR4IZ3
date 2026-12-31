"use client";

import { useRef } from "react";
import { useScene } from "@/components/scene";
import { commitsByHour, mostCommitsInAnHour } from "@/content/commits";

const label = (hour: number) => `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`;

/** A year of commits by hour. It is also how a visitor changes the time of day. */
export function Hours({ blockKey, title }: { blockKey: string; title: string }) {
  const { stage, status } = useScene();
  const bars = useRef<HTMLDivElement>(null);
  const hour = status ? Math.floor(status.hour) : 12;
  const [count, date, project, message] = commitsByHour[hour];
  const move = (x: number) => {
    const box = bars.current?.getBoundingClientRect();
    if (box) stage?.setHour(Math.min(23.95, Math.max(0, ((x - box.left) / box.width) * 24)));
  };
  return (
    <section className="hours" data-block={blockKey} aria-labelledby="hours-title">
      <div className="hours__words">
        <h2 id="hours-title" data-part="text">{title}</h2>
        <div data-part="text" aria-live="polite">
          <p className="hours__now"><b>{status?.clock ?? "\u00a0"}</b> {status?.live === false ? "" : "in Nigeria"}</p>
          <p>{status ? `${status.phase}, with ${status.crew} on shift.` : "\u00a0"} I made {count} public commits at this hour in 2026. One of them, on {date} for {project}: “{message}”</p>
          <p className="hours__hint">{status?.live === false ? <button type="button" className="quiet" onClick={() => stage?.setHour(null)}>Back to the real time</button> : "Drag across the bars to change the time of day."}</p>
        </div>
      </div>
      <div
        className="hours__bars" ref={bars} data-part="text" role="slider" tabIndex={0} aria-label="Time of day" aria-valuemin={0} aria-valuemax={23} aria-valuenow={hour} aria-valuetext={`${label(hour)}, ${count} commits`}
        onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); move(event.clientX); }}
        onPointerMove={(event) => { if (event.buttons) move(event.clientX); }}
        onKeyDown={(event) => {
          const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
          if (step) { event.preventDefault(); stage?.setHour((hour + step + 24) % 24); }
        }}
      >
        {commitsByHour.map(([value], at) => <i key={at} className={at === hour ? "is-now" : undefined} style={{ ["--h" as string]: value / mostCommitsInAnHour }} aria-hidden="true"><span>{at % 6 === 0 ? label(at) : ""}</span></i>)}
      </div>
      <i className="shelf" data-ledge="shelf" aria-hidden="true" />
    </section>
  );
}
