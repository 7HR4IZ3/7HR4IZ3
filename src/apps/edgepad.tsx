"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Icon, type IconName } from "@/components/icons";
import { useRemote } from "@/components/remote-host";
import { useScene } from "@/components/scene";
import { clockText } from "@/stage/light";

type Point = [number, number];
/** Which of the three shapes a line is, if any. */
export function shapeOf(points: Point[]): "ring" | "tick" | "zed" | null {
  if (points.length < 6) return null;
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const wide = right - left;
  const tall = bottom - top;
  if (Math.max(wide, tall) < 34) return null;
  const [x0, y0] = points[0];
  const [x1, y1] = points[points.length - 1];
  const size = Math.max(wide, tall);
  let length = 0;
  for (let at = 1; at < points.length; at += 1) length += Math.hypot(points[at][0] - points[at - 1][0], points[at][1] - points[at - 1][1]);
  if (Math.hypot(x1 - x0, y1 - y0) < size * 0.38 && length > size * 2.1 && Math.min(wide, tall) > size * 0.5) return "ring";
  // Count the times it turns back on itself from side to side.
  const turns: number[] = [];
  let mark = x0;
  let way = 0;
  for (const [x] of points) {
    if (way === 0) { if (Math.abs(x - mark) > wide * 0.18) { way = Math.sign(x - mark); mark = x; } }
    else if (Math.sign(x - mark) === way) mark = x;
    else if (Math.abs(x - mark) > wide * 0.3) { turns.push(way); way = -way; mark = x; }
  }
  if (turns.length === 2 && turns[0] === 1 && y1 > y0 + tall * 0.5) return "zed";
  const low = points[ys.indexOf(bottom)];
  if (!turns.length && x1 > x0 && low[0] > left + wide * 0.1 && low[0] < left + wide * 0.65 && y1 < bottom - tall * 0.5 && y1 < y0) return "tick";
  return null;
}

function Slider({ side, icon, label, value, text, onSet, onEnd }: { side: string; icon: IconName; label: string; value: number; text: string; onSet: (value: number) => void; onEnd: () => void }) {
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (event.type === "pointerdown") event.currentTarget.setPointerCapture(event.pointerId);
    else if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const box = event.currentTarget.getBoundingClientRect();
    onSet(Math.min(1, Math.max(0, 1 - (event.clientY - box.top) / box.height)));
  };
  const key = (event: KeyboardEvent) => {
    const by = { ArrowUp: 0.04, ArrowRight: 0.04, ArrowDown: -0.04, ArrowLeft: -0.04, PageUp: 0.2, PageDown: -0.2, Home: -1, End: 1 }[event.key];
    if (by) { event.preventDefault(); onSet(Math.min(1, Math.max(0, value + by))); }
  };
  return (
    <div className={`edgepad__slide edgepad__slide--${side}`} role="slider" tabIndex={0} data-hold="" data-keys="" aria-orientation="vertical" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)} aria-valuetext={text}
      onPointerDown={move} onPointerMove={move} onPointerUp={onEnd} onPointerCancel={onEnd} onBlur={onEnd} onKeyDown={key}>
      <i style={{ height: `${Math.round(value * 100)}%` }} /><Icon name={icon} size={19} />
    </div>
  );
}

