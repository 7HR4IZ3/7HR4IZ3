/** Stand-in for the motion library, on the browser's own animations. */
export function animate(el: HTMLElement, to: Record<string, any>, options: any = {}) {
  const ms = Demo.still ? 0 : options.type === "spring" ? 280 : (options.duration ?? 0.3) * 1000, { scale, ...rest } = to, end: any = { ...rest, ...(scale !== undefined && { transform: `scale(${scale})` }) };
  const run = el.animate([Object.fromEntries(Object.keys(end).map((key) => [key, getComputedStyle(el)[key as any]])), end], { duration: ms, easing: options.type === "spring" ? "cubic-bezier(.2,1.2,.4,1)" : "ease" });
  Object.assign(el.style, end); return { then: (fn: () => void) => { run.finished.then(fn, () => {}); } };
}
export const press = () => () => {};
