"use client";

import { useEffect, useRef } from "react";
import { useScene } from "@/components/scene";
import { paintCode, type Desk } from "@/stage/builder";
import moves from "@/stage/moves.json";

type Props = {
  onDesk: (desk: Desk) => void; text: string; onText: (text: string) => void; problem: string | null; changed: boolean; onUndo: () => void;
  open: boolean; onOpen: (open: boolean) => void; built: boolean; building: boolean; typing: boolean; progress: number; onSkip: () => void;
};

/** The coder at work. During the build it shows the code being typed. Afterwards it opens as a real editor. */
export function CodeWindow({ onDesk, text, onText, problem, changed, onUndo, open, onOpen, built, building, typing, progress, onSkip }: Props) {
  const { stage } = useScene();
  const live = useRef<HTMLPreElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const under = useRef<HTMLPreElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const seat = useRef<HTMLCanvasElement>(null);
  const pose = useRef("idle");
  const shown = !built || open;

  useEffect(() => { if (live.current && scroll.current) onDesk({ pre: live.current, scroll: scroll.current }); }, [onDesk]);
  useEffect(() => { if (under.current && open) paintCode(under.current, `${text}\n`); }, [text, open]);
  useEffect(() => { if (open) area.current?.focus({ preventScroll: true }); }, [open]);
  useEffect(() => { pose.current = open ? "idle" : typing ? "type" : built ? "wave" : "type"; }, [typing, built, open]);

  // The coder has a small canvas of their own, so they stay on the window while the page scrolls.
  useEffect(() => {
    if (!stage || !seat.current || !shown) return;
    const canvas = seat.current;
    let frame = 0;
    let gone = false;
    let renderer: import("@/stage/gl").CrewRenderer | null = null;
    void import("@/stage/gl").then(async ({ CrewRenderer }) => {
      try {
        renderer = new CrewRenderer(canvas);
        await renderer.load("kemi");
      } catch { return; }
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const begin = performance.now();
      const draw = () => {
        if (gone || !renderer) return;
        frame = requestAnimationFrame(draw);
        const anim = pose.current === "wave" ? "sip" : pose.current;
        const move = (moves as Record<string, { n: number; fps: number }>)[anim === "idle" ? "sit" : anim];
        const at = calm ? 0 : Math.floor(((performance.now() - begin) / 1000) * move.fps) % move.n;
        renderer.draw({ width: 116, height: 128, scale: Math.min(2, devicePixelRatio || 1), top: 0, light: stage.lighting, ropes: [], puffs: [], sprites: [{ who: "kemi", anim: anim === "idle" ? "sit" : anim, frame: at, x: 56, y: 92, flip: true, size: 0.52, lift: 0, glow: 0.95, shadow: false }] });
      };
      draw();
    });
    return () => { gone = true; cancelAnimationFrame(frame); renderer?.dispose(); };
  }, [stage, shown]);

  return (
    <aside className="desk" data-open={open || undefined} data-shown={shown || undefined} aria-label={open ? "Edit this page" : "The code being written"}>
      <canvas className="desk__seat" ref={seat} key={shown ? "on" : "off"} aria-hidden="true" />
      <div className="desk__bar">
        <strong>{open ? "Edit this page" : "home"}</strong>
        <span className="desk__track" aria-hidden="true"><i style={{ transform: `scaleX(${progress})` }} /></span>
        {!built && !open && <button type="button" onClick={onSkip}>Skip the build</button>}
        {open && changed && <button type="button" onClick={onUndo}>Undo my changes</button>}
        {open && <button type="button" className="is-main" onClick={() => onOpen(false)}>Done</button>}
      </div>
      {open && <p className="desk__note" role="status" data-problem={problem ? "" : undefined}>{problem ?? (building ? "The crew is swapping that piece." : "Change any word. The crew rebuilds that piece, on your screen only.")}</p>}
      <div className="desk__code" ref={scroll}>
        <pre className="code code--live" ref={live} hidden={open} aria-hidden="true" />
        <div className="desk__edit" hidden={!open}>
          <pre className="code" ref={under} aria-hidden="true" />
          <textarea ref={area} value={text} onChange={(event) => onText(event.target.value)} spellCheck={false} autoCapitalize="off" autoCorrect="off" aria-label="The code of this page" />
        </div>
      </div>
    </aside>
  );
}
