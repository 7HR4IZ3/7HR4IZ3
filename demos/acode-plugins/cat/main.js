// A cat for Acode. It walks along the top of the keys.
const COLOR = "#ffb454";
const SPEED = 10;
const SIZE = 4;

const CAT = [
  "...........#..#.",
  "#..........####.",
  "#..........#o#o.",
  ".#.........####.",
  ".#############..",
  "..############..",
  "..############..",
  "..#.#......#.#..",
];

const cat = document.createElement("canvas");
const pen = cat.getContext("2d");
let x = 0;
let way = 1;
let steps = 0;
let timer;

function draw() {
  cat.width = CAT[0].length + 1;
  cat.height = CAT.length;
  CAT.forEach((row, y) => [...row].forEach((dot, x) => {
    if (dot === ".") return;
    const leg = y === CAT.length - 1 ? steps % 2 : 0;
    pen.fillStyle = dot === "o" ? "#222" : COLOR;
    pen.fillRect(x + leg, y, 1, 1);
  }));
}

function walk() {
  const keys = document.querySelector("#quick-tools")?.getBoundingClientRect();
  if (!keys) return;
  const end = keys.right - cat.offsetWidth;
  steps += 1;
  if (x <= keys.left) way = 1;
  if (x > end) way = -1;
  x = Math.max(keys.left, Math.min(x + way * SIZE, end + SIZE));
  cat.style.translate = `${x}px ${keys.top - cat.offsetHeight}px`;
  cat.style.scale = `${way} 1`;
  draw();
}

function jump() {
  cat.animate({ top: ["0", "-70px", "0"] }, { duration: 450, easing: "ease-out" });
}

// Two taps and it sits down. Two more and it gets up.
function nap() {
  if (timer) timer = clearInterval(timr);
  else timer = setInterval(walk, 1000 / SPEED);
}

cat.onclick = jump;
cat.ondblclick = nap;
cat.title = "Cat";
cat.style = `position: fixed; top: 0; left: 0; z-index: 200; width: ${SIZE * 17}px; image-rendering: pixelated`;

acode.setPluginInit("acode.cat", () => {
  document.body.append(cat);
  timer = setInterval(walk, 1000 / SPEED);
});

acode.setPluginUnmount("acode.cat", () => {
  clearInterval(timer);
  cat.remove();
});
