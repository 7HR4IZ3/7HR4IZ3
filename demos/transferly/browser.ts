// What the locked frame keeps from a page and a browser tab has: files kept on the device, a clipboard, a camera, and somewhere for a saved file to open.
type Kit = { place: "tv" | "page"; still: boolean; frame: (fn: () => void) => () => void; every: (ms: number, fn: () => void) => () => void };
declare const Demo: Kit;
const give = (on: object, name: string, value: unknown) => Object.defineProperty(on, name, { value, configurable: true });

/** The screen somebody touched last, which is where a saved file opens. */
let used: HTMLElement | null = null;

function storage() {
  const kept = new Map<string, Blob>();
  const handle = (name: string) => ({
    getFile: async () => kept.get(name)!,
    createWritable: async () => { const parts: BlobPart[] = []; return { write: async (part: BlobPart) => void parts.push(part), close: async () => void kept.set(name, new Blob(parts)), abort: async () => undefined }; },
  });
  const folder = { getFileHandle: async (name: string, options?: { create?: boolean }) => { if (!options?.create && !kept.has(name)) throw new Error("NotFoundError"); return handle(name); }, removeEntry: async (name: string) => void kept.delete(name) };
  return { persist: async () => true, getDirectory: async () => ({ getDirectoryHandle: async () => folder }) };
}

/** Points at the other screen, so the two can pair by QR code without a network, as the app does with a real camera. */
function camera() {
  const seen = (video: HTMLVideoElement) => [...document.querySelectorAll(".screen")].find((screen) => screen !== video.closest(".screen"))?.querySelector<SVGSVGElement>(".qr-svg svg");
  const getUserMedia = async () => {
    const canvas = document.createElement("canvas"); canvas.width = 480; canvas.height = 480;
    const pen = canvas.getContext("2d")!;
    const stream = canvas.captureStream(20);
    const dark = matchMedia("(prefers-color-scheme: dark)").matches;
    let at = 0;
    const draw = () => {
      if (stream.getTracks().every((track) => track.readyState === "ended")) { stop(); return; }
      at += Demo.still ? 0 : 1 / 60;
      const view = [...document.querySelectorAll("video")].find((video) => video.srcObject === stream);
      pen.setTransform(1, 0, 0, 1, 0, 0); pen.fillStyle = dark ? "#0d0d0d" : "#8b867c"; pen.fillRect(0, 0, 480, 480);
      pen.setTransform(1, 0, 0, 1, 240 + Math.sin(at * 1.3) * 7, 240 + Math.cos(at * 1.7) * 6); pen.rotate(-0.07 + Math.sin(at) * 0.02);
      const screen = view?.closest(".screen"); const wide = screen && view!.clientWidth > view!.clientHeight * 1.5; const size = wide ? 190 : 270;
      pen.fillStyle = dark ? "#1d1d1c" : "#f6f6f4"; pen.beginPath(); pen.roundRect(-size * 0.68, -size * 1.1, size * 1.36, size * 2.2, 34); pen.fill();
      const code = view && seen(view); const path = code?.querySelector("path[stroke]")?.getAttribute("d");
      if (code && path) {
        const cells = code.viewBox.baseVal.width;
        pen.fillStyle = "#fff"; pen.beginPath(); pen.roundRect(-size / 2, -size / 2, size, size, 12); pen.fill();
        pen.translate(-size / 2, -size / 2); pen.scale(size / cells, size / cells); pen.strokeStyle = "#111"; pen.lineWidth = 1.02; pen.stroke(new Path2D(path));
      }
    };
    const stop = Demo.frame(draw);
    draw();
    return stream;
  };
  give(navigator, "mediaDevices", { getUserMedia });
  const since = new WeakMap<Element, number>();
  give(window, "BarcodeDetector", class { async detect(video: HTMLVideoElement) { const code = seen(video); if (!code) return []; if (!since.has(code)) since.set(code, Date.now()); return Date.now() - since.get(code)! > 1500 ? [{ rawValue: code.dataset.text }] : []; } });
}

