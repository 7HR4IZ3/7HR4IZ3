/** Papa Parse, as far as the project uses it: text or a file, a header row, quoted fields, and empty lines left out. */
type Results = { data: Record<string, string>[]; meta: { fields: string[] }; errors: unknown[] };
export function rows(text: string): string[][] {
  const out: string[][] = [[]]; let field = ""; let quoted = false; const src = text.replace(/^\ufeff/, "");
  for (let at = 0; at < src.length; at += 1) {
    const letter = src[at]!;
    if (quoted) { if (letter !== '"') field += letter; else if (src[at + 1] === '"') { field += '"'; at += 1; } else quoted = false; }
    else if (letter === '"' && !field) quoted = true;
    else if (letter === ",") { out.at(-1)!.push(field); field = ""; }
    else if (letter === "\n" || letter === "\r") { if (letter === "\r" && src[at + 1] === "\n") at += 1; out.at(-1)!.push(field); field = ""; out.push([]); }
    else field += letter;
  }
  out.at(-1)!.push(field);
  return out.filter((row) => row.length > 1 || row[0] !== "");
}
function parse(source: string | File, { complete, error }: { header?: boolean; skipEmptyLines?: boolean; complete: (results: Results) => void; error?: (error: Error) => void }) {
  const done = (text: string) => { const [fields = [], ...rest] = rows(text); complete({ data: rest.map((row) => Object.fromEntries(fields.map((name, at) => [name, row[at] ?? ""]))), meta: { fields }, errors: [] }); };
  if (typeof source === "string") done(source); else source.text().then(done, (reason: Error) => error?.(reason));
}
export default { parse };
