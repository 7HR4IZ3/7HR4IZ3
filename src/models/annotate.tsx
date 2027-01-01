"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import type { Stage } from "@/stage/engine";

type Note = { tag: string; text: string; el: HTMLElement };
const plain = (el: HTMLElement) => (el.getAttribute("aria-label") || el.innerText || el.getAttribute("alt") || "").replace(/\s+/g, " ").trim().slice(0, 30);

/** OpenCode Annotate: point at anything on this page, and the exact piece goes to an agent, who goes to it. */
export function Annotate({ stage }: { stage: Stage | null }) {
  const [on, setOn] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  useEffect(() => {
    if (!on) return;
    let now: HTMLElement | null = null;
    const pick = (event: Event) => { const el = (event.target as Element).closest?.<HTMLElement>("h1,h2,h3,p,a,strong,li,img,button,time"); return el && el.closest(".sheet") ? el : null; };
    const over = (event: Event) => { const el = pick(event); if (el === now) return; now?.removeAttribute("data-point"); now = el; el?.setAttribute("data-point", ""); };
    const take = (event: Event) => {
      if ((event.target as Element).closest(".bcast,.deck")) return;
      const el = pick(event);
      event.preventDefault(); event.stopPropagation();
      if (!el) return;
      setNotes((all) => [...all, { tag: el.tagName.toLowerCase(), text: plain(el), el }].slice(-4));
      setOn(false);
      stage?.visit(el);
    };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") setOn(false); };
    document.documentElement.dataset.pointing = "";
    document.addEventListener("pointerover", over); document.addEventListener("click", take, true); document.addEventListener("keydown", key);
    return () => { now?.removeAttribute("data-point"); delete document.documentElement.dataset.pointing; document.removeEventListener("pointerover", over); document.removeEventListener("click", take, true); document.removeEventListener("keydown", key); };
  }, [on, stage]);
  return (
    <div className="m-note">
      <button type="button" className="m-note__aim" aria-pressed={on} onClick={() => setOn(!on)} aria-label="Point at something on the page"><Icon name="aim" size={34} /></button>
      <ol aria-live="polite">
        {notes.map((note, index) => <li key={index}><button type="button" onClick={() => stage?.visit(note.el)} aria-label={`Send someone to ${note.text} again`}><b>{note.tag}</b><span>{note.text}</span></button></li>)}
        {!notes.length && [0, 1, 2].map((at) => <li className="is-empty" key={at} aria-hidden="true" />)}
      </ol>
    </div>
  );
}
