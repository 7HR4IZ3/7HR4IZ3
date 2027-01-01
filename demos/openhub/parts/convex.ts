// Convex, as the project's components call it, answered by the small store in ../store.ts.
import { useCallback, useMemo, useSyncExternalStore } from "react";
import { answer, listen, version } from "../store";

type Ref = { name: string };
const PAGE = { results: [] as unknown[], status: "Exhausted", isLoading: false, loadMore: () => {} };
/** `api.posts.get` and every other name, as an object that knows what it is called. */
const named = (name: string): unknown => new Proxy({ name }, { get: (_, key) => (key === "name" ? name : typeof key === "symbol" ? undefined : named(name ? `${name}.${key}` : key)) });
export const api = named("") as never;
export const getFunctionName = (ref: Ref) => ref.name;
export class ConvexError extends Error { constructor(readonly data: unknown) { super(String(data)); } }

const useVersion = () => useSyncExternalStore(listen, version);
export function useQuery(ref: Ref, args?: Record<string, unknown> | "skip") {
  const now = useVersion(); const key = args === "skip" ? "skip" : JSON.stringify(args ?? {});
  return useMemo(() => { void now; return key === "skip" ? undefined : answer(ref.name, JSON.parse(key)); }, [now, key, ref.name]);
}
export function usePaginatedQuery(ref: Ref, args: Record<string, unknown> | "skip") {
  const all = useQuery(ref, args) as unknown[] | undefined;
  return useMemo(() => (args === "skip" ? { ...PAGE, status: "LoadingFirstPage" } : { ...PAGE, results: all ?? [] }), [all, args === "skip"]);
}
function useCall(ref: Ref) {
  const { name } = ref;
  return useCallback(async (args: Record<string, unknown> = {}) => { await new Promise((done) => setTimeout(done, 90)); return await answer(name, args); }, [name]);
}
export const useMutation = useCall; export const useAction = useCall;
export const useConvexAuth = () => ({ isLoading: false, isAuthenticated: true });
export const useAuthActions = () => ({ signOut: async () => {}, signIn: async () => {} });
export const fetchQuery = async (ref: Ref, args: Record<string, unknown>) => answer(ref.name, args);
