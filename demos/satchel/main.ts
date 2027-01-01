import { Demo } from "./demo";
import { device, glyph, type Glyph, TINT } from "./look";
import { type Cmds, emptyText, find, fresh, laneName, lanes, linkParts, type Msg, on, shows, sizeText } from "./state";
import { type Clip, type Lane, Store } from "./store";
import { draw, h, type V } from "./view";

const $ = (id: string) => document.getElementById(id)!;
const win = $("satchel"), dock = $("dock");
const store = new Store();
/** The made-up clips of the project's own tests/demo.py, with a few changed. Seconds ago. */
const CODE = 'fn main() {\n    let lanes = load("history.db");\n    for lane in lanes {\n        println!("{}", lane.name);\n    }\n}';
const LONG = "The ferry leaves at 7:40, so we should be at the pier by 7:15 at the latest. Bring the blue cooler, the spare charger and the printed tickets, because there is no signal once we pass the lighthouse. ".repeat(4);
const sample: [string, string, number][] = [
  ["iphone", "Flat 4, the blue door. Ring twice, the bell is slow.", 40], ["iphone", "https://www.example.com/recipes/smoky-jollof-rice", 900], ["iphone", "483920", 2400], ["iphone", LONG, 5000], ["iphone", "Oat milk, limes, foil, birthday candles", 90000],
  ["mac", "Can you move the review to Thursday? I’d like Sam to see the numbers first.", 300], ["mac", CODE, 1500], ["mac", "#FFA36B", 4000], ["mac", "Q4 budget, final (really)", 7200], ["mac", "sam@example.com", 100000], ["mac", "https://example.org/docs/clipboard-api#security", 180000],
  ["laptop", "sudo pacman -Syu", 8], ["laptop", "Tr0ub4dor&3x", 700], ["laptop", "~/Projects/satchel/app/draw.blood", 3000], ["laptop", 'git commit -m "Keep every device\'s clips apart"', 6400], ["laptop", "Meeting notes: ship the history first, then images.", 86000],
];
for (const [where, text, back] of [...sample].sort((a, b) => b[2] - a[2])) store.add(where, text, store.now() - back);
for (const r of store.rows) if (r.text.startsWith("sam@") || r.text.startsWith("Flat 4")) r.pinned = true;

const s = fresh(store.snapshot());
const field = () => win.querySelector<HTMLInputElement>("#find");
const cmds: Cmds = { after: (ms, msg) => Demo.after(ms, () => act(...msg)), focus: () => field()?.focus() };
const read = () => { s.book = store.snapshot(s.query, s.limit); if (s.open !== null && !s.full) s.full = store.show(s.open); };
const act = (...msg: Msg) => { on(s, msg, cmds); const out = s.out; s.out = []; for (const one of out) store.run(one); read(); show(); if (msg[0] === "Copy" || msg[0] === "Pin") Demo.did("yes"); };

// --- Satchel's window, ported from draw.blood
const icon = (key: string, kind: Glyph, name: string, tone: string, go: () => void) => h("button", { key, class: `icon ${tone}`, "aria-label": name, title: name, html: glyph(kind), onclick: (e: MouseEvent) => { e.stopPropagation(); go(); } });
const press = (key: string, label: string, tone: string, height: number, msg: Msg) => h("button", { key, class: `press ${tone}`, style: `height:${height}px;padding:0 ${height * 0.42}px`, onclick: (e: MouseEvent) => { e.stopPropagation(); act(...msg); } }, label);
const short = () => win.clientHeight < 300;
const bar = (narrow: boolean, ids: number[], at: number) => h("header", { key: "bar", class: "bar" },
  !narrow && h("h1", { key: "name" }, "Satchel"),
  short() && h("div", { key: "small", class: "small" }, ids.map((i, n) => { const d = s.book.lanes[i].device; return h("button", { key: d, class: n === at ? "on" : "", "aria-pressed": String(n === at), "aria-label": laneName(d), style: `--hue:${TINT[d]}`, html: device(d), onclick: () => act("Show", n) }); })),
  h("label", { key: "search", class: "search" }, h("i", { html: glyph("Search") }), h("input", { id: "find", type: "text", placeholder: short() ? "Search" : "Search every device", "aria-label": "Search every device", autocomplete: "off", spellcheck: "false", enterkeyhint: "search", value: s.query, oninput: (e: Event) => act("Find", (e.target as HTMLInputElement).value) }), s.query && icon("clear", "Cross", "Clear the search", "dim", () => { act("Find", ""); field()?.focus(); })),
  h("button", { key: "saving", class: s.book.paused ? "saving paused" : "saving", "aria-pressed": String(s.book.paused), "aria-label": s.book.paused ? "Paused. Save copies again" : "Saving. Pause", onclick: () => act("Pause", !s.book.paused) }, h("span", null, s.book.paused ? "Paused" : "Saving"), h("i", { html: glyph(s.book.paused ? "Play" : "Pause") })));

