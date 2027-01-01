import dump from "./project/sample-notes.json";

/* The Mac's side, carried over from the project's mock host (client/mock-host AxDump.kt and HostWindow.kt): the same kinds, flags,
   action bits, IDs and answers, and the same messages (proto/macland/v1), written out as real protobuf so their sizes are true. */
export const KIND = { WINDOW: 1, GROUP: 2, SCROLL: 3, SPLIT: 4, TOOLBAR: 5, TEXT: 10, IMAGE: 12, BUTTON: 20, TOGGLE: 21, SLIDER: 25, FIELD: 30, LIST: 40, OUTLINE: 42, ROW: 43, CELL: 44, OPAQUE: 127 } as const;
export const FLAG = { FOCUSED: 2, SELECTED: 4, CHECKED: 8, EDITABLE: 32, PIXELS: 64 } as const;
const DO = { PRESS: 1, SET: 4, FOCUS: 8, SELECT: 16, INC: 32, DEC: 64, MENU: 128, CONFIRM: 256, RAISE: 1024 } as const;
export const ACT = { PRESS: 1, FOCUS: 4, SELECT: 5, INCREMENT: 6, DECREMENT: 7, TYPE: 12, EDIT: 13 } as const;
const KINDS: Record<string, number> = { AXWindow: KIND.WINDOW, AXToolbar: KIND.TOOLBAR, AXButton: KIND.BUTTON, AXCheckBox: KIND.TOGGLE, AXTextField: KIND.FIELD, AXStaticText: KIND.TEXT, AXList: KIND.LIST, AXOutline: KIND.OUTLINE, AXRow: KIND.ROW, AXCell: KIND.CELL, AXSlider: KIND.SLIDER, AXScrollArea: KIND.SCROLL, AXSplitGroup: KIND.SPLIT, AXGroup: KIND.GROUP };
const BITS: Record<string, number> = { AXPress: DO.PRESS, AXIncrement: DO.INC, AXDecrement: DO.DEC, AXShowMenu: DO.MENU, AXConfirm: DO.CONFIRM, AXRaise: DO.RAISE };

export type Num = { value: number; min: number; max: number };
/** A node as it travels: in a snapshot, absent is the default; in an update, absent is unchanged. */
export type Sent = { id: number; kind?: number; flags?: number; actions?: number; label?: string; text?: string; num?: Num; on?: boolean; x?: number; y?: number; w?: number; h?: number; count?: number; placeholder?: string };
export type Op = { update?: Sent; insert?: { node: Sent; parent: number; index: number }; remove?: number; edit?: { id: number; offset: number; gone: number; text: string } };
export type Patch = { window: number; base: number; rev: number; ops: Op[]; acked: number[] };
export type Action = { seq: number; window: number; node: number; rev: number; type: number; text?: string; edit?: { offset: number; gone: number; text: string } };
type Dumped = { role: string; subrole?: string; frame: number[]; title?: string; label?: string; value?: string; placeholder?: string; selected?: boolean; needsPixels?: boolean; actions?: string[]; children?: Dumped[] };

export class Node {
  flags = 0; actions = 0; label?: string; text?: string; num?: Num; on?: boolean; x = 0; y = 0; w = 0; h = 0; placeholder?: string; parent?: Node; children: Node[] = [];
  constructor(readonly id: number, public kind: number, public role: string) {}
  has(flag: number) { return (this.flags & flag) !== 0; }
  sent(tree = true): Sent { return { id: this.id, kind: this.kind, flags: this.flags || undefined, actions: this.actions || undefined, label: this.label, text: this.text, num: this.num, on: this.on, x: this.x, y: this.y, w: this.w, h: this.h, placeholder: this.placeholder, count: tree ? this.children.length || undefined : undefined }; }
}
/** What Notes would show for each folder. Travel is the fixture's own; the rest is the kitchen sink's sample content. */
export type Folder = { t: string; items: string[]; done: boolean[] };

