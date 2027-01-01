import { Bridge } from "./bridge";
import { Demo } from "./demo";
import { AMBER, blink, chase, CORAL, device, dial, GLYPH, hue, MINT, mix, MOON, NIGHT, owl, shapeOf, waves } from "./look";
import { photo } from "./pictures";
import { apply, busy, bytes, CHOICES, clockText, ending, filesText, fresh, initials, leftText, level, type Msg, moving, on, overall, sentTo, sizeText, type File, type Transfer } from "./state";
import { draw, h, type V } from "./view";

const s = fresh();
const $ = (id: string) => document.getElementById(id)!;
const desk = $("desk"), win = $("hoot"), phone = $("phone"), shelf = $("shelf");
const big = Demo.place === "page";

// --- Type
const ruler = document.createElement("canvas").getContext("2d")!;
const FACE = { text: "400", medium: "500", semi: "600", display: "600" };
const width = (text: string, size: number, face: keyof typeof FACE) => { ruler.font = `${FACE[face]} ${size}px ${face === "display" ? '"Inter Display"' : "Inter"}`; (ruler as any).fontKerning = "normal"; return ruler.measureText(text).width; };
/** Text cut to fit: at the end, or in the middle to keep a file's ending. */
const fit = (text: string, size: number, face: keyof typeof FACE, room: number, middle: boolean) => {
  if (width(text, size, face) <= room) return text;
  const all = [...text]; let keep = all.length;
  while (keep > 3) { keep--; const tail = middle ? Math.min(Math.floor(keep / 2), 9) : 0; const short = all.slice(0, keep - tail).join("") + "…" + (tail ? all.slice(-tail).join("") : ""); if (width(short, size, face) <= room) return short; }
  return "…";
};

// --- Springs, as Blood's: a length in seconds and a bounce
class Spring {
  v = 0; constructor(public x: number, private seconds: number, private bounce = 0) {}
  to(goal: number, dt: number) {
    if (Demo.still) { this.x = goal; this.v = 0; return this.x; }
    const w = 2 * Math.PI / this.seconds, z = 1 - this.bounce;
    for (let left = Math.min(dt, 0.05); left > 0; left -= 0.004) { const d = Math.min(left, 0.004); this.v += (w * w * (goal - this.x) - 2 * z * w * this.v) * d; this.x += this.v * d; }
    if (Math.abs(goal - this.x) < 0.0005 && Math.abs(this.v) < 0.005) { this.x = goal; this.v = 0; }
    return this.x;
  }
}
const springs = new Map<string, Spring>();
const spring = (key: string, goal: number, seconds: number, dt: number) => { let one = springs.get(key); if (!one) springs.set(key, one = new Spring(key === "open" ? 0 : goal, seconds)); return one.to(goal, dt); };

// --- Drawn parts. Each canvas is painted again every frame that something moves.
type Paint = (c: CanvasRenderingContext2D, now: number, dt: number) => void;
const painted = new Map<HTMLCanvasElement, () => [number, Paint]>();
const paints = new Map<string, [number, Paint]>();
const canvas = (key: string, size: number, paint: Paint): V => { paints.set(key, [size, paint]); return h("canvas", { key, "aria-hidden": "true", style: `width:${size}px;height:${size}px`, ref: (el: HTMLCanvasElement) => painted.set(el, () => paints.get(key)!) }); };
const paintAll = (now: number, dt: number) => {
  for (const [el, get] of painted) {
    if (!el.isConnected) { painted.delete(el); continue; }
    const [size, paint] = get(); const k = Math.min(3, devicePixelRatio || 1); const px = Math.round(size * k); const c = el.getContext("2d")!;
    if (el.width !== px) { el.width = px; el.height = px; }
    c.setTransform(px / size, 0, 0, px / size, 0, 0); c.clearRect(0, 0, size, size); paint(c, now, dt);
  }
};
let steady = 0, odd = false;

