import type { ReactNode, SVGProps } from "react";
const solid = (box: string, d: string) => function Icon({ size = 16, ...rest }: SVGProps<SVGSVGElement> & { size?: number }) { return <svg viewBox={box} height={size} fill="currentColor" aria-hidden="true" {...rest}><path d={d} /></svg>; };
/** Font Awesome Free's copy and trash (CC BY 4.0), as the app shows them. */
export const Copy = solid("0 0 448 512", "M208 0H332.1c12.7 0 24.9 5.1 33.9 14.1l67.9 67.9c9 9 14.1 21.2 14.1 33.9V336c0 26.5-21.5 48-48 48H208c-26.5 0-48-21.5-48-48V48c0-26.5 21.5-48 48-48zM48 128h80v64H64V448H256V416h64v48c0 26.5-21.5 48-48 48H48c-26.5 0-48-21.5-48-48V176c0-26.5 21.5-48 48-48z");
export const Trash = solid("0 0 448 512", "M135.2 17.7L128 32H32C14.3 32 0 46.3 0 64S14.3 96 32 96H416c17.7 0 32-14.3 32-32s-14.3-32-32-32H320l-7.2-14.3C307.4 6.8 296.3 0 284.2 0H163.8c-12.1 0-23.2 6.8-28.6 17.7zM416 128H32L53.2 467c1.6 25.3 22.6 45 47.9 45H346.9c25.3 0 46.3-19.7 47.9-45L416 128z");
const line = (shape: ReactNode, width = 2) => function Icon({ size = 16, ...rest }: SVGProps<SVGSVGElement> & { size?: number }) { return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>{shape}</svg>; };
export const Check = line(<path d="m5 12.5 4.5 4.5L19 7.5" />, 2.6); export const X = line(<path d="M18 6 6 18M6 6l12 12" />, 2.6); export const Lock = line(<><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>); export const Person = line(<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>);
/** Marks for the six services that don't exist. */
const marks: Record<string, ReactNode> = {
  quill: <><path d="M20 3C11 3 6 8 6 16c8 0 13-4 14-13Z" fill="currentColor" /><path d="M4 21c1-5 5-9 10-12" stroke="var(--under,#fff)" strokeWidth="1.6" /><path d="m4 21 2.2-5" /></>,
  wave: <path d="M3 8c3 0 3 2.4 6 2.4S12 8 15 8s3 2.4 6 2.4M3 14c3 0 3 2.4 6 2.4S12 14 15 14s3 2.4 6 2.4" strokeWidth="2.6" />,
  fern: <><path d="M12 21V4" /><path d="M12 8c-3 0-5-1.500-5-4 3 0 5 1.500 5 4Zm0 0c3 0 5-1.500 5-4-3 0-5 1.500-5 4Zm0 7c-4 0-6.500-2-6.500-5 4 0 6.500 2 6.500 5Zm0 0c4 0 6.500-2 6.500-5-4 0-6.500 2-6.500 5Z" fill="currentColor" strokeWidth="1" /></>,
  kite: <><path d="M13 2 20 9 11 16 6 7Z" fill="currentColor" /><path d="M11 16c-1 3-4 1-5 5" /></>,
  plot: <><path d="M4 4v16h16" strokeWidth="2.6" /><circle cx="9" cy="14" r="2" fill="currentColor" /><circle cx="14" cy="8" r="2" fill="currentColor" /><circle cx="19" cy="12" r="2" fill="currentColor" /></>,
  boot: <><path d="M7 3h6v8l6 3c1.500.8 2 2 2 4H5c0-3 2-4 2-8Z" fill="currentColor" /><path d="M5 21h16" /></>,
};
export function Mark({ name, size = 20 }: { name: string; size?: number }) { return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{marks[name]}</svg>; }
