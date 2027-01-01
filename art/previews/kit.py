"""A pen for very small pictures: 160 by 100, a handful of flat colours, no soft edges."""
import math
from PIL import Image, ImageDraw, ImageFont

W, H, FRAMES = 160, 100, 4
INK, PAPER, ORANGE = "#14110c", "#fff6e0", "#ef5b2a"
FONT = ImageFont.load_default_imagefont()


class Pic:
    def __init__(self, ground):
        self.im = Image.new("RGB", (W, H), ground)
        self.d = ImageDraw.Draw(self.im)
        self.d.fontmode = "1"

    def r(self, x, y, w, h, c):
        if w > 0 and h > 0: self.d.rectangle((round(x), round(y), round(x + w) - 1, round(y + h) - 1), fill=c)

    def b(self, x, y, w, h, c, line=2, edge=INK, round_=0, shadow=0):
        """A box with an outline, rounded by stepping its corners, and a hard shadow."""
        x, y, w, h = map(round, (x, y, w, h))
        if shadow: self.b(x + shadow, y + shadow, w, h, edge, 0, edge, round_)
        if round_:
            self.d.rounded_rectangle((x, y, x + w - 1, y + h - 1), round_, fill=edge if line else c)
            if line: self.d.rounded_rectangle((x + line, y + line, x + w - 1 - line, y + h - 1 - line), max(1, round_ - line), fill=c)
        else:
            if line: self.r(x, y, w, h, edge)
            self.r(x + line, y + line, w - 2 * line, h - 2 * line, c)

    def c(self, x, y, rad, c, line=0, edge=INK):
        if line: self.d.ellipse((x - rad, y - rad, x + rad, y + rad), fill=edge); rad -= line
        self.d.ellipse((x - rad, y - rad, x + rad, y + rad), fill=c)

    def e(self, x, y, rx, ry, c, line=0, edge=INK):
        if line: self.d.ellipse((x - rx, y - ry, x + rx, y + ry), fill=edge); rx -= line; ry -= line
        self.d.ellipse((x - rx, y - ry, x + rx, y + ry), fill=c)

    def l(self, pts, c, w=2):
        self.d.line([(round(x), round(y)) for x, y in pts], fill=c, width=w, joint="curve")

    def p(self, pts, c, line=0, edge=INK):
        pts = [(round(x), round(y)) for x, y in pts]
        self.d.polygon(pts, fill=c)
        if line: self.d.line(pts + [pts[0], pts[1]], fill=edge, width=line, joint="curve")

    def dots(self, x, y, w, h, c, level=8):
        """Ordered dither: level 1 to 15 of 16."""
        bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
        px = self.im.load(); rgb = tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
        for j in range(max(0, round(y)), min(H, round(y + h))):
            for i in range(max(0, round(x)), min(W, round(x + w))):
                if bayer[(j & 3) * 4 + (i & 3)] < level: px[i, j] = rgb

    def t(self, x, y, s, c, k=1):
        """Words, from a bitmap font, k times as big. Returns the width."""
        box = FONT.getbbox(s); m = Image.new("1", (box[2], box[3]), 0)
        ImageDraw.Draw(m).text((0, 0), s, fill=1, font=FONT)
        cut = m.getbbox(); m = m.crop(cut).resize(((cut[2] - cut[0]) * k, (cut[3] - cut[1]) * k), Image.NEAREST)
        self.im.paste(Image.new("RGB", m.size, c), (round(x), round(y)), m); return m.size[0]

    def a(self, x, y, art, colours, k=1):
        """A picture written as letters."""
        for j, row in enumerate(art.strip("\n").split("\n")):
            for i, ch in enumerate(row):
                if ch in colours: self.r(x + i * k, y + j * k, k, k, colours[ch])

    # --- things that come back often
    def tick(self, x, y, c, k=1, w=4): self.l([(x, y + 6 * k), (x + 5 * k, y + 11 * k), (x + 15 * k, y)], c, w)
    def cross(self, x, y, c, k=1, w=4): self.l([(x, y), (x + 11 * k, y + 11 * k)], c, w); self.l([(x + 11 * k, y), (x, y + 11 * k)], c, w)
    def cursor(self, x, y, k=1, c=PAPER):
        pts = [(0, 0), (0, 17), (4, 13), (7, 20), (11, 18), (8, 12), (14, 12)]
        self.p([(x + a * k, y + b * k) for a, b in pts], c, 2)
    def heart(self, x, y, k, c):
        self.a(x, y, ".XX.XX.\nXXXXXXX\nXXXXXXX\n.XXXXX.\n..XXX..\n...X...", {"X": c}, k)
    def star(self, x, y, rad, c, line=0, turn=-90):
        self.p([(x + (rad if i % 2 == 0 else rad * .44) * math.cos(math.radians(turn + i * 36)), y + (rad if i % 2 == 0 else rad * .44) * math.sin(math.radians(turn + i * 36))) for i in range(10)], c, line)
    def phone(self, x, y, w, h, c=PAPER, edge=INK):
        self.b(x, y, w, h, c, 4, edge, 9); self.r(x + w / 2 - 6, y + 2, 12, 2, c if edge != c else INK)
    def window(self, x, y, w, h, c=PAPER, bar=INK, shadow=4):
        self.b(x, y, w, h, c, 2, INK, 0, shadow); self.r(x, y, w, 10, bar)
        for i, k in enumerate((ORANGE, PAPER, PAPER)): self.r(x + 4 + i * 6, y + 3, 4, 4, k)
    def code(self, x, y, rows, k=3, gap=3):
        """Lines of code as bars: [(indent, [(length, colour), ...]), ...]"""
        for j, (ind, bits) in enumerate(rows):
            at = x + ind * 6
            for n, c in bits: self.r(at, y + j * (k + gap), n, k, c); at += n + 3
    def folder(self, x, y, w, h, c, line=2):
        self.b(x, y, w * .45, 10, c, line); self.b(x, y + 5, w, h - 5, c, line)
    def robot(self, x, y, k=1, face=INK, body=PAPER, eyes=ORANGE):
        self.r(x + 9 * k, y - 5 * k, 2 * k, 5 * k, INK); self.r(x + 8 * k, y - 7 * k, 4 * k, 3 * k, ORANGE)
        self.b(x, y, 20 * k, 15 * k, body, 2); self.b(x + 3 * k, y + 3 * k, 14 * k, 9 * k, face, 0)
        self.r(x + 5 * k, y + 5 * k, 3 * k, 4 * k, eyes); self.r(x + 12 * k, y + 5 * k, 3 * k, 4 * k, eyes)
