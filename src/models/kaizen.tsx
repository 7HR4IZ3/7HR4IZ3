"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import type { Stage } from "@/stage/engine";

type Change = { from: string; to: string; run: (stage: Stage | null) => void };
const inks = (main: string, dark: string) => () => { const { style } = document.documentElement; style.setProperty("--orange", main); style.setProperty("--spot", dark); style.setProperty("--spot-set", "1"); };
const changes: Change[] = [
  { from: 'crew = "usual"', to: 'crew = "everyone"', run: (stage) => { stage?.setCrew(innerWidth < 760 ? 12 : 22); } },
  { from: 'ink = "orange"', to: 'ink = "green"', run: inks("#2fa36b", "#136b41") },
  { from: 'sky = "now"', to: 'sky = "sunset"', run: (stage) => { void stage?.slideTo(18.2); } },
  { from: 'mood = "calm"', to: 'mood = "party"', run: (stage) => stage?.everyone("cheer", 4) },
];
const reset = (stage: Stage | null) => { const { style } = document.documentElement; style.removeProperty("--orange"); stage?.setCrew(null); void stage?.slideTo(null); stage?.refreshLight(); };

/** Kaizen Code: an agent proposes a change to this page, and nothing happens until you allow it. Or let it run. */
export function Kaizen({ stage }: { stage: Stage | null }) {
  const [at, setAt] = useState(0);
  const [said, setSaid] = useState<("yes" | "no")[]>([]);
  const [full, setFull] = useState(false);
  const change = changes[at];
  const answer = (yes: boolean) => { if (!change) return; if (yes) change.run(stage); setSaid((now) => [...now, yes ? "yes" : "no"]); setAt(at + 1); };
  const again = () => { reset(stage); setAt(0); setSaid([]); setFull(false); };
  useEffect(() => {
    if (!full || !change) return;
    const timer = setTimeout(() => { change.run(stage); setSaid((now) => [...now, "yes"]); setAt((now) => now + 1); }, 1100);
    return () => clearTimeout(timer);
  }, [full, change, stage]);
  return (
    <div className="m-kaizen">
      <div className="m-kaizen__pips" aria-hidden="true">{changes.map((_, index) => <i key={index} data-said={said[index]} data-now={index === at || undefined} />)}</div>
      {change
        ? <pre key={at} aria-label={`The agent wants to change ${change.from} to ${change.to}`}><del>- {change.from}</del><ins>+ {change.to}</ins></pre>
        : <p className="m-kaizen__done"><Icon name="check" size={54} /></p>}
      <div className="m-kaizen__acts">
        {change ? <>
          <button type="button" onClick={() => answer(false)} aria-label="Refuse"><Icon name="close" /></button>
          <button type="button" className="is-yes" onClick={() => answer(true)} aria-label="Allow"><Icon name="check" /></button>
          <button type="button" onClick={() => setFull(!full)} aria-pressed={full} aria-label="Let it run without asking"><Icon name="bolt" /></button>
        </> : <button type="button" onClick={again} aria-label="Put the page back"><Icon name="undo" /></button>}
      </div>
    </div>
  );
}