const head = (l: Lane) => h("div", { key: "head", class: "head" }, h("i", { class: "who", html: device(l.device) }), h("h2", null, laneName(l.device)),
  s.asking === l.device ? [h("i", { key: "sp", class: "space" }), press("no", "Keep", "raised", 28, ["Ask", ""]), press("yes", "Clear", "red", 28, ["ClearLane", l.device])]
    : [h("span", { key: "n", class: "total" }, `${l.total}`), h("i", { key: "sp", class: "space" }), l.total > 0 && !s.query && icon("clear", "Bin", `Clear ${laneName(l.device)}`, "dim", () => act("Ask", l.device))]);
const swatch = (text: string) => { const t = text.trim(); return /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(t) ? (t.length === 4 ? t : t.slice(0, 7)) : null; };
const body = (c: Clip): V => {
  if (!shows(s, c)) return h("div", { class: "mask", "aria-label": "Hidden" }, "••••••••••••");
  const paint = c.kind === "color" && swatch(c.preview); if (paint) return h("div", { class: "colour" }, h("i", { style: `background:${paint}` }), h("code", null, c.preview));
  const link = c.kind === "link" && linkParts(c.preview); if (link) return h("div", { class: "link" }, h("b", null, link[0]), link[1] && h("span", null, link[1]));
  return h("div", { class: c.kind === "code" ? "words code" : "words" }, c.preview);
};
const entry = (c: Clip) => {
  const secretName = shows(s, c) ? c.preview : "a hidden clip";
  return h("li", { key: c.id, class: c.current ? "clip current" : "clip", "data-id": c.id },
    h("button", { class: "hit", "aria-label": `Copy ${secretName.slice(0, 80)}`, onclick: () => act("Copy", c.id), onkeydown: (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const go: Msg | null = e.key === "Delete" || e.key === "Backspace" ? ["Delete", c.id] : e.key === "p" ? [c.pinned ? "Unpin" : "Pin", c.id] : e.key === "o" ? [c.secret ? "Reveal" : "Open", c.id] : null;
      if (go) { e.preventDefault(); e.stopPropagation(); act(...go); }
    } }),
    body(c),
    h("div", { class: "foot" }, c.current ? h("span", { key: "now", class: "now" }, "On your clipboard") : h("span", { key: "ago" }, c.ago), h("i", { class: "space" }),
      h("span", { class: "tools" }, (c.more || c.kind === "link") && !c.secret && icon("open", "Open", "Open", "soft", () => act("Open", c.id)), icon("bin", "Bin", "Delete", "soft", () => act("Delete", c.id)), !c.pinned && icon("pin", "Pin", "Pin", "soft", () => { act("Pin", c.id); }) ),
      c.secret && icon("eye", "Eye", shows(s, c) ? "Hide" : "Show", shows(s, c) ? "paper" : "dim", () => act("Reveal", c.id)),
      c.pinned && icon("unpin", "Pin", "Unpin", "hue", () => act("Unpin", c.id))));
};
const lane = (l: Lane) => h("section", { key: l.device, class: "lane", "data-lane": l.device, "aria-label": laneName(l.device), style: `--hue:${TINT[l.device]}` }, !short() && head(l),
  l.clips.length === 0 ? h("p", { key: "empty", class: "empty" }, emptyText(l.device, s.query.length > 0))
    : h("ul", { key: "clips", class: "clips" }, l.clips.map(entry), l.total > l.clips.length && h("li", { key: "more", class: "older" }, press("more", "Show older", "raised", 30, ["More"]))));
