// @ts-nocheck: the kitchen sink is plain JavaScript
import { ACT, FLAG, HostWindow, KIND, Model, wire, type Action, type Node, type Patch } from "./mac";
import { APPS, NOTES, THREE, VIEW, app, camera, deg, disc, dock, dropWin, findSlot, gaze, glass, hideHint, HOV, icon, K, kb, MONO, openApp, pickAt, pill, recenter, resize, scene, SEL, showKb, st, step, text, wins, wrap } from "./project/kitchensink.js";

declare const Demo: { place: "tv" | "page"; still: boolean; frame: (fn: (now: number, secs: number) => void) => () => void; after: (ms: number, fn: () => void) => () => void; ready: () => void; did: (mood?: string) => void };

// ---- the two ends ----------------------------------------------------------
const PT = 1.55; // panel units to one Mac point
const folders = () => [
  ...NOTES.map(({ t, items, done }) => ({ t, items: [...items], done: [...done] })),
];
let host = new HostWindow(folders()), phone = new Model();
const roles = (id: number) => host.byId.get(id)?.role ?? "";
let room = { narrow: false, w: 470, h: 380, treeW: 346, treeH: 612 };
let first = 0, seq = 1;
const log = { up: "", down: "", lit: 0 };
const seen = new Map<number, number>(), due = new Map<number, number>(); // how far each part of the window has been built
const flash = new Map<number, number>(); // rows of the tree that have just changed
const size = (n: number) => n < 1000 ? `${n} B` : `${(n / 1000).toFixed(1)} KB`;

// ---- the tree, as the Mac has it -------------------------------------------
type Row = { n: Node; ids: number[]; depth: number; role: string; value: string; state: string };
/** Boxes that hold one thing are folded into it, so the tree fits; the count above still has them all. */
function rows(): Row[] {
  const out: Row[] = [];
  const walk = (n: Node, depth: number) => {
    const chain = [n]; while (chain.at(-1)!.children.length === 1) chain.push(chain.at(-1)!.children[0]);
    const last = chain.at(-1)!, main = chain.find((one) => one.kind === KIND.ROW) ?? last;
    out.push({ n: main, ids: chain.map(({ id }) => id), depth, role: main.role, value: main.label ?? last.text ?? main.text ?? (main.placeholder || ""), state: main.on !== undefined ? (main.on ? "1" : "0") : main.num ? String(Math.round(main.num.value)) : main.has(FLAG.SELECTED) ? "selected" : main.has(FLAG.PIXELS) ? "pixels" : "" });
    if (out.at(-1)!.value === "" && main.placeholder) out.at(-1)!.value = main.placeholder;
    last.children.forEach((c) => walk(c, depth + 1));
  };
  walk(host.root, 0); return out;
}
const TR = 22.5, HEAD = 50; let shown = 99, list = rows(), link = 0;
const foot = () => 66;
const rowY = (i: number, w) => HEAD + i * TR - w.scroll;
const canDo = (n: Node) => [KIND.BUTTON, KIND.TOGGLE, KIND.ROW, KIND.FIELD, KIND.SLIDER].includes(n.kind);
app("tree", { name: "Tree", icon: "laptop", col: ["#7E93C8", "#3A4A7C"], w: room.treeW, h: room.treeH, scroll: true, maxScroll: 0,
  regions(p, w) {
    return [{ id: "again", x: p.w - 58, y: 6, w: 48, h: 42, act: send }, ...list.map((row, i) => ({ id: `t${row.n.id}`, x: 8, y: rowY(i, w), w: p.w - 16, h: TR, act: canDo(row.n) ? () => act(row.n.id, row.n.kind === KIND.SLIDER ? ACT.INCREMENT : undefined) : undefined })).filter((r, i) => i < shown && r.y > HEAD - 4 && r.y + TR <= p.h - foot() + 6)];
  },
  draw(x, p, w) {
    const lit = p.regions && hoverOn(p); glass(x, p.w, p.h, 36, 0.62, lit);
    icon(x, "laptop", 34, 29, "#fff", 22); disc(x, 46, 21, 4, "#5EE08A"); text(x, "Notes", 58, 35, 17, "#fff", 600);
    x.textAlign = "right"; const now = room.narrow && log.up ? (log.lit === 2 ? log.down : log.up) : ""; if (now) { x.font = MONO(14); x.fillStyle = log.lit === 2 ? "#9CC2FF" : "#F4C77A"; x.fillText(now, p.w - 64, 34); } else text(x, `${host.byId.size} nodes · ${size(first = wire.snapshot(host.window, host.whole()).length)}`, p.w - 64, 34, 14.5, "rgba(255,255,255,.66)"); x.textAlign = "left";
    if (hoverId(p) === "again") disc(x, p.w - 34, 28, 19, HOV); icon(x, "down", p.w - 34, 28, "#fff", 20);
    x.save(); x.beginPath(); x.rect(0, HEAD - 2, p.w, p.h - HEAD - foot() + 6); x.clip();
    list.forEach((row, i) => {
      if (i >= shown) return; const y = rowY(i, w), glow = Math.max(0, ...row.ids.map((id) => flash.get(id) ?? 0)), on = row.ids.includes(link);
      if (y < HEAD - TR || y > p.h - foot() + 6) return;
      if (on) pill(x, 8, y, p.w - 16, TR, 11, "rgba(255,255,255,.15)"); if (glow) pill(x, 8, y, p.w - 16, TR, 11, `rgba(156,194,255,${0.5 * glow})`);
      const left = 20 + row.depth * 12; x.strokeStyle = "rgba(255,255,255,.1)"; x.lineWidth = 1; for (let d = 1; d <= row.depth; d++) { x.beginPath(); x.moveTo(14 + d * 12, y); x.lineTo(14 + d * 12, y + TR); x.stroke(); }
      x.font = MONO(14); x.fillStyle = row.n.kind === KIND.OPAQUE ? "#F4C77A" : "#9CC2FF"; const role = row.role.slice(2); x.fillText(role, left, y + 15.5); const at = left + x.measureText(role).width + 9;
      x.font = MONO(14); const end = row.state ? x.measureText(row.state).width + 10 : 0;
      if (row.value) text(x, row.value, at, y + 16, 14.5, "rgba(255,255,255,.9)", 400, p.w - 18 - at - end);
      if (row.state) { x.font = MONO(14); x.textAlign = "right"; x.fillStyle = row.state === "1" ? "#5EE08A" : row.state === "pixels" ? "#F4C77A" : "rgba(255,255,255,.62)"; x.fillText(row.state, p.w - 20, y + 15.5); x.textAlign = "left"; }
    });
    x.restore();
    const y = p.h - foot() + 9; x.strokeStyle = "rgba(255,255,255,.14)"; x.lineWidth = 1; x.beginPath(); x.moveTo(18, y - 3); x.lineTo(p.w - 18, y - 3); x.stroke();
    [["up", log.up, "#F4C77A"], ["down", log.down, "#9CC2FF"]].forEach(([ic, words, ink], i) => { if (!words) return; x.font = MONO(14); x.fillStyle = log.lit === i + 1 ? "#fff" : "rgba(255,255,255,.72)"; x.textAlign = "right"; x.fillText(words, p.w - 24, y + 16 + i * 21); x.textAlign = "left"; icon(x, ic, p.w - 36 - x.measureText(words).width, y + 11 + i * 21, ink, 16); });
  } });

