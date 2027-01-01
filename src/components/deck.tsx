"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent as KeyPress, type PointerEvent } from "react";
import { useDesk } from "@/components/desk";
import { Icon } from "@/components/icons";
import { PairCode, useRemote } from "@/components/remote-host";
import { useScene } from "@/components/scene";
import { Stick } from "@/components/stick";
import { commitsByHour, mostCommitsInAnHour } from "@/content/commits";
import { clockText } from "@/stage/light";

const KEYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };

/** The sun's path over the lake. Drag along it to change the time of day. */
function SunArc({ onClose }: { onClose: () => void }) {
  const { stage, status } = useScene();
  const box = useRef<HTMLDivElement>(null);
  const hour = status?.hour ?? 12;
  const live = status?.live ?? true;
  useEffect(() => { box.current?.querySelector<HTMLElement>("[role=slider]")?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    const away = (event: Event) => { const el = event.target as HTMLElement; if (!box.current?.contains(el) && !el.closest("[data-sun]")) onClose(); };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("pointerdown", away); window.addEventListener("keydown", key);
    return () => { window.removeEventListener("pointerdown", away); window.removeEventListener("keydown", key); };
  }, [onClose]);
  const angle = (hour / 24) * Math.PI * 2 + Math.PI / 2;
  const [sx, sy] = [100 + Math.cos(angle) * 76, 100 + Math.sin(angle) * 76];
  const set = (event: PointerEvent<SVGSVGElement>) => {
    if (event.type !== "pointerdown" && !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    if (event.type === "pointerdown") event.currentTarget.setPointerCapture(event.pointerId);
    const area = event.currentTarget.getBoundingClientRect();
    const to = Math.atan2(event.clientY - area.top - area.height / 2, event.clientX - area.left - area.width / 2);
    stage?.setHour(((to - Math.PI / 2) / (Math.PI * 2) * 24 + 48) % 24);
  };
  const press = (event: KeyPress) => {
    const by = { ArrowRight: 0.5, ArrowUp: 0.5, ArrowLeft: -0.5, ArrowDown: -0.5, PageUp: 3, PageDown: -3 }[event.key];
    if (!by) return;
    event.preventDefault();
    stage?.setHour((hour + by + 24) % 24);
  };
  return (
    <div className="sun" ref={box} data-keys="">
      <svg viewBox="-10 -10 220 220" role="slider" tabIndex={0} aria-label="Time of day" aria-valuemin={0} aria-valuemax={24} aria-valuenow={Math.round(hour * 10) / 10} aria-valuetext={clockText(hour)} onKeyDown={press} onPointerDown={set} onPointerMove={set}>
        {commitsByHour.map(([count], at) => <path key={at} className="sun__bar" data-now={Math.floor(hour) === at || undefined} d={`M100 ${176 + 3}v${(3 + (count / mostCommitsInAnHour) * 16).toFixed(1)}`} transform={`rotate(${at * 15 + 7.5} 100 100)`} />)}
        <circle cx="100" cy="100" r="76" className="sun__ring" />
        <path d="M24 100a76 76 0 0 1 152 0" className="sun__day" />
        <path d="M8 100h184" className="sun__water" />
        <circle cx={sx} cy={sy} r="15" className={hour > 6.2 && hour < 18.9 ? "sun__ball" : "sun__ball sun__ball--moon"} />
        <text x="100" y="92" textAnchor="middle">{clockText(hour).replace(/ .M/, "")}</text>
        <text x="100" y="118" textAnchor="middle" className="sun__half">{hour < 12 ? "AM" : "PM"}</text>
      </svg>
      <button type="button" className="knob" onClick={() => void stage?.slideTo(null)} disabled={live} aria-label="Back to the time in Nigeria now"><Icon name="live" size={18} /></button>
    </div>
  );
}

/** Three controls in the corner of every page: the time of day, one of the crew, and the phone. */
export function Deck() {
  const { stage, status } = useScene();
  const { opening } = useDesk();
  const remote = useRemote();
  const [sun, setSun] = useState(false);
  const [pairing, setPairing] = useState(false);
  const pair = useRef<HTMLDialogElement>(null);
  const starter = useRef<HTMLButtonElement | null>(null);
  const mode = status?.mode ?? "page";
  const driving = mode === "drive" && !!status?.name;
  const night = status ? status.hour < 6.3 || status.hour > 18.8 : false;
  const closeSun = useCallback(() => setSun(false), []);
  const stop = useCallback(() => { stage?.drive(false); requestAnimationFrame(() => starter.current?.focus({ preventScroll: true })); }, [stage]);

  useEffect(() => {
    if (!driving || !stage) return;
    const down = new Set<string>();
    const steer = () => { let x = 0; let y = 0; down.forEach((key) => { x += KEYS[key][0]; y += KEYS[key][1]; }); stage.steer(x, y); };
    const press = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const from = event.target as HTMLElement;
      if (from.closest?.("input, textarea")) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const onButton = from.closest?.("button, a");
      if (KEYS[key]) { event.preventDefault(); down.add(key); steer(); }
      else if (key === " " && !onButton) { event.preventDefault(); if (!event.repeat) stage.press("jump"); }
      else if (key === "Enter" && !onButton) { event.preventDefault(); stage.press("use"); }
      else if (key === "e") stage.press("carry");
      else if (key === "q") stage.press("swap");
      else if (key === "Escape") stop();
    };
    const release = (event: KeyboardEvent) => { down.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key); steer(); };
    const clear = () => { down.clear(); steer(); };
    window.addEventListener("keydown", press); window.addEventListener("keyup", release); window.addEventListener("blur", clear);
    return () => { window.removeEventListener("keydown", press); window.removeEventListener("keyup", release); window.removeEventListener("blur", clear); stage.steer(0, 0); };
  }, [driving, stage, stop]);

  useEffect(() => {
    const box = pair.current;
    const open = pairing && remote.state !== "on";
    if (open && !box?.open) box?.showModal();
    if (!open && box?.open) box.close();
  }, [pairing, remote.state]);

  if (driving && stage && !stage.away) {
    return (
      <div className="pad" role="group" aria-label={`You are driving ${status.name}. Arrow keys walk and climb, Space jumps, E picks something up, Enter opens, Escape stops.`}>
        <Stick onMove={(x, y) => stage.steer(x, y)} />
        <p className="sr-only" role="status">{status.hint}</p>
        <div className="pad__keys">
          <button type="button" className="pad__key" onClick={() => stage.press("carry")} aria-label={status.holding ? "Put down" : "Pick up"} data-on={status.holding || undefined}><Icon name="lift" size={22} /><kbd>E</kbd></button>
          <button type="button" className="pad__key" onClick={() => stage.press("use")} disabled={!status.hint} aria-label={status.hint || "Open"}><Icon name="open" size={22} /><kbd>↵</kbd></button>
          <button type="button" className="pad__key pad__key--main" onClick={() => stage.press("jump")} aria-label="Jump"><Icon name="jump" size={24} /></button>
          <button type="button" className="pad__key" onClick={() => stage.press("swap")} aria-label="Swap to someone else"><Icon name="swap" size={22} /><kbd>Q</kbd></button>
          <button type="button" className="pad__key" onClick={stop} aria-label="Stop driving"><Icon name="close" size={20} /></button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="deck" role="group" aria-label="Play with the page" data-quiet={opening || undefined}>
        {status && <button type="button" className="deck__key deck__time" data-sun="" aria-expanded={sun} aria-label={`Time of day: ${status.clock}`} data-name="Time of day" onClick={() => setSun(!sun)}><Icon name={night ? "moon" : "sun"} size={19} /><span>{status.clock}</span></button>}
        {status?.scene && <button type="button" className="deck__key" ref={starter} data-name="Drive the crew" aria-label="Drive the crew" onClick={() => stage?.drive(true)}><Icon name="pad" size={21} /></button>}
        {status?.scene && <button type="button" className="deck__key deck__phone" data-name="Phone remote" aria-label="Phone remote" aria-pressed={remote.state === "on"} onClick={() => { remote.begin(); setPairing(true); }}><Icon name="phone" size={20} /></button>}
      </div>
      {sun && <SunArc onClose={closeSun} />}
      <dialog className="pair-dialog" ref={pair} aria-label="Use your phone as the remote" onClose={() => setPairing(false)} onClick={(event) => { if (event.target === event.currentTarget) setPairing(false); }}>
        <button type="button" className="knob" onClick={() => setPairing(false)} aria-label="Close"><Icon name="close" size={18} /></button>
        {pairing && <PairCode />}
      </dialog>
      {remote.state === "on" && mode !== "drive" && <button type="button" className="deck__off" onClick={remote.end} aria-label="Disconnect the phone"><Icon name="phone" size={18} /><Icon name="close" size={16} /></button>}
    </>
  );
}
