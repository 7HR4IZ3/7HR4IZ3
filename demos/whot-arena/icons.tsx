import type { ReactNode, SVGProps } from "react";

/** The three Lucide icons these screens use. */
const icon = (shape: ReactNode) => function Icon({ size = 24, ...rest }: SVGProps<SVGSVGElement> & { size?: number }) {
  return <svg aria-hidden="true" fill="none" height={size} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} viewBox="0 0 24 24" width={size} {...rest}>{shape}</svg>;
};
export const Settings2 = icon(<><path d="M14 17H5M19 7h-9" /><circle cx="17" cy="17" r="3" /><circle cx="7" cy="7" r="3" /></>);
export const ExternalLink = icon(<><path d="M15 3h6v6M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></>);
export const Info = icon(<><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></>);
