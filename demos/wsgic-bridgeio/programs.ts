/** Three programs to start from, in the style of the project's own counter example. Any of it can be changed. */
export type Program = { file: string; source: string; /** Lines for the page's console. */ tries: string[]; /** The line to show first where there is room for only a few. */ from: string };
export const programs: Program[] = [
  { file: "counter.py", tries: ["more.click()", "client.$.sum([1, 2, 3.5])"], from: "    async def increment", source: `from bridgeio.io import BridgeIO, HTML

app = BridgeIO()

@app.route("/counter")
async def counter(request, response):
    html = HTML(response)
    await response.send(html.div(
        html.h1(0, id="count"),
        html.button("Increment", id="more")
    ))

    browser = await response.get_browser()
    document = browser.document
    count = await document.querySelector("#count")
    more = await document.querySelector("#more")

    async def increment(event):
        n = int(await count.innerText)
        count.innerText = n + 1

    await more.addEventListener("click", increment)

app.run()
` },
  { file: "party.py", tries: ["party.split(90)", 'party.invite("Ada")', "party.guests"], from: "class Party", source: `from bridgeio.io import BridgeIO, HTML

app = BridgeIO()

class Party:
    def __init__(self):
        self.guests = []

    def invite(self, name):
        self.guests.append(name)
        return f"{name} is in"

    def split(self, bill):
        return bill / len(self.guests)

@app.route("/party")
async def index(request, response):
    html = HTML(response)
    await response.send(html.div(
        html.script("""
          const say = (it) => out.textContent = it
        """),
        html.input(id="who", value="Ada"),
        html.button("Invite",
          onclick="party.invite(who.value).then(say)"),
        html.button("Split 90",
          onclick="party.split(90).then(say, say)"),
        html.output(id="out")
    ))

    browser = await response.get_browser()
    browser.window.party = Party()

app.run()
` },
  { file: "draw.py", tries: ["bloom(90, 60)", "board.width = board.width"], from: "    async def bloom", source: `import math
from bridgeio.io import BridgeIO, HTML

app = BridgeIO()

@app.route("/draw")
async def draw(request, response):
    html = HTML(response)
    await response.send(
        html.canvas(id="board", width=320, height=150)
    )

    browser = await response.get_browser()
    document = browser.document
    board = await document.querySelector("#board")
    pen = await board.getContext("2d")

    async def bloom(x, y):
        for i in range(48):
            a, r = i * 2.4, 5 * math.sqrt(i)
            pen.fillStyle = f"hsl({i * 7} 75% 55%)"
            left = x + r * math.cos(a)
            top = y + r * math.sin(a)
            await pen.fillRect(left, top, 6, 6)

    async def click(event):
        x, y = await event.offsetX, await event.offsetY
        await bloom(x, y)

    await board.addEventListener("click", click)
    browser.window.bloom = bloom
    await bloom(160, 75)

app.run()
` },
];
