/** Everything Socially knows, kept in memory. The networks are played by the page: each takes a post after a moment, then people start to watch. */
declare const Demo: { still: boolean; place: string; after: (ms: number, fn: () => void) => () => void; every: (ms: number, fn: () => void) => () => void; did: (mood?: string) => void };
export const NETS = [{ id: "twitter", name: "Twitter", most: 280 }, { id: "facebook", name: "Facebook", most: 63206 }, { id: "instagram", name: "Instagram", most: 2200 }, { id: "linkedin", name: "LinkedIn", most: 3000 }, { id: "tiktok", name: "TikTok", most: 2200 }, { id: "youtube", name: "YouTube", most: 5000 }] as const;
export type Status = "Active" | "Draft" | "Archived";
export type Post = { id: number; clip: string; name: string; caption: string; status: Status; nets: string[]; views: Record<string, number>; at: number; due?: number; sending?: { done: string[]; part: number }; fresh?: number };
export type State = { posts: Post[]; linked: string[] };
const HOUR = 36e5;
const start = (): State => { const now = Date.now(); let id = 0;
  const post = (clip: string, name: string, status: Status, nets: string[], views: number[], hours: number, caption: string): Post => ({ id: (id += 1), clip, name, status, nets, caption, views: Object.fromEntries(nets.map((net, at) => [net, views[at] ?? 0])), at: now - hours * HOUR });
  return { linked: ["twitter", "instagram", "linkedin", "tiktok", "youtube"], posts: [
    post("kite", "Kite over the harbour", "Draft", ["twitter", "instagram", "tiktok", "youtube"], [], 2, "First flight of the red one. Wind from the west, and nobody let go."),
    post("bread", "Sunday loaf, start to crust", "Active", ["instagram", "tiktok", "youtube"], [4120, 18240, 2310], 26, "Nineteen hours in forty seconds."),
    post("pots", "Glaze test, batch nine", "Active", ["instagram", "linkedin"], [1870, 640], 75, "Teal held. Orange ran a little, and we like it."),
    post("sprout", "Seven days of a bean", "Draft", ["twitter", "tiktok"], [], 98, "One photo an hour."),
    post("bike", "The long way home", "Active", ["twitter", "youtube"], [920, 5480], 150, "Up the hill road, before the rain."),
    post("tea", "Kettle sounds, ranked", "Archived", ["tiktok"], [33100], 410, "The blue one wins."),
  ] }; };
let state = start(); const ears = new Set<() => void>();
export const hear = (fn: () => void) => { ears.add(fn); return () => { ears.delete(fn); }; }; export const read = () => state;
const set = (next: Partial<State>) => { state = { ...state, ...next }; ears.forEach((fn) => fn()); };
export const patch = (id: number, next: Partial<Post>) => set({ posts: state.posts.map((one) => (one.id === id ? { ...one, ...next } : one)) });
export const find = (id: number) => state.posts.find((one) => one.id === id);
export const reset = () => set(start());
export const remove = (id: number) => set({ posts: state.posts.filter((one) => one.id !== id) });
export const link = (net: string) => { set({ linked: state.linked.includes(net) ? state.linked.filter((one) => one !== net) : NETS.map((one) => one.id).filter((one) => one === net || state.linked.includes(one)) }); Demo.did("yes"); };
export const save = (draft: Omit<Post, "views" | "at" | "id" | "status"> & { id?: number }) => { const old = draft.id && find(draft.id); const id = draft.id ?? Math.max(0, ...state.posts.map((one) => one.id)) + 1; const post: Post = { views: {}, at: Date.now(), status: "Draft", ...(old || {}), ...draft, id }; set({ posts: old ? state.posts.map((one) => (one.id === id ? post : one)) : [post, ...state.posts] }); return id; };
/** One press, and it goes to each network in turn. */
export function publish(id: number) {
  const post = find(id); if (!post || post.sending || post.status === "Active") return; const nets = post.nets.filter((net) => state.linked.includes(net) && post.caption.length <= NETS.find((one) => one.id === net)!.most); if (!nets.length) { Demo.did("no"); return; }
  const finish = () => { patch(id, { sending: undefined, status: "Active", nets, due: undefined, at: Date.now(), fresh: 26, views: Object.fromEntries(nets.map((net) => [net, 0])) }); Demo.did("wow"); };
  if (Demo.still) { finish(); return; }
  patch(id, { sending: { done: [], part: 6 } }); let at = 0;
  const next = () => { at += 1; if (!find(id)) return; patch(id, { sending: { done: nets.slice(0, at), part: (at / nets.length) * 100 } }); Demo.after(at < nets.length ? 420 : 450, at < nets.length ? next : finish); }; Demo.after(450, next);
}
const pull: Record<string, number> = { twitter: 9, facebook: 6, instagram: 16, linkedin: 4, tiktok: 41, youtube: 12 };
Demo.every(700, () => { const now = Date.now(); for (const post of state.posts) { if (post.due && post.due <= now) publish(post.id); if (post.fresh) patch(post.id, { fresh: post.fresh - 1, views: Object.fromEntries(Object.entries(post.views).map(([net, seen]) => [net, seen + Math.round(pull[net]! * (0.4 + Math.random() * 1.6) * Math.min(1, (27 - post.fresh!) / 6))])) }); } });
export const seen = (post: Post) => Object.values(post.views).reduce((a, b) => a + b, 0);
/** 2023-07-12 10:42 AM, as the app writes it. */
export const stamp = (time: number) => { const d = new Date(time); const two = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours() % 12 || 12)}:${two(d.getMinutes())} ${d.getHours() < 12 ? "AM" : "PM"}`; };
