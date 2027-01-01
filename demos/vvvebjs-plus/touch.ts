/** Fingers. The builder drags with mouse events, so a finger pulled sideways off a tile, or on a handle, is passed on as a mouse; up and down still scrolls the list. */
import { drawer } from "./host.ts";

export function touch(builder: Any) {
  const deep = (x: number, y: number) => { const on = document.elementFromPoint(x, y); return on?.shadowRoot?.elementFromPoint(x, y) ?? on; };
  const mouse = (type: string, to: Element | null | undefined, x: number, y: number) => to?.dispatchEvent(new MouseEvent(type, { bubbles: true, composed: true, cancelable: true, clientX: x, clientY: y, buttons: 1 }));
  /** The builder takes the first touch for itself, which would stop the list from scrolling. */
  document.addEventListener("touchstart", (event) => { if ((event.target as Element).closest?.(".drag-elements-sidepane li[data-type]")) event.stopImmediatePropagation(); }, true);

  let pulling = false;
  for (const type of ["touchmove", "touchend"]) document.addEventListener(type, (event) => { if (pulling) event.stopImmediatePropagation(); if (type === "touchend") pulling = false; }, true);

  document.addEventListener("pointerdown", (down) => {
    if (down.pointerType === "mouse") return;
    const target = down.target as Element, tile = target.closest(".drag-elements-sidepane li[data-drag-type]"), handle = target.closest("#drag-btn, .resize > div");
    if (!tile && !handle) return;
    pulling = false;
    const start = () => { pulling = true; mouse("mousedown", tile ?? handle, down.clientX, down.clientY); if (tile) drawer(document.querySelector("#left-sidebar"), false); };
    if (handle) start();
    const move = (event: PointerEvent) => {
      if (!pulling && Math.abs(event.clientX - down.clientX) > 12) start();
      if (pulling) mouse("mousemove", deep(event.clientX, event.clientY), event.clientX, event.clientY);
    };
    const end = (event: PointerEvent) => { removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end); if (pulling) mouse("mouseup", deep(event.clientX, event.clientY), event.clientX, event.clientY); };
    addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
  }, true);

  /** A second tap on the same words edits them, as a double click does. */
  let last: { at: number; on: EventTarget | null } = { at: 0, on: null };
  builder.on("gui:node.select", (_: unknown, on: Element) => {
    const at = performance.now(), again = last.on === on && at - last.at < 500;
    last = { at, on };
    if (again && matchMedia("(pointer: coarse)").matches && !builder.WysiwygEditor.isActive) mouse("dblclick", on, 0, 0);
  });
}