const tabs = (ids: number[], at: number) => h("div", { key: "tabs", class: "tabs" }, ids.map((i, n) => { const d = s.book.lanes[i].device; return h("button", { key: d, class: n === at ? "on" : "", "aria-pressed": String(n === at), style: `--hue:${TINT[d]}`, onclick: () => act("Show", n) }, laneName(d)); }));
const sheet = (c: Clip) => h("div", { key: "sheet", class: "sheet", style: `--hue:${TINT[c.device]}`, onclick: (e: MouseEvent) => { if (e.target === e.currentTarget) act("Back"); } },
  h("div", { class: "card", role: "dialog", "aria-label": laneName(c.device) },
    h("div", { class: "head" }, h("i", { class: "who", html: device(c.device) }), h("h2", null, laneName(c.device)), h("span", { class: "size" }, sizeText(c)), h("i", { class: "space" }), icon("close", "Cross", "Close", "soft", () => act("Back"))),
    h("div", { class: c.kind === "code" ? "all code" : "all", tabindex: "0", ref: (el: HTMLElement) => el.focus({ preventScroll: true }) }, s.full),
    h("div", { class: "ends" }, press("delete", "Delete", "raised", 40, ["Delete", c.id]), press("copy", "Copy", "paper", 40, ["Copy", c.id]))));

const narrow = () => win.clientWidth < 760;
const windowView = () => {
  const ids = lanes(s), slim = narrow(), at = Math.min(s.shown, ids.length - 1); const opened = s.open !== null ? find(s, s.open) : undefined;
  return [
    h("div", { key: "page", class: slim ? "page slim" : "page", inert: !!opened }, bar(slim, ids, at), slim && !short() && tabs(ids, at), h("div", { key: "lanes", class: "lanes" }, (slim ? [ids[at]] : ids).map((i) => lane(s.book.lanes[i])))),
    opened && sheet(opened),
    s.toast && h("div", { key: `toast${s.toasts}`, class: "toast", role: "status" }, h("span", null, s.toast), s.undo && press("undo", "Undo", "ground", 30, ["Undo"])),
  ].filter(Boolean) as V[];
};