// --- The phone
interface Shot { name: string; size: number; scene: number; film?: string }
const shots: Shot[] = [
  { name: "IMG_2041.HEIC", size: 14_200_000, scene: 0 }, { name: "IMG_2042.HEIC", size: 11_700_000, scene: 1 }, { name: "IMG_2043.HEIC", size: 12_300_000, scene: 3 },
  { name: "IMG_2044.HEIC", size: 9_800_000, scene: 4 }, { name: "IMG_2045.HEIC", size: 8_600_000, scene: 2 }, { name: "IMG_2046.MOV", size: 186_000_000, scene: 5, film: "0:24" },
  { name: "IMG_2047.HEIC", size: 10_400_000, scene: 6 }, { name: "IMG_2048.HEIC", size: 7_900_000, scene: 7 }, { name: "IMG_2049.HEIC", size: 13_100_000, scene: 8 },
];
const picked = new Set([0, 1, 2]);
let share: { what: string; level: number } = { what: "none", level: 0 };
let turns = 0; let asked: { files: number; name: string; photo: boolean; total: number; phase: "ask" | "moving" | "done"; level: number; answer: (yes: boolean) => void; id: string } | null = null;
let touched = false;
const total = () => [...picked].reduce((n, i) => n + shots[i].size, 0);
const sendFromPhone = () => {
  if (!picked.size) return;
  const first = shots[Math.min(...picked)]; const mine = ++turns;
  bridge.offer("Jane’s iPhone", first.name, picked.size, total(), (what, lv) => { if (mine === turns) { share = { what, level: lv }; show(); } });
};

const phoneView = (): V[] => {
  const live = s.on; const going = share.what === "waiting" || share.what === "moving";
  const said = !live ? "" : share.what === "waiting" ? "Waiting…" : share.what === "moving" ? "Sending…" : share.what === "done" ? "Sent" : share.what === "declined" ? "Declined" : share.what === "failed" ? "Failed" : "";
  const ring = share.what === "done" ? 1 : share.what === "moving" ? Math.max(0.02, share.level) : 0;
  return [
    h("div", { key: "bar", class: "status" }, h("b", null, "9:41"), h("i", { class: "island" }), h("span", { html: `<svg viewBox="0 0 46 12"><path d="M1 8h2v3H1zM5 6h2v5H5zM9 3.500h2V11H9zM13 1h2v10h-2z"/><rect x="23.500" y="1.500" width="18" height="9" rx="2.800" fill="none" stroke="currentColor"/><rect x="25" y="3" width="13" height="6" rx="1.500"/><path d="M43 4.500v3c1.200-.4 1.200-2.600 0-3z"/></svg>` })),
    h("div", { key: "lib", class: "library" },
      h("h2", null, "Photos"),
      h("div", { class: "grid", role: "group", "aria-label": "Photos" }, shots.map((p, i) => h("button", { key: i, class: picked.has(i) ? "shot on" : "shot", "aria-pressed": picked.has(i) ? "true" : "false", "aria-label": `${p.film ? "Video" : "Photo"} ${p.name}`, onclick: () => { touch(); picked.has(i) ? picked.delete(i) : picked.add(i); if (!going) share = { what: "none", level: 0 }; show(); } },
        h("span", { class: "pic", html: pics[i] }), p.film && h("em", null, p.film), h("i", { class: "tick", html: `<svg viewBox="0 0 20 20"><path d="M5.500 10.200l3 3 6-6.400"/></svg>` }))))),
    h("div", { key: "share", class: "share" },
      h("div", { class: "what" }, h("b", null, picked.size === 1 ? "1 item" : `${picked.size} items`), h("span", null, sizeText(total()))),
      h("div", { class: "people" }, live
        ? h("button", { key: "me", class: `person ${share.what}`, disabled: !picked.size, "aria-label": "Send to my-laptop", onclick: () => { touch(); sendFromPhone(); } },
          h("span", { class: "ring", html: `<svg viewBox="0 0 72 72"><circle class="bed" cx="36" cy="36" r="33.500"/><circle class="run" cx="36" cy="36" r="33.500" pathLength="100" stroke-dasharray="${ring * 100} 100"/></svg>` }),
          h("span", { class: "face", html: `<svg viewBox="0 0 100 100">${device("Laptop")}</svg>` }),
          h("span", { class: "name" }, "my-laptop"), h("span", { class: "said" }, said))
        : h("p", { key: "no" }, "No one nearby"))),
    asked ? h("div", { key: "alert", class: `alert ${asked.phase}`, role: "group", "aria-label": "Request" },
      asked.phase === "ask"
        ? [h("h3", null, "my-laptop"), h("p", null, `would like to share ${asked.files === 1 ? asked.name : `${asked.files} files`}.`), asked.photo ? h("span", { class: "preview", html: pics[0] }) : h("span", { class: "preview doc" }, ending(asked.name) || "FILE"),
          h("div", { class: "pair" }, h("button", { onclick: () => { touch(); const one = asked!; asked = null; one.answer(false); Demo.did("no"); show(); } }, "Decline"), h("button", { class: "yes", onclick: () => { touch(); const one = asked!; asked = { ...one, phase: "moving" }; one.answer(true); show(); } }, "Accept"))]
        : [h("span", { class: "ring", html: `<svg viewBox="0 0 24 24"><circle class="bed" cx="12" cy="12" r="10"/><circle class="run" cx="12" cy="12" r="10" pathLength="100" stroke-dasharray="${asked.level * 100} 100"/>${asked.phase === "done" ? '<path d="M7.500 12.300l3 3 6-6.300"/>' : ""}</svg>` }), h("b", null, "my-laptop"), h("span", null, asked.phase === "done" ? "Received" : filesText(asked.files))]) : h("i", { key: "home", class: "home" }),
  ];
};
const pics = shots.map((p) => photo(p.scene));

