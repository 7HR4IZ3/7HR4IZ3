"use client";

import { useEffect, useRef } from "react";
import type { Stage } from "@/stage/engine";

/** Motion Cues: dots at the edges of a screen that move the way you do. Here the page is the car, so scroll it. */
export function MotionCues({ stage }: { stage: Stage | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const tilt = useRef(0);
  useEffect(() => {
    const el = canvas.current;
    const pen = el?.getContext("2d");
    if (!stage || !el || !pen) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let slide = 0;
    let lean = 0;
    return stage.watch(({ speed, dt }) => {
      const wide = el.clientWidth;
      const tall = el.clientHeight;
      const ratio = Math.min(2, devicePixelRatio || 1);
      if (el.width !== Math.round(wide * ratio) || el.height !== Math.round(tall * ratio)) { el.width = Math.round(wide * ratio); el.height = Math.round(tall * ratio); }
      slide -= Math.max(-900, Math.min(900, speed)) * dt * 0.5 + (calm ? 0 : 7 * dt);
      lean += (tilt.current - lean) * 0.1;
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.clearRect(0, 0, wide, tall);
      const gap = tall / 7;
      for (let column = 0; column < 4; column += 1) for (const side of [-1, 1]) for (let row = -2; row < 9; row += 1) {
        const y = row * gap + (((slide * (1 - column * 0.14) + (column % 2) * gap * 0.5) % gap) + gap) % gap;
        const bow = Math.sin(Math.min(1, Math.max(0, y / tall)) * Math.PI);
        const x = (side < 0 ? gap * (0.5 + column * 0.72) : wide - gap * (0.5 + column * 0.72)) - lean * gap * 1.5 * (0.3 + bow * 0.7);
        pen.fillStyle = column === 1 && (Math.round((y - slide) / gap) & 3) === 0 ? "#ef5b2a" : "#14110c";
        pen.beginPath(); pen.arc(x, y, gap * (0.25 - column * 0.045), 0, Math.PI * 2); pen.fill();
      }
    });
  }, [stage]);
  return (
    <div className="m-motion" onPointerMove={(event) => { const box = event.currentTarget.getBoundingClientRect(); tilt.current = ((event.clientX - box.left) / box.width) * 2 - 1; }} onPointerLeave={() => { tilt.current = 0; }}>
      <canvas ref={canvas} role="img" aria-label="Dots down both edges that slide as the page moves" />
    </div>
  );
}
