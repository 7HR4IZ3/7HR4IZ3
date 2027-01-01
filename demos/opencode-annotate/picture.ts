/** Stands in for html2canvas: paints an element's boxes, words and drawings onto a canvas. It knows only what the made-up page uses. */
const own = "[data-annotate-orb],[data-annotate-popup],[data-annotate-badge],[data-annotate-highlight],[data-annotate-selected-highlight],[data-annotate-drag-box],script,style";

export default async function html2canvas(root: HTMLElement, { scale = 1 }: { scale?: number }) {
  const canvas = document.createElement("canvas");
  const all = root === document.body;
  const box = root.getBoundingClientRect();
  const from = all ? { left: -scrollX, top: -scrollY } : box;
  canvas.width = Math.max(1, Math.round((all ? document.documentElement.scrollWidth : box.width) * scale));
  canvas.height = Math.max(1, Math.round((all ? document.documentElement.scrollHeight : box.height) * scale));
  const pen = canvas.getContext("2d")!;
  pen.scale(scale, scale); pen.translate(-from.left, -from.top);
  paint(root, pen);
  return canvas;
}
function paint(element: Element, pen: CanvasRenderingContext2D) {
  if (element.matches(own)) return;
  const style = getComputedStyle(element);
  const box = element.getBoundingClientRect();
  if (style.display === "none" || style.visibility === "hidden" || !box.width) return;
  pen.save();
  pen.globalAlpha *= Number(style.opacity);
  if (element instanceof SVGSVGElement) drawing(element, box, pen);
  else {
    const line = parseFloat(style.borderTopWidth);
    pen.beginPath(); pen.roundRect(box.left + line / 2, box.top + line / 2, box.width - line, box.height - line, Math.min(parseFloat(style.borderTopLeftRadius) || 0, box.height / 2));
    pen.fillStyle = style.backgroundColor; pen.fill();
    if (line && style.borderTopStyle !== "none") { pen.lineWidth = line; pen.strokeStyle = style.borderTopColor; pen.stroke(); }
    for (const child of element.childNodes) { if (child instanceof Element) paint(child, pen); else if (child instanceof Text) words(child, style, pen); }
  }
  pen.restore();
}
function words(text: Text, style: CSSStyleDeclaration, pen: CanvasRenderingContext2D) {
  const range = document.createRange();
  pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  pen.fillStyle = style.color; pen.textBaseline = "alphabetic";
  if ("letterSpacing" in pen) pen.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
  for (const { 0: word, index } of text.data.matchAll(/\S+/g)) {
    range.setStart(text, index); range.setEnd(text, index + word.length);
    const box = range.getBoundingClientRect(); const size = pen.measureText(word);
    const said = style.textTransform === "uppercase" ? word.toUpperCase() : style.textTransform === "lowercase" ? word.toLowerCase() : word;
    pen.fillText(said, box.left, box.top + (box.height - size.fontBoundingBoxAscent - size.fontBoundingBoxDescent) / 2 + size.fontBoundingBoxAscent);
    if (style.textDecorationLine.includes("underline")) pen.fillRect(box.left, box.bottom - 2, box.width, 1);
  }
}
function drawing(svg: SVGSVGElement, box: DOMRect, pen: CanvasRenderingContext2D) {
  const view = svg.viewBox.baseVal; const by = Math.min(box.width / view.width, box.height / view.height);
  pen.translate(box.left + (box.width - view.width * by) / 2, box.top + (box.height - view.height * by) / 2); pen.scale(by, by); pen.translate(-view.x, -view.y);
  for (const path of svg.querySelectorAll("path")) {
    const style = getComputedStyle(path); const shape = new Path2D(path.getAttribute("d")!);
    if (style.display === "none") continue;
    if (style.fill !== "none") { pen.fillStyle = style.fill; pen.fill(shape); }
    if (style.stroke !== "none") { pen.strokeStyle = style.stroke; pen.lineWidth = parseFloat(style.strokeWidth); pen.lineCap = "round"; pen.stroke(shape); }
  }
}
