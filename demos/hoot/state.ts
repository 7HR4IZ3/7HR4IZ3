/** What Hoot knows, and how the bridge's events and the user's clicks change it. Ported line by line from hoot/app/state.blood. */
export interface File { id: number; name: string; folder: string; size: number }
export interface Event { event: string; id?: string; name?: string; title?: string; text?: string; count?: number; done?: number; total?: number; rate?: number; seconds?: number; on?: boolean; incoming?: boolean; device?: string; files?: File[] }
export type Phase = "Asking" | "Waiting" | "Moving" | "Done" | "Declined" | "Failed";
export interface Transfer { id: string; device: string; peer: string; title: string; count: number; done: number; total: number; rate: number; left: number; phase: Phase; incoming: boolean; text: string }
export type Radio = "Off" | "Starting" | "Up" | "Failed";
export type Msg = ["Focus", boolean] | ["Visible", number] | ["Pick"] | ["Sheet", boolean] | ["Open", number] | ["Remove", number] | ["Leave"] | ["SendTo", string] | ["Accept", string] | ["Decline", string] | ["Cancel", string] | ["Dismiss", string] | ["Folder"] | ["Nothing"];
export type Cmd = { cmd: string; seconds?: number; file?: number; device?: string; id?: string; accept?: boolean };
export interface State { radio: Radio; on: boolean; left: number; choice: number; name: string; trouble: string; notice: string; devices: { id: string; name: string }[]; files: File[]; transfers: Transfer[]; sending: boolean; sheet: boolean; focused: boolean; lost: boolean; out: Cmd[] }
export const fresh = (): State => ({ radio: "Starting", on: false, left: 0, choice: 1, name: "", trouble: "", notice: "", devices: [], files: [], transfers: [], sending: false, sheet: false, focused: true, lost: false, out: [] });

export const CHOICES = ["Off", "10 min", "1 hour", "Always"];
export const SECONDS = [0, 600, 3600, 0];
export const ASK_SECONDS = 15;

export const busy = (t: Transfer) => t.phase === "Asking" || t.phase === "Waiting" || t.phase === "Moving";
export const level = (t: Transfer) => t.phase === "Asking" ? t.left / ASK_SECONDS : t.phase === "Moving" ? (t.total > 0 ? Math.min(1, Math.max(0, t.done / t.total)) : 0) : t.phase === "Waiting" ? 0 : 1;
export const bytes = (s: State) => s.files.reduce((n, f) => n + f.size, 0);
export const sentTo = (s: State, device: string) => s.transfers.find((t) => t.device === device);
/** How far everything that's moving is, from 0 to 1, or nothing when nothing is. */
export const overall = (s: State): number | null => {
  let done = 0, total = 0;
  for (const t of s.transfers) if (t.phase === "Moving" && t.total > 0) { done += Math.min(t.done, t.total); total += t.total; }
  return total === 0 ? null : done / total;
};
const drop = (s: State, id: string) => { const i = s.transfers.findIndex((t) => t.id === id); if (i >= 0) s.transfers.splice(i, 1); };

/** Brings the transfer an event is about up to date, adding it when it's new. */
const track = (s: State, e: Event, phase: Phase) => {
  let t = s.transfers.find((one) => one.id === e.id);
  if (!t) {
    // A new try takes the place of how the last one to that device ended.
    if (!e.incoming) s.transfers = s.transfers.filter((one) => one.device !== e.device);
    t = { id: e.id!, device: e.device ?? "", incoming: !!e.incoming, peer: "", title: "", count: 0, done: 0, total: 0, rate: 0, left: 0, phase: "Waiting", text: "" };
    s.transfers.push(t);
  }
  t.peer = e.name ?? ""; t.title = e.title ?? ""; t.count = e.count ?? 0; t.total = e.total ?? 0; t.left = e.seconds ?? 0; t.text = e.text ?? ""; t.phase = phase;
  // The first word of progress has no numbers yet.
  t.done = Math.max(e.done ?? 0, phase === "Moving" ? t.done : 0);
  if (e.rate) t.rate = e.rate;
};

export const apply = (s: State, e: Event) => {
  switch (e.event) {
    case "hello": s.name = e.name!; break;
    case "radio":
      s.radio = e.title === "up" ? "Up" : e.title === "starting" ? "Starting" : e.title === "failed" ? "Failed" : "Off";
      if (s.radio === "Failed") { s.trouble = e.text ?? ""; s.on = false; s.choice = 0; }
      break;
    case "visible": s.on = !!e.on; s.left = e.seconds ?? 0; if (!e.on && s.radio === "Up") s.choice = 0; break;
    case "files":
      s.files = (e.files ?? []).slice(); s.notice = "";
      if (s.files.length === 0) { s.sending = false; s.sheet = false; } else s.sending = true;
      break;
    case "device": {
      const at = s.devices.findIndex((d) => d.id === e.id);
      if (at >= 0) { if (e.on) s.devices[at].name = e.name!; else s.devices.splice(at, 1); } else if (e.on) s.devices.push({ id: e.id!, name: e.name! });
      break;
    }
    case "asking": track(s, e, "Asking"); break;
    case "waiting": track(s, e, "Waiting"); break;
    case "progress": track(s, e, "Moving"); break;
    case "done": track(s, e, "Done"); break;
    case "declined": track(s, e, "Declined"); break;
    case "failed": track(s, e, "Failed"); break;
    case "withdrawn": case "cancelled": drop(s, e.id!); break;
    case "notice": s.notice = e.text ?? "";
  }
};

