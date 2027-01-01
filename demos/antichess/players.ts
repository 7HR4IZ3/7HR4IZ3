import type { ChessBoard, ChessColor, GameState, MoveInput, PieceType } from "./project/shared/schemas";
import { getLegalMoves } from "./project/engine/engine/legality";
import { isKingInCheck } from "./project/engine/engine/variants/classic-state";
import { moveInputToUci } from "./project/server/orchestration";

/**
 * In the project, a move comes from an AI model: it is asked for a short reason and one legal move.
 * Here three small local players answer in the same form. They are stand-ins, and choose in plainly different ways.
 */
export type AIProviderId = "greedy" | "careful" | "random";
const mark = (colour: string, path: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${colour}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`)}`;
export const PROVIDER_CATALOG = [
  { id: "greedy" as const, name: "Greedy", color: "#fbbf24", description: "Takes what it can now", models: ["greedy stand\u2011in"], iconUrl: mark("#fbbf24", "M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4") },
  { id: "careful" as const, name: "Careful", color: "#34d399", description: "Checks every reply first", models: ["careful stand\u2011in"], iconUrl: mark("#34d399", "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1zM9 12l2 2 4-4") },
  { id: "random" as const, name: "Random", color: "#a78bfa", description: "Plays any legal move", models: ["random stand\u2011in"], iconUrl: mark("#a78bfa", "m18 14 4 4-4 4M18 2l4 4-4 4M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22M2 6h1.972a4 4 0 0 1 3.6 2.2M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45") },
];
export const getProvider = (id: AIProviderId) => PROVIDER_CATALOG.find((one) => one.id === id);

const worth: Record<PieceType, number> = { pawn: 1, knight: 3, bishop: 3, rook: 5, queen: 9, king: 0 };
const other = (colour: ChessColor): ChessColor => (colour === "white" ? "black" : "white");
const after = (board: ChessBoard, { from, to }: MoveInput) => { const next = board.map((row) => row.slice()); next[to.rank][to.file] = next[from.rank][from.file]; next[from.rank][from.file] = null; return next; };
/** How a position counts for one side. In anti-chess the fewer pieces you own, the better. */
function count(state: GameState, board: ChessBoard, me: ChessColor) {
  let sum = 0; const wants = state.variant === "antiChess" ? -1 : 1;
  for (const row of board) for (const piece of row) if (piece) { const value = state.variant === "antiChess" && piece.type === "king" ? 3 : worth[piece.type]; sum += (piece.color === me ? value : -value) * wants; }
  return sum;
}
/** A small pull forward and to the middle, so equal moves still go somewhere. */
const pull = (state: GameState, { from, to }: MoveInput, me: ChessColor) => {
  const piece = state.board[from.rank][from.file]; const last = state.moveHistory.at(-2);
  const back = last && last.from.file === to.file && last.from.rank === to.rank ? -0.6 : 0;
  const middle = (3.5 - Math.abs(to.file - 3.5) + 3.5 - Math.abs(to.rank - 3.5)) - (3.5 - Math.abs(from.file - 3.5) + 3.5 - Math.abs(from.rank - 3.5));
  return back + middle * (piece?.type === "king" ? -0.04 : 0.05) + (piece?.type === "pawn" ? 0.03 * (to.rank - from.rank) * (me === "white" ? 1 : -1) : 0) + Math.random() * 0.12;
};
const best = <T,>(list: T[], score: (one: T) => number) => { let top = list[0]; let most = -Infinity; for (const one of list) { const value = score(one); if (value > most) { most = value; top = one; } } return [top, most] as const; };

export function answer(id: string, state: GameState): string {
  const me = state.currentPlayer; const moves = getLegalMoves(state, me); const anti = state.variant === "antiChess";
  const taken = (move: MoveInput) => state.board[move.to.rank][move.to.file];
  const forced = anti && moves.some(taken);
  if (id === "random") { const move = moves[Math.floor(Math.random() * moves.length)]; return `${moves.length === 1 ? "Only one legal move" : `One of ${moves.length}, picked blind`}. ${moveInputToUci(move)}`; }
  if (id === "greedy") {
    const [move] = best(moves, (one) => { const board = after(state.board, one); return count(state, board, me) + (!anti && isKingInCheck(board, other(me)) ? 0.5 : 0) + pull(state, one, me); });
    const prize = taken(move);
    return `${prize ? (anti ? `Has to take, so takes the ${prize.type}` : `Takes the ${prize.type} at once`) : !anti && isKingInCheck(after(state.board, move), other(me)) ? "Nothing to take, so gives check" : "Nothing to take, steps forward"}. ${moveInputToUci(move)}`;
  }
  const now = count(state, state.board, me);
  const [move, worst] = best(moves, (one) => {
    const board = after(state.board, one); const next = { ...state, board, currentPlayer: other(me), gameStatus: "playing" as const };
    const replies = getLegalMoves(next, other(me));
    if (!replies.length) return anti || !isKingInCheck(board, other(me)) ? -50 : 100;
    return Math.min(...replies.map((reply) => count(state, after(board, reply), me))) + pull(state, one, me);
  });
  const change = Math.round(worst - now); const prize = taken(move);
  return `${worst > 90 ? "No reply is left" : forced ? (moves.length === 1 ? "Only one capture is legal" : `Weighs ${moves.length} captures, keeps the best`) : change > 0 ? (anti ? `Gets rid of ${change} by force` : `Wins ${change} against any reply`) : change === 0 ? (prize ? `Trades the ${prize.type} evenly` : "Loses nothing to any reply") : `Every move costs, this costs ${-change}`}. ${moveInputToUci(move)}`;
}
