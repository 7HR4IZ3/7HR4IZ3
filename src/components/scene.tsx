"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Stage, Status } from "@/stage/engine";

type SceneValue = { stage: Stage | null; status: Status | null };
const SceneContext = createContext<SceneValue>({ stage: null, status: null });
export const useScene = () => useContext(SceneContext);
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The lake behind every page and the crew in front of it. The windows between them are ordinary HTML. */
export function Scene({ children }: { children: ReactNode }) {
  const sky = useRef<HTMLCanvasElement>(null);
  const crew = useRef<HTMLCanvasElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState<SceneValue>({ stage: null, status: null });

  useEffect(() => {
    let stage: Stage | null = null;
    let leave = () => {};
    let gone = false;
    void import("@/stage/engine").then(({ Stage }) => {
      if (gone) return;
      stage = new Stage({ sky: sky.current!, crew: crew.current!, tag: tag.current! });
      const made = stage;
      leave = made.subscribe((status) => setValue({ stage: made, status }));
      if (/[?&]stage\b/.test(location.search)) { made.patient = true; (window as unknown as { stage: Stage }).stage = made; }
    });
    return () => { gone = true; leave(); stage?.dispose(); };
  }, []);

  return (
    <SceneContext.Provider value={value}>
      <canvas className="sky-canvas" ref={sky} aria-hidden="true" />
      {children}
      <div className="crew-layer" aria-hidden="true">
        <canvas className="crew-canvas" ref={crew} />
        <div className="crew-tag" ref={tag} hidden><svg viewBox="0 0 16 10" width="16" height="10"><path d="M8 9 1.5 2h13z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg></div>
      </div>
    </SceneContext.Provider>
  );
}

/** A circle of windows to stand in the middle of. `start` is the one to face first. */
export function Room({ children, start, label }: { children: ReactNode; start?: string; label: string }) {
  const { stage } = useScene();
  const view = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  useIsoLayoutEffect(() => {
    const box = view.current;
    if (!stage || !box || !scene.current) return;
    stage.enter(box, scene.current, start);
    return () => stage.leave(box);
  }, [stage, start]);
  return (
    <div className="view" ref={view} role="group" aria-label={label}>
      <div className="fit"><div className="scene" ref={scene} style={{} as CSSProperties}>{children}</div></div>
    </div>
  );
}
