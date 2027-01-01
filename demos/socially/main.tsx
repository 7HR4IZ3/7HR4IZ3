import { useState, useSyncExternalStore, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ChevronRight, House, Package2, PanelLeft, Search, Settings, UserRound, Video } from "./icons";
import { Integrations, Posts, Upload, Videos, type Go } from "./pages";
import { hear, read, reset } from "./store";
import { Button, Dropdown, Input, MenuItem, MenuLabel, MenuLine, Modal } from "./ui";

declare const Demo: { ready: () => void };
type Page = Parameters<Go>[0];
const CRUMBS: Record<Page, string[]> = { posts: ["Posts", "All Posts"], videos: ["Videos"], settings: ["Settings", "Integrations"], upload: ["Posts", "Upload"] };
const NAV: [Page, string, (props: { className?: string }) => ReactNode][] = [["posts", "Dashboard", House], ["videos", "Videos", Video], ["settings", "Settings", Settings]];

/** src/components/Sidebar.svelte, Header.svelte and +layout.svelte. */
function App() {
  const state = useSyncExternalStore(hear, read); const [[page, post, turn], setPage] = useState<[Page, (number | string)?, number?]>(["posts"]); const [term, setTerm] = useState(""); const [menu, setMenu] = useState(false);
  const go: Go = (next, one) => { setPage([next, one, (turn ?? 0) + 1]); setMenu(false); scrollTo(0, 0); }; const on = page === "upload" ? "posts" : page;
  const nav = ([to, name, Icon]: (typeof NAV)[number]) => <button key={to} type="button" aria-label={name} data-tip={name} aria-current={on === to ? "page" : undefined} onClick={() => go(to)} className={`tip hover:text-foreground flex h-9 w-9 items-center justify-center rounded-lg transition-colors md:h-8 md:w-8 focus-visible:outline-none focus-visible:ring-2 ${on === to ? "" : "text-muted-foreground"}`}><Icon className="h-5 w-5" /></button>;
  return <div className="bg-muted/40 flex min-h-screen w-full flex-col">
    <aside className="bg-background fixed inset-y-0 left-0 z-10 hidden w-14 flex-col border-r sm:flex"><nav aria-label="Main" className="flex flex-col items-center gap-4 px-2 py-4"><button type="button" aria-label="Socially" onClick={() => go("posts")} className="bg-primary text-primary-foreground group flex h-9 w-9 shrink-0 items-center justify-center gap-2 rounded-full text-lg font-semibold md:h-8 md:w-8 md:text-base focus-visible:outline-none focus-visible:ring-2"><Package2 className="h-4 w-4 transition-all group-hover:scale-110" /></button>{NAV.slice(0, 2).map(nav)}</nav><nav aria-label="Settings" className="mt-auto flex flex-col items-center gap-4 px-2 py-4">{nav(NAV[2]!)}</nav></aside>
    <div className="flex flex-col sm:gap-4 sm:py-4 sm:pl-14">
      <header className="bg-background sticky top-0 z-30 flex h-14 items-center gap-4 border-b px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
        <Button size="icon" variant="outline" className="sm:hidden" aria-label="Toggle Menu" onClick={() => setMenu(true)}><PanelLeft className="h-5 w-5" /></Button>
        <nav aria-label="Breadcrumb" className="hidden md:flex"><ol className="text-muted-foreground flex flex-wrap items-center gap-1.5 break-words text-sm sm:gap-2.5"><li><button type="button" className="hover:text-foreground transition-colors" onClick={() => go("posts")}>Dashboard</button></li>{CRUMBS[page].map((one, at, all) => [<li key={`${one}>`} aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>, <li key={one} aria-current={at === all.length - 1 ? "page" : undefined} className={at === all.length - 1 ? "text-foreground font-normal" : ""}>{one}</li>])}</ol></nav>
        <div className="relative ml-auto flex-1 md:grow-0"><Search className="text-muted-foreground absolute left-2.5 top-2.5 h-4 w-4" /><Input type="search" aria-label="Search" placeholder="Search..." value={term} onChange={(event) => { setTerm(event.target.value); if (page !== "posts") go("posts"); }} className="bg-background w-full rounded-lg pl-8 md:w-[200px] lg:w-[320px]" /></div>
        <Dropdown button={(props) => <Button {...props} variant="outline" size="icon" aria-label="My Account" className="overflow-hidden rounded-full"><UserRound size={18} /></Button>}><MenuLabel>My Account</MenuLabel><MenuLine /><MenuItem onPick={() => go("settings")}>Settings</MenuItem><MenuLine /><MenuItem onPick={() => { reset(); setTerm(""); go("posts"); }}>Start again</MenuItem></Dropdown>
      </header>
      <main className="grid flex-1 items-start gap-4 p-4 sm:px-6 sm:py-0 md:gap-8"><div>{page === "posts" ? <Posts state={state} term={term} go={go} /> : page === "videos" ? <Videos go={go} /> : page === "settings" ? <Integrations state={state} /> : <Upload key={turn} state={state} go={go} from={post} />}</div></main>
    </div>
    {menu && <Modal side="left" label="Menu" onClose={() => setMenu(false)}><nav aria-label="Main" className="grid gap-6 text-lg font-medium"><span className="bg-primary text-primary-foreground flex h-10 w-10 shrink-0 items-center justify-center gap-2 rounded-full text-lg font-semibold"><Package2 className="h-5 w-5" /></span>{NAV.map(([to, name, Icon]) => <button key={to} type="button" onClick={() => go(to)} className={`hover:text-foreground flex items-center gap-4 px-2.5 ${on === to ? "text-foreground" : "text-muted-foreground"}`}><Icon className="h-5 w-5" />{name}</button>)}</nav></Modal>}
  </div>;
}
createRoot(document.getElementById("root")!).render(<App />);
requestAnimationFrame(() => Demo.ready());
