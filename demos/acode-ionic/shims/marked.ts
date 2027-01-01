/** A small Markdown reader in place of marked: what plugin readmes and notes use. */
const safe = (text: string) => text.replace(/&(?!\w+;)/g, "&amp;").replace(/<(?!\/?(?:kbd|b|i|br|img|a|em|strong|code)\b)/g, "&lt;");
const inline = (text: string) => { const kept: string[] = []; const keep = (html: string) => `\0${kept.push(html) - 1}\0`; return safe(text.replace(/`([^`]+)`/g, (_, code) => keep(`<code>${code.replace(/</g, "&lt;")}</code>`))).replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\[([^\]]+)\]\(([^)\s]+)[^)]*\)/g, '<a href="$2">$1</a>').replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^\w*])[*_]([^*_]+)[*_](?!\w)/g, "$1<em>$2</em>").replace(/\0(\d+)\0/g, (_, i) => kept[Number(i)]); };
export function marked(source: string): string {
  const lines = source.replace(/\r/g, "").split("\n"), out: string[] = []; let at = 0, text: string[] = [];
  const flush = () => { if (text.length) out.push(`<p>${inline(text.join("\n"))}</p>`); text = []; };
  const items = (pad: number): string => { const kind = /^\s*\d+\./.test(lines[at]) ? "ol" : "ul"; let html = `<${kind}>`; while (at < lines.length) { const hit = lines[at].match(/^(\s*)(?:[-*+]|\d+\.)\s+(.*)$/); if (!hit) { if (lines[at].trim() && /^\s{2,}/.test(lines[at])) { html = html.replace(/<\/li>$/, ` ${inline(lines[at].trim())}</li>`); at++; continue; } if (!lines[at].trim() && /^\s*(?:[-*+]|\d+\.)\s/.test(lines[at + 1] ?? "")) { at++; continue; } break; } if (hit[1].length < pad) break; if (hit[1].length > pad) { html = html.replace(/<\/li>$/, `${items(hit[1].length)}</li>`); continue; } at++; html += `<li>${inline(hit[2])}</li>`; } return `${html}</${kind}>`; };
  while (at < lines.length) {
    const line = lines[at], head = line.match(/^(#{1,6})\s+(.*)$/);
    if (/^\s*```/.test(line)) { flush(); const body: string[] = []; at++; while (at < lines.length && !/^\s*```/.test(lines[at])) body.push(lines[at++]); at++; out.push(`<pre><code>${body.join("\n").replace(/&/g, "&amp;").replace(/</g, "&lt;")}</code></pre>`); continue; }
    if (head) { flush(); out.push(`<h${head[1].length}>${inline(head[2])}</h${head[1].length}>`); at++; continue; }
    if (/^\s*(---+|\*\*\*+)\s*$/.test(line)) { flush(); out.push("<hr>"); at++; continue; }
    if (/^\s*(?:[-*+]|\d+\.)\s+/.test(line)) { flush(); out.push(items(line.match(/^\s*/)![0].length)); continue; }
    if (/^>\s?/.test(line)) { flush(); const body: string[] = []; while (/^>\s?/.test(lines[at] ?? "")) body.push(lines[at++].replace(/^>\s?/, "")); out.push(`<blockquote>${marked(body.join("\n"))}</blockquote>`); continue; }
    if (/^\|.*\|/.test(line) && /^\|[\s:|-]+\|/.test(lines[at + 1] ?? "")) { flush(); const cells = (row: string, kind: string) => `<tr>${row.trim().replace(/^\||\|$/g, "").split("|").map((one) => `<${kind}>${inline(one.trim())}</${kind}>`).join("")}</tr>`; let html = `<table>${cells(line, "th")}`; at += 2; while (/^\|/.test(lines[at] ?? "")) html += cells(lines[at++], "td"); out.push(`${html}</table>`); continue; }
    if (!line.trim()) flush(); else text.push(line); at++;
  }
  flush(); return out.join("\n");
}
marked.parse = marked;
