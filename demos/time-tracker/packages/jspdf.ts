// jsPDF and its table plugin, as far as the project uses them. The project places every line, in millimetres on A4; here the pages are drawn on the screen instead of saved.
import { saved } from "../saved";
type Shade = [number, number, number]; const MM = 25.4 / 72; const HIGH = 1.15;
const css = (shade: Shade) => `rgb(${shade})`; const safe = (text: string) => text.replace(/[&<>]/g, (one) => `&#${one.charCodeAt(0)};`);
const pen = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
const long = (text: string, size: number, bold: boolean) => { pen!.font = `${bold ? "bold " : ""}100px Helvetica, Arial, sans-serif`; return (pen!.measureText(text).width / 100) * size * MM; };
export default class jsPDF {
  internal = { pageSize: { width: 210, height: 297 } }; lastAutoTable = { finalY: 0 };
  private pages: string[][] = [[]]; private ink: Shade = [0, 0, 0]; private paint: Shade = [0, 0, 0]; private size = 16; private bold = false;
  declare autoTable: (options: Table) => void;
  private put(mark: string) { this.pages.at(-1)!.push(mark); }
  setTextColor(...shade: Shade) { this.ink = shade; } setFillColor(...shade: Shade) { this.paint = shade; } setFontSize(size: number) { this.size = size; } setFont(_: unknown, style: string) { this.bold = style === "bold"; }
  addPage() { this.pages.push([]); }
  rect(x: number, y: number, w: number, h: number, _kind?: string) { this.put(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${css(this.paint)}"/>`); }
  text(words: string | string[], x: number, y: number, { align = "left" }: { align?: string } = {}) { [words].flat().forEach((line, at) => this.put(`<text x="${x}" y="${(y + at * this.size * MM * HIGH).toFixed(2)}" font-size="${(this.size * MM).toFixed(3)}" fill="${css(this.ink)}"${this.bold ? ' font-weight="700"' : ""} text-anchor="${{ left: "start", center: "middle", right: "end" }[align]}">${safe(String(line))}</text>`)); }
  save(name: string) { saved(name, { pages: this.pages.map((marks) => `<svg viewBox="0 0 210 297" role="img" aria-label="Page">${marks.join("")}</svg>`) }); }
  /** The plugin's striped table: a filled head, every other row tinted, columns as wide as their words, and words that wrap when they must. */
  table({ head, body, startY, margin, styles, headStyles }: Table) {
    const was = { ink: this.ink, paint: this.paint, size: this.size, bold: this.bold }; const pad = 5 * MM; const left = margin.left ?? 40 * MM; const room = 210 - left - (margin.right ?? 40 * MM); const { fontSize } = styles;
    const need = head[0]!.map((_, col) => Math.max(...[...head, ...body].map((row, at) => long(row[col]!, fontSize, at === 0))) + pad * 2); const all = need.reduce((a, b) => a + b, 0);
    const widest = need.indexOf(Math.max(...need)); const wide = all <= room ? need.map((one) => one + (room - all) * (one / all)) : need.map((one, at) => (at === widest ? one - (all - room) : one));
    const wrap = (text: string, width: number, bold: boolean) => { const out: string[] = []; let line = ""; for (const word of text.split(" ")) { if (line && long(`${line} ${word}`, fontSize, bold) > width) { out.push(line); line = word; } else line = line ? `${line} ${word}` : word; } return [...out, line]; };
    let y = startY; this.size = fontSize;
    const draw = (row: string[], kind: "head" | "odd" | "even") => {
      const cells = row.map((text, col) => wrap(text, wide[col]! - pad * 2 + 0.01, kind === "head")); const tall = Math.max(...cells.map((one) => one.length)) * fontSize * MM * HIGH + pad * 2;
      if (y + tall > 297 - 40 * MM) { this.addPage(); y = 40 * MM; if (kind !== "head") draw(head[0]!, "head"); }
      if (kind !== "even") { this.paint = kind === "head" ? headStyles.fillColor : [245, 245, 245]; this.rect(left, y, room, tall); }
      this.ink = kind === "head" ? (headStyles.fillColor[0] > 180 ? [60, 60, 60] : [255, 255, 255]) : [80, 80, 80]; this.bold = kind === "head"; let x = left; cells.forEach((lines, col) => { this.text(lines, x + pad, y + pad + fontSize * MM * 0.86); x += wide[col]!; }); y += tall;
    };
    draw(head[0]!, "head"); body.forEach((row, at) => draw(row, at % 2 ? "even" : "odd")); this.lastAutoTable = { finalY: y }; Object.assign(this, was);
  }
}
type Table = { head: string[][]; body: string[][]; startY: number; margin: { left?: number; right?: number }; styles: { fontSize: number }; headStyles: { fillColor: Shade } };
