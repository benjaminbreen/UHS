"""Roman buildings and the Persian courtyard house, built from the library.

    .venv/bin/python scripts/art/front_roman.py artifacts/front-roman.png

Walls, roofs, openings and columns come from front_materials, front_openings,
front_parts, front_eave and front_house; what is drawn here is how they are
put together and what only these buildings have: the goods in a shop, the
atrium and the Persian court.

A courtyard house is drawn as Stardew stacks depth: the street range at the
bottom, its roof above it; then the court seen from above, its far range
standing square to us with its own roof; the side ranges as gabled roofs
running back, their ridges up the screen. Scale is about 20px to the metre.
"""
from pathlib import Path
import math
import sys
import types

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))

from art import front_materials as fm  # noqa: E402
from art.front_materials import C, RAMPS, ramp, mix, h2  # noqa: E402
from art import front_openings as op  # noqa: E402
from art import front_parts as fp  # noqa: E402
from art.front_eave import EaveHouse, antefix  # noqa: E402
from art.front_house import GableHouse  # noqa: E402
from art.front_kit import finish, consolidate  # noqa: E402
from art import front_solid as so  # noqa: E402
from art import front_props as pr  # noqa: E402
from art import front_goods as fg  # noqa: E402
from art.front_persian import persian  # noqa: E402

TRAV = RAMPS['travertine']
MARBLE = RAMPS['marble']
RED = RAMPS['pompeian-red']
OCHRE = RAMPS['plaster-ochre']
TILE = RAMPS['tegula']
BRICK = RAMPS['roman-brick']
OAK = RAMPS['oak']
BRONZE = ramp(72, 0.09, lift=-0.16)
GILT = ramp(85, 0.13, lift=-0.02)
WATER = ramp(222, 0.08, lift=-0.08)
LAVA = ramp(260, 0.015, lift=-0.3)
SIGNINUM = ramp(30, 0.07, lift=-0.04)
SIGNINUM_PALE = ramp(58, 0.055, lift=0.0)
BLACK = ramp(20, 0.03, lift=-0.36)
CLOTH = [ramp(25, 0.13, lift=-0.1), ramp(80, 0.12), ramp(255, 0.08, lift=-0.14)]
DARK = (40, 30, 70, 255)
VOID = (38, 28, 36, 255)
# Brick faces sit a step duller than the roof tiles, so roof and wall part.
WALLBRICK = ramp(54, 0.075, lift=-0.02)
BRICKBED = ramp(48, 0.08, lift=-0.055)
PENTELIC = ramp(82, 0.022, lift=0.05)
DOOR = ramp(44, 0.08, lift=-0.17)
DADO = {'pompeian-red': RED, 'oxblood': ramp(18, 0.11, lift=-0.2), 'ochre': ramp(70, 0.11, lift=-0.1)}


def shade_rect(c, x, y, w, h, k):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            fp.shade(c, xx, yy, k)


# ------------------------------------------------------------------ goods

SHOPS = {'bakery': fg.SPECS['Roman bakery'], 'thermopolium': fg.SPECS['thermopolium'],
         'wine': fg.SPECS['wine shop'], 'cloth': fg.SPECS['draper']}


def goods(c, x, y, w, h, kind, stack=17):
    """What a shop shows in its open front; the boards take its right side.
    An oven broad for its bay is cut off by the jamb."""
    jamb = [(xx, yy, c.g(xx, yy)) for yy in range(y, y + h) for xx in range(x - 16, x)]
    fg.bay(c, x, y, w - stack, h, SHOPS[kind])
    for xx, yy, q in jamb:
        c.p(xx, yy, q)


