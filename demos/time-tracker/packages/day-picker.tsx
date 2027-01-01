// React DayPicker choosing a range: as many months side by side as asked for, arrow keys between the days, and the class names the project gives each part.
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "./lucide";
export type DateRange = { from?: Date; to?: Date };
type Props = { className?: string; classNames: Record<string, string>; defaultMonth?: Date; selected?: DateRange; onSelect?: (range: DateRange | undefined) => void; numberOfMonths?: number; autoFocus?: boolean };
const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]; const same = (a?: Date, b?: Date) => !!a && !!b && a.toDateString() === b.toDateString(); const flat = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
export function DayPicker({ className, classNames: c, defaultMonth, selected, onSelect, numberOfMonths = 1 }: Props) {
  const today = new Date(); const begin = defaultMonth ?? new Date(today.getFullYear(), today.getMonth() - numberOfMonths + 1, 1);
  const [first, setFirst] = useState(new Date(begin.getFullYear(), begin.getMonth(), 1)); const box = useRef<HTMLDivElement>(null); const aim = useRef<string>("");
  const from = selected?.from && flat(new Date(selected.from)); const to = selected?.to && flat(new Date(selected.to));
  const pick = (date: Date) => onSelect?.(!from || to ? { from: date } : date < from ? { from: date, to: from } : { from, to: date });
  const move = (step: number) => setFirst(new Date(first.getFullYear(), first.getMonth() + step, 1));
  useEffect(() => { if (aim.current) { box.current?.querySelector<HTMLElement>(`[data-day="${aim.current}"]`)?.focus(); aim.current = ""; } });
  const months = Array.from({ length: numberOfMonths }, (_, at) => new Date(first.getFullYear(), first.getMonth() + at, 1)); const stop = from ?? today;
  return <div ref={box} className={className}><div className={c.months}>{months.map((month, at) => {
    const blank = month.getDay(); const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate(); const title = month.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    const weeks = Array.from({ length: Math.ceil((blank + count) / 7) }, (_, week) => Array.from({ length: 7 }, (_, day) => { const date = week * 7 + day - blank + 1; return date > 0 && date <= count ? new Date(month.getFullYear(), month.getMonth(), date) : null; }));
    return <div key={+month} className={c.month}>
      <div className={c.caption}><div className={c.caption_label} aria-live="polite">{title}</div><div className={c.nav}>
        {at === 0 && <button type="button" aria-label="Go to previous month" className={`${c.nav_button} ${c.nav_button_previous} day-nav`} onClick={() => move(-1)}><ChevronLeft className="h-4 w-4" /></button>}
        {at === numberOfMonths - 1 && <button type="button" aria-label="Go to next month" className={`${c.nav_button} ${c.nav_button_next} day-nav`} onClick={() => move(1)}><ChevronRight className="h-4 w-4" /></button>}
      </div></div>
      <table className={c.table} role="grid" aria-label={title}><thead><tr className={c.head_row}>{DAYS.map((name) => <th key={name} scope="col" className={c.head_cell}>{name}</th>)}</tr></thead><tbody>{weeks.map((week, row) => <tr key={row} className={c.row}>{week.map((date, col) => {
        if (!date) return <td key={col} className={`${c.cell} day-blank`} />;
        const start = same(date, from); const end = same(date, to); const inside = !!from && !!to && date > from && date < to; const on = start || end || inside;
        return <td key={col} className={c.cell}><button type="button" data-day={date.toDateString()} aria-label={date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })} aria-selected={on} tabIndex={same(date, stop) ? 0 : -1}
          className={["day", c.day, on && !inside && c.day_selected, !on && same(date, today) && c.day_today, start && c.day_range_start, end && c.day_range_end, inside && c.day_range_middle].filter(Boolean).join(" ")} onClick={() => pick(date)} onKeyDown={(event) => {
            const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key]; if (!step) return; event.preventDefault();
            const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + step); aim.current = next.toDateString(); const last = months[months.length - 1]!;
            if (next < first) move(-1); else if (next >= new Date(last.getFullYear(), last.getMonth() + 1, 1)) move(1); else { box.current?.querySelector<HTMLElement>(`[data-day="${aim.current}"]`)?.focus(); aim.current = ""; }
          }}>{date.getDate()}</button></td>;
      })}</tr>)}</tbody></table>
    </div>;
  })}</div></div>;
}
