# THRAIZE

Source for [thraize.vercel.app](https://thraize.vercel.app), my portfolio: paper pages, a television that changes channel as you read, and a small crew that builds the page and keeps it running.

## How it is put together

- **The pages** are ordinary server-rendered HTML in `src/app` and `src/components`. Everything reads and works with scripts, motion or 3D graphics turned off.
- **The television** (`src/components/television.tsx`) shows each project's real capture in 1-bit dither, and then a working demo of it (`src/components/demo.tsx`). A project with no demo keeps its capture. It is also where the page's own code is typed and edited, and where the line Thraize is fixing shows.
- **The demos** are static pages in `public/demos/<slug>`, built from `demos/<slug>` with `bun demos/build.ts <slug>`, then `bun demos/list.ts` to put them on the site's list. Each runs in a frame without this site's origin, loads only when it's nearly in sight, rests when it isn't, and if it fails the page carries on with the capture. `demos/README.md` has the rules, and `demo.json` says what in each is real and what isn't.
- **The home page is text** (`src/content/home-source.ts`). Thraize, one of the crew, types it, the others carry in what each line asks for (`src/stage/builder.ts`), and a visitor can change it on their own screen. Nothing a visitor types leaves their browser or becomes markup.
- **The crew** (`src/stage/engine.ts`) is five, at any hour. Thraize is the one person, always on an edge with a laptop. The other four are kinds of software I make: Kai (agents), Hoot (bridges), Mac (spaces) and Whot (people). Thraize has the tools. `src/content/kinds.ts` says which kind every project is, and each of them prefers to stand near their own (`data-kind`). They walk on lines the page already has (`data-ledge`, and the tops of the big letters) and keep off anything there is to read.
- **What they get up to** (`src/stage/mischief.ts`). Mac bumps into words and Hoot lands on them, or a visitor clicks a big word or drags a big numeral, and it goes crooked (`src/stage/crooked.ts`, which only turns how it is drawn). Thraize notices and types it straight. `stage.watchFix((line) => …)` gets the line as he types it and `null` when he is done; without a listener it shows beside him. `stage.react(kind, "good" | "bad" | "ask")` lets a demo bring whoever it belongs to.
- **Poking them.** Clicks are read from the document after links, controls and selections have had theirs, so the crew never covers anything. Moods build and cool on their own (`src/stage/temper.ts`). One focusable control (`src/components/poke-key.tsx`) does the same from the keyboard: Enter pokes, left and right choose another. With reduced motion they are still pictures and nothing goes crooked.
- **Their pictures** (`src/stage/sprites.ts`, `public/crew`). Each is one small canvas, drawn again only when its picture changes, and nothing runs while the tab is hidden. Everyday moves are in `<name>.webp`; the rest are in `<name>-more.webp`, fetched after the page has loaded, the first time one is wanted. `-s` is the small size that most screens get.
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
