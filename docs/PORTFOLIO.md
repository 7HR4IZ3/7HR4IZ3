# THRAIZE — The Agent Workbench

Source for [thraize.vercel.app](https://thraize.vercel.app), my procedural 3D portfolio. The workbench turns each flagship project into an isolated visual workspace, while the semantic interface documents ownership, architecture, difficult decisions, and current proof.

## Stack

Next.js App Router, TypeScript, React Three Fiber, Drei, Three.js, Motion, handcrafted CSS, and the Recursive variable typeface.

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
