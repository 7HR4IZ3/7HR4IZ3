"use client";

import { useCallback, type KeyboardEvent } from "react";
import { useScene } from "@/components/scene";

/**
 * The crew is drawn, so there is nothing of theirs to focus. This one control
 * stands in for whoever is picked: Enter pokes them, and the arrows go to the
 * next. It takes no clicks of its own and shows only while it has the focus.
 */
export function PokeKey() {
  const { stage, status } = useScene();
  const hold = useCallback((el: HTMLButtonElement | null) => { stage?.mischief.hold(el); }, [stage]);
  if (!stage || !status?.scene) return null;
  const press = (event: KeyboardEvent) => {
    const way = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!way) return;
    event.preventDefault();
    stage.mischief.choose(way);
  };
  return (
    <>
      <button type="button" className="poke-key" ref={hold} aria-label={`Poke ${status.picked}`} aria-describedby="poke-help" onFocus={() => stage.mischief.focus()} onKeyDown={press} onClick={() => stage.mischief.pokePicked()} />
      <span id="poke-help" hidden>Left and right arrows choose another of the crew.</span>
      <span className="sr-only" role="status" data-said="">{status.said}</span>
    </>
  );
}
