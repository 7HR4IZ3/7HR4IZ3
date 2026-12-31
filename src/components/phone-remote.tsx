"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { Stick } from "@/components/stick";
import { PhoneLine, type LinkState, type ToLaptop, type ToPhone } from "@/remote/link";
import { startTilt, type Tilt } from "@/remote/tilt";
import { clockText, lightAt, lightVariables } from "@/stage/light";

type Said = Extract<ToPhone, { t: "status" }>;
const words: Record<LinkState, string> = {
  waiting: "Looking for your laptop.",
  joining: "Found it. Connecting.",
  on: "Connected.",
  lost: "Lost the laptop. Keep the page open there and I’ll find it again.",
  failed: "These two can’t reach each other. Put both on the same Wi-Fi, then reload this page.",
};
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** The page the phone opens: tilt to turn the laptop's page, and a stick to walk one of the crew. */
export function PhoneRemote({ room }: { room: string }) {
  const line = useRef<PhoneLine | null>(null);
  const wall = useRef<HTMLDivElement>(null);
  const tilt = useRef<Tilt | null>(null);
  const view = useRef({ x: 0, y: 0 });
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const sent = useRef(0);
  const [state, setState] = useState<LinkState>("waiting");
  const [said, setSaid] = useState<Said | null>(null);
  const [motion, setMotion] = useState<"off" | "on" | "drag">("off");
  const [why, setWhy] = useState("");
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
    if (wall.current) wall.current.style.transform = `rotateX(${view.current.x}deg) rotateY(${view.current.y}deg)`;
    const now = performance.now();
    if (now - sent.current < 24) return;
    sent.current = now;
    send({ t: "turn", x: Math.round(view.current.x * 10) / 10, y: Math.round(view.current.y * 10) / 10 });
  }, [send]);

  const begin = async () => {
    const got = await startTilt((x, y) => { if (!drag.current) turn(x * 1.15, y * 1.15); });
    if (typeof got === "object") { tilt.current = got; setMotion("on"); setWhy(""); }
    else { setMotion("drag"); setWhy(got === "blocked" ? "Motion is off for this site, so drag the page instead." : "This phone gives no motion signal here, so drag the page instead."); }
    send({ t: "hold", on: true });
  };
  const putBack = () => { tilt.current?.stop(); tilt.current = null; setMotion("off"); setWhy(""); turn(0, 0); send({ t: "turn", x: 0, y: 0 }); send({ t: "hold", on: false }); };
  const press = (b: Extract<ToLaptop, { t: "press" }>["b"]) => { navigator.vibrate?.(12); send({ t: "press", b }); };
  const pull = (event: PointerEvent<HTMLDivElement>) => {
    if (motion === "off") return;
    if (event.type === "pointerdown") { event.currentTarget.setPointerCapture(event.pointerId); drag.current = { px: event.clientX, py: event.clientY, ...view.current }; }
    else if (event.type === "pointermove" && drag.current) turn(drag.current.x - (event.clientY - drag.current.py) * 0.25, drag.current.y + (event.clientX - drag.current.px) * 0.25);
    else if (event.type !== "pointermove") { drag.current = null; if (motion === "on") tilt.current?.centre(); }
  };

  const on = state === "on";
  return (
    <main className="remote" data-on={on || undefined}>
      <header>
        <h1>{on && said?.name ? `You’re ${said.name}` : "Phone remote"}</h1>
        <p className="remote__say" role="status">{!on ? words[state] : why || (said?.hint ? `Open takes you to “${said.hint}”.` : motion === "on" ? "Tilt the phone. The page turns with it." : "The stick walks. Up and down climbs.")}</p>
      </header>
      <div className="remote__view" onPointerDown={pull} onPointerMove={pull} onPointerUp={pull} onPointerCancel={pull}>
        <div className="remote__wall" ref={wall} aria-hidden="true"><b>I build software for ideas that do not fit a template.</b><u /><em /><em /></div>
      </div>
      {link && <p className="remote__link"><a href={link.href} target="_blank" rel="noreferrer" onClick={() => setLink(null)}>Open {link.label} on this phone</a><button type="button" onClick={() => setLink(null)}>Not now</button></p>}
      <div className="remote__tools">
        {motion === "off"
          ? <button type="button" className="is-main" disabled={!on} onClick={() => void begin()}>Turn the page with this phone</button>
          : <><button type="button" onClick={() => { tilt.current?.centre(); turn(0, 0); }}>Centre it</button><button type="button" onClick={putBack}>Lay it flat</button></>}
      </div>
      <label className="remote__time"><span>{shown === null ? "Time" : clockText(shown)}</span>
        <input type="range" min={0} max={23.9} step={0.1} disabled={!on} value={shown ?? 12} aria-label="Time of day on the laptop" aria-valuetext={shown === null ? undefined : clockText(shown)}
          onChange={(event) => { const next = Number(event.target.value); setHour(next); send({ t: "hour", h: next }); }} onPointerUp={() => setTimeout(() => setHour(null), 400)} onBlur={() => setHour(null)} />
        <button type="button" disabled={!on || said?.live !== false} onClick={() => { setHour(null); send({ t: "hour", h: null }); }}>Now</button>
      </label>
      <div className="remote__pad">
        <Stick onMove={(x, y) => send({ t: "pad", x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 })} />
        <div className="remote__acts">
          <button type="button" className="is-main" disabled={!on} onClick={() => press("jump")}>Jump</button>
          <button type="button" disabled={!on || !said?.hint} onClick={() => press("use")}>Open</button>
          <button type="button" disabled={!on} onClick={() => press("carry")}>{said?.holding ? "Put down" : "Pick up"}</button>
          <button type="button" disabled={!on} onClick={() => press("swap")}>Swap</button>
        </div>
      </div>
    </main>
  );
}
