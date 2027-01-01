/** Stands in for the narrator and for the tool that finds when each word is said. It gives every word a time at the editor's own 150 words a minute, with the pauses the script asks for. */
import type { StoryProduction } from "./project/editor";
import type { Word } from "./captions";
export type Narration = { words: Word[]; beats: { from: number; to: number }[]; duration: number };
export function narrate(production: StoryProduction): Narration {
  const words: Word[] = [], beats: Narration["beats"] = []; let at = 0.15;
  production.draft.beats.forEach((beat, b) => {
    const list = beat.text.trim().split(/\s+/), heavy = list.map((w) => 1.6 + w.replace(/\W/g, "").length), rest = list.map((w) => /[.!?…]/.test(w.slice(-2)) ? 0.3 : /[,;:]$/.test(w) ? 0.13 : 0.02), spoken = Math.max(list.length * 0.2, list.length / 2.5 - rest.reduce((a, r) => a + r, 0)), all = heavy.reduce((a, h) => a + h, 0), from = at;
    list.forEach((w, i) => { const long = Math.min(1.2, heavy[i] / all * spoken); words.push({ word: `${words.length ? " " : ""}${w}`, start: at, end: at + long }); at += long + rest[i]; });
    at += beat.pauseAfterMs / 1000; beats.push({ from: b ? from : 0, to: at });
  });
  return { words, beats, duration: at + 0.35 };
}

/** A soft hum for every word, only when sound is switched on. */
export class Hum {
  private ctx?: AudioContext; private gain?: GainNode; private said = -1;
  on() { this.ctx ??= new AudioContext(); void this.ctx.resume(); if (!this.gain) { this.gain = this.ctx.createGain(); this.gain.gain.value = 0.16; this.gain.connect(this.ctx.destination); } }
  reset(words: Word[], at: number) { this.said = words.findLastIndex((w) => w.start <= at); }
  say(words: Word[], at: number) {
    const i = words.findLastIndex((w) => w.start <= at); if (i === this.said || i < 0) return; this.said = i; if (!this.ctx || !this.gain) return;
    const { word, start, end } = words[i], beats = Math.max(1, (word.match(/[aeiouy]+/gi) ?? []).length), long = (end - start) / beats, falls = /[.!]$/.test(word) ? 0.8 : /\?$/.test(word) ? 1.25 : 1;
    for (let k = 0; k < beats; k++) {
      const t = this.ctx.currentTime + k * long, tone = this.ctx.createOscillator(), mouth = this.ctx.createBiquadFilter(), g = this.ctx.createGain(), pitch = 132 + ((word.charCodeAt(k % word.length) * 13) % 34);
      tone.type = "sawtooth"; tone.frequency.setValueAtTime(pitch, t); tone.frequency.linearRampToValueAtTime(pitch * falls * (k === beats - 1 ? 1 : 1.04), t + long); mouth.type = "bandpass"; mouth.Q.value = 2.4; mouth.frequency.setValueAtTime(420 + (word.charCodeAt(0) * 29) % 700, t); mouth.frequency.linearRampToValueAtTime(600 + (word.charCodeAt(word.length - 1) * 17) % 500, t + long);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.02); g.gain.setTargetAtTime(0, t + long * 0.6, 0.03); tone.connect(mouth).connect(g).connect(this.gain); tone.start(t); tone.stop(t + long + 0.12);
    }
  }
}
