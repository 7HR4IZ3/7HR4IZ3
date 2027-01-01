/// <reference lib="dom" />
import { editStory, type StoryProduction } from "./project/editor";
import { captionPhrases, dialogue, validateAlignment } from "./captions";
import { paint, plan, type Film } from "./picture";
import { narrate, Hum, type Narration } from "./voice";
import { model } from "./writer";
import { stories, SUBREDDITS, type Story } from "./stories";
declare const Demo: { place: "tv" | "page"; still: boolean; frame(fn: (now: number, seconds: number) => void): () => void; after(ms: number, fn: () => void): () => void; on(what: string, fn: () => void): void; ready(): void; did(mood?: string): void };
const $ = <T extends HTMLElement = HTMLElement>(at: string) => document.querySelector<T>(at)!;
const make = (html: string) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };
const safe = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
type Made = { story: Story; production: StoryProduction; voice: Narration; film: Film; made: Date };

/* ---------- the form ---------- */
const title = $<HTMLInputElement>("#title"), story = $<HTMLTextAreaElement>("#story"), sub = $<HTMLSelectElement>("#sub"), long = $<HTMLInputElement>("#long"), go = $<HTMLButtonElement>("#go"), alert = $("#alert");
sub.innerHTML = SUBREDDITS.map(([v, n]) => `<option value="${v}">${n}</option>`).join("");
let chosen: Story = stories[0];
function choose(one: Story) { chosen = one; title.value = one.title; story.value = one.content; sub.value = one.subreddit; size(); }
const size = () => { $("#longout").textContent = `${long.value}s`; long.style.setProperty("--at", `${(+long.value - 30) / 15 * 100}%`); };
// A new title over an untouched ready story is a new idea, so the old story steps aside.
title.addEventListener("input", () => { if (story.value === chosen.content && title.value !== chosen.title) story.value = ""; });
long.addEventListener("input", size);
sub.addEventListener("change", () => choose(stories.find((s) => s.subreddit === sub.value)!));
function say(text: string, bad = false) { alert.hidden = !text; alert.classList.toggle("bad", bad); alert.querySelector("span")!.textContent = text; }
$("#shut").addEventListener("click", () => say(""));

