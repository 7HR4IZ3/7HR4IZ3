// Radix's Popover.
import { createContext, useContext, useEffect, useRef, type HTMLAttributes, type ReactElement, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { escape, useFloat } from "./float";
import { Slot } from "./slot";
const Now = createContext<{ open: boolean; set: (open: boolean) => void; anchor: RefObject<HTMLButtonElement | null> } | null>(null);
export function Root({ open, onOpenChange, children }: { open: boolean; onOpenChange: (open: boolean) => void; children?: ReactNode }) { const anchor = useRef<HTMLButtonElement>(null); return <Now value={{ open, set: onOpenChange, anchor }}>{children}</Now>; }
export function Trigger({ children }: { children?: ReactNode; asChild?: boolean }) { const now = useContext(Now)!; return <Slot ref={now.anchor as never} aria-haspopup="dialog" aria-expanded={now.open} data-state={now.open ? "open" : "closed"} onClick={() => now.set(!now.open)}>{children as ReactElement<never>}</Slot>; }
export const Portal = ({ children }: { children?: ReactNode }) => (useContext(Now)!.open ? createPortal(children, document.body) : null);
export function Content({ align, sideOffset, ...rest }: HTMLAttributes<HTMLDivElement> & { align?: string; sideOffset?: number }) {
  const now = useContext(Now)!; const box = useRef<HTMLDivElement>(null);
  useFloat(box, now.anchor, { align, offset: sideOffset, close: () => now.set(false) });
  useEffect(() => { const back = now.anchor.current; box.current!.focus({ preventScroll: true }); return () => back?.focus({ preventScroll: true }); }, [now.anchor]);
  return <div {...rest} ref={box} role="dialog" tabIndex={-1} data-state="open" style={{ position: "fixed", overflowY: "auto" }} onKeyDown={(event) => escape(event, () => now.set(false))} />;
}
Content.displayName = "PopoverContent";
