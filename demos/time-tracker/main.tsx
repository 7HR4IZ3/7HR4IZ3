import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "@/components/ui/toaster";
import { useToast } from "@/hooks/use-toast";
import Index from "./project/pages/Index";
import { Download, X } from "./packages/lucide";
import { sheets } from "./sample";
import { catchDownloads, onSaved, type Saved } from "./saved";

declare const Demo: { place: "tv" | "page"; ready: () => void; did: (mood?: string) => void; after: (ms: number, fn: () => void) => () => void };
catchDownloads();
/** The one address the made-up CSV answers at. Anything else can't be reached from here. */
window.fetch = (async (input: RequestInfo | URL) => { const sheet = sheets[String(input)]; if (!sheet) throw new TypeError("Failed to fetch"); await new Promise((done) => { setTimeout(done, 350); }); return new Response(sheet()); }) as typeof fetch;
Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (text: string) => { const back = document.activeElement as HTMLElement | null; const box = Object.assign(document.createElement("textarea"), { value: text }); box.style.cssText = "position:fixed;opacity:0;font-size:16px"; (document.querySelector("[role=dialog]") ?? document.body).append(box); box.select(); document.execCommand("copy"); box.remove(); back?.focus({ preventScroll: true }); } } });

/** What the app saved, opened where it can be seen. */
function Opened() {
  const [file, setFile] = useState<Saved | null>(null); const close = useRef<HTMLButtonElement>(null); const back = useRef<HTMLElement | null>(null);
  useEffect(() => onSaved((next) => { back.current = document.activeElement as HTMLElement; setFile(next); Demo.did("wow"); }), []);
  useEffect(() => { if (!file) return; close.current?.focus({ preventScroll: true }); document.documentElement.style.overflow = "hidden"; return () => { document.documentElement.style.overflow = ""; back.current?.focus({ preventScroll: true }); }; }, [file]);
  if (!file) return null;
  const shut = () => setFile(null);
  return <div className="opened" role="dialog" aria-modal="true" aria-label={file.name} onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); shut(); } if (event.key === "Tab") { event.preventDefault(); } }} onClick={(event) => { if (event.target === event.currentTarget) shut(); }}>
    <div className="opened-bar"><Download size={16} /><span>{file.name}</span><button ref={close} type="button" aria-label="Close" onClick={shut}><X size={18} /></button></div>
    <div className="opened-in">{file.pages ? file.pages.map((page, at) => <div key={at} className="paper" dangerouslySetInnerHTML={{ __html: page }} />) : <pre>{file.text}</pre>}</div>
  </div>;
}
/** The app says "Snapshot loaded!" over a shared timesheet. Nobody pressed anything yet, so that first one stays away. */
function Quiet() { const { toasts, dismiss } = useToast(); const first = toasts[0]; const done = useRef(false); useLayoutEffect(() => { if (first && !done.current) { done.current = true; dismiss(); } }, [first, dismiss]); return null; }
// The crew hears about a filter, a rounding or a new timesheet.
document.addEventListener("click", (event) => { const at = (event.target as Element).closest("button,[class*='rounded-full']"); if (at && /^(Apply Rounding|Recalculate Amounts|Load from URL)$/.test(at.textContent!.trim())) Demo.did("yes"); else if (at?.matches(".bg-muted\\/50 .cursor-pointer")) Demo.did("yes"); });
/** The project, client and filter chips are plain boxes in the app. Here they also answer to the keyboard. */
const keyed = () => document.querySelectorAll<HTMLElement>(".bg-muted\\/50 .cursor-pointer").forEach((chip) => { chip.tabIndex = 0; chip.role = "button"; if (!chip.querySelector("svg")) chip.ariaPressed = String(chip.classList.contains("bg-primary")); });
new MutationObserver(keyed).observe(document.getElementById("root")!, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
document.addEventListener("keydown", (event) => { const chip = event.target as HTMLElement; if ((event.key === "Enter" || event.key === " ") && chip.matches?.("div[role=button]")) { event.preventDefault(); chip.click(); } });

createRoot(document.getElementById("root")!).render(<><Quiet /><Toaster /><Index /><Opened /></>);
Demo.after(120, () => Demo.ready());
