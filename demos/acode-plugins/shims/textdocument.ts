/** vscode-languageserver-textdocument: a text with line and character places. */
type Place = { line: number; character: number };
export class TextDocument {
  constructor(public uri: string, public languageId: string, public version: number, private text: string) {}
  static create = (uri: string, languageId: string, version: number, text: string) => new TextDocument(uri, languageId, version, text);
  static update(doc: TextDocument, changes: { range?: { start: Place; end: Place }; text: string }[], version: number) { for (const { range, text } of changes) doc.text = range ? doc.text.slice(0, doc.offsetAt(range.start)) + text + doc.text.slice(doc.offsetAt(range.end)) : text; doc.version = version; return doc; }
  getText() { return this.text; }
  offsetAt({ line, character }: Place) { let at = 0; while (line-- > 0) { const next = this.text.indexOf("\n", at); if (next < 0) return this.text.length; at = next + 1; } const end = this.text.indexOf("\n", at); return Math.min(at + character, end < 0 ? this.text.length : end); }
  positionAt(at: number): Place { const before = this.text.slice(0, at), line = before.split("\n").length - 1; return { line, character: at - before.lastIndexOf("\n") - 1 }; }
}
