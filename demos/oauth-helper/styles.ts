// bun demos/oauth-helper/styles.ts : writes public/demos/oauth-helper/style.css from the project's app.css and the classes its pages use.
import { readFileSync } from "node:fs";
import { makeSheet } from "../time-tracker/tailwind";
const here = import.meta.dir;
makeSheet({ name: "OAuth Helper", files: ["app.tsx"].map((file) => `${here}/${file}`), globals: readFileSync(`${here}/project/app.css`, "utf8"), own: readFileSync(`${here}/demo.css`, "utf8"), out: `${here}/../../public/demos/oauth-helper/style.css` });
