"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { CrewControls } from "@/components/crew-controls";
import { Scene } from "@/components/scene";
import { contactHref, siteConfig } from "@/content/site";

const links = [["/work", "Work"], ["/about", "About"], ["/#contact", "Contact"]] as const;
/** Pages with a look of their own, and the phone's page, which is only controls. */
const apart = ["/showcase", "/private", "/remote"];

export function SiteChrome({ children }: { children: ReactNode }) {
  const path = usePathname();
  if (apart.some((start) => path.startsWith(start))) return children;
  return (
    <Scene controls={<CrewControls />}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <div className={path === "/" ? "sky" : "sky sky--low"} data-sky="">
        <header className="header">
          <Link className="header__mark" href="/" aria-label="Thraize, home">Thraize</Link>
          <nav aria-label="Main">{links.map(([href, label]) => <Link href={href} key={href} aria-current={path.startsWith(href) ? "page" : undefined}>{label}</Link>)}</nav>
        </header>
      </div>
      {children}
      <footer className="ground" data-ground="">
        <div className="ground__in">
          <p>{siteConfig.name}, Nigeria</p>
          <nav aria-label="More">
            <Link href="/work">Work</Link><Link href="/lab">Lab</Link><Link href="/about">About</Link>
            <a href={contactHref}>Email</a>
            <a href={siteConfig.contact.github} target="_blank" rel="noreferrer">GitHub</a>
            <a href={siteConfig.contact.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            <a href={siteConfig.contact.upwork} target="_blank" rel="noreferrer">Upwork</a>
            <a href={siteConfig.contact.x} target="_blank" rel="noreferrer">X</a>
          </nav>
        </div>
      </footer>
    </Scene>
  );
}
