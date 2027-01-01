/** Pieces of the page that get knocked crooked: big words, titles and numerals. Only how they are drawn changes, never the layout. */
export type Piece = { el: HTMLElement; kind: "Word" | "Title" | "Number"; x: number; y: number; w: number; h: number; turn: number; most: number; knocked: number; box: HTMLElement | null };
export const PIECES = "h1 .word, #contact-title .word, h2[data-part=text], .frontpage-project__index";

export function readPiece(el: HTMLElement, top: number): Piece | null {
  const range = document.createRange();
  range.selectNodeContents(el);
  const boxes = [...range.getClientRects()].filter((box) => box.width > 2);
  if (!boxes.length || el.closest("[data-wait], .cargo")) return null;
  const x = Math.min(...boxes.map((box) => box.left));
  const y = Math.min(...boxes.map((box) => box.top)) + top;
  const w = Math.max(...boxes.map((box) => box.right)) - x;
  const h = Math.max(...boxes.map((box) => box.bottom)) + top - y;
  const kind = el.classList.contains("word") ? "Word" : el.tagName === "H2" ? "Title" : "Number";
  // A long title turns less, so its ends stay off the lines around it.
  const most = Math.min(kind === "Number" ? 16 : 7, (Math.atan(24 / (w / 2)) * 180) / Math.PI);
  return { el, kind, x, y, w, h, turn: 0, most: Math.max(1.6, most), knocked: 0, box: null };
}
export function tilt(piece: Piece, turn: number) {
  piece.turn = turn;
  const { el } = piece;
  if (!turn) { el.style.rotate = ""; el.style.transformOrigin = ""; delete el.dataset.crooked; }
  else {
    if (el.dataset.crooked === undefined) { el.dataset.crooked = ""; if (piece.kind !== "Word") { const box = el.getBoundingClientRect(); el.style.transformOrigin = `${(piece.x + piece.w / 2 - box.left).toFixed(0)}px 50%`; } }
    el.style.rotate = `${turn.toFixed(2)}deg`;
  }
  if (piece.box) piece.box.style.rotate = `${turn.toFixed(2)}deg`;
}
/** The dashed frame with handles that a drawing program puts round what you have picked. */
export function frame(piece: Piece, home: HTMLElement) {
  const box = document.createElement("i");
  box.className = "pick";
  const pad = 5;
  Object.assign(box.style, { left: `${piece.x - pad}px`, top: `${piece.y - pad}px`, width: `${piece.w + pad * 2}px`, height: `${piece.h + pad * 2}px`, rotate: `${piece.turn.toFixed(2)}deg` });
  for (let index = 0; index < 4; index += 1) box.append(document.createElement("b"));
  piece.box = box;
  home.append(box);
}
/** The line of code for it: the page's own words, with how far off it is. */
export function codeFor(piece: Piece) {
  const text = (piece.el.textContent ?? "").trim();
  return `<${piece.kind} rotate="${piece.turn.toFixed(1).replace("-0.0", "0.0")}">${text.length > 20 ? `${text.slice(0, 19).trim()}…` : text}</${piece.kind}>`;
}
