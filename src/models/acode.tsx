"use client";

import { useState, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import type { Stage } from "@/stage/engine";

const orders = ["cheer", "wave", "sleep", "stretch", "sweep", "paint", "hammer"] as const;

/** Acode beyond Android: one editor and one terminal, running the same on both phones. */
export function Acode({ stage }: { stage: Stage | null }) {
  const [text, setText] = useState("crew sweep");
  const [out, setOut] = useState<string[]>([]);
  const run = (event: FormEvent) => {
    event.preventDefault();
    const [command, ...rest] = text.trim().split(/\s+/);
    const order = orders.find((one) => one === rest[0]);
    const say = command === "echo" ? rest.join(" ") : command === "crew" ? (order ? "ok" : orders.join(" ")) : command === "clear" || !command ? "" : `${command}: not found`;
    if (command === "crew" && order) stage?.everyone(order, 4);
    setOut((now) => (command === "clear" ? [] : [...now, `$ ${text}`, say].filter(Boolean).slice(-5)));
  };
  const screen = (input: boolean) => (
    <div className="m-acode__phone" data-kind={input ? "android" : "ios"} aria-hidden={input ? undefined : true}>
      <pre>{out.join("\n")}</pre>
      <p><span>$</span>{input ? <input value={text} onChange={(event) => setText(event.target.value.slice(0, 40))} spellCheck={false} autoCapitalize="off" autoCorrect="off" aria-label="Type a command: crew and a job, or echo" /> : <span className="m-acode__copy">{text}<i /></span>}</p>
    </div>
  );
  return (
    <form className="m-acode" onSubmit={run}>
      {screen(true)}
      <button type="submit" className="is-yes" aria-label="Run it on both phones"><Icon name="right" /></button>
      {screen(false)}
      <p className="sr-only" role="status">{out.at(-1)}</p>
    </form>
  );
}
