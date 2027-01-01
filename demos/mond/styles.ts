/** bun demos/mond/styles.ts : the demo's look with the widget's own style sheet after it. */
import { readFileSync, writeFileSync } from "node:fs";
const here = import.meta.dir; writeFileSync(`${here}/../../public/demos/mond/style.css`, `${readFileSync(`${here}/look.css`, "utf8")}\n/* the widget's own */\n${readFileSync(`${here}/project/styles.css`, "utf8")}`);
