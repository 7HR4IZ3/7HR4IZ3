"""
python3 art/previews/draw.py
One small picture for every project, drawn from what its app really looks like and does.
Four frames each, side by side, into public/previews/<slug>.png.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from kit import *

P = {}
def pic(slug, ground):
    def keep(fn): P[slug] = (ground, fn); return fn
    return keep
up = lambda t, n=2: [0, -n, 0, n][t] if n else 0
bob = lambda t, n=2: [0, n, n, 0][t]


@pic("kaizen-code", "#3f8f5f")
def _(d, t):
    d.phone(14, 6, 64, 110, INK)
    d.r(22, 18, 30, 4, PAPER); d.r(22, 26, 42, 3, "#8b8578")
    d.r(20, 36, 52, 12, "#7a2d16"); d.r(24, 40, 5, 3, ORANGE); d.r(33, 40, 28, 4, PAPER)
    d.r(20, 50, 52, 12, "#1f6a8c"); d.r(24, 54, 5, 3, PAPER); d.r(26, 52, 2, 7, PAPER); d.r(33, 54, 34 if t < 2 else 24, 4, PAPER)
    d.r(22, 70, 36, 3, "#8b8578"); d.r(22, 78, 26, 3, "#8b8578")
    for i, (c, mark) in enumerate(((PAPER, "x"), (ORANGE, "v"))):
        on = i == 1 and t >= 2; y = 20 + i * 34
        d.b(90 + 2 * on, y + 2 * on, 54, 29, c, 3, INK, 4, 0 if on else 4)
        (d.cross if mark == "x" else d.tick)(112 + 2 * on - (2 if i else 0), y + 9 + 2 * on, INK, 1, 5)
    if t >= 1: d.cursor(128 - (t == 1) * -6, 70 + (t == 1) * 6)


@pic("snapshot", "#2d4a86")
def _(d, t):
    s = [0, 6, 12, 12][t] / 12
    for i, (x, y) in enumerate(((94, 8), (94, 54))):
        X = 40 + (x - 40) * s; Y = 30 + (y - 30) * s
        d.l([(60, 52), (X + 20, Y + 20)], PAPER, 3)
        d.folder(X, Y, 52, 38, "#7fb2ff" if i == 0 else ORANGE, 3)
        if t >= 2: d.robot(X + 16, Y + 16)
    d.folder(14, 27, 60, 46, PAPER, 3)
    d.c(44, 54, 12, INK); d.c(44, 54, 8, PAPER); d.c(44, 54, 5, INK if t != 3 else ORANGE)
    d.r(60, 38, 6, 4, ORANGE if t == 3 else INK)


@pic("vrmac", "#1c1a33")
def _(d, t):
    for i in range(-6, 7): d.l([(80 + i * 10, 62), (80 + i * 46, 104)], "#6a5fd0", 1)
    for y in (62, 67, 75, 88): d.r(0, y, W, 1, "#6a5fd0")
    y = 10 + [0, 1, 2, 1][t]
    d.p([(30, y + 4), (128, y), (128, y + 58), (30, y + 50)], PAPER, 3)
    d.p([(30, y + 4), (128, y), (128, y + 10), (30, y + 13)], INK)
    for i, c in enumerate((ORANGE, "#f4c542", "#58b36a")): d.c(38 + i * 8, y + 8 - i * .3, 2, c)
    d.r(42, y + 20, 34, 5, INK); d.r(42, y + 29, 26, 3, "#9a927f"); d.r(42, y + 35, 30, 3, "#9a927f")
    d.b(86, y + 18, 30, 24, ORANGE, 2); d.r(96, y + 24, 10, 10, PAPER)
    d.c(80, y + 42, 7, PAPER, 2); d.c(80, y + 42, [1, 2, 3, 5][t], ORANGE)
    d.b(46, 84, 68, 14, "#3a356b", 2, INK, 5)
    for i, c in enumerate((PAPER, ORANGE, "#7fb2ff", "#58b36a")): d.b(52 + i * 15, 87, 10, 8, c, 0)


@pic("motion-cues", "#f3a13c")
def _(d, t):
    d.c(80, 24, 15, PAPER); d.p([(0, 34), (40, 20), (70, 34)], "#2f6f6a"); d.p([(90, 34), (126, 16), (160, 34)], "#2f6f6a")
    d.r(0, 34, W, 66, "#2f6f6a"); d.p([(74, 34), (86, 34), (150, 100), (10, 100)], INK)
    for i in range(5):
        y = 38 + ((i * 14 + t * 3.5) % 62); k = (y - 34) / 66
        d.r(80 - 2 * k - 1, y, 2 + 4 * k, 3 + 8 * k, PAPER)
    d.phone(46, 26, 68, 90, PAPER)
    for y in (42, 50, 58, 66, 74, 82): d.r(66, y, 28 if y != 66 else 18, 3, INK)
    for i in range(7):
        for x, c in ((55, ORANGE), (104, "#2f6f6a")):
            y = 36 + ((i * 11 + t * 2.75 * (1 if c == ORANGE else 1)) % 66); d.c(x, y, 3, c)


@pic("opencode-annotate", "#dfe8ea")
def _(d, t):
    sky = "#8fd0f0" if t < 2 else "#f7a6c4"
    d.b(8, 8, 92, 82, sky, 3)
    d.p([(54, 18), (76, 42), (54, 72), (32, 42)], ORANGE, 2); d.p([(54, 18), (76, 42), (54, 42)], "#f4c542", 2); d.p([(54, 42), (54, 72), (32, 42)], "#2d4a86", 2)
    d.l([(54, 72), (50, 78), (58, 83), (52, 89)], INK, 2)
    for i in range(0, 92 + 82, 1):
        pass
    for k in range(-2, 24):
        q = k * 8 + t * 2
        for (x, y, w, h) in ((8 + q, 4, 5, 3), (100 - q, 91, 5, 3)):
            if 4 <= x <= 99: d.r(x, y, min(w, 104 - x), h, INK)
        for (x, y) in ((4, 90 - q), (101, 8 + q)):
            if 4 <= y <= 89: d.r(x, y, 3, min(5, 94 - y), INK)
    d.b(86, 22, 66, 30, PAPER, 3, INK, 5, 3); d.p([(94, 50), (106, 50), (90, 62)], PAPER); d.l([(93, 51), (90, 62), (106, 51)], INK, 2)
    d.r(94, 31, 48 if t != 1 else 30, 4, INK); d.r(94, 40, 30, 4, INK)
    d.cursor(112, 60, 1.5, ORANGE)


@pic("acode-beyond-android", "#2a63c8")
def _(d, t):
    d.phone(50, 5, 60, 112, INK)
    d.b(58, 15, 44, 9, "#3b3a36", 0); d.r(61, 18, 16, 3, PAPER)
    d.code(60, 30, [(0, [(10, ORANGE), (16, PAPER)]), (1, [(8, "#7fb2ff"), (14, "#f4c542")]), (1, [(18, PAPER)]), (1, [(6, ORANGE), (14, "#58b36a")]), (0, [(10, ORANGE)])], 4, 4)
    if t % 2 == 0: d.r(73, 62, 3, 7, PAPER)
    d.r(54, 76, 52, 24, "#3b3a36")
    for j in range(2):
        for i in range(5): d.r(58 + i * 9, 80 + j * 9, 7, 6, ORANGE if (i, j) == (t + j, j) else PAPER)
    d.l([(40, 32), (22, 50), (40, 68)], PAPER, 8); d.l([(120, 32), (138, 50), (120, 68)], PAPER, 8)


@pic("stackjet", "#7cc4e8")
def _(d, t):
    d.folder(84, 36, 64, 52, ORANGE, 3); d.r(92, 50, 24, 4, INK)
    for i in range(4):
        q = ((i * 25 + t * 6.25) % 100) / 100; x = 10 + q * 84; y = 62 - math.sin(q * math.pi) * 48
        d.b(x, y, 15, 15, PAPER, 2); d.r(x + 4, y + 5, 7, 2, INK); d.r(x + 4, y + 9, 5, 2, INK)
    d.b(84, 52, 64, 36, ORANGE, 3); d.p([(108, 62), (124, 62), (124, 70), (130, 70), (116, 82), (102, 70), (108, 70)], PAPER, 2)
    d.b(8, 72, 32, 14, PAPER, 3, INK, 6); d.b(28, 72, 32, 14, PAPER, 3, INK, 6); d.r(24, 77, 20, 4, INK)


@pic("checkaroundme", "#bfe0c4")
def _(d, t):
    for p in ([(0, 30), (160, 12)], [(0, 84), (160, 60)], [(36, 0), (52, 100)], [(122, 0), (110, 100)]): d.l(p, PAPER, 9)
    d.b(62, 66, 34, 18, "#8ec49a", 0); d.b(4, 44, 30, 26, "#8ec49a", 0); d.b(126, 26, 30, 26, "#7cc4e8", 0)
    y = [0, -3, -6, -3][t]; d.e(80, 91, 15 + y // 2, 4, INK)
    d.p([(56, 46 + y), (104, 46 + y), (80, 90 + y)], ORANGE, 3); d.c(80, 36 + y, 27, ORANGE, 3); d.p([(60, 50 + y), (100, 50 + y), (80, 84 + y)], ORANGE)
    d.c(80, 36 + y, 17, PAPER, 2); d.tick(72, 30 + y, INK, 1.1, 5)
    for x, yy in ((18, 24), (140, 74)): d.c(x, yy, 6, INK); d.c(x, yy, 3, PAPER)


KNIGHT = [(20, 92), (20, 84), (26, 78), (28, 62), (40, 48), (26, 52), (16, 58), (8, 52), (12, 42), (26, 26), (30, 12), (38, 20), (52, 24), (64, 42), (66, 78), (72, 84), (72, 92)]
@pic("antichess", "#c98f5a")
def _(d, t):
    for j in range(4):
        for i in range(6):
            if (i + j) % 2: d.r(i * 27 - 1, j * 27 - 4, 27, 27, "#f0d3a2")
    fall = [0, 0, 1, 2][t]
    def pawn(x, y, lean):
        pts = lambda q: [(x + a * math.cos(lean) - b * math.sin(lean), y + a * math.sin(lean) + b * math.cos(lean)) for a, b in q]
        d.p(pts([(-14, 0), (14, 0), (14, -7), (7, -12), (5, -30), (-5, -30), (-7, -12), (-14, -7)]), PAPER, 3); h = pts([(0, -38)])[0]; d.c(*h, 10, PAPER, 3)
    pawn(118 + fall * 4, 90, fall * .55)
    x = 14 + [0, 4, 12, 12][t]; d.p([(a + x, b) for a, b in KNIGHT], INK); d.c(x + 32, 32, 3, ORANGE); d.r(x + 24, 80, 44, 3, ORANGE)
    d.l([(a + x, b) for a, b in [(52, 26), (62, 44), (63, 70)]], ORANGE, 2)


@pic("watchparty", "#6d2338")
def _(d, t):
    d.b(18, 6, 124, 60, ["#7cc4e8", "#f4c542", "#7cc4e8", "#f7a6c4"][t], 3, INK); d.c(80, 36, 19, PAPER, 3); d.p([(74, 25), (74, 47), (93, 36)], ORANGE)
    d.dots(18, 66, 124, 14, ["#7cc4e8", "#f4c542", "#7cc4e8", "#f7a6c4"][t], 5)
    for i, (x, c) in enumerate(((22, INK), (60, INK), (100, INK), (138, INK))):
        y = 80 + (1 if (t + i) % 4 == 0 else 0) * -3; d.c(x, y, 13, c); d.e(x, y + 28, 22, 18, c)
    d.b(70, 82, 20, 20, PAPER, 2); d.r(75, 84, 4, 18, ORANGE); d.r(83, 84, 4, 18, ORANGE)
    for x, y in ((72, 79), (79, 76), (86, 79)): d.c(x, y - (t == 2) * 3, 4, "#f4c542", 1)


@pic("wsgic-bridgeio", "#24506e")
def _(d, t):
    d.r(0, 84, W, 16, "#1b3c53"); d.l([(40, 46), (60, 62), (80, 67), (100, 62), (120, 46)], PAPER, 3)
    for x in (52, 66, 80, 94, 108): d.r(x - 1, 46, 2, 30, PAPER)
    d.r(30, 72, 100, 7, PAPER); d.r(30, 79, 100, 2, INK)
    d.b(6, 32, 42, 52, "#5aa0e0", 3); d.b(112, 32, 42, 52, "#f4c542", 3); d.t(16, 50, "PY", INK, 2); d.t(122, 50, "JS", INK, 2)
    x = [50, 70, 90, 104][t]; d.c(x, 66 - [0, 5, 5, 0][t], 7, ORANGE, 2)
    d.c([104, 86, 66, 50][t], 22 + [0, -5, -5, 0][t], 5, PAPER, 2); d.l([(28, 30), (50, 20), (110, 20), (132, 30)], PAPER, 2)
    d.c([108, 88, 68, 50][t], 20, 6, PAPER, 2)


@pic("socially", "#f7c6d5")
def _(d, t):
    def glyph(i, x, y, c):
        if i == 0: d.heart(x - 10, y - 9, 3, c)
        if i == 1: d.b(x - 11, y - 9, 22, 15, c, 0); d.p([(x - 6, y + 5), (x + 2, y + 5), (x - 6, y + 11)], c)
        if i == 2: d.p([(x - 7, y - 10), (x - 7, y + 10), (x + 11, y)], c)
        if i == 3: d.b(x - 11, y - 8, 22, 17, c, 0); d.c(x, y + 1, 5, PAPER if c == INK else INK); d.r(x - 4, y - 11, 8, 3, c)
        if i == 4: d.r(x + 2, y - 11, 3, 18, c); d.c(x - 2, y + 7, 5, c); d.r(x + 5, y - 11, 6, 4, c)
        if i == 5: d.l([(x - 9, y + 2), (x + 8, y - 8), (x + 8, y + 9), (x - 9, y + 2)], c, 3); d.c(x - 8, y + 2, 4, c); d.c(x + 8, y - 8, 4, c); d.c(x + 8, y + 9, 4, c)
    for i in range(6):
        on = i <= t * 2 - 1 or t == 3; x, y = 12 + (i % 3) * 48, 8 + (i // 3) * 44
        d.b(x + 1 * on, y + 1 * on, 40, 37, ORANGE if on else PAPER, 3, INK, 5, 3 - 2 * on); glyph(i, x + 20 + on, y + 18 + on, PAPER if on else INK)


@pic("time-tracker", "#eadfff")
def _(d, t):
    for i, h in enumerate((26, 44, 34, 62, 50, 74)):
        h = h * [.55, .75, .9, 1][t]; d.b(14 + i * 23, 90 - h, 17, h, "#7c5cd6" if i != 5 else ORANGE, 3)
    d.r(6, 89, 148, 3, INK)
    d.c(40, 30, 23, PAPER, 4); d.r(38, 11, 4, 5, INK); d.r(38, 44, 4, 5, INK); d.r(21, 28, 5, 4, INK); d.r(54, 28, 5, 4, INK)
    a = math.radians(-90 + t * 90); d.l([(40, 30), (40 + 14 * math.cos(a), 30 + 14 * math.sin(a))], ORANGE, 4); d.l([(40, 30), (40, 22)], INK, 4)


@pic("oauth-helper", "#58b0a0")
def _(d, t):
    d.l([(104, 46), (104, 28), (112, 18), (124, 18), (132, 28), (132, 46 if t < 3 else 30)], INK, 9); d.b(90, 42, 56, 48, "#f4c542", 4, INK, 5)
    d.c(118, 60, 8, INK); d.p([(113, 62), (123, 62), (126, 80), (110, 80)], INK)
    x = [0, 10, 20, 20][t] + 2; y = 52
    d.c(x + 20, y + 10, 17, ORANGE, 4); d.c(x + 20, y + 10, 6, "#58b0a0", 3)
    d.b(x + 35, y + 5, 46, 11, ORANGE, 3); d.b(x + 62, y + 13, 8, 10, ORANGE, 3); d.b(x + 73, y + 13, 8, 10, ORANGE, 3); d.r(x + 65, y + 11, 2, 4, ORANGE); d.r(x + 76, y + 11, 2, 4, ORANGE)
    for i in range(3): d.r(14 + i * 14, 20, 9, 9, PAPER if i >= t else INK)


@pic("vvveb-modernization", "#d9d2c2")
def _(d, t):
    d.window(6, 12, 54, 76, "#b9b2a2", "#6b6558", 0)
    for y, h in ((28, 12), (44, 8), (56, 24)): d.b(12, y, 42, h, "#d9d2c2", 1, "#6b6558")
    d.window(88, 8, 64, 80, PAPER, INK, 4)
    parts = [(94, 24, 52, 18, ORANGE), (94, 46, 24, 18, "#2a63c8"), (122, 46, 24, 18, "#f4c542"), (94, 68, 52, 14, INK)]
    for i, (x, y, w, h, c) in enumerate(parts):
        if i < t + 1: d.b(x, y, w, h, c, 0)
    d.p([(63, 44), (72, 44), (72, 37), (85, 50), (72, 63), (72, 56), (63, 56)], ORANGE, 2)


@pic("appwrite-project-migrate", "#f2b6a0")
def _(d, t):
    for x, c in ((8, PAPER), (108, ORANGE)):
        for i in range(3):
            d.b(x, 14 + i * 25, 44, 22, c, 3); d.c(x + 10, 25 + i * 25, 3, INK if (x == 8 or i > t - 1) else PAPER); d.r(x + 18, 23 + i * 25, 18, 4, INK)
    for i in range(3):
        q = (i * 33 + t * 8.3) % 100 / 100; d.b(52 + q * 44, 20 + i * 25, 12, 11, "#2a63c8", 2)
    d.p([(60, 90), (90, 90), (90, 85), (102, 93), (90, 101), (90, 96), (60, 96)], INK)


@pic("dlm", "#14312a")
def _(d, t):
    y = [0, 4, 8, 4][t]; d.p([(28, 8 + y), (52, 8 + y), (52, 32 + y), (66, 32 + y), (40, 58 + y), (14, 32 + y), (28, 32 + y)], ORANGE, 3, PAPER)
    d.l([(8, 62), (8, 90), (72, 90), (72, 62)], PAPER, 6)
    for i, (n, c) in enumerate(((.9, "#63d6a0"), (.55, "#63d6a0"), (.7, "#f4c542"), (.35, "#63d6a0"))):
        w = 62 * min(1, n + t * .05 + (.04 if i == t else 0)); yy = 12 + i * 21
        d.b(86, yy, 66, 15, INK, 2, PAPER)
        for k in range(int(w // 8)): d.r(89 + k * 8, yy + 3, 6, 9, c)


@pic("oss-hub", "#5b3fa8")
def _(d, t):
    d.star(80, 50, 42 + [0, 1, 2, 1][t], "#f4c542", 4)
    d.l([(70, 42), (61, 52), (70, 62)], INK, 5); d.l([(90, 42), (99, 52), (90, 62)], INK, 5); d.l([(84, 40), (76, 64)], ORANGE, 5)
    for i in range(5): d.star(18 + i * 31, 92 if i not in (1, 2, 3) else 200, 7, PAPER)
    for x, y in ((20, 22), (140, 20), (18, 74), (144, 70)): d.star(x, y, 9 if (x + t) % 2 else 7, PAPER)


@pic("video-creator", "#f4c542")
def _(d, t):
    a = [0, -14, -22, -8][t]
    d.b(20, 42, 92, 50, PAPER, 4); d.p([(58, 54), (58, 82), (82, 68)], ORANGE, 2)
    def bar(y0, lift):
        pts = [(20, y0), (112, y0 - lift), (112, y0 + 13 - lift), (20, y0 + 13)]; d.p(pts, INK)
        for i in range(5):
            x = 26 + i * 18; f = lambda q: y0 - lift * (q - 20) / 92; d.p([(x, f(x) + 2), (x + 8, f(x + 8) + 2), (x + 4, f(x + 4) + 11), (x - 4, f(x - 4) + 11)], PAPER)
    bar(30, 0); bar(18, -a)
    for i in range(4): d.b(122, 8 + i * 22, 28, 20, INK, 0); d.b(127, 12 + i * 22, 18, 12, ORANGE if i == t else PAPER, 0)


@pic("logscat", "#bfe6a8")
def _(d, t):
    for i, (c, w) in enumerate((("#2a63c8", 96), (INK, 70), (ORANGE, 110), (INK, 84))):
        y = 60 + i * 10; d.r(10, y, 8, 6, c); d.r(22, y, w, 6, c if c == ORANGE else INK)
    d.e(96, 40, 24, 18, INK); d.c(68, 30, 15, INK); d.p([(55, 24), (56, 8), (68, 17)], INK); d.p([(81, 24), (80, 8), (68, 17)], INK)
    d.r(76, 50, 5, 10, INK); d.r(86, 50, 5, 10, INK); d.r(106, 50, 6, 10, INK)
    s = [0, 4, 0, -4][t]; d.l([(116, 40), (130, 34), (134 + s, 20), (128 + s, 10)], INK, 6)
    if t == 3: d.r(60, 29, 6, 2, "#bfe6a8"); d.r(71, 29, 6, 2, "#bfe6a8")
    else: d.r(60, 26, 6, 6, "#f4c542"); d.r(71, 26, 6, 6, "#f4c542"); d.r(62, 26, 2, 6, INK); d.r(73, 26, 2, 6, INK)
    d.r(67, 35, 3, 2, ORANGE)


@pic("sqlite-orm", "#3a7ca5")
def _(d, t):
    d.b(8, 24, 50, 60, PAPER, 0); d.e(33, 84, 25, 9, PAPER, 3); d.r(8, 24, 3, 60, INK); d.r(55, 24, 3, 60, INK); d.r(11, 70, 44, 14, PAPER)
    for y in (64, 44): d.e(33, y, 25, 9, INK); d.e(33, y - 3, 23, 8, PAPER)
    d.e(33, 22, 25, 10, ORANGE, 3)
    d.b(72, 14, 80, 74, PAPER, 3)
    d.r(72, 14, 80, 16, INK)
    for i in range(3): d.r(78 + i * 26, 20, 16, 4, PAPER)
    for j in range(4):
        if j == t: d.r(75, 31 + j * 14, 74, 13, "#f4c542")
        for i in range(3): d.r(78 + i * 26, 36 + j * 14, [14, 18, 10][(i + j) % 3], 4, INK)
    for x in (98, 124): d.r(x, 14, 2, 74, INK)
    for j in range(1, 4): d.r(75, 30 + j * 14, 74, 1, INK)


@pic("acode-plugins", "#2a63c8")
def _(d, t):
    s = [16, 9, 2, 0][t]
    def piece(x, y, c, out, ind):
        d.b(x, y, 40, 40, c, 3)
        for side, sign in ((out, 1), (ind, -1)):
            if side == "r": cx, cy = x + 40, y + 20
            elif side == "l": cx, cy = x, y + 20
            elif side == "b": cx, cy = x + 20, y + 40
            elif side == "t": cx, cy = x + 20, y
            else: continue
            d.c(cx, cy, 8, c if sign > 0 else "#2a63c8", 3)
            if sign > 0: d.r(cx - (8 if side == "r" else 5), cy - (5 if side in "rl" else 8), 8 if side == "r" else 10, 10 if side in "rl" else 8, c)
    piece(80, 50, "#f4c542", "", ""); piece(38, 50, PAPER, "r", ""); piece(38, 9, ORANGE, "b", "")
    piece(80 + s, 9 - s / 2, "#63d6a0", "b", "")
    d.t(46, 22, "{}", INK, 2); d.t(47, 64, ">_", INK, 2); d.t(94, 62, "G", INK, 2); d.tick(92 + s, 20 - s / 2, INK, .9, 4)


@pic("acode-ionic", "#8fd0f0")
def _(d, t):
    d.phone(53, 4, 54, 92, INK); d.code(62, 22, [(0, [(8, ORANGE), (18, PAPER)]), (1, [(18, "#7fb2ff")]), (1, [(10, PAPER), (8, "#f4c542")])], 4, 4)
    a0 = t * 22.5
    for q in (0, 180):
        pts = [(80 + 58 * math.cos(math.radians(a0 + q + k)), 50 + 38 * math.sin(math.radians(a0 + q + k))) for k in range(0, 120, 8)]
        d.l(pts, INK, 9); d.l(pts, PAPER, 5); x, y = pts[-1]; dx, dy = pts[-1][0] - pts[-2][0], pts[-1][1] - pts[-2][1]; n = math.hypot(dx, dy); dx, dy = dx / n, dy / n
        d.p([(x + dx * 14, y + dy * 14), (x - dy * 11, y + dx * 11), (x + dy * 11, y - dx * 11)], PAPER, 3)
    d.b(62, 46, 36, 30, ORANGE, 0, INK, 3); d.p([(83, 48), (70, 63), (79, 63), (75, 75), (91, 59), (82, 59)], PAPER)


@pic("mond", "#f0e9da")
def _(d, t):
    d.c(118, 44, 32, INK); d.c(130 - t, 37, 28, "#f0e9da")
    d.t(12, 20, "FRI", INK, 4); d.r(12, 62, 56, 4, ORANGE); d.t(12, 72, "01 JAN", INK, 2)
    for i, (x, y) in enumerate(((130, 34), (146, 52), (148, 18))): d.star(x, y, 6 if i != t % 3 else 9, ORANGE)
    d.p([(70, 100), (110, 82), (160, 92), (160, 100)], INK)


@pic("vvvebjs-plus", "#e8ddff")
def _(d, t):
    d.window(50, 8, 100, 82, PAPER); d.r(58, 24, 84, 20, "#7c5cd6"); d.r(64, 30, 36, 4, PAPER); d.r(64, 37, 22, 3, PAPER)
    for i in range(3): d.b(58 + i * 29, 50, 26, 32, "#e8ddff" if i == 1 else PAPER, 2, INK if i != 1 or t == 3 else "#b6a6dd")
    for i in (0, 2): d.c(71 + i * 29, 62, 6, "#58b36a"); d.r(64 + i * 29, 72, 14, 3, INK)
    for i in range(3): d.b(8, 14 + i * 26, 30, 21, PAPER, 2); d.r(16, 22 + i * 26, 14, 5, INK if i != 1 else "#b6a6dd")
    q = [0, .4, .8, 1][t]; x, y = 10 + q * 77, 38 + q * 12; d.b(x, y, 26, 32 if t > 1 else 22, ORANGE, 3); d.r(x + 11, y + 6, 4, 12, PAPER); d.r(x + 7, y + 10, 12, 4, PAPER); d.cursor(x + 17, y + 16)


@pic("spck-editor", "#3b3a36")
def _(d, t):
    d.b(10, 10, 140, 80, INK, 3, PAPER); d.r(10, 10, 34, 80, PAPER)
    for i in range(5): d.r(16, 20 + i * 12, 20 if i != t else 24, 5, INK if i != t else ORANGE)
    d.code(54, 20, [(0, [(20, ORANGE), (30, PAPER)]), (1, [(16, "#7fb2ff"), (26, "#f4c542")]), (2, [(40, PAPER)]), (2, [(18, "#63d6a0"), (20, PAPER)]), (1, [(30, "#7fb2ff")]), (0, [(14, ORANGE)])], 6, 6)
    if t % 2: d.r(76, 78, 4, 9, PAPER)


@pic("comic-downloader", "#f7d154")
def _(d, t):
    d.b(12, 6, 78, 88, PAPER, 3); d.b(18, 12, 30, 34, "#7cc4e8", 2); d.b(52, 12, 32, 34, ORANGE, 2); d.b(18, 50, 66, 38, "#f7a6c4", 2)
    d.c(33, 34, 8, INK); d.r(24, 40, 18, 4, INK); d.b(20, 15, 18, 9, PAPER, 1)
    d.star(68, 29, 14, "#f7d154", 2, -90 + t * 9)
    n = 9; d.p([(51 + (28 if i % 2 == 0 else 17) * math.cos(i * math.pi / n), 69 + (17 if i % 2 == 0 else 10) * math.sin(i * math.pi / n)) for i in range(2 * n)], PAPER, 2); d.t(36, 62, "POW", INK, 2)
    y = [0, 3, 6, 3][t]; d.p([(116, 18 + y), (134, 18 + y), (134, 40 + y), (146, 40 + y), (125, 62 + y), (104, 40 + y), (116, 40 + y)], ORANGE, 4); d.l([(102, 72), (102, 88), (148, 88), (148, 72)], INK, 6)


@pic("whatsapp", "#4fb783")
def _(d, t):
    d.b(10, 10, 92, 38, PAPER, 3, INK, 8); d.p([(20, 45), (38, 45), (16, 58)], PAPER); d.l([(19, 47), (16, 58), (38, 47)], INK, 3); d.r(22, 21, 56, 5, INK); d.r(22, 32, 36, 5, INK)
    if t: 
        d.b(54, 52, 96, 40, INK, 3, INK, 8); d.p([(122, 88), (140, 88), (146, 99)], INK)
        d.l([(76, 60), (66, 71), (76, 82)], ORANGE, 5); d.l([(128, 60), (138, 71), (128, 82)], ORANGE, 5)
        for i in range(3): d.r(88 + i * 11, 68 if i != t - 1 else 64, 6, 6, PAPER)


@pic("thraize-bot", "#f2d7b0")
def _(d, t):
    y = [0, -2, 0, 2][t]; d.robot(24, 30 + y, 3, INK, PAPER, ORANGE); d.r(40, 76 + y, 28, 24, INK); d.r(44, 80 + y, 20, 20, ORANGE)
    d.b(94, 12, 58, 32, "#4fb783" if t < 2 else PAPER, 3, INK, 7); d.p([(98, 40), (110, 40), (92, 52)], "#4fb783" if t < 2 else PAPER); d.l([(98, 43), (92, 52), (110, 43)], INK, 3)
    d.t(102, 22, "ping" if t < 2 else "pong", INK, 2)
    d.c([128, 104, 104, 128][t], [66, 58, 78, 70][t], 6, PAPER, 3); d.c(138, 78, 13, ORANGE, 3); d.b(134, 88, 7, 14, INK, 0)


@pic("vsmobile", "#1f6fb8")
def _(d, t):
    d.b(8, 14, 144, 74, INK, 0, INK, 10); d.b(16, 19, 128, 64, "#2b2a33", 0); d.r(16, 19, 10, 64, "#3f3d4a")
    for i in range(4): d.r(18, 24 + i * 13, 6, 6, PAPER if i == t else "#8b8578")
    d.r(28, 19, 30, 64, "#35333f")
    for i in range(5): d.r(32, 26 + i * 10, 20 if i % 2 else 15, 4, ORANGE if i == 1 else PAPER)
    d.r(60, 19, 36, 8, "#1f6fb8"); d.code(64, 32, [(0, [(12, ORANGE), (26, PAPER)]), (1, [(20, "#7cc4e8"), (16, "#f4c542")]), (2, [(36, PAPER)]), (1, [(14, "#63d6a0"), (20, PAPER)]), (0, [(10, ORANGE)])], 5, 4)
    d.r(16, 77, 128, 6, ORANGE); 
    if t % 2: d.r(80, 68, 3, 6, PAPER)


@pic("cultbeauty-scraper", "#f7c6d5")
def _(d, t):
    d.b(20, 44, 30, 46, INK, 0); d.b(25, 30, 20, 18, "#f4c542", 2); d.p([(27, 30), (43, 30), (43, 14), (27, 22)], ORANGE, 2); d.r(20, 52, 30, 3, "#f4c542")
    d.b(104, 50, 44, 40, PAPER, 3, INK, 5); d.b(101, 40, 50, 14, ORANGE, 3); d.r(114, 66, 24, 4, INK); d.r(114, 74, 16, 4, INK)
    y = [20, 28, 36, 28][t] + 10; d.r(76, 0, 2, y - 8, INK)
    for s in (-1, 1):
        for k, a in enumerate((-10, -3, 4, 11)): d.l([(77, y), (77 + s * 14, y + a - 5), (77 + s * 21, y + a + 6)], INK, 2)
    d.c(77, y + 3, 11, INK); d.c(77, y - 8, 6, INK); d.r(73, y - 10, 3, 3, PAPER); d.r(79, y - 10, 3, 3, PAPER); d.r(73, y + 2, 8, 2, ORANGE); d.r(73, y + 6, 8, 2, ORANGE)


@pic("portfolio", "#a9a290")
def _(d, t):
    d.b(28, 6, 104, 72, "#e6dcc3", 3, INK, 6); d.b(38, 14, 84, 52, INK, 0, INK, 5); d.b(56, 78, 48, 8, "#e6dcc3", 3); d.b(42, 84, 76, 12, "#e6dcc3", 3)
    d.t(46, 24, "HELLO", "#63d6a0", 2); d.r(46, 44, 40, 3, "#63d6a0"); d.r(46, 51, 28, 3, "#63d6a0")
    if t % 2 == 0: d.r(78, 49, 6, 8, "#63d6a0")
    for yy in range(14, 66, 3): d.r(38, yy, 84, 1, "#1d2a22" if yy % 2 else INK)
    d.c(122, 71, 2, ORANGE); d.l([(0, 0), (26, 30)], PAPER, 1); d.l([(0, 20), (30, 0)], PAPER, 1); d.l([(0, 10), (12, 13), (16, 0)], PAPER, 1); d.l([(0, 26), (24, 27), (28, 0)], PAPER, 1)


@pic("macland", "#16324f")
def _(d, t):
    for x, y in ((12, 10), (60, 6), (150, 14), (148, 84), (70, 92), (10, 88)): d.r(x, y, 2, 2, PAPER)
    N = [(24, 22), (14, 46), (36, 46), (26, 70), (46, 70)]
    for a, b in ((0, 1), (0, 2), (2, 3), (2, 4)): d.l([N[a], N[b]], PAPER, 2)
    for i, (x, y) in enumerate(N): d.b(x - 7, y - 6, 15, 12, ORANGE if i <= t else PAPER, 2)
    for i in range(3): d.r(56 + i * 6 + t, 48, 4, 4, ORANGE)
    d.b(80, 14, 70, 66, "#a9d3f2", 3, PAPER, 7); d.r(80 + 7, 22, 20, 5, INK)
    for i in range(4):
        y = 33 + i * 11; d.b(87, y, 8, 8, ORANGE if i <= t else PAPER, 2); d.r(100, y + 2, [38, 28, 34, 22][i], 4, INK if i <= t else "#6d96b5")
    d.r(100, 86, 30, 4, PAPER)


@pic("hoot", "#5a6ec4")
def _(d, t):
    d.p([(44, 34), (40, 4), (68, 20)], INK); d.p([(116, 34), (120, 4), (92, 20)], INK); d.e(80, 58, 46, 46, INK); d.e(80, 60, 41, 41, "#7f92e6")
    for x in (60, 100):
        d.c(x, 48, 20, PAPER, 3)
        if t == 3: d.r(x - 14, 46, 28, 4, INK)
        else: d.c(x + [0, 0, 4][t], 48, 11, ORANGE, 0); d.c(x + [0, 0, 4][t], 48, 7, INK); d.r(x + 1 + [0, 0, 4][t], 43, 4, 4, PAPER)
    d.p([(72, 60), (88, 60), (80, 74)], "#f4c542", 2)
    for i in range(3): d.l([(64 + i * 16 - 5, 84), (64 + i * 16, 89), (64 + i * 16 + 5, 84)], INK, 2)
    x = [150, 140, 128, 128][t]; d.b(x - 4, 70, 30, 26, PAPER, 3); d.r(x - 1, 84, 24, 9, "#58b36a"); d.c(x + 14, 79, 3, ORANGE)


@pic("openhub", "#f4ead2")
def _(d, t):
    d.b(8, 8, 104, 84, PAPER, 3, INK, 0, 0)
    for i in range(7):
        y = 15 + i * 11; hot = 2 <= i <= 4
        if hot: d.r(11, y - 2, 98, 11, "#cfe0ff")
        d.r(15, y + 1, 6, 4, "#2a63c8" if hot else "#9a927f"); d.r(28 + (i % 3) * 6, y + 1, [44, 30, 50, 38][i % 4], 4, INK); d.r(28 + (i % 3) * 6 + [44, 30, 50, 38][i % 4] + 3, y + 1, 12, 4, ORANGE)
    d.b(78, 44, 74, 40, "#2a63c8", 3, INK, 7, 0); d.p([(86, 46), (98, 46), (80, 34)], "#2a63c8"); d.l([(86, 46), (80, 34), (98, 46)], INK, 3)
    d.r(98, 54, 42, 5, PAPER); d.r(98, 64, 28, 5, PAPER); d.c(90, 60, 6, "#f4c542"); k = 3 if t % 2 == 0 else 4; d.heart(138 - k, 72 - k, k, ORANGE)


@pic("transferly", "#cdd8f7")
def _(d, t):
    for x in (6, 94): d.window(x, 18, 60, 66, PAPER, INK, 3)
    for i in range(3):
        for x in (12, 100): d.b(x + i * 17, 62, 14, 15, "#2a63c8" if x == 12 or i < t else PAPER, 2); 
    q = [0, .33, .67, 1][t]; x = 24 + q * 88; y = 32 - math.sin(q * math.pi) * 26
    d.p([(x, y), (x + 15, y), (x + 24, y + 9), (x + 24, y + 28), (x, y + 28)], ORANGE, 3); d.p([(x + 15, y), (x + 15, y + 9), (x + 24, y + 9)], PAPER, 2); d.r(x + 5, y + 14, 13, 3, INK); d.r(x + 5, y + 20, 9, 3, INK)


@pic("whot-arena", "#e9efdc")
def _(d, t):
    R = "#8a2433"
    def card(cx, cy, a, shape):
        ca, sa = math.cos(a), math.sin(a); m = lambda q: [(cx + x * ca - y * sa, cy + x * sa + y * ca) for x, y in q]
        d.p(m([(-23, -32), (27, -32), (27, 38), (-23, 38)]), INK); d.p(m([(-24, -34), (24, -34), (24, 34), (-24, 34)]), PAPER, 3)
        if shape == "o": d.c(cx, cy, 13, R)
        if shape == "t": d.p(m([(0, -15), (15, 12), (-15, 12)]), R)
        if shape == "s": d.star(cx, cy, 17, R, 0, -90 + math.degrees(a))
        for s in (-1, 1): x, y = m([(s * 17, s * 27)])[0]; d.c(x, y, 2, R)
    card(42, 56, -.32, "o"); card(118, 56, .32, "t"); card(80, 50 - [0, 4, 7, 4][t], 0, "s")


@pic("phone-unlock", "#f0b49a")
def _(d, t):
    op = t >= 2
    d.b(8, 16, 92, 58, "#2b2a33", 4); d.b(2, 74, 104, 9, PAPER, 3)
    if op: d.r(12, 20, 84, 50, "#58b36a")
    x, y = 42, 42; d.l([(x + 4, y + 4 - 4 * op), (x + 4, y - 8 - 4 * op), (x + 12, y - 14 - 4 * op), (x + 20, y - 8 - 4 * op), (x + 20, y + (4 if not op else -4))], PAPER, 5); d.b(x - 2, y, 28, 22, "#f4c542" if op else ORANGE, 2); d.r(x + 10, y + 7, 4, 8, INK)
    d.phone(112, 20, 42, 74, PAPER)
    for a, b in (((121, 36), (121, 44)), ((121, 36), (128, 36)), ((145, 36), (145, 44)), ((138, 36), (145, 36)), ((121, 62), (121, 54)), ((121, 62), (128, 62)), ((145, 62), (145, 54)), ((138, 62), (145, 62))): d.l([a, b], INK, 3)
    d.r(128, 44, 3, 5, INK); d.r(136, 44, 3, 5, INK); d.l([(128, 54), (133, 57), (138, 54)], INK if not op else ORANGE, 3)
    for i in range(3): d.c(106 - i * 5, 8 + i, 2, INK if i <= t else PAPER)


@pic("satchel", "#3b3350")
def _(d, t):
    d.b(14, 12, 132, 82, PAPER, 3, INK, 4); d.b(56, 4, 48, 15, ORANGE, 3); d.r(74, 8, 12, 4, INK)
    for i, c in enumerate(("#f2a65a", "#7f92e6", "#58b36a")):
        x = 20 + i * 42; d.r(x, 24, 36, 5, c)
        for j in range(4):
            if i == 1 and j == 0:
                y = [6, 18, 33, 33][t]; 
                if t < 2: continue
            y = 33 + j * 15; d.b(x, y, 36, 12, c if j == 0 else "#efe4c8", 2); d.r(x + 5, y + 4, [22, 14, 18, 10][(i + j) % 4], 4, INK)
    if t < 2: d.b(62, 20 + t * 8, 36, 12, "#7f92e6", 2); d.r(67, 24 + t * 8, 18, 4, INK)


@pic("edgepad", "#8c7bd8")
def _(d, t):
    d.b(14, 10, 116, 80, INK, 0, INK, 8); d.b(18, 14, 108, 72, "#2b2540", 0, INK, 6)
    h = [18, 32, 46, 32][t]; d.b(108, 20, 13, 60, "#57508a", 0, INK, 5); d.b(108, 80 - h, 13, h, PAPER, 0, INK, 5)
    for i in range(3): d.b(28 + i * 24, 22, 17, 14, ORANGE if i == 1 else "#57508a", 0, INK, 3)
    d.l([(44 + 18 * math.cos(a / 10), 62 + 15 * math.sin(a / 10)) for a in range(-15, [20, 34, 46, 46][t])], ORANGE, 4)
    y = 80 - h; d.b(112, y + 2, 20, 46, "#f2c9a4", 3, INK, 9); d.r(117, y + 6, 10, 8, PAPER); d.b(106, y + 34, 52, 60, "#f2c9a4", 3, INK, 12); d.r(115, y + 36, 14, 12, "#f2c9a4")


QR = ["1111111010111111", "1000001001100000", "1011101011101110", "1011101010101110", "1011101001101110", "1000001011100000", "1111111010111111", "0000000011000101", "1101101101011010", "0110010110111001", "1011101001101110", "0000000010110101", "1111111011001011", "1000001001101110", "1011101010110011", "1111111011011101"]
@pic("passkey-qr", "#4aa3a0")
def _(d, t):
    d.b(10, 6, 88, 88, PAPER, 3)
    for j, row in enumerate(QR):
        for i, ch in enumerate(row):
            if ch == "1": d.r(14 + i * 5, 10 + j * 5, 5, 5, INK)
    d.r(6, 14 + t * 22, 96, 4, ORANGE)
    d.phone(106, 12, 46, 82, PAPER); d.c(129, 42, 10, ORANGE, 3); d.c(129, 42, 3, PAPER); d.b(126, 50, 7, 28, ORANGE, 2); d.b(131, 62, 8, 6, ORANGE, 2); d.b(131, 71, 8, 6, ORANGE, 2)


@pic("cashflow", "#17351f")
def _(d, t):
    pts = [(6, 84), (26, 74), (40, 80), (60, 56), (76, 64), (98, 38), (114, 46), (152, 14)]
    n = [5, 6, 7, 8][t]; d.p(pts[:n] + [(pts[n - 1][0], 100), (6, 100)], "#2c6a3c"); d.l(pts[:n], "#c9f24d", 5); d.c(*pts[n - 1], 6, PAPER, 2)
    y = [0, -2, -4, -2][t]; d.c(44, 34 + y, 27, "#a9791f"); d.c(42, 31 + y, 27, "#f4c542", 3); d.c(42, 31 + y, 20, "#f4c542", 2, "#a9791f")
    d.l([(35, 42 + y), (35, 20 + y), (49, 42 + y), (49, 20 + y)], INK, 4); d.r(29, 28 + y, 26, 2, INK); d.r(29, 33 + y, 26, 2, INK)


if __name__ == "__main__":
    out = os.path.join(os.path.dirname(__file__), "..", "..", "public", "previews"); os.makedirs(out, exist_ok=True); total = 0
    only = sys.argv[1:]
    for slug, (ground, fn) in P.items():
        if only and slug not in only: continue
        strip = Image.new("RGB", (W * FRAMES, H))
        for t in range(FRAMES):
            d = Pic(ground); fn(d, t); strip.paste(d.im, (t * W, 0))
        im = strip.quantize(32, dither=Image.NONE); f = os.path.join(out, slug + ".png"); im.save(f, optimize=True); total += os.path.getsize(f)
    print(len(P), "pictures", total // 1024, "KB")
