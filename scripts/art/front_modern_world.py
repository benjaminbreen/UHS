"""More of the twentieth-century street, front-on: the looks front_modern.py
lacks, added to the same `mod` family.

    .venv/bin/python scripts/art/front_modern_world.py artifacts/modern/ab4.png [look ...]

A Cairo apartment house with a pigeon loft on the roof; a Hong Kong tong lau
over its arcade, hung with vertical signs; the British high street, Victorian
and postwar; a Lagos storey-building behind breeze-block balconies; Havana's
portales; California's Spanish Colonial Revival; the New York walk-up and
brownstone; and the roadside: a gas station, a drive-in and a supermarket.
"""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))

from art import front_modern as fmod
from art import front_iberia as ib  # noqa: E402
from art import front_props as pr  # noqa: E402
from art.front_modern import *  # noqa: E402,F401,F403
from art.front_modern import (Block, C, CONCRETE, CMU, TAR, GRAVEL, ALU, STEEL, BRONZE, RUST, ROOM, GLASS, TIN,  # noqa: E402
                              BRICK, BUFF, CHOCOLATE, LIMESTONE, CREAM, WHITE, OXBLOOD, MUSTARD, SAGE, DOVE, MINT,
                              SALMON, BUTTER, SKY, RED, BLUE, GREEN, YELLOW, ORANGE, TEAL, INK, GOLD, HOTPINK,
                              LIME, TURQ, VIOLET, SAFFRON, CRIMSON, JADE, COBALT, TANGERINE, AZURE, OCHRE, PINE,
                              TERRA, IRONROOF, GOODS, fm, op, h2, math, stucco, cmu, panels, raised, cast_right,
                              reflect, interior, unit, vent, cylinder, sash, glass_door, shopfront, awning, box_sign,
                              text, text_w, farsi, FARSI, skeleton, skeleton_w, line, ramp, RAMPS)

SLATE = RAMPS['slate']
TERRACOTTA = RAMPS['terracotta']
BROWNSTONE = ramp(38, 0.05, lift=-0.16)
WOOD = ramp(50, 0.06, lift=-0.08)
PIGEON = ramp(60, 0.05, lift=-0.02)         # mud and lath of a rooftop loft
SAND = ramp(78, 0.06, lift=0.04)
PISTACHIO = ramp(120, 0.05, lift=0.02)
PEACH = ramp(48, 0.07, lift=0.04)
LILAC = ramp(300, 0.05, lift=0.03)
PALEBLUE = ramp(225, 0.05, lift=0.04)
MALIBU = [ramp(200, 0.11, lift=-0.04), ramp(70, 0.15, lift=0.02), ramp(30, 0.15, lift=-0.06)]

# Arabic, drawn by hand: ful (beans) and shay (tea).
FARSI.update({
    'فول': ['0100000000100', '0100000000000', '0100000000111', '0100011000101', '1100101001111',
            '1110011111111', '0000100000000', '0001000000000'],
    'شاي': ['00000100001000', '00000100010100', '00000100000000', '01100100101010', '10010100101010',
            '10001101111111', '01110000000000', '00101000000000'],
})

# Han characters at 7x7, enough to read as the signs of a Chinese street.
HANZI = {
    '中': '0001000111111110010011001001111111100010000001000',
    '大': '0001000000100011111110001000001010001000101000001',
    '金': '0001000001010001111100001000111111101010101111111',
    '行': '0101111100000000100000101111110001001000100100110',
    '茶': '0100010111111101000100011100010101011111110101010',
    '酒': '1011111000010110111110010101101011100100011011111',
    '家': '0001000111111110111010001010011010000010100110001',
    '米': '1001001010101011111110011100010101010010010001000',
    '藥': '0100010111111100101010111110010101011111110101010',
    '房': '0011100111111110100010111111010000001011110100001',
}
# Hangul syllables at 7x7 for midcentury Korean shop signs:
# 다방 (tea house), 약국 (pharmacy), 식당 (restaurant), 양복 (tailor), 서점 (bookshop), 여관 (inn).
HANGUL = {
    '다': '1110010100001010000111000010111001000000100000010',
    '방': '1010010111001111100100000010001110001000100011100',
    '약': '0100110101001001001100000010011111000000100000010',
    '국': '1111110000001000000101111111000100001111100000010',
    '식': '0010010010101010001100000010011111000000100000010',
    '당': '1110010100001111100100000010001110001000100011100',
    '양': '0100110101001001001100000010001110001000100011100',
    '복': '1010100111110010101001111111000100001111100000010',
    '서': '0010010010101110001010000010000001000000100000010',
    '점': '1110010010011010100100000010011111001000100111110',
    '여': '0100110101001001001100000010000001000000100000010',
    '관': '1111010000101100010101111110010000001000000111110',
}
fmod.EXTRA.update({ch: (7, 7, bits) for ch, bits in {**HANZI, **HANGUL}.items()})


def bays(x0, W, pitch):
    n = max(1, round(W / pitch))
    return [(x0 + round(W * k / n), x0 + round(W * (k + 1) / n)) for k in range(n)]


def board(b, x, y, w, h, word=None, bg=None, fg=None, frame=None, trade=None):
    """A painted signboard: the game draws it, in the street's own script."""
    b.sign(x, y, w, h, 'board', trade)


def vboard(b, cx, y, word, bg, fg, neon=None, group='v', mode='steady'):
    """A vertical signboard hung off the wall on a bracket, its characters
    the game's, one to a square."""
    c = b.c
    w, h = 15, len(word) * 12 + 5
    x = cx - w // 2
    c.rect(cx - 1, y - 3, 3, 3, STEEL[3])
    b.sign(x, y, w, h, 'blade')
    if neon:
        pts = [(xx, y - 1) for xx in range(x - 1, x + w + 1)] + [(xx, y + h) for xx in range(x - 1, x + w + 1)]
        pts += [(x - 1, yy) for yy in range(y, y + h)] + [(x + w, yy) for yy in range(y, y + h)]
        b.tube(pts, neon, group, mode)
    cast_right(c, x + w, y + 1, h, 3)
    return h


def shutter(c, x, y, w, h, r, up=0.0):
    """A roll-down steel shutter, part raised."""
    top = y + round(h * up)
    c.rect(x - 1, y, w + 2, 5, r[2])
    c.rect(x - 1, y, w + 2, 1, r[0])
    for yy in range(max(top, y + 5), y + h):
        c.rect(x, yy, w, 1, r[(1, 2, 2, 3)[(yy - y) % 4]])


def laundry(c, x, y, w, seed):
    """A line across a balcony with the wash on it."""
    c.rect(x, y, w, 1, DOVE[4])
    xx = x + 2
    k = 0
    while xx < x + w - 5:
        cw, ch = 4 + int(h2(k, 3, seed) * 4), 5 + int(h2(k, 5, seed) * 6)
        col = [WHITE, SKY, SALMON, BUTTER, MINT, CRIMSON, COBALT][int(h2(k, 7, seed) * 7)]
        c.rect(xx, y + 1, cw, ch, col[1])
        c.rect(xx, y + 1, cw, 1, col[0])
        c.rect(xx + cw - 1, y + 1, 1, ch, col[3])
        xx += cw + 2 + int(h2(k, 9, seed) * 4)
        k += 1


def washline(b, x0, x1, by):
    """Two posts and a line on a roof; the wash is an overlay, so it blows."""
    c = b.c
    for px in (x0, x1):
        c.rect(px, by - 16, 2, 16, WOOD[3])
        c.rect(px, by - 16, 1, 16, WOOD[1])
        op.cast(c, px + 2, by - 14, 1, 14, 0.75)
    c.rect(x0 + 2, by - 15, x1 - x0 - 2, 1, DOVE[4])
    for wx in range(x0 + 3, x1 - 22, 22):
        b.overlays.append(['wash', wx, by - 15])