/** Edgepad, working the site: the edges set the sun and the crew, the strip turns the room, and shapes do things. */
export function Edgepad() {
  const { stage, status } = useScene();
  const remote = useRemote();
  const [show, setShow] = useState<{ kind: "sun" | "crew" | "spin" | "key"; icon?: IconName } | null>(null);
  const [crew, setCrew] = useState<number | null>(null);
  const line = useRef<SVGPolylineElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const points = useRef<Point[]>([]);
  const jog = useRef({ x: 0, on: false });
  const gone = useRef(0);
  const hour = status?.hour ?? 12;
  const sun = hour <= 12 ? hour / 12 : (24 - hour) / 12;
  const people = crew ?? status?.crew ?? 8;

  useEffect(() => () => clearTimeout(gone.current), []);
  useEffect(() => stage?.watch((now) => { if (strip.current) strip.current.style.setProperty("--slide", `${(-now.at * 0.32).toFixed(1)}px`); }), [stage]);
  const flash = (next: NonNullable<typeof show>, stay = 1100) => { setShow(next); clearTimeout(gone.current); gone.current = window.setTimeout(() => setShow(null), stay); };
  const end = () => { clearTimeout(gone.current); gone.current = window.setTimeout(() => setShow(null), 700); };
  const act = (icon: IconName, run: () => void) => { flash({ kind: "key", icon }); run(); };

  const draw = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const at: Point = [((event.clientX - box.left) / box.width) * 300, ((event.clientY - box.top) / box.height) * 190];
    if (event.type === "pointerdown") { event.currentTarget.setPointerCapture(event.pointerId); points.current = [at]; }
    else if (event.type === "pointermove") { if (!event.currentTarget.hasPointerCapture(event.pointerId)) return; points.current.push(at); }
    else {
      const shape = shapeOf(points.current);
      if (shape === "ring") act("grid", () => stage?.overview(!stage.over));
      if (shape === "tick") act("party", () => stage?.everyone("cheer", 2.4));
      if (shape === "zed") act("moon", () => { void stage?.slideTo(23.4).then(() => stage.everyone("sleep", 7)); });
      points.current = [];
    }
    line.current?.setAttribute("points", points.current.map((point) => point.map((value) => value.toFixed(1)).join(",")).join(" "));
  };
  const spin = (event: PointerEvent<HTMLDivElement>) => {
    if (event.type === "pointerdown") { event.currentTarget.setPointerCapture(event.pointerId); jog.current = { x: event.clientX, on: true }; flash({ kind: "spin", icon: "right" }, 9000); return; }
    if (event.type !== "pointermove") { jog.current.on = false; end(); return; }
    if (!jog.current.on) return;
    const by = event.clientX - jog.current.x;
    jog.current.x = event.clientX;
    if (by) setShow({ kind: "spin", icon: by > 0 ? "right" : "left" });
    stage?.spin(by * 3.2);
  };
  const keys: [IconName, string, () => void][] = [
    ["party", "Cheer", () => stage?.everyone("cheer", 2.4)],
    ["pad", "Drive the crew", () => stage?.drive(true)],
    ["grid", "See the whole room", () => stage?.overview(!stage.over)],
    ["phone", "Phone remote", () => { remote.begin(); stage?.go("hoot"); }],
    ["live", "Back to now", () => { void stage?.slideTo(null); stage?.setCrew(null); setCrew(null); }],
  ];

  return (
    <div className="edgepad" data-show={show?.kind}>
      <div className="edgepad__keys">{keys.map(([icon, label, run]) => <button type="button" key={icon} aria-label={label} data-name={label} onClick={() => act(icon, run)} data-on={(show?.kind === "key" && show.icon === icon) || undefined}><Icon name={icon} size={21} /></button>)}</div>
      <Slider side="left" icon="sun" label="Sun" value={sun} text={clockText(hour)} onEnd={end} onSet={(value) => { setShow({ kind: "sun" }); stage?.setHour(Math.min(23.95, hour > 12.01 ? 24 - value * 12 : value * 12)); }} />
      <div className="edgepad__middle">
        <svg viewBox="0 0 300 190" preserveAspectRatio="none" data-hold="" className="edgepad__draw" onPointerDown={draw} onPointerMove={draw} onPointerUp={draw} onPointerCancel={draw} aria-hidden="true">
          <g className="edgepad__hints"><circle cx="62" cy="95" r="21" pathLength={1} /><path pathLength={1} d="m131 97 13 14 26-37" /><path pathLength={1} d="M220 76h36l-36 38h36" /></g>
          <polyline ref={line} points="" />
        </svg>
        {show && (
          <div className="edgepad__say" aria-hidden="true">
            {show.kind === "sun" && <b>{clockText(hour).split(" ")[0]}<small>{clockText(hour).split(" ")[1]}</small></b>}
            {show.kind === "crew" && <b>{people}</b>}
            {(show.kind === "key" || show.kind === "spin") && <Icon name={show.icon!} size={46} />}
          </div>
        )}
      </div>
      <Slider side="right" icon="people" label="How many crew" value={people / 30} text={`${people} crew`} onEnd={end} onSet={(value) => { const next = Math.round(value * 30); setShow({ kind: "crew" }); if (next !== people) { setCrew(next); stage?.setCrew(next); } }} />
      <div className="edgepad__strip" data-hold="" ref={strip} onPointerDown={spin} onPointerMove={spin} onPointerUp={spin} onPointerCancel={spin}>
        <button type="button" aria-label="Turn left" onClick={() => stage?.step(-1)}><Icon name="left" size={17} /></button>
        <i aria-hidden="true" />
        <button type="button" aria-label="Turn right" onClick={() => stage?.step(1)}><Icon name="right" size={17} /></button>
      </div>
    </div>
  );
}