// ---- the same window, rebuilt from it (client/shared-ui Panel.kt, in the kitchen sink's glass) ----
const map = document.createElement("canvas"); { map.width = 300; map.height = 76; const x = map.getContext("2d")!; x.fillStyle = "#DDE7D6"; x.fillRect(0, 0, 300, 76); x.fillStyle = "#8FC1DA"; x.beginPath(); x.moveTo(0, 60); x.bezierCurveTo(70, 34, 130, 82, 200, 54); x.bezierCurveTo(240, 40, 270, 50, 300, 34); x.lineTo(300, 76); x.lineTo(0, 76); x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 4; for (const d of [[20, 0, 60, 60], [95, 0, 120, 60], [170, 0, 168, 58], [235, 0, 250, 46], [0, 18, 300, 10], [0, 40, 210, 32]]) { x.beginPath(); x.moveTo(d[0], d[1]); x.lineTo(d[2], d[3]); x.stroke(); } x.fillStyle = "#F0C75E"; x.fillRect(128, 15, 30, 14); x.fillStyle = "#B9D3A4"; x.fillRect(184, 14, 44, 18); x.fillStyle = "#E5584A"; x.beginPath(); x.arc(112, 30, 7, 0, 7); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.arc(112, 30, 2.6, 0, 7); x.fill(); }
type Box = { n: Node; x: number; y: number; w: number; h: number };
function boxes(model = phone): Box[] { const out: Box[] = []; const walk = (n: Node, px: number, py: number) => { const x = px + n.x * PT, y = py + n.y * PT; out.push({ n, x, y, w: n.w * PT, h: n.h * PT }); n.children.forEach((c) => walk(c, x, y)); }; if (model.root) walk(model.root, 0, 0); return out; }
const leaf = (n: Node) => n.kind === KIND.TEXT || n.kind === KIND.OPAQUE || canDo(n);
const notes = Object.assign(APPS.notes, {
  regions() {
    return boxes().filter(({ n, h }) => canDo(n) && h > 4 && (seen.get(n.id) ?? 1) > 0.9).flatMap(({ n, x, y, w, h }) => {
      const grow = Math.max(0, (46 - h) / 2), box = { x: x - (n.kind === KIND.BUTTON ? 2 : 0), y: y - Math.min(grow, 3), w: w + (n.kind === KIND.BUTTON ? 4 : 0), h: h + Math.min(grow, 3) * 2 };
      if (n.kind === KIND.SLIDER) return [{ ...box, id: `n${n.id}-`, w: w / 2, act: () => act(n.id, ACT.DECREMENT) }, { ...box, id: `n${n.id}+`, x: x + w / 2, w: w / 2, act: () => act(n.id, ACT.INCREMENT) }];
      return [{ ...box, id: n.kind === KIND.FIELD ? "field" : `n${n.id}`, node: n.id, act: () => act(n.id) }];
    });
  },
  draw(x, p) {
    glass(x, p.w, p.h, 36, 0.58, hoverOn(p)); const all = boxes(), side = all.find(({ n }) => n.kind === KIND.OUTLINE); if (side) pill(x, 10, 10, side.w - 14, p.h - 20, 28, "rgba(255,255,255,.05)");
    for (const { n, x: X, y: Y, w, h } of all) {
      if (!leaf(n) || h < 4) continue; const k = seen.get(n.id) ?? 1, on = link === n.id || n.children[0]?.children[0]?.id === link, cy = Y + h / 2;
      if (k <= 0) continue; x.save(); x.globalAlpha = k;
      if (k < 1) { x.strokeStyle = `rgba(156,194,255,${1 - k})`; x.lineWidth = 2; x.beginPath(); x.roundRect(X - 4, Y - 2, w + 8, h + 4, Math.min(18, h / 2)); x.stroke(); }
      if (n.kind === KIND.TEXT) { const inRow = n.parent?.parent?.kind === KIND.ROW, sel = inRow && n.parent.parent.has(FLAG.SELECTED), size = inRow ? 17 : 27; text(x, n.text ?? "", X, cy + size * 0.35, size, inRow && !sel ? "rgba(255,255,255,.72)" : "#fff", inRow ? (sel ? 500 : 400) : 600, w); }
      else if (n.kind === KIND.ROW) { const sel = n.has(FLAG.SELECTED); if (sel || on) pill(x, X, Y, w, h, h / 2, sel ? SEL : HOV); }
      else if (n.kind === KIND.BUTTON) { pill(x, X, Y, w, h, h / 2, on ? "rgba(255,255,255,.28)" : "rgba(255,255,255,.1)"); icon(x, n.label === "Share" ? "share" : "plus", X + w / 2, cy, "#fff", 22); }
      else if (n.kind === KIND.TOGGLE) {
        if (on) pill(x, X - 6, Y, w + 6, h, h / 2, HOV); x.beginPath(); x.arc(X + 20, cy, 12, 0, 7);
        if (n.on) { x.fillStyle = "#9CC2FF"; x.fill(); x.strokeStyle = "#0B1430"; x.lineWidth = 2.6; x.lineCap = "round"; x.beginPath(); x.moveTo(X + 14, cy); x.lineTo(X + 18.5, cy + 5); x.lineTo(X + 26.5, cy - 5); x.stroke(); } else { x.strokeStyle = "rgba(255,255,255,.65)"; x.lineWidth = 1.9; x.stroke(); }
        text(x, n.label ?? "", X + 46, cy + 7.5, 21, n.on ? "rgba(255,255,255,.55)" : "#fff", 400, w - 54);
      } else if (n.kind === KIND.FIELD) {
        const focused = n.has(FLAG.FOCUSED) && st.kb, find = n.placeholder === "Search"; pill(x, X, Y, w, h, h / 2, on || focused ? "rgba(255,255,255,.18)" : "rgba(255,255,255,.08)"); if (focused) { x.strokeStyle = "#9CC2FF"; x.lineWidth = 1.5; x.beginPath(); x.roundRect(X, Y, w, h, h / 2); x.stroke(); }
        const t = (n.text ?? "").slice(find ? -9 : -30), left = X + (find ? 38 : 20), size = find ? 17 : 20; if (find) icon(x, "search", X + 22, cy, "rgba(255,255,255,.6)", 18); text(x, t || n.placeholder || "", left, cy + size * 0.35, size, t ? "#fff" : "rgba(255,255,255,.5)", 400, X + w - left - 8); if (focused) pill(x, left + (t ? x.measureText(t).width + 1 : -1), cy - 13, 2, 26, 1, "#9CC2FF");
      } else if (n.kind === KIND.SLIDER) { const part = n.num ? (n.num.value - n.num.min) / (n.num.max - n.num.min) : 0; text(x, "A", X - 2, cy + 5, 15, "rgba(255,255,255,.6)"); const a = X + 20, b = w - 50; pill(x, a, cy - 2.5, b, 5, 3, "rgba(255,255,255,.2)"); pill(x, a, cy - 2.5, b * part, 5, 3, "#9CC2FF"); disc(x, a + b * part, cy, on ? 12 : 10, "#fff"); text(x, "A", X + w - 18, cy + 8, 23, "rgba(255,255,255,.6)"); }
      else if (n.kind === KIND.OPAQUE) { x.beginPath(); x.roundRect(X, Y, w, h, 18); x.clip(); const s = Math.max(w / map.width, h / map.height); x.drawImage(map, X + (w - map.width * s) / 2, Y + (h - map.height * s) / 2, map.width * s, map.height * s); x.fillStyle = "rgba(20,30,64,.2)"; x.fillRect(X, Y, w, h); if (on) { x.strokeStyle = "rgba(255,255,255,.8)"; x.lineWidth = 4; x.beginPath(); x.roundRect(X, Y, w, h, 18); x.stroke(); } }
      x.restore();
    }
  } });
