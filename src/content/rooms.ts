import type { Project } from "@/content/projects";

/** How big each window is, on a laptop and on a phone, and where a row of them goes round the circle. */
export type Size = { w: number; h: number; ws: number; hs: number };
export const REACH = { wide: 1150, small: 620 };
const FLOOR = { wide: 352 - 128, small: 322 - 104 };

/** Projects with a small working version of themselves. */
export const working: Record<string, Size> = {
  openhub: { w: 620, h: 440, ws: 320, hs: 424 },
  edgepad: { w: 580, h: 372, ws: 320, hs: 290 },
  macland: { w: 580, h: 396, ws: 320, hs: 376 },
  "whot-arena": { w: 500, h: 436, ws: 320, hs: 420 },
  satchel: { w: 590, h: 392, ws: 320, hs: 420 },
  hoot: { w: 330, h: 440, ws: 312, hs: 420 },
  "kaizen-code": { w: 330, h: 440, ws: 312, hs: 420 },
  cashflow: { w: 300, h: 456, ws: 288, hs: 430 },
  "motion-cues": { w: 300, h: 456, ws: 288, hs: 430 },
};

/** The size that suits a picture. */
export function pictureSize(width: number, height: number): Size {
  const ratio = width / height;
  const within = (w: number, h: number) => { const wide = Math.min(w, h * ratio); return [Math.round(wide), Math.round(wide / ratio)] as const; };
  const [w, h] = within(680, 448);
  const [ws, hs] = within(308, 412);
  return { w: w + 14, h: h + 14, ws: ws + 12, hs: hs + 12 };
}
export const sizeOf = (project: Project | undefined): Size => {
  if (project && working[project.slug]) return working[project.slug];
  return project?.media ? pictureSize(project.media.width, project.media.height) : { w: 340, h: 360, ws: 300, hs: 340 };
};

export type Spot = Size & { x: number; xs: number };
/** Lay windows out side by side, with the first one to see in the middle. */
export function arrange(sizes: Size[], first = 0): Spot[] {
  const along = (width: (size: Size) => number, gap: number) => {
    let edge = 0;
    const middles = sizes.map((size) => { const middle = edge + width(size) / 2; edge += width(size) + gap; return middle; });
    return middles.map((middle) => Math.round(middle - (middles[first] ?? 0)));
  };
  const wide = along((size) => size.w, 84);
  const small = along((size) => size.ws, 13);
  return sizes.map((size, index) => ({ ...size, x: wide[index], xs: small[index] }));
}

const rest = (h: number, floor: number) => Math.min(-18, floor - h / 2);
/** What a window's style needs so that it stands in the right place before any script has run. */
export function standing(spot: Spot) {
  return {
    "--x": `${(spot.x / REACH.wide).toFixed(5)}rad`, "--y": `${rest(spot.h, FLOOR.wide)}px`, "--w": `${spot.w}px`, "--h": `${spot.h}px`,
    "--xs": `${(spot.xs / REACH.small).toFixed(5)}rad`, "--ys": `${rest(spot.hs, FLOOR.small)}px`, "--ws": `${spot.ws}px`, "--hs": `${spot.hs}px`,
  } as Record<string, string>;
}
export const boxOf = (spot: Spot) => [spot.x, spot.w, spot.h, spot.xs, spot.ws, spot.hs].join(",");
