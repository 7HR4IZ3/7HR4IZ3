// A made-up repository, ada/tidepool, with a short history. The files as they are now are in ./repo; older commits are made by undoing edits.
import readme from "./repo/README.md" with { type: "text" };
import pkg from "./repo/package.txt" with { type: "text" };
import python from "./repo/scripts/read_stations.py" with { type: "text" };
import extremes from "./repo/src/extremes.ts" with { type: "text" };
import pools from "./repo/src/pools.ts" with { type: "text" };
import tides from "./repo/src/tides.ts" with { type: "text" };
import test from "./repo/test/extremes.test.ts" with { type: "text" };

type Files = Record<string, string>;
export type Commit = { sha: string; message: string; by: string; daysAgo: number; files: Files };
const swap = (text: string, from: string, to: string) => { if (!text.includes(from)) throw new Error(`sample: ${from.slice(0, 40)}`); return text.replace(from, to); };

const now: Files = { "README.md": readme as unknown as string, "package.json": pkg as unknown as string, "scripts/read_stations.py": python as unknown as string, "src/extremes.ts": extremes as unknown as string, "src/pools.ts": pools as unknown as string, "src/tides.ts": tides as unknown as string, "test/extremes.test.ts": test as unknown as string };
const without = (files: Files, ...paths: string[]) => Object.fromEntries(Object.entries(files).filter(([path]) => !paths.includes(path)));

// Backwards from today.
const five = now;
const four: Files = { ...five, "scripts/read_stations.py": swap(swap(python as unknown as string, `        try:
            name, *values = line.split()
            amplitude, speed, phase = map(float, values)
        except ValueError:
            raise SystemExit(f"line {number}: expected a name and three numbers")
        yield Wave(name, amplitude, speed, phase % 360)`, `        name, amplitude, speed, phase = line.split()
        yield Wave(name, float(amplitude), float(speed), float(phase))`), "for number, line in enumerate(lines, start=1):", "for line in lines:") };
const three: Files = { ...without(four, "test/extremes.test.ts"), "package.json": swap(four["package.json"]!, '"0.3.0"', '"0.2.0"'), "src/extremes.ts": swap(swap(four["src/extremes.ts"]!, `      // Three points make a parabola. Its tip is where the water really turned.
      const bend = before - 2 * here + after;
      const shift = (before - after) / (2 * bend);
      const at = new Date(t + shift * step);
      found.push({ kind: high ? "high" : "low", at, height: height(harbour, at) });`, `      found.push({ kind: high ? "high" : "low", at: new Date(t), height: here });`), "step = 10 * MINUTE", "step = MINUTE") };
const two = { ...without(three, "src/pools.ts"), "README.md": swap(three["README.md"]!, "3. `src/pools.ts` opens a window around every low that is low enough.\n", ""), "package.json": swap(three["package.json"]!, '"0.2.0"', '"0.1.0"') };
const one = { ...without(two, "src/extremes.ts"), "README.md": swap(two["README.md"]!, "2. `src/extremes.ts` walks along that curve to find each high and low.\n", "") };
const branch: Files = { ...now, "src/pools.ts": swap(swap(now["src/pools.ts"]!, `/** The pools show once the sea is below this, in metres. */
export const POOLS = 0.9;
`, `/** The pools show once the sea is below this, in metres. */
export const POOLS = 0.9;

/** Time to walk back up the beach before the water does. */
const WALK = 20 * MINUTE;
`), `      to: edge(harbour, low.at, 1),
      lowest: low.height,
    }));`, `      to: new Date(edge(harbour, low.at, 1).getTime() - WALK),
      lowest: low.height,
    }))
    .filter((w) => w.to > w.from);`), "README.md": swap(now["README.md"]!, "3. `src/pools.ts` opens a window around every low that is low enough.", "3. `src/pools.ts` opens a window around every low that is low enough, and\n   closes it early so there is time to walk back.") };

/** Oldest first. */
export const main: Commit[] = [
  { sha: "3f0c9d1e6b7a48258c1d0e92f4a6b35c7d8e9f01", message: "Add up the waves", by: "ada", daysAgo: 96, files: one },
  { sha: "a91b7e04c25d4f6382e0c1b9d7f5a3640e8c2d17", message: "Find each high and low", by: "kojo", daysAgo: 71, files: two },
  { sha: "5d2e8f1a0c3b4796b8d1e5f0a7c294163b6e0d58", message: "Open a window around the lows", by: "mina", daysAgo: 48, files: three },
  { sha: "c47a10d9e3f64b52a8097c1e2d5b8f3640a1e9c6", message: "Put the turn where the water turns, not on a step", by: "ada", daysAgo: 6, files: four },
  { sha: "e8b35f7206cd4a1fb92e7d0c4a6183f5d9c7b02e", message: "Say which line of the table is wrong", by: "tunde", daysAgo: 2, files: five },
];
export const kinder: Commit = { sha: "7b1d4c9ea5f0483692d7e3c8b0f16a2594ce7d3a", message: "Leave time to walk back", by: "mina", daysAgo: 1, files: branch };
export const BRANCH = "time-to-walk-back";
export const TAG = { name: "v0.2.0", sha: main[2]!.sha };
