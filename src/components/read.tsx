import type { ReactNode } from "react";
import { Icon } from "@/components/icons";

/** Words that are there for whoever wants them, and out of the way for everyone else. */
export function Read({ text, children, label }: { text?: string; children?: ReactNode; label: string }) {
  const at = text ? text.search(/[.!?](\s|$)/) + 1 : 0;
  const [first, rest] = text ? [text.slice(0, at || undefined), at ? text.slice(at).trim() : ""] : ["", ""];
  if (text && !rest && !children) return <p className="read__first">{text}</p>;
  return (
    <div className="read">
      {first && <p className="read__first">{first}</p>}
      <details><summary aria-label={label}><Icon name="plus" size={20} /></summary>{rest && <p>{rest}</p>}{children}</details>
    </div>
  );
}
