"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Stage, Status } from "@/stage/engine";

/** What the home page adds to the row of controls. */
export type PageTools = { edit: () => void; replay: () => void; editing: boolean };
type SceneValue = { stage: Stage | null; status: Status | null };
type Tools = { tools: PageTools | null; setTools: (tools: PageTools | null) => void };
const SceneContext = createContext<SceneValue & Tools>({ stage: null, status: null, tools: null, setTools: () => undefined });
export const useScene = () => useContext(SceneContext);

/** The wall behind every page and the crew in front of it. The page itself sits between them as ordinary HTML. */
export function Scene({ children, controls }: { children: ReactNode; controls?: ReactNode }) {
  const world = useRef<HTMLDivElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const slab = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const wall = useRef<HTMLCanvasElement>(null);
  const crew = useRef<HTMLCanvasElement>(null);
  const [value, setValue] = useState<SceneValue>({ stage: null, status: null });
  const [tools, setTools] = useState<PageTools | null>(null);
  const path = usePathname();

  useEffect(() => {
    let stage: Stage | null = null;
    let leave = () => {};
    let gone = false;
    let sizes: ResizeObserver | null = null;
    void import("@/stage/engine").then(({ Stage }) => {
      if (gone) return;
      stage = new Stage({ world: world.current!, tilt: tilt.current!, slab: slab.current!, sheet: sheet.current!, layer: layer.current!, wall: wall.current!, crew: crew.current! });
      const made = stage;
      leave = made.subscribe((status) => setValue({ stage: made, status }));
      let soon = 0;
      sizes = new ResizeObserver(() => { cancelAnimationFrame(soon); soon = requestAnimationFrame(() => made.measure()); });
      sizes.observe(sheet.current!);
      void document.fonts?.ready.then(() => made.measure());
      if (/[?&]stage\b/.test(location.search)) { made.patient = true; (window as unknown as { stage: Stage }).stage = made; }
    });
    return () => { gone = true; leave(); sizes?.disconnect(); stage?.dispose(); };
  }, []);

  useEffect(() => { value.stage?.arrive(); }, [path, value.stage]);

  return (
    <SceneContext.Provider value={{ ...value, tools, setTools }}>
      <div className="world" ref={world}>
        <div className="tilt" ref={tilt}>
          {[34, 26, 18, 10].map((depth) => <i className="edge" key={depth} style={{ transform: `translateZ(-${depth}px)` }} aria-hidden="true" />)}
          <div className="slab" ref={slab}>
            <div className="sheet" ref={sheet}>
              <canvas className="wall-canvas" ref={wall} aria-hidden="true" />
              {children}
            </div>
          </div>
          <div className="crew-layer" ref={layer} aria-hidden="true">
            <canvas className="crew-canvas" ref={crew} />
            <span className="crew-tag" data-me hidden />
          </div>
        </div>
      </div>
      {controls}
    </SceneContext.Provider>
  );
}