// --- The bridge's other ends
const downloads: { name: string; size: number; pic?: string }[] = [];
let dialog: "pick" | "downloads" | null = null; const chosen = new Set<number>(); let said: { title: string; text: string } | null = null; let quiet = () => {};
const disk: (Omit<File, "id"> & { pic?: string })[] = [
  { name: "Beach at sunset, final edit.jpg", folder: "~/Pictures", size: 4_600_000, pic: photo(0) }, { name: "Invoice 2041.pdf", folder: "~/Documents", size: 920_000 },
  { name: "drums.wav", folder: "~/Music", size: 13_800_000 }, { name: "Makefile", folder: "~/Projects", size: 1_840 },
];
let second = false;
const bridge: Bridge = new Bridge((e) => { apply(s, e); later(); }, {
  pick: () => { dialog = "pick"; chosen.clear(); show(); win.querySelector<HTMLElement>(".dialog button")?.focus({ preventScroll: true }); },
  folder: () => { dialog = "downloads"; show(); },
  open: () => {},
  ask: (t, answer) => {
    if (t.peer.includes("Jane")) { asked = { files: t.count, name: t.title, photo: /\.jpe?g$/i.test(t.title), total: t.total, phase: "ask", level: 0, answer, id: t.id }; t.tell = (what, lv) => { if (asked?.id === t.id && what === "moving") { asked.level = lv; show(); } }; show(); }
    else Demo.after(t.peer === "iPad" ? 2600 : 1400, () => answer(true));
  },
  got: (t) => {
    if (!t.incoming) { if (asked?.id === t.id) { asked = { ...asked, phase: "done", level: 1 }; Demo.after(2400, () => { if (asked?.id === t.id) { asked = null; show(); } }); } Demo.did("wow"); return; }
    if (t.peer.includes("Jane")) for (const p of shots.slice(shots.findIndex((one) => one.name === t.title)).slice(0, t.count)) { if (!downloads.some((d) => d.name === p.name)) downloads.unshift({ name: p.name, size: p.size, pic: photo(p.scene) }); }
    else downloads.unshift({ name: t.title, size: t.total });
    said = { title: `Received from ${t.peer}`, text: t.title }; quiet(); quiet = Demo.after(4200, () => { said = null; show(); });
    Demo.did("yes");
  },
  gone: (t) => { if (asked?.id === t.id) { asked = null; } },
});
const act = (...msg: Msg) => {
  touch(); on(s, msg);
  const out = s.out; s.out = []; for (const c of out) bridge.do(c, (id) => s.devices.find((d) => d.id === id)?.name ?? "");
  if (msg[0] === "Decline") Demo.did("no");
  // Someone else turns up once the first is let in.
  if (msg[0] === "Accept" && !second) { second = true; Demo.after(1300, () => bridge.offer("MacBook Pro", "Keynote final.key", 3, 38_200_000)); }
  show();
};
const touch = () => { touched = true; };

