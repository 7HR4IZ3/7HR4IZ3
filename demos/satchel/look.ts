/** Satchel's icons and device drawings, ported from satchel/app/look.blood. */
export const TINT: Record<string, string> = { iphone: "#FFA36B", mac: "#8FB2FF", laptop: "#6FD3A4", other: "#D19BE8" };
const p = (d: string, w = 1.5) => `<path d="${d}" stroke-width="${w}"/>`;
const GLYPH = {
  Cross: p("M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5"),
  Pin: p("M5.8 2.8H10.2M6.5 2.8L6.1 7.2L4.4 9.2H11.6L9.9 7.2L9.5 2.8M8 9.2V13.4"),
  Bin: p("M3.4 4.6H12.6M6.4 4.6V2.9H9.6V4.6M4.7 4.6L5.3 13.2H10.7L11.3 4.6"),
  Eye: p("M2.01 8.05A7.4 7.4 0 0113.99 8.05M13.99 7.95A7.4 7.4 0 012.01 7.95") + `<circle cx="8" cy="8" r=".9" stroke-width="1.8"/>`,
  Open: p("M9.4 3.2H12.8V6.6M12.8 3.2L9 7M6.6 12.8H3.2V9.4M3.2 12.8L7 9"),
  Search: `<circle cx="7" cy="7" r="4.2" stroke-width="1.5"/>` + p("M10.2 10.2L13.2 13.2"),
  Pause: p("M5.8 4V12M10.2 4V12", 2), Play: p("M5.5 3.6V12.4L12.2 8Z"), Check: p("M3.6 8.4L6.8 11.4L12.4 4.8"),
  /* The two below are only on the made-up devices. */
  Copy: `<rect x="5.500" y="5.500" width="8" height="8" rx="1.800" stroke-width="1.5"/>` + p("M10.5 5.5V4A1.5 1.5 0 009 2.500H4A1.500 1.500 0 002.500 4V9A1.500 1.500 0 004 10.500H5.500"), Paste: `<rect x="3.500" y="3.500" width="9" height="10" rx="1.800" stroke-width="1.5"/>` + p("M6 3.500V2.500H10V3.500M8 6.500V11M6 9L8 11L10 9"),
};
export type Glyph = keyof typeof GLYPH;
export const glyph = (kind: Glyph) => `<svg viewBox="0 0 16 16" class="g">${GLYPH[kind]}</svg>`;
const box = (x: number, y: number, w: number, h: number, r: number) => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${r}"/>`;
export const device = (kind: string) => `<svg viewBox="0 0 26 26" class="d">${kind === "iphone" ? box(13, 13, 12.5, 21, 3.4) + `<path d="M11.600 5.800H14.400"/>` : kind === "mac" ? box(13, 11.5, 18, 12.5, 2.4) + `<path d="M11.400 6.200H14.600" stroke-width="2.400"/><path d="M2 21H24"/>` : kind === "laptop" ? box(13, 10, 17, 11.5, 1.8) + `<path d="M4.500 16L2.200 21.500H23.800L21.500 16"/>` : box(13, 13, 17, 17, 4)}</svg>`;