const hoverOn = (p) => gaze.hover?.p === p || (p.win && gaze.hover?.p === p.win.chrome);
const hoverId = (p) => gaze.hover?.p === p ? gaze.hover.r?.id : undefined;

// ---- things that fly between the two ---------------------------------------
type Flight = { mesh: any; from: () => any; to: () => any; t: number; long: number; wait: number; spark: boolean; done?: () => void; turnA?: any; turnB?: any };
let flights: Flight[] = [];
const picture = (w: number, h: number, draw) => { const cv = document.createElement("canvas"); cv.width = w * 2; cv.height = h * 2; const x = cv.getContext("2d")!; x.scale(2, 2); draw(x); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
const sparkTex = {}; for (const [name, ink] of [["up", "244,199,122"], ["down", "156,194,255"]]) sparkTex[name] = picture(40, 40, (x) => { const g = x.createRadialGradient(20, 20, 0, 20, 20, 20); g.addColorStop(0, "#fff"); g.addColorStop(0.22, `rgba(${ink},1)`); g.addColorStop(1, `rgba(${ink},0)`); x.fillStyle = g; x.fillRect(0, 0, 40, 40); });
const flat = (tex, w, h) => { const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * K, h * K), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 })); mesh.renderOrder = 15; scene.add(mesh); return mesh; };
const on = (win, x: number, y: number) => { const { content } = win; return content.mesh.localToWorld(new THREE.Vector3((x / content.w - 0.5) * content.w * K, (0.5 - y / content.h) * content.h * K, 0.01)); };
const inTree = (id: number) => { const w = wins.tree, i = list.findIndex((row) => row.ids.includes(id)); if (!w || w.state !== "open") return null; const y = Math.max(HEAD, Math.min(w.content.h - foot(), rowY(Math.max(0, i), w) + TR / 2)); return on(w, 40 + (list[i]?.depth ?? 0) * 12, y); };
const inNotes = (id: number) => { const w = wins.notes, box = boxes().find(({ n }) => n.id === id); return w && box ? on(w, box.n.kind === KIND.TOGGLE ? box.x + 20 : box.x + box.w / 2, box.y + box.h / 2) : null; };
function fly(kind: "up" | "down", id: number, done?: () => void) {
  const [from, to] = kind === "up" ? [inNotes, inTree] : [inTree, inNotes]; if (Demo.still || !inTree(id) || !inNotes(id)) { Demo.after(Demo.still ? 0 : 220, () => done?.()); return; }
  flights.push({ mesh: flat(sparkTex[kind], 46, 46), from: () => from(id), to: () => to(id) ?? from(id), t: 0, long: 0.42, wait: 0, spark: true, done });
}
function chip(id: number, wait: number) {
  const box = boxes().find(({ n }) => n.id === id); if (!box || box.h < 4) { seen.set(id, 1); return; } if (Demo.still || !inTree(id)) { seen.set(id, 1); return; }
  seen.set(id, 0); const tex = picture(box.w, box.h, (x) => { const r = Math.min(20, box.h / 2); x.fillStyle = "rgba(156,194,255,.16)"; x.strokeStyle = "#9CC2FF"; x.lineWidth = 2; x.beginPath(); x.roundRect(1.5, 1.5, box.w - 3, box.h - 3, r); x.fill(); x.stroke(); x.font = MONO(15); x.fillStyle = "#CFE0FF"; if (box.w > 110) x.fillText(box.n.role.slice(2), 14, box.h / 2 + 5); });
  flights.push({ mesh: flat(tex, box.w, box.h), from: () => inTree(id), to: () => { const now = boxes().find(({ n }) => n.id === id) ?? box; return on(wins.notes, now.x + now.w / 2, now.y + now.h / 2); }, t: 0, long: 0.5, wait, spark: false, done: () => { due.set(id, 1); } });
}
function move(secs: number) {
  for (const f of [...flights]) {
    if (f.wait > 0) { f.wait -= secs; continue; } f.t += secs / f.long; const t = Math.min(1, f.t), e = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, a = f.from(), b = f.to(); if (!a || !b) { f.t = 1; }
    else { f.mesh.position.lerpVectors(a, b, e).multiplyScalar(1 - 0.1 * Math.sin(Math.PI * e)); f.mesh.position.y += 0.03 * Math.sin(Math.PI * e); if (f.spark) { f.mesh.quaternion.copy(camera.quaternion); f.mesh.scale.setScalar(0.8 + 0.5 * Math.sin(Math.PI * e)); f.mesh.material.opacity = 1; } else { f.mesh.quaternion.slerpQuaternions(wins.tree.g.getWorldQuaternion(new THREE.Quaternion()), wins.notes.g.getWorldQuaternion(new THREE.Quaternion()), e); f.mesh.scale.setScalar(0.25 + 0.75 * e); f.mesh.material.opacity = Math.min(1, t * 5) * 0.95; } }
    if (f.t >= 1) { scene.remove(f.mesh); f.mesh.geometry.dispose(); flights.splice(flights.indexOf(f), 1); f.done?.(); }
  }
}

