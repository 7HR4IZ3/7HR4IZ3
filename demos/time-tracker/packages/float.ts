import { useEffect, useLayoutEffect, type RefObject } from "react";
/** Keeps a popover beside the thing that opened it, inside the window, and closes it on a press outside. Stands in for Radix's popper. */
export function useFloat(box: RefObject<HTMLElement | null>, anchor: RefObject<HTMLElement | null>, { align = "start", offset = 4, same = false, close }: { align?: string; offset?: number; same?: boolean; close: () => void }) {
  useLayoutEffect(() => {
    const place = () => {
      const el = box.current; const at = anchor.current?.getBoundingClientRect(); if (!el || !at) return;
      if (same) el.style.minWidth = `${at.width}px`;
      const below = innerHeight - at.bottom - offset - 8; const above = at.top - offset - 8; const tall = el.scrollHeight + 2; const up = tall > below && above > below;
      el.style.maxHeight = `${!same && tall > Math.max(above, below) ? innerHeight - 16 : Math.max(140, up ? above : below)}px`;
      const { offsetWidth: w, offsetHeight: h } = el;
      el.dataset.side = up ? "top" : "bottom";
      el.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, align === "end" ? at.right - w : align === "center" ? at.left + at.width / 2 - w / 2 : at.left))}px`;
      el.style.top = `${Math.max(8, Math.min(innerHeight - h - 8, up ? at.top - offset - h : at.bottom + offset))}px`;
    };
    place(); const seen = new ResizeObserver(place); seen.observe(box.current!); addEventListener("scroll", place, { passive: true }); addEventListener("resize", place);
    return () => { seen.disconnect(); removeEventListener("scroll", place); removeEventListener("resize", place); };
  }, [align, offset, same, box, anchor]);
  useEffect(() => {
    const away = (event: Event) => { const to = event.target as Element; if (!box.current?.contains(to) && !anchor.current?.contains(to) && !to.closest("[data-float]")) close(); };
    document.addEventListener("pointerdown", away); return () => document.removeEventListener("pointerdown", away);
  });
}
/** A pop that is open stands above the ones opened before it: one Escape closes one of them, and the site doesn't hear it. */
export const escape = (event: { key: string; preventDefault(): void; stopPropagation(): void }, close: () => void) => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); } };
