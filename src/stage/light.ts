/**
 * Light through a day in Nigeria. One hour gives the sun, the sky and how much
 * light falls on the lake, the deck and the crew, so everything is lit together.
 */
export type Vec3 = [number, number, number];
export type Light = {
  hour: number;
  /** Towards the sun: right, up, towards you. */
  sunDir: Vec3;
  sun: Vec3;
  ambient: Vec3;
  skyTop: Vec3;
  skyLow: Vec3;
  night: number;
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

// hour, sky above, sky at the far shore
const SKY: [number, string, string][] = [
  [0, "#0a1136", "#2a3c7c"], [4.7, "#0c1540", "#33437f"], [5.7, "#27346f", "#a7627f"], [6.3, "#4560b0", "#ff9257"], [7.2, "#6197dc", "#ffcd96"],
  [9, "#5b9fe0", "#d4e9f4"], [12.5, "#3e8fdb", "#c2e1f4"], [15.5, "#5598d8", "#dce8ea"], [17.2, "#668cc8", "#ffd6a0"], [18.2, "#4c55ac", "#ff8a48"],
  [18.8, "#3b3c82", "#f05f48"], [19.4, "#1c2459", "#8b4a70"], [20.3, "#0d1744", "#33437f"], [24, "#0a1136", "#2a3c7c"],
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
  return { hour, sunDir, sun, ambient, skyTop, skyLow, night, path };
}

/** What the stylesheet needs to know about the light. The glass stays dark at every hour, and thickens under a bright sky so that white reads on it. */
export function lightVariables(light: Light): Record<string, string> {
  return {
    "--sky-top": css(light.skyTop),
    "--sky-low": css(light.skyLow),
    "--glass": `rgb(24 34 64 / ${Math.round((0.82 - light.night * 0.2) * 100)}%)`,
    "--day": (1 - light.night).toFixed(3),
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
