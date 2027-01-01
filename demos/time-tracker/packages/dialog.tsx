// Radix's Dialog: dims the page, keeps Tab inside, and gives focus back when it closes.
import { createContext, useContext, useEffect, useId, useRef, type ButtonHTMLAttributes, type HTMLAttributes, type ReactElement, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { escape } from "./float";
import { Slot } from "./slot";
const Now = createContext<{ open: boolean; set: (open: boolean) => void; button: RefObject<HTMLButtonElement | null>; id: string } | null>(null);
export function Root({ open, onOpenChange, children }: { open: boolean; onOpenChange: (open: boolean) => void; children?: ReactNode }) { const button = useRef<HTMLButtonElement>(null); const id = useId(); return <Now value={{ open, set: onOpenChange, button, id }}>{children}</Now>; }
export function Trigger({ children }: { children?: ReactNode; asChild?: boolean }) { const now = useContext(Now)!; return <Slot ref={now.button as never} aria-haspopup="dialog" onClick={() => now.set(true)}>{children as ReactElement<never>}</Slot>; }
export const Portal = ({ children }: { children?: ReactNode }) => (useContext(Now)!.open ? createPortal(children, document.body) : null);
export function Overlay(props: HTMLAttributes<HTMLDivElement>) { const now = useContext(Now)!; return <div {...props} data-state="open" onClick={() => now.set(false)} />; }
export function Content(props: HTMLAttributes<HTMLDivElement>) {
  const now = useContext(Now)!; const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const back = now.button.current; box.current!.focus({ preventScroll: true }); document.documentElement.style.overflow = "hidden"; return () => { document.documentElement.style.overflow = ""; back?.focus({ preventScroll: true }); }; }, [now.button]);
  return <div {...props} ref={box} role="dialog" aria-modal="true" aria-labelledby={now.id} tabIndex={-1} data-state="open" onKeyDown={(event) => {
    escape(event, () => now.set(false)); if (event.key !== "Tab") return;
    const all = [...box.current!.querySelectorAll<HTMLElement>("button,input,textarea,a[href]")].filter((one) => !(one as HTMLButtonElement).disabled); const first = all[0]; const last = all[all.length - 1];
    if (event.shiftKey ? document.activeElement === first || document.activeElement === box.current : document.activeElement === last) { event.preventDefault(); (event.shiftKey ? last : first)?.focus(); }
  }} />;
}
export function Close(props: ButtonHTMLAttributes<HTMLButtonElement>) { const now = useContext(Now)!; return <button type="button" {...props} onClick={() => now.set(false)} />; }
export function Title(props: HTMLAttributes<HTMLHeadingElement>) { return <h2 id={useContext(Now)!.id} {...props} />; }
export const Description = (props: HTMLAttributes<HTMLParagraphElement>) => <p {...props} />;
