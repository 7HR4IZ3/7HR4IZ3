"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Icon } from "@/components/icons";

/** VRMac: a Mac's screen pinned in the room. Look round, and it stays where you left it. */
export function VRMac() {
  const head = useRef({ yaw: -16, pitch: 4 });
  const from = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const room = useRef<HTMLDivElement>(null);
  const [through, setThrough] = useState(false);
  const look = (yaw: number, pitch: number) => {
    head.current = { yaw: Math.max(-58, Math.min(58, yaw)), pitch: Math.max(-26, Math.min(30, pitch)) };
    if (room.current) room.current.style.transform = `translateZ(300px) rotateX(${head.current.pitch.toFixed(1)}deg) rotateY(${head.current.yaw.toFixed(1)}deg)`;
  };
  useEffect(() => {
    // The first look round happens by itself, so the trick is plain.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { look(-10, 3); return; }
    let frame = 0;
    const began = performance.now();
    const tick = (now: number) => {
      if (from.current) return;
      const t = (now - began) / 1000;
      look(Math.sin(t * 0.8) * 24, 3 + Math.sin(t * 0.55) * 5);
      if (t < 16) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  const drag = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest("button")) return;
    if (event.type === "pointerdown") { event.currentTarget.setPointerCapture(event.pointerId); from.current = { x: event.clientX, y: event.clientY, ...head.current }; }
    else if (event.type === "pointermove" && from.current && event.buttons) look(from.current.yaw + (event.clientX - from.current.x) * 0.22, from.current.pitch - (event.clientY - from.current.y) * 0.16);
  };
  const key = (event: KeyboardEvent) => {
    const by = { ArrowLeft: [6, 0], ArrowRight: [-6, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[event.key];
    if (!by) return;
    event.preventDefault();
    from.current = { x: 0, y: 0, ...head.current };
    look(head.current.yaw + by[0], head.current.pitch + by[1]);
  };
  return (
    <div className="m-vr" data-through={through || undefined} tabIndex={0} role="application" aria-label="Look round the room with the arrow keys" onKeyDown={key} onPointerDown={drag} onPointerMove={drag}>
      <div className="m-vr__room" ref={room} aria-hidden="true">
        {[0, 90, 180, 270].map((turn) => <i className="m-vr__wall" key={turn} style={{ transform: `rotateY(${turn}deg) translateZ(-420px)` }} />)}
        <i className="m-vr__floor" />
        <div className="m-vr__mac"><header><i /><i /><i /></header><b>A</b><span /><span /><span /></div>
      </div>
      <div className="m-vr__lens" aria-hidden="true" />
      <button type="button" aria-pressed={through} onClick={() => setThrough(!through)} aria-label="See through to the real room"><Icon name="eye" /></button>
    </div>
  );
}
