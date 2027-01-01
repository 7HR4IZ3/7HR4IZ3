import Link from "next/link";
import { Social } from "@/components/social";
import { siteConfig } from "@/content/site";

export function SiteFooter() {
  return (
    <footer className="site-footer" data-cover="" data-ledge="shelf">
      <div><strong>{siteConfig.alias}</strong><span>{siteConfig.name}</span></div>
      <nav className="site-footer__links" aria-label="Footer navigation"><Social /><Link href="/work">Work</Link><Link href="/showcase/ink-blueprint">Blueprint field</Link></nav>
    </footer>
  );
}
