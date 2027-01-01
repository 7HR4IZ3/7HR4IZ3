import { side } from "./setup";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import TransferlyApp from "./project/components/transferly-app";
import { history } from "./project/lib/history";
import { samples, type Sample } from "./samples";

declare const Demo: { place: "tv" | "page"; after: (ms: number, fn: () => void) => () => void; ready: () => void; did: (mood?: string) => void };
const screen = document.getElementById(side)!;
const view = screen.querySelector<HTMLElement>(".view")!;
createRoot(view).render(<TransferlyApp />);

/* ---------- the files on this screen, once there is somewhere to send them ---------- */
const made = new Map<string, Promise<File>>();
const file = (sample: Sample) => { if (!made.has(sample.name)) made.set(sample.name, sample.make()); return made.get(sample.name)!; };
/** Drops a file on the app the way a person would. */
async function drop(target: HTMLElement | null | undefined, sample: Sample) {
  const dataTransfer = new DataTransfer();
  dataTransfer.items.add(await file(sample));
  target?.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer }));
}
const held = window as unknown as { __held?: Sample };
const list = samples[side];
const small: Record<string, string> = {};
/** Drawn soon after the page opens, so they are there when the two connect. */
const drawn = Promise.all(list.filter((sample) => sample.icon === "image").map(async (sample) => {
  await new Promise<void>((done) => { Demo.after(700, done); });
  const image = await createImageBitmap(await file(sample)); const canvas = document.createElement("canvas"); canvas.width = 104; canvas.height = 104;
  canvas.getContext("2d")!.drawImage(image, (image.width - image.height) / 2, 0, image.height, image.height, 0, 0, 104, 104);
  small[sample.name] = canvas.toDataURL("image/jpeg", 0.85);
}));
function Shelf() {
  const [files, setFiles] = useState(small);
  useEffect(() => void drawn.then(() => setFiles({ ...small })), []);
  return <>{list.map((sample) => (
    <button aria-label={`Send ${sample.name}`} className="sample" draggable key={sample.name} onClick={() => void drop(view.querySelector<HTMLElement>(".drop"), sample)} onDragEnd={() => { held.__held = undefined; }} onDragStart={(event) => { held.__held = sample; void file(sample); event.dataTransfer.setData("text/plain", sample.name); event.dataTransfer.effectAllowed = "copy"; }} type="button">
      <span className={`thumb thumb-${sample.icon}`}>{files[sample.name] ? <img alt="" draggable={false} src={files[sample.name]} /> : sample.icon === "audio" ? <svg viewBox="0 0 24 24" aria-hidden><path d="M2 11v2M6 8v8M10 4v16M14 7v10M18 9.5v5M22 11v2" /></svg> : sample.icon === "text" ? <b /> : null}</span>
      <span className="sample-name">{sample.name}</span>
    </button>
  ))}</>;
}
const shelf = screen.querySelector<HTMLElement>(".shelf")!;
const shelves = createRoot(shelf);
view.addEventListener("drop", (event) => { const sample = held.__held; if (!event.isTrusted || !sample) return; event.preventDefault(); event.stopPropagation(); held.__held = undefined; void drop(event.target as HTMLElement, sample); }, true);

/* ---------- what the site's crew hears, and the first picture ---------- */
let open = false;
const look = () => {
  // Two apps on one page would share the name of the code field, and a label would reach the wrong one.
  const field = view.querySelector<HTMLInputElement>("#peer-code"); const label = view.querySelector<HTMLLabelElement>("label[for=peer-code]");
  if (field) field.id = `peer-code-${side}`;
  if (label) label.htmlFor = `peer-code-${side}`;
  const now = Boolean(view.querySelector(".drop"));
  if (now === open) return;
  open = now; shelf.hidden = !now; screen.classList.toggle("paired", now);
  if (now) { shelves.render(<Shelf />); view.scrollTop = 0; if (side === "a") Demo.did("yes"); } else shelves.render(null);
};
new MutationObserver(look).observe(view, { childList: true, subtree: true });
let arrived = 0;
history.subscribe(() => { const now = history.list().filter((one) => one.direction === "in" && one.status === "done").length; if (now > arrived) Demo.did("wow"); arrived = now; });
view.addEventListener("click", (event) => { if ((event.target as HTMLElement).closest(".request .ghost-button")) Demo.did("no"); }, true);

if (side === "b") {
  const codes = () => ["a", "b"].map((id) => document.querySelector(`#${id} .code:not(.code-loading)`)?.textContent?.replace(/\D/g, ""));
  const wait = () => {
    const [near, far] = codes();
    if (!near || !far) { setTimeout(wait, 30); return; }
    // The small television opens on the question: one screen has asked, the other can answer.
    if (Demo.place === "tv") { const field = document.querySelector<HTMLInputElement>("#a .otp input")!; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, far); field.dispatchEvent(new Event("input", { bubbles: true })); }
    Demo.ready();
  };
  wait();
}
