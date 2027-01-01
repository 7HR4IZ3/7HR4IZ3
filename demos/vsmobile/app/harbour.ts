/** The made-up project in /root/workspace: a small web page with its own server. */
export const files: Record<string, string> = {
  "package.json": `{
  "name": "harbour",
  "version": "1.0.0",
  "scripts": {
    "start": "node server.js",
    "forecast": "node forecast.js"
  }
}
`,
  "server.js": `const http = require("http");
const fs = require("fs");

const PORT = 3000;
const types = { html: "text/html", css: "text/css", js: "text/javascript" };

const server = http.createServer((request, response) => {
  const name = request.url === "/" ? "/index.html" : request.url;
  const file = "public" + name;
  if (!fs.existsSync(file)) {
    response.writeHead(404);
    response.end("No such boat");
    return;
  }
  response.writeHead(200, { "Content-Type": types[name.split(".").pop()] });
  response.end(fs.readFileSync(file, "utf8"));
});

server.listen(PORT, () => {
  console.log("Harbour open on http://localhost:" + PORT);
});
`,
  "forecast.js": `// npm run forecast
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

for (const [i, day] of days.entries()) {
  const wind = Math.round(12 + 8 * Math.sin(i * 1.7));
  console.log(day, "~".repeat(wind), wind + " knots");
}
`,
  "public/index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Harbour</title>
  <link rel="stylesheet" href="harbour.css">
</head>
<body>
  <canvas id="sea"></canvas>
  <p>Tap the water</p>
  <script src="harbour.js"></script>
</body>
</html>
`,
  "public/harbour.css": `html, body {
  height: 100%;
  margin: 0;
  overflow: hidden;
  background: linear-gradient(#ffd6a5, #ff9b85);
}

#sea {
  width: 100%;
  height: 100%;
  cursor: pointer;
}

p {
  position: fixed;
  top: 14px;
  width: 100%;
  margin: 0;
  text-align: center;
  color: #5b2a3c;
  font: 600 17px system-ui, sans-serif;
}
`,
  "public/harbour.js": `const BOATS = 3;
const WAVES = 9;
const SAILS = ["#ffffff", "#ef476f", "#ffd166", "#06d6a0"];

const sea = document.querySelector("#sea");
const pen = sea.getContext("2d");
const boats = [];

function launch(x) {
  const sail = SAILS[boats.length % SAILS.length];
  boats.push({ x, sail, speed: 0.2 + Math.random() * 0.4 });
}

const wave = (x, time, row) =>
  Math.sin(x / 55 + time / 900 + row * 2) * WAVES;

function water(time, row, color) {
  const top = sea.height * (0.5 + row * 0.13);
  pen.fillStyle = color;
  pen.beginPath();
  pen.moveTo(0, sea.height);
  for (let x = 0; x <= sea.width + 8; x += 8) {
    pen.lineTo(x, top + wave(x, time, row));
  }
  pen.lineTo(sea.width, sea.height);
  pen.fill();
}

function float(boat, time) {
  boat.x = (boat.x + boat.speed) % (sea.width + 60);
  const y = sea.height * 0.63 + wave(boat.x, time, 1);
  pen.save();
  pen.translate(boat.x - 30, y);
  pen.rotate(Math.cos(boat.x / 55 + time / 900 + 2) * 0.16);
  pen.fillStyle = boat.sail;
  pen.beginPath();
  pen.moveTo(2, -10);
  pen.lineTo(2, -52);
  pen.lineTo(28, -14);
  pen.fill();
  pen.fillStyle = "#7f4f24";
  pen.beginPath();
  pen.moveTo(-26, -8);
  pen.lineTo(30, -8);
  pen.lineTo(20, 8);
  pen.lineTo(-18, 8);
  pen.fill();
  pen.restore();
}

function draw(time) {
  sea.width = innerWidth;
  sea.height = innerHeight;
  water(time, 0, "#48bfe3");
  boats.forEach((boat) => float(boat, time));
  water(time, 1, "#5390d9cc");
  water(time, 2, "#4361a8");
  requestAnimationFrame(draw);
}

sea.onpointerdown = (event) => launch(event.clientX + 30);
for (let i = 0; i < BOATS; i++) launch(80 + i * 130);
requestAnimationFrame(draw);
`,
  "README.md": `# Harbour

Paper boats on a small sea.

    npm start

Then open port 3000. WAVES and BOATS are in public/harbour.js.
`,
};
