# Thraize, the portfolio

Source for [thraize.vercel.app](https://thraize.vercel.app). The site is a sunlit wall in Nigeria. A crew of six builds it while you watch, piece by piece, from the page's own code.

## How it fits together

- `src/content/home-source.ts` is the home page, written as a few plain tags. The visitor can edit it, for themselves only. `src/components/home-page.tsx` turns it into the real page.
- `src/content/projects.ts` and `recent.ts` hold every project. `commits.ts` holds the year of commits by hour.
- `src/stage/light.ts` works out the sun, the sky and readable colours for any hour in Nigeria.
- `src/stage/gl.ts` draws the wall and the crew with WebGL2. `engine.ts` moves the crew and delivers the pieces. `builder.ts` types the code and calls for each piece.
- `src/remote/` links a phone to a laptop. The two browsers talk directly over WebRTC. `src/app/api/remote` only passes the first two notes, kept for ten minutes in the Next.js cache.
- `public/crew/` holds the crew as sprite sheets with separate light passes, rendered from 3D models.

Without WebGL2, or when a device can't keep up, the page is simply finished. With reduced motion, nothing walks or flies in.

Add `?stage` to an address to get `window.stage` in the console, for example `stage.setHour(18.3)`.

## Stack

Next.js App Router, TypeScript, WebGL2, handwritten CSS and the Recursive typeface.

## Development

```bash
bun install
bun run dev
```

## Release checks

```bash
bun run lint
bun run typecheck
bun run test
bun run build
bun run test:e2e
```