const answer = (s: State, id: string, yes: boolean) => {
  const i = s.transfers.findIndex((t) => t.id === id && t.phase === "Asking");
  if (i < 0) return;
  s.out.push({ cmd: "answer", id, accept: yes });
  if (yes) s.transfers[i].phase = "Moving"; else s.transfers.splice(i, 1);
};
export const on = (s: State, [what, arg]: Msg) => {
  switch (what) {
    case "Focus": s.focused = arg as boolean; break;
    case "Visible": {
      const i = arg as number; s.choice = i; s.notice = "";
      if (i === 0) s.out.push({ cmd: "hide" });
      else { if (s.radio === "Failed" || s.radio === "Off") s.radio = "Starting"; s.out.push({ cmd: "visible", seconds: SECONDS[i] }); }
      break;
    }
    case "Pick": s.notice = ""; s.out.push({ cmd: "pick" }); break;
    case "Sheet": s.sheet = (arg as boolean) && s.files.length > 0; break;
    case "Open": s.out.push({ cmd: "open", file: arg as number }); break;
    // Gone at once; the bridge's list follows.
    case "Remove": s.files = s.files.filter((f) => f.id !== arg); s.out.push({ cmd: "remove", file: arg as number }); break;
    case "Leave":
      s.files = []; s.sending = false; s.sheet = false; s.notice = "";
      // What was sent has been seen on the devices; what's still going moves to the list.
      s.transfers = s.transfers.filter((t) => t.incoming || busy(t));
      s.out.push({ cmd: "clear" });
      break;
    case "SendTo": s.notice = ""; s.out.push({ cmd: "send", device: arg as string }); break;
    case "Accept": answer(s, arg as string, true); break;
    case "Decline": answer(s, arg as string, false); break;
    case "Cancel": s.out.push({ cmd: "cancel", id: arg as string }); break;
    case "Dismiss": drop(s, arg as string); break;
    case "Folder": s.out.push({ cmd: "open_folder" });
  }
};
/** Whether something on screen moves by itself. */
export const moving = (s: State) => !s.lost && (s.transfers.some((t) => t.phase === "Waiting" || (t.phase === "Moving" && t.total === 0)) || (s.focused && !s.sheet && (s.on || s.sending || s.radio === "Starting")));

// --- Words
/** `12.4 MB`, as phones count: in thousands. */
export const sizeText = (n: number) => {
  if (n < 1000) return n === 1 ? "1 byte" : `${n} bytes`;
  const units = ["KB", "MB", "GB", "TB"]; let unit = 1000, i = 0;
  while (i < 3 && n >= unit * 1000) { unit *= 1000; i++; }
  const tenths = Math.floor(n / (unit / 10)), whole = Math.floor(tenths / 10);
  return whole >= 100 || i === 0 ? `${whole} ${units[i]}` : `${whole}.${tenths % 10} ${units[i]}`;
};
const pad2 = (n: number) => n < 10 ? `0${n}` : `${n}`;
const div = (a: number, b: number) => Math.floor(a / b);
export const clockText = (s: number) => s >= 3600 ? `${div(s, 3600)}:${pad2(div(s, 60) % 60)}:${pad2(s % 60)}` : `${div(s, 60)}:${pad2(s % 60)}`;
export const leftText = (b: number, rate: number) => { if (!rate) return ""; const s = div(b, rate) + 1; return s < 60 ? `${s} s left` : `${div(s + 30, 60)} min left`; };
export const filesText = (n: number) => n === 1 ? "1 file" : `${n} files`;
export const initials = (name: string) => { let out = "", n = 0, first = true; for (const c of name) { const gap = c === " " || c === "-" || c === "_"; if (first && !gap && n < 2) { out += c >= "a" && c <= "z" ? c.toUpperCase() : c; n++; } first = gap; } return out; };
/** A file's kind, from its name: `JPG`. At most 4 letters. */
export const ending = (name: string) => { const at = name.lastIndexOf("."); if (at < 1) return ""; const raw = name.slice(at + 1); return /^[a-z0-9]{1,4}$/i.test(raw) ? raw.toUpperCase() : ""; };
