/** The recorder's own rules and its history, ported from satchel/recorder/satchel.py. SQLite is an array here. */
export const KEEP = 5000, UNDO_SECONDS = 30, PREVIEW_CHARS = 260;
export const DEVICES = ["iphone", "mac", "laptop", "other"] as const;
export type Kind = "text" | "link" | "email" | "color" | "number" | "code";
export interface Clip { id: number; device: string; kind: Kind; secret: boolean; pinned: boolean; current: boolean; ago: string; preview: string; more: boolean; chars: number; lines: number }
export interface Lane { device: string; total: number; clips: Clip[] }
export interface Book { rev: number; paused: boolean; recording: boolean; lanes: Lane[] }
interface Row { id: number; device: string; text: string; kind: Kind; secret: boolean; pinned: boolean; copies: number; last: number; deleted: number | null }

// ---------- what a clip is ----------
const URL = /^(https?:\/\/|www\.)\S+$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const PHONE = /^\+?[\d][\d\s().-]{6,18}\d$/;
const CODE_LINE = /(^\s*(def|class|import|from|fn|func|let|const|var|return|if|for|while|public|private|sudo|git|npm|cd|curl)\b)|[{};]\s*$|=>|->|<\/\w+>|^\s*[$#]\s/gm;
const SECRET_PREFIX = /^(sk-|sk_|pk_|rk_|ghp_|gho_|ghs_|github_pat_|glpat-|xox[abprs]-|AKIA|AIza|eyJ[\w-]+\.)|^-----BEGIN [A-Z ]*PRIVATE KEY-----/;
export const kindOf = (text: string): Kind => {
  const t = text.trim();
  if (URL.test(t)) return "link";
  if (EMAIL.test(t)) return "email";
  if (COLOR.test(t)) return "color";
  if (PHONE.test(t) && (t.match(/\d/g) ?? []).length >= 7) return "number";
  if ((t.match(CODE_LINE) ?? []).length >= (t.includes("\n") ? 2 : 1)) return "code";
  return "text";
};
/** Guess whether this is a password, key or one-time code. Only affects masking. */
export const looksSecret = (text: string) => {
  const t = text.trim();
  if (SECRET_PREFIX.test(t)) return true;
  if (/^\d{4,8}$/.test(t)) return true;
  if (t.length < 8 || t.length > 128 || /\s/.test(t)) return false;
  if (URL.test(t) || EMAIL.test(t) || COLOR.test(t) || /^[~./]/.test(t) || (t.includes("/") && t.includes("."))) return false;
  const lower = /[a-z]/.test(t), upper = /[A-Z]/.test(t), digit = /\d/.test(t), symbol = /[^\p{L}\p{N}_.-]/u.test(t);
  return [lower, upper, digit, symbol].filter(Boolean).length >= 3 && (digit || symbol);
};

// ---------- what the window gets ----------
const pad = (n: number) => String(n).padStart(2, "0");
export const ago = (last: number, now: number) => {
  const s = Math.max(0, Math.floor(now - last)), then = new Date(last * 1000), today = new Date(now * 1000), at = `${pad(then.getHours())}:${pad(then.getMinutes())}`;
  if (s < 60) return "Just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (then.toDateString() === today.toDateString()) return at;
  if (s < 6 * 86400) return `${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][then.getDay()]} ${at}`;
  return `${then.getDate()} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][then.getMonth()]}`;
};
export const preview = (text: string) => {
  const lines = text.replace(/^\n+|\n+$/g, "").split(/\r?\n/).map((l) => l.replace(/\t/g, "    ").trimEnd()).filter((l) => l.trim());
  const indent = lines.length ? Math.min(...lines.map((l) => l.length - l.trimStart().length)) : 0;
  const out = lines.slice(0, 4).map((l) => l.slice(indent)).join("\n");
  return out.slice(0, PREVIEW_CHARS).trimEnd() + (lines.length > 4 || out.length > PREVIEW_CHARS ? "…" : "");
};

export class Store {
  rows: Row[] = []; last = 0; rev = 1; paused = false; current = ""; restored = { text: "", at: 0 };
  now = () => Date.now() / 1000;
  /** Erase clips whose undo window has passed. */
  purge() { const before = this.rows.length; this.rows = this.rows.filter((r) => r.deleted === null || r.deleted >= this.now() - UNDO_SECONDS); return before !== this.rows.length; }
  /** Store one copy. The same text on the same device moves to the top instead of repeating. */
  add(device: string, text: string, now = this.now()) {
    const was = this.rows.find((r) => r.device === device && r.text === text);
    if (was) { was.last = now; was.deleted = null; was.copies++; }
    else this.rows.push({ id: ++this.last, device, text, kind: kindOf(text), secret: looksSecret(text), pinned: false, copies: 1, last: now, deleted: null });
    const extra = this.rows.filter((r) => r.device === device && !r.pinned).sort((a, b) => b.last - a.last || b.id - a.id).slice(KEEP);
    if (extra.length) this.rows = this.rows.filter((r) => !extra.includes(r));
    this.current = text; this.rev++;
  }
  /** What UClip reports when something is copied anywhere. */
  handle(device: string, text: string) {
    if (!text.trim() || this.paused) return false;
    if (this.restored.text === text && this.now() - this.restored.at < 15) return false; // we put this back on the clipboard ourselves; it keeps its own lane
    this.add(device, text); return true;
  }
  snapshot(query = "", limit = 60): Book {
    const now = this.now(), q = query.trim().toLowerCase();
    // A masked clip never matches a search, or typing would reveal what it holds.
    const match = (r: Row) => r.deleted === null && (q === "" || (!r.secret && r.text.toLowerCase().includes(q)));
    return { rev: this.rev, paused: this.paused, recording: true, lanes: DEVICES.map((device) => {
      const hits = this.rows.filter((r) => r.device === device && match(r)).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.last - a.last || b.id - a.id);
      return { device, total: hits.length, clips: hits.slice(0, limit).map((r) => { const short = preview(r.text); return { id: r.id, device, kind: r.kind, secret: r.secret, pinned: r.pinned, current: r.text === this.current, ago: ago(r.last, now), preview: short, more: short.endsWith("…") && !r.text.trimEnd().endsWith("…"), chars: [...r.text].length, lines: r.text.replace(/^\n+|\n+$/g, "").split("\n").length }; }) };
    }) };
  }
  /** The `satchel` command, as the window calls it. */
  run([cmd, arg]: string[]) {
    const row = this.rows.find((r) => r.id === Number(arg) && r.deleted === null);
    if (cmd === "copy") { if (!row) return false; this.restored = { text: row.text, at: this.now() }; this.current = row.text; this.rev++; return true; }
    this.purge();
    if (cmd === "pin" || cmd === "unpin") { if (!row) return false; row.pinned = cmd === "pin"; }
    else if (cmd === "delete") { if (!row) return false; row.deleted = this.now(); }
    else if (cmd === "clear") { const at = this.now(); for (const r of this.rows) if (r.device === arg && !r.pinned && r.deleted === null) r.deleted = at; }
    else if (cmd === "undo") { const at = Math.max(...this.rows.map((r) => r.deleted ?? -1)); for (const r of this.rows) if (r.deleted === at) r.deleted = null; }
    else this.paused = cmd === "pause";
    this.rev++; return true;
  }
  show(id: number) { return this.rows.find((r) => r.id === id && r.deleted === null)?.text ?? "This clip is gone."; }
}
