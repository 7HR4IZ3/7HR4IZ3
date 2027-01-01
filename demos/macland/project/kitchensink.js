// MACLand's kitchen sink (design/kitchensink/index.html), running as it is. Changes for this page, each marked VIEW or Demo:
// the size of the view and where the dock and windows rest come from VIEW, frames and timers come from the kit, the notification
// waits to be asked for, the opening layout is main.ts's, the motion sensor and error state buttons are left out,
// and a window that was just put down stays down.
import * as THREE from 'three';
export const VIEW = { fov: 52, wide: 70, dock: -21, home: 5.5, tools: true, sky: 4096 };
const deg = Math.PI / 180, R = 1.3, K = 0.00142, S = 2;   // 16 px ≈ 1° at 1.3 m (D37)
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (dt, r) => Math.min(1, dt * r);
const G = { lift: 0, liftT: 0, dim: 1, macDim: 1, macBlock: false, time: 0, dwellMs: 800, mode: 0, headset: false, env: 0, sky: 1 };

const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
stage.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 1000);
camera.rotation.order = 'YXZ';
const stereo = new THREE.StereoCamera(); stereo.eyeSep = 0.064;
const world = new THREE.Group(), user = new THREE.Group();
scene.add(world, user, camera);

// ---------- Environments (D53: pre-baked skyboxes) ----------
const PAL = [
  { top: '#040817', bottom: '#1D2F60', stars: 700, body: '#EEF2FB', br: 34, by: .62, glow: '#BFD1FF', m1: '#1A2650', m1r: '#0F1838', m2: '#111A3A', m2r: '#0C1533', lake: '#0A1230', line: '#3A4E86', refl: '#EEF2FB' },
  { top: '#171236', mid: '#6E3B6E', bottom: '#F08C5E', stars: 120, body: '#FFD9A6', br: 48, by: .88, glow: '#FFB27A', m1: '#3D2852', m1r: '#2C1D40', m2: '#24183C', m2r: '#1B1232', lake: '#2B2049', line: '#D08670', refl: '#FFC79A' },
  { top: '#4C82C3', bottom: '#CFE2F1', stars: 0, body: '#FFFFFF', br: 30, by: .42, glow: '#FFFFFF', m1: '#6E8FB6', m1r: '#5C7EA8', m2: '#4F6F99', m2r: '#46658E', lake: '#5A80AE', line: '#E4EEF7', refl: '#FFFFFF' }
];
const skyCache = [];
function skyTexture(i) {
  if (skyCache[i]) return skyCache[i];
  const P = PAL[i], W = VIEW.sky, H = VIEW.sky / 2, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), hz = H / 2;   // VIEW
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const g = x.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, P.top); if (P.mid) g.addColorStop(.62, P.mid); g.addColorStop(1, P.bottom);
  x.fillStyle = g; x.fillRect(0, 0, W, hz);
  for (let k = 0; k < P.stars; k++) { x.globalAlpha = .25 + rnd() * .7; x.fillStyle = '#DCE6FF'; x.beginPath(); x.arc(rnd() * W, rnd() * hz * .7, .6 + rnd() * 1.6, 0, 7); x.fill(); }
  const mx = W * .62, my = hz * P.by;
  x.globalAlpha = .08; x.fillStyle = P.glow; x.beginPath(); x.arc(mx, my, P.br * 4.5, 0, 7); x.fill();
  x.globalAlpha = .12; x.beginPath(); x.arc(mx, my, P.br * 2, 0, 7); x.fill();
  x.globalAlpha = 1; x.fillStyle = P.body; x.beginPath(); x.arc(mx, my, P.br, 0, 7); x.fill();
  const ridge = (amp, base, ph) => u => base + amp * (Math.sin(2 * Math.PI * (3 * u + ph)) * .5 + Math.sin(2 * Math.PI * (7 * u + ph * 2)) * .3 + Math.sin(2 * Math.PI * (17 * u + ph * 3)) * .2);
  x.fillStyle = P.lake; x.fillRect(0, hz, W, hz);
  for (const [f, top, refl] of [[ridge(70, 120, .1), P.m1, P.m1r], [ridge(45, 60, .37), P.m2, P.m2r]]) {
    x.fillStyle = top; x.beginPath(); x.moveTo(0, hz);
    for (let k = 0; k <= 512; k++) x.lineTo(k / 512 * W, hz - f(k / 512)); x.lineTo(W, hz); x.fill();
    x.fillStyle = refl; x.beginPath(); x.moveTo(0, hz);
    for (let k = 0; k <= 512; k++) x.lineTo(k / 512 * W, hz + f(k / 512) * .8); x.lineTo(W, hz); x.fill();
  }
  x.fillStyle = P.refl;
  for (let k = 0; k < 9; k++) { x.globalAlpha = .2 - k * .02; const w = 50 - k * 4 + rnd() * 20; x.fillRect(mx - w / 2, hz + 30 + k * 34, w, 3); }   // faint moon glitter
  x.globalAlpha = .5; x.fillStyle = P.line; x.fillRect(0, hz - 1, W, 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (skyCache[i] = t);
}
const skyMat = new THREE.MeshBasicMaterial({ map: skyTexture(0), side: THREE.BackSide });
scene.add(new THREE.Mesh(new THREE.SphereGeometry(400, 64, 32), skyMat));

// Soft shadow behind windows, for depth
const shadowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  for (let i = 0; i < 26; i++) { x.globalAlpha = .045; x.fillStyle = '#000'; x.beginPath(); x.roundRect(8 + i * 3, 8 + i * 3, 240 - i * 6, 240 - i * 6, 56 - i); x.fill(); }
  return new THREE.CanvasTexture(c);
})();

// ---------- Drawing helpers ----------
const ICON = {
  select: 'M5.5 12a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0M10.6 12a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0',
  scroll: 'M12 4v16M8.5 7.5L12 4l3.5 3.5M8.5 16.5L12 20l3.5-3.5',
  move: 'M12 4v16M4 12h16M9.5 6.5L12 4l2.5 2.5M9.5 17.5L12 20l2.5-2.5M6.5 9.5L4 12l2.5 2.5M17.5 9.5L20 12l-2.5 2.5',
  menu: 'M8 5h8a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM9 10h6M9 14h4',
  keys: 'M5.5 6.5h13a2.5 2.5 0 0 1 2.5 2.5v6a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 15V9a2.5 2.5 0 0 1 2.5-2.5zM7 10.5h.01M11 10.5h.01M15 10.5h.01M8 14h8',
  pause: 'M9.5 7v10M14.5 7v10', more: 'M6 12h.01M12 12h.01M18 12h.01', grid: 'M7 7h.01M12 7h.01M17 7h.01M7 12h.01M12 12h.01M17 12h.01M7 17h.01M12 17h.01M17 17h.01',
  plus: 'M12 5v14M5 12h14', share: 'M12 15V4M8 8l4-4 4 4M6 12v7h12v-7', compose: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  note: 'M7 4h10v16H7zM10 9h4M10 13h4', mail: 'M6 6h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM4 8l8 5 8-5',
  web: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M15 9l-2 4.5L8.5 15l2-4.5z', folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  music: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M19 16a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0',
  photo: 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 16l5-5 4 4 3-3 6 6M15.5 9.5h.01',
  cal: 'M5 6h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4',
  term: 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM7 10l3 2-3 2M12 15h5',
  chat: 'M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
  gear: 'M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1',
  film: 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM10 9l5 3-5 3z', mountain: 'M3 19l6-10 4 6 3-4 5 8zM16 6h.01',
  laptop: 'M5 6h14v9H5zM3 18h18', sliders: 'M5 8h8M17 8h2M15 6v4M5 16h2M11 16h8M9 14v4', x: 'M7 7l10 10M17 7L7 17', minus: 'M6 12h12',
  resize: 'M14 6h4v4M18 6l-6 6M10 18H6v-4M6 18l6-6', recenter: 'M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14M12 10.5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0-3M12 2v3M12 19v3M2 12h3M19 12h3',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0', click: 'M9 3v3M4.5 5.5l2 2M3 10h3M10 10l9 4-4 1.5L13.5 20z',
  play: 'M8 5l11 7-11 7z', back: 'M15 6l-6 6 6 6', fwd: 'M9 6l6 6-6 6', prev: 'M6 6v12M18 6l-9 6 9 6z', next: 'M18 6v12M6 6l9 6-9 6z',
  del: 'M9 5h11v14H9l-6-7zM13 10l4 4M17 10l-4 4', ret: 'M19 6v6H6M10 8l-4 4 4 4', kbdown: 'M5 4h14v9H5zM8 8h8M9 17l3 3 3-3',
  wifi: 'M4 10a11 11 0 0 1 16 0M7.5 13.5a6 6 0 0 1 9 0M12 17.5h.01', bt: 'M7 7l10 10-5 4V3l5 4L7 17', bell: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 20.5h4',
  wave: 'M3 12h4l2-5 4 10 2-5h6', ibeam: 'M9 4h6M9 20h6M12 4v16', up: 'M12 18V6M7 11l5-5 5 5', down: 'M12 6v12M7 13l5 5 5-5',
  copy: 'M8 8h11v11H8zM5 16V5h11', moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z', lock: 'M7 11h10v9H7zM9 11V8a3 3 0 0 1 6 0v3',
  thermo: 'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0zM12 9v7', person: 'M12 3.5a1.8 1.8 0 1 0 0 .01M5 8l7 1.2L19 8M12 9.2V14l-3 6M12 14l3 6', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', search: 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M20 20l-4.8-4.8'
};
const P2 = {}; for (const k in ICON) P2[k] = new Path2D(ICON[k]);
function icon(x, name, cx, cy, col, size = 24, fill = false) {
  x.save(); x.translate(cx - size / 2, cy - size / 2); x.scale(size / 24, size / 24);
  if (fill) { x.fillStyle = col; x.fill(P2[name]); }
  else { x.strokeStyle = col; x.lineWidth = name === 'grid' || name === 'more' ? 3.2 : 1.8; x.lineCap = x.lineJoin = 'round'; x.stroke(P2[name]); }
  x.restore();
}
function glass(x, w, h, r, a = .58, lit = false) {
  x.beginPath(); x.roundRect(1, 1, w - 2, h - 2, r);
  x.fillStyle = `rgba(24,34,64,${a})`; x.fill();
  const g = x.createLinearGradient(0, 0, w * .55, h); g.addColorStop(0, 'rgba(255,255,255,.11)'); g.addColorStop(.55, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fill();
  x.strokeStyle = `rgba(255,255,255,${lit ? .36 : .2})`; x.lineWidth = 1.5; x.stroke();
  x.save(); x.beginPath(); x.roundRect(1.5, 1.5, w - 3, h - 3, r); x.clip();
  x.strokeStyle = 'rgba(255,255,255,.38)'; x.lineWidth = 1; x.beginPath(); x.moveTo(r, 2); x.lineTo(w - r, 2); x.stroke(); x.restore();
}
const pill = (x, X, Y, w, h, r, fill) => { x.beginPath(); x.roundRect(X, Y, w, h, r); x.fillStyle = fill; x.fill(); };
const disc = (x, cx, cy, r, fill) => { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = fill; x.fill(); };
const F = (s, wgt = 400) => `${wgt} ${s}px Inter, system-ui, sans-serif`;
const MONO = s => `${s}px ui-monospace, Menlo, Consolas, monospace`;
function text(x, s, X, Y, size, col = '#fff', wgt = 400, maxW = 0) {
  x.font = F(size, wgt); x.fillStyle = col;
  if (maxW && x.measureText(s).width > maxW) { while (s.length > 1 && x.measureText(s + '…').width > maxW) s = s.slice(0, -1); s += '…'; }
  x.fillText(s, X, Y);
}
const HOV = 'rgba(255,255,255,.14)', SEL = 'rgba(255,255,255,.2)';

// ---------- Panels: canvas-textured planes, hit-tested by uv ----------
const panels = [];
class Panel {
  constructor(o) {
    Object.assign(this, { dist: R, layer: world, yaw: 0, pitch: 0, order: 0, vis: 1, target: 1 }, o);
    this.cv = document.createElement('canvas'); this.cv.width = this.w * S; this.cv.height = this.h * S;
    this.x = this.cv.getContext('2d'); this.x.scale(S, S);
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const k = K * this.dist / R;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(this.w * k, this.h * k), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, opacity: this.vis }));
    this.mesh.renderOrder = this.order; this.mesh.userData.p = this; this.mesh.visible = this.vis > .01;
    (this.parent || this.layer).add(this.mesh);
    if (this.local) this.mesh.position.set(...this.local); else this.place();
    this.uid = panels.length; panels.push(this); this.redraw();
  }
  place() {
    const { yaw, pitch, dist } = this;
    this.mesh.position.set(-Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, -Math.cos(yaw) * Math.cos(pitch) * dist);
    this.mesh.rotation.order = 'YXZ'; this.mesh.rotation.set(pitch, yaw, 0);
  }
  redraw() { this.x.clearRect(0, 0, this.w, this.h); this.draw(this.x, this); this.tex.needsUpdate = true; }
  at(uv) { const px = uv.x * this.w, py = (1 - uv.y) * this.h; return (this.regions?.() || []).find(r => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h); }
  show(on) { this.target = on ? 1 : 0; }
  enabled() {
    if (!this.mesh.visible) return false;
    if (this.win) return this.win.state === 'open' && this.win.vis > .8 && G.dim > .9 && !this.win.err && !G.macBlock;
    return this.vis > .6;
  }
  dwellMs() { return this.dwell ? this.dwell * (this.scaled ? G.dwellMs / 800 : 1) : G.dwellMs; }
}
let hover = null, hoverUV = null;
const isHover = (p, id) => hover && hover.p === p && hover.r && hover.r.id === id;
const gazed = p => hover && hover.p === p;
const redrawAll = () => panels.forEach(p => p.redraw());