// --- Hoot's window, ported from draw.blood
const press = (label: string, main: boolean, height: number, msg: Msg, name = label) => h("button", { class: main ? "press main" : "press", "aria-label": name === label ? undefined : name, style: `height:${height}px;font-size:${height > 40 ? 15 : 13.5}px`, onclick: () => act(...msg) }, label);
const icon = (key: string, kind: keyof typeof GLYPH, name: string, go: () => void) => h("button", { key, class: "icon", "aria-label": name, title: name, onclick: (e: MouseEvent) => { e.stopPropagation(); go(); }, html: `<svg viewBox="0 0 16 16"><path d="${GLYPH[kind]}"/></svg>` });

const badge = (key: string, name: string, size: number, t?: Transfer) => {
  const shape = shapeOf(name), inner = size * 0.8, ink = !t ? "" : t.phase === "Done" ? MINT : t.phase === "Declined" || t.phase === "Failed" ? CORAL : t.phase === "Asking" ? MOON : AMBER;
  const blind = !!t && (t.phase === "Waiting" || (t.phase === "Moving" && t.total === 0)), wide = Math.max(size * 0.045, 3), lv = t ? level(t) : 0;
  return h("span", { class: "badge", style: `width:${size}px;height:${size}px` },
    canvas(`ring-${key}`, size, (c, now, dt) => { const shown = spring(`level-${key}`, lv, 0.4, dt); if (t) blind ? chase(c, Demo.still ? 0 : now, size, wide, ink) : dial(c, size, wide, shown, ink); }),
    h("span", { class: "face", style: `width:${inner}px;height:${inner}px;background:${mix(hue(name), NIGHT, 0.1)};font-size:${inner * 0.36}px` }, shape === "Other" ? initials(name) : h("i", { html: `<svg viewBox="0 0 100 100" style="stroke-width:${Math.max(4.6, 180 / inner)}">${device(shape)}</svg>` })));
};
const what = (t: Transfer, room: number) => { if (t.count > 1 && room < 130) return filesText(t.count); if (t.count < 2) return fit(t.title, 13, "text", room, true); const more = ` and ${t.count - 1} more`; return fit(t.title, 13, "text", room - width(more, 13, "text"), true) + more; };
const NB = "\u00a0\u00a0·\u00a0\u00a0";
const detail = (t: Transfer, room: number) => {
  switch (t.phase) {
    case "Asking": { if (room < 190 && t.total > 0) return `${what(t, room)}\n${sizeText(t.total)}`; const size = t.total > 0 ? NB + sizeText(t.total) : ""; return what(t, room - width(size, 13, "text")) + size; }
    case "Waiting": return "Waiting for them to accept";
    case "Moving": { const far = t.total > 0 ? `${sizeText(Math.min(t.done, t.total))} of ${sizeText(t.total)}` : sizeText(t.done); const left = leftText(Math.max(0, t.total - t.done), t.rate); if (t.total === 0) return far; if (room < 150) return [`${Math.floor(level(t) * 100)}%`, left].filter(Boolean).join(NB); return [far + NB + left, far, left].find((one) => one && !one.endsWith(NB) && width(one, 13, "text") <= room) ?? far; }
    case "Done": return t.incoming ? what(t, room) : "Sent";
    case "Declined": return "Declined";
    default: return fit(t.text === "cancelled" ? "Cancelled" : `Failed: ${t.text}`, 13, "text", room, false);
  }
};
const ROW = 68, ASK_ROW = 116;
/** A small window has no room for what has already come while there are people to send to. */
const listed = (t: Transfer) => !s.sending || (t.incoming && (win.clientHeight >= 560 || busy(t)));
const entry = (t: Transfer, w: number) => {
  const slim = w < 260, room = w - 46 - 14 - (t.phase === "Asking" ? 0 : slim ? 46 : t.phase === "Moving" ? 96 : 76);
  return h("li", { key: t.id, class: "entry", style: `height:${t.phase === "Asking" ? ASK_ROW : ROW}px` },
    h("div", { class: "top" }, badge(t.id, t.peer, 46, t),
      h("span", { class: "words" }, h("b", null, fit(t.peer, 15, "semi", room, false)), h("span", { class: t.phase === "Declined" || t.phase === "Failed" ? "bad" : "" }, detail(t, room))),
      !slim && t.phase === "Moving" && t.total > 0 && h("b", { class: "pct" }, `${Math.floor(level(t) * 100)}%`),
      !slim && t.phase === "Done" && t.incoming && icon("folder", "Folder", "Open the folder", () => act("Folder")),
      (t.phase === "Waiting" || t.phase === "Moving") && icon("stop", "Cross", "Stop", () => act("Cancel", t.id)),
      !busy(t) && icon("hide", "Cross", "Take off the list", () => act("Dismiss", t.id))),
    t.phase === "Asking" && h("div", { class: "answer" }, press("Decline", false, 36, ["Decline", t.id]), press("Accept", true, 36, ["Accept", t.id])));
};
const heading = (): [string, string] => {
  if (s.sending) return ["Looking nearby", "On the iPhone, set AirDrop to Everyone for 10 Minutes and keep the screen on."];
  if (!s.on && s.choice > 0) return ["Waking up", "This takes a moment."];
  if (!s.on) return ["Hidden", "Nearby devices can't see this computer."];
  return ["Ready to receive", s.left > 0 ? `Visible to everyone nearby for ${clockText(s.left)}` : "Visible to everyone nearby"];
};
const abreast = (n: number) => n === 1 ? 1 : n === 2 || n === 4 ? 2 : 3;
const people = (w: number, height: number) => {
  const cell = Math.min(w / 3, 132), size = Math.min(84, cell - 20);
  return h("div", { key: "people", class: "crowd", style: `width:${w}px;max-height:${height}px;--cell:${cell}px;--per:${abreast(s.devices.length)}` }, s.devices.map((d) => {
    const t = sentTo(s, d.id);
    const [text, tone] = !t ? ["", ""] : t.phase === "Moving" ? [t.total > 0 ? `${Math.floor(level(t) * 100)}%` : "Sending", "amber"] : t.phase === "Done" ? ["Sent", "mint"] : t.phase === "Declined" ? ["Declined", "coral"] : t.phase === "Failed" ? ["Failed", "coral"] : ["Waiting", ""];
    return h("button", { key: d.id, class: "device", "aria-label": `${t && busy(t) ? "Stop sending to" : "Send to"} ${d.name}${text ? `, ${text}` : ""}`, onclick: () => act(...(t && busy(t) ? ["Cancel", t.id] : ["SendTo", d.id]) as Msg) },
      badge(d.id, d.name, size, t), h("span", { class: "name" }, fit(d.name, cell < 90 ? 11 : 13.5, "medium", cell - (cell < 90 ? 4 : 12), false)), h("span", { class: `said ${tone}` }, text || " "));
  }));
};
const tile = (name: string, pic?: string) => h("span", { class: "tile", ...(pic ? { html: pic } : {}) }, pic ? null : ending(name) || "FILE");
const filesBar = (w: number) => h("button", { key: "files", class: "files", "aria-label": "Show the files", style: `width:${w}px`, onclick: () => act("Sheet", true) }, tile(s.files[0].name),
  h("span", { class: "text" }, h("b", null, s.files.length === 1 ? fit(s.files[0].name, 14.5, "semi", w - 130, true) : filesText(s.files.length)), h("span", null, sizeText(bytes(s)))), h("i", { html: `<svg viewBox="0 0 16 16"><path d="${GLYPH.Up}"/></svg>` }));
