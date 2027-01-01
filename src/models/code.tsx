"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useDesk } from "@/components/desk";

/** Colours a line of code. Text goes in as text, never as markup. */
function paint(line: string): ReactNode[] {
  const out: ReactNode[] = [];
  const tokens = /(<\/?)([A-Za-z]\w*)|([a-z]+)(=)("[^"]*"?)|(\/?>)/g;
  let at = 0;
  let match: RegExpExecArray | null;
  while ((match = tokens.exec(line))) {
    if (match.index > at) out.push(line.slice(at, match.index));
    at = tokens.lastIndex;
    const key = match.index;
    if (match[2]) out.push(match[1], <b key={key}>{match[2]}</b>);
    else if (match[3]) out.push(match[3], "=", <i key={key}>{match[5]}</i>);
    else out.push(match[0]);
  }
  if (at < line.length) out.push(line.slice(at));
  return out;
}

/** The page's own code on the television. The coder types it, and then it's yours to change. */
export function CodeScreen() {
  const { text, typed, opening, editing, landed, problem, setText } = useDesk();
  const area = useRef<HTMLTextAreaElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => { if (editing) area.current?.focus({ preventScroll: true }); }, [editing]);
  const shown = opening ? text.slice(0, typed) : text;
  const lines = shown.replace(/\n$/, "").split("\n");
  useEffect(() => { if (opening && scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight; }, [opening, typed]);
  return (
    <div className="code" ref={scroll} data-editing={editing || undefined}>
      <div className="code__sheet">
        <ol aria-hidden={editing || undefined}>
          {lines.map((line, index) => <li key={index} data-now={(opening && index === lines.length - 1) || undefined} data-set={(opening && landed.includes(index + 1)) || undefined} data-wrong={problem?.line === index + 1 || undefined}><code>{paint(line)}</code>{problem?.line === index + 1 && <em>{problem.text}</em>}</li>)}
        </ol>
        {editing && <textarea ref={area} value={text} onChange={(event) => setText(event.target.value)} spellCheck={false} autoCapitalize="off" autoCorrect="off" wrap="off" aria-label="The code of this page" rows={text.split("\n").length} />}
      </div>
      <p className="sr-only" role="status">{problem ? `Line ${problem.line} can’t be read: ${problem.text}` : ""}</p>
    </div>
  );
}

/** One line, as the coder asks for the next part of the page. */
export function CodeLine({ text }: { text: string }) {
  return <p className="code-line" aria-hidden="true"><code>{paint(text)}</code></p>;
}

/** A line of code inside something else. */
export function CodeText({ text }: { text: string }) { return <code>{paint(text)}</code>; }
