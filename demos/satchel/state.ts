/** What the window knows, and how clicks change it. Ported from satchel/app/state.blood. */
import type { Book, Clip } from "./store";
export type Msg = ["Nothing"] | ["Find", string] | ["Seek"] | ["Copy" | "Pin" | "Unpin" | "Delete" | "Reveal" | "Open" | "Show" | "ToastGone", number] | ["Back"] | ["Ask" | "ClearLane", string] | ["Undo"] | ["Pause", boolean] | ["More"];
export interface State { book: Book; query: string; limit: number; shown: number; revealed: number[]; open: number | null; full: string; asking: string; toast: string; undo: boolean; toasts: number; out: string[][] }
export const fresh = (book: Book): State => ({ book, query: "", limit: 60, shown: 0, revealed: [], open: null, full: "", asking: "", toast: "", undo: false, toasts: 0, out: [] });
export const UNDO_MS = 8000;
export interface Cmds { after: (ms: number, msg: Msg) => void; focus: () => void }
export const laneName = (device: string) => ({ iphone: "iPhone", mac: "MacBook", laptop: "This laptop" } as Record<string, string>)[device] ?? "Other";
/** The lanes on screen: three always, and one for other devices once it holds something. */
export const lanes = (s: State) => s.book.lanes.map((_, i) => i).filter((i) => s.book.lanes[i].device !== "other" || s.book.lanes[i].total > 0);
export const find = (s: State, id: number) => s.book.lanes.flatMap((l) => l.clips).find((c) => c.id === id);
export const shows = (s: State, c: Clip) => !c.secret || s.revealed.includes(c.id);
const say = (s: State, text: string, undo: boolean, cmds: Cmds) => { s.toast = text; s.undo = undo; s.toasts++; cmds.after(undo ? UNDO_MS : 1800, ["ToastGone", s.toasts]); };
export const on = (s: State, [what, arg]: Msg, cmds: Cmds) => {
  const id = arg as number;
  switch (what) {
    case "Find": s.query = arg as string; s.limit = 60; break;
    case "Seek": cmds.focus(); break;
    case "Copy": s.out.push(["copy", `${id}`]); say(s, "Copied", false, cmds); break;
    case "Pin": s.out.push(["pin", `${id}`]); break;
    case "Unpin": s.out.push(["unpin", `${id}`]); break;
    case "Delete": if (s.open === id) { s.open = null; s.full = ""; } s.out.push(["delete", `${id}`]); say(s, "Deleted", true, cmds); break;
    case "Reveal": s.revealed = s.revealed.includes(id) ? s.revealed.filter((x) => x !== id) : [...s.revealed, id]; break;
    case "Open": s.open = id; break;
    // Closes what's open, then stops asking, then clears the search.
    case "Back": if (s.open !== null) { s.open = null; s.full = ""; } else if (s.asking) s.asking = ""; else if (s.query) s.query = ""; break;
    case "Ask": s.asking = arg as string; break;
    case "ClearLane": s.asking = ""; s.out.push(["clear", arg as string]); say(s, `Cleared ${laneName(arg as string)}. Pinned clips are kept.`, true, cmds); break;
    case "Undo": s.toast = ""; s.undo = false; s.out.push(["undo"]); break;
    case "Pause": s.book.paused = arg as boolean; s.out.push([arg ? "pause" : "resume"]); break;
    case "More": s.limit += 100; break;
    case "Show": s.shown = id; break;
    case "ToastGone": if (id === s.toasts) { s.toast = ""; s.undo = false; }
  }
};
/** A link as its site and what follows, so a long one is cut at the end and not mid-word. */
export const linkParts = (text: string): [string, string] | null => {
  const url = text.trim(); if (url.includes("\n")) return null;
  const bare = /^https?:\/\//.test(url) ? url.replace(/^https?:\/\//, "") : ""; if (!bare) return null;
  const cut = bare.indexOf("/") < 0 ? bare.length : bare.indexOf("/"), rest = bare.slice(cut);
  return [bare.slice(0, cut), rest === "/" ? "" : rest];
};
export const sizeText = (c: Clip) => { const chars = c.chars === 1 ? "1 character" : `${c.chars} characters`; return c.lines > 1 ? `${c.lines} lines, ${chars}` : chars; };
export const emptyText = (device: string, searching: boolean) => searching ? "No match here" : ({ iphone: "Copies from your iPhone appear here while it’s connected to this laptop.", mac: "Copies from your MacBook appear here while both computers are online.", laptop: "Copy something and it appears here." } as Record<string, string>)[device] ?? "";
