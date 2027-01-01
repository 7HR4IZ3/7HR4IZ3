import { useSyncExternalStore, type ReactNode } from "react";

/** Next's links and router, kept in memory. Pages that aren't part of the demo have no link here. */
let path = "/match/practice"; const ears = new Set<() => void>();
export const road = { go: (to: string) => { path = to; scrollTo(0, 0); for (const ear of ears) ear(); } };
export const usePathname = () => useSyncExternalStore((ear) => { ears.add(ear); return () => ears.delete(ear); }, () => path);
const router = { push: road.go, replace: road.go }; export const useRouter = () => router;
export const useParams = <T,>() => ({ id: usePathname().split("/").pop() }) as T;
const names: Record<string, string> = { "/": "Game", "/play": "Play", "/arena": "Arena" };
export default function Link({ href, children, ...rest }: { href: string; children?: ReactNode; className?: string; title?: string }) {
  const logo = href === "/" && rest.className?.includes("gradient");
  if (!logo && !href.startsWith("/arena") && href !== "/play") return null;
  const go = () => road.go(logo ? "/match/practice" : href);
  if (!names[href] && typeof children === "object") return <a {...rest} href={`#${href}`} onClick={(event) => { event.preventDefault(); go(); }}>{children}</a>;
  return <a {...rest} aria-label={names[href]} href={`#${href}`} onClick={(event) => { event.preventDefault(); go(); }}>{children}</a>;
}