export class HostWindow {
  readonly window = 4101; rev = 1; root: Node; byId = new Map<number, Node>();
  private pending: Op[] = []; private acked: number[] = []; private next = 1;
  constructor(private folders: Folder[]) {
    const one = dump.windows[0] as unknown as { tree: Dumped };
    const build = (m: Dumped, px: number, py: number): Node => {
      const [x, y, w, h] = m.frame, kind = m.role === "AXImage" ? (m.needsPixels ? KIND.OPAQUE : KIND.IMAGE) : KINDS[m.role] ?? (m.children?.length ? KIND.GROUP : KIND.OPAQUE), n = new Node(this.next++, kind, m.role);
      Object.assign(n, { x: x - px, y: y - py, w, h, label: m.title ?? m.label, placeholder: m.placeholder, flags: (m.selected ? FLAG.SELECTED : 0) | (m.needsPixels ? FLAG.PIXELS : 0) });
      if (kind === KIND.TOGGLE) { n.on = m.value === "1"; if (n.on) n.flags |= FLAG.CHECKED; } else if (kind === KIND.SLIDER) { const v = Number(m.value); n.num = { value: v, min: 0, max: v > 1 ? 100 : 1 }; } else if (kind === KIND.TEXT || kind === KIND.FIELD) n.text = m.value;
      n.actions = (m.actions ?? []).reduce((bits, a) => bits | (BITS[a] ?? 0), 0);
      if (kind === KIND.FIELD) { n.actions |= DO.SET | DO.FOCUS; n.flags |= FLAG.EDITABLE; } if (kind === KIND.ROW) n.actions |= DO.SELECT; if (kind === KIND.TOGGLE) n.actions |= DO.PRESS;
      this.byId.set(n.id, n); for (const c of m.children ?? []) { const child = build(c, x, y); child.parent = n; n.children.push(child); }
      return n;
    };
    this.root = build(one.tree, one.tree.frame[0], one.tree.frame[1]);
  }
  of(kind: number) { return [...this.byId.values()].filter((n) => n.kind === kind); }
  /** The host makes the Mac window the size the panel can show legibly (D38, D127) and Notes lays itself out again. */
  resize(w: number, h: number) {
    const narrow = w < 400, side = narrow ? 88 : 132, [bar, split] = this.root.children, [scroll, body] = split.children, outline = scroll.children[0], edge = narrow ? 14 : 24, room = w - side - edge * 2;
    const set = (n: Node, x: number, y: number, ww: number, hh: number) => { if (n.x === x && n.y === y && n.w === ww && n.h === hh) return; Object.assign(n, { x, y, w: ww, h: hh }); this.pending.push({ update: { id: n.id, x, y, w: ww, h: hh } }); };
    set(this.root, 0, 0, w, h); set(bar, 0, 0, w, 52); const [add, share, find] = bar.children, wide = narrow ? 92 : 130; set(find, w - edge + 4 - wide, 12, wide, 28); set(share, w - edge - 6 - wide - 32, 12, 32, 28); set(add, w - edge - 12 - wide - 64, 12, 32, 28);
    set(split, 0, 52, w, h - 52); set(scroll, 0, 0, side, h - 52); set(outline, 0, 0, side, h - 52);
    outline.children.forEach((row, i) => { set(row, 8, 8 + i * 34, side - 16, 32); set(row.children[0], 0, 0, side - 16, 32); set(row.children[0].children[0], 12, 6, side - 40, 20); });
    set(body, side, 0, w - side, h - 52); const [title, field, list, slider, map] = body.children; set(title, edge, 14, room, 30); set(field, edge, 54, room, 32);
    list.children.forEach((item, i) => set(item, 0, i * 34, room, 30)); const long = list.children.length * 34; set(list, edge, 96, room, long);
    set(slider, edge + 6, 104 + long, Math.min(200, room - 12), 24); const left = h - 52 - (138 + long) - 16; set(map, edge, 138 + long, room, left > 24 ? left : 0);
  }
  whole(): { rev: number; nodes: Sent[] } { const nodes: Sent[] = []; const walk = (n: Node) => { nodes.push(n.sent()); n.children.forEach(walk); }; walk(this.root); return { rev: this.rev, nodes }; }
  snapshot() { this.pending = []; return this.whole(); }
  /** Everything since the last tick as one patch, or nothing. */
  patch(): Patch | null { if (!this.pending.length && !this.acked.length) return null; const p = { window: this.window, base: this.rev, rev: this.rev + 1, ops: this.pending, acked: this.acked }; this.rev++; this.pending = []; this.acked = []; return p; }
  handle(a: Action): boolean {
    const n = this.byId.get(a.node); if (!n) return false; let ok = true;
    if (a.type === ACT.PRESS) { if (n.kind === KIND.TOGGLE) this.turn(n, !n.on); else if (n.kind === KIND.ROW) this.select(n); else if (n.label === "New Item") this.add(); else ok = (n.actions & DO.PRESS) !== 0; }
    else if (a.type === ACT.SELECT) this.select(n); else if (a.type === ACT.FOCUS) { for (const o of this.byId.values()) if (o !== n && o.has(FLAG.FOCUSED)) { o.flags &= ~FLAG.FOCUSED; this.flags(o); } n.flags |= FLAG.FOCUSED; this.flags(n); }
    else if ((a.type === ACT.INCREMENT || a.type === ACT.DECREMENT) && n.num) { const step = (n.num.max - n.num.min) / 10; n.num = { ...n.num, value: Math.max(n.num.min, Math.min(n.num.max, n.num.value + (a.type === ACT.INCREMENT ? step : -step))) }; this.pending.push({ update: { id: n.id, num: n.num } }); }
    else if (a.type === ACT.EDIT && a.edit) { const old = n.text ?? ""; n.text = old.slice(0, a.edit.offset) + a.edit.text + old.slice(a.edit.offset + a.edit.gone); this.pending.push({ edit: { id: n.id, ...a.edit } }); }
    else ok = false;
    if (ok) this.acked.push(a.seq); return ok;
  }
  private flags(n: Node) { this.pending.push({ update: { id: n.id, flags: n.flags } }); }
  private turn(n: Node, on: boolean) { n.on = on; n.flags = on ? n.flags | FLAG.CHECKED : n.flags & ~FLAG.CHECKED; const folder = this.folders[this.at], i = n.parent!.children.indexOf(n); if (folder && i >= 0) folder.done[i] = on; this.pending.push({ update: { id: n.id, on, flags: n.flags } }); }
  get at() { return this.of(KIND.ROW).findIndex((row) => row.has(FLAG.SELECTED)); }
  private select(n: Node) {
    for (const row of n.parent!.children) if (row !== n && row.has(FLAG.SELECTED)) { row.flags &= ~FLAG.SELECTED; this.flags(row); } if (n.has(FLAG.SELECTED)) return; n.flags |= FLAG.SELECTED; this.flags(n);
    // the app shows the chosen folder
    const folder = this.folders[this.at], body = this.root.children[1].children[1], [title, , list] = body.children; title.text = this.root.label = folder.t; this.pending.push({ update: { id: this.root.id, label: folder.t } }); this.pending.push({ update: { id: title.id, text: folder.t } });
    while (list.children.length > folder.items.length) { const gone = list.children.pop()!; this.byId.delete(gone.id); this.pending.push({ remove: gone.id }); }
    folder.items.forEach((label, i) => { const on = folder.done[i], item = list.children[i]; if (!item) { this.item(list, label, on); return; } item.label = label; item.on = on; item.flags = on ? FLAG.CHECKED : 0; this.pending.push({ update: { id: item.id, label, on, flags: item.flags } }); });
    this.resize(this.root.w, this.root.h);
  }
  private item(list: Node, label: string, on: boolean) { const item = new Node(this.next++, KIND.TOGGLE, "AXCheckBox"); Object.assign(item, { label, on, flags: on ? FLAG.CHECKED : 0, actions: DO.PRESS, y: list.children.length * 34, w: list.w, h: 30, parent: list }); list.children.push(item); this.byId.set(item.id, item); this.pending.push({ insert: { node: item.sent(false), parent: list.id, index: list.children.length - 1 } }); }
  private add() { const [list] = this.of(KIND.LIST), folder = this.folders[this.at]; if (list.children.length >= 5) return; const label = `New item ${list.children.length + 1}`; folder.items.push(label); folder.done.push(false); this.item(list, label, false); this.resize(this.root.w, this.root.h); }
}

