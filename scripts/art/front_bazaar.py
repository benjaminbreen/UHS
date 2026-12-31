"""Street houses of South Asia, 1850 to 1950: the bazaar the railway came to.

    .venv/bin/python scripts/art/front_bazaar.py out.png [look ...]

canara, the Malabar and Kanara coast: laterite under limewash, a shuttered
upper floor, and the red interlocking tile the Basel Mission pressed at
Mangalore from 1865, on the main roof and on a pent over the shops.
chawl, Bombay and the mill towns of the west: shops below, and above them
floors of single rooms opening on a common timber gallery.
bazaar, the plains from Lahore to Patna and the Deccan: lime plaster over thin
brick, arched shops on a raised platform, a stone eave, a flat terrace.
calcutta, Bengal: a plastered classical front with tall green louvred
shutters, an iron balcony, a balustrade.
thinnai, the Tamil and Telugu country: a raised verandah on turned pillars
where the household sits and strangers rest, under a sloping tile roof.
saracenic, the banks, halls and offices of 1875 to 1930: banded arches, a deep
stone eave, domed kiosks at the corners.
"""
from pathlib import Path
import math
import sys

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))

from art.front_materials import ramp, h2  # noqa: E402
from art import front_openings as op  # noqa: E402
from art import front_parts as fp  # noqa: E402
from art import front_solid as so  # noqa: E402
from art import front_modern as fmod  # noqa: E402
from art.front_modern import Block, cast_right, stucco, interior  # noqa: E402
from art.front_europe import brickwork, persiennes  # noqa: E402
from art.front_straits import shutter_window  # noqa: E402
from art import front_southasia as sa  # noqa: E402

LIME = ramp(88, 0.022, lift=0.05)
WASH = dict(lime=LIME, cream=ramp(86, 0.055, lift=0.03), ochre=ramp(76, 0.095, lift=-0.01),
            yellow=ramp(90, 0.09, lift=0.02), pink=ramp(24, 0.06, lift=0.02), blue=ramp(236, 0.05, lift=0.01),
            green=ramp(156, 0.045, lift=0.01), rose=ramp(32, 0.085, lift=-0.02))
WOOD = dict(teak=ramp(48, 0.07, lift=-0.17), green=ramp(158, 0.075, lift=-0.16), blue=ramp(240, 0.07, lift=-0.13),
            brown=ramp(38, 0.075, lift=-0.2), teal=ramp(190, 0.06, lift=-0.14))
TILE = ramp(35, 0.125, lift=-0.05)
OLDTILE = ramp(33, 0.09, lift=-0.11)
LATERITE = sa.LATERITE
REDBRICK = ramp(31, 0.105, lift=-0.07)
REDSTONE = sa.REDSTONE
DRESSED = ramp(30, 0.115, lift=-0.13)    # the red sandstone of a whole front
BUFF = ramp(72, 0.06, lift=0.02)
STONE = ramp(74, 0.035, lift=0.0)
TERRACE = ramp(66, 0.045, lift=-0.01)
OXIDE = ramp(28, 0.1, lift=-0.12)       # red cement floor
IRON = ramp(200, 0.02, lift=-0.26)
INDIGO, MADDER, TURMERIC = ramp(250, 0.075, lift=-0.14), ramp(24, 0.12, lift=-0.13), ramp(78, 0.11, lift=-0.07)
ROOM = fmod.ROOM


# ------------------------------------------------------------------ parts

