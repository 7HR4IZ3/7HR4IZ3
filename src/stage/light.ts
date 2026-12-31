/**
 * Light through a Nigerian day. One hour gives the sun, the sky, the colour of
 * the wall and the ink that reads best on it. The page and both canvases use the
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
  stars: number;
  /** 0 at sunrise, 1 at sunset, or the moon's own path at night. */
  path: number;
  wall: Vec3;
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

export const WALL_ALBEDO = 0.8;
/** How light the wall may get under light letters, and how dark under dark ones. */
const DARKEST = 0.072;
const LIGHTEST = 0.375;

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
  const facing = Math.max(0, sunDir[2]);
  const lit = () => ambient.map((value, at) => WALL_ALBEDO * (value + sun[at] * facing)) as Vec3;
  // Nothing reads well on a half-lit wall, so dawn and dusk pass through that part in one step.
  const seen = luminance(lit());
  if (seen > DARKEST && seen < LIGHTEST) {
    const aim = seen < 0.2 ? DARKEST : LIGHTEST;
    for (let pass = 0; pass < 4; pass += 1) {
      const k = aim / luminance(lit());
      for (const color of [ambient, sun]) for (let at = 0; at < 3; at += 1) color[at] *= k;
    }
  }
  const wall = lit();
  return { hour, sunDir, sun, ambient, skyTop, skyLow, night, stars: night, path, wall };
}

export const luminance = (color: Vec3) => {
  const [r, g, b] = color.map((value) => value / (1 + value * 0.18));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Everything the stylesheet needs to know about the light. */
export function lightVariables(light: Light): Record<string, string> {
  const dark = luminance(light.wall) < 0.24;
  const [x, y, z] = light.sunDir;
  const reach = 1 / Math.max(0.42, z);
  const strength = light.night > 0.5 ? 0.55 : 0.34;
  return {
    "--wall": css(light.wall),
    "--ink": dark ? "#f6f0e6" : "#1c1822",
    "--ink-soft": dark ? "#c5bfcd" : "#3b3440",
    "--ink-inverse": dark ? "#1c1822" : "#fbf7f0",
    "--line": dark ? "rgb(246 240 230 / 26%)" : "rgb(28 24 34 / 24%)",
    "--sky-top": css(light.skyTop),
    "--sky-low": css(light.skyLow),
    "--sky-ink": luminance(mix(light.skyTop, light.skyLow, 0.3)) < 0.27 ? "#fffaf2" : "#1c1822",
    "--accent": dark ? "#ff7a47" : "#b93a10",
    "--sx": `${(-x * reach).toFixed(3)}`,
    "--sy": `${Math.max(0.35, y * reach).toFixed(3)}`,
    "--shade": `rgb(20 12 28 / ${Math.round(strength * 100)}%)`,
    "--dim": dark ? "0.86" : "1",
    "--shelf": css([light.wall[0] * 1.06, light.wall[1] * 1.05, light.wall[2] * 1.04]),
    "--plate": dark ? "color-mix(in oklab, var(--wall) 80%, #6b6a94)" : "color-mix(in oklab, var(--wall) 46%, #fffdf9)",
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
