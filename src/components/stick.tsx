"use client";

import { useRef, type PointerEvent } from "react";

/** A thumb stick. It reports -1 to 1 on each axis, and 0 when let go. */
export function Stick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const knob = useRef<HTMLElement>(null);
  const set = (event: PointerEvent<HTMLDivElement>, end = false) => {
    const box = event.currentTarget.getBoundingClientRect();
    const reach = box.width * 0.34;
    let x = end ? 0 : (event.clientX - box.left - box.width / 2) / reach;
    let y = end ? 0 : (event.clientY - box.top - box.height / 2) / reach;
    const length = Math.hypot(x, y);
    if (length > 1) { x /= length; y /= length; }
    if (knob.current) knob.current.style.transform = `translate(${x * reach}px, ${y * reach}px)`;
    onMove(x, y);
  };
  return (
    <div className="stick" aria-hidden="true"
      onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); set(event); }}
      onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) set(event); }}
      onPointerUp={(event) => set(event, true)} onPointerCancel={(event) => set(event, true)}>
      <i ref={knob} />
    </div>
  );
}
