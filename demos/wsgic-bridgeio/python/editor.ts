/** A small code editor: a text box over its own coloured copy, with line numbers that can light up. */
import { KEYWORDS } from "./parse";
const SHAPE = /("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$))|([rbfuRBFU]{0,2})("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(#[^\n]*)|(@[\w.]+)|(\b\d[\d_.]*\b)|([A-Za-z_]\w*)|([\s\S])/g;
const BUILT = new Set("print len range str int float bool list dict tuple set sum min max sorted enumerate zip map filter any all abs round isinstance type repr getattr setattr hasattr super object bytes property staticmethod classmethod Exception ValueError TypeError ZeroDivisionError KeyError AttributeError self cls".split(" "));
const safe = (text: string) => text.replace(/[&<>]/g, (one) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[one]!);
const span = (kind: string, text: string) => `<i class="${kind}">${safe(text)}</i>`;
export function colour(source: string): string {
  let before = ""; 
  return source.replace(SHAPE, (all, long, flags, short, note, mark, number, word) => {
    const was = before; if (all.trim()) before = all;
    if (long) return span("s", all);
    if (short) return /f/i.test(flags) ? span("s", flags) + short.split(/(\{[^{}]*\})/).map((part: string, at: number) => (at % 2 ? `<i class="p">{</i>${colour(part.slice(1, -1))}<i class="p">}</i>` : span("s", part))).join("") : span("s", all);
    if (note) return span("c", all); if (mark) return span("d", all); if (number) return span("n", all);
    if (word) return word === "None" || word === "True" || word === "False" ? span("n", all) : KEYWORDS.has(word) ? span("k", all) : was === "def" || was === "class" ? span("f", all) : BUILT.has(word) && was !== "." ? span("b", all) : safe(all);
    return safe(all);
  });
}
export function editor(root: HTMLElement, { label, onInput, onRun }: { label: string; onInput?: () => void; onRun?: () => void }) {
  root.classList.add("editor"); root.innerHTML = `<div class="roll"><pre class="lines" aria-hidden="true"></pre><div class="sheet"><pre aria-hidden="true"></pre><textarea spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" wrap="off"></textarea></div></div>`;
  const roll = root.querySelector<HTMLElement>(".roll")!; const lines = root.querySelector<HTMLElement>(".lines")!; const copy = root.querySelector<HTMLElement>(".sheet pre")!; const box = root.querySelector("textarea")!; box.setAttribute("aria-label", label);
  const draw = () => { copy.innerHTML = `${colour(box.value)}\n`; const count = box.value.split("\n").length; while (lines.childElementCount > count) lines.lastElementChild!.remove(); while (lines.childElementCount < count) { const one = document.createElement("span"); one.textContent = String(lines.childElementCount + 1); lines.append(one); } };
  const follow = () => { const tall = parseFloat(getComputedStyle(box).lineHeight); const at = box.value.slice(0, box.selectionStart).split("\n"); const top = (at.length - 1) * tall + 8; if (top < roll.scrollTop) roll.scrollTop = top - 8; else if (top + tall * 2 > roll.scrollTop + roll.clientHeight) roll.scrollTop = top + tall * 2 - roll.clientHeight; };
  const put = (text: string) => { if (!document.execCommand("insertText", false, text)) { box.setRangeText(text, box.selectionStart, box.selectionEnd, "end"); box.dispatchEvent(new Event("input")); } };
  box.addEventListener("input", () => { draw(); follow(); onInput?.(); });
  box.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) { event.preventDefault(); onRun?.(); return; }
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) { event.preventDefault(); const line = box.value.slice(0, box.selectionStart).split("\n").at(-1)!; put(`\n${/^\s*/.exec(line)![0]}${/:\s*(#.*)?$/.test(line) ? "    " : ""}`); }
    if (event.key === "Backspace" && box.selectionStart === box.selectionEnd) { const line = box.value.slice(0, box.selectionStart).split("\n").at(-1)!; if (line && !line.trim() && line.length % 4 === 0) { event.preventDefault(); box.setSelectionRange(box.selectionStart - 4, box.selectionStart); put(""); document.execCommand("delete"); } }
    requestAnimationFrame(follow);
  });
  return {
    box, roll,
    get text() { return box.value; }, set text(text: string) { box.value = text; draw(); roll.scrollTo(0, 0); },
    /** Lights up a line number for a moment, or leaves it lit. */
    mark(line: number | null, kind: string, stay = false) { if (stay) lines.querySelectorAll(`.${kind}`).forEach((one) => one.classList.remove(kind)); const one = line === null ? null : lines.children[line - 1]; if (!one) return; one.classList.remove(kind); void (one as HTMLElement).offsetWidth; one.classList.add(kind); },
    /** Scrolls so this line is the first one seen. */
    show(line: number) { roll.scrollTop = (line - 1) * parseFloat(getComputedStyle(box).lineHeight) + 2; },
  };
}
