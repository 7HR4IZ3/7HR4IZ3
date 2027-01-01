import { createContext, useContext, useId, useState, type ButtonHTMLAttributes, type HTMLAttributes } from "react";
/** Radix's Tabs: arrow keys move between them, and only the open one is in the page. */
const Now = createContext<{ value: string; set: (value: string) => void; id: string } | null>(null);
export function Root({ defaultValue, ...rest }: HTMLAttributes<HTMLDivElement> & { defaultValue: string }) { const [value, set] = useState(defaultValue); const id = useId(); return <Now value={{ value, set, id }}><div {...rest} /></Now>; }
export const List = (props: HTMLAttributes<HTMLDivElement>) => <div role="tablist" {...props} onKeyDown={(event) => {
  const all = [...event.currentTarget.querySelectorAll<HTMLElement>("[role=tab]")]; const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]; if (!step) return;
  event.preventDefault(); const next = all[(all.indexOf(document.activeElement as HTMLElement) + step + all.length) % all.length]; next?.focus(); next?.click();
}} />;
export function Trigger({ value, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { value: string }) { const now = useContext(Now)!; const on = now.value === value; return <button type="button" role="tab" id={`${now.id}-${value}`} aria-selected={on} aria-controls={`${now.id}-${value}-panel`} tabIndex={on ? 0 : -1} data-state={on ? "active" : "inactive"} {...rest} onClick={() => now.set(value)} />; }
export function Content({ value, ...rest }: HTMLAttributes<HTMLDivElement> & { value: string }) { const now = useContext(Now)!; return now.value === value ? <div role="tabpanel" id={`${now.id}-${value}-panel`} aria-labelledby={`${now.id}-${value}`} {...rest} /> : null; }
Root.displayName = "Tabs"; List.displayName = "TabsList"; Trigger.displayName = "TabsTrigger"; Content.displayName = "TabsContent";