/** The phone's copy, as WindowModel keeps it: a whole tree from a snapshot, then ops. */
export class Model {
  nodes = new Map<number, Node>(); root!: Node; rev = -1;
  snapshot({ rev, nodes }: { rev: number; nodes: Sent[] }, roles: (id: number) => string) { this.nodes.clear(); let i = 0; const read = (parent?: Node): Node => { const sent = nodes[i++], n = new Node(sent.id, sent.kind!, roles(sent.id)); this.merge(n, sent); n.parent = parent; this.nodes.set(n.id, n); for (let k = 0; k < (sent.count ?? 0); k++) n.children.push(read(n)); return n; }; this.root = read(); this.rev = rev; }
  private merge(n: Node, sent: Sent) { for (const [key, value] of Object.entries(sent)) if (value !== undefined && key !== "count" && key !== "id") (n as unknown as Record<string, unknown>)[key] = value; }
  apply(p: Patch, roles: (id: number) => string): number[] {
    const touched: number[] = []; if (p.base !== this.rev) return touched;
    for (const op of p.ops) {
      if (op.update) { const n = this.nodes.get(op.update.id); if (n) { this.merge(n, op.update); if (op.update.w === undefined) touched.push(n.id); } }
      if (op.insert) { const { node, parent, index } = op.insert, to = this.nodes.get(parent)!, n = new Node(node.id, node.kind!, roles(node.id)); this.merge(n, node); n.parent = to; to.children.splice(index, 0, n); this.nodes.set(n.id, n); touched.push(n.id); }
      if (op.remove) { const n = this.nodes.get(op.remove); if (n) { n.parent!.children.splice(n.parent!.children.indexOf(n), 1); this.nodes.delete(n.id); } }
      if (op.edit) { const n = this.nodes.get(op.edit.id); if (n) { const old = n.text ?? ""; n.text = old.slice(0, op.edit.offset) + op.edit.text + old.slice(op.edit.offset + op.edit.gone); touched.push(n.id); } }
    }
    this.rev = p.rev; return touched;
  }
}

