import { useEffect, useState } from "react";
import { ChevronRight, Circle, Clapperboard, Crown, Flame, Gamepad2, Play, Swords } from "./icons";
import Link from "./next";
import { getProvider, PROVIDER_CATALOG, type AIProviderId } from "./players";
import { api, useAction, useMutation, useQuery } from "./server";
import { cn } from "./small";

/** packages/web/src/app/arena/page.tsx, without the parts that need a key: the settings, the key store and the queue. */
export default function ArenaPage() {
  const battles = useQuery(api.ai.getRecentBattles, { authToken: "visitor", limit: 6 }) as { _id: string; status: string; result?: string; whiteModel: string; blackModel: string }[];
  const createArenaBattle = useMutation(api.ai.createArenaBattle);
  const abortBattle = useMutation(api.ai.abortBattle);
  const processBattle = useAction(api.aiActions.processBattle);
  const [whiteProvider, setWhiteProvider] = useState<AIProviderId>("greedy");
  const [blackProvider, setBlackProvider] = useState<AIProviderId>("careful");
  const model = (id: AIProviderId) => getProvider(id)!.models[0];
  const start = async () => {
    for (const battle of battles) if (battle.status === "running") await abortBattle({ battleId: battle._id });
    const made = await createArenaBattle({ whiteProvider, whiteModel: model(whiteProvider), blackProvider, blackModel: model(blackProvider) });
    void processBattle({ battleId: made.battleId });
  };
  useEffect(() => { document.documentElement.dataset.glow = "arena"; return () => { delete document.documentElement.dataset.glow; }; }, []);
  return (
    <div className="relative mx-auto max-w-7xl px-4 py-10 arena">
      <header className="mb-12 text-center">
        <div className="relative mx-auto mb-6 inline-flex mark">
          <div className="absolute inset-0 animate-pulse blur-2xl bg-emerald-500/40" />
          <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-2xl shadow-emerald-500/30">
            <Swords className="h-12 w-12 text-black" />
          </div>
        </div>
        <h1 className="mb-3 bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-5xl font-black tracking-tight text-transparent">AI ARENA</h1>
      </header>
      <section className="mb-12">
        <div className="grid grid-cols-[1fr_auto_1fr] gap-6 items-center ring-side">
          <FighterCard color="white" label="White" model={model(whiteProvider)} onProviderChange={setWhiteProvider} provider={whiteProvider} />
          <div className="flex flex-col items-center gap-4">
            <button className="group relative flex items-center justify-center transition-all duration-300 cursor-pointer hover:scale-105 active:scale-95 rounded-full" onClick={start} type="button">
              <div className="absolute inset-0 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 opacity-60 blur-2xl transition-opacity group-hover:opacity-100 group-hover:blur-3xl" />
              <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-zinc-900 via-black to-zinc-900 border-2 border-emerald-500/50 shadow-2xl shadow-emerald-500/20">
                <div className="text-center">
                  <Play className="mx-auto h-10 w-10 text-emerald-400 fill-emerald-400/10" />
                  <span className="mt-1 block text-xs font-bold text-emerald-400 tracking-widest">BATTLE</span>
                </div>
              </div>
            </button>
          </div>
          <FighterCard color="black" label="Black" model={model(blackProvider)} onProviderChange={setBlackProvider} provider={blackProvider} />
        </div>
      </section>
      <section>
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.04] border border-white/[0.08]"><Clapperboard className="h-5 w-5 text-zinc-400" /></div>
          <h2 className="text-xl font-bold text-zinc-100">Recent Battles</h2>
        </div>
        {battles.length === 0 ? (
          <div className="flex flex-col items-center py-16 rounded-2xl border border-dashed border-white/[0.08] bg-white/[0.02] none-yet">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/[0.04]"><Gamepad2 className="h-8 w-8 text-zinc-600" /></div>
            <p className="text-lg text-zinc-500">No battles yet</p>
            <p className="text-sm text-zinc-500">Start your first battle above!</p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {battles.map((battle) => (
              <Link className="group relative overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 transition-all hover:border-emerald-500/30 hover:bg-white/[0.04]" href={`/arena/battle/${battle._id}`} key={battle._id}>
                <div className="relative flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={cn("flex h-11 w-11 items-center justify-center rounded-xl", battle.status === "completed" ? "bg-emerald-500/15" : battle.status === "running" ? "bg-blue-500/15" : battle.status === "aborted" ? "bg-amber-500/15" : "bg-zinc-800")}>
                      {battle.status === "completed" ? <Crown className="h-5 w-5 text-emerald-400" /> : battle.status === "running" ? <Flame className="h-5 w-5 text-blue-400 animate-pulse" /> : battle.status === "aborted" ? <Circle className="h-4 w-4 text-amber-400 fill-amber-400/20" /> : <Circle className="h-4 w-4 text-zinc-500" />}
                    </div>
                    <div>
                      <p className="font-semibold text-zinc-200 text-sm">{battle.whiteModel} <span className="text-zinc-500">vs</span> {battle.blackModel}</p>
                      <p className={cn("text-xs mt-0.5", battle.status === "completed" ? "text-emerald-400" : battle.status === "running" ? "text-blue-400" : battle.status === "aborted" ? "text-amber-400" : "text-zinc-500")}>{battle.result ?? battle.status}</p>
                    </div>
                  </div>
                  <span aria-hidden="true"><ChevronRight className="h-5 w-5 text-zinc-600 transition-transform group-hover:translate-x-1 group-hover:text-emerald-400" /></span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function FighterCard({ label, color, provider, model, onProviderChange }: { label: string; color: "white" | "black"; provider: AIProviderId; model: string; onProviderChange: (id: AIProviderId) => void }) {
  const isWhite = color === "white";
  return (
    <div className={cn("relative overflow-hidden rounded-2xl border transition-all duration-300", isWhite ? "border-white/[0.08] bg-gradient-to-br from-white/[0.06] to-transparent hover:border-white/[0.12]" : "border-white/[0.06] bg-gradient-to-br from-zinc-800/[0.3] to-transparent hover:border-white/[0.1]")}>
      <div className={cn("absolute top-0 left-0 right-0 h-px", isWhite ? "bg-gradient-to-r from-transparent via-white/20 to-transparent" : "bg-gradient-to-r from-transparent via-white/10 to-transparent")} />
      <div className="p-5 inner">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={cn("flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold", isWhite ? "bg-gradient-to-br from-zinc-100 to-zinc-300 text-zinc-900" : "bg-gradient-to-br from-zinc-700 to-zinc-900 text-zinc-100")}>{label[0]}</div>
            <div>
              <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500 side">{label}</span>
              <div className="flex items-center gap-2"><span className="font-semibold text-zinc-200 text-sm">{label} Agent</span></div>
            </div>
          </div>
        </div>
        <div className="mb-3 choose">
          <span className="mb-2 block text-[10px] font-medium uppercase tracking-wider text-zinc-500">Provider</span>
          <div aria-label={`${label} provider`} className="grid grid-cols-3 gap-1.5" role="group">
            {PROVIDER_CATALOG.map((one) => (
              <button aria-pressed={provider === one.id} className={cn("flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs transition-all", provider === one.id ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" : "border-white/[0.06] text-zinc-400 hover:border-white/[0.12] hover:bg-white/[0.04]")} key={one.id} onClick={() => onProviderChange(one.id)} type="button">
                <img alt="" className="h-3 w-3 rounded" height={12} src={one.iconUrl} width={12} />
                <span className="truncate">{one.name}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="model">
          <span className="mb-2 block text-[10px] font-medium uppercase tracking-wider text-zinc-500">Model</span>
          <div className="flex flex-wrap gap-1 rounded-lg border border-white/[0.04] bg-black/30 p-1.5"><span className="truncate rounded-md px-2 py-1 text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">{model}</span></div>
        </div>
      </div>
    </div>
  );
}
