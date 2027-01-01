"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { PairCode, useRemote } from "@/components/remote-host";
import { useScene } from "@/components/scene";

/** Hoot's owl, from the numbers in Hoot's own drawing code. Its eyes follow you. */
function Owl({ awake, small }: { awake: boolean; small?: boolean }) {
  const face = useRef<SVGSVGElement>(null);
  const [hoot, setHoot] = useState(0);
  const { stage } = useScene();
  useEffect(() => {
    const look = (event: PointerEvent) => {
      const svg = face.current;
      if (!svg) return;
      const box = svg.getBoundingClientRect();
      const x = event.clientX - box.left - box.width / 2;
      const y = event.clientY - box.top - box.height / 2;
      const far = Math.max(1, Math.hypot(x, y));
      const reach = Math.min(1, far / 160) * 6;
      svg.style.setProperty("--ex", `${((x / far) * reach).toFixed(2)}px`);
      svg.style.setProperty("--ey", `${((y / far) * reach).toFixed(2)}px`);
    };
    window.addEventListener("pointermove", look, { passive: true });
    return () => window.removeEventListener("pointermove", look);
  }, []);
  const coat = awake ? "#5f6da6" : "#363e55";
  const belly = awake ? "#4d5887" : "#2d3447";
  return (
    <button type="button" className="owl" data-small={small || undefined} aria-label="Hoot" onClick={() => { setHoot((count) => count + 1); stage?.everyone("wave", 1.4); }}>
      <svg viewBox="-90 -96 180 180" ref={face} data-awake={awake || undefined} key={hoot} data-hoot={hoot || undefined} aria-hidden="true">
        {[-1, 1].map((side) => <path key={side} d={`M${side * 16} -55 ${side * 57} ${awake ? -78 : -72} ${side * 55} -29z`} fill={coat} stroke={coat} strokeWidth="9" strokeLinejoin="round" />)}
        <circle r="68" fill={coat} />
        {[-1, 1].map((side) => <circle key={side} cx={side * 25} cy="-4" r="33" fill={belly} />)}
        {[-1, 1].map((side) => awake
          ? <g key={side} className="owl__eye" style={{ transformOrigin: `${side * 25}px -4px` }}><circle cx={side * 25} cy="-4" r="25" fill="#f5f5f7" /><circle cx={side * 25} cy="-4" r="18.5" fill="#ffb84d" /><g className="owl__look"><circle cx={side * 25} cy="-4" r="11" fill="#0f1013" /><circle cx={side * 25 + 4.5} cy="-9" r="3.6" fill="#f5f5f7" /></g></g>
          : <path key={side} d={`M${side * 25 - 14} 0a17 17 0 0 0 28 0`} fill="none" stroke="#8d919c" strokeWidth="4.5" strokeLinecap="round" />)}
        <path d="M-4 21 0 28 4 21" fill="none" stroke={awake ? "#ffb84d" : "#8d919c"} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

/** Hoot hands things between a phone and a laptop, so here it hands over the remote. */
export function Hoot() {
  const { room, state, begin } = useRemote();
  const { status } = useScene();
  const hour = status?.hour ?? 20;
  const awake = !!room || hour < 1 || hour > 7;
  return (
    <div className="hoot" data-state={room ? state : "idle"}>
      <Owl awake={awake} small={!!room} />
      {room ? <PairCode /> : (
        <div className="hoot__devices">
          <button type="button" className="hoot__device" onClick={begin} disabled={!status?.scene} aria-label="Use your phone as the remote" data-name="Phone remote"><Icon name="phone" size={34} /></button>
          <span className="hoot__wave" aria-hidden="true"><i /><i /><i /></span>
          <span className="hoot__device hoot__device--here" aria-hidden="true"><Icon name="laptop" size={34} /></span>
        </div>
      )}
    </div>
  );
}