const sheet = (vw: number, vh: number) => {
  const wide = Math.min(vw, 480), tall = Math.min(s.files.length * 60 + 158, vh * 0.8);
  return h("div", { key: "sheet", class: s.sheet ? "sheet up" : "sheet", onclick: (e: MouseEvent) => { if (e.target === e.currentTarget) act("Sheet", false); }, inert: !s.sheet },
    h("div", { class: "card", style: `width:${wide}px;height:${tall}px`, role: "dialog", "aria-label": "Files to send" },
      h("div", { class: "head" }, h("span", null, h("b", null, filesText(s.files.length)), h("span", null, sizeText(bytes(s)))), icon("close", "Cross", "Close", () => act("Sheet", false))),
      h("div", { class: "rows" }, s.files.map((f) => h("div", { key: f.id, class: "file" }, tile(f.name), h("span", { class: "text" }, h("b", null, fit(f.name, 14.5, "medium", wide - 152, true)), h("span", null, fit(sizeText(f.size) + NB + f.folder, 12.5, "text", wide - 152, false))), icon("remove", "Cross", `Remove ${f.name}`, () => act("Remove", f.id))))),
      h("div", { class: "pair" }, press("Add files", false, 48, ["Pick"]), press("Done", true, 48, ["Sheet", false]))));
};
/** The system's file picker, which Hoot opens, and the Downloads folder. */
const files = () => {
  const pick = dialog === "pick"; const shut = () => { touch(); dialog = null; show(); };
  const list = pick ? disk : downloads;
  return h("div", { key: "dialog", class: "veil", onclick: (e: MouseEvent) => { if (e.target === e.currentTarget) shut(); } }, h("div", { class: "dialog", role: "dialog", "aria-label": pick ? "Choose files to send" : "Downloads" },
    h("div", { class: "title" }, pick ? h("button", { key: "no", onclick: shut }, "Cancel") : h("i", { key: "gap" }), h("b", null, pick ? "Choose files to send" : "Downloads"), pick ? h("button", { key: "yes", class: "go", disabled: !chosen.size, onclick: () => { touch(); dialog = null; bridge.add([...chosen].sort().map((i) => disk[i])); Demo.after(0, show); show(); } }, "Select") : h("button", { key: "shut", "aria-label": "Close", class: "x", onclick: shut, html: `<svg viewBox="0 0 16 16"><path d="${GLYPH.Cross}"/></svg>` })),
    h("div", { class: "list" }, list.map((f, i) => h(pick ? "button" : "div", { key: f.name, class: chosen.has(i) && pick ? "line on" : "line", "aria-pressed": pick ? String(chosen.has(i)) : undefined, onclick: pick ? () => { touch(); chosen.has(i) ? chosen.delete(i) : chosen.add(i); show(); } : undefined },
      tile(f.name, f.pic), h("span", null, f.name), h("em", null, sizeText(f.size)))))));
};

