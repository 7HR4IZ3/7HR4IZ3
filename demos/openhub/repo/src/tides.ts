/** One wave in the tide: the moon's pull, the sun's, and so on. */
export type Wave = {
  name: string;
  /** Half the distance between its high and its low, in metres. */
  amplitude: number;
  /** Degrees it turns in an hour. */
  speed: number;
  /** Where it was at the start of the year, in degrees. */
  phase: number;
};

export type Harbour = {
  name: string;
  /** Mean sea level above the chart's zero, in metres. */
  datum: number;
  waves: Wave[];
};

const HOUR = 60 * 60 * 1000;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Hours since the start of the year, which every phase is measured from. */
function hoursInto(at: Date): number {
  return (at.getTime() - Date.UTC(at.getUTCFullYear(), 0, 1)) / HOUR;
}

/** The height of the sea at a harbour, in metres above the chart's zero. */
export function height(harbour: Harbour, at: Date): number {
  const t = hoursInto(at);
  return harbour.waves.reduce(
    (sum, w) => sum + w.amplitude * Math.cos(radians(w.speed * t - w.phase)),
    harbour.datum,
  );
}

/** Whether the water is going down. */
export function isFalling(harbour: Harbour, at: Date): boolean {
  const soon = new Date(at.getTime() + 6 * 60 * 1000);
  return height(harbour, soon) < height(harbour, at);
}
