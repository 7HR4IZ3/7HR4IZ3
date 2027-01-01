// bun demos/socially/styles.ts : writes public/demos/socially/style.css from the project's app.css and the classes its components use.
import { readFileSync } from "node:fs";
import { makeSheet } from "../time-tracker/tailwind";
const here = import.meta.dir;
makeSheet({ name: "Socially", files: ["ui.tsx", "pages.tsx", "main.tsx"].map((file) => `${here}/${file}`), globals: readFileSync(`${here}/project/app.css`, "utf8"), own: readFileSync(`${here}/demo.css`, "utf8"), out: `${here}/../../public/demos/socially/style.css` });