/** A saved file opens over the screen that saved it, since a locked frame can't put it in a downloads folder. */
async function show(screen: HTMLElement, address: string, name: string) {
  const blob = await (await fetch(address)).blob();
  const end = /\.(\w+)$/.exec(name)?.[1].toLowerCase() ?? "";
  const kind = /^(png|jpe?g|gif|webp|svg|avif|bmp)$/.test(end) ? "image" : /^(wav|mp3|m4a|ogg|flac)$/.test(end) ? "audio" : /^(mp4|webm|mov)$/.test(end) ? "video" : /^(txt|md|json|csv|js|ts|tsx|css|html|py|ya?ml|log)$/.test(end) ? "text" : "";
  const url = URL.createObjectURL(end === "svg" ? new Blob([blob], { type: "image/svg+xml" }) : blob);
  const back = document.activeElement as HTMLElement | null;
  const view = document.createElement("div"); view.className = "opened"; view.setAttribute("role", "dialog"); view.setAttribute("aria-label", name);
  const bar = document.createElement("div"); bar.className = "opened-bar";
  const title = document.createElement("p"); title.textContent = name;
  const shut = document.createElement("button"); shut.type = "button"; shut.className = "icon-button small-icon"; shut.setAttribute("aria-label", "Close " + name);
  shut.innerHTML = '<svg width="16" height="16" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"/></svg>';
  const body = document.createElement("div"); body.className = "opened-body";
  if (kind === "text") { const text = document.createElement("pre"); text.tabIndex = 0; text.textContent = (await blob.text()).slice(0, 20000); body.append(text); }
  else if (kind) { const media = document.createElement(kind === "image" ? "img" : kind) as HTMLImageElement & HTMLVideoElement; media.src = url; if (kind === "image") media.alt = name; else media.controls = true; body.append(media); }
  else body.append(Object.assign(document.createElement("p"), { className: "muted", textContent: name }));
  const close = () => { view.remove(); URL.revokeObjectURL(url); back?.focus({ preventScroll: true }); };
  shut.onclick = close;
  view.onclick = (event) => { if (event.target === body || event.target === view) close(); };
  view.onkeydown = (event) => { if (event.key === "Escape") { event.preventDefault(); close(); } };
  bar.append(title, shut); view.append(bar, body);
  screen.querySelector(".opened")?.remove(); screen.append(view); shut.focus({ preventScroll: true });
}

export function startBrowser() {
  give(navigator, "serviceWorker", { register: async () => undefined });
  give(navigator, "storage", storage());
  give(window, "showDirectoryPicker", undefined);
  give(window, "confirm", () => true);
  let copied = "";
  give(navigator, "clipboard", { writeText: async (text: string) => {
    copied = text;
    const back = document.activeElement as HTMLElement | null; const box = document.createElement("textarea");
    box.value = text; box.style.cssText = "position:fixed;opacity:0;font-size:16px"; document.body.append(box); box.select();
    try { document.execCommand("copy"); } catch { /* kept above */ }
    box.remove(); back?.focus({ preventScroll: true });
  }, readText: async () => copied });
  // The app puts the cursor in the code field when it opens, which would pull the site's page to the demo.
  const match = window.matchMedia.bind(window);
  window.matchMedia = (query: string) => match(query === "(pointer: fine)" ? "not all" : query);
  const every = new Map<number, () => void>(); let next = 1e6;
  Object.assign(window, { setInterval: (fn: () => void, ms: number) => { next += 1; every.set(next, Demo.every(ms, fn)); return next; }, clearInterval: (id: number) => { every.get(id)?.(); every.delete(id); } });
  camera();
  for (const name of ["pointerdown", "keydown", "click"]) document.addEventListener(name, (event) => { const screen = (event.target as Element).closest?.<HTMLElement>(".screen"); if (screen) used = screen; }, true);
  document.addEventListener("click", (event) => {
    const link = (event.target as Element).closest?.<HTMLAnchorElement>("a[download]");
    if (!link || !used) return;
    event.preventDefault();
    void show(used, link.href, link.download);
  }, true);
}
