"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { Icon } from "@/components/icons";
import { Stick } from "@/components/stick";
import { Logo, MarkIcon } from "@/components/window";
import { PhoneLine, type LinkState, type ToLaptop, type ToPhone } from "@/remote/link";
import { startTilt, type Tilt } from "@/remote/tilt";
import { clockText, lightAt, lightVariables } from "@/stage/light";

type Said = Extract<ToPhone, { t: "status" }>;
/** Only trouble needs words. */
const words: Record<LinkState, string> = { waiting: "", joining: "", on: "", lost: "Keep the page open on your laptop.", failed: "Put both on the same Wi-Fi, then reload." };
/** The home page's windows, in the order they stand. */
const round = ["cashflow", "whot-arena", "hoot", "edgepad", "openhub", "macland", "kaizen-code", "satchel", "motion-cues"];
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** The page the phone opens: move the phone to look round the laptop's room, and use the stick to walk one of the crew. */
export function PhoneRemote({ room }: { room: string }) {
  const line = useRef<PhoneLine | null>(null);
  const ring = useRef<HTMLDivElement>(null);
  const tilt = useRef<Tilt | null>(null);
  const view = useRef({ x: 0, y: 0 });
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const sent = useRef(0);
  const [state, setState] = useState<LinkState>("waiting");
  const [said, setSaid] = useState<Said | null>(null);
  const [motion, setMotion] = useState<"off" | "on" | "drag">("off");
  const [link, setLink] = useState<{ href: string; label: string } | null>(null);
  const [hour, setHour] = useState<number | null>(null);

  const send = useCallback((message: ToLaptop) => line.current?.send(message), []);
  useEffect(() => {
    const made = new PhoneLine(room, setState, (message) => {
      if (message.t === "status") setSaid(message);
      if (message.t === "open" && /^https:\/\//.test(message.href)) setLink({ href: message.href, label: String(message.label).slice(0, 60) });
    });
    line.current = made;
    void made.run();
    return () => { made.close(); tilt.current?.stop(); };
  }, [room]);

  // The phone wears the same light as the laptop.
  const shown = hour ?? said?.hour ?? null;
  useEffect(() => {
    if (shown === null) return;
    const light = lightAt(shown);
    for (const [name, value] of Object.entries(lightVariables(light))) document.documentElement.style.setProperty(name, value);
    document.documentElement.dataset.night = light.night > 0.5 ? "" : "no";
  }, [shown]);

  const turn = useCallback((x: number, y: number) => {
    view.current = { x: clamp(x, -38, 38), y: clamp(y, -52, 52) };
    if (ring.current) ring.current.style.transform = `translateZ(170px) rotateX(${(view.current.x * 0.55 + 5).toFixed(2)}deg) rotateY(${view.current.y.toFixed(2)}deg)`;
    const now = performance.now();
    if (now - sent.current < 24) return;
    sent.current = now;
    send({ t: "turn", x: Math.round(view.current.x * 10) / 10, y: Math.round(view.current.y * 10) / 10 });
  }, [send]);

  const begin = async () => {
    const got = await startTilt((x, y) => { if (!drag.current) turn(x * 1.15, y * 1.15); });
    if (typeof got === "object") { tilt.current = got; setMotion("on"); } else setMotion("drag");
    send({ t: "hold", on: true });
  };
  const putBack = () => { tilt.current?.stop(); tilt.current = null; setMotion("off"); turn(0, 0); send({ t: "turn", x: 0, y: 0 }); send({ t: "hold", on: false }); };
  const press = (b: Extract<ToLaptop, { t: "press" }>["b"]) => { navigator.vibrate?.(12); send({ t: "press", b }); };
  const pull = (event: PointerEvent<HTMLDivElement>) => {
    if (motion === "off" || (event.type === "pointerdown" && (event.target as Element).closest("button"))) return;
    if (event.type === "pointerdown") { event.currentTarget.setPointerCapture(event.pointerId); drag.current = { px: event.clientX, py: event.clientY, ...view.current }; }
    else if (event.type === "pointermove" && drag.current) turn(drag.current.x + (event.clientY - drag.current.py) * 0.25, drag.current.y - (event.clientX - drag.current.px) * 0.25);
    else if (event.type !== "pointermove") { drag.current = null; if (motion === "on") tilt.current?.centre(); }
  };

  const on = state === "on";
  return (
    <main className="remote" data-on={on || undefined} data-motion={motion}>
      <header>
        <Logo size={34} /><h1 className="sr-only">Phone remote</h1>
        <i className="remote__light" data-state={state} aria-hidden="true" />
        <p role="status" className={words[state] ? undefined : "sr-only"}>{words[state] || (on ? `Connected. You are ${said?.name || "the remote"}.` : "Connecting to your laptop.")}</p>
      </header>
      <div className="remote__view" onPointerDown={pull} onPointerMove={pull} onPointerUp={pull} onPointerCancel={pull}>
        <div className="remote__ring" ref={ring} aria-hidden="true">{round.map((slug, at) => <i key={slug} style={{ ["--a" as string]: `${(at - 4) * 29}deg` }}><MarkIcon slug={slug} size={34} /></i>)}</div>
        {motion === "off"
          ? <button type="button" className="remote__start" disabled={!on} onClick={() => void begin()} aria-label="Look round with this phone">{on ? <Icon name="tilt" size={46} /> : <Icon name="laptop" size={46} />}</button>
          : <div className="remote__tools"><button type="button" onClick={() => { tilt.current?.centre(); turn(0, 0); }} aria-label="Centre the view"><Icon name="aim" /></button><button type="button" onClick={putBack} aria-label="Stop looking round"><Icon name="close" /></button></div>}
      </div>
      {link && <p className="remote__link"><a href={link.href} target="_blank" rel="noreferrer" onClick={() => setLink(null)}><Icon name="open" size={18} /><span>{link.label}</span></a><button type="button" onClick={() => setLink(null)} aria-label="Not now"><Icon name="close" size={18} /></button></p>}
      <div className="remote__time">
        <Icon name={shown !== null && shown > 6.2 && shown < 18.9 ? "sun" : "moon"} size={22} />
        <input type="range" min={0} max={23.9} step={0.1} disabled={!on} value={shown ?? 12} aria-label="Time of day on the laptop" aria-valuetext={shown === null ? undefined : clockText(shown)}
          onChange={(event) => { const next = Number(event.target.value); setHour(next); send({ t: "hour", h: next }); }} onPointerUp={() => setTimeout(() => setHour(null), 400)} onBlur={() => setHour(null)} />
        <button type="button" disabled={!on || said?.live !== false} onClick={() => { setHour(null); send({ t: "hour", h: null }); }} aria-label="Back to now"><Icon name="live" size={20} /></button>
      </div>
      <div className="remote__pad">
        <Stick onMove={(x, y) => send({ t: "pad", x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 })} />
        <div className="remote__acts">
          <button type="button" disabled={!on} onClick={() => press("swap")} aria-label="Swap to someone else"><Icon name="swap" size={27} /></button>
          <button type="button" className="is-main" disabled={!on} onClick={() => press("jump")} aria-label="Jump"><Icon name="jump" size={31} /></button>
          <button type="button" disabled={!on} onClick={() => press("carry")} aria-label={said?.holding ? "Put down" : "Pick up"} data-on={said?.holding || undefined}><Icon name="lift" size={27} /></button>
          <button type="button" disabled={!on || !said?.hint} onClick={() => press("use")} aria-label={said?.hint || "Open"}><Icon name="open" size={27} /></button>
        </div>
      </div>
    </main>
  );
}