// ---- sending ---------------------------------------------------------------
/** The whole window again, as a snapshot. */
function send() {
  if (wins.tree?.state !== "open" || wins.notes?.state !== "open") { lay(); return; }
  for (const f of flights) scene.remove(f.mesh); flights = []; seen.clear(); due.clear(); host.patch(); const shot = host.snapshot(); phone.snapshot(shot, roles); first = wire.snapshot(host.window, shot).length; log.up = ""; log.down = `snapshot ${shot.rev}  ${size(first)}`; log.lit = 2; list = rows(); w0();
  if (Demo.still) { shown = 99; paint(); return; }
  shown = 0; building = 0; for (const { n } of boxes()) if (leaf(n)) seen.set(n.id, 0);
}
let building = -1; const w0 = () => { if (wins.tree) wins.tree.scroll = 0; };
function build(secs: number) {
  if (building < 0) return; building += secs; const next = Math.min(list.length, Math.floor(building / 0.065)); if (next === shown) return;
  for (let i = shown; i < next; i++) for (const id of list[i].ids) { const n = host.byId.get(id); if (n && leaf(n)) chip(id, n.kind === KIND.TEXT && list[i].n !== n ? 0.06 : 0); flash.set(id, 1); }
  shown = next; follow(list[Math.max(0, next - 1)].n.id); if (next >= list.length) { building = -1; shown = 99; }
}
let wow = 0;
function act(id: number, type?: number, edit?: Action["edit"]) {
  const n = phone.nodes.get(id) ?? host.byId.get(id); if (!n) return; touched = true;
  type ??= n.kind === KIND.ROW ? ACT.SELECT : n.kind === KIND.FIELD ? ACT.FOCUS : ACT.PRESS;
  const a: Action = { seq: seq++, window: host.window, node: id, rev: phone.rev, type, edit };
  // the phone shows the likely result at once, and the Mac's answer confirms it
  if (type === ACT.PRESS && n.kind === KIND.TOGGLE) n.on = !n.on; if (type === ACT.SELECT) for (const row of n.parent!.children) row.flags = row === n ? row.flags | FLAG.SELECTED : row.flags & ~FLAG.SELECTED; if (type === ACT.FOCUS) { for (const o of phone.nodes.values()) if (o.kind === KIND.FIELD) o.flags &= ~FLAG.FOCUSED; n.flags |= FLAG.FOCUSED; field = id; NOTES[0].text = n.text ?? ""; if (!st.kb) { showKb(true); Demo.after(Demo.still ? 0 : 250, () => { if (!down && !gaze.keys) turn(wins.notes ? wins.notes.yawT * (room.narrow ? 1 : 0.35) : gaze.yaw, -3 * deg, 0.5); }); } }
  const name = { 1: "press", 4: "focus", 5: "select", 6: "increment", 7: "decrement", 13: "edit" }[type]; log.up = `${name} #${id}  ${size(wire.action(a).length)}`; log.down = ""; log.lit = 1; paint();
  const answer = () => {
    if (!host.handle(a)) return; flash.set(id, 1); list = rows(); follow(id); paint(); const p = host.patch(); if (!p) return;
    Demo.after(Demo.still || edit ? 0 : 160, () => { log.down = `patch ${p.rev}  ${size(wire.patch(p).length)}`; log.lit = 2; paint(); const land = () => { const fresh = p.ops.flatMap((op) => op.insert ? [op.insert.node.id] : []); for (const one of fresh) seen.set(one, 0); waiting.push(p); drain(); for (const one of fresh) { flash.set(one, 1); chip(one, 0); } for (const op of p.ops) if (op.update && op.update.w === undefined) flash.set(op.update.id, 1); paint(); if (!edit) { const now = Date.now(); if (now - wow > 2500) { wow = now; Demo.did("wow"); } } }; if (edit) land(); else fly("down", id, land); });
  };
  if (edit) answer(); else fly("up", id, answer);
}
const waiting: Patch[] = [];
/** Patches are applied in order; one for a later revision waits its turn. */
function drain() { waiting.sort((a, b) => a.base - b.base); while (waiting.length && waiting[0].base <= phone.rev) { const p = waiting.shift()!; if (p.base === phone.rev) phone.apply(p, roles); } }
let field = 0;
/** What the gaze keyboard types goes to the Mac as text edits. */
function typed() {
  const n = phone.nodes.get(field); if (!n) return; const now = NOTES[0].text, old = n.text ?? ""; if (now === old || waiting.length) return;
  let i = 0; while (i < now.length && now[i] === old[i]) i++; act(field, ACT.EDIT, { offset: i, gone: old.length - i, text: now.slice(i) });
}

