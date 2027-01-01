/** The three wallpapers, drawn to fit whatever size the desktop is. */
function dice(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
const n = (v: number) => Math.round(v * 10) / 10;

/** A torn brush edge between two points, closed down to the bottom of the picture. */
function torn(w: number, h: number, from: number, to: number, rough: number, seed: number, bend = 0) {
  const roll = dice(seed), steps = Math.ceil(w / 5); let d = `M-9 ${h + 9}L-9 ${n(from)}`;
  for (let i = 0; i <= steps; i++) { const t = i / steps; d += `L${n(t * w)} ${n(from + (to - from) * t + Math.sin(t * Math.PI) * bend + (roll() - 0.5) * rough * (roll() > 0.9 ? 3 : 1))}`; }
  return `${d}L${w + 9} ${n(to)}L${w + 9} ${h + 9}Z`;
}
/** A brush stroke round a circle: heavy where it starts, thin and dry where it ends. */
function ring(x: number, y: number, r: number, thick: number, seed: number) {
  const roll = dice(seed), out: string[] = [], back: string[] = [], from = -2.15, all = 5.9;
  for (let i = 0; i <= 120; i++) { const t = i / 120, a = from + all * t, half = thick * (0.56 - 0.44 * t) * (0.9 + Math.sin(t * 9) * 0.12) + (roll() - 0.5) * thick * 0.07, mid = r + Math.sin(t * 5) * r * 0.012; out.push(`${n(x + Math.cos(a) * (mid + half))} ${n(y + Math.sin(a) * (mid + half))}`); back.unshift(`${n(x + Math.cos(a) * (mid - half))} ${n(y + Math.sin(a) * (mid - half))}`); }
  let dry = ""; for (let k = 0; k < 7; k++) { const off = (k - 3) * thick * 0.085, start = 0.6 + roll() * 0.22; let d = ""; for (let i = 0; i <= 26; i++) { const t = start + (1.02 - start) * i / 26, a = from + all * t; d += `${i ? "L" : "M"}${n(x + Math.cos(a) * (r + off))} ${n(y + Math.sin(a) * (r + off))}`; } dry += `<path d="${d}" stroke-width="${n(thick * (0.015 + roll() * 0.03))}" stroke="#000" fill="none"/>`; }
  return `<path d="M${out.join("L")}L${back.join("L")}Z" fill="#fff"/>${dry}`;
}
const birds = (x: number, y: number, s: number, ink: string) => `<g fill="none" stroke="${ink}" stroke-width="2.600" stroke-linecap="round" transform="translate(${n(x)} ${n(y)}) scale(${n(s * 10) / 10})"><path d="M0 0q9 -9 16 1q8 -10 18 -2"/><path d="M52 -26q7 -7 12 1q6 -8 14 -2"/><path d="M36 24q6 -6 10 1q5 -7 12 -2"/></g>`;

/** Someone walking into the wind with a staff and a lantern. 260 by 460, feet at the bottom. */
const walker = (ink: string, paper: string, glow: string) => `
<g stroke-linejoin="round" stroke-linecap="round">
 <g id="body" fill="${ink}">
  <path d="M206 92L232 452" stroke="${ink}" stroke-width="7" fill="none"/>
  <path d="M150 128C176 128 196 142 212 168L204 186C186 168 170 160 148 162Z"/>
  <path d="M96 318L84 420L62 436L66 448L112 448L122 336ZM140 318L158 418L146 438L150 450L198 448L190 434L176 424L172 316Z"/>
  <path d="M92 118C62 168 44 246 28 352L46 342L54 362L74 346L88 372L106 350L124 370L140 350L160 366L172 344L192 352C186 262 180 178 158 120C140 106 112 104 92 118Z"/>
  <path d="M104 84C102 104 110 120 128 120C144 120 150 104 148 84Z"/>
  <path d="M28 92C70 74 98 42 124 22C150 42 180 72 228 90C170 110 86 112 28 92Z"/>
  <path d="M98 112C40 92 -18 108 -74 84C-112 68 -140 78 -176 62C-142 96 -112 92 -84 110C-36 136 30 122 92 138Z"/>
  <path d="M96 128C54 140 20 168 -30 166C-62 164 -84 180 -112 182C-82 200 -56 190 -24 194C30 198 66 166 104 150Z"/>
 </g>
 <g fill="none" stroke="${paper}" stroke-width="3">
  <path d="M124 30C112 48 88 72 58 88M124 30C122 52 116 76 104 96M124 30C130 54 138 76 152 96M124 30C142 50 168 74 198 88" stroke-width="2"/>
  <path d="M44 93C90 104 168 104 212 91"/>
  <path d="M106 158C92 206 78 264 72 326M124 166C122 214 114 280 108 332M144 160C152 214 156 270 154 342M162 178C172 228 178 280 178 330"/>
  <path d="M84 196C78 218 70 240 66 262M134 220C134 244 134 266 132 290" stroke-width="5"/>
  <path d="M84 118C34 108 -20 116 -66 100C-96 88 -118 88 -140 78M90 140C50 152 16 180 -28 180C-54 180 -72 186 -90 186" stroke-width="2.400"/>
  <path d="M96 372L90 414M156 366L170 412" stroke-width="2.400"/>
 </g>
 <path d="M206 96L236 104L236 116" fill="none" stroke="${ink}" stroke-width="4"/>
 <path d="M226 116H246L251 128V156L246 166H226L221 156V128Z" fill="${ink}"/><path d="M229 128H243V156H229Z" fill="${glow}"/>
</g>`;
const stand = (x: number, foot: number, tall: number, inner: string, flip = false) => flip ? `<g transform="translate(${n(x + tall * 0.56)} ${n(foot - tall)}) scale(${-n(tall / 455 * 1000) / 1000} ${n(tall / 455 * 1000) / 1000})">${inner}</g>` : `<g transform="translate(${n(x)} ${n(foot - tall)}) scale(${n(tall / 455 * 1000) / 1000})">${inner}</g>`;

function ink(w: number, h: number) {
  const thin = w < h, unit = Math.min(w * (thin ? 1.1 : 0.62), h), cx = thin ? w * 0.56 : w > 700 ? w * 0.675 : w * 0.79, cy = thin ? h * 0.57 : h * 0.5, left = thin ? h * 0.9 : h * 0.86, right = thin ? h * 0.6 : h * 0.5, foot = left + (right - left) * ((cx + unit * 0.02) / w) + unit * 0.035, tall = unit * (thin ? 0.62 : 0.53), roll = dice(77);
  let grass = ""; for (let i = 0; i < w / 9; i++) { const x = roll() * w, top = left + (right - left) * x / w, y = top + 14 + roll() ** 2 * (h - top), s = 7 + roll() * 16; grass += `M${n(x)} ${n(y)}q${n(-s * 0.5)} ${n(-s * 0.55)} ${n(-s * (1.1 + roll() * 0.7))} ${n(-s * 0.5)}`; }
  const hill = torn(w, h, left, right, 5, 41), round = (on: string, off: string) => ring(cx, cy, unit * (thin ? 0.35 : w > 700 ? 0.315 : 0.3), unit * 0.08, 9).replace(/#fff/g, on).replace(/stroke="#000"/g, `stroke="${off}"`);
  return `<defs><clipPath id="c"><path d="${hill}"/></clipPath></defs><rect width="${w}" height="${h}" fill="#fff"/>${round("#000", "#fff")}<path d="${hill}" fill="#000"/><g clip-path="url(#c)">${round("#fff", "#000")}</g><path d="${grass}" stroke="#fff" stroke-width="1.700" fill="none" stroke-linecap="round" opacity=".85"/>
  ${stand(cx - tall * 0.28, foot, tall, `<g stroke="#fff" stroke-width="15" stroke-linejoin="round">${walker("#fff", "none", "#fff")}</g>${walker("#000", "#fff", "#fff")}`, !thin && w <= 700)}${birds(thin ? w * 0.08 : w * 0.5, thin ? h * 0.42 : h * 0.15, unit / 620, "#000")}`;
}
function night(w: number, h: number) {
  const roll = dice(5), thin = w < h, unit = Math.min(w, h); let stars = ""; for (let i = 0; i < 130; i++) stars += `<circle cx="${n(roll() * w)}" cy="${n(roll() ** 1.4 * h * 0.75)}" r="${n(0.5 + roll() ** 4 * 1.7)}" opacity="${n(0.35 + roll() * 0.65)}"/>`;
  const mx = w * (thin ? 0.72 : 0.8), my = h * (thin ? 0.48 : 0.3), r = unit * (thin ? 0.16 : 0.13);
  return `<defs><linearGradient id="n" x2="0" y2="1"><stop stop-color="#070b1c"/><stop offset=".62" stop-color="#1d2b57"/><stop offset="1" stop-color="#4a5a92"/></linearGradient><radialGradient id="g"><stop stop-color="#dfe7ff" stop-opacity=".34"/><stop offset="1" stop-color="#dfe7ff" stop-opacity="0"/></radialGradient></defs>
  <rect width="${w}" height="${h}" fill="url(#n)"/><g fill="#fff">${stars}</g><circle cx="${n(mx)}" cy="${n(my)}" r="${n(r * 3)}" fill="url(#g)"/><circle cx="${n(mx)}" cy="${n(my)}" r="${n(r)}" fill="#f3f0dc"/><g fill="#d9d5bd"><circle cx="${n(mx - r * 0.35)}" cy="${n(my - r * 0.2)}" r="${n(r * 0.2)}"/><circle cx="${n(mx + r * 0.3)}" cy="${n(my + r * 0.36)}" r="${n(r * 0.27)}"/><circle cx="${n(mx + r * 0.25)}" cy="${n(my - r * 0.45)}" r="${n(r * 0.11)}"/></g>
  <path d="${torn(w, h, h * 0.78, h * 0.62, 3, 12, -h * 0.07)}" fill="#26345f"/><path d="${torn(w, h, h * 0.7, h * 0.84, 4, 23, h * 0.05)}" fill="#16203f"/><path d="${torn(w, h, h * 0.92, h * 0.8, 5, 31, -h * 0.02)}" fill="#0a0f22"/>${stand(w * (thin ? 0.5 : 0.66), h * (thin ? 0.895 : 0.86), unit * 0.2, walker("#050814", "#1f2b50", "#ffcf6b"))}`;
}
function heat(w: number, h: number) {
  const thin = w < h, unit = Math.min(w, h);
  return `<defs><linearGradient id="h" x2="0" y2="1"><stop stop-color="#f7b267"/><stop offset="1" stop-color="#f4845f"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#h)"/><circle cx="${n(w * (thin ? 0.62 : 0.74))}" cy="${n(h * (thin ? 0.56 : 0.46))}" r="${n(unit * 0.25)}" fill="#fff0d0"/>
  <path d="${torn(w, h, h * 0.66, h * 0.72, 1, 3, -h * 0.06)}" fill="#e5675b"/><path d="${torn(w, h, h * 0.84, h * 0.64, 1, 4, h * 0.06)}" fill="#bd4458"/><path d="${torn(w, h, h * 0.82, h * 0.93, 1, 6, -h * 0.03)}" fill="#6f2448"/>${stand(w * (thin ? 0.52 : 0.68), h * (thin ? 0.845 : 0.83), unit * 0.23, walker("#3a0f31", "#8d3050", "#ffd98a"))}${birds(w * (thin ? 0.14 : 0.52), h * (thin ? 0.44 : 0.22), unit / 800, "#7c2d3c")}`;
}
export const walls = { ink, night, heat };
export type Wall = keyof typeof walls;
let count = 0;
/** The names inside each picture are made its own, so two can share a page. */
export function draw(wall: Wall, w: number, h: number) { const own = `w${++count}`; return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${walls[wall](w, h).replace(/id="(\w)"/g, `id="${own}$1"`).replace(/url\(#(\w)\)/g, `url(#${own}$1)`).replace(/ id="body"/g, "")}</svg>`; }
