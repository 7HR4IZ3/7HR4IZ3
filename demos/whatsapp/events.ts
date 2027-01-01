/** node:events, the part the wrapper uses. */
export const trouble = { seen: (_error: unknown) => {} };
export default class EventEmitter {
  private ears = new Map<string, ((...all: any[]) => void)[]>();
  on(what: string, fn: (...all: any[]) => void) { this.ears.set(what, [...(this.ears.get(what) ?? []), fn]); return this; }
  off(what: string, fn: (...all: any[]) => void) { this.ears.set(what, (this.ears.get(what) ?? []).filter((one) => one !== fn)); return this; }
  once(what: string, fn: (...all: any[]) => void) { const one = (...all: any[]) => { this.off(what, one); fn(...all); }; return this.on(what, one); }
  emit(what: string, ...all: any[]) { const ears = this.ears.get(what) ?? []; ears.forEach((fn) => { try { (fn(...all) as unknown as Promise<void> | undefined)?.catch?.((error: unknown) => trouble.seen(error)); } catch (error) { trouble.seen(error); } }); return ears.length > 0; }
}