// ---- where things stand ----------------------------------------------------
const paint = () => { wins.tree?.content.redraw(); wins.notes?.content.redraw(); };
function follow(id: number) { const w = wins.tree; if (!w) return; const space = w.content.h - HEAD - foot(), i = list.findIndex((row) => row.ids.includes(id)), most = Math.max(0, list.length * TR - space); APPS.tree.maxScroll = most; if (i >= 0) scrollTo = Math.max(0, Math.min(most, (i + 0.5) * TR - space / 2)); }
let scrollTo = 0, kindOf = "", look: { from: number[]; to: number[]; t: number; long: number; aim?: () => any } | null = null, touched = false;
function measure() {
  const { innerWidth: w, innerHeight: h } = window, narrow = w < 760 || w / h < 1.2;
  const px = narrow ? Math.min(w * 0.87 / 466, h / 900, 0.95) : Math.min(w / 1180, h / 950), f = px / (K / 1.3); // f: pixels to a metre one metre away
  VIEW.fov = 2 * Math.atan(h / 2 / f) / deg; VIEW.wide = Math.max(narrow ? 82 : 70, VIEW.fov); VIEW.tools = !narrow; VIEW.sky = Math.min(w, h) < 500 ? 2048 : 4096;
  const up = (y: number) => Math.atan((h / 2 - y) / f) / deg, high = narrow ? 300 * PT : 380 * PT; room = narrow ? { narrow, w: 300, h: 300, treeW: 466, treeH: Math.max(196, Math.min(330, h / px - high - 190)) } : { narrow, w: 470, h: 380, treeW: 346, treeH: 612 };
  const top = narrow ? 24 : Math.max(16, (h - (high + 150) * px) / 2); VIEW.home = up(top + high * px / 2); VIEW.dock = up(h - (narrow ? 34 : 40) * Math.min(1, px + 0.15) - 8); room.tree = narrow ? up(top + (high + 62 + room.treeH / 2) * px) : VIEW.home;
  return `${narrow}${Math.round(room.treeH / 20)}`;
}
function lay() {
  kindOf = measure(); dropWin("tree"); dropWin("notes"); Object.assign(APPS.tree, { w: room.treeW, h: room.treeH }); Object.assign(notes, { w: room.w * PT, h: room.h * PT }); dock.pitchT = dock.pitch = VIEW.dock * deg;
  host.resize(room.w, room.h); host.patch(); openApp("notes", 0); openApp("tree", 0); const a = wins.notes, b = wins.tree, set = (w, y, p) => { w.yaw = w.yawT = y * deg; w.pitch = w.pitchT = p * deg; w.vis = 1; };
  if (room.narrow) { set(a, 0, VIEW.home); set(b, 0, room.tree); b.chrome.regions = () => []; b.chrome.draw = () => {}; b.chrome.redraw(); b.g.scale.setScalar(1); } else { set(a, -10.8, VIEW.home); set(b, 23.9, VIEW.home); }
  send();
}
addEventListener("resize", () => { const now = measure(); dock.pitchT = VIEW.dock * deg; if (now !== kindOf) lay(); resize(); });

