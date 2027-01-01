// The project's account menu (components/shell/account-menu.tsx) with the one entry this demo has a page for.
import type { ReactNode } from "react";
import * as Menu from "./menu";
import Link from "./next-link";
import { PersonIcon } from "./radix-icons";
import { cn } from "../project/lib/utils";

export default function AccountMenu({ viewer, collapsed, content, openedAt }: { viewer: { login: string }; collapsed: boolean; content: ReactNode; openedAt: number | null }) {
  return (
    <Menu.Root defaultOpen={openedAt !== null}>
      <Menu.Trigger className={cn("flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-sunken", collapsed && "justify-center")} aria-label="Account menu">{content}</Menu.Trigger>
      <Menu.Portal>
        <Menu.Content side="top" align="start" sideOffset={6} className="z-50 min-w-52 rounded-lg border border-line bg-surface p-1 shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
          <Menu.Item asChild><Link href={`/u/${viewer.login}`} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm outline-none data-highlighted:bg-sunken"><PersonIcon /> Your profile</Link></Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