// ---------- App state ----------
const NOTES = [
  { f: 'Travel', t: 'Trip to Lagos', items: ['Book hotel', 'Charge power bank', 'Print boarding pass'], done: [true, false, false], text: '' },
  { f: 'Work', t: 'Sprint review', items: ['Demo gaze keyboard', 'Measure AX latency', 'Write release notes'], done: [false, true, false], text: '' },
  { f: 'Recipes', t: 'Jollof rice', items: ['Tomatoes and peppers', 'Long-grain rice', 'Smoked paprika'], done: [true, true, false], text: '' },
  { f: 'Ideas', t: 'Spatial OS', items: ['Focus lens', 'Window snapping', 'Hand pinch later'], done: [false, false, false], text: '' }
];
const MAIL = [['Flight times', 'Friday itinerary attached'], ['Team sync', 'Notes from today'], ['Invoice #204', 'Paid, thank you'], ['Design review', 'New mockups are up'],
  ['Weekend', 'Beach on Saturday?'], ['Build passed', 'All four jobs are green'], ['Hotel booking', 'Confirmed for 3 nights'], ['Newsletter', 'This week in spatial']];
const FILES = ['Documents', 'Downloads', 'Projects', 'macland', 'Screenshots', 'Music', 'Desktop', 'Archive', 'Photos export', 'Notes backup'];
const st = { tool: 'select', sticky: false, folder: 0, mail: -1, kb: false, flash: null, playing: false, musicT: .32, cinPlaying: true, cinT: .41, photo: -1, set: [true, true, false, true] };

// ---------- Apps (each window is a Mac app streamed as structured UI) ----------
const APPS = {};
const app = (id, o) => (APPS[id] = Object.assign({ id }, o));
const hdrBtn = (x, p, id, cx, cy, ic) => { if (isHover(p, id) || (st.flash && st.flash.p === p && st.flash.id === id)) disc(x, cx, cy, 22, HOV); icon(x, ic, cx, cy, 'rgba(255,255,255,.85)'); };
const flash = (p, id) => () => { st.flash = { p, id, t: .3 }; };

app('notes', { name: 'Notes', icon: 'note', col: ['#F5CF5B', '#D69A1F'], w: 720, h: 440,
  regions(p) {
    return [...NOTES.map((n, i) => ({ id: 'f' + i, x: 18, y: 24 + i * 56, w: 174, h: 50, act: () => { st.folder = i; } })),
      { id: 'plus', x: 598, y: 24, w: 48, h: 48, act: flash(p, 'plus') }, { id: 'share', x: 652, y: 24, w: 48, h: 48, act: flash(p, 'share') },
      { id: 'field', x: 224, y: 92, w: 476, h: 56, act: () => showKb(true) },
      ...[0, 1, 2].map(i => ({ id: 'c' + i, x: 224, y: 168 + i * 60, w: 476, h: 56, act: () => { const n = NOTES[st.folder]; n.done[i] = !n.done[i]; } }))];
  },
  draw(x, p) {
    glass(x, p.w, p.h, 36, .58, gazed(p));
    pill(x, 10, 10, 192, p.h - 20, 28, 'rgba(255,255,255,.05)');
    NOTES.forEach((n, i) => {
      const y = 24 + i * 56, sel = st.folder === i;
      if (sel || isHover(p, 'f' + i)) pill(x, 18, y, 174, 50, 25, sel ? SEL : HOV);
      text(x, n.f, 40, y + 32, 19, sel ? '#fff' : 'rgba(255,255,255,.72)', sel ? 500 : 400);
    });
    const n = NOTES[st.folder];
    text(x, n.t, 228, 62, 30, '#fff', 600, 340);
    hdrBtn(x, p, 'plus', 622, 48, 'plus'); hdrBtn(x, p, 'share', 676, 48, 'share');
    pill(x, 224, 92, 476, 56, 28, isHover(p, 'field') || st.kb ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.08)');
    const t = n.text.slice(-34);
    text(x, t || 'Add a note', 248, 128, 21, t ? '#fff' : 'rgba(255,255,255,.45)');
    if (st.kb) { x.font = F(21); pill(x, 249 + (t ? x.measureText(t).width : 0), 106, 2, 28, 1, '#9CC2FF'); }
    n.items.forEach((s, i) => {
      const y = 168 + i * 60;
      if (isHover(p, 'c' + i)) pill(x, 224, y, 476, 56, 28, HOV);
      x.beginPath(); x.arc(254, y + 28, 11, 0, 7);
      if (n.done[i]) { x.fillStyle = '#9CC2FF'; x.fill(); x.strokeStyle = '#0B1430'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(248, y + 28); x.lineTo(252.5, y + 32.5); x.lineTo(260, y + 23.5); x.stroke(); }
      else { x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 1.8; x.stroke(); }
      text(x, s, 280, y + 35, 21, n.done[i] ? 'rgba(255,255,255,.5)' : '#fff');
    });
  } });

app('mail', { name: 'Mail', icon: 'mail', col: ['#6FA0FF', '#3260D8'], w: 420, h: 440, scroll: true, maxScroll: MAIL.length * 80 - 354,
  regions(p, w) {
    return [{ id: 'compose', x: 352, y: 22, w: 48, h: 48, act: flash(p, 'compose') },
      ...MAIL.map((m, i) => ({ id: 'm' + i, x: 12, y: 80 + i * 80 - w.scroll, w: 396, h: 74, act: () => { st.mail = i; } })).filter(r => r.y > 60 && r.y + r.h < 440)];
  },
  draw(x, p, w) {
    glass(x, p.w, p.h, 36, .58, gazed(p));
    text(x, 'Inbox', 28, 58, 28, '#fff', 600); hdrBtn(x, p, 'compose', 376, 46, 'compose');
    x.save(); x.beginPath(); x.rect(0, 76, p.w, p.h - 88); x.clip();
    MAIL.forEach(([a, b], i) => {
      const y = 80 + i * 80 - w.scroll, sel = st.mail === i;
      if (sel || isHover(p, 'm' + i)) pill(x, 12, y, 396, 74, 24, sel ? SEL : HOV);
      if (i < 2 && !sel) disc(x, 26, y + 26, 4, '#9CC2FF');
      text(x, a, 40, y + 32, 19, '#fff', 500, 340); text(x, b, 40, y + 56, 16, 'rgba(255,255,255,.6)', 400, 340);
    });
    x.restore();
    const ms = this.maxScroll, th = 354 * 354 / (ms + 354);
    if (w.scroll > 0 || st.tool === 'scroll') pill(x, p.w - 9, 80 + (354 - th) * (w.scroll / ms), 4, th, 2, 'rgba(255,255,255,.35)');
  } });

