/** The project's timers, run by the demo's clock so that everything stops when nobody is looking. */
import { Demo } from "./demo";
const stops = new Map<number, () => void>();
let last = 0;
const keep = (start: (id: number) => () => void) => { const id = (last += 1); stops.set(id, start(id)); return id as unknown as ReturnType<typeof globalThis.setInterval>; };
const stop = (id: unknown) => { stops.get(id as number)?.(); stops.delete(id as number); };
export const setInterval = (fn: () => void, ms: number) => keep(() => Demo.every(ms, fn));
export const setTimeout = (fn: (value?: any) => void, ms: number) => keep((id) => Demo.after(ms, () => { stops.delete(id); fn(); }));
export const clearInterval = stop;
export const clearTimeout = stop;
