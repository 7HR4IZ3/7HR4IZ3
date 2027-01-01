"use client";

import { createContext, useContext } from "react";
import { Icon, type IconName } from "@/components/icons";
import { useScene } from "@/components/scene";
import { MarkIcon } from "@/components/window";

/** What the home page lets its windows do. */
export type HomeTools = { rebuild: () => void; skip: () => void; jobs: string[]; done: string[] };
export const HomeContext = createContext<HomeTools | null>(null);

/** Kaizen Code runs agents from a phone. Here the agents are the crew: their jobs, ticked off as they land, and orders to give them. */
export function Kaizen() {
  const { stage, status } = useScene();
  const home = useContext(HomeContext);
  const jobs = (home?.jobs ?? []).filter((id) => id !== "code").slice(0, 12);
  const done = jobs.filter((id) => home?.done.includes(id));
  const orders: [IconName, string, () => void][] = [
    ["party", "Cheer", () => stage?.everyone("cheer", 2.6)],
    ["wave", "Wave", () => stage?.everyone("wave", 2.2)],
    ["rise", "Stretch", () => stage?.everyone("stretch", 3)],
    ["sleep", "Sleep", () => stage?.everyone("sleep", 8)],
  ];
  return (
    <div className="kaizen">
      <ul className="kaizen__jobs" aria-label={`${done.length} of ${jobs.length} windows in place`}>
        {jobs.map((id) => <li key={id} data-done={done.includes(id) || undefined}><MarkIcon slug={id.replace(/-\d+$/, "")} size={46} /><i aria-hidden="true"><Icon name="check" size={13} /></i></li>)}
      </ul>
      <p className="kaizen__count" aria-hidden="true"><b>{done.length}</b><span>{jobs.length}</span></p>
      <div className="kaizen__box">
        <div className="kaizen__orders">{orders.map(([icon, label, run]) => <button type="button" key={label} aria-label={label} data-name={label} disabled={!status?.scene} onClick={run}><Icon name={icon} size={23} /></button>)}</div>
        {home && <button type="button" className="kaizen__send" aria-label={status?.building ? "Finish the build now" : "Build the page again"} data-name={status?.building ? "Finish now" : "Build again"} disabled={!status?.scene} onClick={status?.building ? home.skip : home.rebuild}>{status?.building ? <i /> : <Icon name="again" size={22} />}</button>}
      </div>
    </div>
  );
}