app('music', { name: 'Music', icon: 'music', col: ['#FF7A8E', '#D8324F'], w: 380, h: 220,
  regions(p) { return [{ id: 'prev', x: 182, y: 126, w: 52, h: 52, act: () => { st.musicT = 0; } }, { id: 'play', x: 244, y: 126, w: 52, h: 52, act: () => { st.playing = !st.playing; } }, { id: 'next', x: 306, y: 126, w: 52, h: 52, act: () => { st.musicT = 0; } }]; },
  tick(dt) { if (!st.playing) return false; st.musicT = (st.musicT + dt / 210) % 1; this._a = (this._a || 0) + dt; if (this._a > .25) { this._a = 0; return true; } return false; },
  draw(x, p) {
    glass(x, p.w, p.h, 36, .58, gazed(p));
    const g = x.createLinearGradient(20, 20, 180, 180); g.addColorStop(0, '#FF7A8E'); g.addColorStop(1, '#6A3BD8');
    x.fillStyle = g; x.beginPath(); x.roundRect(20, 20, 150, 150, 26); x.fill();
    disc(x, 120, 70, 26, 'rgba(255,255,255,.25)'); disc(x, 70, 130, 40, 'rgba(255,255,255,.12)');
    text(x, 'Harmattan', 190, 56, 22, '#fff', 600); text(x, 'Lagos Nights', 190, 82, 17, 'rgba(255,255,255,.6)');
    pill(x, 190, 102, 166, 4, 2, 'rgba(255,255,255,.2)'); pill(x, 190, 102, 166 * st.musicT, 4, 2, '#fff');
    [['prev', 208, 'prev'], ['play', 270, st.playing ? 'pause' : 'play'], ['next', 332, 'next']].forEach(([id, cx, ic]) => {
      if (isHover(p, id)) disc(x, cx, 152, 24, HOV);
      icon(x, ic, cx, 152, '#fff', id === 'play' ? 26 : 20, ic !== 'pause');
    });
  } });

app('photos', { name: 'Photos', icon: 'photo', col: ['#FFB25C', '#E5772A'], w: 600, h: 420,
  regions(p) {
    if (st.photo >= 0) return [{ id: 'back', x: 30, y: 30, w: 52, h: 52, act: () => { st.photo = -1; } }];
    return [...Array(12)].map((_, i) => ({ id: 'ph' + i, x: 18 + (i % 4) * 144, y: 18 + Math.floor(i / 4) * 130, w: 132, h: 120, act: () => { st.photo = i; } }));
  },
  draw(x, p) {
    glass(x, p.w, p.h, 36, .58, gazed(p));
    const tile = (i, X, Y, W, H, r) => {
      const hues = [[220, 20], [280, 30], [190, 40], [20, 330], [160, 210], [40, 10], [250, 300], [200, 170], [10, 50], [300, 240], [170, 120], [230, 260]][i];
      const g = x.createLinearGradient(X, Y, X, Y + H); g.addColorStop(0, `hsl(${hues[0]} 60% 62%)`); g.addColorStop(1, `hsl(${hues[1]} 55% 42%)`);
      x.save(); x.beginPath(); x.roundRect(X, Y, W, H, r); x.clip(); x.fillStyle = g; x.fillRect(X, Y, W, H);
      disc(x, X + W * (.3 + (i % 3) * .2), Y + H * .38, H * .12, 'rgba(255,255,255,.6)');
      x.fillStyle = 'rgba(10,20,50,.35)'; x.beginPath(); x.moveTo(X, Y + H);
      for (let k = 0; k <= 10; k++) x.lineTo(X + W * k / 10, Y + H * (.66 + .1 * Math.sin(k * 1.3 + i))); x.lineTo(X + W, Y + H); x.fill(); x.restore();
    };
    if (st.photo >= 0) { tile(st.photo, 14, 14, p.w - 28, p.h - 28, 26); disc(x, 56, 56, 24, isHover(p, 'back') ? 'rgba(20,30,60,.75)' : 'rgba(20,30,60,.5)'); icon(x, 'back', 56, 56, '#fff'); return; }
    for (let i = 0; i < 12; i++) {
      const X = 18 + (i % 4) * 144, Y = 18 + Math.floor(i / 4) * 130; tile(i, X, Y, 132, 120, 18);
      if (isHover(p, 'ph' + i)) { x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 3; x.beginPath(); x.roundRect(X - 2, Y - 2, 136, 124, 20); x.stroke(); }
    }
  } });

app('files', { name: 'Files', icon: 'folder', col: ['#7FB0FF', '#3D74E0'], w: 500, h: 400, scroll: true, maxScroll: FILES.length * 60 - 300,
  regions(p, w) { return FILES.map((f, i) => ({ id: 'fi' + i, x: 14, y: 84 + i * 60 - w.scroll, w: 472, h: 54, act: flash(p, 'fi' + i) })).filter(r => r.y > 70 && r.y + r.h < 396); },
  draw(x, p, w) {
    glass(x, p.w, p.h, 36, .58, gazed(p));
    pill(x, 22, 20, 456, 48, 24, 'rgba(255,255,255,.08)'); icon(x, 'search', 50, 44, 'rgba(255,255,255,.55)', 20); text(x, 'Search', 72, 51, 18, 'rgba(255,255,255,.45)');
    x.save(); x.beginPath(); x.rect(0, 80, p.w, p.h - 90); x.clip();
    FILES.forEach((f, i) => {
      const y = 84 + i * 60 - w.scroll;
      if (isHover(p, 'fi' + i) || (st.flash && st.flash.p === p && st.flash.id === 'fi' + i)) pill(x, 14, y, 472, 54, 27, HOV);
      icon(x, 'folder', 46, y + 27, '#9CC2FF', 24); text(x, f, 76, y + 34, 19, '#fff');
    });
    x.restore();
  } });

app('web', { name: 'Browser', icon: 'web', col: ['#5FD6C4', '#1E9C8B'], w: 640, h: 440,
  draw(x, p) {
    glass(x, p.w, p.h, 36, .58, gazed(p));
    icon(x, 'back', 40, 44, 'rgba(255,255,255,.8)'); icon(x, 'fwd', 80, 44, 'rgba(255,255,255,.35)');
    pill(x, 110, 22, 420, 44, 22, 'rgba(255,255,255,.1)'); x.textAlign = 'center'; text(x, 'macland.dev', 320, 51, 17, 'rgba(255,255,255,.8)'); x.textAlign = 'left';
    const g = x.createLinearGradient(24, 86, 616, 250); g.addColorStop(0, '#3550A8'); g.addColorStop(1, '#7B5BD6');
    x.fillStyle = g; x.beginPath(); x.roundRect(24, 86, 592, 170, 22); x.fill();
    text(x, 'Your Mac, in space', 52, 186, 32, '#fff', 600);
    [[290, 520], [322, 460], [354, 540], [386, 380]].forEach(([y, w]) => pill(x, 28, y, w, 12, 6, 'rgba(255,255,255,.14)'));
  } });

app('cal', { name: 'Calendar', icon: 'cal', col: ['#FF8A7A', '#D9483B'], w: 540, h: 400,
  draw(x, p) {
    glass(x, p.w, p.h, 36, .58, gazed(p));
    text(x, 'December', 28, 56, 26, '#fff', 600);
    'MTWTFSS'.split('').forEach((d, i) => {
      const cx = 52 + i * 72; if (i === 3) disc(x, cx, 96, 18, '#FF8A7A');
      x.textAlign = 'center'; text(x, d, cx, 102, 16, i === 3 ? '#fff' : 'rgba(255,255,255,.55)', 500); x.textAlign = 'left';
    });
    for (let i = 0; i < 7; i++) pill(x, 20 + i * 72, 126, 64, 252, 14, 'rgba(255,255,255,.04)');
    [[0, 140, 60, '#6FA0FF'], [1, 210, 40, '#5FD6C4'], [3, 150, 90, '#FF8A7A'], [3, 270, 50, '#F5CF5B'], [4, 180, 70, '#B48CFF'], [6, 230, 80, '#5FD6C4'], [2, 300, 46, '#6FA0FF']]
      .forEach(([d, y, h, c]) => { pill(x, 24 + d * 72, y, 56, h, 10, c + '99'); pill(x, 24 + d * 72, y, 4, h, 2, c); });
  } });

app('msg', { name: 'Messages', icon: 'chat', col: ['#5EE08A', '#22A552'], w: 420, h: 440,
  draw(x, p) {
    glass(x, p.w, p.h, 36, .58, gazed(p));
    disc(x, 210, 50, 24, 'rgba(255,255,255,.14)'); x.textAlign = 'center'; text(x, 'T', 210, 58, 20, '#fff', 600); x.textAlign = 'left';
    [['Landing at 6', 0], ["I'll pick you up", 1], ['Perfect, thanks', 0], ['Traffic is light', 1], ['See you soon', 0]].forEach(([s, me], i) => {
      x.font = F(18); const w = x.measureText(s).width + 36, y = 100 + i * 62, X = me ? 400 - w : 20;
      pill(x, X, y, w, 46, 23, me ? '#3E7BFA' : 'rgba(255,255,255,.12)'); text(x, s, X + 18, y + 29, 18, '#fff');
    });
  } });

app('term', { name: 'Terminal', icon: 'term', col: ['#4A5670', '#252C3C'], w: 560, h: 330,
  draw(x, p) {
    glass(x, p.w, p.h, 30, .8, gazed(p));
    const L = [['$ ax-explorer bench --visible-only', '#fff'], ['app        nodes   read', 'rgba(255,255,255,.45)'], ['Notes        412   9.8 ms', '#9CF2C0'], ['Mail         388  11.2 ms', '#9CF2C0'],
      ['Browser     1260  21.4 ms', '#F5CF5B'], ['Files        230   6.1 ms', '#9CF2C0'], ['$ ', '#fff']];
    L.forEach(([s, c], i) => { x.font = MONO(18); x.fillStyle = c; x.fillText(s, 28, 52 + i * 36); });
    pill(x, 50, 260, 11, 22, 2, 'rgba(255,255,255,.8)');
  } });

