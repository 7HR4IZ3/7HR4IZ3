import sprite from "./project/web/standard.svg" with { type: "text" };

/**
 * cm-chessboard's place: the same squares, colours, pieces and events, for the project's own <ChessboardJs>.
 * It also marks where a picked-up piece may go, and in anti-chess which pieces have to take, from the engine's list of legal moves.
 */
export const COLOR = { white: "w", black: "b" };
export const BORDER_TYPE = { none: "none", thin: "thin", frame: "frame" };
export const INPUT_EVENT_TYPE = { moveInputStarted: "moveInputStarted", validateMoveInput: "validateMoveInput", moveInputCanceled: "moveInputCanceled", moveInputFinished: "moveInputFinished", movingOverSquare: "movingOverSquare" };
export const hints = { moves: new Set<string>(), must: false };
declare const Demo: { still: boolean };
type Ask = (event: { type: string; squareFrom?: string; squareTo?: string }) => boolean;
type Piece = { code: string; square: string; el: SVGSVGElement };
const names: Record<string, string> = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
const boards = new WeakMap<HTMLElement, Chessboard>();
const read = (fen: string) => { const out = new Map<string, string>(); fen.split(" ")[0].split("/").forEach((row, at) => { let file = 0; for (const one of row) { if (/\d/.test(one)) file += Number(one); else { out.set(`${"abcdefgh"[file]}${8 - at}`, `${one === one.toUpperCase() ? "w" : "b"}${one.toLowerCase()}`); file += 1; } } }); return out; };

export class Chessboard {
  private el = document.createElement("div"); private squares = new Map<string, HTMLButtonElement>(); private pieces: Piece[] = [];
  private ask: Ask | null = null; private side = "w"; private view = "w"; private picked = ""; private gone = false; private focus = "e2";
  constructor(box: HTMLElement, props: { position: string; orientation: string }) {
    // The app makes its board again for every position. Going on with the same one lets the pieces slide.
    const was = boards.get(box);
    if (was) { was.gone = false; was.turn(props.orientation); void was.setPosition(props.position, true); return was; }
    boards.set(box, this); this.view = props.orientation;
    if (!document.getElementById("wk")) { const store = document.createElement("div"); store.hidden = true; store.innerHTML = sprite.replace(/<\?xml[^>]*\?>/, ""); document.body.append(store); }
    this.el.className = "cm-chessboard default"; this.el.setAttribute("role", "group"); this.el.setAttribute("aria-label", "Chess board");
    for (let at = 0; at < 64; at += 1) {
      const button = document.createElement("button"); button.type = "button"; button.tabIndex = -1; this.el.append(button);
      button.addEventListener("click", (event) => { const square = button.dataset.square!; if (event.detail === 0 || (this.picked && !this.mine(square))) this.press(square); });
      button.addEventListener("focus", () => { this.focus = button.dataset.square!; this.tabs(); });
    }
    this.el.addEventListener("pointerdown", (event) => this.grab(event));
    this.el.addEventListener("keydown", (event) => this.keys(event));
    box.append(this.el); this.turn(props.orientation, true); void this.setPosition(props.position, false);
  }
  private turn(view: string, force = false) {
    if (view === this.view && !force) return; this.view = view; this.squares.clear();
    [...this.el.querySelectorAll("button")].forEach((button, at) => { const file = view === "w" ? at % 8 : 7 - (at % 8); const rank = view === "w" ? 7 - Math.floor(at / 8) : Math.floor(at / 8); const square = `${"abcdefgh"[file]}${rank + 1}`; button.dataset.square = square; button.className = `square ${(file + rank) % 2 ? "white" : "black"}`; button.innerHTML = `${at % 8 === 0 ? `<i class="rank">${rank + 1}</i>` : ""}${at > 55 ? `<i class="file">${"abcdefgh"[file]}</i>` : ""}`; this.squares.set(square, button); });
    for (const piece of this.pieces) this.put(piece); this.tabs();
  }
  private spot(square: string) { const file = "abcdefgh".indexOf(square[0]); const rank = Number(square[1]) - 1; return this.view === "w" ? [file, 7 - rank] : [7 - file, rank]; }
  private put(piece: Piece) { const [x, y] = this.spot(piece.square); piece.el.style.transform = `translate(${x * 100}%,${y * 100}%)`; }
  private make(code: string, square: string): Piece { const el = document.createElementNS("http://www.w3.org/2000/svg", "svg"); el.setAttribute("viewBox", "0 0 40 40"); el.setAttribute("aria-hidden", "true"); el.classList.add("piece"); el.innerHTML = `<use href="#${code}"/>`; const piece = { code, square, el }; this.put(piece); this.el.append(el); return piece; }
  async setOrientation(view: string) { this.turn(view); }
  async setPosition(fen: string, animated = true) {
    const want = read(fen); this.el.classList.toggle("quick", !animated || Demo.still);
    const stay = this.pieces.filter((piece) => want.get(piece.square) === piece.code); const loose = this.pieces.filter((piece) => !stay.includes(piece));
    for (const piece of stay) want.delete(piece.square);
    const next = [...stay];
    for (const [square, code] of want) {
      const near = loose.filter((piece) => piece.code === code).sort((a, b) => this.far(a.square, square) - this.far(b.square, square))[0];
      if (near) { loose.splice(loose.indexOf(near), 1); near.square = square; near.el.style.zIndex = "3"; setTimeout(() => { near.el.style.zIndex = ""; }, 220); this.put(near); next.push(near); } else next.push(this.make(code, square));
    }
    for (const piece of loose) { piece.el.classList.add("taken"); setTimeout(() => piece.el.remove(), 190); }
    this.pieces = next; this.pick(""); this.label();
  }
  private far(a: string, b: string) { return Math.hypot(a.charCodeAt(0) - b.charCodeAt(0), a.charCodeAt(1) - b.charCodeAt(1)); }
  private at(square: string) { return this.pieces.find((piece) => piece.square === square); }
  private label() { for (const [square, button] of this.squares) { const piece = this.at(square); button.setAttribute("aria-label", piece ? `${square}, ${piece.code[0] === "w" ? "white" : "black"} ${names[piece.code[1]]}` : square); } this.marks(); }
  private tabs() { for (const [square, button] of this.squares) button.tabIndex = square === this.focus ? 0 : -1; }
  enableMoveInput(ask: Ask, side = "w") { this.ask = ask; this.side = side; this.el.classList.add("input-enabled"); this.marks(); queueMicrotask(() => this.marks()); }
  disableMoveInput() { this.ask = null; this.el.classList.remove("input-enabled"); this.pick(""); }
  destroy() { this.gone = true; queueMicrotask(() => { if (this.gone) this.el.remove(); }); }