const hootView = (): V[] => {
  const vw = win.clientWidth, vh = win.clientHeight, short = vh < 420;
  const w = Math.min(vw - (short ? 24 : 48), 400);
  const mine = s.transfers.filter(listed); const wants = mine.reduce((n, t) => n + (t.phase === "Asking" ? ASK_ROW : ROW), 0);
  const asking = mine.some((t) => t.phase === "Asking");
  // A short window drops the lower controls, as if its foot was off the screen.
  const foot = short ? (asking ? 0 : 50) : s.sending ? 122 : 104, top = short ? 8 : 24, bottom = short ? (asking ? 2 : 10) : 26, gap = short ? 4 : 16;
  const room = vh - top - 24 - bottom - foot; const listH = Math.min(wants, short ? (asking ? ASK_ROW : ROW + 20) : room * 0.6);
  const all = overall(s);
  const size = short ? Math.max(40, Math.min(190, room - gap - (listH > 0 ? listH + 6 : 74))) : Math.max(120, Math.min(listH > 0 ? 190 : 300, room - (listH > 0 ? listH + 60 : 130)));
  const [title, text] = heading();
  return [
    h("div", { key: "page", class: "page", style: `padding:${top}px 0 ${bottom}px`, inert: s.sheet },
      h("div", { class: "bar", style: `width:${w}px` }, h("i", { class: "dot", style: `background:${s.on ? MINT : "#4A4D57"}` }), h("span", null, s.name)),
      h("i", { key: "a", class: "space" }),
      ...(s.sending && s.devices.length
        ? [h("h1", { key: "to" }, "Tap to send"), h("i", { key: "under", style: `height:${short ? 0 : 18}px` }), people(w, room - listH - (short ? 30 : 80))]
        : [canvas("owl", size, (c, now, dt) => {
            const open = spring("open", s.on || s.sending ? 1 : 0, 0.85, dt), whole = spring("whole", all ?? 0, 0.4, dt), live = s.focused && !s.sheet;
            if (all !== null) dial(c, size, short ? 4 : 5, whole, AMBER); else waves(c, now, size, live && !Demo.still ? open : 0);
            owl(c, size / 2, size / 2 + size * 0.02, size / (listH > 0 ? 205 : 235), live && !Demo.still ? open * blink(now) : open);
          }),
          ...(listH === 0 ? [h("i", { key: "under", style: `height:${short ? 2 : 18}px` }), h("h1", { key: "title" }, title), h("p", { key: "text", style: `max-width:${Math.min(w, 330)}px` }, text)] : [])]),
      h("i", { key: "b", class: "space" }),
      listH > 0 && h("ul", { key: "list", class: "list", style: `width:${w}px;height:${listH}px` }, [true, false].map((one) => mine.filter((t) => (t.phase === "Asking") === one).map((t) => entry(t, w)))),
      h("i", { key: "gap", style: `height:${gap}px` }),
      ...(short && asking ? [] : s.sending
        ? [!short && filesBar(w), !short && h("i", { key: "between", style: "height:10px" }), h("div", { key: "leave", class: "foot", style: `width:${w}px` }, s.transfers.some((t) => !t.incoming) ? press("Done", true, short ? 40 : 50, ["Leave"]) : press("Cancel", false, short ? 40 : 50, ["Leave"]))]
        : [!short && h("div", { key: "choices", class: "choices", role: "radiogroup", "aria-label": "Visible", style: `width:${w}px;--at:${s.choice}` }, h("i", { class: "pill" }), CHOICES.map((label, i) => h("button", { key: i, role: "radio", "aria-checked": String(i === s.choice), onclick: () => act("Visible", i) }, label))),
          !short && h("i", { key: "between", style: "height:12px" }), h("div", { key: "send", class: "foot", style: `width:${w}px` }, press("Send files", true, short ? 40 : 50, ["Pick"]))])),
    sheet(vw, vh), dialog ? files() : null!,
  ].filter(Boolean);
};

