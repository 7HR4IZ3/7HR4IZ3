/** Packages and servers that aren't here, and what answers for them. Everything else the demo runs is the project's own, in ./project. */
import { readdirSync } from "node:fs";
const own = (folder = ""): string[] => readdirSync(`${import.meta.dir}/project/${folder}`, { withFileTypes: true }).flatMap((one) => (one.isDirectory() ? own(`${folder}${one.name}/`) : [`${folder}${one.name}`]));
/** The project writes its imports from its root, as "@/lib/source". */
const project = Object.fromEntries(own().filter((file) => /\.tsx?$/.test(file)).map((file) => [`@/${file.replace(/\.tsx?$/, "")}`, `project/${file}`]));
/** Parts of the app this demo leaves out. */
const leftOut = Object.fromEntries(["@/components/repos/badge-copy", "@/lib/owners", "@/components/tours/pick", "@/components/tours/tour-list", "*/save-lines", "*/copy-lines-image", "@/components/repos/new-releases", "@/components/people/github-network", "*/followed-tags", "*/starting-points", "@/components/collections/collection-list", "@/components/people/profile-menu", "@/lib/tours"].map((one) => [one, "parts/left-out.tsx"]));
export default {
  ...leftOut, "*/post-menu": "parts/post-menu.tsx", "*/account-menu": "parts/account-menu.tsx",
  ...project,
  "@/lib/github": "lib/github.ts", "@/lib/highlight": "lib/highlight.ts", "@/convex/_generated/api": "parts/convex.ts", "@/convex/schema": "parts/schema.ts",
  "convex/react": "parts/convex.ts", "convex/server": "parts/convex.ts", "convex/values": "parts/convex.ts", "convex/nextjs": "parts/convex.ts", "@convex-dev/auth/react": "parts/convex.ts",
  "next/link": "parts/next-link.tsx", "next/navigation": "parts/next-navigation.ts", "@radix-ui/react-icons": "parts/radix-icons.tsx", "@radix-ui/react-dropdown-menu": "parts/menu.tsx", "@radix-ui/react-slot": "parts/slot.tsx",
  clsx: "parts/classes.ts", "tailwind-merge": "parts/classes.ts", "class-variance-authority": "parts/classes.ts", "react-markdown": "parts/markdown.tsx", "remark-gfm": "parts/nothing.ts", "rehype-raw": "parts/nothing.ts", "rehype-sanitize": "parts/nothing.ts",
};
