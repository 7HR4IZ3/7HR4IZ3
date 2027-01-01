/** What someone is thinking, as a small drawing over their head, and the small things they throw about. */
const line = 'fill="none" stroke="#14110c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
const DUCK = '<path d="M5 15c0 5 4 7 8 7 5 0 8-3 8-8-3 1-5 0-6-1 2-1 3-3 3-5a5 5 0 0 0-10 0c0 2 1 3 1 4-2 0-4 1-4 3Z" fill="#f4bd3f" stroke="#14110c" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 7 3 8l4 3Z" fill="#ef5b2a" stroke="#14110c" stroke-width="1.5" stroke-linejoin="round"/><circle cx="11.5" cy="7.5" r="1.3" fill="#14110c"/>';
const ICONS = {
  bang: '<path d="M12 4v9" fill="none" stroke="#c43d12" stroke-width="4.4" stroke-linecap="round"/><circle cx="12" cy="19.5" r="2.4" fill="#c43d12"/>',
  ask: `<path d="M8 8a4 4 0 1 1 6 3.6c-1.6.9-2 1.7-2 3.2" ${line}/><circle cx="12" cy="19.6" r="1.9" fill="#14110c"/>`,
  dots: '<circle cx="5.5" cy="12" r="2.2" fill="#14110c"/><circle cx="12" cy="12" r="2.2" fill="#14110c"/><circle cx="18.5" cy="12" r="2.2" fill="#14110c"/>',
  cross: '<path d="M9.5 3.500c.6 4-2 6.5-6 6M20.5 9.500c-4 .6-6.5-2-6-6M14.5 20.500c-.6-4 2-6.5 6-6M3.5 14.500c4-.6 6.5 2 6 6" fill="none" stroke="#c43d12" stroke-width="3" stroke-linecap="round"/>',
  sweat: `<path d="M12 3c4 5.5 6 8 6 11.500a6 6 0 0 1-12 0C6 11 8 8.5 12 3Z" fill="#fff" stroke="#14110c" stroke-width="2.4" stroke-linejoin="round"/>`,
  spark: '<path d="m12 2 2.6 7.400L22 12l-7.4 2.600L12 22l-2.6-7.400L2 12l7.4-2.600Z" fill="#ef5b2a" stroke="#14110c" stroke-width="1.8" stroke-linejoin="round"/>',
  heart: '<path d="M12 20S3.5 14.5 3.5 8.800A4.6 4.6 0 0 1 12 6.500a4.6 4.6 0 0 1 8.5 2.300C20.5 14.5 12 20 12 20Z" fill="#ef5b2a" stroke="#14110c" stroke-width="2" stroke-linejoin="round"/>',
  tick: `<path d="m4.5 12.5 5 5 10-11" ${line.replace("2.6", "3.6")}/>`,
  letter: `<path d="M3 6h18v12H3Zm0 0 9 7 9-7" ${line.replace("2.6", "2")}/>`,
  card: '<rect x="6" y="3" width="12" height="18" rx="2" fill="#fff" stroke="#14110c" stroke-width="2"/><circle cx="12" cy="12" r="3.2" fill="#ef5b2a"/>',
  duck: DUCK,
};
export type Icon = keyof typeof ICONS;
export function icon(name: Icon) {
  const el = document.createElement("i");
  el.className = "emote"; el.dataset.icon = name;
  el.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20">${ICONS[name]}</svg>`;
  return el;
}
export function duckling() {
  const el = document.createElement("i");
  el.className = "duckling";
  el.innerHTML = `<svg viewBox="0 0 24 24" width="30" height="30">${DUCK}</svg>`;
  return el;
}
export type Bits = "letter" | "card" | "bolt" | "star" | "panel";
/** Small shapes that fly out from a point and fall. */
export function scatter(home: HTMLElement, kind: Bits, x: number, y: number, count: number, reach = 90) {
  for (let index = 0; index < count; index += 1) {
    const el = document.createElement("i");
    el.className = "bit"; el.dataset.bit = kind; el.dataset.odd = String(index % 3);
    home.append(el);
    const way = ((index + 0.5) / count - 0.5) * 2;
    const dx = way * reach * (0.7 + Math.random() * 0.6);
    const up = reach * (0.5 + Math.random() * 0.6) * (1.1 - Math.abs(way) * 0.5);
    const spin = (Math.random() - 0.5) * 500;
    const at = (a: number, b: number, turn: number, size = 1) => `translate(${(x + a).toFixed(1)}px,${(y + b).toFixed(1)}px) rotate(${turn.toFixed(0)}deg) scale(${size})`;
    const gone = () => el.remove();
    void el.animate([
      { transform: at(0, 0, 0, 0.3), opacity: 1, easing: "cubic-bezier(.1,.7,.4,1)" },
      { transform: at(dx * 0.6, -up, spin * 0.5), opacity: 1, offset: 0.35, easing: "cubic-bezier(.5,0,.8,.6)" },
      { transform: at(dx, 40 + Math.random() * 24, spin), opacity: 0 },
    ], { duration: 900 + Math.random() * 500, delay: index * 18, fill: "backwards" }).finished.then(gone, gone);
  }
}
/** Something handed from one place to another. */
export function pass(home: HTMLElement, el: HTMLElement, from: { x: number; y: number }, to: { x: number; y: number }, high: number, seconds: number) {
  home.append(el);
  const spot = (k: number, turn: number, size = 1) => `translate(${(from.x + (to.x - from.x) * k).toFixed(1)}px,${(from.y + (to.y - from.y) * k - Math.sin(k * Math.PI) * high).toFixed(1)}px) rotate(${turn}deg) scale(${size})`;
  const frames = [0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => ({ transform: spot(k, k * 360, 0.7 + k * 0.3) }));
  return el.animate(frames, { duration: seconds * 1000, fill: "forwards" }).finished.then(() => undefined, () => undefined);
}
