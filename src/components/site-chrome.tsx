"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Deck } from "@/components/deck";
import { DeskProvider } from "@/components/desk";
import { MachineStage } from "@/components/machine-stage";
import { RemoteHost } from "@/components/remote-host";
import { SceneLayers, SceneProvider } from "@/components/scene";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

/** Pages with a look of their own, and the phone's page, which is only controls. */
const apart = ["/showcase", "/private", "/remote"];

export function SiteChrome({ children }: { children: ReactNode }) {
  const path = usePathname();
  if (apart.some((start) => path.startsWith(start))) return children;
  const home = path === "/";
  return (
    <SceneProvider>
      <DeskProvider here={home}>
        <RemoteHost>
          <a className="skip-link" href="#main-content">Skip to content</a>
          <SceneLayers back={<MachineStage home={home} />} front={<SiteHeader />}>
            {children}
            <SiteFooter />
          </SceneLayers>
          <Deck />
        </RemoteHost>
      </DeskProvider>
    </SceneProvider>
  );
}