/* ---------- the steps ---------- */
const STEPS = [["write", "Writing the script"], ["review", "Checking it against the story"], ["voice", "Recording the narration"], ["align", "Aligning the approved narration"], ["render", "Rendering"]] as const;
const steps = $("#steps"), veil = $("#veil"), script = $("#script");
let step = -1;
function at(i: number, note = "", part = 0) {
  step = i; steps.innerHTML = STEPS.map(([, name], k) => `<li class="${k < i ? "done" : k === i ? "now" : ""}"><i aria-hidden="true">${k < i ? '<svg viewBox="0 0 16 16"><path d="M3.500 8.500l3 3 6-7"/></svg>' : ""}</i><span>${k === i && note ? note : name}</span></li>`).join("");
  veil.hidden = i < 0 || i >= STEPS.length; $("#veil b").textContent = i >= 0 && i < STEPS.length ? note || STEPS[i][1] : ""; $("#veil u").style.width = `${Math.min(100, (i + part) / STEPS.length * 100)}%`;
}
const wait = (ms: number) => new Promise<void>((done) => { Demo.after(Demo.still ? 30 : ms, done); });
let busy = false, runs = 0;
async function create(one: Story, seconds: number, quick = false): Promise<Made> {
  const pause = (ms: number) => quick ? Promise.resolve() : wait(ms);
  const source = { id: one.id, name: one.name, title: one.title, body: one.content, url: "", author: one.author } as never;
  const production = await editStory(source, { targetSeconds: seconds, force: true, generate: model(async (s) => { if (!quick) at(s === "write" ? 0 : 1); await pause(s === "write" ? 900 : 700); }, seconds) });
  if (!quick) { at(2); draw(production); } await pause(800);
  const voice = narrate(production); if (!quick) at(3); await pause(500);
  validateAlignment(voice.words, production.narration, voice.duration);
  const lines = dialogue(captionPhrases(voice.words), production.draft.title, voice.duration), film = plan(production.draft.title, one.content, production.draft.beats.map((b) => b.text), voice.beats, lines, voice.duration);
  for (let i = 0; i <= 12 && !quick; i++) { at(4, `Rendering ${voice.duration.toFixed(1)}s at 1080x1920`, i / 12); await pause(95); }
  return { story: one, production, voice, film, made: new Date() };
}
const history: Made[] = [];
$<HTMLFormElement>("#form").addEventListener("submit", async (e) => {
  e.preventDefault(); if (busy) return; const name = title.value.trim(), body = story.value.trim() || name, ready = stories.find((s) => s.title === name && s.content === body);
  busy = true; go.disabled = true; go.textContent = "Generating..."; say(""); playing = false; buttons(); document.documentElement.classList.add("busy");
  try { const made = await create(ready ?? { id: `story_${++runs}`, name: `story_${runs}`, title: name, content: body, author: { name: "you" }, subreddit: sub.value, score: 0 }, +long.value); history.unshift(made); busy = false; at(-1); document.documentElement.classList.remove("busy"); open(made, true); if (Demo.place === "page") say("Video generation completed successfully!"); Demo.after(3500, () => { if (!alert.classList.contains("bad")) say(""); }); Demo.did("wow"); }
  catch (error) { say(error instanceof Error ? error.message : "Video generation failed", true); Demo.did("no"); if (film) draw(shown!.production); }
  finally { busy = false; go.disabled = false; go.textContent = "Generate Video"; at(-1); document.documentElement.classList.remove("busy"); if (innerWidth < 700) $("#player").scrollIntoView({ block: "center", behavior: Demo.still ? "auto" : "smooth" }); }
});

/* ---------- the script ---------- */
function draw(p: StoryProduction) {
  script.scrollTop = 0;
  $("#count").textContent = `${p.wordCount} words, estimated ${p.estimatedSeconds}s`;
  script.replaceChildren(...p.draft.beats.map((b, i) => { const row = make(`<li><button type="button"><em>${b.role}</em><span>${safe(b.text)}</span></button></li>`); row.querySelector("button")!.addEventListener("click", () => { if (!shown || busy) return; time = shown.voice.beats[i].from + 0.02; hum.reset(shown.voice.words, time); play(true); }); return row; }));
}

/* ---------- the player ---------- */
const canvas = $<HTMLCanvasElement>("#film"), c = canvas.getContext("2d")!, seek = $<HTMLInputElement>("#seek"), hum = new Hum();
let film: Film | null = null, shown: Made | null = null, time = 0, playing = false, sound = false, scale = 1, skip = 0, beat = -1;
function fit() {
  const box = canvas.parentElement!.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2), k = Math.min(1, 620 / (box.width * dpr)); canvas.width = Math.round(box.width * dpr * k); canvas.height = Math.round(box.height * dpr * k); scale = canvas.width / 1080;
  const tall = canvas.height / scale; skip = tall > 1900 ? 0 : Math.max(0, 1800 - tall); show();
}
function show() {
  if (!film) return; c.setTransform(scale, 0, 0, scale, 0, -skip * scale); paint(c, film, time, Demo.still);
  seek.value = String(time / film.duration * 1000); seek.style.setProperty("--at", `${time / film.duration * 100}%`); $("#clock").textContent = `${clock(time)} / ${clock(film.duration)}`; seek.setAttribute("aria-valuetext", $("#clock").textContent!);
  const now = shown!.voice.beats.findLastIndex((b) => b.from <= time); if (now !== beat) { beat = now; [...script.children].forEach((li, i) => li.classList.toggle("on", i === now)); const li = script.children[now] as HTMLElement | undefined; if (li && playing) script.scrollTo({ top: li.offsetTop - script.clientHeight / 2 + li.offsetHeight / 2, behavior: Demo.still ? "auto" : "smooth" }); }
}
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const buttons = () => { const b = $("#play"); b.setAttribute("aria-label", playing ? "Pause" : "Play"); b.classList.toggle("on", playing); $("#player").classList.toggle("playing", playing); };
function play(on: boolean) { if (!film || busy) return; if (on && time >= film.duration - 0.05) time = 0; playing = on; if (on) hum.reset(shown!.voice.words, time); buttons(); show(); }
function open(made: Made, start: boolean) { shown = made; film = made.film; time = Demo.still ? 1 : 0; beat = -1; draw(made.production); play(start && !Demo.still); show(); }
let last = 0;
Demo.on("rest", () => { last = 0; });
Demo.frame((now) => { const gone = last ? Math.min(0.4, (now - last) / 1000) : 0; last = now; if (!playing || !film) return; time += gone; if (sound) hum.say(shown!.voice.words, time); if (time >= film.duration) { time = 0; hum.reset(shown!.voice.words, 0); } show(); });
$("#play").addEventListener("click", () => play(!playing)); canvas.addEventListener("click", () => play(!playing));
seek.addEventListener("input", () => { if (!film) return; time = Math.min(film.duration - 0.06, +seek.value / 1000 * film.duration); hum.reset(shown!.voice.words, time); show(); });
$("#sound").addEventListener("click", () => { sound = !sound; if (sound) { hum.on(); if (shown) hum.reset(shown.voice.words, time); } $("#sound").setAttribute("aria-pressed", String(sound)); });