app('settings', { name: 'Settings', icon: 'gear', col: ['#A3ADC2', '#5D6679'], w: 500, h: 380,
  regions() { return st.set.map((_, i) => ({ id: 's' + i, x: 14, y: 84 + i * 70, w: 472, h: 62, act: () => { st.set[i] = !st.set[i]; } })); },
  draw(x, p) {
    glass(x, p.w, p.h, 36, .58, gazed(p));
    text(x, 'Settings', 28, 56, 26, '#fff', 600);
    [['wifi', 'Wi-Fi'], ['bt', 'Bluetooth'], ['bell', 'Notifications'], ['wave', 'Reduce motion']].forEach(([ic, s], i) => {
      const y = 84 + i * 70; if (isHover(p, 's' + i)) pill(x, 14, y, 472, 62, 31, HOV);
      disc(x, 46, y + 31, 18, 'rgba(255,255,255,.1)'); icon(x, ic, 46, y + 31, '#fff', 20); text(x, s, 78, y + 38, 19, '#fff');
      const on = st.set[i]; pill(x, 410, y + 15, 58, 32, 16, on ? '#5EE08A' : 'rgba(255,255,255,.18)'); disc(x, on ? 452 : 426, y + 31, 13, '#fff');
    });
  } });

app('cinema', { name: 'Cinema', icon: 'film', col: ['#39456A', '#151B30'], w: 960, h: 540, builtin: true,
  regions() { return [{ id: 'cplay', x: 290, y: 466, w: 52, h: 52, act: () => { st.cinPlaying = !st.cinPlaying; } }]; },
  tick(dt) { if (!st.cinPlaying) return false; st.cinT = (st.cinT + dt / 6000) % 1; this._a = (this._a || 0) + dt; if (this._a > 1) { this._a = 0; return true; } return false; },
  draw(x, p) {
    x.save(); x.beginPath(); x.roundRect(0, 0, p.w, p.h, 30); x.clip();
    const g = x.createLinearGradient(0, 0, 0, p.h); g.addColorStop(0, '#1C2A66'); g.addColorStop(.55, '#C85F72'); g.addColorStop(1, '#F2A65A');
    x.fillStyle = g; x.fillRect(0, 0, p.w, p.h); disc(x, 620, 300, 70, 'rgba(255,236,200,.9)');
    [['#3A2350', .62, 50], ['#24163A', .74, 34], ['#140C26', .86, 22]].forEach(([c, b, a], k) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, p.h); for (let i = 0; i <= 24; i++) x.lineTo(p.w * i / 24, p.h * b - a * Math.sin(i * .7 + k * 2)); x.lineTo(p.w, p.h); x.fill(); });
    x.restore();
    if (gazed(p) || !st.cinPlaying) {
      x.save(); x.translate(270, 456); glass(x, 420, 72, 36, .6); x.restore();
      if (isHover(p, 'cplay')) disc(x, 316, 492, 26, HOV);
      icon(x, st.cinPlaying ? 'pause' : 'play', 316, 492, '#fff', 26, !st.cinPlaying);
      pill(x, 356, 490, 220, 4, 2, 'rgba(255,255,255,.25)'); pill(x, 356, 490, 220 * st.cinT, 4, 2, '#fff');
      const left = Math.round((1 - st.cinT) * 6000); text(x, `−${Math.floor(left / 3600)}:${String(Math.floor(left / 60) % 60).padStart(2, '0')}`, 592, 498, 17, 'rgba(255,255,255,.8)');
    }
  } });

app('env', { name: 'Environments', icon: 'mountain', col: ['#6C86C9', '#34477E'], builtin: true, action: () => showCC(true) });
const LAUNCH = ['notes', 'mail', 'web', 'files', 'music', 'photos', 'cal', 'msg', 'term', 'settings', 'cinema', 'env'];

// ---------- Window manager ----------
const wins = {}, runOrder = [];
const halfW = w => Math.atan(w.w * K * w.scaleT / 2 / R), halfH = w => Math.atan((w.h * K * w.scaleT / 2 + .06) / R);
function findSlot(y0, p0, win) {   // nearest yaw where the window overlaps no other open window
  for (let i = 0; i <= 90; i++) for (const s of i ? [1, -1] : [1]) {
    const c = wrap(y0 + s * i * 2 * deg);
    if (!Object.values(wins).some(o => o !== win && o.state === 'open' && Math.abs(wrap(c - o.yawT)) < halfW(win) + halfW(o) + 3 * deg && Math.abs(p0 - o.pitchT) < halfH(win) + halfH(o))) return c;
  }
  return y0;
}
class Win {
  constructor(a) {
    this.app = a; this.w = a.w; this.h = a.h; this.yaw = this.yawT = 0; this.pitch = this.pitchT = 0; this.scale = this.scaleT = 1; this.vis = 0; this.state = 'closed'; this.scroll = 0;
    this.g = new THREE.Group(); this.g.rotation.order = 'YXZ'; world.add(this.g);
    const self = this;
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(a.w * K * 1.12, (a.h * K + .08) * 1.12), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0 }));
    this.shadow.position.set(0, -.03, -.03); this.shadow.renderOrder = -1; this.g.add(this.shadow);
    this.content = new Panel({ w: a.w, h: a.h, parent: this.g, local: [0, 0, 0], win: this, vis: 0, draw: (x, p) => { if (self.err && self.err.kind === 'hidden') glass(x, p.w, p.h, 36, .58); else a.draw.call(a, x, p, self); if (self.err) drawWinErr(x, p, self); }, regions: a.regions ? () => a.regions.call(a, self.content, self) : null });
    const cw = Math.max(a.w, 320);
    this.chrome = new Panel({ w: cw, h: 52, parent: this.g, local: [0, -(a.h / 2 * K + .012 + 26 * K), .002], win: this, vis: 0, passThrough: true, dwell: 600, order: 1,
      regions: () => [{ id: 'close', x: 0, y: 4, w: 44, h: 44, act: () => closeWin(self) }, { id: 'min', x: 52, y: 4, w: 44, h: 44, act: () => minWin(self) },
        { id: 'bar', x: cw / 2 - 80, y: 4, w: 160, h: 44, act: () => startMove(self) }, { id: 'resize', x: cw - 44, y: 4, w: 44, h: 44, act: () => startResize(self) }],
      draw: (x, p) => {
        const lit = gazed(p) || gazed(self.content);
        [['close', 22, 'x'], ['min', 74, 'minus'], ['resize', cw - 22, 'resize']].forEach(([id, cx, ic]) => {
          disc(x, cx, 26, 20, isHover(p, id) ? 'rgba(255,255,255,.32)' : 'rgba(24,34,64,.55)');
          x.strokeStyle = 'rgba(255,255,255,.2)'; x.lineWidth = 1; x.beginPath(); x.arc(cx, 26, 20, 0, 7); x.stroke();
          icon(x, ic, cx, 26, lit || isHover(p, id) ? '#fff' : 'rgba(255,255,255,.55)', 18);
        });
        pill(x, cw / 2 - 60, 21, 120, 10, 5, isHover(p, 'bar') ? '#fff' : lit ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.4)');
      } });
  }
  update(dt) {
    this.vis += ((this.state === 'open' ? 1 : 0) - this.vis) * ease(dt, 9);
    const k = ease(dt, moving && moving.w === this ? 14 : 7);
    this.yaw += wrap(this.yawT - this.yaw) * k; this.pitch += (this.pitchT - this.pitch) * k; this.scale += (this.scaleT - this.scale) * k;
    const p = this.pitch + G.lift + (this.state === 'min' ? (this.vis - 1) * 22 * deg : 0);
    this.g.position.set(-Math.sin(this.yaw) * Math.cos(p) * R, Math.sin(p) * R, -Math.cos(this.yaw) * Math.cos(p) * R);
    this.g.rotation.set(p, this.yaw, 0); this.g.scale.setScalar(this.scale * (.82 + .18 * this.vis));
    this.g.visible = this.vis > .01; this.content.mesh.visible = this.chrome.mesh.visible = true;
    const o = this.vis * G.dim * G.macDim;
    this.content.mesh.material.opacity = o; this.chrome.mesh.material.opacity = o; this.shadow.material.opacity = o * .55;
    const held = moving && moving.w === this ? 10 : 0; this.content.mesh.renderOrder = held; this.chrome.mesh.renderOrder = 1 + held; this.shadow.renderOrder = held - 1;   // a held window draws in front
  }
}
const heading = () => wrap(yaw - world.rotation.y);
function getWin(id) { return wins[id] || (wins[id] = new Win(APPS[id])); }
function openApp(id, at = heading()) {
  const a = APPS[id]; if (a.action) { a.action(); return; }
  const w = getWin(id);
  if (w.state === 'closed') { w.scaleT = w.scale = 1; w.pitchT = w.pitch = VIEW.home * deg; w.yawT = w.yaw = findSlot(at, w.pitchT, w); runOrder.push(id); }
  else { w.pitchT = VIEW.home * deg; w.yawT = findSlot(at, w.pitchT, w); }
  w.state = 'open'; dock.redraw();
}
function restoreWin(w) { w.state = 'open'; w.yawT = findSlot(w.yawT, w.pitchT, w); dock.redraw(); }
function minWin(w) { w.state = 'min'; dock.redraw(); }
function closeWin(w) { w.state = 'closed'; runOrder.splice(runOrder.indexOf(w.app.id), 1); dock.redraw(); }
function focusApp(id) { const w = wins[id]; if (w.state === 'min') restoreWin(w); else { w.pitchT = VIEW.home * deg; w.yawT = findSlot(heading(), w.pitchT, w); } }

