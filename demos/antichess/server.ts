import { useSyncExternalStore } from "react";
import { createInitialGameState, getLegalMoves, getVisibleGameStateForColor, transitionGameState } from "./project/engine/index";
import { extractUciMoveFromText, moveInputToUci, uciToMoveInput } from "./project/server/orchestration";
import type { ChessColor, ClockState, GameState, GameVariant, MoveInput } from "./project/shared/schemas";
import { answer, type AIProviderId } from "./players";
import { hints } from "./board";
import { road } from "./next";

declare const Demo: { after: (ms: number, fn: () => void) => () => void; on: (what: string, fn: () => void) => void; did: (mood?: string) => void };

/** Convex's place: matches and battles kept in memory, changed only through the project's own engine. */
export type Id<T extends string> = string & { table?: T };
type Match = { matchId: string; state: GameState; rival: AIProviderId; drawOfferedBy?: ChessColor; clockStartedAt?: number; updatedAt: number };
type Turn = { _id: string; sequence: number; actorColor: ChessColor; provider: string; model: string; responseText: string; selectedMoveUci?: string; accepted: boolean; rejectionReason?: string; createdAt: number };
type Battle = { _id: string; whiteProvider: string; whiteModel: string; blackProvider: string; blackModel: string; variant: GameVariant; status: "queued" | "running" | "completed" | "aborted"; result?: string };
export const store = { match: null as unknown as Match, rival: "careful" as AIProviderId, battles: [] as { battle: Battle; turns: Turn[] }[] };
let version = 0; let count = 0; const ears = new Set<() => void>(); const held = new Map<string, { at: number; value: unknown }>();
const changed = () => { version += 1; for (const ear of ears) ear(); };
const live = (state: GameState) => state.gameStatus === "playing" || state.gameStatus === "check";
const other = (colour: ChessColor): ChessColor => (colour === "white" ? "black" : "white");
const ask = (state: GameState, action: unknown) => { const result = transitionGameState(state, action); if (!result.ok) throw new Error(result.error.message); return result.state; };
/** The clock as it stands now, as the project works it out. */
const ticking = (match: Match): GameState => { const { clocks } = match.state; if (!clocks || !match.clockStartedAt || !live(match.state)) return match.state; const side = match.state.currentPlayer === "white" ? "whiteMs" : "blackMs"; return { ...match.state, clocks: { ...clocks, [side]: Math.max(0, clocks[side] - (Date.now() - match.clockStartedAt)) } }; };

/* ---------- a match against a local player ---------- */
let call = () => {};
function play(match: Match, move: MoveInput) {
  const actorColor = match.state.currentPlayer; const at = Date.now();
  let state = ask(ticking(match), { type: "move.submit", actorColor, move, timestamp: at });
  if (state.clocks) { const side = actorColor === "white" ? "whiteMs" : "blackMs"; state = { ...state, clocks: { ...state.clocks, [side]: state.clocks[side] + state.clocks.incrementMs } }; }
  store.match = { ...match, state, clockStartedAt: live(state) ? at : undefined, drawOfferedBy: undefined, updatedAt: at + (count += 1) };
  ended(actorColor);
  changed();
  reply();
}
/** The crew hears how it ended: won, lost, or neither. */
function ended(mover: ChessColor) {
  const { state } = store.match; if (live(state) || state.gameStatus !== "checkmate") return;
  const anti = state.variant === "antiChess"; const whiteDone = !state.board.flat().some((piece) => piece?.color === "white") || !getLegalMoves({ ...state, gameStatus: "playing" }, "white").length;
  Demo.did((anti ? whiteDone : mover === "white") ? "wow" : "no");
}
function reply() {
  call(); const { match } = store; if (match.state.currentPlayer !== "black" || !live(match.state)) return;
  call = Demo.after(650 + Math.random() * 500, () => { const uci = extractUciMoveFromText(answer(match.rival, match.state)); const move = uci && uciToMoveInput(uci); if (move && store.match === match) play(match, move); });
}
export function newMatch(variant: GameVariant, clocks?: ClockState, opening: string[] = []) {
  call(); const matchId = opening.length ? "practice" : `${Date.now().toString(36)}`;
  let state = ask({ ...createInitialGameState({ id: `${matchId}-${Math.random()}`, variant }), clocks }, { type: "match.start", timestamp: Date.now() });
  for (const uci of opening) state = ask(state, { type: "move.submit", actorColor: state.currentPlayer, move: uciToMoveInput(uci), timestamp: Date.now() });
  store.match = { matchId, state, rival: store.rival, clockStartedAt: Date.now(), updatedAt: Date.now() + (count += 1) };
  changed(); return matchId;
}
/* Time stands still while nobody is looking. */
let asleep = 0; Demo.on("rest", () => { asleep = Date.now(); }); Demo.on("wake", () => { if (store.match.clockStartedAt) { store.match = { ...store.match, clockStartedAt: store.match.clockStartedAt + Date.now() - asleep }; changed(); } });