// A tap turns the head to what was tapped; the look does the rest, as in the headset.
const stage = document.getElementById("stage")!; let tap = 0, down: { x: number; y: number; at: number } | null = null;
stage.addEventListener("pointerdown", (e) => { tap++; down = { x: e.clientX, y: e.clientY, at: e.timeStamp }; look = null; touched = true; });
stage.addEventListener("pointerup", (e) => {
  const begun = down; down = null; if (!begun || Math.hypot(e.clientX - begun.x, e.clientY - begun.y) > 7 || e.timeStamp - begun.at > 500 || gaze.moving) return; const half = gaze.stereo ? innerWidth / 2 : innerWidth, x = gaze.stereo ? e.clientX % half : e.clientX, hit = pickAt(x / half * 2 - 1, 1 - e.clientY / innerHeight * 2);
  let to = hit?.point; if (hit?.r) { const { p, r } = hit, wide = r.w > 220; to = p.mesh.localToWorld(new THREE.Vector3(((wide ? 0 : r.x + r.w / 2) / p.w - 0.5) * p.w * K * (p.dist ? p.dist / 1.3 : 1), (0.5 - (r.y + r.h / 2) / p.h) * p.h * K * (p.dist ? p.dist / 1.3 : 1), 0)); if (wide) { const flatY = to.y; to = hit.point.clone(); to.y += (flatY - p.mesh.localToWorld(new THREE.Vector3(-0.5 * p.w * K, p.mesh.worldToLocal(hit.point.clone()).y, 0)).y); } }
  if (!to) { const s = Math.tan(camera.fov * deg / 2), v = new THREE.Vector3((x / half * 2 - 1) * s * camera.aspect, (1 - e.clientY / innerHeight * 2) * s, -1).applyQuaternion(camera.quaternion); to = v; }
  const back = [gaze.yaw, gaze.pitch], mine = ++tap; turn(Math.atan2(-to.x, -to.z), Math.asin(to.y / to.length()), 0.32); if (look && hit) { const { mesh } = hit.p, spot = mesh.worldToLocal(to.clone()); look.aim = () => mesh.localToWorld(spot.clone()); } // it may still be settling
  // once it has been pressed the head comes back, so the answer can be seen on both sides
  if (hit?.r?.act && !gaze.stereo && !(hit.p.win && hit.p !== hit.p.win.content) && hit.r.id !== "field") Demo.after(320 + hit.p.dwellMs() + 350, () => { if (tap === mine && !down && !gaze.keys && !gaze.moving) turn(back[0], back[1], 0.3); });
});
addEventListener("keydown", (e) => { if (!st.kb || e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).tagName === "BUTTON") return; if (e.key.length === 1) NOTES[0].text += e.key; else if (e.key === "Backspace") NOTES[0].text = NOTES[0].text.slice(0, -1); else if (e.key === "Enter") showKb(false); else return; e.preventDefault(); e.stopImmediatePropagation(); paint(); kb.redraw(); }, true);
// The move bar can also be dragged straight away with the mouse or a finger
let carried: { w: any; y: number; p: number; id: number } | null = null;
const wayTo = (e: PointerEvent) => { const s = Math.tan(camera.fov * deg / 2), v = new THREE.Vector3((e.clientX / innerWidth * 2 - 1) * s * camera.aspect, (1 - e.clientY / innerHeight * 2) * s, -1).normalize().applyQuaternion(camera.quaternion); return [Math.atan2(-v.x, -v.z), Math.asin(v.y)]; };
addEventListener("pointerdown", (e) => { if (gaze.stereo || gaze.moving || e.button || !stage.contains(e.target as HTMLElement)) return; const hit = pickAt(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); if (hit?.r?.id !== "bar") return; const [y, p] = wayTo(e), { win } = hit.p; carried = { w: win, y: win.yawT - y, p: win.pitchT - p, id: e.pointerId }; tap++; look = null; touched = true; down = null; stage.setPointerCapture(e.pointerId); e.stopImmediatePropagation(); }, true);
addEventListener("pointermove", (e) => { if (!carried || e.pointerId !== carried.id) return; const [y, p] = wayTo(e); carried.w.yawT = wrap(y + carried.y); carried.w.pitchT = Math.max(-25 * deg, Math.min(35 * deg, p + carried.p)); e.stopImmediatePropagation(); }, true);
for (const end of ["pointerup", "pointercancel"]) addEventListener(end, (e: PointerEvent) => { if (!carried || e.pointerId !== carried.id) return; const { w } = carried; carried = null; w.yawT = findSlot(w.yawT, w.pitchT, w); e.stopImmediatePropagation(); Demo.did("wow"); }, true);
function turn(y: number, p: number, long: number) { if (Demo.still) { gaze.look(gaze.yaw + wrap(y - gaze.yaw), p); return; } look = { from: [gaze.yaw, gaze.pitch], to: [gaze.yaw + wrap(y - gaze.yaw), p], t: 0, long }; }