/* ---------- pages ---------- */
function tab(name: string) { document.querySelectorAll<HTMLElement>("[data-page]").forEach((p) => { p.hidden = p.dataset.page !== name; }); document.querySelectorAll<HTMLElement>("[data-tab]").forEach((b) => { const on = b.dataset.tab === name || (b.dataset.tab === "generate" && name === "stories" && b.closest("nav") !== null); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); }); if (name === "history") past(); }
document.querySelectorAll<HTMLElement>("[data-tab]").forEach((b) => b.addEventListener("click", () => tab(b.dataset.tab!)));
$("#stories").append(...stories.map((s) => { const row = make(`<button type="button" class="card story"><span class="top"><b>${safe(s.title)}</b><i class="badge">${s.score}</i><i class="badge line">${s.subreddit}</i></span><small>u/${s.author.name}</small><p>${safe(s.content.slice(0, 300))}...</p></button>`); row.addEventListener("click", () => { choose(s); tab("generate"); if (Demo.place === "page") go.focus({ preventScroll: true }); }); return row; }));
function past() {
  $("#found").textContent = `${history.length} video${history.length !== 1 ? "s" : ""} found`;
  $("#past").replaceChildren(...history.map((m) => { const row = make(`<div class="card made"><canvas width="90" height="160" aria-hidden="true"></canvas><div><b>${safe(m.production.draft.title)}</b><small>u/${m.story.author.name} • r/${m.story.subreddit} • ${m.made.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} • ${clock(m.film.duration)}</small><span><i class="badge ok">completed</i><button type="button" class="btn line"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>View</button></span></div></div>`), k = row.querySelector("canvas")!.getContext("2d")!; k.scale(90 / 1080, 90 / 1080); paint(k, { ...m.film, lines: [] }, 2.4, true); row.querySelector("button")!.addEventListener("click", () => { tab("generate"); open(m, true); }); return row; }));
}
// On the television there is room for one line, so a button brings the next ready story.
$("#next").addEventListener("click", () => choose(stories[(stories.indexOf(chosen) + 1) % stories.length]));

/* ---------- start, with one already made ---------- */
choose(stories[0]); tab("generate"); at(-1); buttons();
void document.fonts.load('700 20px "DejaVu Bold"').then(() => create(stories[0], 30, true)).then((made) => { history.push(made); fit(); open(made, true); Demo.after(80, () => { show(); Demo.ready(); }); });
new ResizeObserver(fit).observe(canvas.parentElement!);
