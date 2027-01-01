"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { Preview } from "@/components/preview";
import { useScene } from "@/components/scene";
import { demoKind, demos } from "@/content/demos";
import { kinds } from "@/content/kinds";

const NARROWEST = 390; // No demo is asked to fit less than this. Below it, the picture is scaled.
const PATIENCE = 12_000; // A demo that hasn't drawn anything by now isn't going to.
const MOODS = { yes: "good", wow: "good", no: "bad" } as const;
type Word = { demo: true; ready?: true; did?: keyof typeof MOODS; failed?: string; escape?: true };

/**
 * One project's demo, in a frame that is locked away from this page: it can't
 * read it, sign in as anyone, or leave. It is loaded when it's mounted, told to
 * rest when it's out of sight, and if it fails the page carries on without it.
 */
export function Demo({ slug, title, place, onReady, onFail, onEscape }: { slug: string; title: string; place: "tv" | "page"; onReady?: () => void; onFail?: () => void; onEscape?: () => void }) {
  const { stage } = useScene();
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [size, setSize] = useState<{ width: number; height: number; scale: number } | null>(null);
  const [ready, setReady] = useState(false);
  const calls = useRef({ onReady, onFail, onEscape, stage });
  useEffect(() => { calls.current = { onReady, onFail, onEscape, stage }; });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = new ResizeObserver(() => {
      const { clientWidth, clientHeight } = el;
      if (!clientWidth || !clientHeight) return;
      const scale = Math.min(1, clientWidth / NARROWEST);
      setSize({ width: Math.round(clientWidth / scale), height: Math.round(clientHeight / scale), scale });
    });
    fit.observe(el);
    return () => fit.disconnect();
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let up = false;
    let seen = true;
    const tell = () => frame.current?.contentWindow?.postMessage({ demo: seen ? "wake" : "rest" }, "*");
    const hear = (event: MessageEvent) => {
      if (!frame.current || event.source !== frame.current.contentWindow) return;
      const word = event.data as Word | null;
      if (!word || word.demo !== true) return;
      if (word.ready && !up) { up = true; clearTimeout(wait); setReady(true); tell(); calls.current.onReady?.(); }
      if (word.failed && !up) fail();
      if (word.did && Object.hasOwn(MOODS, word.did)) calls.current.stage?.react(kinds[slug], MOODS[word.did]);
      if (word.escape) calls.current.onEscape?.();
    };
    const fail = () => { clearTimeout(wait); calls.current.onFail?.(); };
    const wait = setTimeout(fail, PATIENCE);
    window.addEventListener("message", hear);
    const sight = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; tell(); });
    sight.observe(el);
    return () => { clearTimeout(wait); window.removeEventListener("message", hear); sight.disconnect(); };
  }, [slug]);

  return (
    <div className="demo" ref={box} data-ready={ready || undefined}>
      {size && <iframe ref={frame} className="demo__frame" src={`/demos/${slug}/index.html?at=${place}`} title={`${title}, a working demo`} sandbox="allow-scripts allow-forms allow-popups allow-modals" referrerPolicy="no-referrer" style={{ width: size.width, height: size.height, transform: size.scale < 1 ? `scale(${size.scale})` : undefined }} />}
    </div>
  );
}

/** The demo on its project's own page: big enough to use, and loaded only when it's nearly in sight. */
export function DemoStage({ slug, title }: { slug: string; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [run, setRun] = useState(0);
  const [failed, setFailed] = useState(false);
  const { kind, shape } = demos[slug];
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const sight = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setNear(true); sight.disconnect(); } }, { rootMargin: "300px" });
    sight.observe(el);
    return () => sight.disconnect();
  }, []);
  // On a phone the floating controls would sit on the demo, so they step aside while it fills the screen.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const root = document.documentElement;
    const fill = new IntersectionObserver(([entry]) => root.toggleAttribute("data-trying", entry.intersectionRect.height > window.innerHeight * 0.55), { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] });
    fill.observe(el);
    return () => { fill.disconnect(); root.removeAttribute("data-trying"); };
  }, []);
  const again = () => { setFailed(false); setRun(run + 1); };
  return (
    <div className="demo-stage" data-shape={shape} ref={box} role="group" aria-label={`A working demo of ${title}`}>
      <div className="demo-stage__bar">
        <span className="bcast__reel" aria-hidden="true"><i /><i /><i /></span>
        <span className="demo-stage__kind">{demoKind[kind]}</span>
        <button type="button" className="bcast__key" aria-label="Start the demo again" data-name="Start again" onClick={again}><Icon name="again" size={18} /></button>
      </div>
      <div className="demo-stage__screen">
        <Preview slug={slug} className="demo-stage__preview" moving />
        {near && !failed && <Demo key={run} slug={slug} title={title} place="page" onFail={() => setFailed(true)} />}
        {failed && <button type="button" className="demo-stage__failed" onClick={again}><Icon name="again" size={34} /><span>It didn’t start. Try again</span></button>}
      </div>
    </div>
  );
}

/** The television's demo, opened up. Escape, the cross, or a press outside puts it away. */
export function DemoDialog({ slug, title, onClose }: { slug: string; title: string; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const { kind, shape } = demos[slug];
  useEffect(() => { const el = box.current; if (el && !el.open) el.showModal(); }, []);
  return (
    <dialog ref={box} className="demo-dialog" data-shape={shape} aria-label={`${title}, a working demo`} onClose={onClose} onClick={(event) => { if (event.target === box.current) box.current?.close(); }}>
      <div className="demo-dialog__bar">
        <strong>{title}</strong><span className="demo-stage__kind">{demoKind[kind]}</span>
        <button type="button" className="bcast__key" aria-label="Close" onClick={() => box.current?.close()}><Icon name="close" size={20} /></button>
      </div>
      <div className="demo-dialog__screen"><Demo slug={slug} title={title} place="page" onEscape={() => box.current?.close()} /></div>
    </dialog>
  );
}
