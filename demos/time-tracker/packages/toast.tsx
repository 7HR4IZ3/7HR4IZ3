// Radix's Toast: leaves by itself after five seconds.
import { createContext, useContext, useEffect, useState, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from "react";
import { createPortal } from "react-dom";
declare const Demo: { after: (ms: number, fn: () => void) => () => void };
const Where = createContext<{ el: HTMLElement | null; set: (el: HTMLElement | null) => void } | null>(null); const Shut = createContext<() => void>(() => {});
export function Provider({ children }: { children?: ReactNode }) { const [el, set] = useState<HTMLElement | null>(null); return <Where value={{ el, set }}>{children}</Where>; }
export function Viewport(props: HTMLAttributes<HTMLOListElement>) { return <ol {...props} ref={useContext(Where)!.set} role="region" aria-label="Notifications" aria-live="polite" />; }
export function Root({ open, onOpenChange, ...rest }: HTMLAttributes<HTMLLIElement> & { open?: boolean; onOpenChange?: (open: boolean) => void }) {
  const { el } = useContext(Where)!; const shut = () => onOpenChange?.(false);
  useEffect(() => (open ? Demo.after(5000, shut) : undefined), [open]);
  return open && el ? createPortal(<Shut value={shut}><li data-state="open" {...rest} /></Shut>, el) : null;
}
export const Close = (props: ButtonHTMLAttributes<HTMLButtonElement>) => <button type="button" aria-label="Close" {...props} onClick={useContext(Shut)} />;
export const Action = (props: ButtonHTMLAttributes<HTMLButtonElement>) => <button type="button" {...props} />;
export const Title = (props: HTMLAttributes<HTMLDivElement>) => <div {...props} />; export const Description = (props: HTMLAttributes<HTMLDivElement>) => <div {...props} />;
