"use client";

import { usePathname } from "next/navigation";
import { PokeKey } from "@/components/poke-key";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Stage, Status } from "@/stage/engine";

type SceneValue = { stage: Stage | null; status: Status | null };
const SceneContext = createContext<SceneValue>({ stage: null, status: null });
export const useScene = () => useContext(SceneContext);

/** Holds the crew and the light for every page. The page itself stays ordinary HTML; the crew is drawn in front of it. */
export function SceneProvider({ children }: { children: ReactNode }) {
  const [value, setValue] = useState<SceneValue>({ stage: null, status: null });
  const path = usePathname();
  useEffect(() => {
    let stage: Stage | null = null;
    let leave = () => {};
    let gone = false;
    let sizes: ResizeObserver | null = null;
    const find = <T extends HTMLElement>(name: string) => document.querySelector<T>(`[data-scene-${name}]`)!;
    void import("@/stage/engine").then(({ Stage }) => {
      if (gone) return;
      stage = new Stage({ world: find("world"), tilt: find("tilt"), slab: find("slab"), sheet: find("sheet"), layer: find("layer"), pin: find("pin") });
      const made = stage;
      leave = made.subscribe((status) => setValue({ stage: made, status }));
      let soon = 0;
      sizes = new ResizeObserver(() => { cancelAnimationFrame(soon); soon = requestAnimationFrame(() => made.measure()); });
      sizes.observe(find("sheet"));
      void document.fonts?.ready.then(() => made.measure());
      if (/[?&]stage\b/.test(location.search)) { made.patient = true; (window as unknown as { stage: Stage }).stage = made; }
    });
    return () => { gone = true; leave(); sizes?.disconnect(); stage?.dispose(); };
  }, []);
  useEffect(() => { value.stage?.arrive(); }, [path, value.stage]);
  return <SceneContext.Provider value={value}>{children}</SceneContext.Provider>;
}

/** The layers, back to front: the paper with the television on it, the page, the crew, and the header they pass behind. */
export function SceneLayers({ back, front, children }: { back: ReactNode; front: ReactNode; children: ReactNode }) {
  const tag = useRef<HTMLSpanElement>(null);
  return (
    <div className="world" data-scene-world="">
      <div className="tilt" data-scene-tilt="">
        {back}
        <PokeKey />
        <div className="slab" data-scene-slab=""><div className="sheet" data-scene-sheet="">{children}</div></div>
        <div className="crew-layer" data-scene-layer="" aria-hidden="true">
          <span className="crew-tag" data-me="" hidden ref={tag} />
        </div>
        <div className="crew-pin" data-scene-pin="" aria-hidden="true" />
        <div className="front-layer">{front}</div>
      </div>
    </div>
  );
}
