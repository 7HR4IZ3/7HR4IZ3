import { useSyncExternalStore } from "react";
import { tab } from "../lib/tab";

const router = { push: (to: string) => tab.go(to), replace: (to: string, { scroll = true } = {}) => tab.go(to, { replace: true, keep: !scroll }), back: () => tab.back(), refresh() {}, prefetch() {} };
export const useRouter = () => router;
export const usePathname = () => useSyncExternalStore(tab.listen, () => tab.now().pathname);
export const useSearchParams = () => new URLSearchParams(useSyncExternalStore(tab.listen, () => tab.now().search));
export class Away extends Error { constructor(readonly to: string | null) { super(to ?? "not found"); } }
export function redirect(to: string): never { throw new Away(to); }
export function notFound(): never { throw new Away(null); }
