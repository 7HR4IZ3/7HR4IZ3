/**
 * Light through a Nigerian day. One hour gives the sun, the sky, the colour of
 * the paper and the ink that reads best on it. The page and the crew use the
 * same numbers, so everything is lit together.
 */
export type Vec3 = [number, number, number];
export type Light = {
  hour: number;
  /** Towards the sun: right, up, out of the wall. */
  sunDir: Vec3;
  sun: Vec3;
  ambient: Vec3;
  skyTop: Vec3;
  skyLow: Vec3;
  night: number;
  /** How low the sun is, from 0 at noon to 1 at either end of the day. */
  low: number;
  /** 0 at sunrise, 1 at sunset, or the moon's own path at night. */
  path: number;
};

export const SUNRISE = 6.4;
export const SUNSET = 18.75;

const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const smooth = (low: number, high: number, value: number) => {
  const t = clamp((value - low) / (high - low));
  return t * t * (3 - 2 * t);
};
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const linear = (hex: string): Vec3 => [1, 3, 5].map((at) => {
  const value = parseInt(hex.slice(at, at + 2), 16) / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}) as Vec3;
const tone = (value: number) => {
  const mapped = value / (1 + value * 0.18);
  return clamp(mapped <= 0.0031308 ? mapped * 12.92 : 1.055 * mapped ** (1 / 2.4) - 0.055);
};
export const css = (color: Vec3) => `rgb(${color.map((value) => Math.round(tone(value) * 255)).join(" ")})`;

// hour, sky above, sky at the rooftops
const SKY: [number, string, string][] = [
  [0, "#070b22", "#1a2147"], [4.8, "#0b1030", "#2a2a58"], [5.8, "#27306b", "#a8627c"], [6.4, "#5b74b8", "#ffab7d"], [7.3, "#74a8e0", "#ffd9b0"],
  [9, "#5ea6e4", "#d3e8f2"], [12.5, "#3f93df", "#c4e2f3"], [15.5, "#5a9fdc", "#dfe6e4"], [17.2, "#6d92cb", "#ffd39b"], [18.3, "#5f62a8", "#ff9a5c"],
  [18.8, "#3f3f86", "#f0705a"], [19.3, "#1d2255", "#8a4568"], [20.2, "#0b1030", "#2b2a58"], [24, "#070b22", "#1a2147"],
];

export function lightAt(hour: number): Light {
  const day = hour >= SUNRISE && hour < SUNSET;
  const path = day ? (hour - SUNRISE) / (SUNSET - SUNRISE) : ((hour + 24 - SUNSET) % 24) / (24 - SUNSET + SUNRISE);
  const angle = (0.07 + path * 0.86) * Math.PI;
  const height = Math.sin(angle);
  const raw: Vec3 = [-Math.cos(angle) * 1.15, height * 0.95 + 0.06, 0.62];
  const length = Math.hypot(...raw);
  const sunDir: Vec3 = [raw[0] / length, raw[1] / length, raw[2] / length];
  const night = 1 - smooth(6.05, 6.4, hour) * (1 - smooth(18.75, 19.05, hour));
  const low = 1 - smooth(0.18, 0.75, height);
  const warm = mix([1, 0.93, 0.8], [1, 0.5, 0.2], low * 0.9);
  const strength = day ? 1.32 * smooth(-0.02, 0.05, Math.min(hour - SUNRISE, SUNSET - hour) / 3) : 0;
  const moon = 0.11 * smooth(19.2, 20.5, hour >= 12 ? hour : hour + 24) * (1 - smooth(28.5, 30, hour >= 12 ? hour : hour + 24));
  const sun: Vec3 = day ? [warm[0] * strength, warm[1] * strength, warm[2] * strength] : [moon * 0.62, moon * 0.76, moon * 1.25];
  const index = Math.max(0, SKY.findIndex((stop, at) => hour >= stop[0] && hour < (SKY[at + 1]?.[0] ?? 25)));
  const from = SKY[index];
  const to = SKY[Math.min(index + 1, SKY.length - 1)];
  const t = to[0] === from[0] ? 0 : (hour - from[0]) / (to[0] - from[0]);
  const skyTop = mix(linear(from[1]), linear(to[1]), t);
  const skyLow = mix(linear(from[2]), linear(to[2]), t);
  const dayAmbient = mix([0.52, 0.56, 0.64], [0.56, 0.45, 0.46], low * 0.8);
  const ambient = mix(dayAmbient, [0.022, 0.027, 0.066], night);
  return { hour, sunDir, sun, ambient, skyTop, skyLow, night, path, low: day ? low : 0 };
}

