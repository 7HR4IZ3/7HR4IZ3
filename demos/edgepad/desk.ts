/** A small made-up desktop for Edgepad to control: windows on four desktops, a music player, a screen with a brightness. It reads the same commands that Edgepad would run. */
import { svg } from "./config";
import { Demo } from "./demo";
import type { Status } from "./hud";
import { h, type V } from "./view";

export interface App { id: string; label: string; icon: string; color: string }
/** Made-up installed apps, for the Apps tab. */
export const APPS: App[] = [["files", "Files", "folder", "#7fb2ff"], ["calendar", "Calendar", "calendar", "#ff9d8a"], ["browser", "Browser", "globe", "#82d3e2"], ["music", "Music", "music", "#e4b7f3"], ["notes", "Notes", "note", "#f2c14e"], ["terminal", "Terminal", "terminal", "#95d5a7"]].map(([id, label, icon, color]) => ({ id, label, icon, color }));
const EXTRA: Record<string, string> = { music: '<path d="M9 17V5.500L19 4V15"/><circle cx="6.500" cy="17" r="2.500" fill="#fff"/><circle cx="16.500" cy="15" r="2.500" fill="#fff"/>', calendar: '<path d="M4 5.500H20V20H4ZM4 10H20M8.500 3V7M15.500 3V7"/>' };
export const appIcon = (name: string, color = "currentColor") => EXTRA[name] ? `<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${EXTRA[name].replace(/#fff/g, color)}</svg>` : svg(name, color);
export const runOf = (id: string) => `gtk-launch ${id}.desktop`;

const TRACKS = [
  { title: "Night Ferry", by: "Paper Lanterns", long: 214, a: "#ffb59d", b: "#5b3f8c" }, { title: "Harmattan Drive", by: "The Low Tides", long: 187, a: "#f2c14e", b: "#a8442e" },
  { title: "Marina, 6 AM", by: "Paper Lanterns", long: 243, a: "#9fe3d4", b: "#24527a" }, { title: "Slow Satellite", by: "Ada & the Owls", long: 201, a: "#c9b8ff", b: "#2b2a66" },
];
interface Win { id: number; app: string }
const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const files = ["Pictures", "Projects", "Music", "Notes", "ferry.png", "poster.svg"];

