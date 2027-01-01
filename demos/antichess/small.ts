/** Short versions of the little packages: joining class names (the later one of a kind wins), button variants, and a visitor who is already signed in. */
const kind = (name: string) => name.match(/^((?:[a-z-]+:|\[&_svg\]:)*)(bg|text(?=-(?:xs|sm|base|lg|xl|\[\d))|text|border(?=-[a-z]+-?\d*(?:\/|$))|h|w|px|py|rounded|font|shadow)(-|$)(xs|sm|base|lg|xl)?/);
export const cn = (...parts: unknown[]) => { const seen = new Map<string, string>(); for (const name of parts.flat().filter((one) => typeof one === "string").join(" ").split(/\s+/).filter(Boolean)) { const hit = kind(name); const key = hit ? `=${hit[1]}${hit[2]}${hit[4] ? "size" : ""}` : name; seen.delete(key); seen.set(key, name); } return [...seen.values()].join(" "); };
type Variants = { variants: Record<string, Record<string, string>>; defaultVariants: Record<string, string> };
export const cva = (base: string, { variants, defaultVariants }: Variants) => (props: Record<string, string | undefined> = {}) => [base, ...Object.keys(variants).map((name) => variants[name][props[name] ?? defaultVariants[name]]), props.className].filter(Boolean).join(" ");
export type VariantProps<T> = T extends unknown ? { variant?: string; size?: string } : never;
export const Slot = "span";
const you = { authToken: "visitor", isLoadingSession: false, isAuthenticated: true, user: { displayName: "You" }, signOut: () => {} };
export const useAuth = () => you;
export const FriendRequestPopups = () => null;
export const InvitePopups = () => null;
