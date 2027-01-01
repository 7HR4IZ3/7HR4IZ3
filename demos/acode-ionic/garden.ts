/** The made-up project: a page where a tap plants a flower. */
export default {
  "index.html": `<!doctype html>
<html lang="en">
<head>
  <title>Pocket garden</title>
  <link rel="stylesheet" href="css/garden.css">
</head>
<body>
  <canvas id="bed"></canvas>
  <h1>Tap the soil</h1>
  <script src="js/garden.js"></script>
</body>
</html>
`,
  "css/garden.css": `:root {
  --sky: #bfe3f2;
  --haze: #fdf3d8;
  --soil: #6b4630;
}

html, body {
  height: 100%;
  margin: 0;
}

body {
  overflow: hidden;
  background:
    linear-gradient(var(--sky), var(--haze) 76%, var(--soil) 76%);
}

#bed {
  position: fixed;
  width: 100%;
  height: 100%;
  touch-action: none;
}

h1 {
  position: relative;
  margin: 18px;
  color: var(--soil);
  font: 600 22px system-ui, sans-serif;
  text-align: center;
  pointer-events: none;
}
`,
  "js/garden.js": `const PETALS = 8;
const COLORS = ["#e4572e", "#f3a712", "#a8327c", "#5b5ea6"];

const bed = document.querySelector("#bed");
const pen = bed.getContext("2d");
const flowers = [];

function plant(x, tall) {
  const color = COLORS[flowers.length % COLORS.length];
  flowers.push({ x, tall, color, age: 0 });
}

// A tap on the page plants a flower there.
bed.onpointerdown = (event) => {
  plant(event.clientX / innerWidth, 0.25 + Math.random() * 0.3);
};

function bloom({ x, tall, color, age }, time) {
  const grown = 1 - (1 - age) ** 3;
  const sway = Math.sin(time / 900 + x * 9) * 7 * grown;
  const ground = innerHeight * 0.8;
  const top = ground - innerHeight * tall * grown;

  pen.strokeStyle = "#3f7d4e";
  pen.lineWidth = 4;
  pen.beginPath();
  pen.moveTo(x * innerWidth, ground);
  pen.quadraticCurveTo(x * innerWidth, top + 40, x * innerWidth + sway, top);
  pen.stroke();

  pen.save();
  pen.translate(x * innerWidth + sway, top);
  pen.fillStyle = color;
  for (let i = 0; i < PETALS; i++) {
    pen.rotate((Math.PI * 2) / PETALS);
    pen.beginPath();
    pen.ellipse(0, -15 * grown, 7 * grown, 14 * grown, 0, 0, 7);
    pen.fill();
  }
  pen.fillStyle = "#fdf3d8";
  pen.beginPath();
  pen.arc(0, 0, 8 * grown, 0, 7);
  pen.fill();
  pen.restore();
}

function draw(time) {
  bed.width = innerWidth;
  bed.height = innerHeight;
  for (const flower of flowers) {
    flower.age = Math.min(1, flower.age + 0.02);
    bloom(flower, time);
  }
  requestAnimationFrame(draw);
}

plant(0.2, 0.3);
plant(0.5, 0.44);
plant(0.78, 0.36);
requestAnimationFrame(draw);
`,
  "readme.md": `# Pocket garden

A page to plant flowers on.

- \`js/garden.js\` grows them
- \`css/garden.css\` holds the sky and the soil

> Try more **petals**.
`,
} as Record<string, string>;