/* ---------- a battle between two of them: the loop in aiActions.ts, one move at a time ---------- */
const most = 120;
function run(id: string, state: GameState, done: () => void) {
  const row = () => store.battles.findIndex((one) => one.battle._id === id); const at = row();
  const { battle, turns } = store.battles[at]; if (battle.status !== "running") return done();
  const finish = (result: string) => { store.battles[row()] = { ...store.battles[row()], battle: { ...battle, status: "completed", result } }; changed(); Demo.did(result === "max_turns_reached" ? "yes" : "wow"); done(); };
  if (turns.length >= most) return finish("max_turns_reached");
  const white = state.currentPlayer === "white"; const provider = white ? battle.whiteProvider : battle.blackProvider;
  const legal = getLegalMoves(state).map(moveInputToUci); const responseText = answer(provider, state); const selectedMoveUci = extractUciMoveFromText(responseText) ?? undefined; const accepted = Boolean(selectedMoveUci && legal.includes(selectedMoveUci));
  const turn: Turn = { _id: `${id}-${turns.length}`, sequence: turns.length, actorColor: state.currentPlayer, provider, model: white ? battle.whiteModel : battle.blackModel, responseText, selectedMoveUci, accepted, rejectionReason: accepted ? undefined : "illegal_move", createdAt: Date.now() };
  const next = ask(state, { type: "move.submit", actorColor: state.currentPlayer, move: uciToMoveInput(selectedMoveUci!), timestamp: Date.now() });
  store.battles[at] = { battle, turns: [...turns, turn] }; changed();
  if (next.gameStatus === "checkmate") return finish(next.currentPlayer === "white" ? "black_wins" : "white_wins");
  if (next.gameStatus === "stalemate" || next.gameStatus === "draw") return finish("draw");
  Demo.after(800, () => run(id, next, done));
}

/* ---------- what the pages ask for ---------- */
const queries: Record<string, (args: { battleId?: string }) => unknown> = {
  getMatch: () => { const { match } = store; const state = ticking(match); return { matchId: match.matchId, role: "white", state: match.state.variant === "blindChess" && live(state) ? getVisibleGameStateForColor(state, "white") : state, players: { white: "You", black: `${match.rival} stand\u2011in` }, seatAvailability: { whiteOpen: false, blackOpen: false }, drawOfferedBy: match.drawOfferedBy, canAbort: false, updatedAt: match.updatedAt }; },
  getLegalMoves: () => { const { state } = store.match; const legalMoves = live(state) && state.currentPlayer === "white" ? getLegalMoves(state, "white") : []; hints.moves = new Set(legalMoves.map(moveInputToUci)); hints.must = state.variant === "antiChess" && legalMoves.some(({ to }) => state.board[to.rank][to.file]); return { legalMoves }; },
  getRecentBattles: () => store.battles.map((one) => one.battle).reverse().slice(0, 6),
  getBattleDetail: ({ battleId }) => store.battles.find((one) => one.battle._id === battleId) ?? null,
};
const end = (state: GameState) => { call(); store.match = { ...store.match, state, drawOfferedBy: undefined, clockStartedAt: undefined, updatedAt: Date.now() + (count += 1) }; changed(); };
const mutations: Record<string, (args: never) => Promise<unknown>> = {
  createMatch: async ({ variant, clocks }: { variant: GameVariant; clocks: ClockState }) => ({ matchId: newMatch(variant, clocks) }),
  submitMove: async ({ move }: { move: MoveInput }) => { const first = store.match.state.moveHistory.length < 3; play(store.match, move); if (first) Demo.did("yes"); },
  resign: async () => end(ask(store.match.state, { type: "match.resign", actorColor: "white", timestamp: Date.now() })),
  offerDraw: async () => {
    store.match = { ...store.match, drawOfferedBy: "white" }; changed(); const { matchId } = store.match;
    // Whoever is behind takes the draw.
    Demo.after(1100, () => { const { match } = store; if (match.matchId !== matchId || match.drawOfferedBy !== "white") return; const sum = match.state.board.flat().reduce((total, piece) => total + (piece ? (piece.color === "black" ? 1 : -1) : 0), 0) * (match.state.variant === "antiChess" ? -1 : 1); if (sum < 0) end({ ...match.state, gameStatus: "draw" }); else { store.match = { ...match, drawOfferedBy: undefined }; changed(); } });
  },
  createArenaBattle: async ({ whiteProvider, whiteModel, blackProvider, blackModel }: Battle) => { const _id = `battle${(count += 1)}`; store.battles.push({ battle: { _id, whiteProvider, whiteModel, blackProvider, blackModel, variant: "aiChess", status: "queued" }, turns: [] }); changed(); road.go(`/arena/battle/${_id}`); return { battleId: _id }; },
  abortBattle: async ({ battleId }: { battleId: string }) => { const at = store.battles.findIndex((one) => one.battle._id === battleId); store.battles[at] = { ...store.battles[at], battle: { ...store.battles[at].battle, status: "aborted", result: "aborted_by_creator" } }; changed(); },
  processBattle: ({ battleId }: { battleId: string }) => new Promise<void>((done) => { const at = store.battles.findIndex((one) => one.battle._id === battleId); store.battles[at] = { ...store.battles[at], battle: { ...store.battles[at].battle, status: "running" } }; changed(); Demo.after(500, () => run(battleId, ask(createInitialGameState({ id: battleId, variant: "aiChess" }), { type: "match.start", timestamp: Date.now() }), done)); }),
};
type Name = { readonly name: string };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const api: any = new Proxy({}, { get: () => new Proxy({}, { get: (_, name: string): Name => ({ name }) }) });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useQuery(ref: Name, args: unknown): any {
  const key = args === "skip" ? "skip" : `${ref.name}:${JSON.stringify(args)}`;
  return useSyncExternalStore((ear) => { ears.add(ear); return () => ears.delete(ear); }, () => { if (key === "skip" || !queries[ref.name]) return undefined; const was = held.get(key); if (was?.at === version) return was.value; const value = queries[ref.name](args as never); held.set(key, { at: version, value }); return value; });
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const useMutation = (ref: Name): any => mutations[ref.name];
export const useAction = useMutation;
