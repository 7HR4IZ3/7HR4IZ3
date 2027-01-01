// Turns the sample's README into the same elements react-markdown would: headings, lists, code, links and paragraphs.
import { createElement, type ComponentType, type ReactNode } from "react";

type Parts = { a: ComponentType<{ href?: string; children?: ReactNode }>; code: ComponentType<{ className?: string; children?: ReactNode }> };
export default function ReactMarkdown({ children, components, urlTransform }: { children: string; components: Parts; urlTransform: (url: string, key: string) => string }) {
  const inline = (text: string): ReactNode[] => text.split(/(`[^`]+`|\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/).map((part, at) => {
    if (part.startsWith("`")) return <components.code key={at}>{part.slice(1, -1)}</components.code>;
    if (part.startsWith("**")) return <strong key={at}>{part.slice(2, -2)}</strong>;
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    return link ? <components.a key={at} href={urlTransform(link[2]!, "href")}>{link[1]}</components.a> : part;
  });
  return children.split(/(```[\s\S]*?```)/).flatMap((chunk, at) => {
    const code = /^```(\w*)\n([\s\S]*?)```$/.exec(chunk);
    if (code) return [<pre key={at}><code className={`language-${code[1]}`}>{code[2]}</code></pre>];
    return chunk.split(/\n{2,}/).filter((block) => block.trim()).map((block, n) => {
      const key = `${at}-${n}`; const text = block.trim(); const head = /^(#{1,4}) (.*)$/.exec(text);
      if (head) return createElement(`h${head[1]!.length}`, { key }, inline(head[2]!));
      if (/^\d+\. /.test(text)) return <ol key={key}>{text.split(/\n(?=\d+\. )/).map((item, i) => <li key={i}>{inline(item.replace(/^\d+\. /, "").replace(/\n\s*/g, " "))}</li>)}</ol>;
      return <p key={key}>{inline(text.replace(/\n/g, " "))}</p>;
    });
  });
}
