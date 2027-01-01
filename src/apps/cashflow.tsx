"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";

type Entry = { id: number; name: string; kobo: number; out: boolean };
const money = (kobo: number) => (kobo / 100).toLocaleString("en-NG", { minimumFractionDigits: 2 });
/** The test entries from the app's own first run. */
const first: Entry[] = [{ id: 1, name: "Lunch test", kobo: 125050, out: true }, { id: 2, name: "Ada. Ref", kobo: 850000, out: true }, { id: 3, name: "Bob. Ref", kobo: 100000, out: false }];

/** Cashflow: add a payment, take one back. Nothing leaves this window. */
export function Cashflow() {
  const [entries, setEntries] = useState(first);
  const [adding, setAdding] = useState(false);
  const [typed, setTyped] = useState("");
  const [out, setOut] = useState(true);
  const total = (way: boolean) => entries.filter((entry) => entry.out === way).reduce((sum, entry) => sum + entry.kobo, 0);
  const press = (key: string) => setTyped((now) => (key === "<" ? now.slice(0, -1) : key === "." && now.includes(".") ? now : /\.\d\d$/.test(now) || now.length > 8 ? now : now + key));
  const kobo = Math.round(Number(typed || 0) * 100);
  const save = () => { setEntries((now) => [{ id: Math.max(0, ...now.map((entry) => entry.id)) + 1, name: "You", kobo, out }, ...now].slice(0, 30)); setTyped(""); setAdding(false); };
  return (
    <div className="cashflow">
      <div className="cashflow__sums">
        <p><span className="sr-only">In</span><Icon name="arrowIn" size={17} /><b>{money(total(false))}</b></p>
        <p><span className="sr-only">Out</span><Icon name="arrowOut" size={17} /><b>{money(total(true))}</b></p>
      </div>
      {adding ? (
        <div className="cashflow__add">
          <p className="cashflow__big" role="status" aria-label={`${typed || 0} naira`}><small>₦</small>{typed || "0"}</p>
          <div className="cashflow__way" role="group" aria-label="Direction">
            <button type="button" aria-pressed={!out} aria-label="Money in" onClick={() => setOut(false)}><Icon name="arrowIn" /></button>
            <button type="button" aria-pressed={out} aria-label="Money out" onClick={() => setOut(true)}><Icon name="arrowOut" /></button>
          </div>
          <div className="cashflow__keys">{["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "<"].map((key) => <button type="button" key={key} aria-label={key === "<" ? "Delete" : key === "." ? "Point" : key} onClick={() => press(key)}>{key === "<" ? <Icon name="left" size={18} /> : key}</button>)}</div>
        </div>
      ) : (
        <ul className="cashflow__feed" data-scroll="">
          {entries.map((entry) => (
            <li key={entry.id} data-in={entry.out ? undefined : ""}>
              <i aria-hidden="true">{entry.name.split(" ").map((word) => word[0]).join("").slice(0, 2).toUpperCase()}</i>
              <span>{entry.name}</span><b>{money(entry.kobo)}</b>
              <button type="button" onClick={() => setEntries((now) => now.filter((one) => one.id !== entry.id))} aria-label={`Remove ${entry.name}, ${money(entry.kobo)} naira ${entry.out ? "out" : "in"}`}><Icon name="close" size={15} /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="cashflow__dock">
        <button type="button" aria-label="See the list" disabled={!adding} onClick={() => setAdding(false)}><Icon name={adding ? "close" : "home"} /></button>
        <button type="button" className="cashflow__plus" aria-label={adding ? "Save" : "Add a payment"} disabled={adding && !kobo} onClick={() => (adding ? save() : setAdding(true))}><Icon name={adding ? "check" : "plus"} size={25} /></button>
        <button type="button" aria-label="Start over" disabled={entries === first} onClick={() => { setEntries(first); setAdding(false); }}><Icon name="undo" /></button>
      </div>
    </div>
  );
}
