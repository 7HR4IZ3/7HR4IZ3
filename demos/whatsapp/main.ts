import { Demo } from "./demo";
import { trouble } from "./events";
import { line, type Key, type Message } from "./baileys";
import Whatsapp from "./project/index";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const make = (tag: string, kind = "", text = "") => { const el = document.createElement(tag); if (kind) el.className = kind; if (text) el.textContent = text; return el; };
const svg = (inside: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${inside}</svg>`;
const chat = $("chat"); const field = $<HTMLInputElement>("field"); const quote = $("quote"); const chips = $("chips"); const pinned = $("pinned"); const state = $("state"); const attach = $("attach"); const plus = $<HTMLButtonElement>("plus");
const code = $("code"); const text = $<HTMLTextAreaElement>("text"); const paint = $("paint"); const log = $("log");

/* ---------- the phone ---------- */
type Bubble = { key: Key; mine: boolean; message: Record<string, any>; el: HTMLElement };
const bubbles = new Map<string, Bubble>();
let quoting: Bubble | null = null;
const says = (message: Record<string, any>): string => message.conversation ?? message.extendedTextMessage?.text ?? message.imageMessage?.caption ?? (message.pollCreationMessageV3?.name || (message.locationMessage ? message.locationMessage.name : message.audioMessage ? "0:07" : message.contactMessage ? message.contactMessage.displayName : message.imageMessage ? "Photo" : ""));
const pictures: Record<string, string> = {
  image: '<svg class="shot" viewBox="0 0 200 130" role="img" aria-label="Photo of a boat at dusk"><rect width="200" height="130" fill="#f5a97f"/><rect width="200" height="52" fill="#e8806f"/><circle cx="142" cy="62" r="17" fill="#ffe2ad"/><path d="M0 70h200v60H0z" fill="#3b4a7a"/><path d="M122 74h40M128 82h28M134 90h16" stroke="#ffe2ad" stroke-width="3" stroke-linecap="round"/><path d="M34 88h62l-10 16H46z" fill="#fff6e6"/><path d="M64 34v50M68 38l24 42H68zM60 46 42 80h18z" fill="#fff" stroke="#fff"/></svg>',
  location: '<svg class="shot" viewBox="0 0 200 100" role="img" aria-label="Map"><rect width="200" height="100" fill="#dfe8d8"/><path d="M0 70q50-22 92-8t108-26v64H0z" fill="#b6d4e6"/><path d="M-5 30 90 48l20-60M90 48l34 60M90 48l115-20" fill="none" stroke="#fff" stroke-width="7"/><path d="M96 58c-13-15-15-20-15-26a15 15 0 0 1 30 0c0 6-2 11-15 26z" fill="#d94f45"/><circle cx="96" cy="32" r="5.5" fill="#fff"/></svg>',
  audio: `<span class="voice"><i></i>${Array.from({ length: 24 }, (_, at) => `<b style="height:${5 + Math.abs(Math.sin(at * 1.7) * 11 + Math.sin(at * 0.6) * 6)}px"></b>`).join("")}</span>`,
};
function fill(body: HTMLElement, message: Record<string, any>) {
  const quoted = Object.values(message).find((one: any) => one?.contextInfo?.quotedMessage)?.contextInfo.quotedMessage;
  if (quoted) body.append(make("span", "quoted", says(quoted)));
  const kind = message.imageMessage ? "image" : message.locationMessage ? "location" : message.audioMessage ? "audio" : "";
  if (kind) { const holder = make("span", kind); holder.innerHTML = pictures[kind]; body.append(holder); }
  if (message.pollCreationMessageV3) { body.append(make("strong", "", message.pollCreationMessageV3.name)); for (const { optionName } of message.pollCreationMessageV3.options) body.append(make("span", "option", optionName)); return; }
  if (message.contactMessage) { const card = make("span", "card"); card.append(make("i", "", message.contactMessage.displayName[0]), message.contactMessage.displayName); body.append(card); return; }
  const words = says(message); if (words && kind !== "audio") body.append(make("span", "words", words));
}
function add(one: Message, mine: boolean) {
  const row = make("div", `row ${mine ? "mine" : "theirs"}`); const body = make("button", "bubble") as HTMLButtonElement; body.type = "button"; fill(body, one.message); body.setAttribute("aria-label", `${mine ? "You" : "Pebble"}: ${says(one.message) || "message"}. Reply or react`);
  const bubble: Bubble = { key: one.key, mine, message: one.message, el: row }; bubbles.set(one.key.id, bubble);
  body.onclick = () => menu(bubble);
  row.append(body); chat.append(row); while (chat.childElementCount > 60) chat.firstElementChild!.remove(); down();
}
const down = () => { chat.scrollTop = chat.scrollHeight; };
/** Everything the program can do to a chat, as the phone sees it. */
line.arrive = ({ key, message }) => {
  const target = (message.reactionMessage ?? message.pinInChatMessage ?? message.protocolMessage)?.key as Key | undefined; const at = target && bubbles.get(target.id);
  if (message.reactionMessage) { if (at) react(at, message.reactionMessage.text); } else if (message.pinInChatMessage) { const on = message.pinInChatMessage.type === 1; pinned.hidden = !on; if (at && on) { pinned.replaceChildren(make("i"), make("span", "", says(at.message))); pinned.onclick = () => at.el.scrollIntoView({ block: "center", behavior: "smooth" }); } } else if (message.protocolMessage) { if (at) { at.el.classList.add("gone"); at.el.querySelector(".bubble")!.replaceChildren("Message deleted"); } } else add({ key, message, messageTimestamp: 0 }, false);
  down(); Demo.did("yes");
};
function react(at: Bubble, emoji: string) { at.el.querySelector(".reaction")?.remove(); if (emoji) at.el.append(make("span", "reaction", emoji)); down(); }
function menu(at: Bubble) {
  const was = chat.querySelector(".menu"); const same = was?.parentElement === at.el; was?.remove(); if (same || at.el.classList.contains("gone")) return;
  const bar = make("div", "menu"); const button = (label: string, inside: string, run: () => void) => { const one = make("button") as HTMLButtonElement; one.type = "button"; one.setAttribute("aria-label", label); one.innerHTML = inside; one.onclick = () => { bar.remove(); run(); }; bar.append(one); };
  button("Reply", svg('<path d="M10 7 4 12l6 5v-3.4c5 0 8 1.4 10 4.4-.4-5-3.4-8.6-10-9z"/>'), () => { quoting = at; drawQuote(); field.focus({ preventScroll: true }); });
  for (const emoji of ["👍", "❤️", "😂"]) button(`React ${emoji}`, emoji, () => { react(at, emoji); line.send({ reactionMessage: { key: at.key, text: emoji } }); });
  at.el.append(bar); bar.scrollIntoView({ block: "nearest" });
}
function drawQuote() { quote.hidden = !quoting; if (quoting) quote.firstElementChild!.textContent = says(quoting.message); drawChips(); down(); }
$("unquote").onclick = () => { quoting = null; drawQuote(); };
function say(words: string) {
  words = words.trim(); if (!words) return;
  const message = quoting ? { extendedTextMessage: { text: words, contextInfo: { quotedMessage: quoting.message, stanzaId: quoting.key.id } } } : { conversation: words };
  quoting = null; drawQuote(); chat.querySelector(".menu")?.remove(); add(line.send(message), true);
}
$("compose").addEventListener("submit", (event) => { event.preventDefault(); const { value } = field; field.value = ""; say(value); });
function drawChips() { const list = quoting ? ["What is this?", "ping"] : ["ping", ".pin", ".profile", ".delete"]; chips.replaceChildren(...list.map((words) => { const one = make("button", "", words) as HTMLButtonElement; one.type = "button"; one.onclick = () => say(words); return one; })); }
const things: [string, string, Record<string, any>][] = [
  ["Photo", '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="m4 17 5-4 3.5 2.7L16 12l4.5 4"/>', { imageMessage: { mimetype: "image/jpeg", caption: "From the pier", width: 1600, height: 1040 } }],
  ["Voice note", '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>', { audioMessage: { mimetype: "audio/ogg", seconds: 7, ptt: true } }],
  ["Location", '<path d="M12 21c-5.5-6-7-8.6-7-11.5a7 7 0 0 1 14 0c0 2.900-1.500 5.500-7 11.500z"/><circle cx="12" cy="9.500" r="2.400"/>', { locationMessage: { degreesLatitude: 0, degreesLongitude: 0, name: "The old pier" } }],
  ["Poll", '<path d="M5 20V11M12 20V4M19 20v-6"/>', { pollCreationMessageV3: { name: "Boat on Saturday?", options: [{ optionName: "Yes" }, { optionName: "If it stays dry" }], selectableOptionsCount: 1 } }],
  ["Contact", '<circle cx="12" cy="8.500" r="3.800"/><path d="M4.500 20c.8-4 3.700-5.800 7.500-5.800s6.700 1.800 7.500 5.800"/>', { contactMessage: { displayName: "Kofi the boatman", vcard: "" } }],
];
attach.append(...things.map(([name, icon, message]) => { const one = make("button") as HTMLButtonElement; one.type = "button"; one.setAttribute("aria-label", name); one.title = name; one.innerHTML = svg(icon); one.onclick = () => { opened(false); add(line.send(structuredClone(message)), true); }; return one; }));
const opened = (on: boolean) => { attach.hidden = !on; chips.hidden = on; plus.setAttribute("aria-expanded", String(on)); };
plus.onclick = () => opened(attach.hidden);

/* ---------- the program ---------- */
const program = `const whatsapp = new Whatsapp();

whatsapp.connection.on("close", () => {
  console.log("Client Closed.");
});

whatsapp.messages.watch(async (messages) => {
  for (const message of messages) {
    if (message.text === "ping") {
      await message.reply("pong");
      await message.react("👍");
    } else if (message.text === ".pin") {
      const sent = await message.reply("📌 Boat leaves at six");
      await sent.pin();
    } else if (message.text === ".profile") {
      await message.reply(\`I am \${whatsapp.user.name}\`);
    } else if (message.text === ".delete") {
      const sent = await message.reply("🗑 Deleted message");
      await sent.delete();
    } else if (message.quoted) {
      await message.reply(\`You quoted: \${message.quoted.text}\`);
    } else if (message.type !== "text") {
      await message.reply(\`Got your \${message.type}\`);
    }
  }
});

await whatsapp.connect();
`;
const escape = (words: string) => words.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
const colour = (words: string) => words.split(/(\/\/.*|`(?:[^`\\]|\\.)*`|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:const|let|new|await|async|for|of|if|else|return|function|true|false|null)\b|\b\w+(?=\())/).map((part, at) => (at % 2 === 0 ? escape(part) : /^\/\//.test(part) ? `<i class="note">${escape(part)}</i>` : /^[`"']/.test(part) ? `<i class="string">${escape(part)}</i>` : /^(const|let|new|await|async|for|of|if|else|return|function|true|false|null)$/.test(part) ? `<i class="word">${part}</i>` : `<i class="call">${part}</i>`)).join("");
function draw() { paint.innerHTML = text.value.split("\n").map((one) => `<div>${colour(one) || " "}</div>`).join(""); text.style.height = `${paint.offsetHeight}px`; text.style.width = `${Math.max(paint.scrollWidth, code.clientWidth)}px`; }

/** One line for what the program prints, the way a terminal shows it. */
const inspect = (one: unknown, deep = 0): string => (typeof one === "string" ? (deep ? `"${one}"` : one) : Array.isArray(one) ? `[ ${one.map((part) => inspect(part, deep + 1)).join(", ")} ]` : one instanceof Error ? `${one.name}: ${one.message}` : one && typeof one === "object" ? `{ ${Object.entries(one).map(([key, part]) => `${key}: ${inspect(part, deep + 1)}`).join(", ")} }` : String(one));
function write(kind: string, ...all: unknown[]) {
  // A message prints in full in a terminal. Here its key folds away until the line is pressed.
  const whole = all.map((one) => inspect(one)).join(" "); const short = kind === "message" ? whole.replace(/^\{ key: \{ [^}]*\}/, "{ key: {…}").replace(/, messageTimestamp.*$/, ", … }") : whole;
  const row = make("button", kind, short) as HTMLButtonElement; row.type = "button"; row.tabIndex = -1; row.onclick = () => { row.textContent = row.classList.toggle("whole") ? whole : short; };
  const end = log.scrollHeight - log.scrollTop - log.clientHeight < 30; log.append(row); while (log.childElementCount > 120) log.firstElementChild!.remove(); if (end) log.scrollTop = log.scrollHeight;
}
const real = console.log.bind(console);
/** The wrapper prints every message it makes, so those lines are its own. */
console.log = (...all: unknown[]) => { write(typeof all[0] === "object" ? "message" : "said", ...all); };
let run = 0;
async function start() {
  const mine = (run += 1); line.crash(); write("typed", "$ bun run bot.js");
  const Async = Object.getPrototypeOf(async () => {}).constructor;
  try { await new Async("Whatsapp", text.value)(Whatsapp); } catch (error) { if (mine === run) write("bad", error); }
}
line.sent = (_content, stack) => {
  // The line of the program that is running now.
  const at = /(?:<anonymous>|Function):(\d+):\d+/.exec(stack); const row = at && (paint.children[Number(at[1]) - 3] as HTMLElement | undefined); if (!row) return;
  row.classList.remove("now"); void row.offsetWidth; row.classList.add("now");
  const top = row.offsetTop; if (top < code.scrollTop + 10 || top > code.scrollTop + code.clientHeight - 40) code.scrollTo({ top: top - code.clientHeight * 0.45, behavior: Demo.still ? "auto" : "smooth" });
};
line.state = (now) => { state.dataset.state = now; state.textContent = now === "open" ? "online" : now === "connecting" ? "connecting" : "offline"; $("drop").toggleAttribute("disabled", now !== "open"); };
/** An error nobody caught ends the program, as it does in Bun. */
trouble.seen = (error) => { write("bad", error); line.crash(); };
let later = () => {};
text.addEventListener("input", () => { draw(); later(); later = Demo.after(900, () => void start()); });
text.addEventListener("keydown", (event) => { if (event.key === "Escape") { event.preventDefault(); text.blur(); } });
$("drop").onclick = () => { line.drop(); Demo.did("no"); };
$("again").onclick = () => { later(); text.value = program; draw(); code.scrollTop = 0; log.replaceChildren(); chat.replaceChildren(); bubbles.clear(); line.waiting.length = 0; pinned.hidden = true; quoting = null; drawQuote(); void start(); };
addEventListener("resize", () => { draw(); down(); });

text.value = program; draw(); drawChips(); void real;
void start().then(() => Demo.after(720, () => { say("ping"); Demo.after(500, () => Demo.ready()); }));
