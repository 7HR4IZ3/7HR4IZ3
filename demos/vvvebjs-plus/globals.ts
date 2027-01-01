/** What the builder expects to find on the page: jQuery as $, and the browser's own storage, which a locked frame doesn't have. Kept in memory. */
import jQuery from "./project/jquery.min.js";

const memory = () => { const kept = new Map<string, string>(); return { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => { kept.set(key, String(value)); }, removeItem: (key: string) => { kept.delete(key); } }; };
const shelf = { keys: async () => [], delete: async () => true };
for (const [name, value] of Object.entries({ localStorage: memory(), caches: { open: async () => shelf } })) Object.defineProperty(window, name, { value, configurable: true });

const $ = jQuery as unknown as JQueryStatic;
Object.assign(window, { $, jQuery: $ });
if (Demo.still) ($ as unknown as { fx: { off: boolean } }).fx.off = true;

/** An element inside the page under edit measures from the top of that page, as it would in a real frame. */
const offset = ($.fn as Any).offset;
($.fn as Any).offset = function (this: Any, ...given: unknown[]) {
  const root = this[0]?.getRootNode?.();
  if (given.length || !(root instanceof ShadowRoot) || !this[0].getBoundingClientRect) return offset.apply(this, given);
  const box = this[0].getBoundingClientRect(), edge = root.host.getBoundingClientRect(), page = (root as Any).documentElement;
  return { top: box.top - edge.top + page.scrollTop, left: box.left - edge.left + page.scrollLeft };
};
