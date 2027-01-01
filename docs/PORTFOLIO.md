# Thraize, the portfolio

Source for [thraize.vercel.app](https://thraize.vercel.app). You stand on a round deck on a lake, with a ring of glass windows around you. Each window is a small working version of one of my own apps, and each one runs a part of the site. A crew of six carries them in while you watch, from the page's own code.

## How it fits together

- `src/content/home-source.ts` is the home page, written as a few plain tags. `<Left>` and `<Right>` put a project's window on the end of that side. The visitor can edit it, for themselves only. `src/components/home-page.tsx` turns it into the real page.
- `src/apps/` holds the small apps. Edgepad sets the sun and the crew, MACLand is the map, Hoot pairs a phone, Satchel holds the contact details, Kaizen Code gives the crew orders, and OpenHub shows the code.
- `src/content/projects.ts` and `recent.ts` hold every project. `marks.ts` gives each one its icon and `rooms.ts` lays windows out. `commits.ts` holds the year of commits by hour.
- `src/stage/light.ts` works out the sun and the sky for any hour in Nigeria.
- `src/stage/gl.ts` draws the sky, the lake, the deck and the crew with WebGL2. `engine.ts` turns the view, moves the crew and carries the windows. `builder.ts` types the code and calls for each window. The windows are ordinary HTML, placed with CSS 3D in the same camera.
- `src/remote/` links a phone to a laptop. The two browsers talk directly over WebRTC. `src/app/api/remote` only passes the first two notes, kept for ten minutes in the Next.js cache.
- `public/crew/` holds the crew as sprite sheets with separate light passes, rendered from 3D models.

Without WebGL2, or when a device can't keep up, the page is simply finished. With reduced motion, nothing walks or flies in.

Words are kept to what the page needs. A button shows its name when you point at it or focus it, and every one has a name for screen readers.

Add `?stage` to an address to get `window.stage` in the console, for example `stage.setHour(18.3)`.

## Stack

Next.js App Router, TypeScript, WebGL2, handwritten CSS, and the Inter and Recursive typefaces.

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