def louvres(c, x, y, w, h, r):
    """Louvred wooden shutters, closed: slats lit on top, dark below."""
    c.rect(x, y, w, h, r[3])
    for yy in range(y + 2, y + h - 1, 2):
        c.rect(x + 1, yy, w - 2, 1, r[1])
    c.rect(x + w // 2, y, 1, h, r[5])
    c.rect(x, y, w, 1, r[1])


def railing(c, x, y, w, h, r, pitch=3):
    c.rect(x, y, w, 2, r[1])
    c.rect(x, y + 2, w, 1, r[4])
    for xx in range(x, x + w, pitch):
        c.rect(xx, y + 2, 1, h - 2, r[2])
    c.rect(x, y + h - 1, w, 1, r[3])


def slab(c, x, y, w, r=CONCRETE, d=4):
    """A balcony or floor slab: its top from above, its edge, its shadow."""
    c.rect(x, y, w, d - 1, r[1])
    c.rect(x, y, w, 1, r[0])
    c.rect(x, y + d - 1, w, 1, r[4])
    op.cast(c, x, y + d, w, 3, 0.6)


def hip_roof(c, L, R, eave, depth, r, tex=None):
    """A pitched roof seen from above at moderate depth: a lit front slope
    in courses, a ridge cap, hips at both ends."""
    for i in range(depth):
        yy = eave - 1 - i
        ins = round(i * 0.9)
        lo, hi = L + ins, R - ins
        if hi - lo < 4:
            break
        q = 1 if i > depth * 0.6 else 2 if i > depth * 0.25 else 3
        c.rect(lo, yy, hi - lo, 1, r[q])
        if (i % 4) == 3:
            c.rect(lo, yy, hi - lo, 1, r[q + 1])
        c.rect(lo, yy, 2, 1, r[1])
        c.rect(hi - 2, yy, 2, 1, r[4])
    top = eave - depth
    c.rect(L + round(depth * 0.9), top, max(0, R - L - 2 * round(depth * 0.9)), 2, r[0])
    c.rect(L - 2, eave - 1, R - L + 4, 2, r[4])
    return top


def pigeon_loft(b, lx, ly):
    """A pigeon loft on poles over a roof, its birds an overlay."""
    c = b.c
    c.rect(lx, ly - 20, 24, 20, PIGEON[2])
    c.rect(lx, ly - 20, 24, 1, PIGEON[0])
    c.rect(lx + 23, ly - 20, 1, 20, PIGEON[4])
    for j in range(3):
        c.rect(lx + 4 + j * 7, ly - 12, 3, 3, PIGEON[6])
    for xx in (lx + 1, lx + 11, lx + 22):
        c.rect(xx, ly - 42, 1, 22, WOOD[3])
    for (ax, ay, bx2, by2) in ((lx + 1, ly - 42, lx + 22, ly - 22), (lx + 22, ly - 42, lx + 1, ly - 22),
                               (lx - 2, ly - 42, lx + 25, ly - 42), (lx - 2, ly - 32, lx + 25, ly - 32)):
        for x_, y_ in line(ax, ay, bx2, by2):
            c.p(x_, y_, WOOD[2])
    op.cast(c, lx + 24, ly - 18, 2, 18, 0.7)
    b.overlays.append(['pigeons', lx + 5, ly - 27])


def peel(c, x, y, w, h, wall, under, seed, n=6):
    """Paint flaking off a rendered wall: blots of the older coat beneath,
    each with the broken edge of the new one lit along its top."""
    for k in range(n):
        px = x + int(h2(k, 1, seed) * (w - 14))
        py = y + int(h2(k, 2, seed) * (h - 10))
        pw, ph = 5 + int(h2(k, 3, seed) * 9), 3 + int(h2(k, 4, seed) * 5)
        for yy in range(py, py + ph):
            inset = abs(yy - py - ph // 2) * 2 // 3 + int(h2(k, yy, seed) * 2)
            for xx in range(px + inset, px + pw - inset):
                q = c.g(xx, yy)
                if q in wall:
                    c.p(xx, yy, under[wall.index(q)])
            c.p(px + inset - 1, yy, wall[4])
        c.rect(px + 2, py - 1, max(1, pw - 4), 1, wall[0])


# ------------------------------------------------------------------ Cairo

CAIRO_SHOPS = [('فول', 'counter', JADE, WHITE), ('PHARMACY', 'shelves', GREEN, WHITE), ('شاي', 'counter', CRIMSON, SAFFRON),
               ('TAILOR', 'racks', COBALT, WHITE), ('JUICE', 'counter', TANGERINE, INK), ('STUDIO', 'empty', INK, YELLOW),
               ('SHOES', 'racks', SAFFRON, CRIMSON)]


class Cairo(Block):
    """A Cairo apartment house of 1950-1985: a concrete frame in painted
    render, tall shuttered windows and balconies with the wash on the line,
    shops under steel shutters, and on the roof a pigeon loft, a tank and
    rebar left for the next floor."""
    FLOORS = dict(row=5, tall=6, shop=3, cottage=2, hut=3, stall=1, hall=5, wide=5)
    H0, H1, PARA, HEAD = 58, 46, 10, 50

    def plan(self):
        self.bays = bays(self.x0, self.W, 40)
        a, b_ = self.bays[len(self.bays) // 2]
        self.door_x, self.door_size = (a + b_) // 2, (20, 44)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        wall, sh, frame = s['wall'], s['shutter'], s.get('kind') == 'frame'
        dust = CONCRETE
        if frame:
            fm.brick(c, x0, top, W, base - top, BRICK)
        else:
            stucco(c, x0, top, W, base - top, wall, 2, self.seed)
        for i in range(1, self.floors):
            t, b = self.floor(i)
            for k, (a, b_) in enumerate(self.bays):
                balcony = not frame and (k + i + self.seed) % 3 != 1
                self.cairo_bay(a, b_, b, i, k, balcony, frame)
            if frame:
                # the concrete beam at each floor, cast in place and never rendered
                c.rect(x0, b - 5, W, 5, dust[2])
                c.rect(x0, b - 5, W, 1, dust[1])
                c.rect(x0, b - 1, W, 1, dust[4])
                op.cast(c, x0, b, W, 2, 0.72)
            else:
                self.cairo_balconies(b, i)
        if frame:
            for a in [x0] + [a for a, _ in self.bays[1:]] + [x1 - 5]:
                px0 = min(x1 - 5, max(x0, a - 2))
                c.rect(px0, top, 5, self.floor(0)[0] - top, dust[2])
                c.rect(px0, top, 1, self.floor(0)[0] - top, dust[1])
                c.rect(px0 + 4, top, 1, self.floor(0)[0] - top, dust[4])
                cast_right(c, px0 + 5, top, self.floor(0)[0] - top, 2, 0.74)
        # the roof slab's edge
        c.rect(x0 - 2, top - 1, W + 4, 4, dust[2] if frame else wall[1])
        c.rect(x0 - 2, top - 1, W + 4, 1, dust[1] if frame else wall[0])
        c.rect(x0 - 2, top + 3, W + 4, 1, dust[4] if frame else wall[4])
        op.cast(c, x0, top + 4, W, 3, 0.7)
        self.cairo_ground()
        self.cairo_roof(frame)
        self.foot(CONCRETE)

    def cairo_bay(self, a, b_, b, i, k, balcony, frame):
        """One window on an upper floor: a door to the balcony behind its
        parapet, or a window on a plain sill, shut with wooden louvres."""
        c, s, sh = self.c, self.s, self.s['shutter']
        cx = (a + b_) // 2
        ww = 18
        wh, sill = (30, b - 3) if balcony else (24, b - 13)
        if frame:
            ww, wh, sill = 16, 22, b - 14
        wx, wy = cx - ww // 2, sill - wh
        c.rect(wx - 1, wy - 1, ww + 2, wh + 1, CONCRETE[3])
        c.rect(wx, wy, ww, wh, ROOM[6])
        state = h2(k, i, self.seed)
        if state < 0.3:
            louvres(c, wx, wy, ww, wh, sh)
        else:
            op.glass(c, wx + 1, wy + 1, ww - 2, wh - 2)
            c.rect(cx, wy, 1, wh, CONCRETE[4])
            self.panes.append((wx + 1, wy + 1, ww - 2, wh - 2, 'warm', h2(k, i, self.seed + 2) < 0.6))
            if state < 0.7:
                louvres(c, wx - 7, wy, 6, wh, sh)
                louvres(c, wx + ww + 1, wy, 6, wh, sh)
            else:
                louvres(c, wx, wy, ww // 2, wh, sh)
        op.reveal(c, wx, wy, ww, wh, 2)
        # a concrete lintel over and a sill under, both lit on top
        c.rect(wx - 2, wy - 3, ww + 4, 2, CONCRETE[1])
        c.rect(wx - 2, wy - 1, ww + 4, 1, CONCRETE[3])
        if not balcony:
            c.rect(wx - 2, sill, ww + 4, 2, CONCRETE[1])
            c.rect(wx - 2, sill + 2, ww + 4, 1, CONCRETE[4])
            op.cast(c, wx - 1, sill + 3, ww + 3, 2, 0.72)
            if (k + i + self.seed) % 4 == 0:
                unit(c, wx + ww + (8 if state >= 0.3 and state < 0.7 else 2), sill + 9, 13, 8, 3, DOVE, louvres=True)

    def cairo_balconies(self, b, i):
        """Each run of balconies on a floor: a cantilevered slab and a solid
        rendered parapet, the wash hung above it, a unit on its rail."""
        c, s, wall = self.c, self.s, self.s['wall']
        runs, run = [], []
        for k, (a, b_) in enumerate(self.bays):
            if (k + i + self.seed) % 3 != 1:
                run.append((a, b_))
            elif run:
                runs.append(run)
                run = []
        if run:
            runs.append(run)
        for j, run in enumerate(runs):
            X, R = run[0][0] + 2, run[-1][1] - 2
            ph = 12
            slab(c, X - 2, b - 3, R - X + 4, wall, 3)
            c.rect(X, b - 3 - ph, R - X, ph, wall[1])
            c.rect(X, b - 3 - ph, R - X, 2, wall[0])
            c.rect(X, b - 3 - ph + 2, R - X, 1, wall[2])
            c.rect(R - 1, b - 3 - ph, 1, ph, wall[3])
            c.rect(X, b - 4, R - X, 1, wall[3])
            for k_, (a, b_) in enumerate(run):
                if h2(k_, i, self.seed + 4 + j) < 0.35:
                    laundry(c, a + 3, b - 3 - ph - 12, b_ - a - 6, self.seed + k_ * 7 + i)
                elif h2(k_, i, self.seed + 6 + j) < 0.3:
                    unit(c, a + 4, b - 3 - ph + 9, 12, 8, 3, DOVE, louvres=True)

    def cairo_ground(self):
        """Shops under steel shutters, each with room for its board; the
        building's own entrance with an iron and glass door."""
        c, s = self.c, self.s
        x0, x1, W, base = self.x0, self.x1, self.W, self.base
        t0 = self.floor(0)[0]
        c.rect(x0, t0, W, base - t0, CONCRETE[3])
        c.rect(x0, t0, W, 4, CONCRETE[1])
        c.rect(x0, t0 + 4, W, 1, CONCRETE[4])
        for k, (a, b_) in enumerate(self.bays):
            sx, sw = a + 3, b_ - a - 6
            if a <= self.door_x < b_:
                c.rect(sx, t0 + 6, sw, base - t0 - 6, CONCRETE[4])
                dx = self.door_x - 10
                c.rect(dx - 2, base - 47, 24, 47, TRAV[2])
                c.rect(dx - 2, base - 47, 24, 1, TRAV[1])
                c.rect(dx, base - 44, 20, 44, INK[3])
                op.glass(c, dx + 2, base - 42, 16, 26)
                for xx in range(dx + 3, dx + 17, 3):
                    c.rect(xx, base - 42, 1, 26, INK[2])
                c.rect(dx, base - 30, 20, 1, INK[2])
                c.rect(dx + 15, base - 14, 2, 2, GOLD[1])
                self.lamp(self.door_x, base - 50)
                continue
            self.sign(sx, t0 + 7, sw, 16, 'board')
            sy = t0 + 25
            up = [0.85, 0.85, 0.3, 0.0][(k + self.seed) % 4]
            open_h = round((base - sy - 5) * up)
            goods = ['counter', 'shelves', 'racks', 'books'][(k * 3 + self.seed) % 4]
            interior(c, sx, sy + 5, sw, open_h, goods, self.seed + k)
            if open_h:
                self.panes.append((sx, sy + 5, sw, open_h, 'shop', True))
            shutter(c, sx, sy, sw, base - sy, STEEL, up)
        for a in [x0] + [a for a, _ in self.bays[1:]] + [x1 - 3]:
            px0 = min(x1 - 6, max(x0, a - 3))
            op.raised(c, px0, t0 + 5, 6, base - t0 - 5, CONCRETE, 2)

    def cairo_roof(self, frame):
        """A tiled roof with a tank, a pigeon loft on poles and the wash; on a
        frame building the columns' rebar left for the floor still to come."""
        c, s = self.c, self.s
        x0, x1, W, top = self.x0, self.x1, self.W, self.top
        y0 = self.deck(None, CONCRETE, CONCRETE if frame else s['wall'], furnish=False)
        if frame:
            for a in [x0] + [a for a, _ in self.bays[1:]] + [x1 - 5]:
                px0 = min(x1 - 5, max(x0, a - 2))
                c.rect(px0, top - 6, 5, 4, CONCRETE[2])
                c.rect(px0, top - 6, 5, 1, CONCRETE[1])
                for d in (1, 3):
                    c.rect(px0 + d, top - 22, 1, 16, RUST[3])
                    c.p(px0 + d, top - 22, RUST[1])
        vent(c, x0 + W // 3 - 6, y0 + 16, 6)
        ty = y0 + min(26, self.roof_depth - 10)
        cylinder(c, x0 + W // 3 + 4, ty, 14, 12, DOVE, lid=DOVE[4])
        if W >= 96:
            lx, ly = x1 - 34, y0 + min(34, self.roof_depth - 8)
            pigeon_loft(self, lx, ly)
            wx = x0 + W // 3 + 24
            if lx - wx >= 30:
                washline(self, wx, lx - 6, ly - 4)


# ------------------------------------------------------------------ Hong Kong

TONG_SHOPS = [('金行', GOLD, CRIMSON, 'red'), ('酒家', CRIMSON, GOLD, 'pink'), ('茶', JADE, GOLD, None),
              ('藥房', WHITE, CRIMSON, 'green'), ('米', SAFFRON, CRIMSON, None), ('大酒家', CRIMSON, GOLD, 'red')]


class TongLau(Block):
    """A Hong Kong or Guangzhou tong lau of 1920-1970: shops behind an
    arcade over the pavement, verandahs above enclosed in steel windows or
    open on the wash, and signboards hung down the front in Chinese."""
    FLOORS = dict(row=4, tall=5, shop=3, cottage=2, hut=4, stall=1, hall=4, wide=4)
    H0, H1, PARA, HEAD = 64, 46, 16, 30

    def plan(self):
        self.bays = bays(self.x0, self.W, 44)
        a, b_ = self.bays[0]
        self.door_x, self.door_size = a + 16, (20, 44)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        wall = s['wall']
        stucco(c, x0, top, W, base - top, wall, 2, self.seed)
        for i in range(1, self.floors):
            t, b = self.floor(i)
            enclosed = s.get('enclosed', 0) > h2(i, 1, self.seed)
            slab(c, x0 - 2, b - 3, W + 4, wall)
            if enclosed:
                c.rect(x0 + 2, t + 8, W - 4, b - t - 22, s['frame'][3])
                for xx in range(x0 + 4, x1 - 6, 12):
                    op.glass(c, xx, t + 10, 10, b - t - 26)
                    self.panes.append((xx, t + 10, 10, b - t - 26, 'cool' if xx % 3 else 'warm',
                                       h2(xx, i, self.seed) < 0.6))
                c.rect(x0 + 2, b - 14, W - 4, 11, wall[2])
                c.rect(x0 + 2, b - 14, W - 4, 1, wall[0])
            else:
                for k, (a, b_) in enumerate(self.bays):
                    wx, ww = a + 6, b_ - a - 12
                    c.rect(wx, t + 6, ww, b - t - 9, ROOM[5])
                    for dx in (wx, wx + ww - 10):
                        c.rect(dx, t + 8, 10, b - t - 14, s['frame'][2])
                        op.glass(c, dx + 2, t + 10, 6, b - t - 22)
                    self.panes.append((wx + 10, t + 8, ww - 20, b - t - 18, 'warm', h2(k, i, self.seed) < 0.55))
                    if h2(k, i, self.seed + 3) < 0.5:
                        laundry(c, wx + 1, t + 9, ww - 2, self.seed + k + i * 5)
                railing(c, x0, b - 16, W, 13, s['grille'], 4)
                for xx in range(x0 + 2, x1 - 2, 8):
                    c.rect(xx, b - 12, 4, 4, s['grille'][1])
            for xx in (x0, x1 - 5):
                c.rect(xx, t, 5, b - t, wall[1])
                c.rect(xx + 4, t, 1, b - t, wall[4])
        # the arcade: piers in front, the shops in its shade
        t0 = self.floor(0)[0]
        ceil = t0 + 10
        c.rect(x0, t0, W, 10, wall[1])
        c.rect(x0, t0, W, 1, wall[0])
        c.rect(x0, t0 + 9, W, 1, wall[4])
        shade = [ROOM[3], ROOM[4]]
        for k, (a, b_) in enumerate(self.bays):
            c.rect(a, ceil, b_ - a, base - ceil, shade[0])
            c.rect(a, ceil, b_ - a, 4, shade[1])
            sx, sw = a + 8, b_ - a - 14
            word, bg, fg, neon = TONG_SHOPS[(k + self.seed + s.get('shift', 0)) % len(TONG_SHOPS)]
            if k == 0:
                c.rect(self.door_x - 10, base - 44, 20, 44, STEEL[4])
                for xx in range(self.door_x - 9, self.door_x + 10, 3):
                    c.rect(xx, base - 43, 1, 42, STEEL[2])
                interior(c, a + 30, ceil + 10, max(4, b_ - a - 34), base - ceil - 10, 'shelves', self.seed)
            else:
                interior(c, sx, ceil + 8, sw, base - ceil - 8, ['shelves', 'counter', 'racks'][k % 3], self.seed + k)
                self.panes.append((sx, ceil + 8, sw, base - ceil - 8, 'shop', True))
            sw = min(b_ - a - 6, 44)
            self.sign(a + (b_ - a) // 2 - sw // 2, t0 - 2, sw, 15, 'board')
        for xx in [a for a, _ in self.bays] + [x1 - 6]:
            raised(c, xx, ceil, 6, base - ceil, wall, 2)
            cast_right(c, xx + 6, ceil, base - ceil, 3)
        op.cast(c, x0, ceil, W, 3, 0.55)
        # vertical boards down the front
        if self.floors > 1:
            for j, (a, b_) in enumerate(self.bays[1:] if len(self.bays) > 1 else self.bays):
                if (j + self.seed) % 2:
                    continue
                word, bg, fg, neon = TONG_SHOPS[(j * 3 + self.seed + 1) % len(TONG_SHOPS)]
                vboard(self, b_ - 6, self.floor(1)[1] - 4 - (len(word) * 12 + 5), word, bg, fg, neon, f'v{j}',
                       'flicker' if j == 0 else 'steady')
        # roof
        self.coping(wall)
        y0 = self.deck(None, CONCRETE, wall, furnish=False)
        back = y0 + min(24, self.roof_depth - 8)
        if W >= 96:
            sx = x1 - 42
            unit(c, sx, back, 30, 16, 7, wall, top=TIN)
            for xx in range(sx + 2, sx + 29, 4):
                c.rect(xx, back - 23, 1, 7, TIN[3])
            c.rect(sx + 4, back - 13, 8, 13, CHOCOLATE[3])
            op.glass(c, sx + 16, back - 12, 9, 6)
            self.panes.append((sx + 16, back - 12, 9, 6, 'warm', True))
        cylinder(c, x0 + 12, back + 8, 12, 10, CONCRETE, lid=CONCRETE[4])
        mx = x0 + W // 2
        c.rect(mx, back - 30, 1, 28, INK[2])
        for j, w_ in enumerate((16, 10)):
            c.rect(mx - w_ // 2, back - 28 + j * 6, w_, 1, INK[2])
        if W >= 96:
            washline(self, x0 + 30, x1 - 48, top - 6)
        self.foot(CONCRETE)


# ------------------------------------------------------------------ the British high street

HIGH_SHOPS = [('CHEMIST', 'shelves', COBALT, WHITE), ('NEWSAGENT', 'books', CRIMSON, CREAM), ('BUTCHER', 'counter', JADE, CREAM),
              ('BAKER', 'bread', OXBLOOD, GOLD), ('BOOKMAKER', 'empty', INK, YELLOW), ('GREENGROCER', 'counter', GREEN, WHITE),
              ('TEA ROOM', 'counter', SAGE, OXBLOOD), ('IRONMONGER', 'shelves', MUSTARD, INK), ('FISH BAR', 'counter', AZURE, WHITE)]


class HighStreet(Block):
    """The British high street: a Victorian parade of brick over shopfronts
    with signwritten fascias between consoles, sashes under stone heads, a
    slate roof with its stacks on the party walls; or a 1960s precinct of
    concrete panels with a canopy over the walk."""
    FLOORS = dict(row=2, tall=3, shop=2, cottage=1, hut=2, stall=1, hall=3, wide=2)
    H0, H1, PARA, HEAD = 60, 46, 8, 44

    def plan(self):
        self.units = bays(self.x0, self.W, 72)
        a, b_ = self.units[0]
        self.door_x, self.door_size = b_ - 16, (20, 44)
        if self.s.get('kind') == 'precinct':
            self.para = 12

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        precinct = s.get('kind') == 'precinct'
        t0 = self.floor(0)[0]
        if precinct:
            panels(c, x0, top, W, t0 - top, CONCRETE, 32, 12, 2, self.seed)
            for i in range(1, self.floors):
                t, b = self.floor(i)
                c.rect(x0 + 4, t + 10, W - 8, 22, s['frame'][3])
                for xx in range(x0 + 6, x1 - 8, 16):
                    op.glass(c, xx, t + 12, 14, 18)
                    self.panes.append((xx, t + 12, 14, 18, 'cool', h2(xx, i, self.seed) < 0.5))
                c.rect(x0 + 4, t + 32, W - 8, 2, CONCRETE[1])
                op.cast(c, x0 + 4, t + 34, W - 8, 2, 0.7)
            self.coping(CONCRETE)
            self.deck(None, TAR, CONCRETE)
            unit(c, x0 + W // 3, top - 2, 18, 8, 5, DOVE, louvres=True)
        else:
            fm.brick(c, x0, top, W, t0 - top, s['wall'])
            for i in range(1, self.floors):
                t, b = self.floor(i)
                c.rect(x0, b - 4, W, 3, LIMESTONE[1])
                c.rect(x0, b - 4, W, 1, LIMESTONE[0])
                for a, b_ in self.units:
                    n = 2 if b_ - a < 90 else 3
                    for j in range(n):
                        cx = a + round((b_ - a) * (j + 0.5) / n)
                        sash(self, cx, b - 9, 16, 28, s['sash'], LIMESTONE,
                             arch=s['wall'] if s.get('arched') else None)
            # roof: slate at moderate depth, stacks on the party walls
            depth = round(self.roof_depth * 0.72)
            hip_roof(c, x0 - 1, x1 + 1, top, depth, SLATE)
            c.rect(x0 - 2, top - 2, W + 4, 2, s['wall'][4])
            for xx in [a for a, _ in self.units[1:]] + ([x0 + 10] if len(self.units) == 1 else []):
                sx = max(x0 + 6, min(x1 - 20, xx - 7))
                c.rect(sx, top - 30, 14, 26, s['wall'][2])
                c.rect(sx, top - 30, 14, 2, s['wall'][1])
                c.rect(sx + 13, top - 30, 1, 26, s['wall'][4])
                c.rect(sx - 1, top - 32, 16, 3, LIMESTONE[2])
                self.smoke.append([sx + 6, top - 38, 'chimney'])
                for j in range(3):
                    c.rect(sx + 1 + j * 4, top - 37, 3, 5, TERRACOTTA[2 + j % 2])
                    c.rect(sx + 1 + j * 4, top - 37, 3, 1, TERRACOTTA[1])
        # the shopfronts
        for k, (a, b_) in enumerate(self.units):
            word, goods, bg, fg = HIGH_SHOPS[(k * 2 + self.seed + s.get('shift', 0)) % len(HIGH_SHOPS)]
            fy = t0 + 2
            if precinct:
                box_sign(self, a + 4, fy, b_ - a - 8, 14, word, bg, fg)
            else:
                for px0 in (a, b_ - 6):
                    raised(c, px0, fy, 6, base - fy, s['pilaster'], 2)
                    raised(c, px0 - 1, fy - 1, 8, 6, s['pilaster'], 2)
                c.rect(a + 6, fy, b_ - a - 12, 15, bg[3])
                board(self, a + 6, fy, b_ - a - 12, 15, word, bg, fg)
                c.rect(a - 1, fy - 3, b_ - a + 2, 2, s['pilaster'][1])
            gy = fy + 17
            dx = b_ - 16
            shopfront(self, a + 6, gy, dx - 13 - a - 6, base - gy, s['pilaster'] if not precinct else ALU,
                      s['pilaster'] if not precinct else CONCRETE, goods, transom=8)
            c.rect(dx - 13, gy, 26, base - gy, ROOM[6])
            glass_door(self, dx, base, 20, base - gy - 8, s['pilaster'] if not precinct else ALU)
            if not precinct and goods in ('counter', 'bread') and k % 2 == 0:
                awning(c, a + 6, gy + 1, dx - 13 - a - 6, bg, WHITE, depth=8)
        if precinct:
            slab(c, x0 - 3, t0 - 1, W + 6, CONCRETE, 5)
        self.foot(CONCRETE)


# ------------------------------------------------------------------ Lagos

LAGOS_SHOPS = [('CHEMIST', COBALT, WHITE), ('GOD IS GOOD', SAFFRON, CRIMSON), ('CHOP BAR', CRIMSON, WHITE),
               ('TAILOR', JADE, WHITE), ('PHOTO', INK, YELLOW), ('PROVISIONS', TURQ, INK), ('BOUTIQUE', HOTPINK, WHITE),
               ('SPARE PARTS', ORANGE, INK)]


def breeze(c, x, y, w, h, r):
    """A balustrade of breeze blocks: 8px blocks, each pierced in a cross."""
    c.rect(x, y, w, h, r[2])
    for by in range(y, y + h - 7, 8):
        for bx in range(x, x + w - 7, 8):
            c.rect(bx, by, 8, 1, r[1])
            c.rect(bx, by, 1, 8, r[1])
            c.rect(bx + 7, by, 1, 8, r[4])
            c.rect(bx + 2, by + 3, 4, 2, ROOM[6])
            c.rect(bx + 3, by + 2, 2, 4, ROOM[6])
    c.rect(x, y, w, 2, r[0])
    op.cast(c, x, y + h, w, 2, 0.7)


class Storey(Block):
    """A Lagos or Accra storey-building of 1955-1990: painted render, a
    balcony along every floor behind breeze blocks, louvred glass, shops
    below with their names painted on the wall, under a hipped iron roof."""
    FLOORS = dict(row=3, tall=4, shop=2, cottage=2, hut=2, stall=1, hall=3, wide=3)
    H0, H1, PARA, HEAD = 58, 46, 6, 40

    def plan(self):
        self.units = bays(self.x0, self.W, 56)
        a, b_ = self.units[-1]
        self.door_x, self.door_size = b_ - 14, (20, 44)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        wall = s['wall']
        stucco(c, x0, top, W, base - top, wall, 2, self.seed)
        for i in range(1, self.floors):
            t, b = self.floor(i)
            for k, (a, b_) in enumerate(self.units):
                self.storey_window(a + 10, b_ - a - 20, t + 5, b - t - 12, k, i)
            slab(c, x0 - 3, b - 3, W + 6, CONCRETE)
            breeze(c, x0 - 2, b - 19, W + 4, 16, s['breeze'])
        t0 = self.floor(0)[0]
        for k, (a, b_) in enumerate(self.units):
            word, bg, fg = LAGOS_SHOPS[(k * 3 + self.seed + s.get('shift', 0)) % len(LAGOS_SHOPS)]
            c.rect(a, t0, b_ - a, base - t0, bg[2])
            stucco(c, a, t0, b_ - a, 18, bg, 2, self.seed + k)
            self.sign(a + 2, t0 + 2, b_ - a - 4, 14, 'paint')
            sx, sw = a + 5, b_ - a - (30 if a <= self.door_x < b_ else 10)
            interior(c, sx, t0 + 22, sw, base - t0 - 22, ['shelves', 'racks', 'counter'][(k + self.seed) % 3], self.seed + k)
            self.panes.append((sx, t0 + 22, sw, base - t0 - 22, 'shop', True))
            for lx in (sx - 3, sx + sw):
                c.rect(lx, t0 + 22, 3, base - t0 - 22, STEEL[2])
                for yy in range(t0 + 24, base, 4):
                    c.rect(lx, yy, 3, 1, STEEL[4])
        dx = self.door_x - 10
        c.rect(dx, base - 44, 20, 44, s['frame'][3])
        c.rect(dx + 2, base - 42, 16, 40, s['frame'][2])
        for yy in range(base - 40, base - 4, 6):
            c.rect(dx + 3, yy, 14, 1, s['frame'][4])
        slab(c, x0 - 4, t0 + 18, W + 8, TIN, 3)
        # a hipped iron roof over a thin eave, rust bleeding from its nails
        c.rect(x0 - 4, top - 2, W + 8, 3, wall[4])
        rd = round(self.roof_depth * 0.8)
        ridge = hip_roof(c, x0 - 4, x1 + 4, top - 1, rd, s["roof"])
        for xx in range(x0, x1, 5):
            if h2(xx, 2, self.seed) < 0.3:
                ry = top - 4 - int(h2(xx, 3, self.seed) * (rd - 8))
                L = 2 + int(h2(xx, 4, self.seed) * 5)
                c.rect(xx, ry, 2, L, RUST[3])
                c.rect(xx, ry, 1, L, RUST[2])
        # the overhead tank on its steel stand, standing through the roof
        if W >= 80:
            tx, tb = x1 - 30, top - 6
            for px in (tx + 1, tx + 15):
                c.rect(px, tb - 18, 2, 18, INK[3])
            for x_, y_ in line(tx + 3, tb - 16, tx + 14, tb - 3):
                c.p(x_, y_, INK[3])
            c.rect(tx - 1, tb - 20, 20, 2, INK[2])
            unit(c, tx, tb - 20, 18, 14, 6, s['tank'])
            for xx in range(tx + 4, tx + 16, 5):
                c.rect(xx, tb - 34, 1, 14, s['tank'][4])
            aerial(c, x0 + W // 3, ridge + 4, 24)
        self.foot(CONCRETE)

    def storey_window(self, wx, ww, wy, wh, k, i):
        """Glass louvres (nako) in a painted frame, a wire screen on one
        half, and the burglar-proof bars over the lot."""
        c, s = self.c, self.s
        fr = s['frame']
        c.rect(wx - 2, wy - 2, ww + 4, wh + 4, fr[2])
        c.rect(wx - 2, wy - 2, ww + 4, 1, fr[1])
        c.rect(wx, wy, ww, wh, ROOM[6])
        half = ww // 2
        for yy in range(wy + 1, wy + wh - 1, 3):
            c.rect(wx + 1, yy, ww - 2, 1, GLASS[1])
            c.rect(wx + 1, yy + 1, ww - 2, 1, GLASS[3])
        if h2(k, i, self.seed) < 0.5:
            for yy in range(wy, wy + wh):
                for xx in range(wx + half, wx + ww):
                    if (xx + yy) % 2 == 0:
                        c.p(xx, yy, DOVE[4])
        c.rect(wx + half, wy, 1, wh, fr[3])
        op.reveal(c, wx, wy, ww, wh, 2)
        bars = s.get('bars', INK)
        for xx in range(wx + 2, wx + ww - 1, 4):
            c.rect(xx, wy - 1, 1, wh + 2, bars[2])
        for yy in (wy + 3, wy + wh - 4):
            c.rect(wx - 1, yy, ww + 2, 1, bars[2])
        for xx in range(wx + 4, wx + ww - 3, 8):
            for d in range(-2, 3):
                c.p(xx + d, wy + wh // 2 + abs(d) - 1, bars[1])
        self.panes.append((wx + 1, wy + 1, ww - 2, wh - 2, 'warm', h2(k, i, self.seed + 1) < 0.6))


# ------------------------------------------------------------------ Havana

HABANA_SHOPS = [('BODEGA', 'shelves', SAFFRON, CRIMSON), ('FARMACIA', 'shelves', JADE, WHITE), ('CAFE', 'counter', CRIMSON, WHITE),
                ('BARBERIA', 'empty', COBALT, WHITE), ('PELETERIA', 'racks', INK, GOLD), ('DULCERIA', 'bread', HOTPINK, WHITE)]


def fanlight(c, cx, y, w, cols):
    """A mediopunto: the half-wheel of coloured glass over a Havana door."""
    r = w // 2
    for dy in range(r):
        for dx in range(-r, r + 1):
            d = math.hypot(dx, dy)
            if d <= r:
                if d > r - 1.5:
                    c.p(cx + dx, y + r - dy, WHITE[1])
                else:
                    a = math.atan2(dy, dx)
                    c.p(cx + dx, y + r - dy, cols[int(a / math.pi * len(cols)) % len(cols)][2])
    c.rect(cx - r, y + r, w + 1, 1, WHITE[2])


class Habana(Block):
    """Havana, 1900-1959: a pastel front over portales, the arcade that
    shades the pavement, tall shuttered doors above with coloured glass
    fans and iron balconies; or Art Deco, stepped and lettered."""
    FLOORS = dict(row=2, tall=3, shop=2, cottage=1, hut=2, stall=1, hall=3, wide=2)
    H0, H1, PARA, HEAD = 66, 54, 18, 22

    def plan(self):
        self.bays = bays(self.x0, self.W, 40)
        a, b_ = self.bays[0]
        self.door_x, self.door_size = (a + b_) // 2, (22, 46)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        wall, deco = s['wall'], s.get('deco')
        stucco(c, x0, top, W, base - top, wall, 2, self.seed)
        if not deco:
            peel(c, x0 + 2, top + 2, W - 4, self.floor(0)[0] - top - 4, wall, s['under'], self.seed, max(3, W // 24))
        cols = [CRIMSON, COBALT, SAFFRON, JADE]
        for i in range(1, self.floors):
            t, b = self.floor(i)
            c.rect(x0, b - 3, W, 3, wall[1])
            for k, (a, b_) in enumerate(self.bays):
                cx = (a + b_) // 2
                dw, dh = 18, 36
                dx, dy = cx - dw // 2, b - 6 - dh
                if deco:
                    c.rect(dx - 1, dy, dw + 2, dh, s['trim'][3])
                    op.glass(c, dx + 1, dy + 2, dw - 2, dh - 4)
                    for yy in range(dy + 8, dy + dh, 8):
                        c.rect(dx + 1, yy, dw - 2, 1, s['trim'][2])
                    self.panes.append((dx + 1, dy + 2, dw - 2, dh - 4, 'warm', h2(k, i, self.seed) < 0.55))
                else:
                    fanlight(c, cx, dy - 10, dw, cols[k % 2:] + cols[:k % 2])
                    c.rect(dx, dy, dw, dh, ROOM[6])
                    louvres(c, dx, dy, dw // 2, dh, s['shutter'])
                    if h2(k, i, self.seed) < 0.5:
                        louvres(c, dx + dw // 2, dy, dw // 2, dh, s['shutter'])
                    else:
                        self.panes.append((dx + dw // 2, dy, dw // 2, dh, 'warm', True))
                    op.reveal(c, dx, dy, dw, dh, 2)
                    slab(c, dx - 5, b - 6, dw + 10, wall, 3)
                    railing(c, dx - 5, b - 18, dw + 10, 12, INK)
                    for xx in range(dx - 4, dx + dw + 4, 3):
                        c.p(xx, b - 12 + (xx % 6 == 0), INK[1])
        # portales: arches across the pavement, shops in their shade
        t0 = self.floor(0)[0]
        spring = t0 + 18
        for k, (a, b_) in enumerate(self.bays):
            c.rect(a, t0 + 8, b_ - a, base - t0 - 8, ROOM[4])
            c.rect(a, t0 + 8, b_ - a, 6, ROOM[5])
            sx, sw = a + 9, b_ - a - 18
            if a <= self.door_x < b_:
                c.rect(self.door_x - 11, base - 46, 22, 46, s['shutter'][4])
                for yy in range(base - 44, base - 2, 6):
                    c.rect(self.door_x - 9, yy, 18, 4, s['shutter'][3])
                continue
            word, goods, bg, fg = HABANA_SHOPS[(k + self.seed + s.get('shift', 0)) % len(HABANA_SHOPS)]
            interior(c, sx, spring + 12, sw, base - spring - 12, goods, self.seed + k)
            self.panes.append((sx, spring + 12, sw, base - spring - 12, 'shop', True))
            board(self, sx - 2, spring, sw + 4, 10, word, bg, fg)
        for k, (a, b_) in enumerate(self.bays):
            r = (b_ - a) // 2 - 4
            cx = (a + b_) // 2
            for dx in range(-r - 4, r + 5):
                if abs(dx) > r:
                    continue
                dy = round(math.sqrt(max(0, r * r - dx * dx)) * 0.7)
                c.rect(cx + dx, t0, 1, spring - dy - t0 + 4, wall[2])
                c.p(cx + dx, spring - dy + 4, wall[4])
        for xx in [a for a, _ in self.bays] + [x1 - 7]:
            raised(c, xx, t0, 7, base - t0, wall, 2)
            c.rect(xx - 1, spring + 2, 9, 3, wall[1])
            cast_right(c, xx + 7, spring + 5, base - spring - 5, 3)
        c.rect(x0, t0, W, 3, wall[1])
        # top: a balustrade, or a stepped deco parapet with a name in neon
        if deco:
            mid = (x0 + x1) // 2
            for j, w_ in enumerate((W, W * 2 // 3, W // 3)):
                c.rect(mid - w_ // 2, top - j * 8, w_, 8, wall[1 + (j % 2)])
                c.rect(mid - w_ // 2, top - j * 8, w_, 1, wall[0])
            if self.floors > 1:
                nw = min(W - 16, 64)
                self.sign(mid - nw // 2, top + 3, nw, 14, 'neon')
        else:
            c.rect(x0, top - 10, W, 10, wall[1])
            for xx in range(x0 + 3, x1 - 3, 6):
                c.rect(xx, top - 8, 3, 8, wall[0])
                c.rect(xx + 2, top - 8, 1, 8, wall[3])
            c.rect(x0 - 1, top - 12, W + 2, 3, wall[0])
        y1 = top - (16 if deco else 10)
        y0 = self.deck(None, CONCRETE, wall, y=y1, furnish=False)
        # the azotea: a tank on its stand, the wash, and a loft of pigeons
        D = y1 - y0
        tx = x0 + 8
        c.rect(tx - 1, y0 + min(D - 4, 24) - 6, 18, 6, CONCRETE[3])
        c.rect(tx - 1, y0 + min(D - 4, 24) - 6, 18, 1, CONCRETE[1])
        cylinder(c, tx, y0 + min(D - 4, 24) - 6, 16, 14, DOVE, lid=DOVE[4])
        cast_right(c, tx + 16, y0 + min(D - 4, 24) - 24, 22, 3, 0.66)
        if W >= 96:
            lx = x1 - 34
            pigeon_loft(self, lx, y0 + min(D - 6, 32))
            if lx - tx >= 52:
                washline(self, tx + 24, lx - 6, y0 + min(D - 6, 30))
        self.foot(LIMESTONE)


# ------------------------------------------------------------------ California

MISSION_SHOPS = [('BOOKS', 'books', TERRA, OXBLOOD), ('CAFE', 'counter', JADE, CREAM), ('BAKERY', 'bread', SAFFRON, OXBLOOD),
                 ('FLORIST', 'shelves', HOTPINK, WHITE), ('RECORDS', 'racks', COBALT, WHITE), ('SURF SHOP', 'racks', TURQ, INK)]


class Mission(Block):
    """California's Spanish Colonial Revival, 1915-1940: white stucco, a
    pent roof of red barrel tile over arched shop windows, Malibu tile on
    the stallrisers, iron grilles and bracket signs; a tile-roofed tower on
    the larger ones."""
    FLOORS = dict(row=1, tall=2, shop=1, cottage=1, hut=1, stall=1, hall=2, wide=1)
    H0, H1, PARA, HEAD = 66, 48, 26, 40

    def plan(self):
        self.units = bays(self.x0, self.W, 64)
        a, b_ = self.units[0]
        self.door_x, self.door_size = b_ - 15, (20, 46)
        self.tower = self.form in ('hall', 'tall') and self.W >= 128

    def headroom(self):
        return (62 if self.form in ('hall', 'tall') else self.HEAD) + self.roof_depth - 14

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        wall = s['wall']
        stucco(c, x0, top, W, base - top, wall, 2, self.seed)
        t0 = self.floor(0)[0]
        tile = MALIBU[self.seed % 3]
        if self.floors > 1:
            for i in range(1, self.floors):
                t, b = self.floor(i)
                for k, (a, b_) in enumerate(self.units):
                    for j in range(2):
                        cx = a + (b_ - a) * (j * 2 + 1) // 4
                        sy = b - 20
                        c.rect(cx - 7, sy - 26, 14, 26, ROOM[6])
                        op.glass(c, cx - 5, sy - 24, 10, 22)
                        op.reveal(c, cx - 7, sy - 26, 14, 26, 2)
                        self.panes.append((cx - 5, sy - 24, 10, 22, 'warm', h2(cx, i, self.seed) < 0.5))
                        c.rect(cx - 9, sy, 18, 2, s['iron'][2])
                        for xx in range(cx - 9, cx + 9, 3):
                            c.rect(xx, sy - 6, 1, 6, s['iron'][2])
                        c.rect(cx - 9, sy - 7, 18, 1, s['iron'][1])
        # the pent roof of barrel tile along the front
        py = t0 - 2
        fm.pantiles(c, x0 - 3, py - 14, W + 6, 14, TERRACOTTA)
        c.rect(x0 - 3, py, W + 6, 2, TERRACOTTA[4])
        op.cast(c, x0, py + 2, W, 4, 0.55)
        for k, (a, b_) in enumerate(self.units):
            word, goods, bg, fg = MISSION_SHOPS[(k + self.seed + s.get('shift', 0)) % len(MISSION_SHOPS)]
            dx = b_ - 15
            wx, ww = a + 6, dx - 12 - a - 6
            ay = t0 + 10
            r = ww // 2
            for xx in range(wx, wx + ww):
                d = xx - (wx + r)
                lift = round(math.sqrt(max(0, r * r - d * d)) * 0.45)
                c.rect(xx, ay + 10 - lift, 1, base - 10 - ay - 10 + lift, ROOM[6])
            interior(c, wx + 2, ay + 12, ww - 4, base - ay - 22, goods, self.seed + k)
            reflect(c, wx + 2, ay + 12, ww - 4, base - ay - 22, TINT['blue'], k)
            op.reveal(c, wx, ay + 6, ww, base - ay - 16, 2)
            self.panes.append((wx + 2, ay + 12, ww - 4, base - ay - 22, 'shop', True))
            for xx in range(wx, wx + ww, 4):
                for yy in range(base - 10, base):
                    c.p(xx + (yy % 2), yy, tile[1 + ((xx // 4 + yy // 4) % 2)])
            c.rect(wx, base - 10, ww, 1, WHITE[1])
            c.rect(dx - 10, base - 46, 20, 46, s['door'][3])
            c.rect(dx - 8, base - 44, 16, 42, s['door'][2])
            for yy in (base - 40, base - 24):
                c.rect(dx - 6, yy, 12, 12, s['door'][3])
            c.rect(dx + 5, base - 24, 2, 3, GOLD[1])
            self.sign(wx + 2, ay, ww - 4, 9, 'paint')
            if k % 2 == 0 and ww > 30:
                bx = dx + 12
                c.rect(bx, t0 + 8, 10, 1, s['iron'][2])
                board(self, bx - 2, t0 + 11, 14, 12, word[0], bg, fg, s['iron'])
            self.lamp(dx, base - 52)
        # parapet: a curved mission gable over the middle, and maybe a tower
        self.deck(None, TAR, wall, y=top - 2)
        mid = (x0 + x1) // 2
        gw = min(W - 20, 72)
        for dx in range(-gw // 2, gw // 2):
            t = dx / (gw / 2)
            rise = round(14 * (1 - t * t) ** 0.6) + (6 if abs(dx) < 5 else 0)
            c.rect(mid + dx, top - rise, 1, rise, wall[2])
            c.p(mid + dx, top - rise, wall[0])
        c.rect(x0 - 1, top - 2, W + 2, 2, wall[1])
        c.rect(mid - 3, top - 14, 6, 6, tile[2])
        c.rect(mid - 2, top - 13, 4, 4, tile[1])
        if self.tower:
            tx = x1 - 34
            c.rect(tx, top - 40, 26, 40, wall[2])
            c.rect(tx, top - 40, 1, 40, wall[1])
            c.rect(tx + 25, top - 40, 1, 40, wall[4])
            for ox in (tx + 5, tx + 15):
                c.rect(ox, top - 34, 6, 12, ROOM[6])
                c.rect(ox, top - 36, 6, 2, ROOM[5])
            hip_roof(c, tx - 3, tx + 29, top - 40, 16, TERRACOTTA)
        self.foot(CONCRETE)


# ------------------------------------------------------------------ the walk-up

WALKUP_SHOPS = [('DELI', 'counter', CRIMSON, WHITE), ('GROCERY', 'shelves', JADE, WHITE), ('LAUNDROMAT', 'racks', AZURE, WHITE),
                ('PIZZA', 'counter', RED, WHITE), ('LIQUORS', 'shelves', INK, YELLOW), ('SHOE REPAIR', 'racks', OXBLOOD, CREAM)]


def fire_escape(c, x, w, floors, r=INK):
    """Platforms at each floor, ladders zigzagging between them."""
    for i, (t, b) in enumerate(floors):
        y = b - 8
        op.cast(c, x + 1, y + 3, w, 2, 0.56)
        c.rect(x, y, w, 3, r[4])
        c.rect(x, y, w, 1, r[1])
        c.rect(x, y + 1, w, 1, r[2])
        c.rect(x, y - 10, w, 1, r[1])
        c.rect(x, y - 9, w, 1, r[4])
        for xx in range(x, x + w, 3):
            c.rect(xx, y - 9, 1, 9, r[4])
        c.rect(x + w - 1, y - 9, 1, 9, r[4])
        if i + 1 < len(floors):
            ny = floors[i + 1][1] - 8
            ax, bx = (x + 3, x + w - 6) if i % 2 else (x + w - 6, x + 3)
            for idx, (x_, y_) in enumerate(line(ax, y, bx, ny + 3)):
                c.rect(x_, y_, 2, 2, r[4])
                c.p(x_, y_, r[1] if idx % 3 == 0 else r[2])


class Walkup(Block):
    """The New York walk-up of 1890-1930 and its brownstone neighbour: brick
    with stone lintels and a pressed-metal cornice, fire escapes down the
    front, a shop at the foot and a wooden tank on the roof; or brownstone
    with a high stoop."""
    # cottage and hut are the tenement on a 25-foot lot, five and six storeys
    FLOORS = dict(row=4, tall=5, shop=4, cottage=5, hut=6, stall=1, hall=5, wide=4)
    H0, H1, PARA, HEAD = 56, 44, 18, 40

    def plan(self):
        self.brown = self.s.get('kind') == 'brownstone'
        self.bays = bays(self.x0, self.W, 26)
        mid = self.bays[len(self.bays) // 2]
        self.door_x = (mid[0] + mid[1]) // 2 if not self.brown else self.bays[0][0] + 16
        self.door_size = (20, 44)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        brown = self.brown
        wall = BROWNSTONE if brown else s['wall']
        if brown:
            stucco(c, x0, top, W, base - top, wall, 2, self.seed)
            for yy in range(top + 6, base, 9):
                c.rect(x0, yy, W, 1, wall[3])
        else:
            fm.brick(c, x0, top, W, base - top, wall)
        stone = LIMESTONE if not brown else BROWNSTONE
        for i in range(1, self.floors):
            t, b = self.floor(i)
            for k, (a, b_) in enumerate(self.bays):
                cx = (a + b_) // 2
                sash(self, cx, b - 8, 14, 28, s['sash'], stone)
        if not brown and self.floors > 2 and W >= 96:
            span = self.bays[1][0] - 4, self.bays[2][1] + 4 if len(self.bays) > 2 else self.bays[-1][1]
            fire_escape(c, span[0], span[1] - span[0], [self.floor(i) for i in range(1, self.floors)])
        # cornice
        c.rect(x0 - 3, top, W + 6, 8, s['cornice'][2])
        c.rect(x0 - 3, top, W + 6, 1, s['cornice'][0])
        c.rect(x0 - 3, top + 7, W + 6, 1, s['cornice'][4])
        for xx in range(x0, x1, 12):
            raised(c, xx, top + 8, 4, 7, s['cornice'], 2)
        op.cast(c, x0, top + 15, W, 3, 0.6)
        t0 = self.floor(0)[0]
        if brown:
            dx = self.door_x
            for j in range(6):
                c.rect(dx - 13 - j, base - 18 + j * 3, 26 + 2 * j, 3, wall[1 + (j % 2)])
                c.rect(dx - 13 - j, base - 18 + j * 3, 26 + 2 * j, 1, wall[0])
            c.rect(dx - 10, base - 62, 20, 44, WOOD[3])
            c.rect(dx - 8, base - 60, 7, 40, WOOD[2])
            c.rect(dx + 1, base - 60, 7, 40, WOOD[2])
            raised(c, dx - 14, base - 68, 28, 6, wall, 2)
            for side in (-1, 1):
                for x_, y_ in line(dx + side * 14, base - 24, dx + side * 20, base - 4):
                    c.rect(x_, y_ - 8, 1, 8, INK[2])
            self.lamp(dx - 16, base - 52)
            for k, (a, b_) in enumerate(self.bays[1:]):
                cx = (a + b_) // 2
                sash(self, cx, base - 22, 14, 26, s['sash'], stone)
        else:
            c.rect(x0, t0, W, 4, s['cornice'][2])
            c.rect(x0, t0, W, 1, s['cornice'][1])
            dx = self.door_x
            for k, (a, b_) in enumerate(self.bays):
                if a <= dx < b_:
                    c.rect(dx - 10, base - 44, 20, 44, s['cornice'][3])
                    op.glass(c, dx - 7, base - 41, 14, 18)
                    c.rect(dx + 4, base - 20, 2, 3, GOLD[1])
                    self.lamp(dx, base - 48)
            left = [(a, b_) for a, b_ in self.bays if b_ <= dx - 10]
            right = [(a, b_) for a, b_ in self.bays if a >= dx + 10]
            for k, run in enumerate((left, right)):
                if not run:
                    continue
                a, b_ = run[0][0], run[-1][1]
                if b_ - a < 24:
                    continue
                word, goods, bg, fg = WALKUP_SHOPS[(k + self.seed + s.get('shift', 0)) % len(WALKUP_SHOPS)]
                box_sign(self, a + 3, t0 + 5, b_ - a - 6, 13, word, bg, fg)
                shopfront(self, a + 3, t0 + 20, b_ - a - 6, base - t0 - 20, s['cornice'], s['cornice'], goods, transom=0)
                if k == 0:
                    awning(c, a + 3, t0 + 21, b_ - a - 6, bg, WHITE, depth=7)
        y0 = self.deck(None, TAR, s['cornice'], y=top, clear=[(x0 + W * 2 // 3 - 12, x0 + W * 2 // 3 + 12)], hvac=False)
        if W >= 96:
            pr.water_tank(c, x0 + W * 2 // 3, y0 + min(30, self.roof_depth - 8) - 4, R=9, H=15, legs=9, ground=TAR)
        vent(c, x0 + 12, top - 4)
        self.foot(CONCRETE)


# ------------------------------------------------------------------ the roadside

class GasStation(Block):
    """A filling station of the sixties to eighties: a canopy on two posts
    over the pumps, the office and service bays beside it, and the price
    on a pole sign."""
    FLOORS = dict(row=1, tall=1, shop=1, cottage=1, hut=1, stall=1, hall=1, wide=1)
    H0, PARA, HEAD = 52, 8, 64

    def margins(self):
        return 0, 0

    def plan(self):
        W = self.W
        self.canopy = (self.x0, self.x0 + max(64, W * 11 // 20))
        self.door_x, self.door_size = self.canopy[1] + 18, (20, 44)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        brand, ink = s['brand'], s['ink']
        a, b_ = self.canopy
        # office and bays
        ox = b_ + 4
        cmu(c, ox, top, x1 - ox, base - top, WHITE, 1)
        c.rect(ox, top, x1 - ox, 6, brand[2])
        c.rect(ox, top, x1 - ox, 1, brand[1])
        glass_door(self, self.door_x, base, 20, 40, ALU)
        if x1 - ox > 70:
            for bx in range(self.door_x + 16, x1 - 30, 34):
                c.rect(bx, base - 40, 30, 40, ALU[2])
                for yy in range(base - 38, base, 4):
                    c.rect(bx + 1, yy, 28, 1, ALU[3])
                op.glass(c, bx + 3, base - 32, 24, 5)
        if ox + 2 < self.door_x - 16:
            shopfront(self, ox + 2, base - 38, self.door_x - 14 - ox - 2, 38, ALU, WHITE, 'shelves', transom=0)
        self.deck(None, GRAVEL, WHITE)
        # the canopy, seen from above, on its posts
        cy = base - 48
        for px0 in (a + 8, b_ - 12):
            c.rect(px0, cy, 4, 48, WHITE[2])
            c.rect(px0, cy, 1, 48, WHITE[1])
        for k, px0 in enumerate(range(a + 18, b_ - 16, 22)):
            c.rect(px0, base - 22, 10, 22, brand[2])
            c.rect(px0, base - 22, 10, 1, brand[1])
            c.rect(px0 + 2, base - 19, 6, 5, INK[4])
            text(c, px0 + 2, base - 18, str(k + 1), YELLOW[1])
            c.rect(px0 + 10, base - 16, 2, 10, INK[3])
            c.rect(px0 - 2, base - 3, 14, 3, CONCRETE[2])
        c.rect(a - 4, cy - 18, b_ - a + 8, 12, WHITE[1])
        c.rect(a - 4, cy - 18, b_ - a + 8, 1, WHITE[0])
        c.rect(a - 4, cy - 6, b_ - a + 8, 8, brand[2])
        c.rect(a - 4, cy - 6, b_ - a + 8, 1, brand[1])
        c.rect(a - 4, cy + 1, b_ - a + 8, 1, brand[4])
        name = s['name']
        for lx in range(a + 6, b_ - 4, 14):
            self.lamp(lx, cy + 3, 'shop')
        op.cast(c, a - 4, cy + 2, b_ - a + 8, 6, 0.55)
        # the pole sign with the price
        px0 = a + 2
        c.rect(px0 + 7, cy - 60, 3, 42, STEEL[3])
        raised(c, px0, cy - 74, 18, 16, brand, 2)
        c.rect(px0 + 2, cy - 72, 14, 12, WHITE[1])
        text(c, px0 + 3, cy - 69, name[:3], brand[3])
        raised(c, px0, cy - 58, 18, 10, INK, 2)
        price = str(s.get('price', 119))
        text(c, px0 + 2, cy - 56, price, YELLOW[1])
        self.signs.append((px0 + 1, cy - 73, 16, 24))
        self.foot(CONCRETE)


class DriveIn(Block):
    """A burger drive-in of 1950-1975: a glass stand under an angled roof,
    walk-up windows, a striped fascia and a neon arrow on a pole."""
    FLOORS = dict(row=1, tall=1, shop=1, cottage=1, hut=1, stall=1, hall=1, wide=1)
    H0, PARA, HEAD = 50, 14, 70

    def plan(self):
        self.door_x, self.door_size = self.x0 + self.W // 2, (20, 42)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        col, ink = s['colour'], s['ink']
        c.rect(x0, top + self.para, W, base - top - self.para, WHITE[2])
        for xx in range(x0 + 4, x1 - 20, 22):
            c.rect(xx, base - 40, 18, 28, ALU[3])
            interior(c, xx + 2, base - 38, 14, 24, 'counter', self.seed + xx)
            self.panes.append((xx + 2, base - 38, 14, 24, 'shop', True))
            c.rect(xx - 1, base - 12, 20, 3, ALU[1])
        for xx in range(x0, x1):
            u = ((xx - x0) // 6) % 2
            c.rect(xx, base - 9, 1, 9, col[2] if u else WHITE[1])
        self.deck(self.roof_depth - 8, GRAVEL, WHITE, y=top + 1)
        # the angled roof, its underside lit
        for i in range(self.para):
            c.rect(x0 - 6 + i // 2, top + i, W + 12 - i, 1, col[1 if i < 4 else 2])
        c.rect(x0 - 6, top, W + 12, 1, col[0])
        self.sign(x0 + 2, top + 1, W - 4, 13, 'paint', 'diner')
        self.lamp(x0 + W // 4, top + self.para + 2, 'shop')
        self.lamp(x0 + 3 * W // 4, top + self.para + 2, 'shop')
        # the pole and its arrow
        px0 = x1 - 8
        c.rect(px0, top - 50, 3, 50, STEEL[3])
        c.rect(px0, top - 50, 1, 50, STEEL[1])
        aw = 40
        ax = px0 - aw + 6
        ay = top - 64
        raised(c, ax, ay, aw, 14, col, 2)
        c.rect(ax + 2, ay + 2, aw - 4, 10, ink[3])
        pts = [(ax + 4 + d, ay + 7) for d in range(aw - 14)]
        tip = ax + aw - 8
        for d in range(5):
            pts += [(tip - d, ay + 7 - d), (tip - d, ay + 7 + d)]
        self.tube(pts, s.get('neon', 'red'), 'arrow', 'blink')
        self.bulb_row([(ax + 1, yy) for yy in range(ay + 1, ay + 13, 3)] +
                      [(ax + aw - 2, yy) for yy in range(ay + 1, ay + 13, 3)], 'bulbs')
        self.foot(CONCRETE)


class Market(Block):
    """A supermarket of 1955-1990: a long low box, glass along the front with
    the week's specials pasted on it, big letters on the fascia, the carts
    nested by the door."""
    FLOORS = dict(row=1, tall=1, shop=1, cottage=1, hut=1, stall=1, hall=1, wide=1)
    H0, PARA, HEAD = 60, 26, 22

    def plan(self):
        self.door_x, self.door_size = self.x0 + self.W // 3, (24, 44)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        face, ink = s['face'], s['ink']
        cmu(c, x0, top, W, base - top, s['wall'], 2)
        c.rect(x0 - 2, top, W + 4, self.para, face[2])
        c.rect(x0 - 2, top, W + 4, 1, face[1])
        c.rect(x0 - 2, top + self.para - 1, W + 4, 1, face[4])
        self.sign(x0 + 6, top + 4, W - 12, self.para - 8, 'paint', 'grocery')
        op.cast(c, x0, top + self.para, W, 3, 0.6)
        gy = top + self.para + 6
        shopfront(self, x0 + 4, gy, W - 8, base - gy, ALU, s['wall'], 'shelves', transom=0, pitch=20)
        for k, px0 in enumerate(range(x0 + 10, x1 - 20, 30)):
            if abs(px0 - self.door_x) < 24:
                continue
            c.rect(px0, gy + 6, 19, 12, WHITE[1])
            c.rect(px0 + 1, gy + 7, 17, 4, [RED, face, YELLOW][k % 3][2])
            text(c, px0 + 2, gy + 12, ['SALE', 'BUY', 'DEAL'][k % 3], RED[3])
        c.rect(self.door_x - 13, gy, 26, base - gy, ROOM[6])
        glass_door(self, self.door_x, base, 24, base - gy - 4, ALU)
        cx = self.door_x + 18
        for j in range(4):
            for x_, y_ in ((cx + j * 3, base - 12), (cx + j * 3 + 9, base - 12)):
                c.p(x_, y_, STEEL[1])
            c.rect(cx + j * 3, base - 12, 1, 10, STEEL[2])
        c.rect(cx, base - 12, 20, 1, STEEL[1])
        c.rect(cx, base - 6, 20, 1, STEEL[2])
        self.deck(None, GRAVEL, s['wall'], y=top)
        unit(c, x0 + W // 4, top - 2, 22, 9, 6, DOVE, fan=True)
        unit(c, x0 + 3 * W // 4 - 22, top - 2, 22, 9, 6, DOVE, fan=True)
        self.foot(CONCRETE)


# ------------------------------------------------------------------ midcentury America (1930s-1960s)

VERDIGRIS = ramp(168, 0.08, lift=-0.06)
VITROLITE_JADE = ramp(164, 0.11, lift=-0.16)
VITROLITE_OX = ramp(18, 0.11, lift=-0.20)
VITROLITE_NAVY = ramp(242, 0.10, lift=-0.18)
GLASSBLOCK = ramp(188, 0.08, lift=0.06)


def _chicago_window(b, cx, sill, w, h, frame=BRONZE, trim=LIMESTONE):
    """Wide three-part Chicago School window: broad fixed center pane flanked by two narrow sashes."""
    c = b.c
    x, y = cx - w // 2, sill - h
    op.raised(c, x - 2, y - 3, w + 4, h + 3, trim, 1)
    c.rect(x - 3, y - 4, w + 6, 2, trim[0])
    c.rect(x - 3, y - 2, w + 6, 1, trim[4])
    op.cast(c, x - 2, y - 1, w + 4, 2, 0.64)
    c.rect(x, y, w, h, frame[4])
    c.rect(x, y, w, 2, frame[5])
    c.rect(x, y, 2, h, frame[5])
    side = max(4, w // 4)
    g = TINT['blue']
    panes = [(x + 2, side - 2), (x + side + 1, w - 2 * side - 2), (x + w - side, side - 2)]
    for pi, (px, pw) in enumerate(panes):
        if pw < 2:
            continue
        for yy in range(y + 2, y + h - 2):
            by = yy - (y + 2)
            for xx in range(px, px + pw):
                ax = xx - px
                if by < 2:
                    col = g[6] if ax < 2 else g[5]
                elif by in (3, 4, 5):
                    col = g[1] if pi == 1 else g[2]
                elif by < (h - 4) // 2:
                    col = g[3] if pi == 1 else g[4]
                else:
                    col = g[5] if (ax + by) % 7 else g[4]
                if ax == 0:
                    col = g[6]
                c.p(xx, yy, col)
        # Side sash meeting bars; center pane stays uninterrupted plate glass.
        if pi != 1:
            c.rect(px, y + h // 2, pw, 1, frame[1])
            c.rect(px, y + h // 2 + 1, pw, 1, frame[5])
    # Mullions dividing the three parts.
    for mx in (x + side, x + w - side - 1):
        c.rect(mx, y + 1, 1, h - 2, frame[1])
    c.rect(x - 3, sill, w + 6, 2, trim[0])
    c.rect(x - 3, sill + 2, w + 6, 1, trim[3])
    op.cast(c, x - 2, sill + 3, w + 4, 2, 0.66)
    b.panes.append((x + 2, y + 2, w - 4, h - 4, 'office', h2(cx, sill, b.seed + 5) < 0.62))


def _glass_block(b, x, y, w, h):
    """Translucent Streamline Moderne glass-block vertical light strip."""
    c = b.c
    c.rect(x - 1, y - 1, w + 2, h + 2, LIMESTONE[3])
    c.rect(x - 1, y - 1, w + 2, 1, LIMESTONE[5])
    for yy in range(y, y + h):
        by = (yy - y) % 5
        for xx in range(x, x + w):
            bx = (xx - x) % 5
            if bx == 4 or by == 4:
                col = GLASSBLOCK[4]
            elif bx == 0 or by == 0:
                col = GLASSBLOCK[0]
            elif bx == 1 and by == 1:
                col = GLASSBLOCK[1]
            else:
                col = GLASSBLOCK[2] if ((xx // 5 + yy // 5) % 2 == 0) else GLASSBLOCK[3]
            c.p(xx, yy, col)
    b.panes.append((x, y, w, h, 'warm', True))


def _vertical_blade(b, x, y, word, bg, fg, neon_col):
    """Projecting vertical neon blade sign on iron brackets."""
    c = b.c
    w = 13
    h = len(word) * 8 + 10
    c.rect(x - 4, y + 4, 4, 2, INK[4])
    c.rect(x - 4, y + h - 6, 4, 2, INK[4])
    op.cast(c, x + 2, y + 2, w + 1, h, 0.56)
    c.rect(x, y, w, h, bg[3])
    c.rect(x, y, w, 1, ALU[0])
    c.rect(x, y, 1, h, ALU[1])
    c.rect(x + w - 1, y, 1, h, bg[5])
    c.rect(x, y + h - 1, w, 1, bg[5])
    pts = []
    for i, ch in enumerate(word):
        ly = y + 5 + i * 8
        tw = text_w(ch)
        lx = x + (w - tw) // 2
        text(c, lx, ly, ch, fg[0])
        pts.append((lx + tw // 2, ly + 2))
    b.tube(pts, neon_col, f'blade-{x}', mode='steady')


class ChicagoLoft(Block):
    """Chicago School steel-frame commercial & office tower (1895-1940):
    rusticated stone retail base, continuous terracotta/brick piers framing
    wide three-part Chicago windows, topped by a bold projecting cornice."""
    FLOORS = dict(row=5, tall=7, wide=6, hall=6, shop=4, cottage=5, hut=5, stall=1)
    H0, H1, PARA, HEAD = 58, 40, 20, 46

    def plan(self):
        pitch = 38 if self.W >= 112 else 30
        self.bays = bays(self.x0 + 4, self.W - 8, pitch)
        mid = self.bays[len(self.bays) // 2]
        self.door_x = (mid[0] + mid[1]) // 2
        self.door_size = (24, 46)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        wall, base_r, corn, trim = s['wall'], s['base'], s['cornice'], s['trim']
        t0 = self.floor(0)[0]
        # Upper masonry shaft
        if s.get('brick'):
            fm.brick(c, x0, top, W, t0 - top, wall)
        else:
            panels(c, x0, top, W, t0 - top, wall, 22, 10, 2, self.seed)
        # Rusticated limestone/granite ground-floor arcade
        panels(c, x0, t0, W, base - t0, base_r, 18, 9, 2, self.seed + 3)
        for yy in range(t0 + 9, base, 9):
            c.rect(x0, yy, W, 1, base_r[4])
        # Heavy belt course separating retail arcade from upper piers
        c.rect(x0 - 2, t0 - 3, W + 4, 5, trim[1])
        c.rect(x0 - 2, t0 - 3, W + 4, 1, trim[0])
        c.rect(x0 - 2, t0 + 1, W + 4, 1, trim[4])
        op.cast(c, x0, t0 + 2, W, 3, 0.58)
        # Continuous vertical masonry piers + recessed dark spandrels + Chicago windows
        for a, b_ in self.bays:
            c.rect(a - 2, top + 14, 4, t0 - top - 17, wall[2])
            c.rect(a - 2, top + 14, 1, t0 - top - 17, wall[0])
            c.rect(a + 1, top + 14, 1, t0 - top - 17, wall[4])
        c.rect(x1 - 5, top + 14, 4, t0 - top - 17, wall[3])
        c.rect(x1 - 2, top + 14, 1, t0 - top - 17, wall[5])
        for i in range(1, self.floors):
            t, b = self.floor(i)
            for a, b_ in self.bays:
                cx = (a + b_) // 2
                ww = min(28, max(16, b_ - a - 8))
                # Dark recessed spandrel band under each upper Chicago window
                c.rect(cx - ww // 2, b - 7, ww, 6, wall[4])
                c.rect(cx - ww // 2, b - 7, ww, 1, wall[5])
                _chicago_window(self, cx, b - 7, ww, 26, s['frame'], trim)
        # Bold projecting Chicago cornice with dentil frieze & brackets
        c.rect(x0 - 5, top, W + 10, 9, corn[2])
        c.rect(x0 - 5, top, W + 10, 2, corn[0])
        c.rect(x0 - 5, top + 8, W + 10, 2, corn[5])
        for xx in range(x0 - 2, x1 + 2, 9):
            raised(c, xx, top + 10, 4, 6, corn, 2)
        op.cast(c, x0, top + 16, W, 4, 0.56)
        # Ground-floor grand arched entrance + plate-glass display bays
        dx = self.door_x
        for a, b_ in self.bays:
            if a <= dx < b_:
                ex = dx - 14
                op.raised(c, ex - 2, base - 50, 32, 50, base_r, 1)
                c.rect(ex, base - 48, 28, 48, BRONZE[4])
                glass_door(self, dx, base, 22, 44, BRONZE, kind='office')
                c.rect(ex + 2, base - 47, 24, 3, GOLD[1])
                self.lamp(ex - 2, base - 38)
                self.lamp(ex + 30, base - 38)
            else:
                sw = b_ - a - 6
                if sw >= 18:
                    shopfront(self, a + 3, t0 + 8, sw, base - t0 - 8, BRONZE, base_r,
                              ('shelves', 'counter', 'racks')[a % 3], transom=7)
                    if s.get('awning'):
                        awning(c, a + 3, t0 + 16, sw, s['awning'][0], s['awning'][1], depth=6)
        y0 = self.deck(None, TAR, trim, y=top, clear=[(x0 + W * 2 // 3 - 12, x0 + W * 2 // 3 + 12)], hvac=False)
        if W >= 112 and self.floors >= 5:
            pr.water_tank(c, x0 + W * 2 // 3, y0 + min(30, self.roof_depth - 8) - 4, R=9, H=15, legs=9, ground=TAR)
        self.foot(CONCRETE)


class Moderne(Block):
    """Streamline Moderne / Art Deco low-rise commercial block (1930-1955):
    smooth limestone or stucco, stepped fluted pylon, chrome speed-lines,
    translucent glass-block stair tower, Vitrolite glass storefront and
    vertical neon blade sign."""
    FLOORS = dict(row=2, tall=3, wide=2, hall=3, shop=2, cottage=2, hut=2, stall=1)
    H0, H1, PARA, HEAD = 58, 44, 24, 36

    def plan(self):
        self.bays = bays(self.x0 + 6, self.W - 12, 28)
        self.door_x = self.x0 + self.W // 2
        self.door_size = (22, 44)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        wall, vitro, chrome = s['wall'], s['vitro'], ALU
        t0 = self.floor(0)[0]
        # Roof deck first so the stepped Art Deco pylon rises cleanly in front of the parapet
        self.deck(None, TAR, wall, y=top, hvac=False)
        # Smooth limestone/stucco facade with fine ashlar courses
        stucco(c, x0, top, W, t0 - top, wall, 1, self.seed)
        for yy in range(top + 12, t0, 12):
            c.rect(x0, yy, W, 1, wall[3])
        # Stepped Art Deco central parapet & fluted vertical pylon rising above roofline
        pw = min(56, max(28, W // 3))
        px0 = x0 + (W - pw) // 2
        py0 = top - 12
        c.rect(px0 - 6, top - 6, pw + 12, 8, wall[1])
        c.rect(px0 - 6, top - 6, pw + 12, 1, wall[0])
        c.rect(px0, py0, pw, 14, wall[1])
        c.rect(px0, py0, pw, 2, chrome[0])
        c.rect(px0 + pw - 2, py0, 2, 14, wall[4])
        for fx in range(px0 + 4, px0 + pw - 4, 4):
            c.rect(fx, py0 + 3, 1, 10, wall[0])
            c.rect(fx + 1, py0 + 3, 1, 10, wall[3])
        # Three crisp horizontal chrome Streamline speed-lines across the upper frieze
        for sy in (top + 3, top + 6, top + 9):
            c.rect(x0, sy, W, 1, chrome[0])
            c.rect(x0, sy + 1, W, 1, wall[4])
        # Vertical glass-block stair-tower window on the right end bay (when wide enough)
        gb_bay = len(self.bays) - 1 if len(self.bays) >= 3 else -1
        if gb_bay >= 0:
            ga, gb = self.bays[gb_bay]
            _glass_block(self, (ga + gb) // 2 - 7, top + 15, 14, t0 - top - 20)
        # Upper-floor horizontal ribbon / Deco windows with chrome mullions
        for i in range(1, self.floors):
            t, b = self.floor(i)
            for k, (a, b_) in enumerate(self.bays):
                if k == gb_bay:
                    continue
                cx = (a + b_) // 2
                sash(self, cx, b - 7, 16, 26, chrome, wall)
        # Glossy Vitrolite structural-glass storefront fascia & bulkhead
        c.rect(x0, t0 - 2, W, 14, vitro[2])
        c.rect(x0, t0 - 2, W, 1, chrome[0])
        c.rect(x0, t0 + 1, W, 1, chrome[1])
        c.rect(x0, t0 + 11, W, 1, chrome[0])
        op.cast(c, x0, t0 + 12, W, 2, 0.56)
        # Ground-floor Vitrolite surround + recessed angled showroom windows + central chrome door
        c.rect(x0, t0 + 12, W, base - t0 - 12, vitro[3])
        dx = self.door_x
        c.rect(dx - 15, t0 + 14, 30, base - t0 - 14, INK[4])
        glass_door(self, dx, base, 22, 42, chrome, kind='shop')
        self.lamp(dx, t0 + 15)
        for sx0, sx1 in ((x0 + 5, dx - 18), (dx + 18, x1 - 5)):
            if sx1 - sx0 >= 22:
                shopfront(self, sx0, t0 + 15, sx1 - sx0, base - t0 - 15, chrome, vitro,
                          s['goods'], transom=0)
                c.rect(sx0, base - 9, sx1 - sx0, 1, chrome[0])
                c.rect(sx0, base - 8, sx1 - sx0, 7, vitro[2])
        # Horizontal chrome-lettered fascia sign
        word = s['word']
        tw = text_w(word)
        if tw + 12 <= W:
            tx = x0 + (W - tw) // 2
            text(c, tx, t0 + 3, word, CREAM[0])
            self.shop_signs.append([tx, t0 + 3, tw, 7, word])
        # Vertical neon blade sign projecting cleanly past the left facade corner
        if self.floors >= 2 and W >= 96:
            _vertical_blade(self, x0 - 4, top + 14, s['blade'], vitro, CREAM, s['neon'])
        self.foot(CONCRETE)


class DeptStore(Block):
    """Grand midcentury department store / downtown emporium (1915-1965):
    rusticated limestone arcade with large warm-lit display vitrines,
    bronze marquee and clock crest, paired upper windows with bronze
    spandrels, dentil cornice and flagpoles."""
    FLOORS = dict(row=4, tall=5, wide=5, hall=5, shop=3, cottage=4, hut=4, stall=1)
    H0, H1, PARA, HEAD = 64, 42, 22, 44

    def plan(self):
        self.bays = bays(self.x0 + 6, self.W - 12, 34)
        mid = self.bays[len(self.bays) // 2]
        self.door_x = (mid[0] + mid[1]) // 2
        self.door_size = (26, 46)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        stone, trim, accent = s['stone'], s['trim'], s['accent']
        t0 = self.floor(0)[0]
        self.deck(None, TAR, stone, y=top, hvac=False)
        # Main ashlar masonry facade
        panels(c, x0, top, W, base - top, stone, 20, 10, 2, self.seed)
        # Heavy rusticated ground-floor base
        for yy in range(t0, base, 8):
            c.rect(x0, yy, W, 1, stone[4])
        # Pilasters between bays rising full height
        for a, _ in self.bays:
            c.rect(a - 3, top + 14, 6, t0 - top - 16, stone[1])
            c.rect(a - 3, top + 14, 1, t0 - top - 16, stone[0])
            c.rect(a + 2, top + 14, 1, t0 - top - 16, stone[4])
        c.rect(x1 - 7, top + 14, 6, t0 - top - 16, stone[2])
        c.rect(x1 - 2, top + 14, 1, t0 - top - 16, stone[4])
        # Upper floors: paired windows with dark bronze spandrel panels
        for i in range(1, self.floors):
            t, b = self.floor(i)
            for a, b_ in self.bays:
                cx = (a + b_) // 2
                ww = min(24, max(14, b_ - a - 10))
                c.rect(cx - ww // 2, b - 6, ww, 5, trim[4])
                c.rect(cx - ww // 2 + 1, b - 5, ww - 2, 3, trim[3])
                sash(self, cx, b - 6, ww, 26, trim, stone)
        # Grand classical cornice + central clock pediment crest
        c.rect(x0 - 4, top, W + 8, 8, stone[1])
        c.rect(x0 - 4, top, W + 8, 2, stone[0])
        c.rect(x0 - 4, top + 7, W + 8, 2, stone[4])
        for xx in range(x0, x1, 6):
            c.rect(xx, top + 9, 3, 3, stone[2])
        op.cast(c, x0, top + 12, W, 3, 0.58)
        mid = (x0 + x1) // 2
        cw = min(54, max(32, W // 3))
        c.rect(mid - cw // 2, top - 14, cw, 16, stone[1])
        c.rect(mid - cw // 2 - 2, top - 16, cw + 4, 3, stone[0])
        c.rect(mid - cw // 2 + cw - 2, top - 14, 2, 16, stone[4])
        # Bronze medallion clock in the central crest
        for dy_ in range(-6, 7):
            for dx_ in range(-6, 7):
                d2 = dx_ * dx_ + dy_ * dy_
                if d2 <= 36:
                    c.p(mid + dx_, top - 6 + dy_, trim[2] if d2 > 22 else CREAM[0])
        c.rect(mid, top - 10, 1, 5, INK[5])
        c.rect(mid, top - 6, 4, 1, INK[5])
        # Angled bronze flagpoles with fabric banners flanking the crest
        for side in (-1, 1):
            fx = mid + side * (cw // 2 + 12)
            if x0 + 10 < fx < x1 - 10:
                c.rect(fx, top - 20, 1, 20, trim[2])
                c.p(fx, top - 21, GOLD[0])
                for row in range(7):
                    c.rect(fx + 1, top - 19 + row, 10 - row // 2, 1, accent[1 if row < 3 else 2])
        # Belt course over retail vitrines
        c.rect(x0 - 2, t0 - 3, W + 4, 5, trim[3])
        c.rect(x0 - 2, t0 - 3, W + 4, 1, GOLD[1])
        op.cast(c, x0, t0 + 2, W, 3, 0.58)
        # Ground-floor grand vitrines + central bronze entrance marquee
        dx = self.door_x
        for a, b_ in self.bays:
            if a <= dx < b_:
                mw = max(32, b_ - a + 4)
                mx = dx - mw // 2
                # Projecting bronze & glass entrance marquee
                c.rect(mx, t0 + 4, mw, 9, accent[2])
                c.rect(mx, t0 + 4, mw, 2, GOLD[0])
                c.rect(mx, t0 + 12, mw, 2, trim[5])
                op.cast(c, mx + 1, t0 + 14, mw, 4, 0.52)
                self.bulb_row([(xx, t0 + 11) for xx in range(mx + 3, mx + mw - 2, 4)], f'marq-{dx}')
                c.rect(dx - 14, t0 + 16, 28, base - t0 - 16, INK[4])
                glass_door(self, dx, base, 24, 44, trim, kind='shop')
                self.lamp(mx + 2, t0 + 18)
                self.lamp(mx + mw - 3, t0 + 18)
            else:
                sw = b_ - a - 6
                if sw >= 18:
                    shopfront(self, a + 3, t0 + 8, sw, base - t0 - 8, trim, stone,
                              ('racks', 'shelves', 'counter')[a % 3], transom=8)
                    c.rect(a + 3, base - 7, sw, 2, GOLD[2])
                    awning(c, a + 3, t0 + 17, sw, accent, CREAM, depth=7)
        self.foot(CONCRETE)


class Greystone(Block):
    """Midwest Greystone two-flat & bay-window apartment (1895-1945):
    rusticated Indiana limestone ground floor, projecting polygonal bay
    window stack throwing a side shadow across the facade, stepped stone
    pediment crest, and elevated stone front stoop."""
    FLOORS = dict(row=3, tall=4, wide=3, hall=4, shop=3, cottage=2, hut=3, stall=1)
    H0, H1, PARA, HEAD = 58, 42, 22, 34

    def plan(self):
        self.bays = bays(self.x0 + 6, self.W - 12, 30)
        self.bay_w = min(44, max(30, self.W // 2 - 4))
        self.bx0 = self.x0 + 6
        raw = self.bays[-1][0] + (self.bays[-1][1] - self.bays[-1][0]) // 2 if len(self.bays) >= 2 else self.x0 + self.W - 22
        self.door_x = min(self.x1 - 18, max(self.bx0 + self.bay_w + 18, raw))
        self.door_size = (20, 44)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        stone, upper, trim = s['stone'], s['upper'], s['trim']
        t0 = self.floor(0)[0]
        self.deck(None, TAR, stone, y=top, hvac=False)
        # Upper wall (full limestone greystone or brick over limestone base)
        if s.get('brick'):
            fm.brick(c, x0, top, W, t0 - top, upper)
        else:
            panels(c, x0, top, W, t0 - top, upper, 18, 9, 2, self.seed)
        # Rusticated Bedford limestone ground floor
        panels(c, x0, t0, W, base - t0, stone, 16, 8, 2, self.seed + 7)
        for yy in range(t0 + 8, base, 8):
            c.rect(x0, yy, W, 1, stone[4])
        # Stone belt course + stepped limestone parapet pediment crest
        c.rect(x0 - 2, t0 - 2, W + 4, 4, stone[1])
        c.rect(x0 - 2, t0 - 2, W + 4, 1, stone[0])
        c.rect(x0 - 2, t0 + 1, W + 4, 1, stone[4])
        c.rect(x0 - 3, top, W + 6, 7, stone[1])
        c.rect(x0 - 3, top, W + 6, 2, stone[0])
        c.rect(x0 - 3, top + 6, W + 6, 2, stone[4])
        op.cast(c, x0, top + 8, W, 3, 0.58)
        # Stepped triangular pediment over the projecting bay
        bay_w, bx0 = self.bay_w, self.bx0
        bcx = bx0 + bay_w // 2
        for k in range(10):
            pw = bay_w - k * 3
            if pw < 8:
                break
            c.rect(bcx - pw // 2, top - 1 - k, pw, 1, stone[0 if k == 9 else 1])
        c.rect(bcx - bay_w // 2 - 2, top - 2, bay_w + 4, 2, stone[0])
        # Projecting 3-sided polygonal bay window stack (casts real side shadow to its right!)
        cast_right(c, bx0 + bay_w, top + 8, base - top - 12, 5, 0.56)
        bevel = 6
        c.rect(bx0, top + 7, bevel, base - top - 10, stone[0])
        c.rect(bx0 + bevel, top + 7, bay_w - 2 * bevel, base - top - 10, stone[1])
        c.rect(bx0 + bay_w - bevel, top + 7, bevel, base - top - 10, stone[3])
        c.rect(bx0 + bay_w - 1, top + 7, 1, base - top - 10, stone[5])
        for i in range(self.floors):
            t, b = self.floor(i)
            sill = b - (12 if i == 0 else 7)
            wh = 28 if i == 0 else 26
            # Center bay window + two narrow bevelled flank panes
            sash(self, bcx, sill, max(12, bay_w - 2 * bevel - 4), wh, trim, stone)
            for fx, shade in ((bx0 + 2, 1), (bx0 + bay_w - bevel + 1, 3)):
                c.rect(fx, sill - wh + 2, bevel - 3, wh - 2, trim[4])
                op.glass(c, fx + 1, sill - wh + 3, max(2, bevel - 5), wh - 4)
            # Horizontal molded bay cornice band between floors
            c.rect(bx0 - 1, t, bay_w + 2, 2, stone[0])
            c.rect(bx0 - 1, t + 2, bay_w + 2, 1, stone[4])
        # Remaining upper windows to the right of the bay
        for i in range(1, self.floors):
            t, b = self.floor(i)
            for a, b_ in self.bays:
                cx = (a + b_) // 2
                if cx > bx0 + bay_w + 10:
                    sash(self, cx, b - 7, 14, 26, trim, stone)
        # Elevated stone front stoop + arched recessed doorway with transom
        dx = self.door_x
        for j in range(5):
            c.rect(dx - 11 - j, base - 14 + j * 3, 22 + 2 * j, 3, stone[1 + (j % 2)])
            c.rect(dx - 11 - j, base - 14 + j * 3, 22 + 2 * j, 1, stone[0])
        c.rect(dx - 10, base - 56, 20, 42, WOOD[4])
        c.rect(dx - 8, base - 54, 16, 10, op.GLASS[2])
        self.panes.append((dx - 7, base - 53, 14, 8, 'warm', True))
        c.rect(dx - 8, base - 42, 7, 28, WOOD[2])
        c.rect(dx + 1, base - 42, 7, 28, WOOD[2])
        c.rect(dx - 12, base - 60, 24, 4, stone[0])
        c.rect(dx - 12, base - 56, 24, 1, stone[4])
        for side in (-1, 1):
            for x_, y_ in line(dx + side * 12, base - 20, dx + side * 17, base - 3):
                c.rect(x_, y_ - 7, 1, 7, INK[4])
        self.lamp(dx - 14, base - 48)
        self.foot(CONCRETE)


class CourtyardApt(Block):
    """Midcentury brick courtyard apartment (1915-1955): two projecting brick
    front wings with limestone quoins & stepped parapets framing a recessed
    central landscaped courtyard with a carved stone arched portal and hedges."""
    FLOORS = dict(row=3, tall=4, wide=4, hall=4, shop=3, cottage=3, hut=3, stall=1)
    H0, H1, PARA, HEAD = 54, 40, 20, 34

    def plan(self):
        self.door_x = self.x0 + self.W // 2
        self.door_size = (22, 44)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        wall, stone, trim = s['wall'], s['stone'], s['trim']
        self.deck(None, TAR, stone, y=top, hvac=False)
        # Split facade into two projecting side wings + recessed central courtyard bay
        wing_w = max(24, min(68, W // 3, (W - 34) // 2))
        cx0, cx1 = x0 + wing_w, x1 - wing_w
        cw = cx1 - cx0
        # Recessed center courtyard wall (sits deeper in shade behind flanking wings)
        fm.brick(c, cx0, top + 10, cw, base - top - 10, wall)
        op.cast(c, cx0, top + 10, cw, base - top - 10, 0.84)
        cast_right(c, cx0, top + 10, base - top - 10, min(12, cw // 3), 0.56)
        op.cast(c, cx0, top + 10, cw, 6, 0.62)
        c.rect(cx0, top + 8, cw, 3, stone[2])
        c.rect(cx0, top + 8, cw, 1, stone[0])
        # Two projecting brick side wings with limestone quoins and stepped parapets
        for wi, wx0 in enumerate((x0, cx1)):
            fm.brick(c, wx0, top, wing_w, base - top, wall)
            c.rect(wx0 - 1, top, wing_w + 2, 5, stone[1])
            c.rect(wx0 - 1, top, wing_w + 2, 1, stone[0])
            c.rect(wx0 - 1, top + 4, wing_w + 2, 1, stone[4])
            # Stepped Tudor/Deco stone gablet crest atop each wing
            mw = wing_w // 2
            c.rect(wx0 + mw - 10, top - 6, 20, 6, stone[1])
            c.rect(wx0 + mw - 10, top - 6, 20, 2, stone[0])
            c.rect(wx0 + mw - 5, top - 10, 10, 4, stone[0])
            # Alternating limestone corner quoins on wing edges
            for qy in range(top + 8, base - 6, 12):
                qw = 5 if (qy // 12) % 2 == 0 else 3
                c.rect(wx0, qy, qw, 6, stone[1])
                c.rect(wx0, qy, qw, 1, stone[0])
                c.rect(wx0 + wing_w - qw, qy, qw, 6, stone[2])
                c.rect(wx0 + wing_w - qw, qy, qw, 1, stone[0])
            if wi == 0:
                cast_right(c, wx0 + wing_w, top, base - top, 4, 0.58)
            # Wing windows
            wbays = bays(wx0 + 6, wing_w - 12, 24)
            for i in range(self.floors):
                t, b = self.floor(i)
                for a, b_ in wbays:
                    sash(self, (a + b_) // 2, b - 7, 13, 25, trim, stone)
        # Recessed courtyard upper windows
        cbays = bays(cx0 + 6, max(16, cw - 12), 26)
        for i in range(1, self.floors):
            t, b = self.floor(i)
            for a, b_ in cbays:
                sash(self, (a + b_) // 2, b - 7, 14, 24, trim, stone)
        # Carved limestone arched entry portal at bottom of the central courtyard
        dx = self.door_x
        op.raised(c, dx - 15, base - 50, 30, 50, stone, 1)
        c.rect(dx - 16, base - 52, 32, 3, stone[0])
        c.rect(dx - 11, base - 46, 22, 46, WOOD[4])
        c.rect(dx - 9, base - 44, 18, 12, op.GLASS[2])
        self.panes.append((dx - 8, base - 43, 16, 10, 'warm', True))
        c.rect(dx - 9, base - 30, 8, 30, WOOD[2])
        c.rect(dx + 1, base - 30, 8, 30, WOOD[2])
        self.lamp(dx - 17, base - 40)
        self.lamp(dx + 16, base - 40)
        # Clipped evergreen hedges + wrought-iron courtyard fence framing the recessed forecourt
        for hx0, hx1 in ((cx0 + 2, dx - 17), (dx + 17, cx1 - 2)):
            if hx1 - hx0 >= 8:
                hw = hx1 - hx0
                c.rect(hx0, base - 10, hw, 10, PINE[4])
                c.rect(hx0 + 1, base - 12, hw - 2, 5, PINE[2])
                c.rect(hx0 + 2, base - 12, hw - 4, 2, PINE[1])
                for fx in range(hx0, hx1, 4):
                    c.rect(fx, base - 13, 1, 13, INK[4])
                c.rect(hx0, base - 12, hw, 1, INK[2])
        self.foot(CONCRETE)


class Googie(Block):
    """Midcentury Modern / Googie commercial building (1950-1970): cantilevered
    upswept angled roof canopy, tilted floor-to-ceiling plate-glass showcase,
    stacked Roman-brick planter wall with foliage, and boomerang neon pylon."""
    FLOORS = dict(row=1, tall=1, wide=1, hall=1, shop=1, cottage=1, hut=1, stall=1)
    H0, PARA, HEAD = 62, 10, 44

    def plan(self):
        pier_w = max(22, self.W // 5)
        gx0, gx1 = self.x0 + 6, self.x1 - pier_w - 6
        raw = self.x0 + self.W * 2 // 3
        self.door_x = max(gx0 + 16, min(gx1 - 16, raw)) if gx1 - gx0 >= 32 else (gx0 + gx1) // 2
        self.door_size = (22, 44)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        fascia, brick_r, neon_col = s['fascia'], s['brick'], s['neon']
        self.deck(None, GRAVEL, CONCRETE, y=top + 4, hvac=True)
        # Upswept cantilevered midcentury butterfly/wedge canopy across full frontage
        rise = min(16, max(10, W // 14))
        for xx in range(x0 - 6, x1 + 6):
            u = (xx - (x0 - 6)) / max(1, W + 12)
            # Sweeps upward toward the left showcase end (classic Googie wedge profile)
            ry = top + round(rise * u)
            c.rect(xx, ry - 4, 1, 7, fascia[2])
            c.p(xx, ry - 4, fascia[0])
            c.p(xx, ry - 3, fascia[1])
            c.p(xx, ry + 2, fascia[4])
            # Exposed white steel beam soffit beneath the overhang
            c.rect(xx, ry + 3, 1, 4, CONCRETE[4 if (xx - x0) % 16 < 13 else 2])
            op.cast(c, xx, ry + 7, 1, 3, 0.58)
        # Main recessed showroom / cafe body under the cantilevered roof
        c.rect(x0 + 2, top + rise + 4, W - 4, base - (top + rise + 4), CONCRETE[2])
        # Stacked Roman-brick wing pier on right + low planter wall on left
        pier_w = max(22, W // 5)
        px0 = x1 - pier_w
        for yy in range(top + rise + 4, base):
            row = (yy - top) // 3
            for xx in range(px0, x1 - 2):
                if (yy - top) % 3 == 2:
                    col = brick_r[4]
                else:
                    k = h2((xx + (row % 2) * 7) // 12, row, self.seed + 9)
                    col = brick_r[1 if k < 0.35 else 2 if k < 0.78 else 3]
                c.p(xx, yy, col)
        # Floor-to-ceiling angled plate-glass showcase window
        gx0, gx1 = x0 + 6, px0 - 6
        gy0, gy1 = top + rise + 8, base - 10
        if gx1 - gx0 >= 28:
            c.rect(gx0 - 2, gy0 - 2, gx1 - gx0 + 4, gy1 - gy0 + 4, ALU[3])
            c.rect(gx0 - 2, gy0 - 2, gx1 - gx0 + 4, 1, ALU[0])
            interior(c, gx0, gy0, gx1 - gx0, gy1 - gy0, s['goods'], self.seed)
            reflect(c, gx0, gy0, gx1 - gx0, gy1 - gy0, TINT['blue'], self.seed + 5)
            for mx in range(gx0 + 22, gx1 - 10, 22):
                c.rect(mx, gy0, 2, gy1 - gy0, ALU[1])
                c.rect(mx + 1, gy0, 1, gy1 - gy0, ALU[4])
            self.panes.append((gx0, gy0, gx1 - gx0, gy1 - gy0, 'shop', True))
        # Recessed aluminum glass door set inside the glass wall
        dx = self.door_x
        glass_door(self, dx, base, 22, 42, ALU, kind='shop')
        # Midcentury low Roman-brick planter with green foliage beneath the left showcase
        pl_w = max(20, dx - gx0 - 16)
        if pl_w >= 18:
            c.rect(gx0 - 2, base - 10, pl_w, 10, brick_r[2])
            c.rect(gx0 - 2, base - 10, pl_w, 2, CREAM[0])
            for xx in range(gx0 + 1, gx0 + pl_w - 4, 6):
                c.rect(xx, base - 15, 5, 5, PINE[2])
                c.rect(xx + 1, base - 16, 3, 2, PINE[1])
                c.rect(xx + 2, base - 13, 2, 3, PINE[4])
        # Tall boomerang neon pylon sign rising cleanly above the roofline
        py_x = x0 + 10
        py_top = top - 34
        word = s['word']
        sw = max(36, text_w(word) + 12)
        c.rect(py_x + 5, py_top + 14, 3, top - py_top - 10, ALU[2])
        c.rect(py_x + 5, py_top + 14, 1, top - py_top - 10, ALU[0])
        # Diagonal boomerang fin bracing the pylon
        for fx_, fy_ in line(py_x + 8, py_top + 16, py_x + 22, top):
            c.rect(fx_, fy_, 2, 2, fascia[2])
            c.p(fx_, fy_, fascia[0])
        c.rect(py_x, py_top, sw, 14, fascia[3])
        c.rect(py_x, py_top, sw, 2, ALU[0])
        c.rect(py_x, py_top + 12, sw, 2, fascia[5])
        tx = py_x + (sw - text_w(word)) // 2
        text(c, tx, py_top + 4, word, CREAM[0])
        self.shop_signs.append([tx, py_top + 4, text_w(word), 7, word])
        # Glowing neon trim + starburst dot on the Googie pylon
        pts = [(xx, py_top + 1) for xx in range(py_x + 2, py_x + sw - 2, 2)]
        pts += [(py_x + sw + 2, py_top + 4), (py_x + sw + 3, py_top + 6), (py_x + sw + 1, py_top + 6)]
        self.tube(pts, neon_col, 'googie-sign', mode='steady')
        self.foot(CONCRETE)


class ChicagoBungalow(Block):
    """Chicago brick bungalow (1915-1955): pitched clay-tile or slate hipped roof
    with a central gabled dormer and brick chimney, tapestry brick over a limestone
    water-table foundation, projecting three-bay sunlit sunroom, and covered brick-pier
    front porch with raised stone steps."""
    FLOORS = dict(row=1, tall=1, wide=1, hall=1, shop=1, cottage=1, hut=1, stall=1)
    H0, PARA, HEAD = 64, 0, 56

    def plan(self):
        self.porch_w = max(34, min(46, self.W // 3))
        self.door_x = self.x1 - self.porch_w // 2 - 2
        self.door_size = (20, 44)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        wall, roof, stone, trim = s['wall'], s['roof'], s['stone'], s['trim']
        # Raised limestone basement foundation + tapestry brick body
        found_h = 14
        panels(c, x0, base - found_h, W, found_h, stone, 16, 7, 2, self.seed + 3)
        fm.brick(c, x0, top, W, base - found_h - top, wall)
        # Limestone water-table belt course between foundation and living floor
        c.rect(x0 - 1, base - found_h - 3, W + 2, 3, stone[1])
        c.rect(x0 - 1, base - found_h - 3, W + 2, 1, stone[0])
        c.rect(x0 - 1, base - found_h, W + 2, 1, stone[4])
        # Steep hipped/pitched roof rising cleanly above the overhanging eaves
        rh = min(40, max(28, W // 4 + 12))
        over = 5
        rx0, rx1 = x0 - over, x1 + over
        rw = rx1 - rx0
        inset_max = min(rw // 4, rh)
        for dy in range(rh):
            t = dy / max(1, rh - 1)
            ins = round(inset_max * (1 - t))
            yy = top - rh + dy
            row_w = rw - 2 * ins
            if row_w <= 2:
                continue
            course = dy % 5
            base_tone = 1 if dy < rh * 0.28 else 2 if dy < rh * 0.68 else 3
            for xx in range(rx0 + ins, rx1 - ins):
                shingle = (xx + (dy // 5) * 4) % 7 == 0
                if dy == 0:
                    col = roof[0]
                elif course == 4:
                    col = roof[min(6, base_tone + 2)]
                elif course == 0:
                    col = roof[max(0, base_tone - 1)]
                elif shingle:
                    col = roof[min(6, base_tone + 1)]
                else:
                    col = roof[base_tone]
                # Hip slope shading: right hip face sits one step darker
                if xx > rx1 - ins - max(6, round(ins * 0.9) + 6):
                    idx = min(6, roof.index(col) + 1) if col in roof else 4
                    col = roof[idx]
                c.p(xx, yy, col)
        # Ridge cap + overhanging wooden fascia & deep eave shadow onto brick
        ridge_x0, ridge_x1 = rx0 + inset_max, rx1 - inset_max
        c.rect(ridge_x0, top - rh - 1, max(4, ridge_x1 - ridge_x0), 2, roof[0])
        c.rect(rx0, top, rw, 3, trim[1])
        c.rect(rx0, top, rw, 1, trim[0])
        c.rect(rx0, top + 3, rw, 2, trim[4])
        op.cast(c, x0, top + 5, W, 5, 0.56)
        # Brick chimney seated cleanly on the left roof slope
        ch_x = x0 + max(14, W // 6)
        ch_base = top - rh // 2 + 2
        chimney(c, ch_x, ch_base, wall, h=14)
        self.smoke.append([ch_x + 4, ch_base - 18, 'chimney'])
        # Central gabled dormer window projecting out of the pitched roof
        dw = min(38, max(24, W // 4))
        dcx = x0 + W // 2
        dx0 = dcx - dw // 2
        dy_bot = top - 5
        dh = 20
        op.cast(c, dx0 + 3, dy_bot - dh + 4, dw + 2, dh + 1, 0.56)
        c.rect(dx0, dy_bot - dh, dw, dh, trim[1])
        c.rect(dx0, dy_bot - dh, 1, dh, trim[0])
        c.rect(dx0 + dw - 1, dy_bot - dh, 1, dh, trim[4])
        # Dormer mini-gable roof
        for gy in range(9):
            gw = dw + 6 - gy * 3
            if gw < 4:
                break
            c.rect(dcx - gw // 2, dy_bot - dh - 1 - gy, gw, 1, roof[1 if gy < 6 else 0])
        sash(self, dcx, dy_bot - 2, max(10, dw - 10), 14, trim, stone)
        # Left projecting three-bay sunlit sunroom
        px0 = x1 - self.porch_w
        sun_x0, sun_x1 = x0 + 6, px0 - 6
        sun_w = sun_x1 - sun_x0
        if sun_w >= 34:
            cast_right(c, sun_x1, top + 6, base - found_h - top - 6, 4, 0.56)
            fm.brick(c, sun_x0, top + 6, sun_w, base - found_h - top - 6, wall)
            c.rect(sun_x0 - 1, top + 6, sun_w + 2, 3, stone[0])
            c.rect(sun_x0 - 1, top + 9, sun_w + 2, 1, stone[4])
            n_win = 3 if sun_w >= 62 else 2
            step = sun_w // n_win
            for wi in range(n_win):
                wcx = sun_x0 + wi * step + step // 2
                sash(self, wcx, base - found_h - 6, min(15, max(10, step - 6)), 28, trim, stone)
        # Covered right-hand brick-pier entry porch + stone steps + 44px oak/glass door
        dx = self.door_x
        c.rect(px0, top + 5, self.porch_w - 2, base - top - 5, ROOM[5])
        op.cast(c, px0, top + 5, self.porch_w - 2, 6, 0.52)
        # Tapered brick porch piers framing the entrance
        for pier_x in (px0, x1 - 10):
            fm.brick(c, pier_x, base - 34, 8, 34, wall)
            c.rect(pier_x - 1, base - 36, 10, 3, stone[0])
            c.rect(pier_x - 1, base - 33, 10, 1, stone[4])
            c.rect(pier_x + 1, top + 5, 6, base - 41 - top, trim[1])
            c.rect(pier_x + 1, top + 5, 1, base - 41 - top, trim[0])
            c.rect(pier_x + 6, top + 5, 1, base - 41 - top, trim[4])
        # Recessed oak & leaded-glass front door + raised stone steps
        c.rect(dx - 10, base - 52, 20, 44, WOOD[4])
        op.glass(c, dx - 7, base - 49, 14, 15)
        self.panes.append((dx - 6, base - 48, 12, 13, 'warm', True))
        c.rect(dx - 7, base - 32, 14, 22, WOOD[2])
        c.rect(dx + 4, base - 24, 2, 3, GOLD[1])
        for j in range(4):
            c.rect(dx - 11 - j, base - 10 + j * 3, 22 + 2 * j, 3, stone[1 + (j % 2)])
            c.rect(dx - 11 - j, base - 10 + j * 3, 22 + 2 * j, 1, stone[0])
        self.lamp(dx - 12, base - 44)
        self.foot(CONCRETE)


class CornerTavern(Block):
    """Midcentury corner tavern, drugstore or deli (1900-1960): brick & limestone
    corner landmark with a projecting octagonal turret crowned by a pointed copper
    or slate cap, wraparound striped awning, glowing stained-glass transoms, faded
    painted brick ghost sign, and projecting vertical corner neon."""
    FLOORS = dict(row=2, tall=3, wide=2, hall=3, shop=2, cottage=2, hut=2, stall=1)
    H0, H1, PARA, HEAD = 60, 42, 18, 48

    def plan(self):
        self.tur_w = min(38, max(28, self.W // 4 + 4))
        self.door_x = self.x0 + self.tur_w // 2
        self.door_size = (22, 44)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        wall, stone, cap_r, awn_r = s['wall'], s['stone'], s['cap'], s['awning']
        t0 = self.floor(0)[0]
        self.deck(None, TAR, stone, y=top, hvac=False)
        # Main brick facade + stone cornice & belt course
        fm.brick(c, x0, top, W, base - top, wall)
        c.rect(x0 - 3, top, W + 6, 7, stone[2])
        c.rect(x0 - 3, top, W + 6, 2, stone[0])
        c.rect(x0 - 3, top + 6, W + 6, 2, stone[4])
        for xx in range(x0, x1, 8):
            raised(c, xx, top + 8, 3, 5, stone, 2)
        op.cast(c, x0, top + 13, W, 3, 0.56)
        c.rect(x0 - 2, t0 - 2, W + 4, 4, stone[1])
        c.rect(x0 - 2, t0 - 2, W + 4, 1, stone[0])
        c.rect(x0 - 2, t0 + 1, W + 4, 1, stone[4])
        # Upper-floor windows on the main wing to the right of the corner turret
        tur_w = self.tur_w
        mx0 = x0 + tur_w + 4
        mbays = bays(mx0, max(24, x1 - mx0 - 6), 28)
        for i in range(1, self.floors):
            t, b = self.floor(i)
            for k, (a, b_) in enumerate(mbays):
                # Leave rightmost upper bay on 2-story wide fronts for a faded painted brick ghost sign
                if i == 1 and len(mbays) >= 3 and k == len(mbays) - 1:
                    gx = a + 2
                    gw = b_ - a - 4
                    c.rect(gx, t + 8, gw, 22, CREAM[2])
                    c.rect(gx + 1, t + 9, gw - 2, 20, wall[2])
                    gword = s['ghost']
                    if text_w(gword) + 4 <= gw:
                        text(c, gx + (gw - text_w(gword)) // 2, t + 15, gword, CREAM[1])
                    continue
                sash(self, (a + b_) // 2, b - 7, 15, 26, CREAM, stone)
        # Projecting corner octagonal turret bay on the left street corner
        cast_right(c, x0 + tur_w, top, base - top, 5, 0.54)
        bev = 6
        c.rect(x0, top + 4, bev, t0 - top - 4, wall[1])
        c.rect(x0 + bev, top + 4, tur_w - 2 * bev, t0 - top - 4, wall[2])
        c.rect(x0 + tur_w - bev, top + 4, bev, t0 - top - 4, wall[4])
        c.rect(x0 + tur_w - 1, top + 4, 1, t0 - top - 4, wall[5])
        # Pointed conical turret roof cap + brass finial rising boldly above the cornice
        tcx = x0 + tur_w // 2
        cap_h = 26
        c.rect(x0 - 3, top - 1, tur_w + 6, 4, cap_r[2])
        c.rect(x0 - 3, top - 1, tur_w + 6, 1, cap_r[0])
        for dy in range(cap_h):
            t_ = dy / max(1, cap_h - 1)
            hw = max(1, round((tur_w / 2 + 2) * (1 - t_ * 0.92)))
            yy = top - 2 - dy
            for dx_ in range(-hw, hw + 1):
                nx = dx_ / max(1.0, hw)
                st = 0 if nx < -0.45 else 1 if nx < 0.0 else 2 if nx < 0.45 else 4
                if dy % 6 == 0:
                    st = min(6, st + 1)
                c.p(tcx + dx_, yy, cap_r[st])
        c.rect(tcx, top - cap_h - 9, 1, 8, GOLD[1])
        c.rect(tcx - 1, top - cap_h - 6, 3, 2, GOLD[0])
        # Turret upper windows
        for i in range(1, self.floors):
            t, b = self.floor(i)
            sash(self, tcx, b - 7, max(10, tur_w - 2 * bev - 4), 25, CREAM, stone)
            c.rect(x0 - 1, t, tur_w + 2, 2, stone[0])
            c.rect(x0 - 1, t + 2, tur_w + 2, 1, stone[4])
        # Ground-floor chamfered corner tavern/deli entrance + mahogany storefront + stained-glass transom
        c.rect(x0, t0 + 2, W, base - t0 - 2, WOOD[4])
        dx = self.door_x
        c.rect(dx - 13, t0 + 6, 26, base - t0 - 6, INK[5])
        glass_door(self, dx, base, 20, 44, WOOD, kind='shop')
        c.rect(dx - 11, t0 + 6, 22, 6, s['transom'][1])
        for tx_ in range(dx - 9, dx + 10, 4):
            c.rect(tx_, t0 + 6, 1, 6, GOLD[2])
        self.panes.append((dx - 10, t0 + 7, 20, 4, 'warm', True))
        self.lamp(dx - 13, t0 + 18)
        self.lamp(dx + 12, t0 + 18)
        # Main street-side storefront windows with stained-glass transoms & brass kickplate
        sx0, sx1 = x0 + tur_w + 4, x1 - 5
        if sx1 - sx0 >= 24:
            box_sign(self, sx0, t0 + 4, sx1 - sx0, 12, s['word'], awn_r, CREAM)
            shopfront(self, sx0, t0 + 18, sx1 - sx0, base - t0 - 18, WOOD, WOOD, s['goods'], transom=0)
            c.rect(sx0 + 2, t0 + 19, sx1 - sx0 - 4, 5, s['transom'][1])
            for tx_ in range(sx0 + 4, sx1 - 4, 5):
                c.rect(tx_, t0 + 19, 1, 5, GOLD[2])
            self.panes.append((sx0 + 3, t0 + 20, sx1 - sx0 - 6, 3, 'warm', True))
            c.rect(sx0, base - 6, sx1 - sx0, 2, GOLD[2])
        # Wraparound striped canvas awning cleanly below the fascia signboard
        awning(c, x0 + 2, t0 + 16, W - 4, awn_r, CREAM, depth=6)
        # Vertical corner neon blade sign projecting from the corner turret
        _vertical_blade(self, x0 - 4, top + 14, s['blade'], awn_r, CREAM, s['neon'])
        self.foot(CONCRETE)


# ------------------------------------------------------------------ global midcentury (1930s-1970s)

NAIROBI_STONE = ramp(225, 0.025, lift=-0.06)
BASALT_TIN = ramp(215, 0.03, lift=-0.12)
CORAL_STUCCO = ramp(44, 0.065, lift=0.05)


class BriseSoleil(Block):
    """Tropical Modernist concrete office, bank or civic block (1948-1978):
    raised pilotis ground arcade over a recessed glazed lobby, upper facade
    wrapped in a deep concrete brise-soleil sun-screen grid casting crisp
    shadows onto recessed glass, colourful mosaic spandrels, and a floating
    cantilevered roof sun-slab."""
    FLOORS = dict(row=4, tall=5, wide=4, hall=5, shop=3, cottage=3, hut=3, stall=1)
    H0, H1, PARA, HEAD = 60, 42, 16, 44

    def plan(self):
        self.bays = bays(self.x0 + 6, self.W - 12, 28)
        mid = self.bays[len(self.bays) // 2]
        self.door_x = (mid[0] + mid[1]) // 2
        self.door_size = (24, 44)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        conc, tile, mode = s['conc'], s['tile'], s.get('mode', 'eggcrate')
        glass = TINT[s.get('glass', 'blue')]
        mull = BRONZE if s.get('glass') == 'bronze' else ALU
        t0 = self.floor(0)[0]
        self.deck(None, GRAVEL, conc, y=top, hvac=True)
        # Main concrete volume above the raised pilotis ground loggia
        stucco(c, x0, top, W, t0 - top, conc, 1, self.seed)
        # Deep shaded pilotis loggia at street level with recessed glazed storefront/lobby
        c.rect(x0 + 2, t0, W - 4, base - t0, ROOM[6])
        op.cast(c, x0 + 2, t0, W - 4, 10, 0.48)
        # Recessed plate-glass lobby & shops behind the pilotis columns
        dx = self.door_x
        c.rect(x0 + 8, t0 + 10, W - 16, base - t0 - 10, mull[4])
        interior(c, x0 + 10, t0 + 12, W - 20, base - t0 - 16, 'shelves', self.seed + 3)
        reflect(c, x0 + 10, t0 + 12, W - 20, base - t0 - 16, glass, self.seed + 5)
        self.panes.append((x0 + 10, t0 + 12, W - 20, base - t0 - 16, 'office', True))
        glass_door(self, dx, base, 24, 44, mull, kind='office')
        # Structural concrete pilotis columns framing the open shaded colonnade
        for a, _ in self.bays:
            cx_p = a - 2
            c.rect(cx_p, t0, 6, base - t0, conc[2])
            c.rect(cx_p, t0, 2, base - t0, conc[0])
            c.rect(cx_p + 4, t0, 2, base - t0, conc[4])
            c.rect(cx_p - 1, base - 4, 8, 4, CONCRETE[4])
            cast_right(c, cx_p + 6, t0 + 2, base - t0 - 2, 4, 0.56)
        c.rect(x1 - 8, t0, 6, base - t0, conc[2])
        c.rect(x1 - 8, t0, 2, base - t0, conc[0])
        c.rect(x1 - 4, t0, 2, base - t0, conc[4])
        c.rect(x1 - 9, base - 4, 8, 4, CONCRETE[4])
        # Heavy overhanging transfer slab between pilotis and brise-soleil upper block
        c.rect(x0 - 3, t0 - 4, W + 6, 5, conc[1])
        c.rect(x0 - 3, t0 - 4, W + 6, 1, conc[0])
        c.rect(x0 - 3, t0, W + 6, 2, conc[4])
        op.cast(c, x0, t0 + 2, W, 5, 0.50)
        # Upper floors: deep recessed glass behind concrete brise-soleil sun-breakers + mosaic spandrels
        for i in range(1, self.floors):
            t, b = self.floor(i)
            # Coloured glazed mosaic/terracotta spandrel band
            c.rect(x0 + 4, b - 10, W - 8, 9, tile[2])
            c.rect(x0 + 4, b - 10, W - 8, 1, tile[0])
            c.rect(x0 + 4, b - 2, W - 8, 1, tile[4])
            for mx in range(x0 + 8, x1 - 8, 8):
                c.rect(mx, b - 9, 1, 7, tile[3])
            # Recessed window ribbon behind the sun-screen
            gy, gh = t + 4, b - t - 14
            gx0, gx1 = x0 + 6, x1 - 6
            c.rect(gx0, gy, gx1 - gx0, gh, glass[5])
            for yy in range(gy, gy + gh):
                by = yy - gy
                for xx in range(gx0, gx1):
                    col = glass[6] if by < 3 else glass[5] if by < 5 else glass[4] if by < gh - 4 else glass[5]
                    if by >= 4 and ((xx - gx0) + by + i * 7 + self.seed) % 29 in (5, 6):
                        col = glass[3]
                    elif by >= 5 and ((xx - gx0) + by + i * 7 + self.seed) % 29 == 7:
                        col = glass[2]
                    c.p(xx, yy, col)
            for mx in range(gx0 + 14, gx1 - 4, 14):
                c.rect(mx, gy, 1, gh, mull[4])
            self.panes.append((gx0 + 2, gy + 2, gx1 - gx0 - 4, gh - 4, 'office', h2(i, self.seed, 17) < 0.65))
            # Brise-soleil concrete fins (egg-crate grid or rhythmic vertical/horizontal louvres)
            if mode == 'eggcrate':
                for fx in range(gx0, gx1 + 1, 14):
                    c.rect(fx, gy - 2, 3, gh + 3, conc[1])
                    c.rect(fx, gy - 2, 1, gh + 3, conc[0])
                    c.rect(fx + 2, gy - 2, 1, gh + 3, conc[4])
                    cast_right(c, fx + 3, gy, gh, 4, 0.50)
                c.rect(gx0, gy + gh // 2, gx1 - gx0, 2, conc[1])
                c.rect(gx0, gy + gh // 2, gx1 - gx0, 1, conc[0])
                op.cast(c, gx0, gy + gh // 2 + 2, gx1 - gx0, 3, 0.54)
            elif mode == 'vertical':
                for fx in range(gx0 + 4, gx1 - 2, 8):
                    c.rect(fx, gy - 2, 2, gh + 4, conc[0])
                    c.rect(fx + 1, gy - 2, 1, gh + 4, conc[3])
                    cast_right(c, fx + 2, gy, gh, 3, 0.52)
            else:
                for fy in range(gy + 4, gy + gh - 2, 6):
                    c.rect(gx0, fy, gx1 - gx0, 2, conc[0])
                    c.rect(gx0, fy + 1, gx1 - gx0, 1, conc[3])
                    op.cast(c, gx0, fy + 2, gx1 - gx0, 2, 0.54)
            # Deep projecting floor-slab brow casting strong tropical midday shadow
            c.rect(x0 - 2, t, W + 4, 4, conc[1])
            c.rect(x0 - 2, t, W + 4, 1, conc[0])
            c.rect(x0 - 2, t + 3, W + 4, 1, conc[4])
            op.cast(c, x0 + 4, t + 4, W - 8, 5, 0.50)
        # Floating cantilevered tropical modernist sun-canopy roof slab on slim roof posts
        c.rect(x0 + 6, top + 6, W - 12, 2, tile[2])
        c.rect(x0 + 6, top + 6, W - 12, 1, tile[0])
        can_y = top - 14
        for sx in range(x0 + 16, x1 - 16, max(28, W // 4)):
            c.rect(sx, can_y + 4, 2, 10, conc[3])
            c.rect(sx, can_y + 4, 1, 10, conc[0])
        c.rect(x0 - 5, can_y, W + 10, 5, conc[1])
        c.rect(x0 - 5, can_y, W + 10, 2, conc[0])
        c.rect(x0 - 5, can_y + 4, W + 10, 2, conc[4])
        op.cast(c, x0 - 2, can_y + 6, W + 4, 4, 0.54)
        self.foot(CONCRETE)


class Duka(Block):
    """East African stone-arcade duka shop-house (1910-1970, Nairobi, Mombasa,
    Dar es Salaam, Kampala): dressed grey basalt or warm ochre-plaster colonnade
    under a pitched corrugated-iron hipped roof, upstairs timber verandah on
    two-storey blocks, painted Swahili/English fascia boards and shaded shop bays."""
    FLOORS = dict(row=2, tall=2, wide=2, hall=2, shop=1, cottage=1, hut=1, stall=1)
    H0, H1, PARA, HEAD = 58, 42, 0, 48

    def plan(self):
        self.bays = bays(self.x0 + 4, self.W - 8, 34)
        mid = self.bays[len(self.bays) // 2]
        self.door_x = (mid[0] + mid[1]) // 2
        self.door_size = (22, 44)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        wall, roof, fascia, fg = s['wall'], s['roof'], s['fascia'], s['fg']
        t0 = self.floor(0)[0]
        # Main masonry wall (dressed Nairobi grey stone ashlar or warm plaster)
        if s.get('stone'):
            panels(c, x0, top, W, base - top, wall, 18, 9, 2, self.seed)
        else:
            stucco(c, x0, top, W, base - top, wall, 2, self.seed)
        # Pitched corrugated-iron hipped roof rising cleanly above wide overhanging eaves
        rh = min(36, max(24, W // 5 + 12))
        over = 6
        rx0, rx1 = x0 - over, x1 + over
        rw = rx1 - rx0
        inset_max = min(rw // 4, rh)
        for dy in range(rh):
            t = dy / max(1, rh - 1)
            ins = round(inset_max * (1 - t))
            yy = top - rh + dy
            for xx in range(rx0 + ins, rx1 - ins):
                rib = (xx - rx0) % 4
                base_st = 1 if dy < rh * 0.30 else 2 if dy < rh * 0.72 else 3
                st = max(0, base_st - 1) if rib == 0 else min(6, base_st + 1) if rib == 3 else base_st
                if xx > rx1 - ins - max(6, round(ins * 0.85) + 6):
                    st = min(6, st + 1)
                c.p(xx, yy, roof[st])
        c.rect(rx0 + inset_max, top - rh - 1, max(4, rw - 2 * inset_max), 2, roof[0])
        c.rect(rx0, top, rw, 3, WOOD[2])
        c.rect(rx0, top, rw, 1, WOOD[0])
        c.rect(rx0, top + 3, rw, 2, WOOD[4])
        op.cast(c, x0, top + 5, W, 6, 0.54)
        # Upper-floor timber verandah with shuttered doors/windows on 2-storey duka
        if self.floors >= 2:
            t1, b1 = self.floor(1)
            c.rect(x0 + 2, t1 + 4, W - 4, b1 - t1 - 6, ROOM[5])
            op.cast(c, x0 + 2, t1 + 4, W - 4, 6, 0.52)
            for a, b_ in self.bays:
                cx = (a + b_) // 2
                sash(self, cx, b1 - 10, 14, 24, WHITE, wall)
                # Flanking timber shutters
                c.rect(cx - 12, b1 - 34, 4, 24, fascia[3])
                c.rect(cx + 8, b1 - 34, 4, 24, fascia[3])
            # Turned timber verandah railing & posts
            vy = b1 - 12
            c.rect(x0, vy, W, 2, WOOD[1])
            c.rect(x0, vy + 9, W, 3, WOOD[3])
            for px in range(x0 + 2, x1 - 2, 4):
                c.rect(px, vy + 2, 1, 7, WOOD[2])
            for a, _ in self.bays:
                c.rect(a - 1, t1 + 2, 3, b1 - t1 - 2, WOOD[2])
                c.rect(a - 1, t1 + 2, 1, b1 - t1 - 2, WOOD[0])
            c.rect(x1 - 4, t1 + 2, 3, b1 - t1 - 2, WOOD[3])
        # Bold hand-painted East African fascia signboard spanning the ground arcade
        sy = t0 + 2 if self.floors >= 2 else top + 5
        c.rect(x0 + 1, sy, W - 2, 13, fascia[2])
        c.rect(x0 + 1, sy, W - 2, 1, fascia[0])
        c.rect(x0 + 1, sy + 12, W - 2, 1, fascia[4])
        box_sign(self, x0 + 2, sy, W - 4, 13, s['word'], fascia, fg)
        op.cast(c, x0 + 2, sy + 13, W - 4, 5, 0.50)
        # Deep shaded ground-floor veranda arcade with stone/plaster pillars & bustling duka displays
        ay = sy + 13
        c.rect(x0 + 2, ay, W - 4, base - ay, ROOM[6])
        dx = self.door_x
        for a, b_ in self.bays:
            sw = b_ - a - 6
            if a <= dx < b_:
                glass_door(self, dx, base, 22, 42, WOOD, kind='shop')
                self.lamp(dx, ay + 2)
            elif sw >= 18:
                shopfront(self, a + 3, ay + 4, sw, base - ay - 4, WOOD, wall, s['goods'], transom=0)
            # Arcade columns between bays
            c.rect(a - 2, ay, 5, base - ay, wall[1])
            c.rect(a - 2, ay, 1, base - ay, wall[0])
            c.rect(a + 2, ay, 1, base - ay, wall[4])
            cast_right(c, a + 3, ay + 2, base - ay - 2, 3, 0.56)
        c.rect(x1 - 5, ay, 5, base - ay, wall[2])
        c.rect(x1 - 1, ay, 1, base - ay, wall[4])
        self.foot(CONCRETE)


class Sangga(Block):
    """Midcentury Korean commercial sangga & geundae brick shop-house (1930-1975,
    Seoul, Busan, Daegu): red-brick with granite banding, postwar glazed-tile
    concrete sangga, or pitched-roof yangok shop-house, dressed with crisp Hangul
    signboards and glowing vertical Hangul neon blade signs."""
    FLOORS = dict(row=3, tall=4, wide=3, hall=4, shop=2, cottage=2, hut=2, stall=1)
    H0, H1, PARA, HEAD = 56, 40, 18, 44

    def plan(self):
        self.bays = bays(self.x0 + 6, self.W - 12, 26)
        mid = self.bays[len(self.bays) // 2]
        self.door_x = (mid[0] + mid[1]) // 2
        self.door_size = (22, 44)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        wall, trim, accent = s['wall'], s['trim'], s['accent']
        pitched = s.get('pitched', False)
        t0 = self.floor(0)[0]
        if not pitched:
            self.deck(None, TAR, trim, y=top, hvac=False)
        # Wall material: red brick with granite bands, or glazed-tile concrete sangga
        if s.get('brick'):
            fm.brick(c, x0, top, W, base - top, wall)
        else:
            panels(c, x0, top, W, base - top, wall, 14, 8, 2, self.seed)
        if pitched:
            # Midcentury Korean yangok dark-slate hipped roof with overhanging eaves
            rh = min(32, max(22, W // 5 + 10))
            over = 5
            rx0, rx1 = x0 - over, x1 + over
            rw = rx1 - rx0
            inset_max = min(rw // 4, rh)
            for dy in range(rh):
                t = dy / max(1, rh - 1)
                ins = round(inset_max * (1 - t))
                yy = top - rh + dy
                for xx in range(rx0 + ins, rx1 - ins):
                    tile_st = 1 if dy < rh * 0.3 else 2 if dy < rh * 0.7 else 3
                    if dy % 4 == 3:
                        tile_st = min(6, tile_st + 2)
                    elif (xx + (dy // 4) * 3) % 6 == 0:
                        tile_st = min(6, tile_st + 1)
                    if xx > rx1 - ins - max(5, round(ins * 0.85) + 5):
                        tile_st = min(6, tile_st + 1)
                    c.p(xx, yy, SLATE[tile_st])
            c.rect(rx0 + inset_max, top - rh - 1, max(4, rw - 2 * inset_max), 2, SLATE[0])
            c.rect(rx0, top, rw, 3, WOOD[2])
            c.rect(rx0, top + 3, rw, 2, WOOD[4])
            op.cast(c, x0, top + 5, W, 5, 0.56)
        else:
            # Stepped granite/concrete Korean midcentury parapet cornice
            c.rect(x0 - 3, top, W + 6, 7, trim[1])
            c.rect(x0 - 3, top, W + 6, 2, trim[0])
            c.rect(x0 - 3, top + 6, W + 6, 2, trim[4])
            op.cast(c, x0, top + 8, W, 3, 0.58)
            # Raised central signboard parapet crown
            cw = min(56, max(30, W // 2))
            cx0 = x0 + (W - cw) // 2
            c.rect(cx0, top - 8, cw, 9, trim[1])
            c.rect(cx0, top - 8, cw, 2, trim[0])
            c.rect(cx0 + cw - 2, top - 8, 2, 9, trim[4])
        # Horizontal granite/tile belt bands + crisp gridded Korean midcentury windows
        for i in range(1, self.floors):
            t, b = self.floor(i)
            c.rect(x0, b - 2, W, 3, trim[1])
            c.rect(x0, b - 2, W, 1, trim[0])
            for a, b_ in self.bays:
                sash(self, (a + b_) // 2, b - 6, 15, 24, WHITE, trim)
        # Bold Hangul horizontal signboard across ground-floor fascia
        c.rect(x0 + 2, t0 + 2, W - 4, 14, accent[2])
        c.rect(x0 + 2, t0 + 2, W - 4, 1, accent[0])
        c.rect(x0 + 2, t0 + 15, W - 4, 1, accent[4])
        box_sign(self, x0 + 3, t0 + 2, W - 6, 14, s['word'], accent, CREAM)
        op.cast(c, x0 + 3, t0 + 16, W - 6, 3, 0.56)
        # Ground-floor glazed sliding wooden/aluminum shopfronts + entrance
        dx = self.door_x
        for a, b_ in self.bays:
            if a <= dx < b_:
                glass_door(self, dx, base, 22, 42, WOOD if s.get('brick') else ALU, kind='shop')
                self.lamp(dx, t0 + 17)
        left = [(a, b_) for a, b_ in self.bays if b_ <= dx - 10]
        right = [(a, b_) for a, b_ in self.bays if a >= dx + 10]
        for run in (left, right):
            if not run:
                continue
            a, b_ = run[0][0], run[-1][1]
            if b_ - a >= 20:
                shopfront(self, a + 2, t0 + 17, b_ - a - 4, base - t0 - 17,
                          WOOD if s.get('brick') else ALU, trim, s['goods'], transom=0)
        # Projecting vertical Hangul neon blade sign on left facade edge
        if self.floors >= 2 and W >= 80:
            _vertical_blade(self, x0 - 4, top + 12, s['blade'], accent, CREAM, s['neon'])
        self.foot(CONCRETE)


class Porteno(Block):
    """Rioplatense Beaux-Arts corner café notable & petit hotel (1905-1955,
    Buenos Aires, Montevideo, Rosario): warm French-influenced limestone plaster,
    steep dark-slate mansard roof with arched dormers, oxidized-copper corner
    cupola dome, tall shuttered French doors with wrought-iron balcones, and a
    mahogany-framed corner café with striped awning."""
    FLOORS = dict(row=3, tall=4, wide=3, hall=4, shop=2, cottage=2, hut=2, stall=1)
    H0, H1, PARA, HEAD = 60, 44, 0, 56

    def plan(self):
        self.bays = bays(self.x0 + 6, self.W - 12, 28)
        self.door_x = self.bays[0][0] + (self.bays[0][1] - self.bays[0][0]) // 2 if len(self.bays) >= 2 else self.x0 + self.W // 2
        self.door_size = (22, 44)

    def paint(self):
        c, s = self.c, self.s
        x0, x1, W, base, top = self.x0, self.x1, self.W, self.base, self.top
        wall, mansard, awn, cupola = s['wall'], s['mansard'], s['awning'], s['cupola']
        t0 = self.floor(0)[0]
        # Warm French-plaster ashlar facade with deep rusticated ground-floor base
        stucco(c, x0, top, W, base - top, wall, 1, self.seed)
        for yy in range(t0, base, 7):
            c.rect(x0, yy, W, 1, wall[4])
        # Steep dark-slate French mansard roof with ornate arched dormers
        mh = 28
        for dy in range(mh):
            t = dy / max(1, mh - 1)
            ins = round(8 * (1 - t))
            yy = top - mh + dy
            for xx in range(x0 - 2 + ins, x1 + 2 - ins):
                st = 1 if dy < 7 else 2 if dy < 19 else 3
                if dy % 4 == 3:
                    st = min(6, st + 1)
                elif (xx + (dy // 4) * 3) % 5 == 0:
                    st = min(6, st + 1)
                c.p(xx, yy, mansard[st])
        # Cresting ironwork rail along the top of the mansard
        c.rect(x0 + 6, top - mh - 2, W - 12, 2, wall[0])
        for fx in range(x0 + 8, x1 - 8, 5):
            c.rect(fx, top - mh - 5, 1, 3, INK[4])
        # Moulded cornice beneath the mansard eaves
        c.rect(x0 - 4, top, W + 8, 7, wall[1])
        c.rect(x0 - 4, top, W + 8, 2, wall[0])
        c.rect(x0 - 4, top + 6, W + 8, 2, wall[4])
        for xx in range(x0, x1, 7):
            raised(c, xx, top + 7, 3, 5, wall, 2)
        op.cast(c, x0, top + 12, W, 3, 0.56)
        # Arched dormers seated in the mansard slope (skipping the leftmost bay if cupola sits there)
        has_cupola = W >= 112
        for k, (a, b_) in enumerate(self.bays):
            if has_cupola and k == 0:
                continue
            dcx = (a + b_) // 2
            c.rect(dcx - 8, top - 18, 16, 17, wall[1])
            c.rect(dcx - 9, top - 20, 18, 3, wall[0])
            c.rect(dcx - 6, top - 22, 12, 2, wall[0])
            op.glass(c, dcx - 5, top - 15, 10, 12)
            self.panes.append((dcx - 4, top - 14, 8, 10, 'warm', h2(dcx, top, self.seed) < 0.55))
        # Iconic Buenos Aires corner copper cupola dome rising over the left corner bay
        if has_cupola:
            ba, bb = self.bays[0]
            ccx = (ba + bb) // 2
            crx = max(12, (bb - ba) // 2 + 2)
            # Stone drum + domed copper shell + finial spire
            c.rect(ccx - crx, top - 10, 2 * crx, 11, wall[1])
            c.rect(ccx - crx, top - 10, 2 * crx, 2, wall[0])
            dome_h = 24
            for dy in range(dome_h):
                u = dy / max(1, dome_h - 1)
                hw = max(2, round(crx * math.sqrt(max(0.0, 1.0 - (u * 0.94) ** 2))))
                yy = top - 11 - dy
                for dx_ in range(-hw, hw + 1):
                    nx = dx_ / max(1.0, hw)
                    st = 0 if nx < -0.45 else 1 if nx < 0.0 else 2 if nx < 0.45 else 4
                    if abs(dx_) in (hw // 2, hw):
                        st = min(6, st + 1)
                    c.p(ccx + dx_, yy, cupola[st])
            c.rect(ccx, top - 11 - dome_h - 9, 1, 9, GOLD[1])
            c.rect(ccx - 1, top - 11 - dome_h - 6, 3, 2, GOLD[0])
        # Upper floors: tall French casement doors + projecting wrought-iron balcones
        for i in range(1, self.floors):
            t, b = self.floor(i)
            for a, b_ in self.bays:
                cx = (a + b_) // 2
                sash(self, cx, b - 6, 15, 30, WHITE, wall)
                # Flanking timber French shutters
                c.rect(cx - 12, b - 36, 3, 30, awn[3])
                c.rect(cx + 9, b - 36, 3, 30, awn[3])
                # Projecting stone balcony slab + wrought-iron railing
                by = b - 5
                op.cast(c, cx - 12, by + 3, 24, 3, 0.56)
                c.rect(cx - 12, by, 24, 3, wall[1])
                c.rect(cx - 12, by, 24, 1, wall[0])
                c.rect(cx - 12, by + 2, 24, 1, wall[4])
                c.rect(cx - 11, by - 9, 22, 1, INK[1])
                c.rect(cx - 11, by - 8, 22, 1, INK[4])
                for rx in range(cx - 11, cx + 12, 3):
                    c.rect(rx, by - 8, 1, 8, INK[4])
        # Moulded stone belt course over the café notable ground floor
        c.rect(x0 - 2, t0 - 3, W + 4, 5, wall[1])
        c.rect(x0 - 2, t0 - 3, W + 4, 1, wall[0])
        c.rect(x0 - 2, t0 + 1, W + 4, 1, wall[4])
        op.cast(c, x0, t0 + 2, W, 3, 0.56)
        # Ground-floor mahogany café notable storefront + brass fascia + striped awning
        dx = self.door_x
        c.rect(x0 + 3, t0 + 3, W - 6, 12, awn[3])
        c.rect(x0 + 3, t0 + 3, W - 6, 1, GOLD[1])
        c.rect(x0 + 3, t0 + 14, W - 6, 1, GOLD[2])
        box_sign(self, x0 + 4, t0 + 3, W - 8, 12, s['word'], awn, GOLD)
        for a, b_ in self.bays:
            sw = b_ - a - 6
            if a <= dx < b_:
                glass_door(self, dx, base, 22, 44, WOOD, kind='shop')
                self.lamp(dx - 13, t0 + 20)
                self.lamp(dx + 12, t0 + 20)
            elif sw >= 16:
                shopfront(self, a + 3, t0 + 17, sw, base - t0 - 17, WOOD, wall, 'counter', transom=0)
                c.rect(a + 3, base - 6, sw, 2, GOLD[2])
        awning(c, x0 + 3, t0 + 15, W - 6, awn, CREAM, depth=6)
        self.foot(CONCRETE)


# ------------------------------------------------------------------ the looks

NEW = {
    'cairo': (Cairo, 'Cairo apartment house', [
        dict(wall=SAND, shutter=WOOD, rail=INK), dict(kind='frame', wall=SAND, shutter=SAGE, rail=INK, shift=2),
        dict(wall=PEACH, shutter=JADE, rail=INK, shift=4)]),
    'tonglau': (TongLau, 'Hong Kong tong lau', [
        dict(wall=CREAM, frame=JADE, grille=JADE, enclosed=0.3), dict(wall=MINT, frame=STEEL, grille=CRIMSON, enclosed=0.6, shift=2),
        dict(wall=PALEBLUE, frame=ALU, grille=INK, enclosed=0.0, shift=4)]),
    'highstreet': (HighStreet, 'British high street', [
        dict(wall=BRICK, sash=WHITE, pilaster=SAGE), dict(wall=BUFF, sash=CREAM, pilaster=OXBLOOD, arched=True, shift=3),
        dict(wall=BRICK, sash=CREAM, pilaster=INK, arched=True, shift=1)]),
    'precinct': (HighStreet, 'Shopping precinct', [dict(kind='precinct', frame=ALU, shift=5)]),
    'storey': (Storey, 'Lagos storey-building', [
        dict(wall=SAND, frame=JADE, breeze=CONCRETE, roof=RUST, tank=DOVE),
        dict(wall=MINT, frame=COBALT, breeze=WHITE, roof=TIN, tank=COBALT, bars=CRIMSON, shift=2),
        dict(wall=PEACH, frame=CRIMSON, breeze=SAND, roof=IRONROOF['red'], tank=DOVE, shift=5)]),
    'habana': (Habana, 'Havana portales', [
        dict(wall=SKY, shutter=JADE, trim=WHITE, under=PEACH), dict(wall=SALMON, shutter=COBALT, trim=WHITE, under=SAND, shift=2),
        dict(wall=LILAC, trim=WHITE, shutter=WOOD, deco=True, shift=4)]),
    'mission': (Mission, 'California mission revival', [
        dict(wall=WHITE, iron=INK, door=WOOD, ink=OXBLOOD), dict(wall=CREAM, iron=INK, door=JADE, ink=JADE, shift=2),
        dict(wall=PEACH, iron=INK, door=OXBLOOD, ink=COBALT, shift=4)]),
    'walkup': (Walkup, 'New York walk-up', [
        dict(wall=BRICK, sash=WHITE, cornice=SAGE), dict(wall=BUFF, sash=CREAM, cornice=OXBLOOD, shift=2),
        dict(kind='brownstone', sash=CREAM, cornice=CHOCOLATE)]),
    'gas': (GasStation, 'Gas station', [
        dict(brand=RED, ink=WHITE, name='REGAL', price=119), dict(brand=COBALT, ink=YELLOW, name='STAR', price=109),
        dict(brand=GREEN, ink=WHITE, name='ACE', price=124)]),
    'drivein': (DriveIn, 'Burger drive-in', [
        dict(colour=CRIMSON, ink=YELLOW, neon='red'), dict(colour=TURQ, ink=WHITE, word='TACOS', neon='pink'),
        dict(colour=SAFFRON, ink=CRIMSON, word='DOGS', neon='blue')]),
    'market': (Market, 'Supermarket', [
        dict(wall=CREAM, face=RED, ink=WHITE, word='FOODS', neon='red'), dict(wall=WHITE, face=JADE, ink=WHITE, word='MARKET', neon='green'),
        dict(wall=BUFF, face=COBALT, ink=YELLOW, word='SAVE', neon='blue')]),
    'chicagoloft': (ChicagoLoft, 'Chicago School commercial tower', [
        dict(wall=TERRACOTTA, base=LIMESTONE, cornice=VERDIGRIS, trim=LIMESTONE, frame=BRONZE, awning=(GREEN, WHITE)),
        dict(wall=CREAM, base=CONCRETE, cornice=BRONZE, trim=CREAM, frame=BRONZE, awning=(OXBLOOD, CREAM), shift=2),
        dict(wall=BUFF, brick=True, base=LIMESTONE, cornice=CHOCOLATE, trim=LIMESTONE, frame=INK, shift=4)]),
    'moderne': (Moderne, 'Streamline Moderne commercial block', [
        dict(wall=LIMESTONE, vitro=VITROLITE_JADE, word='REXALL', blade='DRUGS', neon='red', goods='shelves'),
        dict(wall=CREAM, vitro=VITROLITE_OX, word='AUTOMAT', blade='GRILL', neon='blue', goods='counter', shift=2),
        dict(wall=MINT, vitro=VITROLITE_NAVY, word='ASTOR', blade='HOTEL', neon='amber', goods='racks', shift=4)]),
    'deptstore': (DeptStore, 'Midcentury department store', [
        dict(stone=LIMESTONE, trim=BRONZE, accent=JADE),
        dict(stone=BUFF, trim=BRONZE, accent=OXBLOOD, shift=2),
        dict(stone=CREAM, trim=VERDIGRIS, accent=COBALT, shift=4)]),
    'greystone': (Greystone, 'Midwest greystone apartment', [
        dict(stone=LIMESTONE, upper=LIMESTONE, trim=PINE),
        dict(stone=LIMESTONE, upper=BRICK, brick=True, trim=CREAM, shift=2),
        dict(stone=BUFF, upper=BUFF, brick=True, trim=CHOCOLATE, shift=4)]),
    'courtyard': (CourtyardApt, 'Brick courtyard apartment', [
        dict(wall=BRICK, stone=LIMESTONE, trim=PINE),
        dict(wall=BUFF, stone=CREAM, trim=BRONZE, shift=2),
        dict(wall=CHOCOLATE, stone=LIMESTONE, trim=SAGE, shift=4)]),
    'googie': (Googie, 'Midcentury Googie commercial', [
        dict(fascia=TURQ, brick=CREAM, word='LANES', neon='pink', goods='counter'),
        dict(fascia=CRIMSON, brick=BUFF, word='AUTOS', neon='blue', goods='racks', shift=2),
        dict(fascia=SAFFRON, brick=SAGE, word='COFFEE', neon='red', goods='counter', shift=4)]),
    'midbungalow': (ChicagoBungalow, 'Chicago brick bungalow', [
        dict(wall=BRICK, roof=TERRACOTTA, stone=LIMESTONE, trim=CREAM),
        dict(wall=BUFF, roof=SLATE, stone=LIMESTONE, trim=PINE, shift=2),
        dict(wall=CHOCOLATE, roof=SLATE, stone=CREAM, trim=CREAM, shift=4)]),
    'cornertavern': (CornerTavern, 'Corner tavern and storefront', [
        dict(wall=BRICK, stone=LIMESTONE, cap=VERDIGRIS, awning=JADE, transom=GOLD, word='TAP ROOM', blade='TAVERN', ghost='BEER', neon='amber', goods='counter'),
        dict(wall=BUFF, stone=LIMESTONE, cap=SLATE, awning=OXBLOOD, transom=TURQ, word='PHARMACY', blade='DRUGS', ghost='SODA', neon='red', goods='shelves', shift=2),
        dict(wall=CHOCOLATE, stone=CREAM, cap=BRONZE, awning=COBALT, transom=SAFFRON, word='DELI', blade='DELI', ghost='DELI', neon='blue', goods='counter', shift=4)]),
    'brise': (BriseSoleil, 'Tropical Modernist brise-soleil block', [
        dict(conc=CREAM, tile=COBALT, glass='blue', mode='eggcrate'),
        dict(conc=SAND, tile=JADE, glass='green', mode='vertical', shift=2),
        dict(conc=CONCRETE, tile=TERRACOTTA, glass='bronze', mode='horizontal', shift=4)]),
    'duka': (Duka, 'East African stone-arcade duka', [
        dict(wall=NAIROBI_STONE, stone=True, roof=IRONROOF['red'], fascia=OXBLOOD, fg=CREAM, word='DUKA  HOTELI', goods='shelves'),
        dict(wall=CORAL_STUCCO, roof=TIN, fascia=JADE, fg=YELLOW, word='CHAI  BAZAAR', goods='counter', shift=2),
        dict(wall=SAND, roof=BASALT_TIN, fascia=COBALT, fg=CREAM, word='TAILOR  DUKA', goods='racks', shift=4)]),
    'sangga': (Sangga, 'Midcentury Korean sangga shop-house', [
        dict(wall=BRICK, brick=True, trim=LIMESTONE, accent=OXBLOOD, word='다방', blade='다방', neon='amber', goods='counter'),
        dict(wall=CREAM, trim=TURQ, accent=COBALT, word='약국', blade='약국', neon='blue', goods='shelves', shift=2),
        dict(wall=BRICK, brick=True, pitched=True, trim=CREAM, accent=JADE, word='식당', blade='식당', neon='red', goods='counter', shift=4)]),
    'porteno': (Porteno, 'Rioplatense Beaux-Arts cafe and petit hotel', [
        dict(wall=CREAM, mansard=SLATE, awning=OXBLOOD, cupola=VERDIGRIS, word='CAFE NOTABLE'),
        dict(wall=SAND, mansard=SLATE, awning=JADE, cupola=BRONZE, word='CONFITERIA', shift=2),
        dict(wall=PEACH, mansard=SLATE, awning=COBALT, cupola=SLATE, word='HOTEL', shift=4)]),
}
ABOUT = {
    'cairo': ('modern-stucco', 'A concrete apartment house over shops, with balconies, shutters and a pigeon loft on the roof.'),
    'tonglau': ('modern-stucco', 'A shop-house over an arcade, with verandahs above and signboards hung down the front.'),
    'highstreet': ('bengal-brick', 'A row of shops with signwritten fascias, flats above and a slate roof.'),
    'precinct': ('concrete-frame', 'A shopping precinct of concrete panels, a canopy over the walk.'),
    'storey': ('modern-stucco', 'A storey-building: shops below, balconies behind breeze blocks, an iron roof.'),
    'habana': ('modern-stucco', 'A pastel building over an arcade, with tall shuttered doors and iron balconies.'),
    'mission': ('white-plaster', 'A white stucco shop building under red barrel tile, with arched windows.'),
    'walkup': ('bengal-brick', 'A walk-up apartment house with fire escapes, a cornice and a shop below.'),
    'gas': ('concrete-frame', 'A gas station: pumps under a canopy, an office and service bays.'),
    'drivein': ('white-plaster', 'A drive-in burger stand with walk-up windows and a neon arrow.'),
    'market': ('concrete-frame', 'A supermarket with its specials in the windows.'),
    'chicagoloft': ('bengal-brick', 'A steel-frame commercial block with wide three-part Chicago windows and a projecting cornice.'),
    'moderne': ('modern-stucco', 'A Streamline Moderne block with chrome speed-lines, glass block, Vitrolite glass and a neon blade sign.'),
    'deptstore': ('modern-stucco', 'A grand limestone department store with illuminated display vitrines, a bronze marquee and clock crest.'),
    'greystone': ('modern-stucco', 'A Midwest greystone apartment with projecting polygonal bay windows and a stone front stoop.'),
    'courtyard': ('bengal-brick', 'A U-shaped brick courtyard apartment framing a recessed landscaped entry court.'),
    'googie': ('white-plaster', 'A midcentury modern commercial building under a cantilevered canopy with a neon pylon.'),
    'midbungalow': ('bengal-brick', 'A pitched-roof Chicago brick bungalow with a dormer, sunroom and covered front porch.'),
    'cornertavern': ('bengal-brick', 'A brick corner tavern and storefront with a turreted corner bay, wraparound awning and neon sign.'),
    'brise': ('concrete-frame', 'A Tropical Modernist block raised on pilotis behind a deep concrete brise-soleil sun-screen.'),
    'duka': ('modern-stucco', 'An East African stone-arcade duka shop-house under a pitched corrugated-iron roof.'),
    'sangga': ('bengal-brick', 'A midcentury Korean brick or tiled sangga shop-house with Hangul signboards.'),
    'porteno': ('modern-stucco', 'A Rioplatense Beaux-Arts corner café and petit hotel under a dark-slate mansard and copper cupola.'),
}
FORMS = dict(cairo='row shop wide tall cottage hall', tonglau='row shop tall cottage hut', highstreet='row shop wide tall hall', precinct='row shop wide tall hall',
             storey='row shop wide tall hall', habana='row shop wide tall hall', mission='row shop wide tall cottage hall',
             walkup='row shop tall hall cottage hut', gas='row wide hall', drivein='row shop cottage', market='row wide hall',
             chicagoloft='row tall wide hall shop cottage', moderne='row tall wide shop cottage hall',
             deptstore='wide hall row tall', greystone='row tall cottage hut shop hall',
             courtyard='wide row tall hall', googie='row wide hall shop',
             midbungalow='row cottage shop', cornertavern='row tall shop cottage',
             brise='row tall wide hall shop', duka='row wide shop cottage hall',
             sangga='row tall shop cottage hall', porteno='row tall wide shop cottage hall')
fmod.LOOKS.update(NEW)
fmod.ABOUT.update(ABOUT)
fmod.FORMS.update(FORMS)
fmod.register()

SHOW = {'cairo': [('row', 12), ('tall', 10), ('shop', 7)], 'tonglau': [('row', 12), ('tall', 7), ('hut', 4)],
        'highstreet': [('row', 12), ('wide', 16), ('shop', 7)], 'storey': [('row', 12), ('tall', 10), ('shop', 7)],
        'habana': [('row', 12), ('tall', 10), ('shop', 7)], 'mission': [('row', 12), ('hall', 17), ('cottage', 6)],
        'walkup': [('row', 12), ('tall', 10), ('shop', 7)], 'gas': [('wide', 16), ('row', 12)],
        'drivein': [('row', 12), ('cottage', 6)], 'market': [('wide', 16), ('row', 12)],
        'chicagoloft': [('tall', 10), ('row', 12), ('wide', 16)], 'moderne': [('row', 12), ('tall', 10), ('shop', 7)],
        'deptstore': [('wide', 16), ('row', 12)], 'greystone': [('row', 10), ('tall', 9), ('cottage', 6)],
        'courtyard': [('wide', 16), ('row', 12)], 'googie': [('row', 12), ('wide', 16)],
        'midbungalow': [('row', 10), ('cottage', 7)], 'cornertavern': [('row', 11), ('tall', 10), ('shop', 7)],
        'brise': [('row', 12), ('tall', 10), ('wide', 16)], 'duka': [('row', 12), ('shop', 7)],
        'sangga': [('row', 10), ('tall', 9), ('shop', 7)], 'porteno': [('row', 12), ('tall', 10), ('shop', 7)]}


def sheets(out, only=None):
    from art import front_family as ff
    looks = [k for k in NEW if not only or k in only]
    bands = []
    for k in looks:
        cls, label, colours = NEW[k]
        cells = [(f'{form} {n * 16}px', fmod.build(k, 0, form, n, 3)) for form, n in SHOW[k]]
        cells += [(f'colour {v}', fmod.build(k, v, SHOW[k][0][0], SHOW[k][0][1], 5 + v)) for v in range(1, len(colours))]
        bands.append((f'{k} · {label}', cells))
    ff.ab(out, bands, masters=False, zoom=2)
    h = fmod.house
    rows = [('Cairo, 1975', [h('cairo', v % 3, f, n, 10 + v) for v, (f, n) in enumerate(
                [('row', 12), ('tall', 9), ('shop', 7), ('row', 10), ('tall', 11)])]),
            ('Hong Kong, 1965', [h('tonglau', v % 3, f, n, 20 + v) for v, (f, n) in enumerate(
                [('row', 9), ('tall', 7), ('row', 8), ('tall', 6), ('row', 9), ('shop', 6)])]),
            ('Leeds, 1975', [h('highstreet', 0, 'row', 12, 30), h('highstreet', 1, 'wide', 14, 31),
                             h('highstreet', 2, 'row', 12, 32), h('highstreet', 0, 'shop', 7, 33)]),
            ('Lagos, 1980', [h('storey', v % 3, f, n, 40 + v) for v, (f, n) in enumerate(
                [('row', 11), ('tall', 9), ('shop', 7), ('row', 10)])]),
            ('Havana, 1955', [h('habana', 0, 'row', 12, 50), h('habana', 2, 'tall', 10, 51), h('habana', 1, 'row', 10, 52),
                              h('habana', 0, 'shop', 7, 53)]),
            ('Santa Barbara, 1985', [h('mission', 0, 'hall', 17, 60), h('mission', 1, 'row', 10, 61),
                                     h('drivein', 0, 'row', 10, 62), h('mission', 2, 'row', 12, 63)]),
            ('Brooklyn, 1975', [h('walkup', 0, 'tall', 10, 70), h('walkup', 2, 'row', 9, 71), h('walkup', 2, 'row', 9, 72),
                                h('walkup', 1, 'row', 12, 73)]),
            ('The roadside, 1985', [h('gas', 0, 'wide', 16, 80), h('market', 1, 'wide', 16, 81), h('drivein', 2, 'row', 10, 82)]),
            ('Chicago, 1935-1955', [h('midbungalow', 0, 'row', 9, 89), h('greystone', 0, 'row', 10, 90),
                                    h('cornertavern', 0, 'row', 10, 91), h('moderne', 0, 'row', 11, 92),
                                    h('chicagoloft', 0, 'tall', 10, 93), h('deptstore', 0, 'wide', 14, 94),
                                    h('googie', 0, 'row', 11, 95)]),
            ('Seoul, 1955', [h('sangga', 0, 'row', 10, 100), h('sangga', 1, 'tall', 9, 101),
                             h('sangga', 2, 'row', 10, 102), h('sangga', 0, 'shop', 7, 103)]),
            ('Nairobi, 1955', [h('duka', 0, 'row', 11, 110), h('duka', 1, 'shop', 8, 111),
                               h('brise', 0, 'tall', 10, 112), h('duka', 2, 'row', 10, 113)]),
            ('Buenos Aires, 1950', [h('porteno', 0, 'row', 11, 120), h('porteno', 1, 'tall', 10, 121),
                                    h('brise', 1, 'row', 11, 122), h('porteno', 2, 'row', 10, 123)])]
    ff.street(out.replace('.png', '-street.png'), rows, zoom=2)
    ff.street(out.replace('.png', '-street-night.png'), rows, zoom=2, night=True)


if __name__ == '__main__':
    sheets(sys.argv[1] if len(sys.argv) > 1 else 'artifacts/modern/ab4.png', sys.argv[2:] or None)
