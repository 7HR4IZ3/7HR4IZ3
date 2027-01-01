/** A file the app hands to the browser. A frame on this site can't save files, so it opens on the screen. */
export type Saved = { name: string; pages?: string[]; text?: string };
let listener: (file: Saved) => void = () => {};
export const onSaved = (fn: (file: Saved) => void) => { listener = fn; };
export const saved = (name: string, file: Omit<Saved, "name">) => listener({ name, ...file });
const blobs = new Map<string, Blob>();
/** Catches the app's own "make a link and press it" downloads. */
export function catchDownloads() {
  const make = URL.createObjectURL.bind(URL); URL.createObjectURL = (blob: Blob) => { const url = make(blob); blobs.set(url, blob); return url; };
  const click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function press(this: HTMLAnchorElement) { const blob = blobs.get(this.href); if (!this.download || !blob) { click.call(this); return; } const name = this.download; blobs.delete(this.href); void blob.text().then((text) => saved(name, { text })); };
}