def tiles(c, L, R, top, eave, r, seed=0, hip=0):
    """Pressed clay tiles from above: a rib to each, a shadow under each
    course. `hip` draws the ends in toward the ridge."""
    for y in range(top, eave):
        t = (y - top) / max(1, eave - top)
        base = 4 if t < 0.22 else 3 if t < 0.72 else 2
        row, ly = (y - top) // 5, (y - top) % 5
        cut = round(hip * (1 - t))
        for x in range(L + cut, R - cut):
            u = x - L + (row % 2) * 3
            k = h2(u // 6, row, seed + 71)
            q = base + (1 if k > 0.965 else -1 if k < 0.025 else 0)
            q = base + 2 if ly == 4 else q - 1 if u % 6 == 0 else q + 1 if u % 6 == 5 else q
            c.p(x, y, r[max(0, min(7, q))])
        if hip:
            c.p(L + cut, y, r[1])
            c.p(R - cut - 1, y, r[5])
    c.rect(L + hip - 1, top - 3, R - L - 2 * hip + 2, 3, r[3])
    c.rect(L + hip - 1, top - 3, R - L - 2 * hip + 2, 1, r[1])
    for x in range(L + hip + 5, R - hip, 7):
        c.rect(x, top - 2, 1, 2, r[5])
    c.rect(L, eave - 1, R - L, 1, r[1])
    c.rect(L, eave, R - L, 1, r[5])


def valance(c, x0, x1, y, w):
    """A fascia board, its lower edge cut in points."""
    c.rect(x0, y, x1 - x0, 2, w[2])
    c.rect(x0, y, x1 - x0, 1, w[1])
    for x in range(x0, x1):
        d = (x - x0) % 6
        n = 3 - abs(d - 3)
        for k in range(max(0, n)):
            c.p(x, y + 2 + k, w[3] if k < n - 1 else w[4])


def railing(c, x0, x1, y, h, w):
    """Turned balusters between two rails."""
    c.rect(x0, y, x1 - x0, h, ROOM[5])
    for x in range(x0 + 1, x1 - 1, 4):
        c.rect(x, y + 2, 2, h - 3, w[2])
        c.rect(x + 1, y + 2, 1, h - 3, w[4])
        c.rect(x, y + h // 2, 2, 1, w[1])
    for yy in (y, y + h - 2):
        c.rect(x0, yy, x1 - x0, 2, w[2])
        c.rect(x0, yy, x1 - x0, 1, w[0])


def post(c, x, top, base, w, d=3):
    c.rect(x, top, d, base - top, w[2])
    c.rect(x, top, 1, base - top, w[1])
    c.rect(x + d - 1, top, 1, base - top, w[4])


def pillar(c, x, top, base, w, stone):
    """A turned timber pillar on a stone foot, a bracket either side of its head."""
    post(c, x - 2, top + 3, base - 4, w, 5)
    for k, y in enumerate((top + 9, top + 12, base - 10)):
        c.rect(x - 3, y, 7, 2, w[1 if k != 1 else 2])
        c.rect(x - 3, y + 2, 7, 1, w[5])
    for k in range(4):
        c.rect(x - 7 + k, top + k, 15 - 2 * k, 1, w[1 if k == 0 else 3])
    op.raised(c, x - 4, base - 4, 9, 4, stone, 1)


def arch_fill(c, cx, spring, w, bottom, shape, colour):
    x0 = cx - w // 2
    for y in range(spring - w, bottom):
        for x in range(x0, x0 + w):
            if shape(x, y, x0, spring, w):
                c.p(x, y, colour(x - x0, y))


def banded(c, cx, spring, w, bottom, a, b, band, shape):
    """An arch ring of two stones laid turn about, running down as jambs."""
    X0, W = cx - w // 2 - band, w + 2 * band
    for y in range(spring - W, bottom):
        for x in range(X0, X0 + W):
            if shape(x, y, X0, spring, W) and not shape(x, y, X0 + band, spring, w):
                if y < spring:
                    k = int((math.atan2(spring - y, x + 0.5 - cx) + 0.12) / 0.32)
                else:
                    k = (y - spring) // 6
                r = a if k % 2 else b
                c.p(x, y, r[1] if x < cx and not shape(x - 1, y, X0, spring, W) else r[2])


def leaf_door(c, cx, base, w, h, paint, studs=True):
    """A double door in panels, its frame let into the wall."""
    x, y = cx - w // 2, base - h
    c.rect(x - 3, y - 3, w + 6, h + 3, paint[4])
    c.rect(x - 3, y - 3, w + 6, 1, paint[1])
    c.rect(x - 3, y - 3, 1, h + 3, paint[1])
    c.rect(x, y, w, h, paint[3])
    half = w // 2
    for lx in (x, x + half):
        for k in range(3):
            py = y + 3 + k * (h - 4) // 3
            ph = (h - 4) // 3 - 3
            c.rect(lx + 2, py, half - 4, ph, paint[2])
            c.rect(lx + 2, py, half - 4, 1, paint[4])
            c.rect(lx + 2, py + ph - 1, half - 4, 1, paint[1])
    c.rect(cx, y, 1, h, paint[6])
    if studs:
        for sx in (cx - 2, cx + 2):
            c.rect(sx, y + h // 2, 1, 2, (214, 172, 88, 255))
    op.cast(c, x, y, w, 3, 0.6)


def barred(b, x, y, w, h, frame, lit):
    """An unglazed window behind upright wooden bars."""
    c = b.c
    c.rect(x - 2, y - 2, w + 4, h + 4, frame[3])
    c.rect(x - 2, y - 2, w + 4, 1, frame[1])
    c.rect(x, y, w, h, ROOM[6])
    for xx in range(x + 1, x + w, 3):
        c.rect(xx, y, 1, h, frame[2])
    c.rect(x, y + h // 2, w, 1, frame[2])
    c.rect(x - 3, y + h + 2, w + 6, 1, frame[0])
    op.cast(c, x - 2, y + h + 3, w + 4, 2, 0.74)
    b.panes.append((x, y, w, h, 'warm', lit))


class Street(Block):
    """A row of units about `UNIT` wide, each a shop or a house door."""
    UNIT = 48

    def plan(self):
        n = max(1, round(self.W / self.UNIT))
        self.units = [(self.x0 + round(self.W * k / n), self.x0 + round(self.W * (k + 1) / n)) for k in range(n)]
        self.home = min(n - 1, int(h2(self.seed, 4, 31) * n))
        a, e = self.units[self.home]
        self.door_x, self.door_size = (a + e) // 2, (20, 42)

    def shop(self, x, y, w, h, wood, k):
        """A shop open to the street, its boards stacked against one jamb."""
        c = self.c
        interior(c, x, y, w, h, ('shelves', 'counter', 'racks')[(k + self.seed) % 3], self.seed + k)
        self.panes.append((x, y, w, h, 'shop', True))
        for i in range(3):
            c.rect(x + i * 3, y, 3, h, wood[2 if i % 2 else 3])
            c.rect(x + i * 3, y, 1, h, wood[1])
        op.cast(c, x, y, w, 4, 0.55)


# ------------------------------------------------------------------ looks

class Canara(Street):
    FLOORS = dict(row=2, tall=2, shop=2, cottage=1, hut=1, stall=1, hall=2, wide=2)
    H0, H1, PARA, HEAD = 58, 42, 0, 34
    DEPTH = dict(row=38, tall=42, wide=42, hall=44, shop=34, cottage=30, hut=26, stall=24)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        wall, wood, tile = WASH[s['wash']], WOOD[s['wood']], s['tile']
        stucco(c, x0, top, W, base - top, wall, 2, self.seed)
        if s.get('bare'):
            sa.laterite(c, x0, base - self.hs[0], W, self.hs[0])
        t0 = self.floor(0)[0]
        ceil = t0 + 16
        for k, (a, e) in enumerate(self.units):
            mid = (a + e) // 2
            if self.floors > 1:
                b = self.floor(1)[1]
                n = 3 if e - a >= 46 else 2
                for j in range(n):
                    cx = a + 5 + round((e - a - 10) * (j + 0.5) / n)
                    shutter_window(self, cx, b - 9, 9, 23, wood, wall, 'shut' if h2(cx, 1, self.seed) < 0.55 else 'open')
            if k == self.home:
                leaf_door(c, mid, base, 20, 38, wood)
                for wx in (a + 6, e - 14):
                    if abs(wx + 4 - mid) > 15:
                        barred(self, wx, base - 34, 8, 16, wood, h2(wx, 2, self.seed) < 0.6)
            else:
                self.shop(a + 5, ceil + 6, e - a - 10, base - ceil - 11, wood, k)
                op.raised(c, a + 3, base - 5, e - a - 6, 5, LATERITE, 2)
            if k:
                post(c, a - 1, ceil, base, wood)
        # The pent over the shops, on struts from the wall.
        for xx in [x0 + 2] + [a for a, _ in self.units[1:]] + [x1 - 4]:
            for i in range(9):
                c.rect(xx, ceil + 9 - i, 2, 1, wood[2])
        tiles(c, x0 - 3, x1 + 3, t0 - 2, ceil, tile, self.seed)
        valance(c, x0 - 3, x1 + 3, ceil, wood)
        op.cast(c, x0, ceil + 4, W, 6, 0.55)
        for a, e in [u for i, u in enumerate(self.units) if i != self.home]:
            self.sign(a + 7, ceil + 5, e - a - 14, 11, 'board')
        self.roof(tile, wood, wall)
        c.rect(x0, base - 1, W, 1, LATERITE[4])
        self.foot(LATERITE)

    def roof(self, tile, wood, wall):
        c, x0, x1, top = self.c, self.x0, self.x1, self.top
        back, eave = top - self.roof_depth + 6, top + 6
        tiles(c, x0 - 5, x1 + 5, back, eave, tile, self.seed + 3, hip=9)
        valance(c, x0 - 5, x1 + 5, eave, wood)
        op.cast(c, x0, eave + 4, self.W, 5, 0.52)
        if self.W < 112:
            return
        # A small gable breaks the slope, boarded and louvred to let the heat out.
        mid, half = (x0 + x1) // 2, 21
        foot, rise = eave - 3, 21
        for i in range(-half - 4, half + 5):
            up = round(rise * (1 - abs(i) / (half + 4)))
            for y in range(foot - up, foot):
                inner = abs(i) < half - 3 and y > foot - up + 4
                c.p(mid + i, y, wood[3 if (y - foot) % 3 else 5] if inner else wall[2])
            c.rect(mid + i, foot - up - 3, 1, 3, tile[1 if i < 0 else 3])
            c.p(mid + i, foot - up, wood[1 if i < 0 else 4])
        c.rect(mid - half, foot - 1, 2 * half, 1, wood[1])
        for k in range(5):
            c.rect(mid, foot - rise - 3 - k, 1, 1, wood[1 if k % 2 else 3])


class Chawl(Street):
    FLOORS = dict(row=3, tall=4, shop=3, cottage=2, hut=2, stall=2, hall=3, wide=3)
    H0, H1, PARA, HEAD = 56, 42, 0, 26
    DEPTH = dict(row=32, tall=32, wide=34, hall=34, shop=30, cottage=28, hut=24, stall=22)
    UNIT = 44

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        wall, wood, tile = WASH[s['wash']], WOOD[s['wood']], s['tile']
        stucco(c, x0, top, W, base - top, wall, 2, self.seed)
        end = 0 if W < 90 else 20
        gx, gw = x0 + 3 + end, W - 6 - 2 * end
        for i in range(1, self.floors):
            t, b = self.floor(i)
            # Rooms in the shade at the back of the gallery, a door and a window each.
            c.rect(gx, t + 3, gw, b - t - 6, wall[4])
            n = max(1, round(gw / 26))
            for k in range(n):
                rx = gx + round(gw * k / n)
                rw = gx + round(gw * (k + 1) / n) - rx
                shut = h2(k, i, self.seed + 5) < 0.4
                c.rect(rx + 3, t + 9, 9, b - t - 14, wood[3] if shut else ROOM[6])
                c.rect(rx + 2, t + 8, 11, 1, wood[1])
                if shut:
                    c.rect(rx + 7, t + 9, 1, b - t - 14, wood[5])
                if rw >= 23:
                    c.rect(rx + 15, t + 11, 7, 10, ROOM[6])
                    c.rect(rx + 14, t + 10, 9, 1, wood[1])
                    c.rect(rx + 18, t + 11, 1, 10, wood[3])
                    self.panes.append((rx + 15, t + 11, 7, 10, 'warm', h2(k, i, self.seed) < 0.55))
                if not shut:
                    self.panes.append((rx + 3, t + 9, 9, b - t - 26, 'warm', h2(k, i, self.seed + 1) < 0.5))
            op.cast(c, gx, t + 3, gw, 7, 0.5)
            railing(c, gx, gx + gw, b - 17, 13, wood)
            c.rect(gx - 2, b - 4, gw + 4, 4, wood[2])
            c.rect(gx - 2, b - 4, gw + 4, 1, wood[0])
            c.rect(gx - 2, b - 1, gw + 4, 1, wood[5])
            op.cast(c, gx - 1, b, gw + 2, 3, 0.62)
            m = max(1, round(gw / 26))
            for k in range(m + 1):
                px = min(gx + gw - 3, gx + round(gw * k / m))
                post(c, px, t + 3, b - 4, wood)
                for j in range(5):
                    c.rect(px - 4 + j, t + 4 + j, 1, 1, wood[1])
                    c.rect(px + 6 - j, t + 4 + j, 1, 1, wood[3])
            valance(c, gx, gx + gw, t + 1, wood)
            if end:
                for cx in (x0 + 2 + end // 2, x1 - 2 - end // 2):
                    shutter_window(self, cx, b - 9, 8, 24, wood, wall, 'shut' if h2(cx, i, self.seed) < 0.5 else 'open')
        t0 = self.floor(0)[0]
        c.rect(x0, t0, W, 2, wall[0])
        c.rect(x0, t0 + 2, W, 1, wall[4])
        for k, (a, e) in enumerate(self.units):
            mid = (a + e) // 2
            if k == self.home:
                # The common stair behind its passage.
                c.rect(mid - 10, base - 40, 20, 40, ROOM[6])
                for j in range(5):
                    c.rect(mid - 7 + j, base - 6 - j * 5, 15 - 2 * j, 2, STONE[4 + (j > 2)])
                c.rect(mid - 12, base - 42, 24, 2, wood[1])
                for px in (mid - 12, mid + 10):
                    post(c, px, base - 40, base, wood, 2)
                self.panes.append((mid - 10, base - 40, 20, 40, 'dim', True))
            else:
                self.shop(a + 4, t0 + 17, e - a - 8, base - t0 - 21, wood, k)
                op.raised(c, a + 2, base - 4, e - a - 4, 4, STONE, 2)
                self.sign(a + 5, t0 + 5, e - a - 10, 11, 'board')
        back, eave = top - self.roof_depth + 5, top + 4
        tiles(c, x0 - 4, x1 + 4, back, eave, tile, self.seed, hip=6)
        op.cast(c, x0, eave + 1, W, 4, 0.52)
        self.foot(STONE)


class Bazaar(Street):
    FLOORS = dict(row=2, tall=3, shop=2, cottage=1, hut=2, stall=1, hall=2, wide=2)
    H0, H1, PARA, HEAD = 60, 46, 12, 30
    DEPTH = dict(row=40, tall=42, wide=46, hall=46, shop=34, cottage=30, hut=26, stall=22)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        trim, wood = s['trim'], WOOD[s['wood']]
        shape = sa.cusped if s.get('cusped') else fp.SHAPES[s.get('shape', 'round')]
        wall = s.get('brick') or WASH[s['wash']]
        if s.get('brick'):
            brickwork(c, x0, top, W, base - top, wall, 3, self.seed)
        else:
            stucco(c, x0, top, W, base - top, wall, 2, self.seed)
        for i in range(1, self.floors):
            t, b = self.floor(i)
            for k, (a, e) in enumerate(self.units):
                w, mid = e - a, (a + e) // 2
                bay = i == 1 and w >= 44 and (k + self.seed) % 3 == 0
                if bay:
                    self.oriel(mid, b - 9, 26, trim, wood)
                    continue
                n = 2 if w >= 40 else 1
                for j in range(n):
                    cx = a + 4 + round((w - 8) * (j + 0.5) / n)
                    self.arched(cx, b - 9, 12, 25, trim, wood, shape, i)
                for px in (a + 1, e - 4):
                    post(c, px, t + 4, b - 3, trim)
            c.rect(x0, b - 3, W, 1, trim[0])
            c.rect(x0, b - 2, W, 2, trim[3])
        t0 = self.floor(0)[0]
        self.eave(t0 + 2, trim)
        for k, (a, e) in enumerate(self.units):
            w, mid = e - a, (a + e) // 2
            ow = min(w - 12, 34)
            spring = base - 26
            if k == self.home:
                sa.surround(c, mid, base - 30, 22, base, trim, 3, shape)
                sa.recess(c, mid, base - 30, 22, base, ROOM, shape)
                leaf_door(c, mid, base, 18, 30, wood)
            else:
                sa.surround(c, mid, spring, ow, base - 6, trim, 3, shape)
                interior(c, mid - ow // 2, spring - 6, ow, base - 6 - spring + 6,
                         ('shelves', 'counter', 'racks')[(k + self.seed) % 3], self.seed + k)
                arch_fill(c, mid, spring, ow, spring - 6, shape, lambda x, y: ROOM[6])
                self.panes.append((mid - ow // 2, spring - 6, ow, base - spring, 'shop', True))
                op.cast(c, mid - ow // 2, spring - 6, ow, 4, 0.6)
                # The platform the shopkeeper sits on.
                op.raised(c, a + 3, base - 6, w - 6, 6, trim, 2)
                if h2(k, 8, self.seed) < 0.45:
                    self.cloth(a + 5, spring - 12, w - 10, s['cloth'][k % len(s['cloth'])])
                else:
                    self.sign(a + 6, t0 + 13, w - 12, 10, 'board')
        self.parapet(trim, wall)
        self.foot(STONE)

    def arched(self, cx, sill, w, h, trim, wood, shape, i):
        c = self.c
        spring = sill - h + w // 2 + 1
        sa.surround(c, cx, spring, w, sill, trim, 2, shape)
        arch_fill(c, cx, spring, w, sill, shape, lambda x, y: ROOM[6])
        x, y = cx - w // 2, spring
        if h2(cx, i, self.seed) < 0.5:
            persiennes(c, x, y, w, sill - y, wood, True)
        else:
            c.rect(x, sill - 8, w, 1, wood[1])
            for xx in range(x + 1, x + w, 3):
                c.rect(xx, sill - 7, 1, 7, wood[2])
            for lx in (x, x + w - 2):
                c.rect(lx, y, 2, sill - y, wood[3])
        self.panes.append((x, y, w, sill - y, 'warm', h2(cx, i, self.seed + 2) < 0.6))
        c.rect(cx - w // 2 - 3, sill, w + 6, 1, trim[0])
        op.cast(c, cx - w // 2 - 2, sill + 1, w + 4, 2, 0.74)

    def oriel(self, cx, sill, w, trim, wood):
        """A boxed timber balcony on brackets: three arched lights over panels."""
        c, x, h = self.c, cx - w // 2, 30
        for k in range(4):
            c.rect(x + 2 + k * 2, sill + 3 + k, w - 4 - k * 4, 1, wood[3 + k // 2])
        c.rect(x, sill - h, w, h + 3, wood[2])
        c.rect(x, sill - h, 1, h + 3, wood[1])
        c.rect(x + w - 1, sill - h, 1, h + 3, wood[5])
        third = (w - 4) // 3
        for k in range(3):
            lx = x + 2 + k * third
            arch_fill(c, lx + third // 2, sill - h + 9, third - 1, sill - 9, fp.rounded, lambda a, y: ROOM[6])
            c.rect(lx, sill - 7, third - 1, 7, wood[3])
            c.rect(lx, sill - 7, third - 1, 1, wood[5])
            c.rect(lx, sill - 1, third - 1, 1, wood[1])
        self.panes.append((x + 2, sill - h + 5, w - 4, h - 14, 'warm', True))
        c.rect(x - 1, sill - 9, w + 2, 2, wood[1])
        c.rect(x - 1, sill - 7, w + 2, 1, wood[5])
        for k in range(5):
            c.rect(x - 3 + k // 2, sill - h - 5 + k, w + 6 - 2 * (k // 2), 1, trim[1 if k < 2 else 2])
        c.rect(x - 3, sill - h - 1, w + 6, 1, trim[4])
        op.cast(c, x, sill - h, w, 4, 0.6)
        cast_right(c, x + w, sill - h, h + 3, 4, 0.66)

    def eave(self, y, trim):
        sa.chhajja(self.c, self.x0 - 2, self.x1 + 2, y, trim, 22)

    def cloth(self, x, y, w, r):
        """A cotton awning on two poles: its slope lit, its hem in shade."""
        c = self.c
        for k in range(10):
            for xx in range(x - k // 3, x + w + k // 3):
                c.p(xx, y + k, r[2] if (xx - x) // 6 % 2 else WASH['cream'][2 if k < 7 else 3])
        for xx in range(x - 3, x + w + 3):
            c.rect(xx, y + 10, 1, 2 + ((xx - x) % 6 < 3), r[4] if (xx - x) // 6 % 2 else WASH['cream'][4])
        op.cast(c, x, y + 13, w, 4, 0.6)

    def parapet(self, trim, wall):
        c, x0, W, top = self.c, self.x0, self.W, self.top
        self.deck(None, TERRACE, trim, furnish=False)
        c.rect(x0, top, W, self.para, wall[3] if self.s.get('brick') else wall[2])
        for xx in range(x0 + 4, self.x1 - 7, 9):
            arch_fill(c, xx + 3, top + 6, 5, top + self.para - 2, fp.rounded, lambda a, y: wall[5])
        c.rect(x0 - 1, top, W + 2, 1, trim[0])
        c.rect(x0 - 1, top + 1, W + 2, 1, trim[2])
        c.rect(x0, top + self.para - 1, W, 1, trim[1])
        op.cast(c, x0, top + self.para, W, 3, 0.7)
        self.stairhead(trim, wall)

    def stairhead(self, trim, wall):
        """The hut over the stair, where the terrace is reached."""
        if self.W < 90:
            return
        c = self.c
        bx = self.x0 + 10 if self.seed % 2 else self.x1 - 38
        by = self.top - self.roof_depth + 31
        cast_right(c, bx + 28, by - 15, 15, 5, 0.7)
        so.box(c, bx, by, 28, 16, 10, wall, trim)
        c.rect(bx + 9, by - 12, 9, 12, ROOM[6])
        c.rect(bx + 8, by - 13, 11, 1, trim[0])


class Calcutta(Street):
    FLOORS = dict(row=2, tall=3, shop=2, cottage=2, hut=2, stall=1, hall=2, wide=2)
    H0, H1, PARA, HEAD = 58, 52, 14, 30
    DEPTH = Bazaar.DEPTH

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        wall, trim, wood = WASH[s['wash']], WASH[s['trim']], WOOD[s['wood']]
        stucco(c, x0, top, W, base - top, wall, 2, self.seed)
        t0 = self.floor(0)[0]
        balcony = len(self.units) // 2
        for i in range(1, self.floors):
            t, b = self.floor(i)
            for k, (a, e) in enumerate(self.units):
                w = e - a
                n = 2 if w >= 40 else 1
                iron = k == balcony and i == 1
                for j in range(n):
                    cx = a + 5 + round((w - 10) * (j + 0.5) / n)
                    h = 36 if iron else 32
                    sill = b - (4 if iron else 8)
                    x, y = cx - 6, sill - h
                    c.rect(x - 2, y - 2, 16, h + 2, trim[1])
                    c.rect(x + 13, y - 2, 1, h + 2, trim[3])
                    c.rect(x, y, 12, h, ROOM[6])
                    if h2(cx, i, self.seed) < 0.6:
                        persiennes(c, x, y, 12, h, wood, True)
                    else:
                        # Ajar: the upper leaves shut, the lower thrown open.
                        persiennes(c, x, y, 12, h // 2, wood, True)
                        for xx in range(x + 1, x + 12, 3):
                            c.rect(xx, y + h // 2, 1, h - h // 2, wood[2])
                    self.panes.append((x, y + h // 2, 12, h - h // 2, 'warm', h2(cx, i, self.seed + 3) < 0.6))
                    c.rect(x - 4, y - 5, 20, 1, trim[0])
                    c.rect(x - 3, y - 4, 18, 2, trim[2])
                    op.cast(c, x - 2, y - 2, 16, 2, 0.7)
                    if not iron:
                        c.rect(x - 3, sill, 18, 2, trim[1])
                        op.cast(c, x - 2, sill + 2, 16, 2, 0.74)
                if iron:
                    self.balcony(a + 2, e - 2, b)
        for a in [u[0] for u in self.units] + [x1 - 5]:
            # Pilasters the height of the upper floors.
            px = min(max(a - 2, x0), x1 - 5)
            c.rect(px, top + self.para + 5, 5, t0 - top - self.para - 5, trim[1])
            c.rect(px + 4, top + self.para + 5, 1, t0 - top - self.para - 5, trim[4])
            c.rect(px - 1, top + self.para + 4, 7, 3, trim[0])
            c.rect(px - 1, top + self.para + 7, 7, 1, trim[4])
            c.rect(px - 1, t0 - 4, 7, 3, trim[0])
        c.rect(x0 - 1, t0 - 1, W + 2, 1, trim[0])
        c.rect(x0 - 1, t0, W + 2, 3, trim[2])
        op.cast(c, x0, t0 + 3, W, 3, 0.7)
        for k, (a, e) in enumerate(self.units):
            w, mid = e - a, (a + e) // 2
            if k == self.home or not (h2(self.seed, k, 21) < s.get('shops', 0.6)):
                if k == self.home:
                    c.rect(mid - 14, base - 44, 28, 44, trim[1])
                    c.rect(mid + 13, base - 44, 1, 44, trim[4])
                    c.rect(mid - 16, base - 47, 32, 3, trim[0])
                    op.cast(c, mid - 14, base - 44, 28, 2, 0.7)
                    leaf_door(c, mid, base, 20, 38, wood)
                xs = (a + 5, e - 15) if k == self.home else (a + 8, e - 18)
                for wx in xs:
                    if k == self.home and abs(wx + 5 - mid) < 21:
                        continue
                    barred(self, wx, base - 36, 10, 20, wood, h2(wx, 3, self.seed) < 0.5)
                # The ledge along the street wall where neighbours sit.
                for lx, rx in ((a + 1, mid - 15), (mid + 15, e - 1)) if k == self.home else ((a + 1, e - 1),):
                    if rx - lx > 5:
                        op.raised(c, lx, base - 7, rx - lx, 7, OXIDE, 2)
            else:
                self.shop(a + 5, base - 38, w - 10, 34, wood, k)
                op.raised(c, a + 3, base - 4, w - 6, 4, STONE, 2)
                self.sign(a + 6, t0 + 6, w - 12, 11, 'board')
        self.balustrade(trim, wall)
        self.foot(STONE)

    def balcony(self, a, e, b):
        """Cast iron on scrolled brackets."""
        c = self.c
        c.rect(a, b - 20, e - a, 1, IRON[2])
        for xx in range(a, e, 3):
            c.rect(xx, b - 19, 1, 16, IRON[4])
        for xx in range(a + 3, e - 3, 9):
            for dx, dy in ((0, -14), (1, -15), (2, -15), (3, -14), (3, -13), (2, -12), (1, -12), (0, -11), (0, -10), (1, -9), (2, -9), (3, -10)):
                c.p(xx + dx, b + dy, IRON[2])
        c.rect(a - 1, b - 4, e - a + 2, 3, STONE[1])
        c.rect(a - 1, b - 4, e - a + 2, 1, STONE[0])
        c.rect(a - 1, b - 1, e - a + 2, 1, STONE[4])
        op.cast(c, a, b, e - a, 5, 0.58)
        for px in (a + 2, e - 6):
            for k in range(7):
                c.rect(px + k // 2, b + k, 4 - k // 2, 1, STONE[2 + k // 3])

    def balustrade(self, trim, wall):
        c, x0, x1, W, top, para = self.c, self.x0, self.x1, self.W, self.top, self.para
        self.deck(None, TERRACE, trim, furnish=False)
        c.rect(x0, top, W, para, wall[4])
        for xx in range(x0 + 3, x1 - 3, 5):
            c.rect(xx, top + 3, 3, para - 6, trim[2])
            c.rect(xx + 2, top + 3, 1, para - 6, trim[4])
            c.rect(xx, top + 5, 3, 2, trim[1])
        for px in [x0] + [u[0] - 3 for u in self.units[1:]] + [x1 - 6]:
            op.raised(c, px, top, 6, para, trim, 1)
        c.rect(x0 - 2, top - 1, W + 4, 1, trim[0])
        c.rect(x0 - 2, top, W + 4, 2, trim[2])
        c.rect(x0 - 3, top + para - 3, W + 6, 1, trim[0])
        c.rect(x0 - 3, top + para - 2, W + 6, 2, trim[2])
        for xx in range(x0, x1 - 2, 5):
            c.rect(xx, top + para, 3, 2, trim[3])
        op.cast(c, x0, top + para + 2, W, 4, 0.66)
        Bazaar.stairhead(self, trim, wall)


class Thinnai(Street):
    FLOORS = dict(row=1, tall=2, shop=1, cottage=1, hut=1, stall=1, hall=1, wide=1)
    H0, H1, PARA, HEAD = 62, 42, 8, 26
    DEPTH = dict(row=30, tall=38, wide=32, hall=34, shop=28, cottage=26, hut=24, stall=22)
    UNIT = 56

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        wall, wood, tile = WASH[s['wash']], WOOD[s['wood']], s['tile']
        stucco(c, x0, top, W, base - top, wall, 2, self.seed)
        t0 = self.floor(0)[0]
        plinth, eave = base - 9, t0 + 20
        if self.floors > 1:
            t, b = self.floor(1)
            n = max(2, round(W / 34))
            for k in range(n):
                cx = x0 + 6 + round((W - 12) * (k + 0.5) / n)
                shutter_window(self, cx, b - 8, 10, 24, wood, wall, 'shut' if h2(cx, 1, self.seed) < 0.5 else 'open')
            self.deck(None, TERRACE, wall, furnish=False)
            c.rect(x0, top, W, self.para, wall[2])
            for xx in range(x0 + 3, x1 - 5, 7):
                c.rect(xx, top + 3, 3, 3, wall[5])
            c.rect(x0 - 1, top, W + 2, 1, wall[0])
            c.rect(x0 - 1, top + self.para - 1, W + 2, 1, wall[1])
            op.cast(c, x0, top + self.para, W, 3, 0.7)
        else:
            tiles(c, x0 - 3, x1 + 3, top - self.roof_depth + 4, top + 3, tile, self.seed + 5, hip=7)
            op.cast(c, x0, top + 4, W, 3, 0.6)
        # The wall behind the verandah, in its shade.
        c.rect(x0 + 2, eave, W - 4, plinth - eave, wall[3])
        for k, (a, e) in enumerate(self.units):
            mid = (a + e) // 2
            if k == self.home or not s.get('shops') or h2(self.seed, k, 21) > s['shops']:
                leaf_door(c, mid, base if k == self.home else plinth, 20 if k == self.home else 16,
                          36 if k == self.home else 27, wood)
                for wx in (a + 7, e - 16):
                    if abs(wx + 4 - mid) > 13:
                        barred(self, wx, eave + 6, 9, 13, wood, h2(wx, 3, self.seed) < 0.6)
            else:
                self.shop(a + 7, eave + 3, e - a - 14, plinth - eave - 3, wood, k)
                self.sign(a + 9, eave + 3, e - a - 18, 9, 'board')
        op.cast(c, x0 + 2, eave, W - 4, 8, 0.52)
        # The raised seat either side of the step, polished red on top.
        dx = self.door_x
        for lx, rx in ((x0, dx - 13), (dx + 13, x1)):
            if rx - lx < 6:
                continue
            c.rect(lx, plinth, rx - lx, 4, OXIDE[2])
            c.rect(lx, plinth, rx - lx, 1, OXIDE[1])
            c.rect(lx, plinth + 4, rx - lx, base - plinth - 4, wall[2])
            if s.get('stripe'):
                for xx in range(lx, rx, 8):
                    c.rect(xx, plinth + 4, min(4, rx - xx), base - plinth - 4, OXIDE[2])
            c.rect(lx, base - 1, rx - lx, 1, wall[4])
        for px in [a for a, _ in self.units] + [x1]:
            pillar(c, min(max(px, x0 + 4), x1 - 5), eave - 1, plinth, wood, STONE)
        tiles(c, x0 - 4, x1 + 4, t0 - 1, eave - 2, tile, self.seed)
        c.rect(x0 - 4, eave - 1, W + 8, 2, wood[3])
        c.rect(x0 - 4, eave - 1, W + 8, 1, wood[1])
        self.foot(STONE)


class Saracenic(Block):
    FLOORS = dict(row=2, tall=3, shop=2, hall=2, wide=2)
    H0, H1, PARA, HEAD = 66, 54, 14, 62
    DEPTH = dict(row=46, tall=46, wide=50, hall=54, shop=40)

    def plan(self):
        n = max(3, round(self.W / 34)) | 1
        self.bays = [self.x0 + 6 + round((self.W - 12) * (k + 0.5) / n) for k in range(n)]
        self.pitch = (self.W - 12) / n
        self.door_x, self.door_size = self.bays[n // 2], (22, 44)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        a, b_, trim = s['stone'], s['band'], s['trim']
        if s.get('brick'):
            brickwork(c, x0, top, W, base - top, a, 3, self.seed)
        else:
            sa.fm.ashlar(c, x0, top, W, base - top, a, 8, 18)
        w = min(24, round(self.pitch) - 12)
        for i in range(self.floors):
            t, b = self.floor(i)
            shape = sa.cusped if i else fp.pointed
            for k, cx in enumerate(self.bays):
                door = i == 0 and cx == self.door_x
                foot = b if i == 0 else b - 5
                ow = w
                spring = foot - (30 if i == 0 else 24)
                banded(c, cx, spring, ow, foot, b_, trim, 3, shape)
                sa.recess(c, cx, spring, ow, foot, ROOM, shape)
                if door:
                    leaf_door(c, cx, base, min(20, ow), 34, WOOD['teak'])
                elif i == 0:
                    # A glazed office window set back in the arch.
                    gx = cx - ow // 2 + 2
                    op.glass(c, gx, spring + 2, ow - 4, 20)
                    c.rect(cx, spring + 2, 1, 20, WOOD['teak'][2])
                    c.rect(gx, spring + 11, ow - 4, 1, WOOD['teak'][2])
                    c.rect(gx, spring + 22, ow - 4, foot - spring - 22, trim[3])
                    c.rect(gx, spring + 22, ow - 4, 1, trim[0])
                    self.panes.append((gx, spring + 2, ow - 4, 20, 'warm', h2(k, 0, self.seed) < 0.5))
                else:
                    sa.jali(c, cx - ow // 2, foot - 9, ow, 9, trim)
                    self.panes.append((cx - ow // 2, spring - 2, ow, foot - spring - 8, 'warm', h2(k, i, self.seed) < 0.6))
                op.cast(c, cx - ow // 2, spring, ow, 3, 0.75)
            if i:
                c.rect(x0, b - 4, W, 1, trim[0])
                c.rect(x0, b - 3, W, 2, b_[2])
                c.rect(x0, b - 1, W, 1, trim[4])
        # Engaged turrets at the corners, carried up to the kiosks.
        for tx in (x0, x1 - 7):
            op.raised(c, tx, top + 4, 7, base - top - 4, trim, 2)
            for yy in range(top + 20, base - 6, 22):
                c.rect(tx, yy, 7, 3, b_[2])
        self.deck(None, TERRACE, trim, furnish=False)
        R = 9 if W >= 100 else 7
        for kx in (x0 + R + 6, x1 - R - 6):
            sa.chhatri(c, kx, top - 7, R, trim, trim, s['dome'])
        if W >= 170:
            sa.chhatri(c, self.door_x, top - 9, 13, trim, trim, s['dome'])
        c.rect(x0, top, W, self.para, a[3] if s.get('brick') else a[2])
        for xx in range(x0 + 8, x1 - 9, 8):
            c.rect(xx + 1, top - 4, 4, 5, trim[2])
            c.rect(xx + 2, top - 6, 2, 2, trim[1])
            c.rect(xx + 5, top - 3, 1, 4, trim[4])
        c.rect(x0, top, W, 2, trim[1])
        c.rect(x0, top + 6, W, 2, b_[2])
        sa.chhajja(c, x0 - 2, x1 + 2, top + self.para, trim, 20)
        self.foot(STONE)


NEW = {
    'canara': (Canara, 'Tiled coast bazaar row', [
        dict(wash='lime', wood='green', tile=TILE),
        dict(wash='cream', wood='brown', tile=TILE, bare=True),
        dict(wash='blue', wood='teak', tile=OLDTILE),
    ]),
    'chawl': (Chawl, 'Chawl with timber galleries', [
        dict(wash='ochre', wood='green', tile=TILE),
        dict(wash='cream', wood='brown', tile=OLDTILE),
        dict(wash='green', wood='teak', tile=TILE),
    ]),
    'bazaar': (Bazaar, 'Bazaar row with arched shops', [
        dict(wash='cream', trim=REDSTONE, wood='green', cusped=True, cloth=[INDIGO, MADDER]),
        dict(brick=REDBRICK, trim=LIME, wood='blue', cloth=[TURMERIC, INDIGO]),
        dict(wash='rose', trim=LIME, wood='teak', cusped=True, cloth=[TURMERIC, MADDER]),
    ]),
    'calcutta': (Calcutta, 'Bengal town house', [
        dict(wash='yellow', trim='lime', wood='green'),
        dict(wash='pink', trim='cream', wood='green'),
        dict(wash='lime', trim='cream', wood='teal', shops=0.8),
    ]),
    'thinnai': (Thinnai, 'Verandah house row', [
        dict(wash='lime', wood='brown', tile=OLDTILE, stripe=True, shops=0.4),
        dict(wash='blue', wood='teak', tile=TILE, shops=0.5),
        dict(wash='yellow', wood='green', tile=TILE, shops=0.5),
    ]),
    'saracenic': (Saracenic, 'Indo-Saracenic office', [
        dict(stone=DRESSED, band=DRESSED, trim=BUFF, dome=LIME),
        dict(stone=REDBRICK, band=REDBRICK, trim=LIME, dome=LIME, brick=True),
        dict(stone=BUFF, band=DRESSED, trim=BUFF, dome=LIME),
    ]),
}
ABOUT = {
    'canara': ('white-plaster', 'A coast bazaar row of limewashed laterite: open shops under a pent of red Mangalore '
                                'tile, a shuttered floor above, a deep tiled roof.', 'terracotta'),
    'chawl': ('white-plaster', 'A tenement of single rooms along open timber galleries, over a row of shops, under a '
                               'tiled roof.', 'terracotta'),
    'bazaar': ('white-plaster', 'A bazaar row of plastered brick: arched shops on a raised platform, a stone eave, '
                                'shuttered arched windows and a flat terrace.'),
    'calcutta': ('white-plaster', 'A plastered classical town house with tall louvred shutters, an iron balcony, a '
                                  'ledge along the street and a balustraded roof.'),
    'thinnai': ('white-plaster', 'A row of houses behind a raised verandah on turned timber pillars, where the '
                                 'household sits and strangers rest, under sloping tile.', 'terracotta'),
    'saracenic': ('bengal-brick', 'A public office of banded arches under a deep stone eave, with domed kiosks at '
                                   'the corners of its roof.'),
}
FORMS = {k: 'row shop tall cottage hut' for k in NEW}
FORMS['saracenic'] = 'row shop tall hall'
fmod.LOOKS.update(NEW)
fmod.ABOUT.update(ABOUT)
fmod.FORMS.update(FORMS)
fmod.register()


if __name__ == '__main__':
    from art import front_bazaar, front_family
    front_family.sheets('mod', sys.argv[1] if len(sys.argv) > 1 else str(ROOT / 'artifacts/bazaar.png'),
                        only=sys.argv[2:] or list(front_bazaar.NEW))
