"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import { useScene } from "@/components/scene";
import { LaptopLine, newRoom, type LinkState, type ToLaptop } from "@/remote/link";
import { qrPath } from "@/remote/qr";

const number = (value: unknown, low: number, high: number) => (typeof value === "number" && Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : 0);
const presses = ["jump", "use", "carry", "swap", "cheer"] as const;
const say: Record<LinkState, string> = {
  waiting: "Waiting for your phone", joining: "Your phone is connecting", on: "Your phone is the remote", lost: "Your phone left. Scan again", failed: "Put both on the same Wi-Fi, then scan again",
};

type Remote = { room: string | null; state: LinkState; begin: () => void; end: () => void };
const RemoteContext = createContext<Remote>({ room: null, state: "waiting", begin: () => undefined, end: () => undefined });
export const useRemote = () => useContext(RemoteContext);

/** Listens for a phone once someone asks for one, and keeps listening from page to page. */
export function RemoteHost({ children }: { children: ReactNode }) {
  const { stage } = useScene();
  const [room, setRoom] = useState<string | null>(null);
  const [state, setState] = useState<LinkState>("waiting");
  const line = useRef<LaptopLine | null>(null);

  useEffect(() => {
    if (!room || !stage) return;
    const hear = (message: ToLaptop) => {
      if (message.t === "turn") stage.turn(number(message.x, -38, 38), number(message.y, -52, 52));
      else if (message.t === "pad") { if (!stage.me) stage.drive(true); stage.steer(number(message.x, -1, 1), number(message.y, -1, 1)); }
      else if (message.t === "press" && presses.includes(message.b)) { if (!stage.me) stage.drive(true); stage.press(message.b); }
      else if (message.t === "hour") stage.setHour(message.h === null ? null : number(message.h, 0, 23.95));
      else if (message.t === "hold") stage.hold(message.on === true);
    };
    let last = "";
    const made = new LaptopLine(room, (next) => {
      setState(next);
      if (next === "on") { last = ""; stage.drive(true); stage.linkTo((href, label) => made.send({ t: "open", href, label })); }
      if (next === "lost") { stage.linkTo(null); stage.hold(false); stage.drive(false); }
    }, hear);
    line.current = made;
    const leave = stage.subscribe((status) => {
      const message = { t: "status" as const, name: status.name, hint: status.hint, holding: status.holding, hour: Math.round(status.hour * 20) / 20, live: status.live, clock: status.clock, held: status.mode === "held" };
      const text = JSON.stringify(message);
      if (made.state === "on" && text !== last) { last = text; made.send(message); }
    });
    void made.run();
    return () => { leave(); made.close(); stage.linkTo(null); stage.hold(false); };
  }, [room, stage]);

  const begin = useCallback(() => { setRoom((now) => now ?? newRoom()); }, []);
  const end = useCallback(() => { stage?.hold(false); stage?.drive(false); setState("waiting"); setRoom(null); }, [stage]);
  const value = useMemo(() => ({ room, state, begin, end }), [room, state, begin, end]);
  return <RemoteContext.Provider value={value}>{children}</RemoteContext.Provider>;
}

/** The code to scan. Under it, the same address for a phone with no camera. */
export function PairCode() {
  const { room, state, end } = useRemote();
  const address = room ? `${window.location.origin}/remote/${room}` : "";
  const code = useMemo(() => (address ? qrPath(address) : null), [address]);
  if (!code) return null;
  return (
    <div className="pair" data-state={state}>
      {state === "on"
        ? <div className="pair__on"><Icon name="phone" size={54} /><button type="button" className="knob knob--big" onClick={end} aria-label="Disconnect the phone"><Icon name="close" /></button></div>
        : <svg className="pair__code" viewBox={`-3 -3 ${code.size + 6} ${code.size + 6}`} role="img" aria-label="Scan with your phone’s camera to use it as the remote" shapeRendering="crispEdges"><path d={`M-3 -3h${code.size + 6}v${code.size + 6}h-${code.size + 6}z`} fill="#fff" /><path d={code.path} fill="#0f1013" /></svg>}
      <p className={state === "failed" || state === "lost" ? "pair__say" : "sr-only"} role="status">{say[state]}</p>
      {state !== "on" && <p className="pair__address" data-text="">{address.replace(/^https?:\/\//, "")}</p>}
    </div>
  );
}
