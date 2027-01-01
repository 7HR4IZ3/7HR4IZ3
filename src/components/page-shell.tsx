import type { ReactNode } from "react";

export function PageShell({ children }: { children: ReactNode }) {
  return <main id="main-content" className="page-shell" tabIndex={-1}>{children}</main>;
}
