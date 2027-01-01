import { buildDeck, createCard, isPlayable, shuffle } from "./project/lib/cards";

/** Numbers from a seed, in place of chance. */
export const seeded = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** bun seed.ts : looks for a first deal with a Whot, a 2 to defend with, and a Pick Two coming back at you. */
if (import.meta.main) {
  const was = Math.random; const good: number[] = []; const top = createCard("circle", 4);
  for (let seed = 1; seed < 400000 && good.length < 8; seed += 1) {
    Math.random = seeded(seed);
    const rest = shuffle(buildDeck().filter((card) => card.id !== top.id)); const you = rest.slice(0, 6); const them = rest.slice(6, 12); const market = rest.slice(12);
    const balls = you.filter((card) => card.suit === "circle");
    if (you.filter((card) => card.suit === "whot").length !== 1 || you.filter((card) => card.value === 2).length !== 1 || balls.length !== 2 || you.some((card) => card.value === 4) || balls.some((card) => [1, 2, 5, 8, 14].includes(card.value))) continue;
    if (!balls.every((ball) => them.find((card) => isPlayable(card, ball))?.id === "circle-2-0")) continue;
    if (them.filter((card) => card.value === 2).length !== 1 || new Set(you.map((card) => card.suit)).size < 4) continue;
    good.push(seed); console.log(seed, you.map((card) => card.id).join(" "), "|", them.map((card) => card.id).join(" "), "|", market.slice(-4).map((card) => card.id).join(" "));
  }
  Math.random = was;
}
