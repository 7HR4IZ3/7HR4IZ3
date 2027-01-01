import type { ReactNode } from "react";

/** One outline set, two-pixel strokes on a 24 grid. An icon never comes without a name on the control that holds it. */
const shapes = {
  home: <path d="M4 11.2 12 4.5l8 6.7V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19zM9.6 20.5v-5.8h4.8v5.8" />,
  grid: <><rect x="4" y="4" width="6.4" height="6.4" rx="2" /><rect x="13.6" y="4" width="6.4" height="6.4" rx="2" /><rect x="4" y="13.6" width="6.4" height="6.4" rx="2" /><rect x="13.6" y="13.6" width="6.4" height="6.4" rx="2" /></>,
  person: <><circle cx="12" cy="8.2" r="3.9" /><path d="M4.8 20a7.3 7.3 0 0 1 14.4 0" /></>,
  people: <><circle cx="9" cy="8.5" r="3.4" /><path d="M2.8 19.5a6.3 6.3 0 0 1 12.4 0M15.6 5.4a3.4 3.4 0 0 1 0 6.2M17.6 14.3a6.3 6.3 0 0 1 3.7 5.2" /></>,
  mail: <><rect x="3.5" y="5.5" width="17" height="13" rx="3" /><path d="m4.4 7.6 7.6 5.6 7.6-5.6" /></>,
  phone: <><rect x="6.8" y="2.8" width="10.4" height="18.4" rx="2.8" /><path d="M10.8 18h2.4" /></>,
  laptop: <><rect x="5" y="5" width="14" height="10" rx="2" /><path d="M2.8 18.8h18.4" /></>,
  pad: <><path d="M7.6 7.5h8.8a4.9 4.9 0 0 1 4.8 4l.7 3.6a2.6 2.6 0 0 1-4.7 2l-1.5-2.2H8.3L6.8 17.1a2.6 2.6 0 0 1-4.7-2l.7-3.6a4.9 4.9 0 0 1 4.8-4z" /><path d="M8.3 10.2v3M6.8 11.7h3M15.6 10.7h.01M17.3 12.7h.01" /></>,
  sun: <><circle cx="12" cy="12" r="3.9" /><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4" /></>,
  moon: <path d="M20 14.2A8.3 8.3 0 0 1 9.8 4a8.3 8.3 0 1 0 10.2 10.2z" />,
  rise: <path d="M12 3.2v6M9.3 5.9 12 3.2l2.7 2.7M2.8 18.5h18.4M6.5 18.5a5.5 5.5 0 0 1 11 0M3.9 12.3l1.4 1M20.1 12.3l-1.4 1" />,
  set: <path d="M12 3.2v6M9.3 6.5 12 9.2l2.7-2.7M2.8 18.5h18.4M6.5 18.5a5.5 5.5 0 0 1 11 0M3.9 12.3l1.4 1M20.1 12.3l-1.4 1" />,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.2V12l3.2 2" /></>,
  live: <><circle cx="12" cy="12" r="2" fill="currentColor" /><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" /></>,
  code: <path d="m8.5 7-5 5 5 5M15.5 7l5 5-5 5M13.6 4.5l-3.2 15" />,
  pencil: <path d="m14.2 5.6 4.2 4.2M4 20l.9-4.3L16 4.6a1.9 1.9 0 0 1 2.7 0l.7.7a1.9 1.9 0 0 1 0 2.7L8.3 19.1z" />,
  undo: <path d="M8.5 4.5 4 9l4.5 4.5M4.5 9h9.7a5.8 5.8 0 0 1 0 11.5H9" />,
  again: <path d="M19.8 12a7.8 7.8 0 1 1-2.4-5.6L20 9M20 4v5h-5" />,
  skip: <path d="m4.5 6 7 6-7 6zM12.5 6l7 6-7 6z" />,
  check: <path d="m4.8 12.6 4.7 4.7L19.4 7" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  left: <path d="m14.5 5.5-6.5 6.5 6.5 6.5" />,
  right: <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />,
  up: <path d="m5.5 14.5 6.5-6.5 6.5 6.5" />,
  down: <path d="m5.5 9.5 6.5 6.5 6.5-6.5" />,
  open: <path d="M13.8 4.5h5.7v5.7M19.2 4.8 13 11M10.2 19.5H4.5v-5.7M4.8 19.2 11 13" />,
  play: <path d="M8 5.2v13.6L19 12z" fill="currentColor" />,
  bigger: <path d="M4.5 9.5v-5h5M19.5 9.5v-5h-5M4.5 14.5v5h5M19.5 14.5v5h-5" />,
  away: <path d="M9 5.5H6A1.5 1.5 0 0 0 4.5 7v11A1.5 1.5 0 0 0 6 19.5h11a1.5 1.5 0 0 0 1.5-1.5v-3M13.5 4.5h6v6M19 5l-8 8" />,
  copy: <><rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.8" /><path d="M15.5 8.3V6.8A2.8 2.8 0 0 0 12.7 4H6.8A2.8 2.8 0 0 0 4 6.8v5.9a2.8 2.8 0 0 0 2.8 2.8h1.5" /></>,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="2.8" /><path d="M8 10.3V7.8a4 4 0 0 1 8 0v2.5" /></>,
  wave: <path d="M8.2 12.5 5.7 8.2a1.4 1.4 0 0 1 2.4-1.4l2.3 4M10.4 10.8 7.6 6a1.4 1.4 0 0 1 2.4-1.4l2.9 5M12.9 9.6l-2-3.4a1.4 1.4 0 0 1 2.4-1.4l3.3 5.7.5-2.5a1.5 1.5 0 0 1 2.9.5l-.3 5.6a6.4 6.4 0 0 1-11.9 2.7l-2.9-5a1.4 1.4 0 0 1 2.4-1.4M3 15.5c.4 2.3 1.7 4.2 3.7 5.5" />,
  party: <path d="m4 20 4.5-11.5 7 7zM13.5 9.5c0-2.5 1-4 3-4.5M15.5 12c2-1.5 3.8-1.5 5-.5M12 5.5v.01M19.5 8v.01M18.5 15.5v.01M8 4v.01" />,
  sleep: <path d="M4 6h6l-6 7h6M14 11h5.5L14 17.5h5.5" />,
  jump: <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19.5h14" />,
  lift: <><rect x="6" y="4" width="12" height="8" rx="2.2" /><path d="M8.5 20v-4.5M15.5 20v-4.5M8.5 15.5h7" /></>,
  swap: <path d="M4 8.5h14.5M15 5l3.5 3.5L15 12M20 15.5H5.5M9 12l-3.5 3.5L9 19" />,
  eye: <><path d="M2.8 12S6.2 5.8 12 5.8 21.2 12 21.2 12 17.8 18.2 12 18.2 2.8 12 2.8 12z" /><circle cx="12" cy="12" r="2.8" /></>,
  tilt: <><rect x="8" y="3.5" width="8" height="17" rx="2.3" transform="rotate(18 12 12)" /><path d="M3.3 9.5A9.5 9.5 0 0 0 4 16.5M20.7 14.5a9.5 9.5 0 0 0-.7-7" /></>,
  aim: <><circle cx="12" cy="12" r="3" /><path d="M12 3v4M12 17v4M3 12h4M17 12h4" /></>,
  bag: <><rect x="3.5" y="8" width="17" height="11.5" rx="2.8" /><path d="M8.5 7.8V6.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v1.3M3.8 13h16.4" /></>,
  cap: <path d="m2.8 9.5 9.2-4.3 9.2 4.3-9.2 4.3zM6.5 11.5v4.3c1.5 1.4 3.4 2.1 5.5 2.1s4-.7 5.5-2.1v-4.3M21 9.8v5" />,
  star: <path d="m12 4 2.4 5 5.5.7-4 3.8 1 5.5-4.9-2.7L7.1 19l1-5.5-4-3.8 5.5-.7z" />,
  bolt: <path d="M13 3.5 5.5 13.5H11l-.8 7L18 10.5h-5.5z" />,
  hard: <path d="M3 19.5 9.5 7l3.8 6.8 1.9-3 5.8 8.7z" />,
  key: <><circle cx="8" cy="15.5" r="4.3" /><path d="m11.2 12.4 8-8M16 7.5l2.7 2.7" /></>,
  bulb: <path d="M9.5 17.8h5M10.2 20.5h3.6M8.5 14.8a6.2 6.2 0 1 1 7 0c-.6.4-1 1.1-1 1.8v.1h-5v-.1c0-.7-.4-1.4-1-1.8z" />,
  layers: <path d="m12 4 8.5 4.5L12 13 3.5 8.5zM4 12.5l8 4.3 8-4.3M4 16.3l8 4.3 8-4.3" />,
  pin: <path d="M9 4h6l-.8 6 3 3.2H6.8l3-3.2zM12 13.4V20" />,
  arrowIn: <path d="M17.5 6.5 7 17M7 9v8h8" />,
  arrowOut: <path d="M6.5 17.5 17 7M9 7h8v8" />,
  shuffle: <path d="M4 7h3.5c5 0 4.5 10 9.5 10h3M4 17h3.5c1.7 0 2.8-1.2 3.6-2.7M13.6 9C14.4 7.8 15.4 7 17 7h3M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5" />,
} satisfies Record<string, ReactNode>;

