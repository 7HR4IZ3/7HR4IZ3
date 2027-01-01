// Radix's Select, with the parts the project uses: a button, a list of choices, arrow keys, Home, End, first letters, Enter and Escape.
import { Children, createContext, isValidElement, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { escape, useFloat } from "./float";
type Shared = { value?: string; choose: (value: string) => void; open: boolean; set: (open: boolean) => void; button: RefObject<HTMLButtonElement | null>; names: Record<string, ReactNode>; id?: string };
const Now = createContext<Shared | null>(null); const One = createContext<string>("");
/** Finds what each choice is called, before the list has been opened. */
const names = (children: ReactNode, out: Record<string, ReactNode> = {}) => { Children.forEach(children, (child) => { if (!isValidElement<{ value?: string; children?: ReactNode }>(child)) return; if (typeof child.props.value === "string") out[child.props.value] = child.props.children; else names(child.props.children, out); }); return out; };
export function Root({ value, onValueChange, children }: { value?: string; onValueChange?: (value: string) => void; children?: ReactNode }) {
  const [own, setOwn] = useState(value); const [open, set] = useState(false); const button = useRef<HTMLButtonElement>(null); const now = value ?? own;
  return <Now value={{ value: now || undefined, open, set, button, names: names(children), choose: (next) => { setOwn(next); onValueChange?.(next); set(false); button.current?.focus({ preventScroll: true }); } }}>{children}</Now>;
}
export function Trigger(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  const now = useContext(Now)!; const label = (props["aria-label"] ?? "") as string;
  useEffect(() => { const el = now.button.current!; if (!label && !el.labels?.length) { const near = el.parentElement?.querySelector("label"); if (near) el.setAttribute("aria-label", `${near.textContent}: ${el.textContent}`); } });
  return <button type="button" role="combobox" aria-haspopup="listbox" aria-expanded={now.open} {...props} ref={now.button} data-state={now.open ? "open" : "closed"} {...(now.value ? {} : { "data-placeholder": "" })} onClick={() => now.set(!now.open)} onKeyDown={(event) => { if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); now.set(true); } }} />;
}
export function Value({ placeholder }: { placeholder?: ReactNode }) { const now = useContext(Now)!; return <span style={{ pointerEvents: "none" }}>{now.value ? now.names[now.value] : placeholder}</span>; }
export const Icon = ({ children }: { children?: ReactNode; asChild?: boolean }) => <>{children}</>;
export const Portal = ({ children }: { children?: ReactNode }) => (useContext(Now)!.open ? createPortal(children, document.body) : null);
export function Content({ position: _p, ...rest }: HTMLAttributes<HTMLDivElement> & { position?: string }) {
  const now = useContext(Now)!; const box = useRef<HTMLDivElement>(null); const typed = useRef("");
  useFloat(box, now.button, { same: true, close: () => now.set(false) });
  useEffect(() => { const all = [...box.current!.querySelectorAll<HTMLElement>("[role=option]")]; (all.find((one) => one.ariaSelected === "true") ?? all[0])?.focus({ preventScroll: true }); }, []);
  return <div {...rest} ref={box} role="listbox" data-state="open" data-float="" style={{ position: "fixed", overflowY: "auto" }} onKeyDown={(event) => {
    const all = [...box.current!.querySelectorAll<HTMLElement>("[role=option]")]; const at = all.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: Math.min(all.length - 1, at + 1), ArrowUp: Math.max(0, at - 1), Home: 0, End: all.length - 1 }[event.key];
    if (to !== undefined) { event.preventDefault(); all[to]?.focus(); } else if (event.key === "Tab") { event.preventDefault(); now.set(false); now.button.current?.focus(); }
    else if (event.key.length === 1 && event.key !== " ") { typed.current = event.key.toLowerCase(); all.find((one, i) => i > at && one.textContent!.toLowerCase().startsWith(typed.current))?.focus(); }
    escape(event, () => { now.set(false); now.button.current?.focus(); });
  }} />;
}
export const Viewport = ({ className, ...rest }: HTMLAttributes<HTMLDivElement>) => <div className="p-1" {...rest} />;
export const ScrollUpButton = () => null; export const ScrollDownButton = () => null;
export const Group = ({ children }: { children?: ReactNode }) => <div role="group">{children}</div>;
export const Label = (props: HTMLAttributes<HTMLDivElement>) => <div {...props} />; export const Separator = Label;
export function Item({ value, ...rest }: HTMLAttributes<HTMLDivElement> & { value: string }) { const now = useContext(Now)!; const choose = () => now.choose(value); return <One value={value}><div {...rest} role="option" tabIndex={-1} aria-selected={now.value === value} onClick={choose} onPointerMove={(event) => event.currentTarget.focus({ preventScroll: true })} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); choose(); } }} /></One>; }
export function ItemIndicator({ children }: { children?: ReactNode }) { const now = useContext(Now)!; return useContext(One) === now.value ? <span>{children}</span> : null; }
export const ItemText = ({ children }: { children?: ReactNode }) => <span>{children}</span>;
