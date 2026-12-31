"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { useScene } from "@/components/scene";
import { Stick } from "@/components/stick";

const PairDialog = dynamic(() => import("@/components/pair-dialog").then((module) => module.PairDialog), { ssr: false });
const KEYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };

/** The same controls as a line in the page, for phones, where a floating row would cover what someone came to read. */
export function PlayRow() {
  const { stage, status, tools } = useScene();
  const ready = !!stage && !!status && !!tools && status.built && status.mode === "page" && !tools.editing;
  return (
    <div className="play" data-soon={ready ? undefined : ""} role="group" aria-label="Play with this page">
      {status?.scene && <button type="button" onClick={() => stage?.drive(true)}>Drive the crew</button>}
      <button type="button" onClick={tools?.edit}>Edit the code</button>
      {status?.scene && <button type="button" onClick={tools?.replay}>Rebuild</button>}
    </div>
  );
}

/** Take over one of the crew, with keys, by touch, or from a phone. */
export function CrewControls() {
  const { stage, status, tools } = useScene();
  const [pairing, setPairing] = useState(false);
  const [paired, setPaired] = useState(false);
  const unpair = useCallback(() => setPairing(false), []);
  const starter = useRef<HTMLButtonElement>(null);
  const mode = status?.mode ?? "page";
  const driving = mode === "drive" && !!status?.name;
  const stop = useCallback(() => { stage?.drive(false); requestAnimationFrame(() => starter.current?.focus({ preventScroll: true })); }, [stage]);

  useEffect(() => {
    if (!driving || !stage) return;
    const down = new Set<string>();
    const steer = () => {
      let x = 0;
      let y = 0;
      down.forEach((key) => { x += KEYS[key][0]; y += KEYS[key][1]; });
      stage.steer(x, y);
    };
    const press = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const onButton = (event.target as HTMLElement).closest?.("button, a, input, textarea");
      if (KEYS[key]) { event.preventDefault(); down.add(key); steer(); }
      else if (key === " " && !onButton) { event.preventDefault(); if (!event.repeat) stage.press("jump"); }
      else if (key === "Enter" && !onButton) { event.preventDefault(); stage.press("use"); }
      else if (key === "e") stage.press("carry");
      else if (key === "q") stage.press("swap");
      else if (key === "Escape") stop();
    };
    const release = (event: KeyboardEvent) => { down.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key); steer(); };
    const clear = () => { down.clear(); steer(); };
    window.addEventListener("keydown", press);
    window.addEventListener("keyup", release);
    window.addEventListener("blur", clear);
    return () => { window.removeEventListener("keydown", press); window.removeEventListener("keyup", release); window.removeEventListener("blur", clear); stage.steer(0, 0); };
  }, [driving, stage, stop]);

  // The row steps aside while someone reads down the page, and comes back when they scroll up.
  const [away, setAway] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const read = () => {
      const now = window.scrollY;
      if (Math.abs(now - last) < 12) return;
      setAway(now > last && now > 240);
      last = now;
    };
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, []);

  const ready = !!stage && !!status?.scene;
  return (
    <>
      {mode === "page" && (status?.built ?? true) && !tools?.editing && (ready || tools) && (
        <div className="dock" data-away={away || undefined} role="group" aria-label="Play with the site">
          {ready && <button type="button" ref={starter} onClick={() => stage.drive(true)}>Drive the crew</button>}
          {ready && <button type="button" className="is-remote" onClick={() => { setPaired(true); setPairing(true); }}>Phone remote</button>}
          {tools && <button type="button" onClick={tools.edit}>Edit code</button>}
          {tools && ready && <button type="button" onClick={tools.replay}>Rebuild</button>}
        </div>
      )}
      {driving && stage && !stage.away && (
        <div className="pad" role="group" aria-label={`You are ${status.name}`}>
          <Stick onMove={(x, y) => { stage.steer(x, y); }} />
          <p className="pad__say" role="status">You’re {status.name}. {status.hint ? <>Enter opens <b>{status.hint}</b>.</> : "Arrow keys to walk and climb, Space to jump, E to pick something up."}</p>
          <div className="pad__acts">
            <button type="button" onClick={() => stage.press("jump")} className="is-main">Jump</button>
            <button type="button" onClick={() => stage.press("carry")}>{status.holding ? "Put down" : "Pick up"}</button>
            <button type="button" onClick={() => stage.press("use")} disabled={!status.hint}>Open</button>
            <button type="button" onClick={stop}>Stop</button>
          </div>
        </div>
      )}
      {stage && paired && <PairDialog stage={stage} open={pairing} onClose={unpair} />}
    </>
  );
}
