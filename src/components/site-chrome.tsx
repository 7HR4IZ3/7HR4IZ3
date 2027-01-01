"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Dock } from "@/components/dock";
import { RemoteHost } from "@/components/remote-host";
import { Scene } from "@/components/scene";

/** Pages with a look of their own, and the phone's page, which is only controls. */
const apart = ["/showcase", "/private", "/remote"];

export function SiteChrome({ children }: { children: ReactNode }) {
  const path = usePathname();
  if (apart.some((start) => path.startsWith(start))) return children;
  return (
    <Scene>
      <RemoteHost>
        <a className="skip-link" href="#main-content">Skip to content</a>
        {children}
        <Dock />
      </RemoteHost>
    </Scene>
  );
}
