// shadcn-svelte's parts as the project has them (src/lib/components/ui), with the same classes, for React.
import { createContext, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { escape, useFloat } from "../time-tracker/packages/float";
import { clsx, twMerge } from "../time-tracker/packages/classes";
import { Check, X } from "./icons";
const cn = (...names: (string | undefined | false)[]) => twMerge(clsx(names));
const base = "focus-visible:ring-ring inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 disabled:pointer-events-none disabled:opacity-50";
const looks = { default: "bg-primary text-primary-foreground hover:bg-primary/90 shadow", destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-sm", outline: "border-input bg-background hover:bg-accent hover:text-accent-foreground border shadow-sm", ghost: "hover:bg-accent hover:text-accent-foreground" };
const sizes = { default: "h-9 px-4 py-2", sm: "h-8 rounded-md px-3 text-xs", icon: "h-9 w-9" };
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof looks; size?: keyof typeof sizes; ref?: RefObject<HTMLButtonElement | null> };
export const Button = ({ variant = "default", size = "default", className, ...rest }: ButtonProps) => <button type="button" {...rest} className={cn(base, looks[variant], sizes[size], className)} />;
export const Badge = ({ variant = "outline", children }: { variant?: "outline" | "secondary"; children: ReactNode }) => <div className={cn("inline-flex select-none items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors", variant === "secondary" ? "bg-secondary text-secondary-foreground border-transparent" : "text-foreground")}>{children}</div>;
export const Card = (props: HTMLAttributes<HTMLDivElement>) => <div {...props} className={cn("bg-card text-card-foreground rounded-xl border shadow", props.className)} />;
export const CardHeader = ({ title, children }: { title: string; children?: ReactNode }) => <div className="flex flex-col space-y-1.5 p-6 pb-0 card-head"><h3 className="font-semibold leading-none tracking-tight">{title}</h3>{children && <p className="text-muted-foreground text-sm">{children}</p>}</div>;
export const Input = (props: React.InputHTMLAttributes<HTMLInputElement>) => <input {...props} className={cn("border-input placeholder:text-muted-foreground focus-visible:ring-ring flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50", props.className)} />;
export const Progress = ({ value, label }: { value: number; label: string }) => <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} className="bg-primary/20 relative h-2 w-full overflow-hidden rounded-full"><div className="bg-primary h-full w-full flex-1 transition-all" style={{ transform: `translateX(-${100 - value}%)` }} /></div>;

const Menu = createContext<{ close: () => void }>({ close() {} });
/** A dropdown menu: arrow keys, Enter, Escape. */
export function Dropdown({ button, align = "end", children }: { button: (props: ButtonProps) => ReactNode; align?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false); const anchor = useRef<HTMLButtonElement>(null); const close = () => { setOpen(false); anchor.current?.focus({ preventScroll: true }); };
  return <>{button({ ref: anchor, "aria-haspopup": "menu", "aria-expanded": open, onClick: () => setOpen(!open), onKeyDown: (event) => { if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true); } } })}{open && createPortal(<Menu value={{ close }}><Popup anchor={anchor} align={align} hide={() => setOpen(false)} close={close}>{children}</Popup></Menu>, document.body)}</>;
}
function Popup({ anchor, align, hide, close, children }: { anchor: RefObject<HTMLButtonElement | null>; align: string; hide: () => void; close: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null); useFloat(box, anchor, { align, close: hide }); const items = () => [...box.current!.querySelectorAll<HTMLElement>("[role^=menuitem]:not([aria-disabled=true])")];
  useEffect(() => { items()[0]?.focus({ preventScroll: true }); }, []);
  return <div ref={box} role="menu" data-float="" data-state="open" className="bg-popover text-popover-foreground z-50 min-w-[8rem] rounded-md border p-1 shadow-md focus:outline-none fixed overflow-y-auto menu" onKeyDown={(event) => { const all = items(); const at = all.indexOf(document.activeElement as HTMLElement); if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); all[(at + (event.key === "ArrowDown" ? 1 : all.length - 1)) % all.length]?.focus(); } if (event.key === "Tab") { event.preventDefault(); close(); } escape(event, close); }}>{children}</div>;
}
export const MenuLabel = ({ children }: { children: ReactNode }) => <div className="px-2 py-1.5 text-sm font-semibold">{children}</div>;
export const MenuLine = () => <div role="separator" className="bg-muted -mx-1 my-1 h-px" />;
export function MenuItem({ onPick, checked, children }: { onPick: () => void; checked?: boolean; children: ReactNode }) {
  const { close } = useContext(Menu); const check = checked !== undefined; const pick = () => { if (!check) close(); onPick(); };
  return <div role={check ? "menuitemcheckbox" : "menuitem"} aria-checked={check ? checked : undefined} tabIndex={-1} className={cn("focus:bg-accent focus:text-accent-foreground relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none menu-item", check && "pl-8")} onPointerMove={(event) => event.currentTarget.focus({ preventScroll: true })} onClick={pick} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); pick(); } }}>{check && <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">{checked && <Check className="h-4 w-4" />}</span>}{children}</div>;
}
/** A panel from one side, or a question in the middle. */
export function Modal({ side, label, onClose, children }: { side: "left" | "right" | "middle"; label: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const back = document.activeElement as HTMLElement | null; box.current!.focus({ preventScroll: true }); return () => back?.focus?.({ preventScroll: true }); }, []);
  return createPortal(<><div className="bg-background/80 fixed inset-0 z-50 fade" onClick={onClose} /><div ref={box} role={side === "middle" ? "alertdialog" : "dialog"} aria-modal="true" aria-label={label} tabIndex={-1} data-side={side} className="bg-background fixed z-50 gap-4 p-6 shadow-lg modal outline-none" onKeyDown={(event) => {
    escape(event, onClose); if (event.key !== "Tab") return; const all = [...box.current!.querySelectorAll<HTMLElement>("button,a[href],input")]; const edge = event.shiftKey ? all[0] : all.at(-1); if (document.activeElement === edge || document.activeElement === box.current && event.shiftKey) { event.preventDefault(); (event.shiftKey ? all.at(-1) : all[0])?.focus(); }
  }}>{children}{side !== "middle" && <button type="button" aria-label="Close" className="absolute right-4 top-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:outline-none close" onClick={onClose}><X className="h-4 w-4" /></button>}</div></>, document.body);
}
