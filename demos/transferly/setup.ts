// Runs before any of the app's own code. app.js is loaded twice, once for each screen, so each has its own copy of everything, as two browsers would. What sits between them is made once.
import { startBrowser } from "./browser";
import { startLink, tryReal } from "./link";
import { startServer } from "./server";

const home = "https://pairing.transferly.demo";
process.env.NEXT_PUBLIC_SIGNAL_URL = home;
const world = window as unknown as { __screens?: number };
if (!world.__screens) { startBrowser(); startServer(home, tryReal); startLink(); }
world.__screens = (world.__screens ?? 0) + 1;
export const side = document.currentScript?.dataset.screen ?? "a";
