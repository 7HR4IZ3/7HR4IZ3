// What Next does for the project's pages: finds the page for an address, runs its server components, and answers /api.
import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import RepoLayout from "./project/app/repo/layout";
import RepoPage from "./project/app/repo/page";
import ComposePage from "./project/app/compose/page";
import { GET as blame } from "./project/app/api/blame/route";
import { GET as contents } from "./project/app/api/contents/route";
import { GET as file } from "./project/app/api/file/route";
import { GET as files } from "./project/app/api/files/route";
import { GET as history } from "./project/app/api/history/route";
import { GET as refs } from "./project/app/api/refs/route";
import { AppShell } from "./project/components/shell/app-shell";
import { RightRail } from "./project/components/discovery/right-rail";
import { TagView } from "./project/components/discovery/tags";
import { BookmarksView } from "./project/components/bookmarks/bookmarks-view";
import { NotificationsView } from "./project/components/notifications/notifications-view";
import { HomeFeed } from "./project/components/posts/home-feed";
import { PageHeader } from "./project/components/shell/page-header";
import { PostList } from "./project/components/posts/post-list";
import { PostDetail } from "./project/components/posts/post-detail";
import { ProfileView, type ProfileTab } from "./project/components/posts/profile-view";
import { highlightSnippet } from "./lib/highlight";
import { suggestRepos } from "./lib/github";
import { uploads } from "./store";
import { Away } from "./parts/next-navigation";

type Any = ReactElement<Record<string, unknown>>;
/** Runs the async components in a page, as a server would, and leaves the rest to the browser. */
async function run(node: ReactNode): Promise<ReactNode> {
  if (Array.isArray(node)) { const done = await Promise.all(node.map(run)); return done.every((one, at) => one === node[at]) ? node : done; }
  if (!isValidElement(node)) return node;
  const { type, props } = node as Any;
  if (typeof type === "function" && type.constructor.name === "AsyncFunction") return run(await (type as (props: unknown) => Promise<ReactNode>)(props));
  const { children } = props;
  if (children === undefined || typeof children === "function") return node;
  const done = await run(children as ReactNode);
  return done === children ? node : cloneElement(node as Any, { children: done });
}
let rail: ReactNode;
const social = async (page: ReactNode) => { rail ??= await run(RightRail()); return <AppShell rail={rail}>{await run(page)}</AppShell>; };
const query = (search: string) => { const all: Record<string, string | string[]> = {}; for (const [key, value] of new URLSearchParams(search)) all[key] = key in all ? [all[key]!, value].flat() : value; return all; };

/** The page for an address. Places the demo doesn't have lead to the nearest one it does. */
export async function page(url: URL): Promise<ReactNode> {
  const [first, ...rest] = url.pathname.split("/").filter(Boolean);
  if (first === "repos" && rest.length >= 2) {
    const [owner, name, ...path] = rest as [string, string, ...string[]];
    const inside = <RepoPage params={Promise.resolve({ owner, name, path })} />;
    try { return <AppShell wide>{await run(<RepoLayout params={Promise.resolve({ owner, name })}>{inside}</RepoLayout>)}</AppShell>; } catch (error) { if (!(error instanceof Away) || error.to) throw error; return social(<div className="px-6 py-16 text-center"><p className="font-serif text-xl">This page doesn&apos;t exist.</p></div>); }
  }
  const q = url.searchParams.get("q")?.trim();
  if (first === "explore" && q) return social(<><PageHeader title="Explore" back="/" subtitle={q} /><PostList key={q} source={{ kind: "search", q }} empty={<p className="px-4 py-12 text-center text-sm text-ink-3">No posts yet.</p>} /></>);
  if (first === "explore" || first === "repos") throw new Away("/repos/ada/tidepool");
  if (first === "posts" && rest[0]) return social(<PostDetail key={rest[0]} postId={rest[0]} />);
  if (first === "compose") return social(<ComposePage searchParams={Promise.resolve(query(url.search))} />);
  if (first === "u" && rest[0]) return social(<ProfileView key={rest[0]} login={rest[0]} tab={(rest[1] ?? "posts") as ProfileTab} />);
  if (first === "t" || first === "lang") return social(<TagView key={url.pathname} kind={first === "t" ? "topic" : "language"} name={decodeURIComponent(rest[0] ?? "")} />);
  if (first === "bookmarks") return social(<BookmarksView />);
  if (first === "notifications") return social(<NotificationsView />);
  return social(<HomeFeed bucket={0} />);
}

const routes: Record<string, (request: Request, context: { params: Promise<{ owner: string; name: string }> }) => Promise<Response>> = { blame, contents, file, files, history, refs };
export async function api(path: string, init: RequestInit = {}): Promise<Response> {
  const url = new URL(path, "https://openhub.example"); const [, , owner, name, what] = url.pathname.split("/").filter(Boolean);
  if (url.pathname === "/api/highlight") { const { items } = JSON.parse(String(init.body)) as { items: { code: string; lang: string }[] }; return Response.json({ html: await Promise.all(items.map(({ code, lang }) => highlightSnippet(code, lang))) }); }
  if (url.pathname === "/api/repo-search") return Response.json({ repos: await suggestRepos(url.searchParams.get("q") ?? "") });
  if (url.pathname === "/api/upload") return Response.json({ storageId: uploads.keep(init.body as Blob) });
  const route = what && routes[what];
  return route ? route(new Request(url), { params: Promise.resolve({ owner: owner!, name: name! }) }) : Response.json({ ok: true });
}