def brickface(c, x, y, w, h):
    """Brick facing seen from across the street: one clay, its beds hinted in
    broken lines, a few clusters of paler and darker bricks."""
    c.rect(x, y, w, h, WALLBRICK[3])
    for row in range(h // 4 + 1):
        yy = y + row * 4 + 3
        for xx in range(x, x + w):
            if yy < y + h and h2((xx + row * 7) // 13, row, 611) < 0.62:
                c.p(xx, yy, BRICKBED[3])
    for k in range(max(2, w * h // 900)):
        cx, cy = x + int(h2(k, w, 613) * (w - 22)), int(h2(k, h, 614) * (h // 4 - 2))
        r, q = ((WALLBRICK, 2), (BRICKBED, 4))[k % 2]
        for dx, dy in ((0, 0), (9, 0), (4, 1), (13, 1), (0, 2))[:3 + k % 3]:
            c.rect(x + dx + cx - x, y + (cy + dy) * 4, 8, 3, r[q])


def relieving_arch(c, cx, spring, half, rise, ring=4):
    """A flush segmental arch of bricks on edge over a shop's lintel."""
    R = (half * half + rise * rise) / (2 * rise)
    oy = spring - rise + R
    for yy in range(int(spring - rise - ring) - 1, spring + 1):
        for xx in range(int(cx - half - ring) - 1, int(cx + half + ring) + 2):
            d = math.hypot(xx + 0.5 - cx, yy + 0.5 - oy)
            if R <= d < R + ring:
                a = math.atan2(yy + 0.5 - oy, xx + 0.5 - cx)
                joint = (a * R) % 5 < 1
                c.p(xx, yy, WALLBRICK[4] if joint or d < R + 1 else WALLBRICK[2])
            elif R - 2 <= d < R:
                c.p(xx, yy, WALLBRICK[4])


def light(c, cx, y, w, h, closed, leaf=0, stone=TRAV):
    """An unglazed upper window: a plain lintel, a sill, the dark room or
    its closed boards, and boarded shutters folded back when `leaf` is set."""
    x = cx - w // 2
    if closed:
        for xx in range(x, x + w):
            j = (xx - x) % (w // 2)
            c.rect(xx, y, 1, h, OAK[5 if j == w // 2 - 1 else 2 if j == 0 else 3])
        for yy in (y + 4, y + h - 5):
            c.rect(x + 1, yy, w - 2, 2, OAK[4])
    else:
        op.open_light(c, x, y, w, h)
    op.reveal(c, x, y, w, h, 2)
    if leaf and not closed:
        for sx in (x - leaf - 1, x + w + 1):
            c.rect(sx, y, leaf, h, OAK[3])
            c.rect(sx, y, leaf, 1, OAK[1]); c.rect(sx, y, 1, h, OAK[2])
            c.rect(sx + leaf - 1, y + 1, 1, h - 1, OAK[5]); c.rect(sx, y + h - 1, leaf, 1, OAK[5])
            for yy in (y + 4, y + h - 6):
                c.rect(sx + 1, yy, leaf - 2, 2, OAK[4])
        op.cast_right(c, x + w + 1 + leaf, y + 1, h - 1)
    c.rect(x - 3, y - 4, w + 6, 4, stone[2]); c.rect(x - 3, y - 4, w + 6, 1, stone[0]); c.rect(x - 3, y - 1, w + 6, 1, stone[4])
    c.rect(x - 3, y + h, w + 6, 1, stone[0]); c.rect(x - 3, y + h + 1, w + 6, 1, stone[2]); c.rect(x - 3, y + h + 2, w + 6, 1, stone[4])
    op.cast(c, x - 2, y + h + 3, w + 5, 2, 0.72)


def string_course(c, x0, x1, y):
    """A travertine band between storeys and its shadow."""
    for k, q in enumerate((0, 1, 2, 4)):
        c.rect(x0 - 2, y - 3 + k, x1 - x0 + 4, 1, TRAV[q])
    op.cast(c, x0, y + 1, x1 - x0, 3, 0.7)


def dado(c, x0, base, W, r=None, h=16):
    """The painted foot of a street front: a band of red, black or ochre
    under a pale line, splashed darker toward the kerb of lava blocks."""
    r = r or RED
    top = base - 4 - h
    for yy in range(top, base - 4):
        q = 1 if yy == top else 4 if yy >= base - 7 else 3
        for xx in range(x0, x0 + W):
            c.p(xx, yy, r[q])
    for xx in range(x0, x0 + W):
        c.p(xx, top - 1, MARBLE[1]); c.p(xx, top - 2, MARBLE[3])
    for yy in range(base - 4, base):
        for xx in range(x0, x0 + W):
            c.p(xx, yy, LAVA[2] if yy == base - 4 else LAVA[4] if (xx - x0) % 13 == 0 else LAVA[3])


def canopy(c, x0, x1, y, tone, d=9):
    """A tiled pent canopy over a row of shops, seen from above: two courses
    of tile on brackets, its lit edge toward us and its shadow on the wall."""
    fm.imbrex(c, x0 - 3, y - d, x1 - x0 + 6, d, tone, course=5)
    for xx in range(x0 - 3, x1 + 3):
        c.p(xx, y - d - 1, tone[1]); c.p(xx, y, tone[5]); c.p(xx, y + 1, tone[6])
    for xx in range(x0 + 5, x1 - 5, 22):
        for k in range(4):
            c.rect(xx, y + 2 + k, 3 - k // 2, 1, OAK[4 if k else 3])
    op.cast(c, x0 - 1, y + 2, x1 - x0 + 2, 5, 0.6)


# ------------------------------------------------------------------ the insula

class Insula(EaveHouse):
    """An Ostian apartment block: a row of shops with their mezzanine lights,
    the stair door between pilasters, travertine bands between storeys and
    windows growing smaller toward the roof. The first floor has a balcony
    or, on every other house, a tiled canopy below it. Unless the spec names a
    wall, the brick is left bare or limewashed above the shops by seed."""

    def __init__(self, spec=None):
        s = dict(W=280, storeys=None, heights=[76, 56, 50, 46], roof='imbrex', hip=True, rise=52,
                 tone='tegula', antefixes=False, stacks='none', plinth=None, wear=0.3, seed=1,
                 shops=('bakery', 'wine', 'thermopolium', 'cloth', 'wine'))
        s.setdefault('edge', 'finish')
        s.update(spec or {})
        upper = ('testaceum', 'render', 'ochre')[s['seed'] % 3]
        ground, upper = (s['storeys'][0],) * 2 if s['storeys'] else ('testaceum', upper)
        s['storeys'] = [ground] + [upper] * (len(s['heights']) - 1)
        self.canopied = s['seed'] % 2 == 1
        super().__init__(s)

    def walls(self):
        super().walls()
        c, x0, W, base = self.c, self.x0, self.W, self.base
        for (top, h, _), mat in zip(self.floors, self.s['storeys']):
            if mat == 'testaceum':
                brickface(c, x0, top, W, h)
        if self.s['storeys'][0] in ('render', 'ochre'):
            dado(c, x0, base, W, DADO[('pompeian-red', 'oxblood')[self.s['seed'] % 2]])
        else:
            fm.ashlar(c, x0, base - 7, W, 7, TRAV, 7, 26)
        for top, h, _ in self.floors[2:]:
            string_course(c, x0, x0 + W, top + h)

    def openings(self):
        c, s = self.c, self.s
        x0, W, base = self.x0, self.W, self.base
        n = max(2, round(W / 46))
        pitch = W / n
        cols = [x0 + round(pitch * (k + 0.5)) for k in range(n)]
        door_col = max(0, n // 2 - (s['seed'] % 2 if n > 3 else 0))
        self.cols, self.door_col, self.door_x, self.door_h = cols, door_col, cols[door_col], 48
        self.sills = []
        brick = s['storeys'][0] == 'testaceum'
        from itertools import cycle
        shops = cycle(s['shops'])
        for k, cx in enumerate(cols):
            if k == door_col:
                self.entrance(cx)
                continue
            tw = round(pitch) - 12
            sy = base - 48
            if brick and not self.canopied:
                relieving_arch(c, cx, sy - 6, tw // 2 + 1, 9)
            op.grille(c, cx - 6, sy - 13, 13, 7)
            c.rect(cx - 7, sy - 14, 15, 1, OAK[4])
            op.shopfront_open(c, cx - tw // 2, sy, tw, 44)
            goods(c, cx - tw // 2, sy, tw, 44, next(shops, 'wine'), 9)
        for i, (top, h, _) in enumerate(self.floors[1:], 1):
            ww, wh = ((16, 28), (14, 23), (14, 20), (12, 17))[min(3, i - 1)]
            wy = top + 12
            for k, cx in enumerate(cols):
                light(c, cx, wy, ww, wh, h2(k, i, 501 + s['seed']) < 0.3, 7 if i == 1 else 0)
                if i > 1:
                    self.sills.append((cx - ww // 2 - 3, wy + wh + 3, ww + 6))
        if self.canopied:
            canopy(c, x0, x0 + W, self.floors[0][0] + 4, self.tone)
        else:
            self.balcony(self.floors[0][0])

    def entrance(self, cx):
        c, base = self.c, self.base
        dw, dh = 24, 48
        r = WALLBRICK if self.s['storeys'][0] == 'testaceum' else TRAV
        for side in (-1, 1):
            op.raised(c, cx + side * 19 - 3, base - dh - 9, 7, dh + 9, r, 2)
        op.door_studded(c, cx - dw // 2, base - dh, dw, dh, wood=DOOR)
        top = base - dh - 13
        for k, q in enumerate((0, 1, 2, 4)):
            c.rect(cx - 24, top + k, 49, 1, TRAV[q])
        op.cast(c, cx - 22, top + 4, 45, 2, 0.7)
        for k in range(3):
            c.rect(cx - 16 - k, base + k, 32 + 2 * k, 1, TRAV[k + 1])

    def balcony(self, y):
        """A maenianum along the first floor: a travertine slab whose top we
        see, a corbel at each party wall, an open timber rail."""
        c, x0, x1 = self.c, self.x0, self.x0 + self.W
        n = len(self.cols)
        for k in range(n + 1):
            bx = round(x0 + 1 + k * (self.W - 6) / n)
            for j in range(6):
                c.rect(bx, y + 2 + j, 4 - j // 3, 1, TRAV[3]); c.p(bx, y + 2 + j, TRAV[1])
        op.cast(c, x0 - 2, y + 2, self.W + 4, 5, 0.62)
        for k, q in enumerate((0, 1, 1, 2, 3, 5)):
            c.rect(x0 - 3, y - 4 + k, x1 - x0 + 6, 1, TRAV[q])
        posts = 2 * n
        for k in range(posts + 1):
            px = round(x0 - 2 + k * (self.W + 1) / posts)
            c.rect(px, y - 18, 1, 15, DOOR[2]); c.rect(px + 1, y - 18, 1, 15, DOOR[4])
        c.rect(x0 - 3, y - 18, x1 - x0 + 6, 1, DOOR[1]); c.rect(x0 - 3, y - 17, x1 - x0 + 6, 1, DOOR[4])
        c.rect(x0 - 3, y - 11, x1 - x0 + 6, 1, DOOR[3])


class Casa(EaveHouse):
    """A small Roman house: rendered walls over a red dado, a studded door, a
    window or two with their shutters open, a hipped tile roof with
    antefixes; one storey or two."""

    def __init__(self, spec=None):
        s = dict(W=112, storeys=['render'], heights=[64], roof='imbrex', hip=False, rise=40, antefixes=True,
                 stacks='none', plinth=None, wear=0.35, seed=3, windows=('roman', 'open'), shutters='oak',
                 door='plank', dado='pompeian-red')
        s.setdefault('edge', 'finish')
        s.update(spec or {})
        s['storeys'] = (list(s['storeys']) * len(s['heights']))[:len(s['heights'])]
        super().__init__(s)

    def walls(self):
        super().walls()
        dado(self.c, self.x0, self.base, self.W, DADO[self.s['dado']])

    def openings(self):
        super().openings()
        dw, dh = 24, 46
        op.door_studded(self.c, self.door_x - dw // 2, self.base - dh, dw, dh)
        self.door_h = dh


def casa(spec=None):
    return Casa(spec).build()


def insula(spec=None):
    return Insula(spec).build()


# ------------------------------------------------------------------ the shop row

class Tabernae(EaveHouse):
    """A row of shops under a tiled roof with antefixes along its eave: one
    storey, or with rooms over the shops behind a tiled canopy. Plastered
    piers between wide openings under timber lintels and a painted dado;
    signs are hung by the game, not painted here. `frame` and `jetty` show the
    upper floor's timber frame (opus craticium, as at Herculaneum)."""

    def __init__(self, spec=None):
        s = dict(W=236, storeys=['render', 'render'], heights=[70, 46], roof='imbrex', hip=False, rise=46,
                 jetty=False, frame=False, antefixes=True, stacks='none', plinth=None, wear=0.35, seed=2,
                 shops=('bakery', 'thermopolium', 'wine'), dado='pompeian-red')
        s.setdefault('edge', 'finish')
        s.update(spec or {})
        super().__init__(s)

    def walls(self):
        super().walls()
        dado(self.c, self.x0, self.base, self.W, DADO[self.s['dado']])

    def openings(self):
        c, s = self.c, self.s
        x0, W, base = self.x0, self.W, self.base
        n = len(s['shops'])
        pitch = W / n
        cols = [x0 + round(pitch * (k + 0.5)) for k in range(n)]
        self.cols, self.door_col, self.door_x, self.door_h = cols, 0, cols[0], 44
        self.sills = []
        upper = len(self.floors) > 1
        sy = base - 50
        for k, (cx, kind) in enumerate(zip(cols, s['shops'])):
            tw = min(round(pitch) - 14, 64)
            op.shopfront_open(c, cx - tw // 2, sy, tw, 46)
            goods(c, cx - tw // 2, sy, tw, 46, kind)
            if upper:
                top = self.floors[1][0]
                ww, wh = 14, 20
                # A wide shop has two rooms over it, a narrow one a single light.
                for j, wx in enumerate((cx - 20, cx + 20) if tw >= 44 else (cx,)):
                    closed = h2(k * 2 + j, s['seed'], 503) < 0.3
                    op.FRAMES['roman'][0](c, wx - ww // 2, top + 10, ww, wh, None)
                    op.INFILLS['boards' if closed else 'open'](c, wx - ww // 2, top + 10, ww, wh, 'oak')
                    op.reveal(c, wx - ww // 2, top + 10, ww, wh, 2)
                    if not closed:
                        op.open_shutters(c, wx - ww // 2, top + 10, ww, wh, 'oak', 6)
        if upper:
            canopy(c, x0, x0 + W, self.floors[0][0] + 6, self.tone)


def tabernae(spec=None):
    return Tabernae(spec).build()


# ------------------------------------------------------------------ the domus

class DomusFront(EaveHouse):
    """The street range of an atrium house: a plastered front over a painted
    dado, shops let out either side of the fauces, whose doorway stands
    between Corinthian columns, and slit windows high in the wall."""

    def __init__(self, spec=None):
        s = dict(W=304, storeys=None, heights=[80], roof='imbrex', hip=False, rise=46, antefixes=True,
                 stacks='none', plinth=None, wear=0.3, seed=4, shops=('cloth', 'thermopolium', 'wine', 'bakery'))
        s.setdefault('edge', 'finish')
        s.update(spec or {})
        s['storeys'] = s['storeys'] or [('render', 'ochre')[s['seed'] % 2]]
        super().__init__(s)

    def walls(self):
        super().walls()
        dado(self.c, self.x0, self.base, self.W, DADO[('pompeian-red', 'oxblood')[self.s['seed'] // 2 % 2]], 20)

    def openings(self):
        c, s = self.c, self.s
        x0, W, base = self.x0, self.W, self.base
        cx = x0 + W // 2
        self.cols, self.door_col, self.door_x, self.door_h = [cx], 0, cx, 54
        self.sills = []
        top = self.floors[0][0]
        dw, dh = 28, 54
        op.door_studded(c, cx - dw // 2, base - dh - 4, dw, dh, wood=DOOR)
        for side in (-1, 1):
            fp.column(c, cx + side * 24, base - dh - 10, base - 4, TRAV, 8, 'corinthian', fluted=False)
        for k, q in enumerate((0, 1, 1, 2, 3, 2, 4)):
            c.rect(cx - 33, base - dh - 17 + k, 67, 1, TRAV[q])
        op.cast(c, cx - 31, base - dh - 10, 63, 3, 0.66)
        for k in range(3):
            c.rect(cx - 20 - k, base - 4 + k, 40 + 2 * k, 1, TRAV[k + 1])
        tw = 46
        if W >= 280:
            xs = [x0 + 12, x0 + 12 + tw + 14, x0 + W - 12 - 2 * tw - 14, x0 + W - 12 - tw]
            slits = (xs[0] + tw + 7, xs[2] + tw + 7)
        else:
            xs = [x0 + 12, x0 + W - 12 - tw]
            inner = (xs[0] + tw + cx - 34) // 2
            slits = (inner, 2 * cx - inner)
        for x, kind in zip(xs, s['shops'] if len(xs) == 4 else s['shops'][1:3]):
            op.shopfront_open(c, x, base - 52, tw, 48)
            goods(c, x, base - 52, tw, 48, kind, 13)
        for wx in slits:
            c.rect(wx - 3, top + 11, 7, 10, VOID)
            c.rect(wx - 5, top + 21, 11, 1, TRAV[0]); c.rect(wx - 5, top + 22, 11, 1, TRAV[3])


class AtriumRange(EaveHouse):
    """The far side of the atrium, square to us: the tablinum open in the
    middle with a curtain drawn half across, a doorway either side, and red
    wall panels ruled in ochre over a black dado."""

    def __init__(self, spec):
        s = dict(storeys=['render'], heights=[52], roof='imbrex', hip=False, rise=30, antefixes=True,
                 stacks='none', plinth=None, wear=0, seed=5)
        s.setdefault('edge', 'finish')
        s.update(spec)
        super().__init__(s)

    def walls(self):
        super().walls()
        c, x0, W, base = self.c, self.x0, self.W, self.base
        top = self.floors[0][0]
        c.rect(x0, top, W, 7, OCHRE[2]); c.rect(x0, top + 6, W, 1, OCHRE[4])
        c.rect(x0, top + 7, W, base - top - 7, RED[3])
        c.rect(x0, base - 11, W, 11, BLACK[3]); c.rect(x0, base - 12, W, 1, OCHRE[2])
        cx, half = x0 + W // 2, W // 2
        n = max(1, round((half - 58) / 34))
        pw = (half - 58) / n
        for side in (-1, 1):
            for i in range(n):
                a, b = round(58 + i * pw) + 3, round(58 + (i + 1) * pw) - 4
                L = cx + a if side > 0 else cx - b
                if b - a < 14:
                    continue
                for yy in (top + 11, base - 16):
                    c.rect(L, yy, b - a, 1, OCHRE[2])
                c.rect(L, top + 11, 1, base - top - 27, OCHRE[2]); c.rect(L + b - a - 1, top + 11, 1, base - top - 26, OCHRE[2])

    def openings(self):
        c, x0, W, base = self.c, self.x0, self.W, self.base
        cx = x0 + W // 2
        self.cols, self.door_col, self.door_x, self.door_h = [cx], 0, cx, 44
        self.sills = []
        tw, th = 48, 42
        for ax, w, h in ((cx - tw // 2, tw, th), (cx - 54, 16, 36), (cx + 38, 16, 36)):
            c.rect(ax - 2, base - h - 3, w + 4, h + 3, TRAV[2]); c.rect(ax - 2, base - h - 3, w + 4, 1, TRAV[0])
            c.rect(ax + w + 1, base - h - 2, 1, h + 2, TRAV[4])
            c.rect(ax, base - h, w, h, VOID)
        cloth = CLOTH[1]
        for yy in range(base - th, base - 2):
            for xx in range(17 - (yy - base + th) // 8):
                c.p(cx - tw // 2 + xx, yy, cloth[6 if yy < base - th + 3 else (3, 4, 4, 5)[xx % 4]])


def domus(spec=None, info=None, front=DomusFront, rear=AtriumRange):
    """An atrium house under one hipped roof that frames the atrium like a
    mitred picture frame; through the opening, the far range's face with the
    tablinum, and the atrium floor with the impluvium."""
    s = {"floor": 40, "back": 26, **(spec or {})}
    s.setdefault('wing', round(s.get('W', 304) * 0.19))
    F = front(s)
    fim = F.build()
    wing = s['wing']
    B = rear(dict(W=F.W - 2 * wing))
    bim = B.build()
    face = B.base - B.eave
    hole = face + s['floor']
    frame_top = F.eave - F.rise - hole - s['back']
    off = max(0, 8 - frame_top)
    c = C(fim.width, fim.height + off)
    c.im.alpha_composite(fim, (0, off))
    c.px = c.im.load()
    x0, x1 = F.x0 - F.over, F.x0 + F.W + F.over
    y0, y1 = off + frame_top, off + F.eave + 2
    ox0, ox1 = F.x0 + wing, F.x0 + F.W - wing
    oy0 = y0 + s['back']
    oy1 = oy0 + hole
    for yy in range(max(0, y0 - 12), y1 - 1):
        for xx in range(max(0, x0 - 3), min(c.w, x1 + 3)):
            c.px[xx, yy] = (0, 0, 0, 0)
    crop = bim.crop((B.x0, B.eave, B.x0 + B.W, B.base))
    c.im.alpha_composite(crop, (ox0, oy0))
    c.px = c.im.load()
    s.get("court_fn", atrium_floor)(c, ox0, ox1, oy0 + face, oy1)
    hipped_frame(c, x0, x1, y0, y1, ox0, ox1, oy0, oy1, F.tone, matte=s.get("matte",False))
    if info is not None:
        info.update(x0=F.x0, W=F.W, base=F.base + off, door_x=F.door_x, door_h=F.door_h)
    finish(c)
    # a composite of three ranges gathers strays where they meet
    consolidate(c, rare=6)
    return c.im


def _tile(x, y, r, col=11, course=10, shift=0, matte=False):
    """One pixel of Roman tile in a plane whose courses run across x and lap
    down y: fm.imbrex's lit ribs over flat pans, a step up or down its ramp
    by the way the plane faces."""
    warm, dark = ramp(50, 0.13, lift=0.02), ramp(30, 0.12, lift=-0.08)
    lx, lap = x % col, y % course == 0
    k = h2(x // col, y // course, 401)
    rr = r if k < 0.92 else warm if k < 0.97 else dark
    q = (1, 2, 5)[lx] if lx < 3 else 3
    return rr[max(2 if matte else 1, min(7, q + lap + shift))]


def hipped_frame(c, x0, x1, y0, y1, ox0, ox1, oy0, oy1, r, matte=False):
    """A hipped roof round an open court, mitred like a picture frame: four
    planes meeting along hips that run from each outer corner to the court's
    corner. Each plane's tiles run down its own slope: toward us on the
    front, away on the back, sideways on the sides; each plane is a step up
    or down its ramp by the way it faces;
    the hips carry ridge tiles; the court is ringed by a ridge with an eave
    and antefixes on its far side, and shaded inside."""
    cap = [mix(q, (120, 40, 30, 255), 0.12) for q in r]
    lit = (255, 238, 205, 255)
    for y in range(y0, y1):
        for x in range(x0, x1):
            if ox0 <= x < ox1 and oy0 <= y < oy1:
                continue
            d = {'L': (x - x0) / max(1, ox0 - x0), 'R': (x1 - 1 - x) / max(1, x1 - ox1),
                 'T': (y - y0) / max(1, oy0 - y0), 'B': (y1 - 1 - y) / max(1, y1 - oy1)}
            order = sorted(d, key=d.get)
            plane = order[0]
            shift = {'B': 0, 'T': 1, 'L': 0, 'R': 1}[plane]
            if plane == 'B':
                col = _tile(x, y, r, shift=shift,matte=matte)
            elif plane == 'T':
                col = _tile(x, -y, r, shift=shift,matte=matte)
            elif plane == 'L':
                # tiles run sideways down to the left eave, each barrel lit
                # along its upper edge
                col = _tile(y, -x, r, col=10, course=16, shift=shift, matte=matte)
            else:
                col = _tile(y, x, r, col=10, course=16, shift=shift, matte=matte)
            if d[order[1]] - d[plane] < 0.045 and d[plane] < 0.97:
                col = cap[1] if plane in 'LB' else cap[4]
            c.p(x, y, col)
    for x in range(ox0 - 3, ox1 + 3):
        c.p(x, oy0 - 3, cap[3]); c.p(x, oy0 - 2, cap[1]); c.p(x, oy0 - 1, cap[4])
        c.p(x, oy1, cap[2]); c.p(x, oy1 + 1, cap[1]); c.p(x, oy1 + 2, cap[4])
    for y in range(oy0 - 3, oy1 + 3):
        c.p(ox0 - 3, y, cap[1]); c.p(ox0 - 2, y, cap[2]); c.p(ox0 - 1, y, cap[5])
        c.p(ox1, y, cap[3]); c.p(ox1 + 1, y, cap[2]); c.p(ox1 + 2, y, cap[4])
    for x in range(ox0 + 2, ox1 - 2, 9):
        antefix(c, x + 2, oy0 + 4, r)
    for k in range(6):
        for x in range(ox0, ox1):
            fp.shade(c, x, oy0 + k, 0.42 * (1 - k / 6))
        for y in range(oy0, oy1):
            fp.shade(c, ox0 + k, y, 0.42 * (1 - k / 6))
    for x in range(x0, x1):
        c.p(x, y1 - 1, r[4]); c.p(x, y1, r[6])
    for x in range(x0 + 2, x1 - 2, 11):
        antefix(c, x + 2, y1 + 1, r)
    op.cast(c, x0 + 3, y1 + 1, x1 - x0 - 6, 5, 0.6)


def atrium_floor(c, L, R, y0, y1):
    """The atrium floor from above: opus signinum with sparse white tesserae,
    the impluvium sunk in its marble kerb, the marble table before the
    tablinum, a well-head over the cistern beside the pool."""
    c.rect(L, y0, R - L, y1 - y0, SIGNINUM[3])
    for row, yy in enumerate(range(y0 + 6, y1 - 2, 6)):
        for xx in range(L + 5 + row % 2 * 5, R - 2, 10):
            c.p(xx, yy, SIGNINUM[1])
    cx = (L + R) // 2
    pw = (R - L) * 2 // 5
    pr.pool(c, cx - pw // 2, y1 - 4, pw, (y1 - y0 - 19) * 2, kerb=PENTELIC, water=WATER, depth=4)
    so.box(c, cx - 11, y0 + 8, 22, 4, 6, PENTELIC)
    pr.well(c, cx + pw // 2 + 14, y1 - 10, PENTELIC, R=5)
    shade_rect(c, L, y0, R - L, 3, 0.25)


# ------------------------------------------------------------------ the temple

TEMPLES = {
    # A Corinthian temple of the Principate, marble over a concrete core.
    'corinthian': dict(order='corinthian', stone='marble', podium=28, col_h=80, span=30, d=12, over=6, frieze='swags',
                       base='podium'),
    'ionic': dict(order='ionic', stone='marble', podium=24, col_h=74, span=30, d=12, over=6, frieze='swags',
                  base='podium'),
    # The Tuscan temple of Republican Italy: squat stuccoed columns set wide,
    # deep eaves, the gable and roof dressed in painted terracotta.
    'tuscan': dict(order='tuscan', stone='stucco', podium=22, col_h=58, span=36, d=14, over=14, frieze='terracotta',
                   base='podium'),
    # The Greek Doric temple on its three-stepped base, a triglyph frieze.
    'doric': dict(order='doric', stone='marble', podium=12, col_h=70, span=28, d=14, over=6, frieze='triglyph',
                  base='crepidoma'),
}
STONES = {'marble': PENTELIC, 'stucco': ramp(80, 0.035, lift=0.04)}
# The cella wall in the porch's shade: stone, or the red plaster of old Italy.
CELLA = {'marble': RAMPS['sandstone'], 'stucco': ramp(30, 0.1, lift=-0.06)}
GABLE_BLUE = ramp(245, 0.06, lift=-0.08)


def column_line(cx, n, span, d):
    """Column axes centred on cx, the middle pair drawn apart so the door
    shows between them, as Vitruvius advises."""
    extra = 10 if n % 2 == 0 and n >= 4 else 0
    side = ((n - 1) * span - (span + extra)) / (n - 2) if extra else span
    xs = [0]
    for i in range(n - 1):
        xs.append(xs[-1] + (span + extra if extra and i == n // 2 - 1 else side))
    return [round(cx - xs[-1] / 2 + x) for x in xs]


def open_door(c, cx, y, w, h, stone):
    """A temple door standing open: the dark cella between two bronze leaves
    folded in, under a stone lintel."""
    x = cx - w // 2
    c.rect(x - 4, y - 4, w + 8, h + 4, stone[2]); c.rect(x - 4, y - 4, 1, h + 4, stone[1])
    c.rect(x + w + 3, y - 4, 1, h + 4, stone[4])
    c.rect(x, y, w, h, VOID)
    leaf = 5
    for sx, q in ((x, 4), (x + w - leaf, 3)):
        c.rect(sx, y, leaf, h, BRONZE[q])
        c.rect(sx if q == 3 else sx + leaf - 1, y, 1, h, BRONZE[2])
        for k in range(1, 4):
            c.rect(sx, y + h * k // 4, leaf, 1, BRONZE[q + 2])
    op.cast(c, x, y, w, 4, 0.55)
    c.rect(x - 6, y - 8, w + 12, 5, stone[1]); c.rect(x - 6, y - 8, w + 12, 1, stone[0]); c.rect(x - 6, y - 4, w + 12, 1, stone[4])


def gable_roof(c, apx, xe, rake, depth, r, down):
    """One slope of a roof running back from its gable: fm.imbrex's lit ribs
    over flat pans, laid along the rake, with a lap every few tiles. `down`
    steps the slope away from the sun."""
    warm, dark = ramp(50, 0.13, lift=0.02), ramp(30, 0.12, lift=-0.08)
    for x in range(min(apx, xe), max(apx, xe) + 1):
        u, yr = abs(x - apx), rake(x)
        for y in range(yr - depth, yr + 1):
            w = yr - y
            k = h2(u // 12, w // 11, 401 + down)
            rr = r if k < 0.93 else warm if k < 0.97 else dark
            rib = w % 11
            q = (5, 2, 1)[rib] if rib < 3 else 3
            if u % 12 == 11:
                q += 1
            c.p(x, y, rr[min(7, q + down)])


def swags(c, y, axes, r):
    """Garlands in low relief along a frieze, hung from a boss over each
    column."""
    for a, b in zip(axes, axes[1:]):
        for xx in range(a + 3, b - 2):
            t = (xx - a) / (b - a) * 2 - 1
            yy = y + round(3 * (1 - t * t))
            c.rect(xx, yy - 1, 1, 2, r[0]); c.p(xx, yy + 1, r[5])
    for a in axes:
        c.rect(a - 1, y - 1, 3, 3, r[1]); c.rect(a - 1, y + 2, 3, 1, r[4])


def temple(spec=None, info=None):
    """A temple on its podium or stepped base: the roof's two slopes run back
    from the raking cornice as the gable house's do; the frieze carries
    garlands, triglyphs or painted terracotta; the cella's door stands open
    in the shade of the porch. Kinds in TEMPLES; columns 4 to 8."""
    s = {**dict(columns=6, kind='corinthian', depth=74), **(spec or {})}
    k = {**TEMPLES[s['kind']], **{key: v for key, v in s.items() if key in TEMPLES['ionic']}}
    st, wall = STONES[k['stone']], CELLA[k['stone']]
    terracotta = k['frieze'] == 'terracotta'
    n, span, d = s['columns'], k['span'], k['d']
    W = (n - 1) * span + d + 24
    podium, col_h, ent = k['podium'], k['col_h'], 17
    over, slope = k['over'], 0.36
    rise = round((W / 2 + over) * slope)
    depth = s['depth']
    base = depth + rise + ent + col_h + podium + 20
    c = C(W + 2 * over + 30, base + 6)
    x0 = 15 + over
    x1, apx = x0 + W, x0 + W // 2
    pt = base - podium
    ct = pt - col_h
    et = ct - ent
    axes = column_line(apx, n, span, d)

    def rake(x):
        return round(et + 1 - (W / 2 + over - abs(x - apx)) * slope)

    gable_roof(c, apx, x0 - over, rake, depth, TILE, 0)
    gable_roof(c, apx, x1 + over, rake, depth, TILE, 1)
    GableHouse.ridge(types.SimpleNamespace(c=c), apx, rake(apx) - depth - 1, rake(apx) + 1, 'cap')
    # The cornice stands out over the tiles behind it.
    ground = GABLE_BLUE[5] if k['frieze'] == 'triglyph' else wall[4] if terracotta else st[3]
    for yy in range(rake(apx) + 4, et):
        for xx in range(x0, x1):
            if yy > rake(xx) + 4:
                c.p(xx, yy, ground)
    clipeus(c, apx, et - rise // 2 + 3, 8, TILE if terracotta else st)
    if W > 150:
        for side in (-1, 1):
            clipeus(c, apx + side * W // 6, et - rise // 3 + 3, 5, TILE if terracotta else st)
    for xx in range(x0 - over, x1 + over + 1):
        y = rake(xx)
        cornice = TILE if terracotta else st
        for kk, q in enumerate((0, 1, 1, 2, 4, 5)):
            c.p(xx, y + kk, cornice[q if xx < apx else min(7, q + 1)])
        if x0 + 2 < xx < x1 - 2:
            for kk in range(3):
                fp.shade(c, xx, y + 6 + kk, 0.36 - kk * 0.12)
    for kk, q in enumerate((0, 1, 2, 3, 5)):
        c.rect(x0 - 3, et + kk, W + 6, 1, st[q])
    for xx in range(x0 - 1, x1, 4):
        c.rect(xx, et + 3, 2, 1, st[1])
    for kk in range(5, ent):
        c.rect(x0, et + kk, W, 1, st[2 if kk < ent - 5 else (0, 1, 2, 2, 4)[kk - (ent - 5)]])
    c.rect(x0, et + 5, W, 1, st[3])
    if k['frieze'] == 'triglyph':
        for a in range(-n * 2, n * 2 + 1):
            xx = apx + a * span // 2 - 3
            if x0 < xx < x1 - 6:
                for yy in range(et + 5, et + ent - 5):
                    for j in range(7):
                        c.p(xx + j, yy, GABLE_BLUE[(3, 5, 3, 5, 3, 5, 4)[j]])
    elif terracotta:
        c.rect(x0, et + 5, W, ent - 10, wall[4])
        for xx in range(apx - (W // 24) * 12, x1 - 5, 12):
            if xx > x0 + 5:
                for j, (g, q) in enumerate(((0, 1), (1, 1), (2, 2), (2, 2), (1, 3), (0, 3))):
                    c.rect(xx - g, et + 5 + j, 2 * g + 1, 1, OCHRE[q])
    else:
        c.rect(x0, et + 5, W, ent - 10, st[3])
        swags(c, et + 7, axes, st)
    # Every shade behind the columns is a step on the wall's own ramp.
    deep = 5 if terracotta else 4
    for yy in range(ct, pt):
        q = deep + 1 if yy < ct + 7 else deep
        for xx in range(x0 + 2, x1 - 2):
            row, ly = (yy - ct) // 10, (yy - ct) % 10
            joint = not terracotta and q == deep and ly == 9 and h2((xx + row * 9) // 17, row, 71) < 0.5
            c.p(xx, yy, wall[5 if joint else q])
    dh = min(60, col_h - 14)
    dw = axes[n // 2] - axes[n // 2 - 1] - d - 10 if n % 2 == 0 else 24
    open_door(c, apx, pt - dh, dw, dh, [st[min(7, i + 2)] for i in range(8)])
    for ax in axes:
        fp.column(c, ax, ct, pt, st, d, k['order'], fluted=k['order'] == 'doric')
    if k['base'] == 'crepidoma':
        for i in range(3):
            y0, y1 = pt + i * podium // 3, pt + (i + 1) * podium // 3
            g = 4 + i * 4
            for yy in range(y0, y1):
                c.rect(x0 - g, yy, W + 2 * g, 1, st[0 if yy == y0 else 1 if yy == y0 + 1 else 4])
    else:
        fm.ashlar(c, x0 - 4, pt, W + 8, podium, TRAV, 8, 26)
        for kk, q in enumerate((0, 1, 3)):
            c.rect(x0 - 6, pt + kk, W + 12, 1, st[q])
        op.cast(c, x0 - 4, pt + 3, W + 8, 3, 0.75)
        for kk, q in enumerate((1, 2, 4)):
            c.rect(x0 - 6, base - 3 + kk, W + 12, 1, st[q])
        sw = span * (n - 2) + 6
        sx = apx - sw // 2
        steps = max(3, podium // 5)
        for i in range(steps):
            y0 = pt + 1 + i * (podium - 1) // steps
            y1 = pt + 1 + (i + 1) * (podium - 1) // steps
            for yy in range(y0, y1):
                c.rect(sx, yy, sw, 1, st[0 if yy == y0 else 1 if yy < y1 - 2 else 3 if yy == y1 - 2 else 4])
        for cx in (sx - 7, sx + sw):
            for yy in range(pt - 3, base):
                for kk in range(7):
                    c.p(cx + kk, yy, st[0] if yy < pt else st[(1, 2, 2, 2, 2, 3, 4)[kk]])
        op.cast(c, sx, pt + 1, 4, podium - 2, 0.7)
    for x, y, big in ((apx, rake(apx) - 1, True), (x0 - over + 2, rake(x0 - over) + 3, False),
                      (x1 + over - 2, rake(x1 + over) + 3, False)):
        acroterion(c, x, y, big)
    if info is not None:
        info.update(x0=x0 - 6, W=W + 12, base=base, door_x=apx, door_h=dh)
    finish(c)
    consolidate(c, rare=4)
    return c.im


def clipeus(c, cx, cy, R, r):
    """A gilded shield in a moulded ring."""
    for yy in range(cy - R, cy + R + 1):
        for xx in range(cx - R, cx + R + 1):
            t = math.hypot(xx - cx, yy - cy) / (R + 0.3)
            if t < 1:
                lit = (cx - xx) + (cy - yy) > 0
                c.p(xx, yy, r[1 if lit else 4] if t > 0.7 else GILT[3 if xx - cx + yy - cy > R * 0.45 else 2])
    c.rect(cx - 2, cy - 2, 2, 2, GILT[1])


def acroterion(c, x, foot, big):
    rows = ('..o..', '.oLo.', 'oLLLo', '.oLo.', 'ooooo') if not big else (
        '...o...', '..oLo..', '.oLLLo.', 'oLLoLLo', '.oLLLo.', '..oLo..', 'ooooooo')
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.':
                c.p(x - len(row) // 2 + i, foot - len(rows) + j, GILT[4] if ch == 'o' else GILT[1])


# ------------------------------------------------------------------ the baths

GREEN_GLASS = ramp(175, 0.045, lift=-0.14)


def lunette(c, cx, spring, w):
    """A thermal window: a half-round light in a flush brick arch, divided by
    two mullions, glazed with the greenish glass the baths could afford."""
    R = w / 2
    for yy in range(int(spring - R) - 4, spring):
        for xx in range(int(cx - R) - 4, int(cx + R) + 5):
            dx, dy = xx + 0.5 - cx, yy + 0.5 - spring
            d = math.hypot(dx, dy)
            if d < R:
                if abs(dx) < R * 0.42 + 1 and abs(dx) > R * 0.42 - 1:
                    col = TRAV[1 if dx % 2 < 1 else 3]
                elif math.hypot(dx - 2, dy - 2) > R:
                    col = GREEN_GLASS[6]
                else:
                    col = GREEN_GLASS[3 if 0 < (xx - yy) % 19 < 4 else 4]
                c.p(xx, yy, col)
            elif d < R + 4:
                joint = (math.atan2(dy, dx) * R) % 5 < 1
                c.p(xx, yy, WALLBRICK[4] if joint else WALLBRICK[2])
    for k, q in enumerate((0, 2, 4)):
        c.rect(round(cx - R) - 4, spring + k, round(2 * R) + 8, 1, TRAV[q])
    op.cast(c, round(cx - R) - 3, spring + 3, round(2 * R) + 6, 2, 0.72)


class BathHall(EaveHouse):
    """The bath's great hall, the frigidarium: tall brick walls lit by thermal
    windows under a hipped tile roof, a travertine band at the porch's height."""

    def __init__(self, spec=None):
        s = dict(W=180, storeys=['testaceum'], heights=[104], roof='imbrex', hip=True, rise=40, antefixes=True,
                 stacks='none', plinth=None, wear=0.25, seed=8)
        s.setdefault('edge', 'finish')
        s.update(spec or {})
        super().__init__(s)

    def openings(self):
        c, x0, W, base = self.c, self.x0, self.W, self.base
        top = self.floors[0][0]
        brickface(c, x0, top, W, base - top)
        n = max(1, (W - 20) // 56)
        lw = min(44, (W - 20) // n - 12)
        spring = top + 14 + lw // 2
        for i in range(n):
            lunette(c, x0 + round(W * (i + 0.5) / n), spring, lw)
        for px in (x0, x0 + W - 9):
            op.raised(c, px, top, 9, base - top, WALLBRICK, 2)
        string_course(c, x0, x0 + W, spring + 10)
        fm.ashlar(c, x0, base - 7, W, 7, TRAV, 7, 26)
        self.cols, self.door_col, self.door_x, self.door_h = [x0 + W // 2], 0, x0 + W // 2, 54
        self.sills = []


class BathWing(EaveHouse):
    """A warm room beside the hall: low brick walls over a red dado with a
    pair of tall glazed lights, set clear of the hall's end."""

    def openings(self):
        c, x0, W, base = self.c, self.x0, self.W, self.base
        top = self.floors[0][0]
        brickface(c, x0, top, W, base - top)
        dado(c, x0, base, W, RED)
        clear = W - 8
        mid = x0 + clear // 2 + (8 if self.s['side'] else 0)
        for side in (-1, 1):
            wx = mid + side * min(17, clear // 4)
            w, y, h = 14, top + 17, 24
            for yy in range(y - 7, y + h):
                for xx in range(wx - w // 2 - 3, wx + w // 2 + 3):
                    dx = xx + 0.5 - wx
                    d = math.hypot(dx, min(0, yy + 0.5 - y))
                    if d < w / 2:
                        shade = dx < -w / 2 + 2 or math.hypot(dx, min(0, yy - 1.5 - y)) >= w / 2
                        c.p(xx, yy, TRAV[2] if abs(dx) < 1 or yy == y + 8 else GREEN_GLASS[6 if shade else 4])
                    elif d < w / 2 + 3:
                        c.p(xx, yy, WALLBRICK[2])
            for k, q in enumerate((0, 2, 4)):
                c.rect(wx - 11, y + h + k, 22, 1, TRAV[q])
            op.cast(c, wx - 10, y + h + 3, 20, 2, 0.72)
        self.sills, self.cols, self.door_col = [], [mid], 0


def portico(c, cx, base, n=4, col_h=66, span=26, d=10, stone=None):
    """A columned porch with a low pediment against a hall: painted plaster
    behind the columns, the door open between the middle pair."""
    st = stone or PENTELIC
    W = (n - 1) * span + d + 14
    x0 = cx - W // 2
    ct = base - 4 - col_h
    et = ct - 12
    back = ramp(26, 0.13, lift=-0.1)
    c.rect(x0 + 2, ct, W - 4, col_h, back[4]); c.rect(x0 + 2, ct, W - 4, 7, back[5])
    c.rect(x0 + 2, base - 20, W - 4, 16, back[5]); c.rect(x0 + 2, base - 21, W - 4, 1, OCHRE[3])
    axes = column_line(cx, n, span, d)
    dw = axes[n // 2] - axes[n // 2 - 1] - d - 8
    open_door(c, cx, base - 47, dw, 43, [st[min(7, i + 1)] for i in range(8)])
    for ax in axes:
        fp.column(c, ax, ct, base - 4, st, d, 'corinthian', fluted=False)
    for k, q in enumerate((0, 1, 2, 4, 2, 2, 2, 2, 1, 2, 3, 5)):
        c.rect(x0 - 3, et + k, W + 6, 1, st[q])
    rise = W // 6
    for i in range(-W // 2 - 4, W // 2 + 5):
        y = round(et - (W / 2 + 4 - abs(i)) * rise / (W / 2 + 4))
        for yy in range(y + 4, et):
            c.p(cx + i, yy, st[4 if yy < y + 7 else 3])
        for k, q in enumerate((0, 1, 2, 4)):
            c.p(cx + i, y + k, st[q if i < 0 else min(7, q + 1)])
    for k in range(3):
        c.rect(x0 - 6 - k * 3, base - 4 + k, W + 12 + k * 6, 1, st[k + 1])
    fp.cast_right(c, x0 + W + 3, et + 2, base - 7, 5, 0.36)
    acroterion(c, cx, et - rise - 1, True)


def bath_dome(c, cx, foot, R):
    """A concrete dome on its drum, bare of ribs: a step at the
    haunch and the oculus at the crown."""
    so.lathe(c, cx, foot, [(0, R + 2), (8, R + 2), (9, R + 3), (11, R + 3)], TRAV)
    prof = [(0, R), (4, R), (4.1, R - 3)]
    H = R * 0.8
    for i in range(1, 15):
        a = i / 14 * math.pi / 2
        prof.append((4.1 + (H - 4.1) * math.sin(a), (R - 3) * math.cos(a)))
    so.lathe(c, cx, foot, prof, SIGNINUM_PALE, z0=11)
    top = foot - 11 - round(H) + 2
    so.ellipse(c, cx, top, 7, 3, TRAV[1]); so.ellipse(c, cx, top, 5, 2, VOID)


def thermae(spec=None, info=None):
    """A public bath: the tall frigidarium in the middle lit by thermal windows,
    its columned porch on the street; either side a lower wing, the warm rooms,
    each under a dome with its oculus."""
    s = {**dict(W=272), **(spec or {})}
    W = s['W']
    hw = max(120, round(W * 0.5))
    ww = (W - hw) // 2 + 8
    H = BathHall(dict(W=hw, heights=[min(140, 112 + W // 12)]))
    him = H.build()
    wings = [BathWing(dict(W=ww, storeys=['testaceum'], heights=[66], roof='imbrex', rise=22, stacks='none', plinth=None,
                           wear=0.2, edge='finish', side=i, seed=11 + i)) for i in range(2)]
    wims = [w.build() for w in wings]
    off = max(0, max(w.base for w in wings) - H.base)
    canvas_w = W + 60
    c = C(canvas_w, max(him.height, max(i.height for i in wims)) + off + 10)
    base = c.h - 6
    cx = canvas_w // 2
    for i, (w, im) in enumerate(zip(wings, wims)):
        wx = (cx - hw // 2 - ww + 8) if i == 0 else (cx + hw // 2 - 8)
        c.im.alpha_composite(im, (wx - w.x0, base - w.base))
    c.px = c.im.load()
    for i, w in enumerate(wings):
        wx = (cx - hw // 2 - ww + 8) if i == 0 else (cx + hw // 2 - 8)
        bath_dome(c, wx + ww // 2, base - w.heights[0] - 12, min(30, ww // 2 - 6))
    c.im.alpha_composite(him, (cx - hw // 2 - H.x0, base - H.base))
    c.px = c.im.load()
    portico(c, cx, base, 4 if hw < 200 else 6, col_h=52)
    if info is not None:
        info.update(x0=cx - W // 2, W=W, base=base, door_x=cx, door_h=50)
    finish(c)
    consolidate(c, rare=6)
    return c.im


# ------------------------------------------------------------------ the market stall

AWNINGS = [(ramp(25, 0.13, lift=-0.06), ramp(80, 0.04, lift=0.06)), (ramp(240, 0.08, lift=-0.06), ramp(80, 0.04, lift=0.06)),
           (ramp(60, 0.12, lift=-0.02), ramp(28, 0.1, lift=-0.1))]


def stall(spec=None, info=None):
    """A market stall: goods in two rows on a plank counter, two posts, and a
    broad-striped awning sloping toward us, its scalloped edge shading the
    counter."""
    s = {**dict(W=64, goods='loaves:quadratus', awning=0), **(spec or {})}
    W = s['W']
    c = C(W + 24, 92)
    x0, base = 12, 86
    for px in (x0 + 6, x0 + W - 8):
        c.rect(px, base - 60, 2, 36, DOOR[5])
    so.box(c, x0, base, W, 18, 16, OAK)
    for k, q in enumerate((2, 4)):
        c.rect(x0, base - 18 + k, W, 1, OAK[q])
    for yy in (base - 11, base - 5):
        c.rect(x0, yy, W, 1, OAK[5]); c.rect(x0, yy + 1, W, 1, OAK[2])
    for px in (x0 + W // 3, x0 + 2 * W // 3):
        c.rect(px, base - 16, 2, 16, OAK[4])
    # Amphorae stand too tall for a second row.
    for by in (base - 5,) if s['goods'] == 'pots:amphora' else (base - 10, base - 3):
        fg.place(c, x0 + 5, x0 + W - 4, by, 18, s['goods'])
    for px in (x0 + 1, x0 + W - 5):
        c.rect(px, base - 60, 4, 60, OAK[3]); c.rect(px, base - 60, 1, 60, OAK[1]); c.rect(px + 3, base - 60, 1, 60, OAK[5])
    a, b = AWNINGS[s['awning'] % len(AWNINGS)]
    ay0, ay1 = base - 72, base - 56
    for xx in range(x0 - 4, x0 + W + 4):
        i, lx = divmod(xx - x0 + 4, 8)
        r = a if i % 2 == 0 else b
        for yy in range(ay0, ay1):
            c.p(xx, yy, r[0 if yy == ay0 else 1 if yy < ay0 + 5 else 2])
        drop = 1 if lx in (0, 7) else 3
        for k in range(drop):
            c.p(xx, ay1 + k, r[3 if k < 2 else 4])
    op.cast(c, x0, ay1 + 3, W, 6, 0.6)
    if info is not None:
        info.update(x0=x0, W=W, base=base, door_x=x0 + W // 2, door_h=30)
    finish(c)
    consolidate(c, rare=4)
    return c.im


SHEET = [('thermae', thermae), ('stall', stall), ('casa', casa), ('domus', domus), ('insula', insula), ('tabernae', tabernae), ('temple', temple),
         ('Persian courtyard house', persian)]


def make(out):
    from art.front_review import sheet
    sheet([(label, fn()) for label, fn in SHEET], out)


if __name__ == '__main__':
    make(sys.argv[1] if len(sys.argv) > 1 else 'artifacts/front-roman.png')
