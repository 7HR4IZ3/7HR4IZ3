import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { tab, window as page$ } from "./lib/tab";
import { Away } from "./parts/next-navigation";
import { api, page } from "./serve";
import { hooks, seed } from "./store";

declare const Demo: { place: "tv" | "page"; ready: () => void; did: (mood?: string) => void };
const browserFetch = window.fetch.bind(window);
window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => (String(input).startsWith("/api/") ? api(String(input), init) : browserFetch(input, init))) as typeof fetch;
let copied = "";
Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (text: string) => { copied = text; const back = document.activeElement as HTMLElement | null; const box = Object.assign(document.createElement("textarea"), { value: text }); box.style.cssText = "position:fixed;opacity:0;font-size:16px"; document.body.append(box); box.select(); try { document.execCommand("copy"); } catch { /* kept above */ } box.remove(); back?.focus({ preventScroll: true }); }, readText: async () => copied } });
hooks.published = () => Demo.did("wow"); hooks.suggested = () => Demo.did("yes");

/** The app's own links, followed inside the frame. Links to GitHub stay put: the repository is made up. */
document.addEventListener("click", (event) => {
  const link = (event.target as Element).closest?.("a");
  if (!link || event.defaultPrevented) return;
  event.preventDefault();
  const to = link.getAttribute("href") ?? "";
  if (to.startsWith("/") || (to.startsWith("#") && to !== "#main")) tab.go(to, { replace: "replace" in link.dataset, keep: "keep" in link.dataset });
});
document.addEventListener("submit", (event) => { const form = event.target as HTMLFormElement; if (form.getAttribute("action")) { event.preventDefault(); tab.go(`${form.getAttribute("action")}?${new URLSearchParams(new FormData(form) as never)}`); } });

let first: ReactNode = null;
function App() {
  const [shown, setShown] = useState<{ page: ReactNode; y: number }>({ page: first, y: 0 });
  useEffect(() => {
    let turn = 0;
    return tab.listen((kind, y) => {
      if (kind === "quiet") return;
      const mine = (turn += 1);
      page(tab.now()).then((next) => { if (mine === turn) setShown({ page: next, y }); }, (error: unknown) => { if (mine !== turn) return; if (error instanceof Away) tab.go(error.to ?? "/", { replace: true }); else throw error; });
    });
  }, []);
  useLayoutEffect(() => { if (shown.y >= 0) page$.scrollTo(0, shown.y); if (tab.now().hash === "#reply") document.getElementById("reply")?.scrollIntoView(); }, [shown]);
  return shown.page;
}

void (async () => {
  await seed();
  // The small television opens where the app begins: lines already chosen, and a thought about them half written.
  if (Demo.place === "tv") { tab.go("/repos/ada/tidepool/blob/main/src/extremes.ts#L23-L25", { replace: true }); page$.sessionStorage.setItem("openhub:draft", JSON.stringify({ bodies: ["Three heights are enough to find it."], search: "", context: ":", partSources: [0] })); }
  first = await page(tab.now());
  createRoot(document.getElementById("root")!).render(<App />);
  Demo.ready();
})();
