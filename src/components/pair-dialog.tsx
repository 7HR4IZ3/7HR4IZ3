"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LaptopLine, newRoom, type LinkState, type ToLaptop } from "@/remote/link";
import { qrPath } from "@/remote/qr";
import type { Stage } from "@/stage/engine";

const number = (value: unknown, low: number, high: number) => (typeof value === "number" && Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : 0);
const presses = ["jump", "use", "carry", "swap", "cheer"] as const;

/** Shows the code to scan, and then keeps listening to the phone. */
export function PairDialog({ stage, open, onClose }: { stage: Stage; open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [room, setRoom] = useState(newRoom);
  const [state, setState] = useState<LinkState>("waiting");
  const address = `${window.location.origin}/remote/${room}`;
  const code = useMemo(() => qrPath(address), [address]);
  const line = useRef<LaptopLine | null>(null);

  const hear = useCallback((message: ToLaptop) => {
    if (message.t === "turn") stage.turn(number(message.x, -38, 38), number(message.y, -52, 52));
    else if (message.t === "pad") { if (!stage.me) stage.drive(true); stage.steer(number(message.x, -1, 1), number(message.y, -1, 1)); }
    else if (message.t === "press" && presses.includes(message.b)) { if (!stage.me) stage.drive(true); stage.press(message.b); }
    else if (message.t === "hour") stage.setHour(message.h === null ? null : number(message.h, 0, 23.95));
    else if (message.t === "hold") stage.hold(message.on === true);
  }, [stage]);

  useEffect(() => {
    let last = "";
    const made = new LaptopLine(room, (next) => {
      setState(next);
      if (next === "on") { last = ""; onClose(); stage.drive(true); stage.linkTo((href, label) => made.send({ t: "open", href, label })); }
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
  }, [room, stage, hear, onClose]);

  useEffect(() => {
    const box = dialog.current;
    if (open && !box?.open) box?.showModal();
    if (!open && box?.open) box.close();
  }, [open]);

  return (
    <>
      <dialog className="sheet-dialog" ref={dialog} aria-labelledby="pair-title" onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
        <h2 id="pair-title">Use your phone as the remote</h2>
        <div className="pair">
          <svg viewBox={`-3 -3 ${code.size + 6} ${code.size + 6}`} role="img" aria-label="QR code for the phone remote" shapeRendering="crispEdges"><path d={`M-3 -3h${code.size + 6}v${code.size + 6}h-${code.size + 6}z`} fill="#fff" /><path d={code.path} fill="#1c1822" /></svg>
          <div>
            <p>Scan this with your phone’s camera. Tilt the phone and this page turns with it. The stick walks one of the crew.</p>
            <p className="pair__state" role="status">{state === "waiting" ? "Waiting for your phone." : state === "joining" ? "Your phone is here. Connecting." : state === "on" ? "Your phone is connected." : state === "lost" ? "Your phone left. Scan again to bring it back." : "The two can’t reach each other. Put both on the same Wi-Fi, then scan again."}</p>
            <p className="pair__small">No camera? Type this on your phone: <span>{address.replace(/^https?:\/\//, "")}</span></p>
          </div>
        </div>
        <p className="pair__small">Your phone and this page talk to each other directly. Nothing you do is kept.</p>
        <div className="sheet-dialog__acts"><button type="button" className="button" onClick={onClose}>Close</button></div>
      </dialog>
      {state === "on" && <div className="linked"><span role="status">Phone connected</span><button type="button" onClick={() => { setState("waiting"); stage.hold(false); stage.drive(false); setRoom(newRoom()); }}>Disconnect</button></div>}
    </>
  );
}
