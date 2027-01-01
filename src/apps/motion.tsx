"use client";

import { useEffect, useRef } from "react";
import { useScene } from "@/components/scene";

const inks = ["#5a86d8", "#62c79a", "#f2f4f1", "#54625a"];

/** Motion Cues: dots at the edges of a screen that move as you do. Turn the room and watch them lean. */
export function MotionCues() {
  const { stage } = useScene();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    const pen = el?.getContext("2d");
    if (!stage || !el || !pen) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let slide = 0;
    let lean = 0;
    let shown = NaN;
    return stage.watch((now) => {
      if (el.closest("[data-far],[data-wait]")) return;
      const wide = el.clientWidth;
      const tall = el.clientHeight;
      const ratio = Math.min(2, devicePixelRatio || 1);
      if (el.width !== Math.round(wide * ratio)) { el.width = Math.round(wide * ratio); el.height = Math.round(tall * ratio); shown = NaN; }
      lean += (Math.max(-1, Math.min(1, now.speed / 1500)) - lean) * 0.12;
      if (!calm) slide = (slide + 0.25 + Math.abs(lean) * 1.5) % 1000;
      const mark = calm ? lean : slide;
      if (Math.abs(mark - shown) < 0.02) return;
      shown = mark;
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.clearRect(0, 0, wide, tall);
      const gap = 26;
      for (let column = 0; column < 4; column += 1) for (const side of [-1, 1]) for (let row = -1; row * gap < tall + gap; row += 1) {
        const y = row * gap + ((column % 2 ? slide : -slide) * 0.8 + 1000 * gap) % gap;
        const ease = Math.sin((y / tall) * Math.PI);
        const x = (side < 0 ? 20 + column * 25 : wide - 20 - column * 25) - lean * 42 * (0.4 + ease * 0.6);
        const size = 7.4 - column * 1.1 + Math.sin(row * 2.3 + column * 1.7) * 1.5;
        pen.globalAlpha = (1 - column * 0.2) * Math.min(1, y / 40, (tall - y) / 40);
        if (pen.globalAlpha <= 0.02) continue;
        pen.fillStyle = inks[(((row + 200) * 7 + column * 3 + (side > 0 ? 1 : 0)) % inks.length + inks.length) % inks.length];
        pen.beginPath(); pen.arc(x, y, Math.max(2, size), 0, Math.PI * 2); pen.fill();
      }
      pen.globalAlpha = 1;
      // The road ahead, tipping the other way.
      pen.strokeStyle = "#c9f2d6"; pen.lineWidth = 3; pen.lineCap = "round";
      pen.save(); pen.translate(wide / 2, tall / 2); pen.rotate(lean * 0.5);
      pen.beginPath(); pen.moveTo(-34, 0); pen.lineTo(-12, 0); pen.moveTo(12, 0); pen.lineTo(34, 0); pen.stroke();
      pen.beginPath(); pen.arc(0, 0, 7, 0, Math.PI * 2); pen.stroke();
      pen.restore();
    });
  }, [stage]);
  return (
    <div className="motion" data-hold="" onPointerMove={(event) => { if (event.buttons) stage?.spin(-event.movementX * 2.4); }} onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}>
      <canvas ref={canvas} role="img" aria-label="Dots along both edges that lean when the room turns" />
    </div>
  );
}
