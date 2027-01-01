"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import { MarkIcon } from "@/components/window";

type Props = {
  text: string; typed: number; landed: number[]; built: boolean; open: boolean; changed: boolean; problem: { line: number; text: string } | null;
  onText: (text: string) => void; onOpen: (open: boolean) => void; onUndo: () => void; onSkip: () => void; onReplay: () => void; onLine: (line: number) => void; canBuild: boolean;
};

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
    if (match[2]) out.push(<i className="c-mark" key={key}>{match[1]}</i>, <i className="c-tag" key={`${key}t`}>{match[2]}</i>);
    else if (match[3]) out.push(<i className="c-key" key={key}>{match[3]}</i>, <i className="c-mark" key={`${key}e`}>{match[4]}</i>, <i className="c-text" key={`${key}v`}>{match[5]}</i>);
    else out.push(<i className="c-mark" key={key}>{match[0]}</i>);
  }
  if (at < line.length) out.push(line.slice(at));
  return out;
}

/** This page's own code, in OpenHub's reader. The coder types it, and then it's yours to change. */
export function Code({ text, typed, landed, built, open, changed, problem, onText, onOpen, onUndo, onSkip, onReplay, onLine, canBuild }: Props) {
  const area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (open) area.current?.focus({ preventScroll: true }); }, [open]);
  const shown = built ? text : text.slice(0, typed);
  const lines = shown.replace(/\n$/, "").split("\n");
  const now = built ? -1 : lines.length;
  return (
    <div className="code" data-open={open || undefined} data-typing={built ? undefined : ""}>
      <header className="code__head">
        <MarkIcon slug="openhub" size={30} />
        <p aria-hidden="true"><span>thraize /</span> home</p>
        <div className="code__tools" role="group" aria-label="The code of this page">
          {!built && <button type="button" onClick={onSkip} aria-label="Finish the build now" data-name="Finish now"><Icon name="skip" size={18} /></button>}
          {built && <button type="button" className={open ? undefined : "is-main"} onClick={() => onOpen(!open)} aria-label={open ? "Done" : "Edit this page"} data-name={open ? "Done" : "Edit"}><Icon name={open ? "check" : "pencil"} size={18} /></button>}
          {built && changed && <button type="button" onClick={onUndo} aria-label="Undo my changes" data-name="Undo"><Icon name="undo" size={18} /></button>}
          {built && canBuild && !open && <button type="button" onClick={onReplay} aria-label="Watch it being built again" data-name="Build again"><Icon name="again" size={18} /></button>}
        </div>
      </header>
      <div className="code__page" data-scroll="">
        <div className="code__sheet">
          <ol aria-hidden={open || undefined}>
            {lines.map((line, index) => (
              <li key={index} data-now={now === index + 1 || undefined} data-set={(!built && landed.includes(index + 1)) || undefined} data-wrong={(problem?.line === index + 1) || undefined}>
                <span aria-hidden="true">{index + 1}</span>
                {built && !open && /<(Left|Right)/.test(line) ? <button type="button" onClick={() => onLine(index + 1)}><code>{paint(line)}</code></button> : <code>{paint(line)}</code>}
                {problem?.line === index + 1 && <em>{problem.text}</em>}
              </li>
            ))}
          </ol>
          {open && <textarea ref={area} value={text} onChange={(event) => onText(event.target.value)} spellCheck={false} autoCapitalize="off" autoCorrect="off" wrap="off" aria-label="The code of this page" rows={text.split("\n").length} data-hold="" />}
        </div>
      </div>
      <p className="sr-only" role="status">{problem ? `Line ${problem.line} can’t be read: ${problem.text}` : ""}</p>
    </div>
  );
}
