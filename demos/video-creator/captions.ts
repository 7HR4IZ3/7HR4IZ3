/** Ported from utils/story_render.py: how narration becomes captions, and the checks it must pass first. */
export type Word = { word: string; start: number; end: number };
export type Phrase = { start: number; end: number; text: string };
const normalized = (text: string) => text.normalize("NFKC").split(/\s+/).filter(Boolean).join(" ");

export function validateAlignment(words: Word[], text: string, duration: number) {
  if (normalized(words.map((w) => w.word).join("")) !== normalized(text)) throw new Error("Alignment changed the approved narration; refusing mismatched captions");
  let previous = 0;
  for (const { start, end } of words) {
    if (!Number.isFinite(start + end) || start < previous - 0.02 || end < start || end > duration + 0.15) throw new Error("Invalid or unordered caption timing");
    if (end - start > 3.5) throw new Error("Alignment produced a word longer than 3.5 seconds; review the audio");
    previous = end;
  }
  if (!words.length || words.filter((w) => w.end <= w.start).length > Math.max(2, words.length * 0.05)) throw new Error("Too many unaligned words; review the recording before rendering");
}

export function captionPhrases(words: Word[], maxChars = 30, maxWords = 5): Phrase[] {
  const phrases: Word[][] = []; let current: Word[] = [];
  for (const word of words) {
    const combined = [...current, word].map((w) => w.word).join("").trim();
    if (current.length && (combined.length > maxChars || current.length >= maxWords || word.start - current[current.length - 1].end > 0.3)) { phrases.push(current); current = []; }
    current.push(word);
    if (/[.!?;]$/.test(word.word.trim())) { phrases.push(current); current = []; }
  }
  if (current.length) phrases.push(current);
  return phrases.map((group) => ({ start: group[0].start, end: group[group.length - 1].end, text: group.map((w) => w.word).join("").trim() }));
}

const assText = (text: string) => text.replaceAll("\\", "／").replaceAll("{", "(").replaceAll("}", ")").replace(/[\n\r]/g, " ");
/** The renderer's two styles, in a picture 1080 wide and 1920 high. Margins are left, right and up or down. */
export const STYLE = { Caption: { size: 64, outline: 4, shadow: 2, left: 100, right: 150, edge: 360 }, Title: { size: 48, outline: 3, shadow: 1, left: 110, right: 150, edge: 270 } };
export type Line = { from: number; to: number; style: keyof typeof STYLE; text: string };
/** What make_ass writes as Dialogue rows: the title for its first seconds, then every phrase until the next one. */
export function dialogue(phrases: Phrase[], title: string, duration: number): Line[] {
  const rows: Line[] = [{ from: 0, to: Math.min(duration, 2.8), style: "Title", text: assText(title.slice(0, 90)) }];
  phrases.forEach((phrase, i) => { const next = phrases[i + 1]?.start ?? duration, to = Math.min(duration, next, phrase.end + 0.12); if (to > phrase.start) rows.push({ from: phrase.start, to, style: "Caption", text: assText(phrase.text) }); });
  return rows;
}
