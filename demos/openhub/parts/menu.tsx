// A small dropdown menu with the parts of Radix's that the project uses.
import { cloneElement, createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type HTMLAttributes, type ReactElement, type ReactNode } from "react";
import { createPortal } from "react-dom";

const Open = createContext<{ open: boolean; set: (open: boolean) => void; button: React.RefObject<HTMLButtonElement | null> } | null>(null);
export function Root({ children, defaultOpen = false, onOpenChange }: { children: ReactNode; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void }) {
  const [open, setOpen] = useState(defaultOpen); const button = useRef<HTMLButtonElement>(null);
  const set = (next: boolean) => { setOpen(next); onOpenChange?.(next); };
  return <Open value={{ open, set, button }}>{children}</Open>;
}
export function Trigger(props: ButtonHTMLAttributes<HTMLButtonElement>) { const menu = useContext(Open)!; return <button type="button" ref={menu.button} aria-haspopup="menu" aria-expanded={menu.open} data-state={menu.open ? "open" : "closed"} {...props} onClick={() => menu.set(!menu.open)} />; }
export const Portal = ({ children }: { children: ReactNode }) => (useContext(Open)!.open ? createPortal(children, document.body) : null);
export function Content({ align = "center", side = "bottom", sideOffset = 0, onCloseAutoFocus: _close, collisionPadding: _pad, children, ...rest }: HTMLAttributes<HTMLDivElement> & { align?: string; side?: string; sideOffset?: number; onCloseAutoFocus?: unknown; collisionPadding?: number }) {
  const menu = useContext(Open)!; const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const at = menu.button.current!.getBoundingClientRect(); const el = box.current!; const { offsetWidth: w, offsetHeight: h } = el;
    const up = side === "top" || at.bottom + sideOffset + h > innerHeight - 6;
    el.style.left = `${Math.max(6, Math.min(innerWidth - w - 6, align === "end" ? at.right - w : align === "start" ? at.left : at.left + at.width / 2 - w / 2))}px`;
    el.style.top = `${Math.max(6, up ? at.top - sideOffset - h : at.bottom + sideOffset)}px`;
    el.querySelector<HTMLElement>("[role=menuitem]")?.focus({ preventScroll: true });
  }, [menu.button, align, side, sideOffset]);
  useEffect(() => {
    const away = (event: Event) => { if (!box.current?.contains(event.target as Node) && !menu.button.current?.contains(event.target as Node)) menu.set(false); };
    document.addEventListener("pointerdown", away); document.addEventListener("scroll", away, true);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("scroll", away, true); };
  });
  return <div {...rest} ref={box} role="menu" style={{ position: "fixed" }} onKeyDown={(event) => {
    const items = [...box.current!.querySelectorAll<HTMLElement>("[role=menuitem]")]; const now = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === "Escape" || event.key === "Tab") { event.preventDefault(); menu.set(false); menu.button.current?.focus(); }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); items[(now + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus(); }
  }}>{children}</div>;
}
export function Item({ asChild, onSelect, children, className }: { asChild?: boolean; onSelect?: () => void; children: ReactNode; className?: string }) {
  const menu = useContext(Open)!; const choose = () => { menu.set(false); onSelect?.(); };
  const extra = { role: "menuitem", tabIndex: -1, onClick: choose, onPointerEnter: (event: React.PointerEvent<HTMLElement>) => event.currentTarget.focus({ preventScroll: true }), onFocus: (event: React.FocusEvent<HTMLElement>) => event.currentTarget.setAttribute("data-highlighted", ""), onBlur: (event: React.FocusEvent<HTMLElement>) => event.currentTarget.removeAttribute("data-highlighted") };
  if (asChild) { const child = children as ReactElement<{ className?: string }>; return cloneElement(child, { ...extra, className: [className, child.props.className].filter(Boolean).join(" ") } as never); }
  return <div {...extra} className={className} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); choose(); } }}>{children}</div>;
}
export const Separator = (props: HTMLAttributes<HTMLDivElement>) => <div role="separator" {...props} />;
