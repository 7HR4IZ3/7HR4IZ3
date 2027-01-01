// The browser tab the project's files see. Inside the locked frame the address can't change and storage is closed, so both are kept here.
// Each copied file that says `window` has one line added at its top that takes it from here; the rest of the file is as it was.
const real = globalThis.window;
const store = () => { const kept = new Map<string, string>(); return { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value), removeItem: (key: string) => void kept.delete(key) }; };
export const ORIGIN = "https://openhub.example";

type Place = { path: string; y: number };
const trail: Place[] = [{ path: "/", y: 0 }]; let at = 0;
const ears = new Set<(kind: "push" | "back" | "quiet", y: number) => void>();
const now = () => new URL(trail[at]!.path, ORIGIN);
const tell = (kind: "push" | "back" | "quiet", y = 0) => ears.forEach((ear) => ear(kind, y));
const clean = (to: string) => { const url = new URL(to, now()); return url.pathname + url.search + url.hash; };
export const tab = {
  now, listen: (ear: (kind: "push" | "back" | "quiet", y: number) => void) => { ears.add(ear); return () => void ears.delete(ear); },
  path: () => trail[at]!.path,
  go(to: string, { replace = false, keep = false } = {}) {
    const next = clean(to); const was = now();
    trail[at]!.y = real.scrollY;
    if (replace) trail[at] = { path: next, y: 0 }; else { trail.splice(at + 1); trail.push({ path: next, y: 0 }); at += 1; }
    const same = was.pathname + was.search === now().pathname + now().search;
    if (same) { tell("quiet"); real.dispatchEvent(new Event("hashchange")); } else tell("push", keep ? -1 : 0);
  },
  back() { if (at === 0) return; trail[at]!.y = real.scrollY; at -= 1; tell("back", trail[at]!.y); },
  can: () => at > 0,
};
const own: Record<string, unknown> = {
  localStorage: store(), sessionStorage: store(), confirm: () => true, open: () => null,
  location: { get href() { return now().href; }, get origin() { return ORIGIN; }, get pathname() { return now().pathname; }, get search() { return now().search; }, get hash() { return now().hash; }, assign: (to: string) => tab.go(to) },
  history: { get length() { return at + 1; }, state: null, replaceState: (_state: unknown, _title: string, to: string | URL) => { trail[at] = { ...trail[at]!, path: clean(String(to)) }; } },
};
export const window = new Proxy(real, { get(target, key) { if (key in own) return own[key as string]; const value = Reflect.get(target, key, target); return typeof value === "function" && !/^[A-Z]/.test(String(key)) ? value.bind(target) : value; } }) as Window & typeof globalThis;
