import { shelf } from "./packages/appwrite";
import { SHEET, snapshot } from "./sample";
declare const Demo: { place: "tv" | "page" };
// The app reads its address when it starts: ?snapshot= opens a shared timesheet, ?url= fills in a CSV to load. A locked frame has no address of its own, so this one is kept here.
shelf.set("spring", { $id: "spring", ...snapshot() });
const view = globalThis.window; const first = new URLSearchParams({ snapshot: "spring", url: SHEET });
const location = { origin: "https://timetracker.example", pathname: "/", get search() { return `?${first}`; } };
export const window = { location, history: { replaceState() { /* the filters in the address */ } }, get innerWidth() { return view.innerWidth; } };
/** The app opens on Data. Here it opens on its chart. */
export const firstTab = "overview";
export const place = Demo.place;