// ---- protobuf, just the messages used here --------------------------------
const utf = new TextEncoder();
const varint = (n: number): number[] => { const out: number[] = []; while (n > 127) { out.push((n % 128) | 128); n = Math.floor(n / 128); } out.push(n); return out; };
const num = (field: number, n?: number) => n === undefined ? [] : [...varint(field * 8), ...varint(n)];
const some = (field: number, n: number) => n ? num(field, n) : []; // proto3 leaves a plain zero out
const zig = (field: number, n?: number) => n === undefined ? [] : num(field, n < 0 ? -n * 2 - 1 : n * 2);
const part = (field: number, bytes: number[]) => [...varint(field * 8 + 2), ...varint(bytes.length), ...bytes];
const str = (field: number, s?: string) => s === undefined ? [] : part(field, [...utf.encode(s)]);
const double = (field: number, n: number) => n ? [field * 8 + 1, ...new Uint8Array(new Float64Array([n]).buffer)] : [];
const node = (n: Sent): number[] => [...num(1, n.id), ...num(2, n.kind), ...num(3, n.flags), ...num(4, n.actions), ...str(5, n.label), ...str(6, n.text), ...(n.num ? part(7, [...double(1, n.num.value), ...double(2, n.num.min), ...double(3, n.num.max)]) : []), ...num(8, n.on === undefined ? undefined : Number(n.on)), ...zig(9, n.x), ...zig(10, n.y), ...num(11, n.w), ...num(12, n.h), ...num(13, n.count), ...str(27, n.placeholder)];
const edit = (e: { offset: number; gone: number; text: string }) => [...some(1, e.offset), ...some(2, e.gone), ...(e.text ? str(3, e.text) : [])];
export const wire = {
  node,
  snapshot: (window: number, s: { rev: number; nodes: Sent[] }) => part(1, [...num(1, window), ...num(2, s.rev), ...s.nodes.flatMap((n) => part(3, node(n)))]),
  patch: (p: Patch) => part(1, [...num(1, p.window), ...some(2, p.base), ...num(3, p.rev), ...p.ops.flatMap((op) => part(4, op.update ? part(3, node(op.update)) : op.insert ? part(1, [...part(1, node(op.insert.node)), ...num(2, op.insert.parent), ...some(3, op.insert.index)]) : op.remove ? num(2, op.remove) : part(5, [...num(1, op.edit!.id), ...part(2, edit(op.edit!))]))), ...(p.acked.length ? part(7, p.acked.flatMap(varint)) : [])]),
  action: (a: Action) => part(1, [...num(1, a.seq), ...num(2, a.window), ...num(3, a.node), ...num(4, a.rev), ...num(5, a.type), ...str(6, a.text), ...(a.edit ? part(10, edit(a.edit)) : [])]),
};
