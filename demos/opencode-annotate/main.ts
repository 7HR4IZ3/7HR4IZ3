import { AnnotatePlugin } from "./project/plugin/index";
import { disk } from "./computer";
import { diff, work } from "./agent";
import { runPage } from "./page";
import { base, page, type Files } from "./site";

declare const Demo: { place: "tv" | "page"; still: boolean; frame: (fn: (now: number, seconds: number) => void) => () => void; after: (ms: number, fn: () => void) => () => void; ready: () => void; did: (mood?: string) => void };
if (document.documentElement.dataset.role === "page") runPage(); else void runSession();

/** Runs around the page: the project's own plugin, inside a stand-in for OpenCode. */
async function runSession() {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const web = $<HTMLIFrameElement>("web"); const log = $("log"); const input = $<HTMLInputElement>("input"); const tui = $("tui"); const now = $("now"); const peek = $("peek");
  const tv = Demo.place === "tv";
  const wait = (ms: number) => new Promise<void>((done) => { Demo.after(Demo.still ? Math.min(ms, 60) : ms, done); });
  let files: Files; let past: Files[] = []; let code = ""; let busy = false; let first = true; let shut = () => {};

  /* ---------- the terminal ---------- */
  const el = (name: string, text = "", tag = "div") => { const one = document.createElement(tag); one.className = name; one.textContent = text; return one; };
  const put = (one: HTMLElement) => { log.append(one); while (log.childElementCount > 60) log.firstElementChild!.remove(); log.scrollTop = log.scrollHeight; return one; };
  const status = (text: string, on = false) => { now.textContent = text; tui.classList.toggle("busy", on); };
  const open = (on: boolean) => { if (!tv) return; shut(); tui.classList.toggle("open", on); $("bar").setAttribute("aria-expanded", String(on)); if (on) Demo.after(Demo.still ? 0 : 260, () => { log.scrollTop = log.scrollHeight; }); };
  const user = (text: string) => {
    const box = el("user");
    /* the picture the plugin saved can be looked at */
    for (const part of text.split(/(!\[[^\]]*\]\(file:\/\/[^)]+\))/)) {
      const path = /\(file:\/\/([^)]+)\)/.exec(part)?.[1];
      if (!path) { box.append(part); continue; }
      const link = el("shot", part, "button") as HTMLButtonElement; link.type = "button"; link.title = "Show the screenshot";
      link.onclick = () => { const img = new Image(); img.src = `data:image/png;base64,${disk.get(path)}`; img.alt = "The screenshot sent with the annotation"; peek.replaceChildren(img); peek.hidden = false; peek.focus({ preventScroll: true }); };
      box.append(link);
    }
    return put(box);
  };
  /** On the television the message goes by, top to bottom, as there is room for only a few lines. */
  const roll = (ms: number) => new Promise<void>((done) => { const from = log.scrollTop; const to = log.scrollHeight - log.clientHeight; let at = 0; const stop = Demo.frame((_, seconds) => { at = Math.min(1, at + (seconds * 1000) / ms); log.scrollTop = from + (to - from) * at * at * (3 - 2 * at); if (at === 1) { stop(); done(); } }); });
  const say = (text: string) => { const box = el("say"); for (const part of text.split(/(`[^`]+`|\*\*[^*]+\*\*)/)) box.append(/^[`*]/.test(part) ? el(part[0] === "`" ? "code" : "strong", part.replace(/^(`|\*\*)|(`|\*\*)$/g, ""), "span") : part); put(box); };
  const toolLine = (mark: string, text: string) => put(el("tool", `${mark} ${text}`));
  const end = (started: number) => { const box = el("end"); box.append(el("mark", "▣", "span"), " Build", el("dim", ` · scripted agent · ${((performance.now() - started) / 1000).toFixed(1)}s`, "span")); put(box); };
  const showDiff = (file: string, before: string, after: string) => {
    const box = el("edit"); box.append(el("tool", `← Edit ${file}`)); let last = 0;
    for (const { kind, line, text } of diff(before, after)) { if (last && line > last + 1 && kind === " ") box.append(el("gap", "⋮")); last = line; const row = el(kind === "+" ? "line add" : kind === "-" ? "line cut" : "line"); row.append(el("no", String(line), "span"), el("sign", kind, "span"), el("text", text || " ", "span")); box.append(row); }
    put(box);
  };
  peek.onclick = () => { peek.hidden = true; };

  /* ---------- the agent's turn ---------- */
  const show = (next: Files) => web.contentWindow!.postMessage({ files: next, still: Demo.still }, "*");
  const queue: string[] = [];
  async function run() {
    if (busy) return; busy = true;
    while (queue.length) {
      const prompt = queue.shift()!; const started = performance.now(); const round = files;
      const box = user(prompt); open(true); status("Working", true);
      if (tv && !Demo.still) { await wait(300); log.scrollTop = box.offsetTop - log.offsetTop; await wait(500); await roll(1500); await wait(500); open(false); } else await wait(tv ? 1600 : 1000);
      if (round !== files) break;
      const { turn, files: next } = work(prompt, files);
      for (const { file } of turn.edits.length ? turn.edits : [{ file: "index.html" }]) { toolLine("→", `Read ${file}`); status(`Read ${file}`, true); await wait(380); }
      if (round !== files) break;
      for (const { file, before, after } of turn.edits) { showDiff(file, before, after); status(`Edit ${file}`, true); await wait(160); }
      if (turn.edits.length) { past.push(files); files = next; show(files); await wait(700); }
      say(turn.say); end(started); status(turn.could ? turn.say.split("\n").pop()!.replaceAll("`", "") : "I can't do that one"); tui.classList.remove("busy");
      if (!turn.could) Demo.did("no");
      if (tv) { if (!turn.could) open(true); shut = Demo.after(turn.could ? 400 : 5200, () => open(false)); }
    }
    busy = false;
  }

  /* ---------- OpenCode, as far as the plugin knows it ---------- */
  const client = {
    app: { log: async () => undefined }, path: { get: async () => ({ data: { config: "/home/you/.config/opencode" } }) },
    session: { list: async () => ({ data: [{ id: "ses_demo" }] }), prompt: async ({ body }: { body: { parts: { text: string }[] } }) => { Demo.did("yes"); queue.push(body.parts.map((part) => part.text).join("")); void run(); } },
  };
  const plugin = await AnnotatePlugin({ client } as never) as unknown as { tool: { annotate_create_session: { execute: (args: { code?: string }) => Promise<string> } } };
  async function annotate(typed: string) {
    const wanted = typed.split(/\s+/)[1]?.replace(/[^\w-]/g, "");
    user(typed); toolLine("⚙", "annotate_create_session");
    const made = await plugin.tool.annotate_create_session.execute(wanted ? { code: wanted } : {});
    code = /Session Code\*\*: `([^`]+)`/.exec(made)![1];
    say(made.split("### Browser")[0].replace(/^## (.+)$/m, "**$1**").trim());
  }

  /* ---------- the page ---------- */
  const begin = () => {
    files = page(web.clientWidth < 560); past = []; queue.length = 0;
    web.srcdoc = `<!doctype html><html lang="en" data-role="page"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Updraft kites</title><style>${base}</style><style id="css">${files["styles.css"]}</style></head><body>${files["index.html"]}<script>${document.getElementById("app-code")!.textContent}</script></body></html>`;
  };
  addEventListener("message", ({ data, source }) => {
    if (source !== web.contentWindow || !data) return;
    if (data.page) web.contentWindow!.postMessage({ start: code, first: { on: ".sky", say: "Make the sky pink" } }, "*");
    if (data.shown && first) { first = false; Demo.ready(); }
    if (data.leave) dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  });

  /* ---------- typing in the session ---------- */
  const type = async (typed: string) => {
    if (!typed || busy) return;
    if (typed === "/new") { log.replaceChildren(); await annotate("/annotate"); begin(); status("Ready"); return; }
    if (typed === "/undo") { const back = past.pop(); user(typed); if (back) { files = back; show(files); say("Put back."); } else say("Nothing to undo."); status("Ready"); return; }
    if (/^\/annotate\b/.test(typed)) { await annotate(typed); web.contentWindow!.postMessage({ start: code }, "*"); return; }
    user(typed); say("Point at it in the page and say it there."); Demo.did("no");
  };
  $("prompt").addEventListener("submit", (event) => { event.preventDefault(); const typed = input.value.trim(); input.value = ""; void type(typed); });
  document.querySelectorAll<HTMLButtonElement>("[data-type]").forEach((one) => { one.onclick = () => void type(one.dataset.type!); });
  $("bar").onclick = () => open(!tui.classList.contains("open"));
  log.addEventListener("click", () => { if (!getSelection()?.toString() && matchMedia("(pointer: fine)").matches) input.focus({ preventScroll: true }); });
  addEventListener("keydown", (event) => { if (event.key === "Escape" && !peek.hidden) { event.preventDefault(); peek.hidden = true; } });

  await annotate("/annotate"); status("Ready"); begin();
}
