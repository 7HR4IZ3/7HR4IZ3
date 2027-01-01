"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { useScene } from "@/components/scene";

type Suit = "circle" | "triangle" | "cross" | "square" | "star";
type Card = { id: string; suit: Suit; value: number };
const shapes: Record<Suit, string> = {
  circle: "M50 24a26 26 0 1 0 .1 0z", triangle: "M50 24 78 74H22z", square: "M25 25h50v50H25z",
  cross: "M40 23h20v17h17v20H60v17H40V60H23V40h17z", star: "m50 20 8.4 18.5 20.2 2.3-15 13.700 4.100 19.900L50 64.4 32.3 74.4l4.100-19.900-15-13.700 20.2-2.3z",
};
const names: Record<Suit, string> = { circle: "Circle", triangle: "Triangle", cross: "Cross", square: "Square", star: "Star" };
/** The numbers each shape has in the real deck, without the wild cards. */
const numbers: Record<Suit, number[]> = { circle: [1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14], triangle: [1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14], cross: [1, 2, 3, 5, 7, 10, 11, 13, 14], square: [1, 2, 3, 5, 7, 10, 11, 13, 14], star: [1, 2, 3, 4, 5, 7, 8] };
const shuffled = <T,>(list: T[]) => { const out = [...list]; for (let at = out.length - 1; at > 0; at -= 1) { const to = Math.floor(Math.random() * (at + 1)); [out[at], out[to]] = [out[to], out[at]]; } return out; };
type Game = { market: Card[]; top: Card; mine: Card[]; held: Card[]; turn: "me" | "her"; won: "me" | "her" | null };

const c = (suit: Suit, value: number): Card => ({ id: `${suit}-${value}`, suit, value });
/** The first hand is the one in the app's own picture, so the page is the same for everybody. */
function deal(fresh = false): Game {
  const all = (Object.keys(numbers) as Suit[]).flatMap((suit) => numbers[suit].map((value) => c(suit, value)));
  const mine = fresh ? [] : [c("square", 1), c("square", 14), c("triangle", 14), c("cross", 13), c("cross", 2), c("circle", 4)];
  const top = c("square", 7);
  const rest = all.filter((card) => card.id !== top.id && !mine.some((one) => one.id === card.id));
  const deck = fresh ? shuffled(rest) : rest.sort((a, b) => ((a.value * 7 + a.suit.length * 5) % 17) - ((b.value * 7 + b.suit.length * 5) % 17));
  const hand = fresh ? deck.splice(0, 6) : mine;
  const held = deck.splice(0, 6);
  return { market: deck, top, mine: hand, held, turn: "me", won: null };
}
const fits = (card: Card, top: Card) => card.suit === top.suit || card.value === top.value;

function Face({ card }: { card: Card }) {
  return (
    <svg viewBox="0 0 100 150" aria-hidden="true">
      <rect x="1" y="1" width="98" height="148" rx="9" fill="#fffdf5" stroke="#e5dfcf" strokeWidth="1.5" />
      <text x="11" y="23">{card.value}</text><path d={shapes[card.suit]} transform="translate(6 26) scale(.16)" />
      <path d={shapes[card.suit]} transform="translate(0 25)" />
      <g transform="rotate(180 50 75)"><text x="11" y="23">{card.value}</text><path d={shapes[card.suit]} transform="translate(6 26) scale(.16)" /></g>
    </svg>
  );
}
const Back = () => <svg viewBox="0 0 100 150" aria-hidden="true"><rect x="1" y="1" width="98" height="148" rx="9" fill="#fffdf5" /><rect x="6" y="6" width="88" height="138" rx="6" fill="#723b42" /><g className="whot__word"><text x="50" y="70" textAnchor="middle">Whot</text><text x="50" y="70" textAnchor="middle" transform="rotate(180 50 75)">Whot</text></g></svg>;

/** A hand of Whot against the crew. Match the shape or the number. 1 goes again, 2 makes them pick two, 14 sends them to market. */
export function Whot() {
  const { stage } = useScene();
  const [game, setGame] = useState<Game>(() => deal());
  const play = (card: Card, who: "me" | "her") => setGame((now) => {
    if (now.won) return now;
    const hand = (who === "me" ? now.mine : now.held).filter((one) => one.id !== card.id);
    let other = who === "me" ? now.held : now.mine;
    const market = [...now.market];
    const draw = card.value === 2 ? 2 : card.value === 14 ? 1 : 0;
    other = [...other, ...market.splice(0, draw)];
    const again = card.value === 1;
    const next = { ...now, market, top: card, turn: again ? who : who === "me" ? "her" as const : "me" as const, won: hand.length ? null : who };
    return who === "me" ? { ...next, mine: hand, held: other } : { ...next, held: hand, mine: other };
  });
  const fetch = (who: "me" | "her") => setGame((now) => {
    if (now.won || now.turn !== who) return now;
    const market = [...now.market];
    const card = market.shift();
    if (!card) return { ...now, turn: who === "me" ? "her" : "me" };
    return who === "me" ? { ...now, market, mine: [...now.mine, card], turn: "her" } : { ...now, market, held: [...now.held, card], turn: "me" };
  });
  useEffect(() => {
    if (game.won) { stage?.everyone(game.won === "me" ? "cheer" : "wave", 2.6); return; }
    if (game.turn !== "her") return;
    const timer = setTimeout(() => { const card = game.held.find((one) => fits(one, game.top)); if (card) play(card, "her"); else fetch("her"); }, 850);
    return () => clearTimeout(timer);
  }, [game, stage]);

  return (
    <div className="whot" data-turn={game.won ? "over" : game.turn} data-won={game.won ?? undefined}>
      <div className="whot__hers" role="img" aria-label={`The crew holds ${game.held.length} cards`}>{game.held.slice(0, 12).map((card) => <Back key={card.id} />)}</div>
      <div className="whot__table">
        <button type="button" className="whot__card" aria-label={`Pick from the market, ${game.market.length} left`} disabled={game.turn !== "me" || !!game.won} onClick={() => fetch("me")}><Back /></button>
        <div className="whot__card whot__top" key={game.top.id} role="img" aria-label={`On the table: ${names[game.top.suit]} ${game.top.value}`}><Face card={game.top} /></div>
        {game.won && <button type="button" className="whot__again" onClick={() => setGame(deal(true))} aria-label={game.won === "me" ? "You won. Deal again" : "The crew won. Deal again"}><Icon name={game.won === "me" ? "party" : "again"} size={26} /></button>}
      </div>
      <div className="whot__mine" role="group" aria-label="Your hand">
        {game.mine.map((card) => <button type="button" className="whot__card" key={card.id} data-fits={fits(card, game.top) || undefined} disabled={game.turn !== "me" || !!game.won || !fits(card, game.top)} aria-label={`${names[card.suit]} ${card.value}`} onClick={() => play(card, "me")}><Face card={card} /></button>)}
      </div>
      <p className="sr-only" role="status">{game.won ? (game.won === "me" ? "You won." : "The crew won.") : game.turn === "me" ? `Your turn. On the table: ${names[game.top.suit]} ${game.top.value}.` : ""}</p>
    </div>
  );
}