// --- The laptop's own desktop, with files to drag
const shelfView = () => [
  ...disk.map((f, i) => h("button", { key: f.name, class: "thing", "aria-label": `Open ${f.name} with Hoot`, onpointerdown: (e: PointerEvent) => lift(e, i), onkeydown: (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); touch(); bridge.add([disk[i]]); show(); } } }, h("span", { class: f.pic ? "paper pic" : "paper", html: f.pic ?? `<em>${ending(f.name) || "FILE"}</em>` }), h("span", null, f.name))),
  h("button", { key: "dl", class: "thing", onclick: () => { touch(); dialog = "downloads"; show(); } }, h("span", { class: "folder", html: `<svg viewBox="0 0 56 46"><path d="M3 8a4 4 0 014-4h13l5 6h24a4 4 0 014 4v24a4 4 0 01-4 4H7a4 4 0 01-4-4z" fill="#4a5688"/><path d="M3 16h50v22a4 4 0 01-4 4H7a4 4 0 01-4-4z" fill="#6474b0"/><path d="M28 21v11m-5-4.500l5 5 5-5" fill="none" stroke="#0f1013" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" opacity=".65"/></svg>` }), h("span", null, "Downloads")),
];
const lift = (e: PointerEvent, i: number) => {
  const from = e.currentTarget as HTMLElement; const x0 = e.clientX, y0 = e.clientY; let ghost: HTMLElement | null = null;
  const over = (x: number, y: number) => { const r = win.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom; };
  from.setPointerCapture(e.pointerId);
  const move = (m: PointerEvent) => {
    if (!ghost && Math.hypot(m.clientX - x0, m.clientY - y0) < 6) return;
    if (!ghost) { ghost = from.cloneNode(true) as HTMLElement; const r = from.getBoundingClientRect(); ghost.className = "thing ghost"; ghost.style.left = `${r.left}px`; ghost.style.top = `${r.top}px`; ghost.style.width = `${r.width}px`; document.body.append(ghost); from.classList.add("lifted"); }
    ghost.style.transform = `translate(${m.clientX - x0}px,${m.clientY - y0}px) rotate(-3deg)`; win.classList.toggle("over", over(m.clientX, m.clientY));
  };
  const end = (m: PointerEvent) => {
    from.removeEventListener("pointermove", move); from.removeEventListener("pointerup", end); from.removeEventListener("pointercancel", end);
    win.classList.remove("over"); from.classList.remove("lifted");
    if (ghost && m.type === "pointerup" && over(m.clientX, m.clientY)) { touch(); dialog = null; bridge.add([disk[i]]); show(); }
    ghost?.remove();
  };
  from.addEventListener("pointermove", move); from.addEventListener("pointerup", end); from.addEventListener("pointercancel", end);
};

