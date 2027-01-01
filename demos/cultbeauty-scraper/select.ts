/** The part of Scrapy's selectors that the spider uses: a chain of simple steps, then ::text or ::attr(name). Each step looks below the last, and the first may be the node it starts from. */
export type Seen = (element: Element, selector: string) => void;
type Root = Element | Document;
const split = (selector: string) => { const end = /::(text|attr\((["']?)([\w-]+)\2\))$/.exec(selector.trim()); return { steps: (selector.trim().slice(0, end ? -end[0].length : undefined) || "*").match(/(?:\[[^\]]*\]|[^\s[])+/g) ?? ["*"], take: end ? (end[1] === "text" ? "text" : end[3]) : "" }; };
const inOrder = (a: Node, b: Node) => (a === b ? 0 : a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);

export class Picked {
  constructor(private roots: Root[], private seen: Seen, private texts: string[] | null = null) {}
  css(selector: string): Picked {
    const { steps, take } = split(selector);
    let now: Root[] = this.roots;
    for (const [at, step] of steps.entries()) {
      const next = new Set<Element>();
      for (const root of now) { if (at === 0 && root.nodeType === 1 && (root as Element).matches(step)) next.add(root as Element); for (const one of root.querySelectorAll(step)) next.add(one); }
      now = [...next];
    }
    const found = (now as Element[]).sort(inOrder);
    if (!take) { for (const one of found) this.seen(one, selector); return new Picked(found, this.seen); }
    const texts: string[] = [];
    for (const one of found) {
      if (take === "text") { const mine = [...one.childNodes].filter((node) => node.nodeType === 3).map((node) => node.nodeValue ?? ""); if (mine.length) this.seen(one, selector); texts.push(...mine); }
      else { const value = one.getAttribute(take); if (value !== null) { this.seen(one, selector); texts.push(value); } }
    }
    return new Picked([], this.seen, texts);
  }
  get(otherwise: string | null = null): string | null { return this.texts?.[0] ?? otherwise; }
  getall() { return this.texts ?? []; }
  get length() { return this.texts?.length ?? this.roots.length; }
  *[Symbol.iterator]() { for (const root of this.roots) yield new Picked([root], this.seen); }
  slice(to: number) { return new Picked(this.roots.slice(0, to), this.seen); }
  attrib(name: string): string { const value = (this.roots[0] as Element).getAttribute(name); if (value === null) throw Object.assign(new Error(name), { missing: true }); return value; }
}
