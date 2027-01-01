declare const Demo: { after: (ms: number, fn: () => void) => () => void };
/** The game's own waits, on a clock that stops when nobody is looking. Returns the way to call it off. */
export const later = (fn: () => void, ms: number) => Demo.after(ms, fn);
