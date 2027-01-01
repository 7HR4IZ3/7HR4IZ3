/** The one made-up disk that the editor, the file list, the preview and the terminal all share. */
export const HOME = "/home/acode", PROJECT = `${HOME}/moonrise`;
type Item = { text: string | null; at: number };
const seed: Record<string, string> = {
  "index.html": `<!doctype html>
<html lang="en">
<head>
  <title>Moonrise</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <canvas id="sky"></canvas>
  <h1>Good evening</h1>
  <button id="moon">Tap</button>
  <p id="count">0 wishes</p>
  <script src="app.js"></script>
</body>
</html>
`,
  "style.css": `:root {
  --night: #14213d;
  --dusk: #c8553d;
  --moon: #fff1c9;
}

html {
  height: 100%;
}

body {
  box-sizing: border-box;
  min-height: 100%;
  margin: 0;
  padding: 12px;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 14px;
  color: var(--moon);
  font: 16px system-ui, sans-serif;
  background: linear-gradient(var(--night), var(--dusk));
}

#sky {
  position: fixed;
  inset: 0;
  z-index: -1;
  width: 100%;
  height: 100%;
}

h1, p {
  margin: 0;
}

#moon {
  width: 96px;
  height: 96px;
  border: 0;
  border-radius: 50%;
  color: var(--night);
  font: inherit;
  background: var(--moon);
  box-shadow: 0 0 60px var(--moon);
  cursor: pointer;
  transition: transform 0.2s;
}

#moon:active {
  transform: scale(0.9);
}
`,
  "app.js": `const STARS = 70;

const sky = document.querySelector("#sky");
const pen = sky.getContext("2d");
const count = document.querySelector("#count");
let wishes = 0;

const star = () => ({
  x: Math.random(),
  y: Math.random(),
  size: 1 + Math.random() * 1.5,
  blink: Math.random() * 6,
});
const stars = Array.from({ length: STARS }, star);
let falling = [];

// A tap on the moon makes a wish.
document.querySelector("#moon").onclick = () => {
  wishes += 1;
  count.textContent = wishes + (wishes === 1 ? " wish" : " wishes");
  for (let i = 0; i < 6; i++) {
    falling.push({ x: Math.random(), y: Math.random() / 3, life: 1 });
  }
};

function draw(time) {
  const width = (sky.width = innerWidth);
  const height = (sky.height = innerHeight);
  pen.fillStyle = pen.strokeStyle = "#fff1c9";
  for (const { x, y, size, blink } of stars) {
    pen.globalAlpha = 0.55 + Math.sin(time / 700 + blink) * 0.4;
    pen.fillRect(x * width, y * height * 0.8, size, size);
  }
  falling = falling.filter((one) => one.life > 0);
  for (const one of falling) {
    pen.globalAlpha = one.life;
    pen.beginPath();
    pen.moveTo(one.x * width, one.y * height);
    pen.lineTo(one.x * width + 34, one.y * height - 16);
    pen.stroke();
    one.x -= 0.008;
    one.y += 0.008;
    one.life -= 0.016;
  }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
`,
  "notes.txt": `Moonrise

- more stars after 9
- try a green sky
- phase.js says what the moon is doing tonight
`,
  "tools/phase.js": `// node tools/phase.js [day of the cycle, 0 to 29]
const names = ["new", "waxing crescent", "first quarter", "waxing gibbous",
  "full", "waning gibbous", "last quarter", "waning crescent"];

const day = Number(process.argv[2] ?? 14);
const lit = (1 - Math.cos((day / 29.53) * 2 * Math.PI)) / 2;

for (let y = -4; y <= 4; y++) {
  let row = "";
  for (let x = -9; x <= 9; x++) {
    const edge = Math.sqrt(Math.max(0, 1 - (y / 4.5) ** 2));
    const at = x / 9.5 / edge;
    const shine = day < 15 ? at > 1 - 2 * lit : at < 2 * lit - 1;
    row += Math.abs(at) > 1 ? " " : shine ? "#" : ".";
  }
  console.log(row);
}
console.log(names[Math.round(day / 3.69) % 8], Math.round(lit * 100) + "%");
`,
  "tools/size.sh": `#!/bin/sh
# How big is the page?
total=0
for file in *.html *.css *.js; do
  size=$(wc -c < $file)
  echo "$size  $file"
  total=$((total + size))
done
echo "$total  total"
`,
};
const items = new Map<string, Item>(), ears: ((path: string) => void)[] = [];
const began = Date.now();
const fresh = () => { items.clear(); for (const dir of ["/", "/home", HOME, PROJECT, `${PROJECT}/tools`, "/tmp", "/etc"]) items.set(dir, { text: null, at: began }); items.set("/etc/hostname", { text: "localhost\n", at: began }); for (const [name, text] of Object.entries(seed)) items.set(`${PROJECT}/${name}`, { text, at: began }); };
fresh();
const told = (path: string) => ears.forEach((fn) => fn(path));
export const up = (path: string) => path.replace(/\/[^/]*$/, "") || "/";
export const base = (path: string) => path.split("/").pop()!;
export function resolvePath(cwd: string, path: string) { const parts: string[] = []; for (const part of (path.startsWith("/") ? path : `${cwd}/${path}`).split("/")) { if (part === "..") parts.pop(); else if (part && part !== ".") parts.push(part); } return `/${parts.join("/")}`; }
export const disk = {
  has: (path: string) => items.has(path),
  isDir: (path: string) => items.get(path)?.text === null,
  read: (path: string) => items.get(path)?.text ?? null,
  when: (path: string) => items.get(path)?.at ?? began,
  list: (dir: string) => [...items.keys()].filter((path) => path !== "/" && up(path) === dir).map(base).sort((a, b) => a < b ? -1 : 1),
  under: (dir: string) => [...items.keys()].filter((path) => path.startsWith(`${dir}/`)).sort(),
  write(path: string, text: string) { items.set(path, { text, at: Date.now() }); told(path); },
  mkdir(path: string) { items.set(path, { text: null, at: Date.now() }); told(path); },
  remove(path: string) { [path, ...this.under(path)].forEach((one) => items.delete(one)); told(path); },
  on(fn: (path: string) => void) { ears.push(fn); },
};
