"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";

const SIDE = 7;
const start = "0111110000100000010000001000000100000010000000000".split("").map(Number);
type Space = { id: number; cells: number[]; left: number };

/** Snapshot: copy the whole workspace in an instant, let an agent loose in each copy, and merge the one you like. */
export function Snapshot() {
  const [base, setBase] = useState(start);
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [next, setNext] = useState(1);
  const fork = () => { if (spaces.length < 3) { setSpaces([...spaces, { id: next, cells: base, left: 7 }]); setNext(next + 1); } };
  const merge = (space: Space) => { setBase(space.cells); setSpaces(spaces.filter((one) => one !== space)); };
  const flip = (space: Space, cell: number) => setSpaces(spaces.map((one) => (one === space ? { ...one, left: 0, cells: one.cells.map((value, at) => (at === cell ? 1 - value : value)) } : one)));
  const busy = spaces.some((space) => space.left > 0);
  useEffect(() => {
    if (!busy) return;
    // An agent works in each copy at once, and none of them can touch the others.
    const timer = setInterval(() => setSpaces((now) => now.map((one) => {
      if (!one.left) return one;
      const row = Math.floor(Math.random() * SIDE);
      const column = Math.floor(Math.random() * 4);
      return { ...one, left: one.left - 1, cells: one.cells.map((value, at) => (Math.floor(at / SIDE) === row && (at % SIDE === column || at % SIDE === SIDE - 1 - column) ? 1 - one.cells[row * SIDE + column] : value)) };
    })), 420);
    return () => clearInterval(timer);
  }, [busy]);
  const grid = (cells: number[], space?: Space) => <span className="m-snap__grid" aria-hidden="true">{cells.map((on, at) => <i key={at} data-on={on || undefined} data-new={(space && on !== base[at]) || undefined} onClick={space && (() => flip(space, at))} />)}</span>;
  return (
    <div className="m-snap">
      <div className="m-snap__base">
        {grid(base)}
        <button type="button" onClick={fork} disabled={spaces.length > 2} aria-label="Copy the workspace for another agent"><Icon name="plus" /></button>
      </div>
      <ul>
        {spaces.map((space) => (
          <li key={space.id} data-busy={space.left > 0 || undefined}>
            {grid(space.cells, space)}
            <button type="button" className="is-yes" onClick={() => merge(space)} aria-label={`Merge copy ${space.id}`}><Icon name="check" /></button>
            <button type="button" onClick={() => setSpaces(spaces.filter((one) => one !== space))} aria-label={`Throw copy ${space.id} away`}><Icon name="close" /></button>
          </li>
        ))}
        {Array.from({ length: 3 - spaces.length }, (_, at) => <li className="is-empty" key={`empty${at}`} aria-hidden="true" />)}
      </ul>
    </div>
  );
}