// ---------- Launcher (world layer, opens where you look) ----------
const launcher = new Panel({ w: 780, h: 400, dist: 1.15, pitch: 2 * deg, order: 6, vis: 0, target: 0,
  regions: () => LAUNCH.map((id, i) => ({ id, x: 80 + (i % 6) * 124 - 52, y: (i < 6 ? 130 : 284) - 52, w: 104, h: 104, act: () => { showLauncher(false); openApp(id, launcher.yaw); } })),
  draw(x, p) {
    pill(x, 346, 4, 88, 40, 20, 'rgba(24,34,64,.5)'); icon(x, 'laptop', 376, 24, '#fff', 20); disc(x, 404, 24, 5, '#5EE08A');
    LAUNCH.forEach((id, i) => {
      const a = APPS[id], cx = 80 + (i % 6) * 124, cy = i < 6 ? 130 : 284, on = isHover(p, id), r = on ? 48 : 44;
      x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 18; x.shadowOffsetY = 8;
      const g = x.createLinearGradient(cx, cy - r, cx, cy + r); g.addColorStop(0, a.col[0]); g.addColorStop(1, a.col[1]);
      disc(x, cx, cy, r, g); x.restore();
      x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.2; x.beginPath(); x.arc(cx, cy, r - .6, Math.PI * 1.1, Math.PI * 1.9); x.stroke();
      icon(x, a.icon, cx, cy, '#fff', on ? 38 : 34);
      if (on) { x.textAlign = 'center'; text(x, a.name, cx, cy + 78, 18, '#fff', 500); x.textAlign = 'left'; }
    });
  } });
function showLauncher(on) {
  if (on) { launcher.yaw = heading(); launcher.place(); showCC(false); if (st.kb) showKb(false); }
  launcher.show(on); st.launcher = on; dock.redraw();
}

// ---------- User layer: dock, keyboard, Control Center, notification (D40) ----------
const TOOLS = ['select', 'scroll', 'move', 'menu', 'keys', 'pause', 'more'], DW = 1100;
function dockItems() { return ['launcher', ...runOrder, 'cc']; }
function dockGeom() { const n = dockItems().length, aw = 8 + 60 * n, total = (VIEW.tools ? 400 + 16 : 0) + aw; return { x0: (DW - total) / 2, ax: (DW - total) / 2 + (VIEW.tools ? 416 : 0), aw }; }   // VIEW: a narrow phone has no room for the tools
const dock = new Panel({ w: DW, h: 64, layer: user, pitch: VIEW.dock * deg, dist: 1.0, dwell: 500, order: 3, dock: true, passThrough: true,
  regions() {
    const { x0, ax } = dockGeom();
    return [...(VIEW.tools ? TOOLS : []).map((t, i) => ({ id: t, x: x0 + 6 + i * 56, y: 6, w: 52, h: 52, act: () => pickTool(t) })),
      ...dockItems().map((id, i) => ({ id: 'd:' + id, x: ax + 8 + i * 60, y: 6, w: 52, h: 52, act: () => id === 'launcher' ? showLauncher(!st.launcher) : id === 'cc' ? showCC(!st.cc) : focusApp(id) }))];
  },
  draw(x, p) {
    const { x0, ax, aw } = dockGeom();
    if (VIEW.tools) { x.save(); x.translate(x0, 0); glass(x, 400, 64, 32, .62); x.restore(); }
    x.save(); x.translate(ax, 0); glass(x, aw, 64, 32, .62); x.restore();
    (VIEW.tools ? TOOLS : []).forEach((t, i) => {
      const cx = x0 + 32 + i * 56, act = st.tool === t, paused = st.tool === 'pause';
      if (act) disc(x, cx, 32, 26, t === 'pause' ? '#F4C77A' : '#fff');
      else if (isHover(p, t) || (st.flash && st.flash.p === p && st.flash.id === t) || (t === 'keys' && st.kb)) disc(x, cx, 32, 26, 'rgba(255,255,255,.2)');
      x.globalAlpha = paused && !act ? .4 : 1; icon(x, t, cx, 32, act ? '#0B1430' : 'rgba(255,255,255,.88)'); x.globalAlpha = 1;
      if (act && st.sticky) disc(x, cx + 18, 14, 6, '#9CC2FF');
    });
    dockItems().forEach((id, i) => {
      const cx = ax + 34 + i * 60, on = isHover(p, 'd:' + id);
      if (id === 'launcher' || id === 'cc') {
        const act = id === 'launcher' ? st.launcher : st.cc;
        disc(x, cx, 32, on ? 26 : 25, act ? '#fff' : on ? 'rgba(255,255,255,.24)' : 'rgba(255,255,255,.12)');
        icon(x, id === 'launcher' ? 'grid' : 'sliders', cx, 32, act ? '#0B1430' : '#fff', 22);
        if (id === 'cc') { x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx - 30, 16); x.lineTo(cx - 30, 48); x.stroke(); }
        return;
      }
      const a = APPS[id], g = x.createLinearGradient(cx, 6, cx, 58); g.addColorStop(0, a.col[0]); g.addColorStop(1, a.col[1]);
      disc(x, cx, 30, on ? 25 : 23, g); icon(x, a.icon, cx, 30, '#fff', 20);
      disc(x, cx, 59, 2.5, wins[id].state === 'open' ? '#fff' : 'rgba(255,255,255,.35)');
    });
  } });
dock.pitchT = dock.pitch;

