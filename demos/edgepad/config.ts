/** The settings, and everything they can be set to. Ported from edgepad/config.blood, describe.blood and hud.blood. */
export const ICON: Record<string, string> = {
  volume: '<path d="M4 9.5H7.5L12 5.5V18.5L7.5 14.5H4Z" fill="#fff"/><path d="M15.5 9Q17.5 12 15.5 15M18.5 6.5Q22 12 18.5 17.5"/>',
  mute: '<path d="M4 9.5H7.5L12 5.5V18.5L7.5 14.5H4Z" fill="#fff"/><path d="M16 9.5L21 14.5M21 9.5L16 14.5"/>',
  sun: '<circle cx="12" cy="12" r="4" fill="#fff"/><path d="M12 2.5V4.5M12 19.5V21.5M2.5 12H4.5M19.5 12H21.5M5.3 5.3L6.7 6.7M17.3 17.3L18.7 18.7M5.3 18.7L6.7 17.3M17.3 6.7L18.7 5.3"/>',
  back: '<path d="M11.5 6.5L4 12L11.5 17.5ZM20 6.5L12.5 12L20 17.5Z" fill="#fff"/>',
  forward: '<path d="M12.5 6.5L20 12L12.5 17.5ZM4 6.5L11.5 12L4 17.5Z" fill="#fff"/>',
  play: '<path d="M4 6L12.5 12L4 18Z" fill="#fff"/><path d="M16 6.5V17.5M20.5 6.5V17.5"/>',
  note: '<path d="M5 4H19V15L14 20H5ZM19 15H14V20M8.5 8.5H15.5M8.5 12H13"/>',
  camera: '<path d="M4 8.5V4H8.5M15.5 4H20V8.5M20 15.5V20H15.5M8.5 20H4V15.5"/><circle cx="12" cy="12" r="3"/>',
  desktop: '<path d="M3.5 5H20.5V16H3.5ZM8.5 20H15.5M12 16V20"/>',
  windows: '<path d="M4 4H10.5V10.5H4ZM13.5 4H20V10.5H13.5ZM4 13.5H10.5V20H4ZM13.5 13.5H20V20H13.5Z"/>',
  star: '<path d="M12 3.5L14.6 9L20.5 9.8L16.2 13.9L17.3 19.8L12 17L6.7 19.8L7.8 13.9L3.5 9.8L9.4 9Z"/>',
  left: '<path d="M14.5 6L8.5 12L14.5 18"/>', right: '<path d="M9.5 6L15.5 12L9.5 18"/>',
  terminal: '<path d="M5 7L10 12L5 17M12.5 17H19"/>', folder: '<path d="M3.5 6H9.5L11.5 8.5H20.5V18.5H3.5Z"/>',
  lock: '<path d="M6 11H18V20H6ZM8.5 11V8Q8.5 4 12 4Q15.5 4 15.5 8V11"/>',
  previous: '<path d="M19 6L9 12L19 18Z" fill="#fff"/><path d="M5.5 6V18"/>', next: '<path d="M5 6L15 12L5 18Z" fill="#fff"/><path d="M18.5 6V18"/>',
  stop: '<path d="M6.5 6.5H17.5V17.5H6.5Z" fill="#fff"/>',
  mic: '<path d="M12 3.5Q9 3.5 9 6.5V11Q9 14 12 14Q15 14 15 11V6.5Q15 3.5 12 3.5Z" fill="#fff"/><path d="M5.5 11Q5.5 17.5 12 17.5Q18.5 17.5 18.5 11M12 17.5V21"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15L20.5 20.5"/>', close: '<path d="M6 6L18 18M18 6L6 18"/>',
  expand: '<path d="M14 4H20V10M20 4L14 10M10 20H4V14M4 20L10 14"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12H20.5M12 3.5Q7 8 7 12Q7 16 12 20.5Q17 16 17 12Q17 8 12 3.5"/>',
};
export const svg = (name: string, color = "currentColor") => `<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${(ICON[name] ?? ICON.star).replace(/#fff/g, color)}</svg>`;
export interface Edge { slider: string; step_mm?: number; down?: string; up?: string; down_label?: string; up_label?: string }
export interface Button { label: string; icon: string; run: string }
export interface Gesture { shape: string; label: string; run: string }
export interface Config { hud: string; accent: string; on_use: string; margin: number; show_after_ms: number; edge_mm: number; travel_mm: number; left: Edge; right: Edge; bottom: Edge; button: Button[]; shape: Gesture[] }
export type Kind = "Volume" | "Brightness" | "Steps" | "Off";
export interface Slider { kind: Kind; label: string; downLabel: string; upLabel: string; downIcon: string; upIcon: string; down: string; up: string; step: number }
const dispatch = (lua: string) => `hyprctl dispatch 'hl.dsp.${lua}'`;
const preset = (kind: Kind, label: string, more: Partial<Slider> = {}): Slider => ({ kind, label, downLabel: "", upLabel: "", downIcon: "back", upIcon: "forward", down: "", up: "", step: 9, ...more });
/** Every slider an edge can be. */
export const SLIDERS: Record<string, Slider> = {
  volume: preset("Volume", "Volume"), brightness: preset("Brightness", "Screen brightness"),
  seek: preset("Steps", "Skip back and forward", { downLabel: "Back", upLabel: "Forward", down: "playerctl position 5-", up: "playerctl position 5+" }),
  tracks: preset("Steps", "Previous and next track", { downLabel: "Previous", upLabel: "Next", downIcon: "previous", upIcon: "next", down: "playerctl previous", up: "playerctl next", step: 25 }),
  workspaces: preset("Steps", "Switch desktop", { downLabel: "Previous desktop", upLabel: "Next desktop", downIcon: "left", upIcon: "right", step: 18, down: dispatch('focus({ workspace = "m-1" })'), up: dispatch('focus({ workspace = "m+1" })') }),
  custom: preset("Steps", "Your own commands", { downLabel: "Back", upLabel: "Forward", downIcon: "left", upIcon: "right" }), off: preset("Off", "Nothing"),
};
export const sliderOf = (e: Edge): Slider => ({ ...SLIDERS[e.slider], step: e.step_mm ?? SLIDERS[e.slider].step, ...(e.slider === "custom" ? { down: e.down ?? "", up: e.up ?? "", downLabel: e.down_label ?? "Back", upLabel: e.up_label ?? "Forward" } : {}) });
const DESKTOP = `if hyprctl activeworkspace | grep -q 'windows: 0$'; then ${dispatch('focus({ workspace = "previous" })')}; else ${dispatch('focus({ workspace = "emptym" })')}; fi`;
export const ACTIONS: (Button & { group: string })[] = ([
  ["Media", "Play/Pause", "play", "playerctl play-pause"], ["Media", "Next", "next", "playerctl next"], ["Media", "Previous", "previous", "playerctl previous"], ["Media", "Stop", "stop", "playerctl stop"], ["Media", "Skip 10 s", "forward", "playerctl position 10+"], ["Media", "Back 10 s", "back", "playerctl position 10-"],
  ["Sound", "Mute", "mute", "wpctl set-mute @DEFAULT_AUDIO_SINK@ toggle"], ["Sound", "Mute mic", "mic", "wpctl set-mute @DEFAULT_AUDIO_SOURCE@ toggle"],
  ["Desktop", "All windows", "windows", "qs ipc -c window-overview call expose toggle windows11"], ["Desktop", "Desktop", "desktop", DESKTOP], ["Desktop", "Previous desktop", "left", dispatch('focus({ workspace = "m-1" })')], ["Desktop", "Next desktop", "right", dispatch('focus({ workspace = "m+1" })')], ["Desktop", "Full screen", "expand", dispatch("window.fullscreen()")], ["Desktop", "Close window", "close", dispatch("window.close()")],
  ["Tools", "Launcher", "search", "ambxst run launcher"], ["Tools", "Screenshot", "camera", "ambxst run screenshot"], ["Tools", "Notes", "note", "ambxst run notes"], ["Tools", "Clipboard", "folder", "ambxst run clipboard"], ["Tools", "Lock", "lock", "ambxst run lockscreen"], ["Tools", "Terminal", "terminal", "uwsm app -- ghostty"], ["Tools", "Browser", "globe", "uwsm app -- zen-browser"],
] as const).map(([group, label, icon, run]) => ({ group, label, icon, run }));
const ready = (label: string) => ACTIONS.find((a) => a.label === label)!;
const button = (label: string): Button => { const { icon, run } = ready(label); return { label, icon, run }; };
/** The settings of a first start. */
export const defaults = (): Config => ({
  hud: "pad", accent: "auto", on_use: `hyprctl dispatch 'hl.dsp.send_shortcut({ mods = "ALT", key = "Control_L" })'`, margin: 170, show_after_ms: 500, edge_mm: 13, travel_mm: 50,
  left: { slider: "brightness" }, right: { slider: "volume" }, bottom: { slider: "seek", step_mm: 9 },
  button: ["Notes", "Screenshot", "Desktop", "Previous", "Play/Pause", "Next", "Mute"].map(button),
  shape: [["circle", "All windows"], ["tick", "Screenshot"], ["z", "Notes"]].map(([shape, label]) => ({ shape, label, run: ready(label).run })),
});
/** What the window saves. A JSON string is also a valid TOML string. */
export const toToml = (c: Config) => {
  const q = JSON.stringify, lines = [`hud = ${q(c.hud)}`, `accent = ${q(c.accent)}`, `on_use = ${q(c.on_use)}`];
  for (const key of ["margin", "show_after_ms", "edge_mm", "travel_mm"] as const) lines.push(`${key} = ${c[key]}`);
  const table = (header: string, t: object) => { lines.push(header); for (const [key, value] of Object.entries(t)) lines.push(`${key} = ${q(value)}`); };
  for (const key of ["left", "right", "bottom"] as const) table(`[${key}]`, c[key]);
  for (const b of c.button) table("[[button]]", b); for (const s of c.shape) table("[[shape]]", s);
  return lines.join("\n") + "\n";
};
/** What Edgepad refuses, as `edgepad save` would. */
export const wrong = (c: Config) => {
  for (const key of ["left", "right", "bottom"] as const) if (c[key].slider === "custom") { if (!c[key].down) return `[${key}] needs down`; if (!c[key].up) return `[${key}] needs up`; }
  for (const b of c.button) { if (!b.label) return "[[button]] needs label"; if (!b.run) return `button ${b.label} needs run`; }
  for (const s of c.shape) if (!s.run) return `shape ${s.shape} needs run`;
  return "";
};
/** Black or white, whichever is readable on `accent`. */
export const ink = (accent: string) => [0.299, 0.587, 0.114].reduce((n, part, i) => n + parseInt(accent.slice(1 + i * 2, 3 + i * 2), 16) * part, 0) > 140 ? "#0b0c10" : "#ffffff";
