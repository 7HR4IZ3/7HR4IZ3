// bun demos/time-tracker/styles.ts : writes public/demos/time-tracker/style.css from the project's index.css and the classes its components use.
import { Glob } from "bun";
import { readFileSync } from "node:fs";
import { makeSheet } from "./tailwind";
const here = import.meta.dir;
makeSheet({ name: "TimeTracker Analytics", files: [...new Glob("{project,packages}/**/*.tsx").scanSync(here), "main.tsx"].map((file) => `${here}/${file}`), globals: readFileSync(`${here}/project/index.css`, "utf8"), own: readFileSync(`${here}/demo.css`, "utf8"), out: `${here}/../../public/demos/time-tracker/style.css` });
