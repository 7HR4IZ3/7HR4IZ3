type Axis = [number, number, number];
/** Which way the phone's screen, right side and top point, in the room. */
function axes(alpha: number, beta: number, gamma: number): [Axis, Axis, Axis] {
  const [a, b, g] = [alpha, beta, gamma].map((value) => (value * Math.PI) / 180);
  const [sa, ca, sb, cb, sg, cg] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.sin(g), Math.cos(g)];
  return [[ca * cg - sa * sb * sg, sa * cg + ca * sb * sg, -cb * sg], [-sa * cb, ca * cb, sb], [ca * sg + sa * sb * cg, sa * sg - ca * sb * cg, cb * cg]];
}
const along = (a: Axis, b: Axis) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** How far the phone has turned from `base`, as degrees to tip and to swing something on a screen. */
export function turned(base: Axis, now: Axis, angle = 0) {
  const [right, up, out] = axes(...base);
  const [, , facing] = axes(...now);
  const x = along(facing, right);
  const y = along(facing, up);
  const z = Math.max(0.05, along(facing, out));
  const r = (angle * Math.PI) / 180;
  const across = x * Math.cos(r) + y * Math.sin(r);
  const upward = -x * Math.sin(r) + y * Math.cos(r);
  return { x: (Math.atan2(upward, z) * 180) / Math.PI, y: (Math.atan2(across, z) * 180) / Math.PI };
}

export type Tilt = { stop: () => void; centre: () => void };
/** Start reading the phone's motion. iPhones ask the person first, and only straight after a tap. */
export async function startTilt(onTurn: (x: number, y: number) => void): Promise<Tilt | "blocked" | "none"> {
  type Asking = { requestPermission?: () => Promise<string> };
  if (typeof DeviceOrientationEvent === "undefined") return "none";
  const ask = (DeviceOrientationEvent as unknown as Asking).requestPermission;
  if (ask) { try { if (await ask.call(DeviceOrientationEvent) !== "granted") return "blocked"; } catch { return "blocked"; } }
  return new Promise((done) => {
    let base: Axis | null = null;
    const read = (event: DeviceOrientationEvent) => {
      if (event.beta === null || event.gamma === null) return;
      const now: Axis = [event.alpha ?? 0, event.beta, event.gamma];
      if (!base) { base = now; done({ stop: () => window.removeEventListener("deviceorientation", read), centre: () => { base = null; } }); }
      const { x, y } = turned(base, now, screen.orientation?.angle ?? 0);
      onTurn(x, y);
    };
    window.addEventListener("deviceorientation", read);
    setTimeout(() => { if (!base) { window.removeEventListener("deviceorientation", read); done("none"); } }, 1500);
  });
}