// The first thing to try has a quiet ring round it
const ring = flat(picture(60, 60, (x) => { x.strokeStyle = "#9CC2FF"; x.lineWidth = 2.4; x.beginPath(); x.arc(30, 30, 26, 0, 7); x.stroke(); }), 60, 60); let beat = 0;
let was = 0, moving = false, before = 0;
function frame(now: number) {
  const secs = was ? Math.min(0.2, (now - was) / 1000) : 0.016; was = now; clock += secs;
  if (look) { if (look.aim) { const v = look.aim(); look.to = [look.from[0] + wrap(Math.atan2(-v.x, -v.z) - look.from[0]), Math.asin(v.y / v.length())]; } look.t += secs / look.long; const t = Math.min(1, look.t), e = 1 - (1 - t) ** 3; gaze.look(look.from[0] + (look.to[0] - look.from[0]) * e, look.from[1] + (look.to[1] - look.from[1]) * e); if (t === 1) look = null; }
  if (gaze.keys) { look = null; touched = true; }
  const linkNow = Number(/^(?:n|t)(\d+)/.exec(gaze.hover?.r?.id ?? "")?.[1] ?? gaze.hover?.r?.node ?? 0); let fresh = linkNow !== link; link = linkNow;
  build(secs); for (const [id] of due) { const k = (seen.get(id) ?? 0) + secs * 5; if (k >= 1) { seen.delete(id); due.delete(id); } else seen.set(id, k); fresh = true; }
  for (const [id, k] of flash) { if (k - secs * 1.4 <= 0) flash.delete(id); else flash.set(id, k - secs * 1.4); fresh = true; }
  const t = wins.tree; if (t && building < 0 && link && gaze.hover?.p !== t.content && link !== before) follow(link); before = link; if (t && Math.abs(scrollTo - t.scroll) > 0.4 && gaze.hover?.p !== t.content) { t.scroll += (scrollTo - t.scroll) * Math.min(1, secs * 9); fresh = true; }
  if (st.kb) typed(); if (fresh || building >= 0) paint(); move(secs);
  const box = boxes().find(({ n }) => n.kind === KIND.TOGGLE && !n.on); if (!touched && !look && building < 0 && !flights.length && box && wins.notes?.state === "open" && seen.size === 0) { beat += Demo.still ? 0 : secs; const k = Demo.still ? 0.3 : beat / 1.6 % 1; ring.position.copy(on(wins.notes, box.x + 20, box.y + box.h / 2)); ring.quaternion.copy(wins.notes.g.quaternion); ring.scale.setScalar(0.55 + k * 0.6); ring.material.opacity = (1 - k) * 0.95; } else ring.material.opacity = 0;
  if (moving && !gaze.moving) Demo.did("wow"); moving = gaze.moving;
  step(secs, clock);
}
let clock = 0;
document.getElementById("bAgain")!.onclick = () => { host = new HostWindow(folders()); phone = new Model(); waiting.length = 0; NOTES[0].text = ""; if (st.kb) showKb(false); recenter(); lay(); gaze.look(gaze.yaw, 0); };
document.getElementById("load")!.remove(); lay(); resize(); if (!Demo.still && !room.narrow) { gaze.look(13 * deg, 1 * deg); turn(0, 0, 2.2); }
Demo.after(1800, hideHint); Demo.frame(frame); Demo.after(150, () => Demo.ready());