// --- The made-up devices. Copying on one is what UClip would report.
type Bit = { text: string; before?: string; after?: string; look?: string };
const things: Record<string, { title: string; bits: Bit[] }> = {
  iphone: { title: "Messages", bits: [{ text: "Dinner at 7? I’ll bring the limes", look: "bubble" }, { text: "https://www.example.com/menu", look: "bubble" }, { before: "Your code is ", text: "493021", look: "bubble" }] },
  mac: { title: "Notes", bits: [{ text: "Move the launch to 14 March" }, { text: "#8FB2FF", look: "swatch" }, { before: "Wi-Fi  ", text: "Lagoon&Palm42" }] },
  laptop: { title: "Terminal", bits: [{ before: "$ ", text: "git push origin main", look: "mono" }, { before: "$ ", text: "curl -O example.com/ferry.png", look: "mono" }, { text: "https://example.org/pull/42", look: "mono" }] },
};
const typed: Record<string, string> = { iphone: "", mac: "", laptop: "" };
const reduced = Demo.still;
const fly = (from: Element, where: string, text: string) => {
  if (reduced) return;
  const clip = win.querySelector<HTMLElement>(`[data-lane="${where}"] .current`); if (!clip) return;
  const a = from.getBoundingClientRect(), list = clip.closest(".clips")!; if (clip.offsetTop < list.scrollTop || clip.offsetTop + clip.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTo({ top: Math.max(0, clip.offsetTop - Math.max(0, Math.min(30, list.clientHeight - clip.offsetHeight - 6))) }); const b = clip.getBoundingClientRect();
  const ghost = document.createElement("div"); ghost.className = "ghost"; ghost.textContent = text.slice(0, 60); ghost.style.cssText = `left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px;--hue:${TINT[where]}`;
  document.body.append(ghost); clip.classList.add("landing");
  const k = Math.min(1, a.width / b.width);
  ghost.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${k}, ${Math.min(1, a.height / b.height)})`, opacity: 0.2 }, { opacity: 1, offset: 0.25 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.3, .05, .2, 1)" }).onfinish = () => { ghost.remove(); clip.classList.remove("landing"); };
};
const copyOn = (where: string, text: string, from: Element) => {
  if (!text.trim()) return;
  const saved = store.handle(where, text); if (!saved) store.current = text;
  const at = lanes(s).findIndex((i) => s.book.lanes[i].device === where); if (narrow() && at >= 0) s.shown = at;
  if (s.query) s.query = "";
  read(); show();
  from.classList.remove("took"); void (from as HTMLElement).offsetWidth; from.classList.add("took");
  if (saved) { fly(from, where, text); const mine = store.rows.find((r) => r.device === where && r.text === text); Demo.did(mine?.secret ? "wow" : "yes"); } else Demo.did("no");
};
const gadget = (d: string) => {
  const one = things[d];
  const line = (b: Bit, i: number) => h("button", { key: i, class: `bit ${b.look ?? ""}`, "aria-label": `Copy ${b.text}`, onclick: (e: MouseEvent) => copyOn(d, b.text, e.currentTarget as Element) }, h("span", null, b.before && h("i", null, b.before), b.look === "swatch" && h("i", { class: "dot", style: `background:${b.text}` }), h("mark", null, b.text)), h("i", { class: "cp", html: glyph("Copy") }));
  return h("section", { key: d, class: `gadget ${d}`, "aria-label": laneName(d), style: `--hue:${TINT[d]}` }, h("div", { class: "screen" }, h("div", { class: "top" }, d === "iphone" ? h("i", { class: "island" }) : h("span", { class: "dots" }, h("i"), h("i"), h("i")), h("b", null, one.title)),
    h("div", { class: "bits" }, one.bits.map(line)),
    h("form", { class: "type", onsubmit: (e: Event) => { e.preventDefault(); const text = typed[d]; if (!text.trim()) return; typed[d] = ""; copyOn(d, text, (e.target as Element)); } },
      h("input", { type: "text", "aria-label": `Type on ${laneName(d)}`, placeholder: d === "laptop" ? "$" : "Type", autocomplete: "off", autocapitalize: "off", spellcheck: "false", value: typed[d], oninput: (e: Event) => { typed[d] = (e.target as HTMLInputElement).value; } }),
      h("button", { type: "button", "aria-label": "Paste", title: "Paste", html: glyph("Paste"), onclick: () => { typed[d] = (typed[d] + store.current.replace(/\s*\n\s*/g, " ")).slice(0, 400); show(); Demo.did("yes"); } }),
      h("button", { type: "submit", "aria-label": "Copy", title: "Copy", html: glyph("Copy") }))));
};
const dockView = () => { const ids = lanes(s).filter((i) => s.book.lanes[i].device !== "other"); return (narrow() ? [ids[Math.min(s.shown, ids.length - 1)]] : ids).map((i) => gadget(s.book.lanes[i].device)); };

const show = () => { draw(win, ...windowView()); draw(dock, ...dockView()); };
Promise.all(["400 14px Inter", "500 14px Inter", "600 14px Inter", '600 21px "Inter Display"'].map((f) => document.fonts.load(f))).catch(() => {}).then(() => {
  show(); new ResizeObserver(show).observe(win); Demo.ready();
  Demo.every(15000, () => { store.purge(); read(); show(); });
  addEventListener("keydown", (e) => {
    const typing = e.target instanceof HTMLInputElement;
    if (e.key === "Escape") { if (s.open !== null || s.asking || s.query) { e.preventDefault(); act("Back"); } return; }
    if ((e.ctrlKey || e.metaKey) && e.key === "f") { e.preventDefault(); act("Seek"); return; }
    if ((e.ctrlKey || e.metaKey) && e.key === "z" && !(typing && (e.target as HTMLInputElement).value)) { e.preventDefault(); act("Undo"); return; }
    // Just typing searches.
    if (!typing && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1 && e.key !== " ") field()?.focus();
  });
});
