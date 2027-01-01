/** bun demos/video-creator/font.ts : DejaVu Sans Bold, the renderer's caption face, cut to Latin letters. */
import { writeFileSync } from "node:fs";
import { subset } from "../mond/font";
let keep = "–—‘’“”…•€£₦／"; for (let i = 32; i < 383; i++) if (i < 127 || i > 160) keep += String.fromCharCode(i);
writeFileSync(`${import.meta.dir}/../../public/demos/video-creator/dejavu-bold.ttf`, subset("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", keep));
