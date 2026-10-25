"use client";

import { useEffect, useState } from "react";
import { BroadcastChannel } from "@/components/broadcast-channel";
import { CartographyPoster } from "@/components/cartography-poster";
import type { PointerSignal } from "@/components/pointer-signal";
import type { ScrollSignal } from "@/components/scroll-signal";

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch { return false; }
}

type Capabilities = { webgl: boolean; coarse: boolean };

function detectCapabilities(): Capabilities {
  const coarse = window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 1;
  // `?stage=poster` forces the static tier so it can be verified without WebGL-off hardware.
  const forcedPoster = new URLSearchParams(window.location.search).get("stage") === "poster";
  return { webgl: !forcedPoster && supportsWebGL(), coarse };
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

class NativeScrollSignal implements ScrollSignal {
  #value = 0;
  get = () => this.#value;
  set(value: number) { this.#value = value; }
}

class NativePointerSignal implements PointerSignal {
  #state = { x: 0, y: 0, active: false };
  get = () => this.#state;
  set(x: number, y: number, active: boolean) {
    this.#state.x = x;
    this.#state.y = y;
    this.#state.active = active;
  }
}

const chapterLabels = ["INIT", "SPAWN", "KAIZEN CODE", "SNAPSHOT", "VRMAC", "MOTION CUES", "OPENCODE ANNOTATE", "ACODE", "MERGE"] as const;

export function MachineStage() {
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);
  const [active, setActive] = useState(false);
  const [chapter, setChapter] = useState(0);
  const [progress] = useState(() => new NativeScrollSignal());
  const [pointer] = useState(() => new NativePointerSignal());
  const reducedMotion = usePrefersReducedMotion();

  const webgl = capabilities?.webgl ?? null;
  const coarse = capabilities?.coarse ?? false;

  useEffect(() => {
    const frame = requestAnimationFrame(() => setCapabilities(detectCapabilities()));
    return () => cancelAnimationFrame(frame);
  }, []);

  // Scroll → chapter signal. Same contract the stage has always exposed.
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-workbench-chapter]"));
    const syncChapter = () => {
      const focusLine = window.innerHeight * 0.48;
      const visible = elements
        .map((element) => {
          const rect = element.getBoundingClientRect();
          return { element, rect, distance: Math.abs(rect.top + rect.height / 2 - focusLine) };
        })
        .filter(({ rect }) => rect.bottom > 0 && rect.top < window.innerHeight)
        .sort((a, b) => a.distance - b.distance)[0];
      if (!visible) return;
      const current = Number(visible.element.dataset.workbenchChapter ?? 0);
      progress.set(current / 9);
      setChapter((previous) => previous === current ? previous : current);
    };
    const observer = new IntersectionObserver(syncChapter, { threshold: [0, 0.15, 0.5, 1] });
    elements.forEach((element) => observer.observe(element));
    let scrollFrame = 0;
    const onScroll = () => {
      cancelAnimationFrame(scrollFrame);
      scrollFrame = requestAnimationFrame(syncChapter);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    syncChapter();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(scrollFrame);
    };
  }, [progress]);

  // Pointer parallax feeds the scene; scrolling is never touched by the canvas.
  useEffect(() => {
    if (coarse || reducedMotion) return;
    const onMove = (event: PointerEvent) => {
      pointer.set((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * -2 + 1, true);
    };
    const onLeave = () => pointer.set(0, 0, false);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [coarse, reducedMotion, pointer]);

  // Activate one paint later so the first frame is never a flash of canvas.
  useEffect(() => {
    if (reducedMotion) return;
    const activationFrame = requestAnimationFrame(() => setActive(true));
    return () => cancelAnimationFrame(activationFrame);
  }, [reducedMotion]);

  // Same gate as before: poster for reduced motion, no WebGL, or the ?stage=poster
  // QA hook. The dynamic tier is now the 2D broadcast device — no WebGL is used,
  // but the gate is preserved so the static poster tier and its contracts hold.
  const live = webgl === true && active && !reducedMotion;

  return (
    <div className="machine-stage" data-webgl={webgl ? "ready" : "fallback"} data-renderer={live ? "webgl" : "poster"} data-chapter={chapter} data-project={chapter >= 2 && chapter <= 7 ? chapterLabels[chapter] : undefined}>
      <div className="machine-stage__shade" aria-hidden="true" />
      {live ? (
        <BroadcastChannel chapter={chapter} pointer={pointer} />
      ) : (
        <CartographyPoster chapter={chapter} />
      )}
      <div className="machine-stage__readout" aria-hidden="true">
        <span>CH {String(chapter).padStart(2, "0")} · {chapterLabels[chapter]}</span>
        <span>{chapter === 0 ? "TEST CARD" : chapter === 1 ? "TUNING" : chapter <= 7 ? "SIGNAL LOCKED" : "TRANSMISSION ENDS"}</span>
        {!coarse ? <span>SCROLL TO RESOLVE</span> : null}
      </div>
    </div>
  );
}