  private pick(square: string) { this.picked = square; this.marks(); }
  private marks() { for (const [square, button] of this.squares) { button.classList.toggle("from", square === this.picked); button.classList.toggle("to", Boolean(this.ask && this.picked && hints.moves.has(`${this.picked}${square}`))); button.classList.toggle("take", Boolean(this.at(square))); button.classList.toggle("must", Boolean(this.ask && hints.must && !this.picked && [...hints.moves].some((move) => move.startsWith(square)))); } }
  private mine(square: string) { return this.ask && this.at(square)?.code[0] === this.side; }
  private press(square: string) {
    if (!this.ask) return;
    if (this.picked === square) return this.pick("");
    if (this.picked && !this.mine(square)) { if (!this.go(this.picked, square)) this.pick(""); return; }
    if (this.mine(square)) { this.pick(square); this.ask({ type: INPUT_EVENT_TYPE.moveInputStarted, squareFrom: square }); if (![...hints.moves].some((move) => move.startsWith(square))) this.refuse(square); }
  }
  /** Asks the app; if the move isn't legal the piece goes back, and the pieces that may move show themselves. */
  private go(from: string, to: string) { const ok = this.ask?.({ type: INPUT_EVENT_TYPE.validateMoveInput, squareFrom: from, squareTo: to }) ?? false; if (!ok) this.refuse(from); return ok; }
  private refuse(square: string) { if (Demo.still) return; this.at(square)?.el.firstElementChild?.animate([{ transform: "none" }, { transform: "translateX(-2px)" }, { transform: "translateX(2px)" }, { transform: "none" }], 180); if (hints.must) for (const button of this.squares.values()) if ([...hints.moves].some((move) => move.startsWith(button.dataset.square!))) button.animate([{ boxShadow: "inset 0 0 0 4px #10b981" }, { boxShadow: "inset 0 0 0 0 #10b981" }], 700); }
  private grab(event: PointerEvent) {
    const button = (event.target as HTMLElement).closest("button"); if (!button || event.button) return; const from = button.dataset.square!;
    const before = this.picked; let moved = false; const piece = this.mine(from) ? this.at(from) : undefined; const room = this.el.getBoundingClientRect(); const size = room.width / 8;
    const over = (one: PointerEvent) => { const x = Math.floor((one.clientX - room.left) / size); const y = Math.floor((one.clientY - room.top) / size); return [...this.squares.keys()].find((square) => { const [a, b] = this.spot(square); return a === x && b === y; }); };
    if (!piece) return;
    if (before !== from) this.press(from);
    button.setPointerCapture(event.pointerId);
    const move = (one: PointerEvent) => { if (!moved && Math.hypot(one.clientX - event.clientX, one.clientY - event.clientY) < 5) return; moved = true; piece.el.classList.add("held"); piece.el.style.transform = `translate(${one.clientX - room.left - size / 2}px,${one.clientY - room.top - size * (one.pointerType === "touch" ? 1 : 0.5)}px)`; };
    const drop = (one: PointerEvent) => {
      button.removeEventListener("pointermove", move); button.removeEventListener("pointerup", drop); button.removeEventListener("pointercancel", drop); piece.el.classList.remove("held");
      if (!moved) { if (before === from) this.pick(""); return; }
      const to = one.type === "pointerup" ? over(one) : undefined; this.put(piece);
      if (to && to !== from) { if (this.go(from, to)) { piece.el.style.transform = ""; piece.square = to; this.put(piece); const hit = this.pieces.find((each) => each !== piece && each.square === to); if (hit) { hit.el.remove(); this.pieces.splice(this.pieces.indexOf(hit), 1); } } } this.pick("");
    };
    button.addEventListener("pointermove", move); button.addEventListener("pointerup", drop); button.addEventListener("pointercancel", drop);
  }
  private keys(event: KeyboardEvent) {
    const step: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }; const way = step[event.key];
    if (event.key === "Escape" && this.picked) { event.preventDefault(); return this.pick(""); } if (!way) return;
    event.preventDefault(); const [x, y] = this.spot(this.focus); const next = [...this.squares.keys()].find((square) => { const [a, b] = this.spot(square); return a === x + way[0] && b === y + way[1]; }); if (next) this.squares.get(next)!.focus();
  }
}