const WORDS = ['Lagos', 'London', 'Lisbon', 'lunch', 'later', 'hotel', 'hello', 'thanks', 'tomorrow', 'boarding', 'book', 'bank', 'print', 'power', 'pass', 'meeting', 'tonight', 'flight'];
function preds() {
  const m = NOTES[st.folder].text.match(/(\S*)$/)[1].toLowerCase();
  return m ? WORDS.filter(w => w.toLowerCase().startsWith(m) && w.toLowerCase() !== m).slice(0, 3) : ['I', 'The', 'Thanks'];
}
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const kb = new Panel({ w: 760, h: 334, layer: user, pitch: -21.4 * deg, dist: 1.0, dwell: 450, scaled: true, order: 8, vis: 0, target: 0,
  regions() {
    const n = NOTES[st.folder], r = [];
    preds().forEach((w, i) => r.push({ id: 'p' + i, label: w, x: 332 + i * 140, y: 14, w: 130, h: 52, act: () => { n.text = n.text.replace(/\S*$/, w + ' '); } }));
    ROWS.forEach((row, j) => { const off = (760 - row.length * 70 + 6) / 2; [...row].forEach((c, i) => r.push({ id: c, x: off + i * 70, y: 78 + j * 62, w: 64, h: 56, act: () => { n.text += c; } })); });
    r.push({ id: 'del', x: 636, y: 202, w: 100, h: 56, act: () => { n.text = n.text.slice(0, -1); } });
    r.push({ id: 'kbdown', x: 24, y: 264, w: 120, h: 56, act: () => showKb(false) });
    r.push({ id: 'space', x: 156, y: 264, w: 420, h: 56, act: () => { n.text += ' '; } });
    r.push({ id: 'ret', x: 588, y: 264, w: 148, h: 56, act: () => showKb(false) });
    return r;
  },
  draw(x, p) {
    glass(x, p.w, p.h, 40, .8);
    const t = NOTES[st.folder].text.slice(-22);
    pill(x, 20, 14, 300, 52, 26, 'rgba(255,255,255,.08)'); text(x, t || 'Add a note', 42, 47, 19, t ? '#fff' : 'rgba(255,255,255,.4)');
    x.font = F(19); pill(x, 43 + (t ? x.measureText(t).width : 0), 28, 2, 24, 1, '#9CC2FF');
    for (const k of p.regions()) {
      const on = isHover(p, k.id);
      if (k.label) { pill(x, k.x, k.y, k.w, k.h, 26, on ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.06)'); x.textAlign = 'center'; text(x, k.label, k.x + k.w / 2, k.y + 33, 18, '#fff', on ? 600 : 400); x.textAlign = 'left'; continue; }
      pill(x, k.x, k.y, k.w, k.h, 28, on ? 'rgba(255,255,255,.32)' : k.id === 'ret' ? 'rgba(156,194,255,.42)' : 'rgba(255,255,255,.1)');
      if (k.id.length === 1) { x.textAlign = 'center'; text(x, k.id, k.x + k.w / 2, k.y + 36, 23, '#fff', on ? 600 : 400); x.textAlign = 'left'; }
      else if (k.id !== 'space') icon(x, k.id, k.x + k.w / 2, k.y + 28, '#fff');
    }
  } });
function showKb(on) { st.kb = on; kb.show(on); G.liftT = on ? 10 * deg : 0; dock.pitchT = (on ? -35.5 : VIEW.dock) * deg; if (on) { showCC(false); if (st.launcher) showLauncher(false); } redrawAll(); }

const cc = new Panel({ w: 460, h: 316, layer: user, pitch: -12 * deg, dist: .95, order: 7, vis: 0, target: 0, dwell: 600,
  regions: () => [{ id: 'headset', x: 276, y: 20, w: 72, h: 72, act: () => { G.headset = !G.headset; say(G.headset ? 'Mac keyboard and trackpad now drive the headset' : 'Headset input off'); } },
    { id: 'recenter', x: 368, y: 20, w: 72, h: 72, act: recenter },
    ...[0, 1, 2].map(i => ({ id: 'm' + i, x: 20 + i * 140, y: 108, w: 140, h: 56, act: () => { G.mode = i; } })),
    { id: 'slow', x: 20, y: 180, w: 56, h: 56, act: () => { G.dwellMs = Math.max(500, G.dwellMs - 100); } }, { id: 'fast', x: 324, y: 180, w: 56, h: 56, act: () => { G.dwellMs = Math.min(1200, G.dwellMs + 100); } },
    ...[0, 1, 2].map(i => ({ id: 'e' + i, x: 20 + i * 66, y: 248, w: 56, h: 56, act: () => { G.env = i; skyMat.map = skyTexture(i); skyMat.needsUpdate = true; } }))],
  draw(x, p) {
    glass(x, p.w, p.h, 36, .84);
    pill(x, 20, 20, 240, 72, 26, 'rgba(255,255,255,.08)'); icon(x, 'laptop', 52, 56, '#fff', 26); disc(x, 70, 44, 5, '#5EE08A');
    text(x, 'MacBook Air', 86, 63, 18, '#fff', 500);
    [['headset', 312, 'keys', G.headset], ['recenter', 404, 'recenter', false]].forEach(([id, cx, ic, act]) => {
      disc(x, cx, 56, 36, act ? '#fff' : isHover(p, id) ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.1)'); icon(x, ic, cx, 56, act ? '#0B1430' : '#fff', 26);
    });
    pill(x, 20, 108, 420, 56, 28, 'rgba(255,255,255,.06)');
    [0, 1, 2].forEach(i => {
      const X = 20 + i * 140, sel = G.mode === i, col = sel ? '#0B1430' : '#fff';
      if (sel) pill(x, X + 4, 112, 132, 48, 24, '#fff'); else if (isHover(p, 'm' + i)) pill(x, X + 4, 112, 132, 48, 24, 'rgba(255,255,255,.18)');
      if (i === 0) icon(x, 'eye', X + 70, 136, col); else if (i === 1) icon(x, 'click', X + 70, 136, col); else { icon(x, 'eye', X + 56, 136, col, 20); icon(x, 'click', X + 84, 136, col, 20); }
    });
    [['slow', 48, 'minus'], ['fast', 352, 'plus']].forEach(([id, cx, ic]) => { disc(x, cx, 208, 26, isHover(p, id) ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.1)'); icon(x, ic, cx, 208, '#fff', 20); });
    const f = (G.dwellMs - 500) / 700; pill(x, 92, 205, 216, 6, 3, 'rgba(255,255,255,.2)'); pill(x, 92, 205, 216 * f, 6, 3, '#9CC2FF'); disc(x, 92 + 216 * f, 208, 11, '#fff');
    x.textAlign = 'right'; text(x, (G.dwellMs / 1000).toFixed(1) + ' s', 440, 215, 18, '#fff', 500); x.textAlign = 'left';
    PAL.forEach((P, i) => {
      const cx = 48 + i * 66, g = x.createLinearGradient(cx, 250, cx, 302); g.addColorStop(0, P.top); g.addColorStop(.55, P.bottom); g.addColorStop(.56, P.lake); g.addColorStop(1, P.lake);
      disc(x, cx, 276, 24, g); x.strokeStyle = G.env === i ? '#fff' : isHover(p, 'e' + i) ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.2)'; x.lineWidth = G.env === i ? 3 : 1.5; x.beginPath(); x.arc(cx, 276, 27, 0, 7); x.stroke();
    });
    x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1.6; x.beginPath(); x.roundRect(330, 266, 34, 18, 4); x.stroke(); pill(x, 333, 269, 18, 12, 2, '#fff'); pill(x, 365, 271, 3, 8, 1, 'rgba(255,255,255,.7)');
    text(x, '64%', 376, 282, 17, 'rgba(255,255,255,.8)');
  } });
function showCC(on) { st.cc = on; cc.show(on); if (on) { if (st.launcher) showLauncher(false); if (st.kb) showKb(false); } dock.redraw(); }

const toast = new Panel({ w: 280, h: 60, layer: user, pitch: 21 * deg, dist: 1.0, order: 9, vis: 0, target: 0, dwell: 600,
  regions: () => [{ id: 't', x: 0, y: 0, w: 280, h: 60, act: () => { toast.show(false); st.mail = 0; openApp('mail'); } }],
  draw(x, p) {
    glass(x, p.w, p.h, 30, .64, gazed(p));
    const g = x.createLinearGradient(30, 10, 30, 50); g.addColorStop(0, '#6FA0FF'); g.addColorStop(1, '#3260D8'); disc(x, 30, 30, 20, g); icon(x, 'mail', 30, 30, '#fff', 20);
    text(x, 'Flight times', 62, 28, 18, '#fff', 600); text(x, 'Friday itinerary attached', 62, 48, 14, 'rgba(255,255,255,.6)');
  } });

// ---------- Error states (D121–D126): freeze and dim, never lose your place ----------
function spinner(x, cx, cy, r, col = '#fff', lw = 2.4) { const a = G.time * 6; x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round'; x.beginPath(); x.arc(cx, cy, r, a, a + Math.PI * 1.4); x.stroke(); }
function errCapsule(x, cx, cy, label, spin, ic) {
  x.font = F(17, 500); const w = x.measureText(label).width + 70, X = cx - w / 2;
  x.save(); x.translate(X, cy - 26); glass(x, w, 52, 26, .86); x.restore();
  if (spin) spinner(x, X + 30, cy, 9); else icon(x, ic, X + 30, cy, '#fff', 20);
  text(x, label, X + 50, cy + 6, 17, '#fff', 500);
}
function drawWinErr(x, p, w) {
  const e = w.err, late = e.t > 3;
  if (e.kind === 'busy') {
    x.save(); x.beginPath(); x.roundRect(1, 1, p.w - 2, p.h - 2, 36); x.fillStyle = 'rgba(8,14,32,.5)'; x.fill(); x.restore();
    disc(x, p.w - 34, 34, 18, 'rgba(24,34,64,.85)'); spinner(x, p.w - 34, 34, 8);
    if (late) errCapsule(x, p.w / 2, p.h / 2, 'Waiting for ' + w.app.name, true);
  } else if (e.kind === 'hidden') {
    icon(x, 'lock', p.w / 2, p.h / 2 - (late ? 34 : 0), 'rgba(255,255,255,.7)', 40);
    if (late) { x.textAlign = 'center'; text(x, 'Hidden on your Mac', p.w / 2, p.h / 2 + 34, 18, 'rgba(255,255,255,.75)', 500); x.textAlign = 'left'; }
  }
}
const ERR = { kind: null, t: 0, busy: 0 };
const ERRS = {
  asleep: { icon: 'moon', text: 'Your Mac is asleep', action: 'Wake Mac', mac: true },
  locked: { icon: 'lock', text: 'Unlock your Mac to continue', mac: true },
  access: { icon: 'person', text: 'Allow Accessibility on your Mac', mac: true },
  conn: { icon: 'spin', text: 'Reconnecting to MacBook Air…', mac: true },
  hot: { icon: 'thermo', text: 'Phone is hot · streaming paused', mac: true, now: true, col: '#F4C77A' },
  battery: { icon: 'battery', text: 'Battery 14%', ttl: 6, now: true },
  drift: { icon: 'recenter', text: 'View drifted', action: 'Recenter', ttl: 14, now: true }
};
function bannerLayout(x) {
  const e = ERRS[ERR.kind]; if (!e) return null;
  const compact = !e.now && ERR.t < 3, label = ERR.busy ? (ERR.kind === 'asleep' ? 'Waking MacBook Air…' : 'Connecting to MacBook Air…') : e.text, action = !ERR.busy && e.action;
  x.font = F(18, 500); const tw = x.measureText(label).width; x.font = F(17, 600); const aw = action ? x.measureText(action).width + 40 : 0;
  const w = compact ? 64 : 64 + tw + 24 + (action ? aw + 8 : 0);
  return { compact, label, action, aw, w, x0: (720 - w) / 2 };
}
const banner = new Panel({ w: 720, h: 64, layer: user, pitch: 21 * deg, dist: 1.0, order: 9, vis: 0, target: 0, dwell: 600, passThrough: true,
  regions() { const L = bannerLayout(this.x); return L && L.action && !L.compact ? [{ id: 'act', x: L.x0 + L.w - L.aw - 8, y: 8, w: L.aw, h: 48, act: errAction }] : []; },
  draw(x, p) {
    const L = bannerLayout(x); if (!L) return; const e = ERRS[ERR.kind];
    x.save(); x.translate(L.x0, 0); glass(x, L.w, 64, 32, .86, gazed(p)); x.restore();
    const cx = L.x0 + 32;
    if (e.icon === 'spin' || ERR.busy || (L.compact && e.mac)) spinner(x, cx, 32, 10);
    else if (e.icon === 'battery') { x.strokeStyle = '#FF8A7A'; x.lineWidth = 1.8; x.beginPath(); x.roundRect(cx - 13, 24, 24, 16, 4); x.stroke(); pill(x, cx - 10, 27, 5, 10, 2, '#FF8A7A'); pill(x, cx + 12, 29, 3, 6, 1, '#FF8A7A'); }
    else icon(x, e.icon, cx, 32, e.col || '#fff', 22);
    if (L.compact) return;
    text(x, L.label, L.x0 + 58, 38, 18, '#fff', 500);
    if (L.action) { const X = L.x0 + L.w - L.aw - 8; pill(x, X, 8, L.aw, 48, 24, isHover(p, 'act') ? 'rgba(156,194,255,.75)' : 'rgba(156,194,255,.45)'); x.textAlign = 'center'; text(x, L.action, X + L.aw / 2, 38, 17, '#fff', 600); x.textAlign = 'left'; }
  } });
const card = new Panel({ w: 460, h: 236, layer: user, pitch: 1 * deg, dist: .95, order: 12, vis: 0, target: 0, dwell: 600,
  regions: () => [{ id: 'retry', x: 24, y: 160, w: 200, h: 52, act: () => { card.show(false); ERR.t = 3; ERR.busy = 2.5; } }, { id: 'home', x: 236, y: 160, w: 200, h: 52, act: goHome }],
  draw(x, p) {
    glass(x, p.w, p.h, 36, .9);
    disc(x, 54, 56, 26, 'rgba(255,255,255,.1)'); icon(x, 'wifi', 54, 56, '#fff', 24);
    text(x, "Can't reach MacBook Air", 96, 50, 22, '#fff', 600);
    text(x, 'Check that your Mac is on and', 96, 80, 16, 'rgba(255,255,255,.7)'); text(x, 'on the same Wi-Fi as this phone.', 96, 102, 16, 'rgba(255,255,255,.7)');
    pill(x, 24, 160, 200, 52, 26, isHover(p, 'retry') ? 'rgba(156,194,255,.8)' : 'rgba(156,194,255,.5)'); pill(x, 236, 160, 200, 52, 26, isHover(p, 'home') ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.12)');
    x.textAlign = 'center'; text(x, 'Retry', 124, 192, 18, '#fff', 600); text(x, 'Go to Home', 336, 192, 18, '#fff', 500); x.textAlign = 'left';
  } });
function errAction() { if (ERR.kind === 'asleep') ERR.busy = 2.5; else if (ERR.kind === 'drift') { recenter(); clearErr(); } }
function goHome() { clearErr(); for (const w of Object.values(wins)) if (w.state === 'open' && !w.app.builtin) minWin(w); showLauncher(true); }
function clearErr() { ERR.kind = null; ERR.t = 0; ERR.busy = 0; banner.show(false); card.show(false); }
function simulate(kind) {
  clearErr(); for (const w of Object.values(wins)) if (w.err) { w.err = null; w.content.redraw(); }
  if (kind === 'busy' || kind === 'hidden') { const id = kind === 'busy' ? 'mail' : 'music'; if (!wins[id] || wins[id].state !== 'open') openApp(id); wins[id].err = { kind, t: 0 }; wins[id].content.redraw(); }
  else if (kind === 'fail') st.shake = .45;
  else if (ERRS[kind]) { ERR.kind = kind; ERR.t = 0; toast.show(false); }
}
function tickErr(dt) {
  for (const w of Object.values(wins)) if (w.err) { const was = w.err.t; w.err.t += dt; if (Math.floor(was * 12) !== Math.floor(w.err.t * 12)) w.content.redraw(); }
  const e = ERRS[ERR.kind];
  if (e) {
    ERR.t += dt;
    if (ERR.busy) { ERR.busy -= dt; if (ERR.busy <= 0) { clearErr(); return; } }
    const on = e.now || ERR.t > 1; banner.show(on && !(ERR.kind === 'conn' && card.target));
    if (ERR.kind === 'conn' && ERR.t > 15 && !ERR.busy && !card.target) card.show(true);
    if (e.ttl && ERR.t > e.ttl) clearErr();
    if (banner.vis > .01 && Math.floor((ERR.t - dt) * 15) !== Math.floor(ERR.t * 15)) banner.redraw();
  }
  const mac = e && e.mac && (e.now || ERR.t > 1);
  if (mac && !G.macBlock && st.kb) showKb(false);   // nothing to type into while the Mac is unavailable
  G.macBlock = !!mac; G.macDim += ((mac ? (e.now || ERR.t > 3 ? .4 : .7) : 1) - G.macDim) * ease(dt, 6);
}

// ---------- Context menu (Menu tool, D62): opens beside what you dwelled on ----------
const CTX = [['open', 'Open', 'fwd'], ['copy', 'Copy', 'copy'], ['share', 'Share', 'share'], ['del', 'Delete', 'trash']];
const ctxMenu = new Panel({ w: 240, h: 16 + CTX.length * 58, dist: 1.12, order: 11, vis: 0, target: 0, dwell: 600,
  regions: () => CTX.map(([id], i) => ({ id, x: 8, y: 8 + i * 58, w: 224, h: 54, dwell: id === 'del' ? 1200 : 0, act: () => showCtx(false) })),   // destructive = longer dwell (D60)
  draw(x, p) {
    glass(x, p.w, p.h, 30, .84);
    CTX.forEach(([id, label, ic], i) => {
      const y = 8 + i * 58, col = id === 'del' ? '#FF8A7A' : '#fff';
      if (isHover(p, id)) pill(x, 8, y, 224, 54, 27, id === 'del' ? 'rgba(255,138,122,.18)' : HOV);
      icon(x, ic, 38, y + 27, col, 20); text(x, label, 64, y + 34, 19, col, 500);
    });
  } });
function showCtx(on, point) {
  if (on) { const v = world.worldToLocal(point.clone()); ctxMenu.yaw = Math.atan2(-v.x, -v.z) - 9 * deg; ctxMenu.pitch = Math.asin(v.y / v.length()); ctxMenu.place(); st.ctxT = 0; }
  ctxMenu.show(on); st.ctx = on;
}

// ---------- Reticle: head-locked, readable on any background (D58) ----------
const ret = new THREE.Group(); scene.add(ret);
const mat = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthTest: false, depthWrite: false });
const halo = new THREE.Mesh(new THREE.RingGeometry(.0088, .0152, 48), mat(0x08102A, .5));
const baseRing = new THREE.Mesh(new THREE.RingGeometry(.0104, .0136, 48), mat(0xffffff, .3));
const dotHalo = new THREE.Mesh(new THREE.CircleGeometry(.0046, 24), mat(0x08102A, .5));
const dot = new THREE.Mesh(new THREE.CircleGeometry(.0028, 24), mat(0xffffff));
const prog = new THREE.Mesh(new THREE.RingGeometry(.0104, .0136, 48, 1, 0, .001), mat(0xffffff));
ret.add(halo, baseRing, dotHalo, dot, prog); ret.children.forEach((m, i) => m.renderOrder = 20 + i);
// Mode glyph inside the ring: replaces the dot so you always know what a dwell will do (D62)
const glyphCache = {};
function glyphTex(name, col) {
  const k = name + col; if (glyphCache[k]) return glyphCache[k];
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.translate(14, 14); x.scale(100 / 24, 100 / 24); x.lineCap = x.lineJoin = 'round';
  x.strokeStyle = 'rgba(8,16,42,.7)'; x.lineWidth = 4.8; x.stroke(P2[name]);
  x.strokeStyle = col; x.lineWidth = 2.3; x.stroke(P2[name]);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (glyphCache[k] = t);
}
const glyph = new THREE.Mesh(new THREE.PlaneGeometry(.0205, .0205), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false }));
glyph.renderOrder = 26; glyph.visible = false; ret.add(glyph);
let glyphKey = '';
function setGlyph(name, col = '#ffffff') {
  const k = name ? name + col : '';
  if (k === glyphKey) return; glyphKey = k;
  glyph.visible = !!name; dot.visible = dotHalo.visible = !name;
  if (name) { glyph.material.map = glyphTex(name, col); glyph.material.needsUpdate = true; }
}
let lastP = -1;
function setProgress(v) {
  if (Math.abs(v - lastP) < .004) return; lastP = v; prog.geometry.dispose();
  prog.geometry = new THREE.RingGeometry(.0104, .0136, 48, 1, Math.PI / 2 - v * 2 * Math.PI, Math.max(.001, v * 2 * Math.PI));
}

