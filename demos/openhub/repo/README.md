# tidepool

Works out when the tide is low enough to walk to the rock pools.

```ts
import { windows } from "./src/pools";

for (const w of windows(harbour, new Date())) {
  console.log(w.from, "to", w.to);
}
```

## How it works

1. `src/tides.ts` adds up a handful of waves to get the height of the sea.
2. `src/extremes.ts` walks along that curve to find each high and low.
3. `src/pools.ts` opens a window around every low that is low enough.

Each harbour is a list of waves, read from a small text file by
`scripts/read_stations.py`.

## Be careful

The sea doesn't read this. Check a printed table before you go, and leave
before the window closes.