export class Desk {
  track = 0; at = 73; playing = true; mic = true;
  spaces: Win[][] = [[{ id: 1, app: "music" }, { id: 2, app: "browser" }], [{ id: 3, app: "terminal" }, { id: 4, app: "files" }], [{ id: 5, app: "calendar" }], []];
  space = 0; was = 1; focus = 2; full = 0; last = 5;
  over: "" | "expose" | "launcher" | "clipboard" | "lock" = ""; query = ""; said: { icon: string; title: string; text: string; shot?: boolean } | null = null; log: string[] = ["edgepad status", "on"];
  shot: HTMLElement | null = null; notes = "Ferry leaves at 7:40\nBring the blue cooler\nPoster: lighter sky"; saids = 0; private told = -1; private loud = 1; private quiet = () => {};
  constructor(private st: Status, private show: () => void, private photo: () => void) {}
  tick(seconds: number) { if (this.playing) { this.at += seconds; if (this.at >= TRACKS[this.track].long) this.skip(1); } }
  skip(by: number) { this.track = (this.track + by + TRACKS.length) % TRACKS.length; this.at = 0; this.show(); }
  seek(by: number) { this.at = Math.min(TRACKS[this.track].long - 1, Math.max(0, this.at + by)); this.show(); }
  note(icon: string, title: string, text = "", shot = false) { this.saids++; this.said = { icon, title, text, shot }; this.quiet(); this.quiet = Demo.after(3600, () => { this.said = null; this.show(); }); }
  go(to: number) { const next = Math.max(0, Math.min(this.spaces.length - 1, to)); if (next !== this.space) { this.was = this.space; this.space = next; this.full = 0; this.focus = this.spaces[next].at(-1)?.id ?? 0; } this.over = ""; }
  /** Opens an app here, or goes to where it is. */
  open(app: string) {
    this.over = ""; const where = this.spaces.findIndex((one) => one.some((w) => w.app === app));
    if (where >= 0) { this.go(where); this.focus = this.spaces[where].find((w) => w.app === app)!.id; if (this.full && this.full !== this.focus) this.full = 0; return; }
    const here = this.spaces[this.space]; if (here.length >= 4) here.splice(here.findIndex((w) => w.app !== "music"), 1);
    here.push({ id: ++this.last, app }); this.focus = this.last; this.full = 0;
  }
  close(id = this.focus) { for (const one of this.spaces) { const i = one.findIndex((w) => w.id === id); if (i >= 0) one.splice(i, 1); } this.full = 0; this.focus = this.spaces[this.space].at(-1)?.id ?? 0; }
  /** Runs a command the way a shell on that computer would. Returns whether it changed what is on the desktop. */
  run(cmd: string): boolean {
    const has = (s: string) => cmd.includes(s), app = /^(?:gtk-launch|uwsm app --) (\w+)\.desktop$/.exec(cmd), skip = /^playerctl position (\d+)([+-])$/.exec(cmd), said = /^notify-send (.+)$/.exec(cmd);
    let big = true;
    if (cmd === "playerctl play-pause") { this.playing = !this.playing; big = false; } else if (cmd === "playerctl stop") { this.playing = false; this.at = 0; big = false; }
    else if (cmd === "playerctl next") { this.skip(1); big = false; } else if (cmd === "playerctl previous") { this.skip(-1); big = false; }
    else if (skip) { this.seek(Number(skip[1]) * (skip[2] === "+" ? 1 : -1)); big = false; }
    else if (has("@DEFAULT_AUDIO_SINK@ toggle")) { this.st.muted = !this.st.muted; big = false; }
    else if (has("@DEFAULT_AUDIO_SOURCE@ toggle")) { this.mic = !this.mic; this.note("mic", this.mic ? "Microphone on" : "Microphone off"); big = false; }
    else if (has("windows: 0$")) { const empty = this.spaces.findIndex((one) => !one.length); if (!this.spaces[this.space].length) this.go(this.was); else if (empty >= 0) this.go(empty); }
    else if (has('"m-1"')) this.go(this.space - 1); else if (has('"m+1"')) this.go(this.space + 1);
    else if (has("window.fullscreen")) this.full = this.full ? 0 : this.focus; else if (has("window.close")) this.close();
    else if (has("window-overview")) this.over = this.over === "expose" ? "" : "expose";
    else if (cmd === "ambxst run launcher") { this.over = this.over === "launcher" ? "" : "launcher"; this.query = ""; } else if (cmd === "ambxst run clipboard") this.over = this.over === "clipboard" ? "" : "clipboard"; else if (cmd === "ambxst run lockscreen") this.over = "lock";
    else if (cmd === "ambxst run screenshot") { this.photo(); this.note("camera", "Screenshot saved", "", true); }
    else if (cmd === "ambxst run notes") this.open("notes"); else if (cmd === "uwsm app -- ghostty") this.open("terminal"); else if (cmd === "uwsm app -- zen-browser") this.open("browser");
    else if (app && APPS.some((a) => a.id === app[1])) this.open(app[1]);
    else if (said) this.note("star", said[1].replace(/^(["'])(.*)\1$/, "$2"));
    else if (cmd.trim()) { this.log.push(cmd); this.open("terminal"); }
    this.show(); return big;
  }

  // ---- What's in the windows
  private button(icon: string, name: string, go: () => void, big = false) { return h("button", { class: big ? "round big" : "round", "aria-label": name, html: svg(icon), onclick: (e: Event) => { e.stopPropagation(); go(); this.show(); } }); }
  private body(app: string, small = false): V {
    const t = TRACKS[this.track];
    if (app === "music") return h("div", { class: "music", style: `--a:${t.a};--b:${t.b}` }, h("div", { class: "cover" }, h("i")), h("div", { class: "song" }, h("b", null, t.title), h("span", null, t.by), small ? null : h("div", { class: "eq", "aria-hidden": "true" }, Array.from({ length: 18 }, (_, i) => h("i", { key: i }))), h("div", { class: "bar" }, h("i", { class: "fill", style: `width:${this.at / t.long * 100}%` })), h("div", { class: "times" }, h("span", { class: "now" }, time(this.at)), h("span", null, time(t.long))),
      small ? null : h("div", { class: "keys" }, this.button("previous", "Previous", () => this.skip(-1)), h("button", { class: "round big", "aria-label": this.playing ? "Pause" : "Play", html: this.playing ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M9 7V17M15 7V17"/></svg>` : `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M9 7L17 12L9 17Z"/></svg>`, onclick: () => { this.playing = !this.playing; this.show(); } }), this.button("next", "Next", () => this.skip(1)))));
    if (app === "browser") return h("div", { class: "web" }, h("div", { class: "url" }, h("i", { html: svg("left") }), h("i", { html: svg("right") }), h("span", null, "example.org/ferries")), h("div", { class: "site" }, h("i", { class: "sea", html: `<svg viewBox="0 0 400 130" preserveAspectRatio="xMidYMax slice"><path fill="#4a4378" d="M0 0H400V130H0z"/><path fill="#d98a7a" d="M0 52H400V130H0z" opacity=".55"/><circle cx="286" cy="62" r="20" fill="#ffe2b8"/><path d="M0 84C60 66 120 92 190 78S330 66 400 82V130H0z" fill="#3f6a92"/><path d="M96 74h92l-12 20h-66z" fill="#b8402f"/><path d="M112 62h52v12h-52zM124 50h14v12h-14z" fill="#fff8ea"/><path d="M0 100C80 84 160 108 240 94S360 92 400 98V130H0z" fill="#234a70"/></svg>` }), h("h3", null, "Ferries today"), ["7:40  Lighthouse Point", "9:15  North Pier", "12:30  The Islands"].map((row) => h("p", null, row))));
    if (app === "notes") return small ? h("div", { class: "paper" }, this.notes) : h("textarea", { class: "paper", "aria-label": "Notes", spellcheck: "false", value: this.notes, oninput: (e: Event) => { this.notes = (e.target as HTMLTextAreaElement).value; } });
    if (app === "files") return h("div", { class: "files" }, files.map((f) => h("span", null, h("i", { html: svg(f.includes(".") ? "note" : "folder", f.includes(".") ? "#c9cad1" : "#7fb2ff") }), f)));
    if (app === "calendar") { const d = new Date(), first = new Date(d.getFullYear(), d.getMonth(), 1).getDay(), days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); return h("div", { class: "cal" }, h("b", null, d.toLocaleString("en", { month: "long", year: "numeric" })), h("div", null, [..."SMTWTFS"].map((x) => h("em", null, x)), Array.from({ length: first }, () => h("i")), Array.from({ length: days }, (_, i) => h("span", { class: i + 1 === d.getDate() ? "on" : "" }, i + 1)))); }
    return h("div", { class: "term" }, this.log.slice(-8).map((line, i) => h("p", { key: `${i}${line}` }, line === "on" ? line : h("span", null, h("em", null, "~ "), line))), h("p", { key: "ps" }, h("em", null, "~ "), h("i", { class: "caret" })));
  }
  /** Each new window halves the space that is left, as Hyprland does. */
  private tiles(w: number, hh: number) {
    const list = this.spaces[this.space], gap = w < 500 ? 7 : 9, out: { win: Win; x: number; y: number; w: number; h: number }[] = []; let r = { x: gap, y: gap, w: w - gap * 2, h: hh - gap * 2 };
    list.forEach((win, i) => {
      if (this.full) { out.push({ win, ...(win.id === this.full ? r : { x: r.x, y: r.y, w: 0, h: 0 }) }); return; }
      if (i === list.length - 1) { out.push({ win, ...r }); return; }
      const flat = hh < 190, wide = flat ? r.w > r.h * 1.45 : r.w > r.h * 1.05 && r.w > 420, part = win.app === "music" ? (wide ? (flat ? 0.34 : 0.25) : 0.37) : 0.5;
      if (wide) { const mine = (r.w - gap) * part; out.push({ win, ...r, w: mine }); r = { ...r, x: r.x + mine + gap, w: r.w - mine - gap }; } else { const mine = (r.h - gap) * part; out.push({ win, ...r, h: mine }); r = { ...r, y: r.y + mine + gap, h: r.h - mine - gap }; }
    });
    return out;
  }
  private label(app: string) { return APPS.find((a) => a.id === app)?.label ?? app; }
  view(w: number, hh: number, settings: () => void): V[] {
    const t = TRACKS[this.track], clock = new Date().toTimeString().slice(0, 5), found = APPS.filter((a) => a.label.toLowerCase().includes(this.query.trim().toLowerCase()));
    return [
      h("div", { key: "bar", class: "panel" },
        h("div", { class: "spaces", role: "group", "aria-label": "Desktops" }, this.spaces.map((one, i) => h("button", { key: i, class: i === this.space ? "on" : one.length ? "used" : "", "aria-label": `Desktop ${i + 1}`, "aria-pressed": String(i === this.space), onclick: () => { this.go(i); this.show(); } }, h("i")))),
        h("div", { class: "playing" }, h("i", { class: this.playing ? "eq mini" : "eq mini off", "aria-hidden": "true" }, [0, 1, 2, 3, 4].map((i) => h("i", { key: i }))), h("span", null, t.title), h("em", { class: "now" }, time(this.at))), h("b", { class: "clock" }, clock),
        h("div", { class: "tray" }, h("span", { html: svg(this.st.muted ? "mute" : "volume") + `<b>${Math.round((this.st.muted ? 0 : this.st.volume) * 100)}</b>` }), h("span", { html: svg("sun") + `<b>${Math.round(this.st.brightness * 100)}</b>` }), h("button", { class: "gear", onclick: settings, "aria-label": "Edgepad settings", title: "Edgepad settings", html: `<svg viewBox="0 0 64 64"><rect x="4" y="10" width="56" height="44" rx="12" fill="#15171d" stroke="#5b5f6e" stroke-width="2.500"/><g fill="#fff" fill-opacity=".5"><circle cx="19" cy="20" r="3.500"/><circle cx="32" cy="20" r="3.500"/><circle cx="45" cy="20" r="3.500"/><rect x="10" y="28" width="7" height="20" rx="3.500"/><rect x="21" y="41" width="22" height="7" rx="3.500"/></g><rect x="47" y="28" width="7" height="20" rx="3.500" fill="#adc6ff"/><path d="M26 31l4.500 4.500 8-9" fill="none" stroke="#adc6ff" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg>` }))),
      h("div", { key: `s${this.space}`, class: this.space >= this.was ? "room fromright" : "room fromleft" }, this.tiles(w, hh).map(({ win, ...r }) => h("section", { key: win.id, class: `win is-${win.app}${win.id === this.focus ? " focus" : ""}${r.w < 250 || r.h < 190 ? " tight" : ""}${r.h < 150 && r.w > 200 ? " flat" : ""}`, "aria-label": this.label(win.app), style: `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px${r.w ? "" : ";visibility:hidden"}`, onpointerdown: () => { if (this.focus !== win.id) { this.focus = win.id; this.show(); } } }, this.body(win.app)))),
      this.over === "expose" ? h("div", { key: "expose", class: "over expose", onclick: () => { this.over = ""; this.show(); } }, this.spaces.flatMap((one, i) => one.map((win) => h("button", { key: win.id, class: "mini", "aria-label": `Go to ${this.label(win.app)}`, onclick: (e: Event) => { e.stopPropagation(); this.go(i); this.over = ""; this.focus = win.id; this.show(); } }, h("span", { class: "pane", "aria-hidden": "true" }, this.body(win.app, true)), h("b", null, this.label(win.app)))))) : null!,
      this.over === "launcher" ? h("div", { key: "launcher", class: "over", onclick: (e: Event) => { if (e.target === e.currentTarget) { this.over = ""; this.show(); } } }, h("form", { class: "box", onsubmit: (e: Event) => { e.preventDefault(); if (found[0]) { this.open(found[0].id); this.show(); } } }, h("label", null, h("i", { html: svg("search") }), h("input", { "aria-label": "Find an app", placeholder: "Find an app", autocomplete: "off", value: this.query, ref: (el: HTMLElement) => el.focus({ preventScroll: true }), oninput: (e: Event) => { this.query = (e.target as HTMLInputElement).value; this.show(); } })), h("div", { class: "apps" }, found.map((a) => h("button", { key: a.id, type: "button", onclick: () => { this.open(a.id); this.show(); } }, h("i", { html: appIcon(a.icon, a.color) }), a.label))))) : null!,
      this.over === "clipboard" ? h("div", { key: "clipboard", class: "over", onclick: () => { this.over = ""; this.show(); } }, h("div", { class: "box list" }, ["Lighthouse Point, pier 2", "#adc6ff", "git push origin main"].map((text) => h("button", { onclick: (e: Event) => { e.stopPropagation(); this.over = ""; this.note("folder", "Copied", text); this.show(); } }, text)))) : null!,
      this.over === "lock" ? h("button", { key: "lock", class: "over lock", "aria-label": "Unlock", onclick: () => { this.over = ""; this.show(); } }, h("b", null, clock), h("i", { html: svg("lock") })) : null!,
      this.said ? h("div", { key: `said${this.saids}`, class: "toast", role: "status" }, h("i", { html: svg(this.said.icon) }), h("span", null, h("b", null, this.said.title), this.said.text && h("span", null, this.said.text)), this.said.shot && h("span", { class: "thumb", ref: (el: HTMLElement) => { if (this.shot) el.append(this.shot); } })) : null!,
    ].filter(Boolean);
  }
  /** Bars that follow the volume, and the clock of the song. Cheap enough for every frame. */
  move(host: HTMLElement, now: number) {
    const loud = this.playing && !this.st.muted ? this.st.volume : 0, t = TRACKS[this.track];
    if (loud || this.loud) host.querySelectorAll<HTMLElement>(".eq").forEach((eq) => { [...eq.children].forEach((bar, i) => { const beat = Demo.still ? 0.6 : 0.5 + 0.5 * Math.sin(now / (170 + (i * 37) % 90) + i * 1.9) * Math.sin(now / 410 + i * 0.7); (bar as HTMLElement).style.transform = `scaleY(${0.06 + loud * (0.25 + 0.75 * beat)})`; }); });
    this.loud = loud;
    if (Math.floor(this.at * 2) === this.told) return; this.told = Math.floor(this.at * 2);
    host.querySelectorAll<HTMLElement>(".now").forEach((el) => { const text = time(this.at); const word = el.firstChild as Text; if (word && word.data !== text) word.data = text; });
    host.querySelectorAll<HTMLElement>(".bar .fill").forEach((el) => { el.style.width = `${this.at / t.long * 100}%`; });
  }
}