// --- Drawing
let due = false;
const show = () => { draw(win, ...hootView()); draw(phone, ...phoneView()); if (shelf.offsetParent !== null || big) draw(shelf, ...shelfView()); draw($("said"), said && h("div", { key: "said", class: "note" }, h("b", null, said.title), h("span", null, said.text))); steady = 0; due = false; };
const later = () => { if (!due) { due = true; Demo.after(0, show); } };

const fonts = Promise.all(["400 14px Inter", "500 14px Inter", "600 14px Inter", '600 26px "Inter Display"'].map((f) => document.fonts.load(f))).catch(() => {});
fonts.then(() => {
  bridge.start(); show();
  new ResizeObserver(show).observe(win);
  Demo.frame((now, dt) => { odd = !odd; const calm = ++steady > 60; if (calm && (Demo.still || !moving(s))) return; if (!calm || !odd || s.transfers.some(busy)) paintAll(now, dt); });
  paintAll(performance.now(), 0);
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (dialog) { dialog = null; show(); } else if (s.sheet) act("Sheet", false); else if (s.sending) act("Leave"); else return; e.preventDefault(); }
    if ((e.ctrlKey || e.metaKey) && e.key === "o") { e.preventDefault(); act("Pick"); }
  });
  Demo.ready();
  const offer = () => { if (!touched && !s.transfers.length) sendFromPhone(); };
  Demo.after(1100, offer); Demo.every(19000, offer);
});
