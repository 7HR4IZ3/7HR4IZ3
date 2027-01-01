import { useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { road } from "./next";
import { GameTable } from "./project/components/game-table";
import { RoomSettingsPanel } from "./project/components/room-settings";
import { RulesLibrary } from "./project/components/rules-library";
import { ScreenHeader } from "./project/components/screen-header";
import { validateRoomConfiguration, type RoomSettings } from "./project/lib/rules";
import { table } from "./table";

declare const Demo: { place: "tv" | "page"; ready: () => void; did: (mood?: string) => void; after: (ms: number, fn: () => void) => () => void };
type Screen = "/game" | "/play" | "/rules";

/** The app's own rules panel, on a screen of its own: change what you like, then start a new game with it. */
function HouseRules({ start }: { start: (rules: RoomSettings) => void }) {
  const [rules, setRules] = useState(table.rules);
  const panel = useRef<HTMLFormElement>(null);
  const wrong = validateRoomConfiguration(2, rules);
  // A practice round keeps no running score, so knockout has nothing to count here.
  useLayoutEffect(() => { panel.current?.querySelector('option[value="knockout"]')?.remove(); }, []);
  return <main className="page-wrap page-builder house-rules">
    <ScreenHeader kicker="Practice" title="House rules" description="" action={<button className="button button-secondary" onClick={() => road.go("/game")} type="button">Back to game</button>} />
    <form className="panel form-panel lobby-panel builder-form" noValidate onSubmit={(event) => { event.preventDefault(); if (!wrong) start(rules); }} ref={panel}>
      <RoomSettingsPanel idPrefix="room" maxPlayers={2} onChange={(patch) => setRules((now) => ({ ...now, ...patch }))} settings={rules} />
      <div className="form-actions"><button className="button button-primary" disabled={Boolean(wrong)} type="submit">Start game</button></div>
    </form>
  </main>;
}

function App() {
  const [screen, setScreen] = useState<Screen>("/game");
  const [deal, setDeal] = useState(1);
  road.go = (href) => {
    // A finished round is over: coming back to the table deals again.
    if (document.querySelector("dialog[open]")) setDeal((now) => now + 1);
    setScreen(href as Screen); scrollTo(0, 0);
  };
  return <>
    <div hidden={screen !== "/game"}><GameTable key={deal} roomCode="practice" /></div>
    {screen === "/play" && <HouseRules start={(rules) => { table.rules = rules; setDeal((now) => now + 1); setScreen("/game"); scrollTo(0, 0); Demo.did("yes"); }} />}
    {screen === "/rules" && <RulesLibrary />}
  </>;
}
const root = document.getElementById("root")!;
createRoot(root).render(<App />);

/* What happens at the table reaches the site's crew, and a card that is out of reach comes into view. */
let said = ""; let ready = false;
new MutationObserver(() => {
  const message = root.querySelector(".arena-message")?.textContent ?? "";
  if (message && !ready) { ready = true; Demo.ready(); }
  if (message === said) return;
  said = message;
  if (/Round won|^Tender.*Amaka had|; You wins/.test(message)) Demo.did("wow");
  else if (/Amaka emptied|^Tender|Amaka wins/.test(message)) Demo.did("no");
  else if (/^You (called|stacked|blocked)|Amaka must defend/.test(message)) Demo.did("yes");
}).observe(root, { subtree: true, childList: true, characterData: true });

/* Every face is fetched while you look at the first hand, so none of them blinks in later. */
Demo.after(1500, () => { for (const [suit, values] of Object.entries({ circle: [1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14], triangle: [1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14], cross: [1, 2, 3, 5, 7, 10, 11, 13, 14], square: [1, 2, 3, 5, 7, 10, 11, 13, 14], star: [1, 2, 3, 4, 5, 7, 8], whot: [20] })) for (const value of values) new Image().src = `cards/${suit}-${value}.svg`; });