const solid = {
  github: "M12 2.3a9.8 9.8 0 0 0-3.1 19.1c.5.1.7-.2.7-.5v-1.7c-2.7.6-3.3-1.3-3.3-1.3-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.4-1.1.6-1.3-2.2-.3-4.5-1.1-4.5-4.9 0-1.1.4-2 1-2.7-.1-.2-.4-1.2.1-2.6 0 0 .8-.3 2.7 1a9.3 9.3 0 0 1 4.9 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.6.6.7 1 1.6 1 2.7 0 3.8-2.3 4.6-4.5 4.9.4.3.7.9.7 1.8v2.7c0 .3.2.6.7.5A9.8 9.8 0 0 0 12 2.3z",
  linkedin: "M4.7 3.5h14.6c.7 0 1.2.5 1.2 1.2v14.6c0 .7-.5 1.2-1.2 1.2H4.7c-.7 0-1.2-.5-1.2-1.2V4.7c0-.7.5-1.2 1.2-1.2zM6.3 10v7.5h2.5V10zm1.25-3.7a1.45 1.45 0 1 0 0 2.9 1.45 1.45 0 0 0 0-2.9zM10.4 10v7.5h2.5v-4c0-1 .5-1.6 1.3-1.6s1.2.6 1.2 1.7v3.9h2.5v-4.4c0-2.1-1.1-3.3-2.8-3.3-1.1 0-1.8.5-2.2 1.2V10z",
  x: "M13.7 10.6 20.3 3h-1.6L13 9.6 8.4 3H3.1L10 13l-6.9 8h1.6l6-7 4.8 7h5.3zm-2.1 2.5-.7-1L5.3 4.2h2.4l4.5 6.4.7 1 5.8 8.3h-2.4z",
  upwork: "M17.3 13.8c-1.1 0-2.1-.5-3-1.2l.2-1.1v-.1c.2-1.1.8-3 2.8-3a2.7 2.7 0 0 1 0 5.4zm0-7.2c-2.5 0-4.4 1.6-5.2 4.3-1.2-1.8-2.1-3.9-2.6-5.7H6.8v7.1a2.4 2.4 0 0 1-4.8 0V5.2H-.7v7.1a5.1 5.1 0 0 0 10.2 0v-1.2c.5 1.1 1.1 2.2 1.9 3.1l-1.6 7.6h2.8l1.2-5.5c1 .7 2.2 1.1 3.5 1.1a4.8 4.8 0 0 0 4.8-4.8c0-2.7-2.1-4.8-4.8-4.8z",
} satisfies Record<string, string>;

export type IconName = keyof typeof shapes | keyof typeof solid;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  if (name in solid) return <svg className="icon" viewBox={name === "upwork" ? "-1.5 1 25 25" : "0 0 24 24"} width={size} height={size} fill="currentColor" aria-hidden="true"><path d={solid[name as keyof typeof solid]} /></svg>;
  return <svg className="icon" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[name as keyof typeof shapes]}</svg>;
}
