import type { ReactNode, SVGProps } from "react";
/** The Lucide icons (ISC licence) the project uses, and the ones in the same set for the six networks it names. Lucide has none for TikTok, so that one is its note. */
const icon = (shape: ReactNode) => function Icon({ size = 24, ...rest }: SVGProps<SVGSVGElement> & { size?: number }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>{shape}</svg>; };
const p = (...all: string[]) => icon(<>{all.map((d) => <path key={d} d={d} />)}</>);
export const House = p("M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8", "M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z");
export const Package2 = p("M3 9h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9Z", "m3 9 2.45-4.9A2 2 0 0 1 7.24 3h9.52a2 2 0 0 1 1.8 1.1L21 9", "M12 3v6");
export const Video = icon(<><path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.870a.5.5 0 0 0-.752-.432L16 10.500" /><rect x="2" y="6" width="14" height="12" rx="2" /></>);
export const Settings = icon(<><path d="M12.220 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.730l-.43.250a2 2 0 0 1-2 0l-.15-.080a2 2 0 0 0-2.730.730l-.22.380a2 2 0 0 0 .73 2.730l.15.100a2 2 0 0 1 1 1.720v.510a2 2 0 0 1-1 1.740l-.15.090a2 2 0 0 0-.73 2.730l.22.380a2 2 0 0 0 2.730.730l.15-.080a2 2 0 0 1 2 0l.43.250a2 2 0 0 1 1 1.730V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.730l.43-.250a2 2 0 0 1 2 0l.15.080a2 2 0 0 0 2.730-.730l.22-.390a2 2 0 0 0-.73-2.730l-.15-.080a2 2 0 0 1-1-1.740v-.500a2 2 0 0 1 1-1.740l.15-.090a2 2 0 0 0 .73-2.730l-.22-.380a2 2 0 0 0-2.730-.730l-.15.080a2 2 0 0 1-2 0l-.43-.250a2 2 0 0 1-1-1.730V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></>);
export const PanelLeft = icon(<><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M9 3v18" /></>);
export const Search = icon(<><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></>);
export const File = p("M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z", "M14 2v4a2 2 0 0 0 2 2h4");
export const ListFilter = p("M3 6h18", "M7 12h10", "M10 18h4");
export const CirclePlus = icon(<><circle cx="12" cy="12" r="10" /><path d="M8 12h8M12 8v8" /></>);
export const Ellipsis = icon(<><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></>);
export const ChevronRight = p("m9 18 6-6-6-6"); export const Check = p("M20 6 9 17l-5-5"); export const X = p("M18 6 6 18", "m6 6 12 12");
export const Clock = icon(<><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>); export const Send = p("M14.536 21.686a.5.5 0 0 0 .937-.024l6.500-19a.496.496 0 0 0-.635-.635l-19 6.500a.5.5 0 0 0-.024.937l7.930 3.180a2 2 0 0 1 1.112 1.110z", "m21.854 2.147-10.940 10.939"); export const UserRound = icon(<><circle cx="12" cy="8" r="5" /><path d="M20 21a8 8 0 0 0-16 0" /></>);
const nets: Record<string, ReactNode> = {
  twitter: <path d="M22 4s-.7 2.1-2 3.400c1.600 10-9.400 17.300-18 11.600 2.200.1 4.400-.6 6-2C3 15.500.5 9.600 3 5c2.200 2.600 5.600 4.100 9 4-.9-4.200 4-6.600 7-3.800 1.100 0 3-1.200 3-1.200z" />,
  facebook: <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />,
  instagram: <><rect width="20" height="20" x="2" y="2" rx="5" /><path d="M16 11.370A4 4 0 1 1 12.630 8 4 4 0 0 1 16 11.370zM17.500 6.500h.01" /></>,
  linkedin: <><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" /><rect width="4" height="12" x="2" y="9" /><circle cx="4" cy="4" r="2" /></>,
  tiktok: <><circle cx="8" cy="18" r="4" /><path d="M12 18V2l7 4" /></>,
  youtube: <><path d="M2.500 17a24.120 24.120 0 0 1 0-10 2 2 0 0 1 1.400-1.400 49.560 49.560 0 0 1 16.200 0A2 2 0 0 1 21.500 7a24.120 24.120 0 0 1 0 10 2 2 0 0 1-1.400 1.400 49.550 49.550 0 0 1-16.200 0A2 2 0 0 1 2.500 17" /><path d="m10 15 5-3-5-3z" /></>,
};
export function Net({ name, size = 16 }: { name: string; size?: number }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{nets[name]}</svg>; }
