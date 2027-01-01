import { useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import ArenaPage from "./arena";
import { usePathname } from "./next";
import { PROVIDER_CATALOG } from "./players";
import { AppShell } from "./project/web/app-shell";
import BattleViewerPage from "./project/web/battle-page";
import { MatchDesk } from "./project/web/match-desk";
import PlayPage from "./project/web/play-page";
import { api, newMatch, store, useQuery } from "./server";

declare const Demo: { ready: () => void };

/** Who sits across the board. The app waits for a friend to join; here a stand-in takes the seat. */
function Rival() {
  const [rival, setRival] = useState(store.rival);
  return <section className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-5">
    <h2 className="mb-4 text-sm font-medium text-zinc-400">Opponent</h2>
    <div className="grid grid-cols-3 gap-2">
      {PROVIDER_CATALOG.map((one) => <button aria-pressed={rival === one.id} className={`rounded-lg border p-3 text-left transition-all duration-200 ${rival === one.id ? "border-emerald-500/40 bg-emerald-500/10" : "border-white/[0.06] bg-white/[0.02] hover:border-white/[0.12] hover:bg-white/[0.04]"}`} key={one.id} onClick={() => { store.rival = one.id; setRival(one.id); }} type="button">
        <p className={`text-sm font-medium ${rival === one.id ? "text-emerald-400" : "text-zinc-200"}`}>{one.name} stand&#8209;in</p>
        <p className="mt-0.5 text-xs text-zinc-500">{one.description}</p>
      </button>)}
    </div>
  </section>;
}
function Match() {
  const match = useQuery(api.matches.getMatch, { authToken: "visitor" }) as { matchId: string; updatedAt: number };
  return <MatchDesk initialSide="white" key={match.matchId} matchId={match.matchId} />;
}
function Pages() {
  const path = usePathname();
  const [name, page]: [string, ReactNode] = path === "/play" ? ["play", <><Rival /><PlayPage /></>] : path === "/arena" ? ["arena", <ArenaPage />] : path.startsWith("/arena/") ? ["battle", <BattleViewerPage key={path} />] : ["match", <Match />];
  return <div data-page={name} key={name}>{page}</div>;
}
// One move into a well-known opening: Black has offered a pawn, and in anti-chess it has to be taken.
newMatch("antiChess", { whiteMs: 600000, blackMs: 600000, incrementMs: 0 }, ["e2e3", "b7b5"]);
createRoot(document.getElementById("root")!).render(<AppShell><Pages /></AppShell>);
requestAnimationFrame(() => requestAnimationFrame(() => Demo.ready()));
