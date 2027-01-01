# THRAIZE

Source for [thraize.vercel.app](https://thraize.vercel.app), my portfolio: paper pages, a television that changes channel as you read, and a small crew that builds the page and keeps it running.

## How it is put together

- **The pages** are ordinary server-rendered HTML in `src/app` and `src/components`. Everything reads and works with scripts, motion or 3D graphics turned off.
- **The television** (`src/components/television.tsx`) shows each project's real capture in 1-bit dither, and then a small working model of what the project does (`src/models`). It is also where the page's own code is typed and edited.
- **The home page is text** (`src/content/home-source.ts`). One of the crew types it, the others carry in what each line asks for (`src/stage/builder.ts`), and a visitor can change it on their own screen. Nothing a visitor types leaves their browser or becomes markup.
- **The crew** (`src/stage/engine.ts`) is five, at any hour: Kemi codes, Musa hauls, Ada rigs, Tobi paints and Zuri skates. They walk on lines the page already has (`data-ledge`, and the tops of the big letters) and keep off anything there is to read. Each is one small canvas (`src/stage/sprites.ts`), drawn again only when its picture changes, and nothing runs while the tab is hidden.
- **The light** (`src/stage/light.ts`) follows the time in Nigeria. It tints the paper, turns the shadows and sets what the crew does and how fast, from my own commits by hour in `src/content/commits.ts`. Noon is the plain paper.
- **The phone remote** (`src/remote`, `/remote/[room]`) links a phone to the page directly. The server only passes the two introductions.

Add `?stage` to an address to reach the running scene as `window.stage`.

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