/* The site's own paper, and what it turns into at night. Noon is exactly the page as it always was. */
const DAY = { stage: "#f7f1e1", record: "#ece5d3", bone: "#e8e2d6", putty: "#d6cebf", card: "#fff9ec", head: "#e8e2d6" };
const NIGHT = { stage: "#191a22", record: "#20212a", bone: "#1d1e26", putty: "#272833", card: "#23242e", head: "#14151b" };
const channel = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as Vec3;
const rgb = (color: Vec3) => `rgb(${color.map((value) => Math.round(Math.min(255, Math.max(0, value)))).join(" ")})`;
/** What morning and evening light do to white paper. */
const MORNING: Vec3 = [1, 0.885, 0.84];
const EVENING: Vec3 = [1, 0.835, 0.7];

/** What the stylesheet needs to know about the light. Words sit on light paper or dark paper, and never on anything between. */
export function lightVariables(light: Light): Record<string, string> {
  const dark = light.night > 0.5;
  const warm = light.hour < 12 ? MORNING : EVENING;
  const k = light.low * 0.95;
  const out: Record<string, string> = {};
  for (const name of Object.keys(DAY) as (keyof typeof DAY)[]) {
    const day = channel(DAY[name]);
    const tint = mix([1, 1, 1], warm, k);
    // The first hour of the night still has some violet in it.
    const dusk = dark ? Math.max(0, 1 - Math.abs(light.hour - 19) / 1.6, 1 - Math.abs(light.hour - 5.8) / 1.2) : 0;
    const late = mix(channel(NIGHT[name]), [channel(NIGHT[name])[0] + 26, channel(NIGHT[name])[1] + 4, channel(NIGHT[name])[2] + 22], dusk);
    out[`--${name}`] = rgb(dark ? late : [day[0] * tint[0], day[1] * tint[1], day[2] * tint[2]]);
  }
  const [x, y, z] = light.sunDir;
  const reach = 1 / Math.max(0.5, z);
  return {
    ...out,
    "--ink": dark ? "#f0eadd" : "#14110c",
    "--ink-soft": dark ? "#cfc8ba" : rgb(mix(channel("#49443c"), channel("#352e25"), k)),
    "--ink-dim": dark ? "#b3aea4" : rgb(mix(channel("#5a554a"), channel("#3c3429"), k)),
    "--rule": dark ? "rgb(240 234 221 / 20%)" : "rgb(20 17 12 / 18%)",
    "--grid": dark ? "rgb(240 234 221 / 3.5%)" : "rgb(20 17 12 / 3.5%)",
    "--spot": dark ? "#ff8a5c" : rgb(mix(channel("#8e2b11"), channel("#6b1c06"), k)),
    "--hard": dark ? "#08080c" : "#14110c",
    "--edge": dark ? "#8f8a7f" : "#14110c",
    "--sx": `${(-x * reach * 9).toFixed(1)}px`,
    "--sy": `${(5 + Math.max(0.2, y) * reach * 4.4).toFixed(1)}px`,
    "--sun-x": `${(light.path * 100).toFixed(1)}%`,
    "--sunny": dark ? "0" : (0.45 + light.low * 0.5).toFixed(2),
    "--night": dark ? "1" : "0",
    "--sky-top": css(light.skyTop),
    "--sky-low": css(light.skyLow),
  };
}

export const lagosHour = (now = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return read("hour") + read("minute") / 60 + read("second") / 3600;
};

export function clockText(hour: number) {
  const whole = Math.floor(hour + 1e-6);
  const minutes = Math.floor((hour - whole) * 60 + 0.01);
  return `${whole % 12 || 12}:${String(minutes).padStart(2, "0")} ${whole < 12 ? "AM" : "PM"}`;
}