// ---------- Interaction: dwell state machine and tools (D56–D62) ----------
let yaw = 0, pitch = 0, roll = 0, moving = null, dw = { key: null, t: 0, fired: false, lost: 0 };
function pickTool(t) {
  if (t === 'keys') { showKb(!st.kb); return; }
  if (t === 'more') { st.flash = { p: dock, id: t, t: .3 }; return; }
  if (st.tool === t && t !== 'select') { if (t === 'pause' || st.sticky) { st.tool = 'select'; st.sticky = false; } else st.sticky = true; return; }
  st.sticky = false; st.tool = t;
}
function startMove(w) { moving = { w, kind: 'move', still: 0, last: [yaw, pitch], dy: wrap(w.yawT - heading()), dp: w.pitchT - (pitch - G.lift) }; }   // keep the grab offset
const fwdDir = () => new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
function startResize(w) { const c = w.g.getWorldPosition(new THREE.Vector3()).normalize(); moving = { w, kind: 'resize', a0: Math.max(4 * deg, c.angleTo(fwdDir())), s0: w.scaleT, still: 0, last: [yaw, pitch] }; }
function fire(hit) {
  const { p, r } = hit;
  if (st.ctx && p !== ctxMenu) showCtx(false);
  if (p.win && p === p.win.content && st.tool === 'move') { startMove(p.win); if (!st.sticky) st.tool = 'select'; return; }
  if (p.win && p === p.win.content && st.tool === 'menu') { showCtx(true, hit.point); if (!st.sticky) st.tool = 'select'; return; }
  r?.act?.();
}
const ray = new THREE.Raycaster(), center = new THREE.Vector2(0, 0);
const follow = { yaw: 0, target: 0, off: 0 };

