/** Starts the app's own main.ts on a stand-in phone. When it opens its frame on http://localhost:4759, where the real app finds VS Code's server, it gets the page in app/workbench.ts. */
import { open } from "./app/workbench";
const make = document.createElement.bind(document), ask = window.fetch.bind(window), ADDRESS = "http://localhost:4759";
window.fetch = async (to, ...rest) => (String(to) === ADDRESS ? new Response(null, { status: 200 }) : ask(to, ...rest));
document.createElement = ((name: string, ...rest: []) => {
  if (name !== "iframe") return make(name, ...rest); document.createElement = make; const box = make("div") as any; let src = ""; Object.defineProperty(box, "src", { get: () => src, set: (to) => { src = to; setTimeout(() => { open(box); box.onload?.(); Demo.did("yes"); }, 350); } }); return box;
}) as typeof document.createElement;
void import("./project/main"); Demo.after(60, () => Demo.ready());
