import Link from "next/link";
import { PageShell } from "@/components/page-shell";

export default function NotFound() {
  return (
    <PageShell>
      <header className="index-intro"><h1>404</h1><Link className="working-set__all" href="/" style={{ width: "fit-content" }}>Home</Link></header>
    </PageShell>
  );
}