function frame(dt, now) {
  camera.rotation.set(pitch, yaw, roll);
  G.lift += (G.liftT - G.lift) * ease(dt, 8);
  G.dim += ((st.launcher ? .1 : st.cc ? .3 : 1) - G.dim) * ease(dt, 8);
  const cin = wins.cinema && wins.cinema.state === 'open' ? .3 : 1; G.sky += (cin - G.sky) * ease(dt, 3); skyMat.color.setScalar(G.sky);
  for (const p of panels) if (!p.win) {
    if (Math.abs(p.target - p.vis) > .002) p.vis += (p.target - p.vis) * ease(dt, 10); else p.vis = p.target;
    p.mesh.visible = p.vis > .01; p.mesh.material.opacity = p.vis; if (p !== dock && p !== toast) p.mesh.scale.setScalar(.94 + .06 * p.vis);
  }
  for (const w of Object.values(wins)) w.update(dt);
  dock.pitch += (dock.pitchT - dock.pitch) * ease(dt, 8); dock.place();
  G.time = now; tickErr(dt);
  toast.pitch = banner.pitch = 21 * deg + G.lift; toast.place(); banner.place();   // stay above windows when they rise for the keyboard
  if (st.ctx) { st.ctxT = gazed(ctxMenu) ? 0 : st.ctxT + dt; if (st.ctxT > 4) showCtx(false); }
  if (st.toastAsked && !st.toastShown && !ERR.kind) { st.toastShown = true; toast.show(true); }
  if (now > (st.toastUntil || 1e9) && toast.target && !gazed(toast)) toast.show(false);
  // lazy follow of the user layer: eases round after a sustained turn, frozen while gazed
  const d = wrap(yaw - follow.yaw), gazingUser = hover && hover.p.layer === user;
  follow.off = Math.abs(d) > 28 * deg && !gazingUser ? follow.off + dt : 0;
  if (follow.off > .5 || st.snapFollow) { follow.target = yaw; st.snapFollow = false; }
  follow.yaw += wrap(follow.target - follow.yaw) * ease(dt, 7); user.rotation.y = follow.yaw;

  scene.updateMatrixWorld();
  let hit = null, point = null;
  if (moving) {
    const w = moving.w;
    if (moving.kind === 'move') { w.yawT = wrap(heading() + moving.dy); w.pitchT = Math.max(-25 * deg, Math.min(35 * deg, pitch - G.lift + moving.dp)); point = fwdDir().multiplyScalar(R - .02); }
    else { const c = w.g.getWorldPosition(new THREE.Vector3()).normalize(); w.scaleT = Math.max(.7, Math.min(1.6, moving.s0 * c.angleTo(fwdDir()) / moving.a0)); }
    const sp = Math.hypot(wrap(yaw - moving.last[0]), pitch - moving.last[1]) / dt; moving.last = [yaw, pitch];
    moving.still = sp < 4 * deg ? moving.still + dt : 0;
    setProgress(Math.min(1, moving.still / .8));
    if (moving.still > .8) { w.yawT = findSlot(w.yawT, w.pitchT, w); moving = null; dw = { key: 'drop', t: 0, fired: true, lost: 0 }; }
  } else {
    ray.setFromCamera(center, camera);
    const vis = panels.filter(p => p.regions && p.enabled());
    for (const xs of ray.intersectObjects(vis.map(p => p.mesh), false)) {
      const p = xs.object.userData.p, r = p.at(xs.uv);
      if (!r && p.passThrough) continue;
      hit = { p, r, point: xs.point }; point = xs.point; hoverUV = xs.uv; break;
    }
    const prev = hover; hover = hit;
    if (prev?.p !== hover?.p || prev?.r?.id !== hover?.r?.id) {
      prev?.p.redraw(); hover?.p.redraw();
      for (const q of [prev?.p, hover?.p]) if (q?.win) { q.win.chrome.redraw(); q.win.content.redraw(); }
    }
    // edge scroll while the Scroll tool is on
    if (st.tool === 'scroll' && hit && hit.p.win && hit.p === hit.p.win.content && hit.p.win.app.scroll) {
      const w = hit.p.win, v = 1 - hoverUV.y, s0 = w.scroll;
      if (v < .3) w.scroll -= 240 * dt; else if (v > .75) w.scroll += 240 * dt;
      w.scroll = Math.max(0, Math.min(w.app.maxScroll, w.scroll)); if (w.scroll !== s0) w.content.redraw();
    }
    const control = hit && (hit.p.dock || hit.p === cc);
    const blocked = !control && (st.tool === 'pause' || G.mode === 1 || (st.tool === 'scroll' && hit && hit.p.win && hit.p === hit.p.win.content));
    const target = hit && !blocked && (hit.r || ((st.tool === 'move' || st.tool === 'menu') && hit.p.win && hit.p === hit.p.win.content));
    const key = target ? hit.p.uid + ':' + (hit.r?.id || 'panel') : null;
    if (key !== dw.key) {
      if (!key && dw.key && dw.lost < .15) dw.lost += dt;
      else dw = { key, t: 0, fired: dw.key === 'drop' && hit?.r?.id === 'bar', lost: 0, h: hit };   // a window just put down is not picked up again until you look away
    } else { dw.lost = 0; dw.h = hit; }
    const need = dw.h ? (dw.h.r && dw.h.r.dwell) || dw.h.p.dwellMs() : 1;
    if (dw.key && !dw.fired) { dw.t += dt * 1000; if (dw.t >= need) { dw.fired = true; fire(dw.h); redrawAll(); } }
    setProgress(dw.key && !dw.fired && dw.h ? Math.min(1, dw.t / need) : 0);
  }
  for (const p of panels) if (p.win && p === p.win.content && p.win.app.tick && p.win.state === 'open' && p.win.app.tick(dt)) p.redraw();
  if (st.flash) { st.flash.t -= dt; if (st.flash.t <= 0) { const p = st.flash.p; st.flash = null; p.redraw(); } }
  // reticle sits on the surface it hits, constant angular size
  const dir = fwdDir(), pos = point ? point.clone().addScaledVector(dir, -.01) : dir.clone().multiplyScalar(2);
  ret.position.copy(pos); ret.quaternion.copy(camera.quaternion);
  if (st.shake > 0) { st.shake -= dt; ret.position.addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), Math.sin(st.shake * 70) * .012 * st.shake * pos.length()); }   // failed action (D123)
  const onUI = hit && (hit.p.dock || hit.p === cc || hit.p === kb || hit.p === launcher || hit.p === ctxMenu || hit.p === toast);
  const onContent = hit && hit.p.win && hit.p === hit.p.win.content, rid = hit && hit.r && hit.r.id;
  let g = null, gc = '#ffffff';
  if (moving) { g = moving.kind === 'move' ? 'move' : 'resize'; gc = '#9CC2FF'; }
  else if (st.tool === 'pause' && !(hit && (hit.p.dock || hit.p === cc))) { g = 'pause'; gc = '#F4C77A'; }
  else if (hit && hit.p.win && rid === 'bar') g = 'move';
  else if (hit && hit.p.win && rid === 'resize') g = 'resize';
  else if (rid === 'field') g = 'ibeam';
  else if (!onUI && st.tool === 'scroll') { g = 'scroll'; if (onContent && hit.p.win.app.scroll) { const v = 1 - hoverUV.y; g = v < .3 ? 'up' : v > .75 ? 'down' : 'scroll'; } }
  else if (!onUI && st.tool === 'move') g = 'move';
  else if (!onUI && st.tool === 'menu') g = 'menu';
  setGlyph(g, gc);
  ret.scale.setScalar(pos.length() * (g ? 1.45 : hit && hit.r ? 1.12 : 1));
  const col = parseInt(gc.slice(1), 16); prog.material.color.setHex(col); dot.material.color.setHex(0xffffff);
  dot.material.opacity = hit || moving ? 1 : .65;
}

// ---------- Input: drag to look, keys, physical click, motion sensors ----------
let drag = null, motion = false, gotMotion = false, yawOff = 0, sensor = null;
stage.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; stage.setPointerCapture(e.pointerId); hideHint(); });
stage.addEventListener('pointermove', e => {
  if (!drag) return; const s = .12 * deg;
  if (motion) yawOff += (e.clientX - drag.x) * s;
  else { yaw += (e.clientX - drag.x) * s; pitch = Math.max(-80 * deg, Math.min(80 * deg, pitch + (e.clientY - drag.y) * s)); }
  drag = { x: e.clientX, y: e.clientY };
});
stage.addEventListener('pointerup', () => { drag = null; });
const keysDown = new Set();
addEventListener('keydown', e => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) { keysDown.add(e.key); e.preventDefault(); hideHint(); }
  if (e.key === 'r' || e.key === 'R') recenter();
  if (e.key === 's' || e.key === 'S') toggleStereo();
  if (e.key === 'Escape') { if (st.ctx || st.launcher || st.cc || st.kb) e.preventDefault(); showCtx(false); showLauncher(false); showCC(false); if (st.kb) showKb(false); }
  if (e.key === ' ' && hover && hover.r) { e.preventDefault(); fire(hover); redrawAll(); dw.fired = true; }   // physical click (D63)
});
addEventListener('keyup', e => keysDown.delete(e.key));
function recenter() { world.rotation.y = yaw; st.snapFollow = true; follow.yaw = yaw; }

let stereoOn = false;
function toggleStereo() { stereoOn = !stereoOn; document.getElementById('bSt').setAttribute('aria-pressed', stereoOn); document.getElementById('lens').style.display = stereoOn ? 'block' : 'none'; resize(); }
document.getElementById('bRe').onclick = recenter;
document.getElementById('bSt').onclick = toggleStereo;
const hint = document.getElementById('hint'); let hintGone = false, sayT = 0;
function hideHint() { if (!hintGone) { hintGone = true; Demo.after(2500, () => { hint.style.opacity = 0; }); } }
function say(s) { hint.textContent = s; hint.style.opacity = 1; if (sayT) sayT(); sayT = Demo.after(2600, () => { hint.style.opacity = 0; }); }

function resize() {
  const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h);
  camera.aspect = stereoOn ? w / 2 / h : w / h; VIEW.now = VIEW.fov; camera.fov = stereoOn ? 80 : VIEW.now; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

function step(dt, now) {
  const ks = 70 * deg * dt;
  if (keysDown.has('ArrowLeft')) yaw += ks; if (keysDown.has('ArrowRight')) yaw -= ks;
  if (keysDown.has('ArrowUp')) pitch = Math.min(80 * deg, pitch + ks); if (keysDown.has('ArrowDown')) pitch = Math.max(-80 * deg, pitch - ks);
  frame(dt, now);
  const fov = st.kb || st.cc || st.launcher ? Math.max(VIEW.wide, VIEW.fov) : VIEW.fov; if (!stereoOn && Math.abs(fov - VIEW.now) > .02) { VIEW.now += (fov - VIEW.now) * ease(dt, 7); camera.fov = VIEW.now; camera.updateProjectionMatrix(); }   // VIEW: lean back to see the keyboard
  const w = stage.clientWidth, h = stage.clientHeight;
  if (stereoOn) {
    stereo.update(camera); renderer.setScissorTest(true);
    renderer.setScissor(0, 0, w / 2, h); renderer.setViewport(0, 0, w / 2, h); renderer.render(scene, stereo.cameraL);
    renderer.setScissor(w / 2, 0, w / 2, h); renderer.setViewport(w / 2, 0, w / 2, h); renderer.render(scene, stereo.cameraR);
    renderer.setScissorTest(false);
  } else { renderer.setViewport(0, 0, w, h); renderer.render(scene, camera); }
}
// What main.ts works with
export { THREE, G, K, R, S, deg, ease, wrap, APPS, app, wins, runOrder, world, user, scene, camera, panels, dock, kb, st, NOTES, ICON, icon, glass, pill, disc, text, F, MONO, HOV, SEL, isHover, redrawAll, openApp, closeWin, showKb, showCC, showLauncher, showCtx, recenter, resize, step, say, hideHint, findSlot };
export const gaze = { get yaw() { return yaw; }, get pitch() { return pitch; }, get roll() { return roll; }, get moving() { return !!moving; }, get keys() { return keysDown.size; }, get stereo() { return stereoOn; }, get hover() { return hover; }, look(y, p) { yaw = y; pitch = p; } };
/** What a finger or the mouse is on. */
export function pickAt(x, y) {
  ray.setFromCamera(new THREE.Vector2(x, y), camera);
  for (const xs of ray.intersectObjects(panels.filter(p => p.regions && p.enabled()).map(p => p.mesh), false).sort((a, b) => b.object.renderOrder - a.object.renderOrder || a.distance - b.distance)) { const p = xs.object.userData.p, r = p.at(xs.uv); if (r || !p.passThrough) return { p, r, point: xs.point }; }
  return null;
}
/** Takes a window away for good, so it can be made again at another size. */
export function dropWin(id) { const w = wins[id]; if (!w) return; world.remove(w.g); for (const p of [w.content, w.chrome]) panels.splice(panels.indexOf(p), 1); delete wins[id]; if (runOrder.includes(id)) runOrder.splice(runOrder.indexOf(id), 1); dock.redraw(); }
