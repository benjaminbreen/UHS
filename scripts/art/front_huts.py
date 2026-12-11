"""Huts and tents: round and portable dwellings, drawn by hand-banded turning.

    .venv/bin/python scripts/art/front_huts.py artifacts/huts/sheet.png [study ...]

A round house looks the same from every side, so it has no side wall to
shear. `turn` paints a solid of revolution column by column: each pixel takes
a step of a curated palette by how far round the form it lies (a lit band
left of centre, the core shadow right), and a covering adds its courses,
seams and strands on top. The ground ellipse is shallow (`RY`), as the old
round sprites had it: they read as standing things, not plans.

A door on a round wall is drawn on the wall: it sits a little round the
curve, narrows as it turns away, and its head and sill follow the wall's
ellipse. The palettes are the game's own (`steppePalette`, `foragerPalette`
in regional-houses.json), dark to light.
"""
from pathlib import Path
import json
import math
import random
import sys

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))

from art.front_materials import C, h2  # noqa: E402
from art.front_kit import finish, consolidate  # noqa: E402


def _rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)


_DATA = json.loads((ROOT / 'src/content/graphics/regional-houses.json').read_text())
PAL = {k: [_rgb(c) for c in v] for k, v in {**_DATA['foragerPalette'], **_DATA['steppePalette']}.items()}
PAL.update({k: [_rgb(c) for c in v] for k, v in {
    'straw': ['#4e3a1c', '#7c5c26', '#a98034', '#cfa44a', '#e6c46e', '#f4dc98'],
    'straw-old': ['#3e3424', '#625238', '#88744e', '#aa9568', '#c6b288', '#dccca6'],
    'reed': ['#33301f', '#524c32', '#746c48', '#958c62', '#b2aa80', '#cbc49e'],
    'hide': ['#40281a', '#68432c', '#8f6340', '#b38558', '#cfa676', '#e4c49a'],
    'hide-pale': ['#4a3a2a', '#745c42', '#9c805e', '#bea27c', '#d8c09c', '#ece0c4'],
    'mud': ['#3e2a1e', '#644430', '#8a6244', '#ae8460', '#c8a27a', '#dcbe98'],
    'whitewash': ['#4e4a42', '#7a7466', '#a8a290', '#cdc8b6', '#e6e2d2', '#f6f3e8'],
    'wattle': ['#2e2216', '#4c3824', '#6c5234', '#8c6e48', '#ab8c62', '#c6aa80'],
    'cedar': ['#2a1812', '#48281c', '#6c3e2a', '#92563a', '#b2724e', '#cc9268'],
    'cedar-grey': ['#2c2a2a', '#4a4644', '#6c6662', '#8e8882', '#aea8a0', '#cac4ba'],
    'palm': ['#2a2414', '#463c22', '#665a32', '#887a46', '#a89a60', '#c4b882'],
    'canvas': ['#4a463a', '#78725e', '#a49e86', '#c8c2a8', '#e0dcc4', '#f2eedc'],
    'expedition': ['#553d31', '#7a4a30', '#925633', '#b8722f', '#d18c39', '#ebbd5c'],
    'paint-red': ['#3a1210', '#6a1e16', '#9c3020', '#c4442a', '#d8623a', '#e88a58'],
}.items()})
DARK = (30, 22, 20, 255)
DOORWAY = (56, 40, 34, 255)
RY = 0.26


def band(u):
    """Palette step across a turned form: the rim turning away a little dim,
    a lit band left of centre, the body, then the core shadow on the right."""
    return 3 if u < -0.78 else 5 if u < -0.32 else 4 if u < 0.12 else 3 if u < 0.52 else 2 if u < 0.84 else 1


def turn(c, cx, gy, H, radius, pal, tex=None, step=0.5):
    """A solid of revolution whose foot's centre is on row `gy`: `radius(z)`
    for z in 0..H. `tex(x, u, z, k)` returns a palette step or a colour."""
    R = max(radius(z * H / 24) for z in range(25))
    for x in range(int(cx - R) - 1, int(cx + R) + 2):
        dx = x + 0.5 - cx
        z = 0.0
        while z <= H:
            r = radius(z)
            if abs(dx) <= r and r > 0.3:
                u = dx / r
                sy = round(gy - z + RY * math.sqrt(max(0.0, r * r - dx * dx)))
                k = band(u)
                col = tex(x, u, z, k) if tex else k
                if isinstance(col, int):
                    col = pal[max(0, min(5, col))]
                c.p(x, sy, col)
            z += step


def ring_y(cx, gy, r, x):
    """The row where the front of a ring of radius r crosses column x."""
    dx = x + 0.5 - cx
    return gy + RY * math.sqrt(max(0.0, r * r - dx * dx))


def wall_door(c, cx, gy, R, theta, w, h, paint, frame=None, arch=0):
    """A door on a round wall, `theta` round from the front (+ to the right):
    it narrows as it turns and its sill and head follow the wall's curve.
    `paint(a, v, edge)` colours it, a across and v down, 0..1."""
    xs = []
    for x in range(int(cx - R), int(cx + R) + 1):
        dx = x + 0.5 - cx
        if abs(dx) >= R:
            continue
        phi = math.asin(dx / R)
        a = (phi - theta) * R
        if abs(a) > w / 2 + (2 if frame else 0):
            continue
        xs.append(x)
        sill = round(gy + RY * R * math.cos(phi))
        ai = (a + w / 2) / w
        top_h = h - (arch * (1 - math.sqrt(max(0.0, 1 - (2 * ai - 1) ** 2))) if arch else 0)
        if abs(a) > w / 2:
            for yy in range(round(sill - h - 2), sill + 1):
                c.p(x, yy, frame[4 if a < 0 else 1])
            continue
        for yy in range(round(sill - top_h), sill + 1):
            v = (yy - (sill - top_h)) / max(1, top_h)
            col = paint(ai, v, yy <= sill - top_h + 1)
            if col:
                c.p(x, yy, col)
        if frame:
            c.p(x, round(sill - h - 2), frame[3]); c.p(x, round(sill - h - 1), frame[1])
    return (min(xs) + max(xs)) // 2 if xs else cx


def knot(c, cx, top, pal):
    """Straw gathered at a cone's apex and bound: the finial of every
    thatched round house."""
    for k, row in enumerate(('.#.#.', '#.#.#', '.###.', '.###.', '..#..')):
        for i, ch in enumerate(row):
            if ch == '#':
                c.p(cx - 2 + i, top + k, pal[4 if i < 2 else 2])
    c.rect(cx - 2, top + 3, 5, 1, PAL['wood'][1])


def poles_out(c, cx, top, n, spread, pal):
    """Poles crossing at a cone's smoke hole and fanning out above it."""
    for i in range(n):
        f = (i - (n - 1) / 2) / max(1, (n - 1) / 2)
        L = 9 + (i % 2) * 3
        for k in range(L):
            c.p(round(cx + f * spread * k / L), top - k, pal[3 if f < 0 else 1 if f > 0.3 else 2])


# --------------------------------------------------------------- props

def hurdle(c, x0, x1, gy, pal):
    """A run of woven wattle beside the house: stakes, rods over and under."""
    step = 1 if x1 > x0 else -1
    for x in range(x0, x1, step):
        n = abs(x - x0)
        lift = n // 6
        for row in range(3):
            y = gy - 3 - row * 3 - lift
            c.p(x, y, pal[3 if (x // 3 + row) % 2 else 1]); c.p(x, y + 1, pal[2])
        if n % 5 == 0:
            for yy in range(gy - 12 - lift, gy - lift + 1):
                c.p(x, yy, pal[2])
            c.p(x, gy - 13 - lift, pal[4])


def hitching(c, x0, x1, gy):
    """Two posts and the rope between them, for the horses."""
    w = PAL['wood']
    for px in (x0, x1):
        c.rect(px, gy - 14, 2, 14, w[2]); c.p(px, gy - 14, w[4])
    for x in range(x0, x1 + 1):
        t = (x - x0) / max(1, x1 - x0)
        c.p(x, round(gy - 12 + 2 * math.sin(t * math.pi)), PAL['rope'][2])


def fuel(c, x, gy):
    """Dung cakes stacked to dry: the steppe's firewood."""
    d = PAL['dung']
    for row in range(3):
        for i in range(3 - row):
            xx, yy = x + i * 6 + row * 3, gy - row * 3
            c.rect(xx, yy - 3, 6, 3, d[3]); c.rect(xx, yy - 3, 6, 1, d[5]); c.p(xx + 5, yy - 2, d[1])


def standard(c, x, gy):
    """A tall pole with a tuft of horsehair at the top, by the door."""
    w, hh = PAL['wood'], PAL['horsehair']
    c.rect(x, gy - 34, 1, 34, w[3]); c.rect(x + 1, gy - 34, 1, 34, w[1])
    for k in range(9):
        half = 1 + k // 3
        c.rect(x - half + 1, gy - 32 + k, half * 2, 1, hh[2 if k % 3 else 3])
    c.rect(x - 1, gy - 36, 4, 2, PAL['ochre'][4])


def rack(c, x, gy):
    """A drying rack: two forked poles, a rail, strips hung over it."""
    w = PAL['wood']
    for px in (x, x + 18):
        c.rect(px, gy - 20, 1, 20, w[3]); c.p(px - 1, gy - 21, w[3]); c.p(px + 1, gy - 21, w[3])
    c.rect(x, gy - 19, 19, 1, w[2])
    for k, xx in enumerate(range(x + 3, x + 17, 4)):
        c.rect(xx, gy - 18, 2, 7 + k % 2 * 2, PAL['meat'][3 - k % 2]); c.p(xx, gy - 18, PAL['meat'][4])


def hearth(c, x, gy):
    """A ring of hearthstones round the ash of the fire."""
    s, ash = PAL['stone'], PAL['ash']
    c.rect(x - 6, gy - 3, 13, 3, s[3]); c.rect(x - 6, gy - 3, 13, 1, s[4])
    c.rect(x - 3, gy - 3, 7, 2, ash[1])


def windbreak(c, x0, x1, gy):
    """A crescent of brush on the windward side."""
    br, leaf = PAL['branch'], PAL['brush']
    for x in range(x0, x1):
        u = (x - x0) / max(1, x1 - x0 - 1)
        hgt = int(9 + 3 * math.sin(u * math.pi))
        base = gy - int(3 * math.sin(u * math.pi))
        for k in range(hgt):
            n = int(h2(x, k, 29) * 12)
            c.p(x, base - k, br[1 + n % 3] if n % 3 == 0 else leaf[2 + (n % 4 == 0) - (k < 2)])
        if h2(x, 7, 3) < 0.33:
            c.p(x, base - hgt, leaf[4])


def gear(c, name, x, gy):
    w, s, br = PAL['wood'], PAL['stone'], PAL['branch']
    if name == 'coolamon':
        for i in range(-4, 5):
            c.p(x + i, gy, w[2]); c.p(x + i, gy - 1, w[4] if abs(i) > 2 else w[1])
    elif name == 'grindstone':
        for i in range(-4, 5):
            c.p(x + i, gy, s[2]); c.p(x + i, gy - 1, s[4])
        for i in range(-1, 2):
            c.p(x + i, gy - 2, s[5])
    elif name == 'spears':
        for k in range(26):
            c.p(x + k // 6, gy - k, br[3 if k % 4 else 2]); c.p(x + 2 + k // 5, gy - k, br[2])
    elif name == 'sled':
        c.rect(x, gy - 3, 22, 1, w[3]); c.rect(x, gy - 2, 22, 1, w[1])
        for k in range(0, 22, 4):
            c.rect(x + k, gy - 6, 3, 3, w[4 if k % 8 else 3])
        c.p(x - 1, gy - 4, w[3])
    elif name == 'kayak':
        for px in (x + 3, x + 22):
            c.rect(px, gy - 7, 4, 7, s[3]); c.rect(px, gy - 7, 4, 1, s[5])
        for xx in range(x - 3, x + 32):
            t = (xx - x + 3) / 35
            hh = max(1, round(3 * math.sin(t * math.pi)))
            c.rect(xx, gy - 8 - hh, 1, hh, PAL['hide'][3]); c.p(xx, gy - 8 - hh, PAL['hide'][5])
    elif name == 'pots':
        e = PAL['earth']
        for i, dx in enumerate((0, 7)):
            hh = 8 - i * 2
            for k in range(hh):
                half = round(3 * math.sin((k + 1) / (hh + 1) * math.pi)) + 1
                for j in range(-half, half):
                    c.p(x + dx + j, gy - k, e[4 if j < 0 else 2])
            c.rect(x + dx - 1, gy - hh, 2, 1, e[1])


def gear_at(c, s, cx, gy, R):
    left, right = round(cx - R - 4), round(cx + R + 4)
    base = gy + round(R * RY * 0.5)
    for i, g in enumerate(s['gear']):
        if g == 'hitching':
            hitching(c, left - 22, left - 4, base)
        elif g == 'fuel':
            fuel(c, right, base)
        elif g == 'standard':
            standard(c, left - 4, base)
        elif g == 'rack':
            rack(c, right, base)
        elif g == 'hearth':
            hearth(c, right + 8, base + 2)
        elif g == 'windbreak':
            windbreak(c, left - 24, left, base)
        elif g == 'hurdles':
            hurdle(c, round(cx - R * 0.55), 1, base + 4, PAL['wattle'])
            hurdle(c, round(cx + R * 0.55), c.w - 2, base + 4, PAL['wattle'])
        else:
            gear(c, g, (left - 14) if i % 2 == 0 else (right + 6), base)


# --------------------------------------------------------------- forms

APPLIQUE = ('##.###.#', '#..#.#..', '#.##.#.#', '#....#.#')


def ger(s):
    """The lattice tent: a drum of felt, slightly bellied, under a low
    cone of felt to the crown ring, roped round, an appliqué band at the
    head and foot of the wall in the household's colour."""
    W = s['W']
    R = W / 2 - 2
    hw = round(R * 0.74)
    rise = round(R * 0.6)
    crown = max(3, R * 0.15)
    felt, rope, acc = PAL[s['felt']], PAL['rope'], PAL[s['accent']]

    def radius(z):
        if z <= hw:
            return R * (1 + 0.035 * math.sin(math.pi * z / hw))
        t = (z - hw) / rise
        return crown + (R + 1.5 - crown) * (1 - t ** 1.25) ** 0.9

    ropes = [round(hw * k / (s['ropes'] + 1)) for k in range(1, s['ropes'] + 1)]

    def tex(x, u, z, k):
        if z <= hw:
            if s['bands'] and (z < 4 or hw - 5 <= z < hw - 0.5):
                j = int(z - (0 if z < 4 else hw - 5))
                col = int((u + 1) * R) % 8
                if 0 < j < 4 and APPLIQUE[j - 1][col] == '#':
                    return felt[min(5, k + 1)]
                return acc[k - 1]
            if any(abs(z - r) < 0.6 for r in ropes):
                return rope[k - 1]
            if any(abs(z - r - 1) < 0.6 for r in ropes):
                return felt[min(5, k + 1)]
            return k
        if z < hw + 1.2:
            return felt[max(0, k - 2)]
        t = (z - hw) / rise
        seam = ((u + 1) * 5 + t * 0.3) % 1 < 0.07
        return min(5, k + 1) - (1 if seam else 0)

    room = 26 if s['gear'] else 4
    c = C(round(2 * R + 2 * room + 6), round(hw + rise + R * RY + 30))
    cx, gy = c.w // 2, c.h - 4 - round(R * RY)
    turn(c, cx, gy, hw + rise, radius, felt, tex)
    top = round(gy - hw - rise)
    wood = PAL['wood']
    for x in range(round(cx - crown) - 1, round(cx + crown) + 2):
        c.p(x, top - 1, wood[4]); c.p(x, top, wood[2]); c.p(x, top + 1, wood[1])
    if s['urkh']:
        for k in range(3):
            c.rect(round(cx - crown) + k, top - 2 - k, round(crown) + 2, 1, felt[4 - k])
    if s['door'] == 'painted':
        dp = PAL[s['door_paint']]

        def paint(a, v, edge):
            if edge or a < 0.12 or a > 0.88 or v > 0.94:
                return dp[2] if a > 0.5 else dp[3]
            if abs(a - 0.5) < 0.06 or abs(v - 0.5) < 0.04:
                return dp[1]
            if 0.28 < v < 0.36 or 0.68 < v < 0.74:
                return dp[4] if a < 0.5 else dp[3]
            return dp[3] if a < 0.5 else dp[2]
    else:
        def paint(a, v, edge):
            if v < 0.16:
                return felt[5 if v < 0.06 else 3]
            if a < 0.08:
                return felt[2]
            return DARK if a > 0.2 else DOORWAY
    dw = max(10, round(R * 0.36))
    door_x = wall_door(c, cx, gy, R, s['door_at'], dw, hw - 4, paint, frame=wood)
    gear_at(c, s, cx, gy, R)
    return c, dict(x0=cx - R, W=2 * R, base=gy + round(R * RY), door_x=door_x, door_h=hw - 4, door_width=dw,
                   door_base=round(gy + RY * R * math.cos(s['door_at'])), leaf=s['door'] == 'painted',
                   smoke=[[cx, top - 4, 'vent']])


def shell(s):
    """A one-skin hut from the ground up: cone, dome, beehive, snowhouse or
    sod mound, in its covering, with its own kind of door."""
    W, form, cover = s['W'], s['form'], s['cover']
    pal = PAL[cover]
    R = W / 2 - 2
    H = {'cone': min(R * 2.15, 50 + R * 0.7), 'dome': R * 1.12, 'beehive': R * 1.5, 'snowhouse': R * 0.9,
         'sodhouse': R * 0.62}[form]

    def radius(z):
        t = z / H
        if form == 'cone':
            return max(0.6, R * (1 - t) * (1 + 0.05 * math.sin(math.pi * t)))
        if form == 'beehive':
            return R * max(0.0, 1 - t ** 2.4) ** 0.5
        if form == 'sodhouse':
            return R * max(0.0, 1 - t ** 1.8) ** 0.6
        return R * math.sqrt(max(0.0, 1 - t * t))

    cuts = {'cone': 3.0, 'dome': 4.2, 'beehive': 5.0, 'snowhouse': 5.5, 'sodhouse': 3.0}[form]

    def tex(x, u, z, k):
        t = z / H
        if cover == 'snow':
            row = int(t * cuts * 1.6)
            joint = (t * cuts * 1.6) % 1 < 0.14 or ((u + 1) * 3.2 + row * 0.37) % 1 < 0.06
            return k if joint else min(5, k + 1)
        if cover == 'sod':
            if t > 0.55:
                g = PAL['turf-grass']
                return g[min(5, k + (1 if h2(x // 3, int(z // 4), 5) > 0.88 else 0))]
            joint = (t * cuts * 2) % 1 < 0.16 or ((u + 1) * 4 + int(t * cuts * 2) * 0.5) % 1 < 0.06
            return k - 1 if joint else k
        lap = (t * cuts) % 1
        k2 = k
        if cover.startswith('felt'):
            if z < 4:
                return PAL[s.get('accent', 'door-red')][k - 1]
            if any(abs(t - r) < 0.025 for r in (0.3, 0.55)):
                return PAL['rope'][k - 1]
            return k2
        if cover in ('hide', 'hide-pale'):
            return k2 - 1 if ((u + 1) * 3.5) % 1 < 0.05 and t < 0.9 else k2
        if cover in ('bark-paper', 'bark-stringy'):
            row = int(t * cuts)
            if lap > 0.9:
                return k - 2
            if ((u + 1) * 3 + row * 0.5) % 1 < 0.06:
                return k - 1
            if cover == 'bark-paper' and h2(x, int(z), 3) > 0.93:
                return k - 2
            return k2 + (1 if lap < 0.1 else 0)
        if cover == 'mat':
            return k - 1 if lap > 0.84 else k + (1 if lap < 0.16 else 0)
        # Grass, brush and spinifex: strands down the slope, ragged at every lap.
        strand = int(h2(int((u + 1) * 11), int(t * cuts), 7) * 6)
        if lap > 0.86:
            k2 -= 2
        elif lap < 0.12:
            k2 += 1
        if strand == 0:
            k2 -= 1
        elif strand == 1 and lap < 0.6:
            k2 += 1
        if cover in ('brush', 'spinifex') and h2(x // 2, int(z // 3), 11) > 0.88:
            k2 += 1
        return k2

    room = 26 if s['gear'] else 4
    c = C(round(2 * R + 2 * room + 6), round(H + R * RY + (16 if form == 'cone' else 6) + 22))
    cx, gy = c.w // 2, c.h - 4 - round(R * RY)
    turn(c, cx, gy, H, radius, pal, tex)
    top = round(gy - H)
    smoke = []
    theta = s['door_at']
    base = gy + round(R * RY) + 2
    if form == 'cone':
        poles_out(c, cx, top + 3, 5, 6, PAL['wood'])
        for side in (-1, 1):
            for k in range(8):
                c.p(cx + side * (2 + k // 3), top + 4 + k, pal[3 if side < 0 else 1])
        smoke.append([cx, top - 2, 'vent'])
        dh = round(min(H * 0.34, 24))
        dw = max(9, round(R * 0.5))

        def paint(a, v, edge):
            # The door flap pinned back on the right.
            if a > 0.62 and v > (1 - a) * 1.6:
                return pal[5 if a < 0.72 else 4]
            return DARK if a > 0.14 else DOORWAY
        door_x = wall_door(c, cx, gy, R * 0.98, theta, dw, dh, paint, arch=dh * 0.45)
        for yy in range(round(gy - dh - 4), top + 12, -4):
            fr = (gy - yy) / H
            xx = round(cx + R * (1 - fr) * math.sin(theta))
            c.p(xx, yy, pal[1]); c.p(xx - 1, yy, PAL['wood'][4]); c.p(xx + 1, yy, PAL['wood'][2])
        if s.get('painted'):
            p = PAL['paint-red']
            for x in range(round(cx - R), round(cx + R)):
                y0 = round(ring_y(cx, gy - 8, R * 0.96, x))
                if c.g(x, y0)[3] and c.g(x, y0) not in (DARK, DOORWAY):
                    c.p(x, y0, p[3]); c.p(x, y0 - 1, p[2])
                    if x % 6 < 3:
                        c.p(x, y0 - 2 - x % 6, p[3])
    elif form == 'snowhouse':
        tw, tr = round(R * 0.52), round(R * 0.38)
        tx = round(cx + R * 0.9 * math.sin(theta))
        for x in range(tx - tw, tx + tw + 1):
            dx = (x + 0.5 - tx) / tw
            if abs(dx) > 1:
                continue
            hgt = round(tr * math.sqrt(1 - dx * dx))
            for yy in range(base - hgt, base + 1):
                joint = (base - yy) % 6 == 0 or (x - tx + (base - yy) // 6 * 3) % 8 == 0
                c.p(x, yy, pal[min(5, band(dx) + (0 if joint else 1))])
        for x in range(tx - 5, tx + 6):
            hh = round(10 * math.sqrt(max(0.0, 1 - ((x - tx) / 5.5) ** 2)))
            c.rect(x, base - hh, 1, hh + 1, DARK)
        wx, wy = cx - 4 - round(R * 0.2), top + round(H * 0.35)
        c.rect(wx, wy, 7, 5, (198, 226, 240, 255)); c.rect(wx, wy, 7, 1, (238, 248, 252, 255))
        door_x, dh = tx, 10
    elif form == 'sodhouse':
        tx = round(cx + R * math.sin(theta))
        pw, ph = 11, 15
        for x in range(tx - pw, tx + pw + 1):
            dx = (x - tx) / pw
            hgt = round(ph * math.sqrt(max(0.0, 1 - dx ** 4)))
            for yy in range(base - hgt, base + 1):
                grass = yy < base - hgt + 3
                c.p(x, yy, PAL['turf-grass'][band(dx)] if grass else PAL['sod'][band(dx) - 1])
        for x in range(tx - 5, tx + 6):
            hh = round(10 * math.sqrt(max(0.0, 1 - ((x - tx) / 5.5) ** 2)))
            c.rect(x, base - hh, 1, hh + 1, DARK)
        bone = PAL['shell']
        for side in (-1, 1):
            for k in range(13):
                c.p(tx + side * (6 - (k * k) // 40), base - k, bone[4 if side < 0 else 2])
        door_x, dh = tx, 10
    else:
        if form in ('dome', 'beehive'):
            smoke.append([cx, top + 3, 'vent'])
        dh = round(min(H * 0.7, 28))
        dw = max(12, round(R * 0.52))

        hang = PAL[s.get('curtain', 'hide')]
        side = 1 if theta < 0 else -1

        def paint(a, v, edge):
            # A hide hung in the doorway, drawn back to one side.
            aa = a if side > 0 else 1 - a
            if edge or a < 0.06 or a > 0.94:
                return pal[1]
            if aa > 0.5 - 0.25 * v:
                fold = int(aa * 9) % 3
                return hang[(4, 3, 2)[fold] - (1 if v > 0.9 else 0)]
            return DARK if aa > 0.14 else DOORWAY
        door_x = wall_door(c, cx, gy, R * 0.99, theta, dw, dh, paint, arch=dh * 0.5)
    if form in ('dome', 'beehive') and cover in ('bark-paper', 'bark-stringy', 'mat', 'grass'):
        # Binding poles bent round outside the cover to hold it down.
        for zz in (H * 0.32, H * 0.62):
            r = radius(zz)
            for x in range(round(cx - r), round(cx + r)):
                yy = round(ring_y(cx, gy - zz, r, x))
                q = c.g(x, yy)
                if q[3] and q not in (DARK, DOORWAY):
                    c.p(x, yy, PAL['branch'][2 if (x - cx) > r * 0.4 else 3])
    gear_at(c, s, cx, gy, R)
    sill = base - 2 if form in ('snowhouse', 'sodhouse') else round(gy + RY * R * math.cos(theta))
    return c, dict(x0=cx - R, W=2 * R, base=gy + round(R * RY), door_x=door_x, door_h=dh, smoke=smoke,
                   door_width=10 if form in ('snowhouse', 'sodhouse') else dw, door_base=sill)


# 7-step warm-lit ramps (dark ink -> sunlit highlight) for turned premodern huts.
DRUM_PAL = {k: [_rgb(c) for c in v] for k, v in {
    'straw':      ['#2d1d0f', '#4e3316', '#6f4b21', '#916731', '#b28442', '#cc9f58', '#e1bc77'],
    'straw-old':  ['#2b1e12', '#4a351e', '#694e2e', '#896940', '#a78554', '#c1a06c', '#d7bb8a'],
    'reed':       ['#252214', '#3f3920', '#5b5330', '#786e42', '#958b57', '#b1a670', '#c8be8a'],
    'turf-grass': ['#1e2915', '#31431f', '#465f2b', '#5d7b38', '#789748', '#94b25c', '#b0c975'],
    'wattle':     ['#2b1e14', '#4b3827', '#6c543c', '#8e7355', '#ae916e', '#c9ad87', '#dec6a0'],
    'mud':        ['#2c1b13', '#4e3121', '#734a32', '#966344', '#b67d59', '#ce9872', '#e0b28e'],
    'whitewash':  ['#363029', '#5a5247', '#807769', '#a59c8b', '#c6bfb0', '#ded9ca', '#f0ece0'],
    'stone':      ['#28231e', '#453e37', '#625a50', '#7f7569', '#9c9284', '#b7ada0', '#cec6b9'],
    'earth':      ['#281e15', '#443222', '#624831', '#806143', '#9d7c58', '#b79670', '#ccb08a'],
    'timber':     ['#24170e', '#3e2818', '#5b3c24', '#795233', '#986c45', '#b5885d', '#cca479'],
    'plinth':     ['#2a221a', '#463b2f', '#635646', '#7f715e', '#9a8c77', '#b3a691', '#c9beaa'],
    'paint-red':  ['#33120e', '#591e16', '#822b1e', '#a83a27', '#c45235', '#d8724e', '#e69872'],
}.items()}
DRUM_INK = (40, 28, 19, 255)
DRUM_VOID = ((28, 20, 16, 255), (40, 29, 23, 255), (56, 42, 33, 255))
DRUM_RY = 0.34
_L_RAW = (-0.64, -0.38, 0.66)
_L_LEN = math.sqrt(sum(v * v for v in _L_RAW))
DRUM_LIGHT = tuple(v / _L_LEN for v in _L_RAW)


def _drum_ry(cx, gy, r, x):
    dx = x + 0.5 - cx
    return gy + DRUM_RY * math.sqrt(max(0.0, r * r - dx * dx))


def _drum_step(ndotl, lo=-0.46, hi=0.98):
    t = max(0.0, min(1.0, (ndotl - lo) / (hi - lo)))
    return 1 + min(5, int(t * 6))


def _finish_warm(c):
    """Deep warm-umber silhouette ink matching interior structural lines."""
    W, H = c.w, c.h
    src = c.im.copy().load()

    def solid(x, y):
        return 0 <= x < W and 0 <= y < H and src[x, y][3] > 0

    ink = DRUM_INK
    todo = []
    for y in range(H):
        for x in range(W):
            if src[x, y][3]:
                continue
            for dx, dy, k in ((0, 1, 0.48), (1, 0, 0.42), (-1, 0, 0.32), (0, -1, 0.26)):
                if solid(x + dx, y + dy):
                    q = src[x + dx, y + dy]
                    col = tuple(max(22, round(q[i] * k * 0.42 + ink[i] * 0.58)) for i in range(3)) + (255,)
                    todo.append((x, y, col))
                    break
    for x, y, col in todo:
        c.px[x, y] = col


def _draw_fieldstone_band(c, cx, gy, R, z0, z1, seed, pal, mask_x=None):
    """Tightly packed coursed fieldstones wrapped along the drum's arc with
    thin shaded mortar seams (never dark blobby voids)."""
    cw, ch = 8.0, 4.5
    cells = {}

    def stone_at(gx, gz):
        key = (gx, gz)
        if key not in cells:
            off = 0.5 if gz % 2 else 0.0
            cells[key] = (
                (gx + off + 0.28 + 0.44 * h2(gx, gz, seed)) * cw,
                (gz + 0.30 + 0.40 * h2(gx, gz, seed + 1)) * ch,
                (h2(gx, gz, seed + 2) - 0.5) * 0.7,
            )
        return cells[key]

    for x in range(int(cx - R), int(cx + R) + 1):
        if mask_x and mask_x(x):
            continue
        dx = x + 0.5 - cx
        if abs(dx) >= R - 0.2:
            continue
        phi = math.asin(dx / R)
        arc = phi * R
        ndotl = math.sin(phi) * DRUM_LIGHT[0] + math.cos(phi) * -DRUM_LIGHT[1]
        base_k = _drum_step(ndotl, -0.48, 0.88)
        y_bot = _drum_ry(cx, gy, R, x)
        for zi in range(int(z0), int(z1) + 1):
            sy = round(y_bot - zi)
            gx0, gz0 = int(math.floor(arc / cw)), int(math.floor(zi / ch))
            d1, d2 = 1e9, 1e9
            best_c = (0.0, 0.0, 0.0)
            for gx in (gx0 - 1, gx0, gx0 + 1):
                for gz in (gz0 - 1, gz0, gz0 + 1):
                    sx, sz, bias = stone_at(gx, gz)
                    # Anisotropic Voronoi metric gives wide horizontal fieldstones.
                    dd = ((arc - sx) / (cw * 0.56)) ** 2 + ((zi - sz) / (ch * 0.56)) ** 2
                    if dd < d1:
                        d2 = d1
                        d1 = dd
                        best_c = (arc - sx, zi - sz, bias)
                    elif dd < d2:
                        d2 = dd
            edge = math.sqrt(d2) - math.sqrt(d1)
            du, dv, tone_b = best_c
            if edge < 0.20:
                # Thin crisp mortar seam: darker on shaded side, warm mid-dark in sun.
                k = max(1, base_k - 2)
            else:
                k = base_k + (1 if tone_b > 0.2 else -1 if tone_b < -0.2 else 0)
                if dv > ch * 0.14 and du < cw * 0.12:
                    k = min(6, k + 1)  # top-left stone bevel highlight
                elif dv < -ch * 0.16 or du > cw * 0.24:
                    k = max(1, k - 1)  # lower-right stone bevel shade
            if zi == int(z0):
                k = max(1, k - 1)
            c.p(x, sy, pal[max(1, min(6, k))])


def _draw_post(c, x0, pw, y_top, y_bot, timber, side_shade):
    """Heavy cylindrical vertical timber post with warm bevel and cast shadow."""
    left_edge = timber[max(0, 1 - (1 if side_shade > 0 else 0))]
    for y in range(y_top, y_bot + 1):
        c.p(x0 - 1, y, left_edge)
        c.p(x0 + pw, y, DRUM_INK)
        for i in range(pw):
            f = (i + 0.5) / pw
            k = (5 if f < 0.34 else 4 if f < 0.62 else 2) - side_shade
            if y >= y_bot - 1:
                k -= 1
            c.p(x0 + i, y, timber[max(1, min(6, k))])
        q = c.g(x0 + pw + 1, y)
        if q[3] and q != DRUM_INK:
            c.p(x0 + pw + 1, y, tuple(max(24, round(q[j] * 0.78)) for j in range(3)) + (255,))


def _draw_curved_hurdle(c, cx, gy, rad, phi0, phi1, hgt, timber, seed):
    """Low woven hazel wattle hurdle curving snugly along the house ellipse:
    wide-spaced slender stakes showing clean horizontal woven rails."""
    xs = []
    for x in range(int(cx - rad - 1), int(cx + rad + 2)):
        dx = x + 0.5 - cx
        if abs(dx) >= rad - 0.3:
            continue
        phi = math.asin(dx / rad)
        if phi0 <= phi <= phi1:
            xs.append((x, phi))
    if not xs:
        return
    stakes = set()
    prev_arc = -999.0
    for idx, (x, phi) in enumerate(xs):
        arc = phi * rad
        if idx == 0 or idx == len(xs) - 1 or arc - prev_arc >= 10.5:
            stakes.add(x)
            prev_arc = arc
    # Horizontal woven hazel rails with open gaps between rails so the wall shows behind.
    rail_zs = (2, 5, 8) if hgt <= 11 else (2, 5, 8, 11)
    for x, phi in xs:
        yb = round(_drum_ry(cx, gy, rad, x))
        ndotl = math.sin(phi) * DRUM_LIGHT[0] + math.cos(phi) * -DRUM_LIGHT[1]
        sh = 0 if ndotl > 0.08 else 1 if ndotl > -0.28 else 2
        c.p(x, yb + 1, DRUM_INK)
        for r_idx, rz in enumerate(rail_zs):
            y = yb - rz
            weave = (int(phi * rad / 6.0) + r_idx) % 2
            hi = min(6, max(2, 5 - sh - weave))
            lo = max(1, hi - 2)
            c.p(x, y - 1, timber[hi])
            c.p(x, y, timber[lo])
            c.p(x, y + 1, DRUM_INK)
    # Slender 2px upright stakes spaced wide so the horizontal weave reads clearly.
    for x, phi in xs:
        if x not in stakes:
            continue
        yb = round(_drum_ry(cx, gy, rad, x))
        ndotl = math.sin(phi) * DRUM_LIGHT[0] + math.cos(phi) * -DRUM_LIGHT[1]
        sh = 0 if ndotl > 0.08 else 1
        top_y = yb - hgt - (1 if h2(x, 3, seed) > 0.55 else 0)
        for y in range(top_y, yb + 2):
            c.p(x - 1, y, DRUM_INK)
            c.p(x, y, timber[max(2, 5 - sh if y == top_y else 4 - sh)])
            c.p(x + 1, y, timber[max(1, 2 - sh)])
            if y < yb - hgt + 3 or y == yb + 1:
                c.p(x + 2, y, DRUM_INK)
        c.p(x, top_y - 1, DRUM_INK)
        c.p(x + 1, top_y - 1, DRUM_INK)


def _draw_leaning_spears(c, x0, yb, timber, stone):
    """Three slender hunting spears leaned inward against the eave."""
    for i, dx in enumerate((1, 6, 11)):
        h = 25 - i * 2
        for k in range(h):
            sx = x0 + dx - k // 11
            c.p(sx - 1, yb - k, DRUM_INK)
            c.p(sx, yb - k, timber[5 if k % 5 else 3])
            if k < 2:
                c.p(sx + 1, yb - k, DRUM_INK)
        tip_x = x0 + dx - h // 11
        for k in range(6):
            c.p(tip_x, yb - h - k, stone[6 if k in (1, 2, 3) else 5])
            c.p(tip_x - 1, yb - h - k, DRUM_INK)
            if k in (1, 2, 3):
                c.p(tip_x + 1, yb - h - k, stone[3])
                c.p(tip_x + 2, yb - h - k, DRUM_INK)
            else:
                c.p(tip_x + 1, yb - h - k, DRUM_INK)
        c.p(tip_x, yb - h - 6, DRUM_INK)


def _draw_apex_finial(c, cx, apex_y, apex_r, form, th, timber):
    """Shaggy bound crown cap with tapered timber rafter poles emerging in an
    open rustic fork (or a gathered straw knot for rondavels)."""
    if form == 'rondavel':
        for dy in range(-5, 3):
            half = max(1, round(apex_r * (0.55 if dy < -2 else 0.95) - abs(dy + 1) * 0.4))
            for dx in range(-half, half + 1):
                k = 5 if dx < -half * 0.2 else 4 if dx < half * 0.35 else 2
                if dy == -1:
                    k = 1
                c.p(cx + dx, apex_y + dy, th[k])
            c.p(cx - half - 1, apex_y + dy, DRUM_INK)
            c.p(cx + half + 1, apex_y + dy, DRUM_INK)
        for dx in range(-2, 3):
            c.p(cx + dx, apex_y - 6, DRUM_INK)
        return
    # Tapered rustic rafter spars leaning subtly inward with clean sky gap.
    pole_h = max(8, round(apex_r * 1.45))
    base_sep = max(3.6, apex_r * 0.68)
    for sgn in (-1, 1):
        for k in range(pole_h):
            t = k / max(1, pole_h - 1)
            px = round(cx + sgn * (base_sep * (1.0 - 0.38 * t)))
            py = apex_y - 1 - k
            thin = t > 0.65
            c.p(px - 1, py, DRUM_INK)
            if thin:
                c.p(px, py, timber[5 if sgn < 0 else 3])
                c.p(px + 1, py, DRUM_INK)
            else:
                c.p(px, py, timber[5 if sgn < 0 else 4])
                c.p(px + 1, py, timber[2 if sgn < 0 else 1])
                c.p(px + 2, py, DRUM_INK)
        tip_x = round(cx + sgn * (base_sep * 0.62))
        c.p(tip_x, apex_y - 1 - pole_h, DRUM_INK)
    # Rounded, softly fringed dark-thatch / bark crown collar.
    col_h = max(5, round(apex_r * 0.95))
    for dy in range(-col_h + 2, 4):
        t = (dy + col_h - 2) / max(1, col_h + 1)
        half = round(apex_r * (0.64 + 0.58 * (t ** 0.8)))
        for dx in range(-half, half + 1):
            if dy == 3 and (dx + 99) % 3 == 0:
                continue
            u = dx / max(1, half)
            k = 4 if u < -0.22 else 3 if u < 0.22 else 2 if u < 0.68 else 1
            if dy == 0:
                k = 0  # binding cord
            elif dy >= 2:
                k = 0 if dy == 3 else 1
            c.p(cx + dx, apex_y + dy, timber[k])
        if dy < 3:
            c.p(cx - half - 1, apex_y + dy, DRUM_INK)
            c.p(cx + half + 1, apex_y + dy, DRUM_INK)


def drum_hut(s):
    """A drum wall under a broad convex thatched cone with radial straw sheaves,
    heavy timber posts, coursed fieldstone plinth, and warm-umber ink:
    roundhouse, stone roundhouse, rondavel, pit house."""
    W, form = s['W'], s['form']
    seed = s.get('seed', 0)
    wall_key = s['wall']
    wall_pal = DRUM_PAL.get(wall_key, DRUM_PAL['wattle'])
    th = DRUM_PAL.get(s['thatch'], DRUM_PAL['straw'])
    timber = DRUM_PAL['timber']
    plinth = DRUM_PAL['plinth']

    R = max(18.0, W * 0.415)
    RR = R * (1.20 if form != 'pit' else 1.12)
    hw = round(R * {'rondavel': 0.74, 'roundhouse': 0.62, 'pit': 0.22}[form])
    rise = round(RR * {'rondavel': 0.78, 'roundhouse': 0.82, 'pit': 0.80}[form])
    apex_r = max(4.5, RR * 0.125)

    has_hurdles = 'hurdles' in s.get('gear', ())
    room = max(14, round(R * 0.26)) if (has_hurdles or s.get('gear')) else 6
    c = C(round(2 * RR + 2 * room + 8), round(hw + rise + RR * DRUM_RY + 28))
    cx = c.w // 2
    gy = c.h - 6 - round(RR * DRUM_RY)
    eave = gy - hw
    stone = wall_key == 'stone'
    daub_posts = form == 'roundhouse' and not stone

    # 1. Drum wall with 3D cylinder shading and sparse quiet plaster weathering.
    cracks = []
    if wall_key in ('wattle', 'mud', 'whitewash'):
        for i in range(5):
            ang = -1.12 + i * 0.54 + (h2(i, 7, seed) - 0.5) * 0.22
            cz = round(hw * (0.34 + 0.34 * h2(i, 11, seed)))
            clen = 2 + int(h2(i, 13, seed) * 3)
            cracks.append((ang, cz, clen))

    for x in range(int(cx - R) - 1, int(cx + R) + 2):
        dx = x + 0.5 - cx
        if abs(dx) > R:
            continue
        phi = math.asin(max(-1.0, min(1.0, dx / R)))
        ndotl = math.sin(phi) * DRUM_LIGHT[0] + math.cos(phi) * -DRUM_LIGHT[1]
        base_k = _drum_step(ndotl, -0.48, 0.90)
        y_bot = _drum_ry(cx, gy, R, x)
        for zi in range(0, hw + 1):
            sy = round(y_bot - zi)
            k = base_k
            if zi <= 1:
                k = max(1, k - 1)
            if s.get('band'):
                band_d = abs(zi - hw * 0.44)
                band_w = max(2.0, hw * 0.10)
                if band_d <= band_w:
                    c.p(x, sy, DRUM_PAL['paint-red'][max(1, min(6, k))])
                    continue
                if band_d <= band_w + 1.0:
                    c.p(x, sy, DRUM_PAL['whitewash'][max(2, min(6, k))])
                    continue
            if form == 'pit' and zi > hw * 0.52:
                turf_k = max(1, min(6, k + (1 if h2(x // 2, zi // 2, seed) > 0.78 else 0)))
                c.p(x, sy, DRUM_PAL['turf-grass'][turf_k])
                continue
            if wall_key in ('wattle', 'mud', 'whitewash'):
                for ang, cz, clen in cracks:
                    if zi == cz and abs((phi - ang) * R) <= clen * 0.5:
                        k = max(1, k - 2)
                        break
                    if zi == cz - 1 and abs((phi - ang) * R) <= clen * 0.4:
                        k = min(6, k + 1)
                        break
            c.p(x, sy, wall_pal[max(1, min(6, k))])

    # 2. Coursed drystone wall or chunky lower fieldstone plinth.
    if stone:
        _draw_fieldstone_band(c, cx, gy, R, 0, hw, seed + 17, wall_pal)
    elif form == 'pit':
        _draw_fieldstone_band(c, cx, gy, R, 0, max(3, round(hw * 0.38)), seed + 23, plinth)
    else:
        plinth_h = max(5, round(hw * 0.24))
        _draw_fieldstone_band(c, cx, gy, R, 0, plinth_h, seed + 19, plinth)

    # 3. Grounded doorway with timber jambs, sill, interior depth, and flagstones.
    raw_theta = s.get('door_at', 0.0)
    theta = max(-0.14, min(0.14, raw_theta * 0.35)) if form != 'pit' else max(-0.22, min(0.22, raw_theta))
    door_x = round(cx + R * math.sin(theta))
    if form != 'pit':
        dw = max(14, round(R * 0.36))
        dh = max(16, hw - 1)
        x_dl = door_x - dw // 2
        x_dr = x_dl + dw - 1
        for x in range(x_dl, x_dr + 1):
            yb = round(_drum_ry(cx, gy, R, x))
            u_d = (x - x_dl) / max(1, dw - 1)
            for yy in range(yb - dh, yb + 1):
                v_d = (yy - (yb - dh)) / max(1, dh)
                if v_d < 0.28 or u_d > 0.74:
                    col = DRUM_VOID[0]
                elif v_d < 0.66:
                    col = DRUM_VOID[1]
                else:
                    col = DRUM_VOID[2] if u_d < 0.48 else DRUM_VOID[1]
                if seed % 3 == 2 and u_d > 0.56 and v_d > 0.14:
                    col = timber[1 if (x - x_dl) % 3 == 0 else 2]
                c.p(x, yy, col)
            c.p(x, yb, timber[4 if u_d < 0.6 else 3])
            c.p(x, yb + 1, timber[2])
        jw = 3 if R < 36 else 4
        y_jl = round(_drum_ry(cx, gy, R, x_dl - jw // 2))
        y_jr = round(_drum_ry(cx, gy, R, x_dr + 1 + jw // 2))
        _draw_post(c, x_dl - jw, jw, y_jl - dh - 1, y_jl + 1, timber, 0)
        _draw_post(c, x_dr + 1, jw, y_jr - dh - 1, y_jr + 1, timber, 1)
        for sx_off, sw in ((-dw // 2 + 1, 5), (-1, 6), (dw // 2 - 4, 5)):
            fx = door_x + sx_off
            fy = round(_drum_ry(cx, gy, R, fx)) + 2
            for xx in range(fx, fx + sw):
                c.p(xx, fy, plinth[5 if xx < fx + sw - 1 else 4])
                c.p(xx, fy + 1, plinth[2])

    # 4. Heavy exterior timber posts along the drum bays.
    if daub_posts:
        pw = 3 if R < 38 else 4
        for p_phi in (-1.28, -0.84, -0.44, 0.44, 0.84, 1.28):
            px = round(cx + R * math.sin(p_phi))
            if abs(px - door_x) < dw // 2 + pw + 5:
                continue
            w_eff = max(2, pw - (1 if abs(p_phi) > 1.05 else 0))
            yb = round(_drum_ry(cx, gy, R, px))
            sh = 0 if p_phi < -0.1 else 1 if p_phi < 0.7 else 2
            _draw_post(c, px - w_eff // 2, w_eff, yb - hw - 1, yb + 1, timber, sh)

    # 5. Broad convex thatched roof with 3D normal shading + bold radial sheaves.
    def roof_r(z):
        t = max(0.0, min(1.0, z / max(1, rise)))
        return apex_r + (RR - apex_r) * ((1.0 - t ** 1.14) ** 0.84)

    n_sheaves = max(18, round(RR * 0.44))
    eave_y = {}
    for x in range(int(cx - RR) - 1, int(cx + RR) + 2):
        dx = x + 0.5 - cx
        if abs(dx) > RR:
            continue
        z = 0.0
        while z <= rise:
            r = roof_r(z)
            if abs(dx) <= r and r > 0.4:
                t = z / max(1, rise)
                sy = round(eave - z + DRUM_RY * math.sqrt(max(0.0, r * r - dx * dx)))
                if x not in eave_y or sy > eave_y[x]:
                    eave_y[x] = sy
                r_hi = roof_r(min(rise, z + 0.6))
                r_lo = roof_r(max(0.0, z - 0.6))
                dr_dz = (r_hi - r_lo) / 1.2
                sin_p = max(-1.0, min(1.0, dx / r))
                cos_p = math.sqrt(max(0.0, 1.0 - sin_p * sin_p))
                phi = math.atan2(sin_p, cos_p)
                nx, ny, nz = sin_p, -cos_p, -dr_dz
                ln = math.sqrt(nx * nx + ny * ny + nz * nz)
                ndotl = (nx * DRUM_LIGHT[0] + ny * DRUM_LIGHT[1] + nz * DRUM_LIGHT[2]) / ln
                # Keep upper-left out of highlight clip; turn left rim & eave skirt naturally.
                ndotl *= 0.86
                if sin_p < -0.74:
                    ndotl -= (-0.74 - sin_p) * 1.45
                if t < 0.16:
                    ndotl -= (0.16 - t) * 2.1
                if t > 0.88:
                    ndotl -= (t - 0.88) * 3.0

                # Prominent radial straw sheaves with clear dark flutes + sunlit ridges.
                phi_w = phi + 0.028 * math.sin(t * 7.0 + seed * 1.3)
                u_ang = (phi_w + math.pi * 0.5) / math.pi
                sf1 = u_ang * n_sheaves
                sh_id = int(math.floor(sf1))
                sh_f = sf1 - sh_id
                sf2 = u_ang * (n_sheaves * 2)
                sub_id = int(math.floor(sf2))
                sub_f = sf2 - sub_id

                # Cylindrical cross-section per straw bundle: lit left crest, dark seam right.
                tex_bias = 0.20 * math.sin((sh_f - 0.12) * math.pi) - 0.08
                if sh_f < 0.17 or sh_f > 0.90:
                    # Broken longitudinal groove so sheaves look combed, not ruled.
                    if h2(sh_id, int(t * 9), seed + 1) > 0.18:
                        tex_bias -= 0.24
                if t < 0.68:
                    if sub_f < 0.22 and h2(sub_id, int(t * 6), seed + 2) > 0.30:
                        tex_bias -= 0.18
                    elif 0.32 < sub_f < 0.64 and h2(sub_id, int(t * 5), seed + 5) > 0.50:
                        tex_bias += 0.13
                # Staggered per-sheaf reed butt overlaps (feathered organic layers).
                for layer in range(3):
                    t_drop = (layer + 0.30 + 0.48 * h2(sh_id, layer + 3, seed)) / 3.15
                    dt = t - t_drop
                    if -0.05 < dt < 0.0:
                        tex_bias -= 0.22
                    elif 0.0 <= dt < 0.042:
                        tex_bias += 0.10
                tex_bias += (h2(sh_id, 19, seed) - 0.5) * 0.16

                k = _drum_step(ndotl + tex_bias, -0.48, 0.92)
                c.p(x, sy, th[max(1, min(6, k))])
            z += 0.25

    # 6. Thick ragged thatched eave fringe + deep curved cast shadow on wall below.
    for x, y0 in eave_y.items():
        dx = x + 0.5 - cx
        u = dx / max(1.0, RR)
        bundle = (x - cx) // 2
        h = h2(bundle, 5, seed + 3)
        hang = 1 + (1 if h > 0.34 else 0) + (1 if h > 0.76 else 0)
        lit_side = u < 0.12
        for k in range(hang + 1):
            if k == hang:
                col = DRUM_INK
            elif k == hang - 1:
                col = th[1 if lit_side else 0]
            else:
                col = th[3 if lit_side else 1]
            c.p(x, y0 + k, col)
        if abs(dx) < R + 1:
            sh_depth = 6 if form != 'pit' else 3
            for k in range(1, sh_depth + 1):
                yy = y0 + hang + k
                q = c.g(x, yy)
                if not q[3] or q in DRUM_VOID or q == DRUM_INK:
                    continue
                f = 0.50 + 0.085 * k
                c.p(x, yy, tuple(max(22, round(q[j] * f)) for j in range(3)) + (255,))

    # 7. Bound crown collar + separated timber rafter poles.
    apex_y = round(eave - rise)
    _draw_apex_finial(c, cx, apex_y, apex_r, form, th, timber)

    # 8. Pit house timber-and-thatch entrance porch.
    if form == 'pit':
        px = round(cx + RR * 0.54 * math.sin(theta))
        base_p = round(_drum_ry(cx, gy, R, px)) + 3
        pw_half = max(12, round(R * 0.35))
        ph = max(21, round(R * 0.56))
        dw = pw_half
        dh = ph - 7
        for x in range(px - dw // 2, px + dw // 2 + 1):
            for yy in range(base_p - dh, base_p + 1):
                c.p(x, yy, DRUM_VOID[0] if yy < base_p - dh // 2 else DRUM_VOID[1])
        _draw_post(c, px - dw // 2 - 3, 3, base_p - dh - 2, base_p, timber, 0)
        _draw_post(c, px + dw // 2 + 1, 3, base_p - dh - 2, base_p, timber, 1)
        for x in range(px - pw_half, px + pw_half + 1):
            f = (x - px) / max(1, pw_half)
            top_y = base_p - ph + round(abs(f) * 9)
            for yy in range(top_y, top_y + 7):
                k = (5 if f < -0.1 else 4 if f < 0.25 else 2) - (1 if yy >= top_y + 5 else 0)
                if (x + yy) % 4 == 0:
                    k = max(1, k - 1)
                c.p(x, yy, th[max(1, min(6, k))])
            c.p(x, top_y - 1, DRUM_INK)
            c.p(x, top_y + 7, DRUM_INK)
        door_x = px
    else:
        if has_hurdles:
            v = seed % 3
            hh = max(9, round(hw * 0.36))
            if v == 0:
                _draw_curved_hurdle(c, cx, gy + 1, R + 5, -1.32, -0.26, hh, timber, seed)
                _draw_leaning_spears(c, round(cx + R + 2), round(_drum_ry(cx, gy, R + 3, cx + R - 2)) + 1, timber, plinth)
            elif v == 1:
                _draw_curved_hurdle(c, cx, gy + 1, R + 5, -1.36, -0.82, hh, timber, seed)
                _draw_curved_hurdle(c, cx, gy + 1, R + 5, 0.28, 1.20, hh, timber, seed + 5)
            else:
                _draw_curved_hurdle(c, cx, gy + 1, R + 5, -1.28, -0.32, hh, timber, seed)

    _finish_warm(c)
    return c, dict(x0=cx - R, W=2 * R, base=gy + round(RR * DRUM_RY), door_x=door_x, door_h=dh,
                   door_width=dw,
                   door_base=gy + round(RR * DRUM_RY) if form == 'pit' else round(gy + DRUM_RY * R * math.cos(theta)),
                   smoke=[[cx, apex_y - 6, 'vent']], finished=True)


# --------------------------------------------------------------- long and square houses

def logs_wall(c, x0, y0, w, h, pal, ends=True):
    """Logs laid one on another, each round: lit along its top, dark in the
    joint below; the ends cross out past the corners, showing their rings."""
    d = 5
    for yy in range(y0, y0 + h):
        j = (yy - y0) % d
        k = (5, 4, 3, 3, 1)[j]
        for xx in range(x0, x0 + w):
            c.p(xx, yy, pal[k - (1 if h2(xx // 7, (yy - y0) // d, 4) > 0.85 and j in (1, 2) else 0)])
    if ends:
        for yy in range(y0, y0 + h, d):
            for ex in (x0 - 3, x0 + w - 1):
                c.rect(ex, yy, 4, d - 1, pal[3]); c.p(ex + 1, yy + 1, pal[5]); c.p(ex + 2, yy + 2, pal[1])


def eave_roof(c, x0, x1, eave, depth, pal, tex=None, hip=0.0):
    """A roof seen from above in front of its ridge: the front slope a band
    `depth` rows deep, its ends drawn in by `hip` per row; lit hip ends on
    the left, shaded on the right, the ridge lit along its top."""
    for j in range(depth):
        y = eave - j
        inset = round(j * hip)
        L, R = x0 + inset, x1 - inset
        for x in range(L, R):
            if hip and x - L < (depth - j) * hip * 0.7 and x < (x0 + x1) // 2:
                k = 5 if x - L < (depth - j) * hip * 0.7 - 2 else 4
            elif hip and R - x < (depth - j) * hip * 0.7 and x > (x0 + x1) // 2:
                k = 1
            else:
                k = 3
            if j == depth - 1:
                k = 5
            col = tex(x, j / depth, k) if tex else k
            c.p(x, y, pal[max(0, min(5, col))] if isinstance(col, int) else col)


def thatch_tex(courses=4, seed=0):
    """Thatch in courses, each lap's foot ragged and in shade, strands
    streaking down it."""
    def at(x, t, k):
        lap = (t * courses + h2(x // 2, 1, seed) * 0.1) % 1
        strand = int(h2(x, int(t * courses), seed) * 8)
        return k + (-1 if lap < 0.08 else 0) + (-1 if strand == 0 and lap < 0.6 else 1 if strand == 1 and lap > 0.4 else 0)
    return at


def ragged_eave(c, x0, x1, y, pal, seed=0):
    for x in range(x0, x1):
        hang = int(h2(x // 2, 9, seed) * 3)
        for k in range(hang + 1):
            c.p(x, y + 1 + k, pal[2 if k < hang else 1])


def plain_door(c, x, base, w, h, wood, curtain=None):
    """A doorway in a square wall: posts lit and shaded, a lintel, the dark
    inside, or a hide hung half across it."""
    c.rect(x - 2, base - h - 2, w + 4, 2, wood[4]); c.rect(x - 2, base - h - 1, w + 4, 1, wood[2])
    c.rect(x - 2, base - h, 2, h, wood[3]); c.rect(x + w, base - h, 2, h, wood[1])
    c.rect(x, base - h, w, h, DARK); c.rect(x, base - h, 2, h, DOORWAY)
    if curtain:
        for yy in range(base - h, base):
            v = (yy - base + h) / h
            for xx in range(x + round(w * (0.4 + 0.25 * v)), x + w):
                c.p(xx, yy, curtain[(4, 3, 2)[(xx - x) % 3]])


def winter(s):
    """A winter house: a low log cabin banked with earth, under a roof of
    sod growing grass, or of bark slabs held down by poles."""
    W = s['W']
    wood = PAL['log']
    hw, depth = 30, round(W * 0.2) + 6
    c = C(W + 30, hw + depth + 22)
    x0, base = 15, c.h - 4
    logs_wall(c, x0, base - hw, W, hw, wood)
    for xx in range(x0 - 2, x0 + W + 2):
        hh = 3 + int(h2(xx // 4, 1, 3) * 2)
        for yy in range(base - hh, base + 1):
            c.p(xx, yy, PAL['earth'][2 if yy == base - hh else 1])
    eave = base - hw - 1
    if s['roof'] == 'sod':
        g = PAL['sod']

        def tex(x, t, k):
            tuft = h2(x // 3, int(t * depth / 3), 2) > 0.84
            return k + (1 if tuft else 0) - (1 if t < 0.15 else 0)
        eave_roof(c, x0 - 4, x0 + W + 4, eave, depth, g, tex)
        for x in range(x0 - 4, x0 + W + 4):
            c.p(x, eave + 1, PAL['earth'][1]); c.p(x, eave, PAL['earth'][2])
            if h2(x, 3, 5) > 0.6:
                c.p(x, eave + 2, g[3])
    else:
        b = PAL['bark-stringy']

        def tex(x, t, k):
            return k - (1 if (x - x0) % 10 == 0 else 0) + (1 if (x - x0) % 10 == 1 else 0)
        eave_roof(c, x0 - 4, x0 + W + 4, eave, depth, b, tex)
        for t in (0.3, 0.7):
            c.rect(x0 - 6, eave - round(depth * t), W + 12, 2, PAL['wood'][3])
            c.rect(x0 - 6, eave - round(depth * t) + 2, W + 12, 1, PAL['wood'][1])
    op_cast(c, x0, base - hw, W, 3)
    dx = x0 + round(W * (0.28 if s['seed'] % 2 else 0.62))
    plain_door(c, dx, base - 2, 14, 24, PAL['wood'], PAL['hide'])
    wx = x0 + round(W * (0.7 if s['seed'] % 2 else 0.22))
    c.rect(wx - 1, base - hw + 7, 10, 8, PAL['wood'][2]); c.rect(wx, base - hw + 8, 8, 6, DARK)
    c.rect(wx, base - hw + 8, 4, 6, PAL['wood'][4])
    hx = x0 + W - 16
    hy = eave - depth + 4
    c.rect(hx, hy - 4, 8, 5, PAL['log'][3]); c.rect(hx, hy - 4, 8, 1, PAL['log'][5])
    c.rect(hx + 1, hy - 3, 6, 2, DARK); c.rect(hx + 7, hy - 4, 1, 5, PAL['log'][1])
    return c, dict(x0=x0, W=W, base=base, door_x=dx + 7, door_h=24, door_width=14, door_base=base - 2, smoke=[[hx + 4, hy - 6, 'vent']])


def op_cast(c, x, y, w, n):
    """Shade thrown down a wall from the eave above it."""
    for i in range(n):
        for xx in range(x, x + w):
            q = c.g(xx, y + i)
            if q[3]:
                c.p(xx, y + i, tuple(round(q[j] * (0.7 + 0.1 * i)) for j in range(3)) + (255,))


def barrel(c, x0, x1, top, base, pal, tex=None, round_ends=True):
    """A roof bent over in one arch, lying along the house: the front slope
    in shade below, lit along its crown; its ends rounded."""
    H = base - top
    L = x1 - x0
    cap = H * 0.9 if round_ends else 0
    for x in range(x0, x1):
        e = min(x - x0, x1 - 1 - x)
        lift = 0
        if cap and e < cap:
            f = 1 - e / cap
            lift = round(H * (1 - math.sqrt(max(0.0, 1 - f * f))))
        for y in range(top + lift, base):
            t = (y - top - lift) / max(1, base - top - lift)
            k = 5 if t < 0.12 else 4 if t < 0.35 else 3 if t < 0.7 else 2
            if cap and e < cap * 0.45:
                k = min(k, 4) if x < (x0 + x1) / 2 else max(1, k - 1)
            col = tex(x, t, k) if tex else k
            c.p(x, y, pal[max(0, min(5, col))] if isinstance(col, int) else col)


def longhouse(s):
    """An Iroquoian longhouse: elm bark lashed in sheets over bent saplings,
    the roof one arch along its length, a smoke hole over each pair of
    hearths, the door under a bark porch at one end of the long side."""
    W = s['W']
    bark = PAL['bark-stringy']
    wall, rise = 22, 26
    c = C(W + 20, wall + rise + 26)
    x0, base = 10, c.h - 4
    poles = (0.3, 0.62)

    def tex(x, t, k):
        if any(abs(t - p) < 0.05 for p in poles):
            return PAL['wood'][k]
        return k - (1 if (x - x0) % 17 == 0 or (t * 3) % 1 < 0.08 else 0)
    barrel(c, x0, x0 + W, base - wall - rise, base - wall + 2, bark, tex)
    for xx in range(x0 + 4, x0 + W - 4):
        for yy in range(base - wall, base):
            k = 3 if (xx - x0) % 17 else 1
            if (yy - base) % 11 == 0:
                k = 2
            c.p(xx, yy, bark[k])
    for yy in (base - wall + 5, base - 6):
        c.rect(x0 + 4, yy, W - 8, 1, PAL['wood'][4]); c.rect(x0 + 4, yy + 1, W - 8, 1, PAL['wood'][1])
    op_cast(c, x0 + 4, base - wall + 2, W - 8, 3)
    smoke = []
    n = max(2, W // 46)
    for k in range(n):
        hx = x0 + round((k + 0.5) * W / n)
        hy = base - wall - rise + 2
        c.rect(hx - 3, hy, 7, 2, DARK); c.rect(hx - 4, hy - 2, 9, 2, bark[4])
        smoke.append([hx, hy - 3, 'vent'])
    dx = x0 + round(W * (0.22 if s['seed'] % 2 else 0.74))
    plain_door(c, dx - 7, base, 14, 22, PAL['wood'], PAL['hide'])
    c.rect(dx - 10, base - 27, 20, 3, bark[4]); c.rect(dx - 10, base - 24, 20, 1, bark[1])
    return c, dict(x0=x0, W=W, base=base, door_x=dx, door_h=22, door_width=14, smoke=smoke)


def enkang(s):
    """A Maasai house: a low loaf of poles and sticks plastered with dung
    and mud, flat-topped, entered at one end through a short curved passage."""
    W = s['W']
    dung = PAL['dung'][1:] + [PAL['earth'][4]]
    top_h = 28
    c = C(W + 20, top_h + 26)
    x0, base = 10, c.h - 4

    def tex(x, t, k):
        return k + (1 if h2(x // 5, int(t * 5), 6) > 0.9 else 0)
    barrel(c, x0, x0 + W, base - top_h, base, dung, tex)
    px = x0 + (14 if s['seed'] % 2 else W - 30)
    barrel(c, px, px + 18, base - 18, base + 1, dung, tex)
    c.rect(px + 6, base - 11, 7, 11, DARK); c.p(px + 6, base - 11, dung[1])
    return c, dict(x0=x0, W=W, base=base, door_x=px + 9, door_h=11, door_width=7, smoke=[])


CREST = ('..######....',
         '.#RRRRRR#...',
         '#R.####.R#..',
         '#R#OOOO#R#..',
         '#R#O##O#R#..',
         '#R#OOOO#R#..',
         '#R.####.R#..',
         '.#RRRRRR#.#.',
         '..######.#R#',
         '.#R#.#R#.#R#',
         '.#R#.#R#..#.',
         '..#...#.....')


def plank_house(s):
    """A Northwest Coast house, gable to the beach: weathered cedar planks
    set between corner posts, a low plank roof, the lineage's crest painted
    across the front either side of the carved entrance pole."""
    W = s['W']
    cedar = PAL['cedar-grey' if s['seed'] % 2 else 'cedar']
    wall, rise, back = 40, 12, 14
    c = C(W + 20, wall + rise + back + 34)
    x0, base = 10, c.h - 4
    cx = x0 + W // 2
    eave = base - wall
    for j in range(back):
        for x in range(x0 - 3, x0 + W + 3):
            ry = eave - rise + abs(x - cx) * rise / (W / 2 + 3)
            c.p(x, round(ry) - j, cedar[(4 if x < cx else 2) + (1 if j == back - 1 else 0)])
    for x in range(x0, x0 + W):
        top = round(eave - rise + abs(x - cx) * rise / (W / 2))
        for y in range(top, base):
            k = 3 if (x - x0) % 8 else 1
            if (x - x0) % 8 == 1:
                k = 4
            c.p(x, y, cedar[k])
    for x in range(x0 - 3, x0 + W + 3):
        y = round(eave - rise + abs(x - cx) * rise / (W / 2 + 3))
        c.p(x, y, cedar[5]); c.p(x, y + 1, cedar[1])
    for px in (x0, x0 + W - 4):
        c.rect(px, eave - 2, 4, wall + 2, cedar[4]); c.rect(px + 3, eave - 2, 1, wall + 2, cedar[1])
    black, red = (38, 30, 34, 255), PAL['paint-red'][2]
    sc = 2
    cy0 = eave + 2
    for j, row in enumerate(CREST):
        for i, ch in enumerate(row):
            if ch in '#RO':
                col = black if ch == '#' else red if ch == 'R' else cedar[4]
                c.rect(cx + 7 + (len(row) - 1 - i) * sc, cy0 + j * sc, sc, sc, col)
                c.rect(cx - 7 - (len(row) - i) * sc, cy0 + j * sc, sc, sc, col)
    pw = 10
    ptop = eave - rise - 16
    for y in range(ptop, base):
        for x in range(cx - pw // 2, cx + pw // 2):
            c.p(x, y, cedar[4 if x < cx - 2 else 3 if x < cx + 2 else 2])
    for k, y in enumerate(range(ptop + 2, base - 22, 12)):
        c.rect(cx - 3, y + 2, 2, 2, black); c.rect(cx + 1, y + 2, 2, 2, black)
        c.rect(cx - 4, y + 6, 8, 1, red); c.rect(cx - pw // 2, y + 10, pw, 1, cedar[1])
    for y in range(base - 16, base):
        t = (y - base + 16) / 16
        half = round(4 * math.sqrt(max(0.0, 1 - (2 * t - 1) ** 2))) + (1 if t > 0.5 else 0)
        c.rect(cx - half, y, 2 * half, 1, DARK)
    return c, dict(x0=x0, W=W, base=base, door_x=cx, door_h=16, door_width=9, smoke=[[cx + W // 4, eave - rise - back + 2, 'vent']])


def maloca(s):
    """A maloca: a great roof of palm thatch on poles, nearly to the ground,
    its ends rounded and hipped, the door a dark gap in a low pole wall."""
    W = s['W']
    pal = PAL['palm']
    wall, depth = 16, round(W * 0.42)
    c = C(W + 24, wall + depth + 24)
    x0, base = 12, c.h - 4
    for x in range(x0 + 6, x0 + W - 6):
        k = (4, 3, 3, 1)[(x - x0) % 4]
        for y in range(base - wall, base):
            c.p(x, y, PAL['wood'][k])
    eave = base - wall
    eave_roof(c, x0 - 4, x0 + W + 4, eave, depth, pal, thatch_tex(6, s['seed']), hip=0.55)
    ragged_eave(c, x0 - 4, x0 + W + 4, eave, pal, s['seed'])
    op_cast(c, x0 + 6, eave + 3, W - 12, 3)
    dx = x0 + round(W * (0.3 if s['seed'] % 2 else 0.64))
    c.rect(dx, base - wall + 2, 16, wall - 2, DARK)
    return c, dict(x0=x0, W=W, base=base, door_x=dx + 8, door_h=wall - 2, door_width=16, smoke=[[x0 + W // 2, eave - depth + 2, 'vent']])


def chise(s):
    """An Ainu chise: walls of reed bundles, a steep hipped roof of grass in
    stepped tiers with a smoke vent at the ridge ends, the porch at the end."""
    W = s['W']
    reed, grass = PAL['reed'], PAL['grass']
    wall, depth = 24, round(W * 0.34) + 8
    porch = min(30, round(W * 0.4))
    c = C(W + porch + 20, wall + depth + 24)
    x0, base = porch + 6, c.h - 4
    for x in range(x0, x0 + W):
        k = (4, 3, 3, 2)[(x - x0) % 4]
        for y in range(base - wall, base):
            c.p(x, y, reed[k - (1 if (y - base) % 9 == 0 else 0)])
    eave = base - wall
    eave_roof(c, x0 - 5, x0 + W + 5, eave, depth, grass, thatch_tex(4, s['seed']), hip=0.5)
    ragged_eave(c, x0 - 5, x0 + W + 5, eave, grass, s['seed'])
    for side in (x0 + round(depth * 0.5), x0 + W - round(depth * 0.5) - 6):
        c.rect(side, eave - depth - 3, 6, 4, DARK); c.rect(side - 1, eave - depth - 4, 8, 1, grass[4])
    op_cast(c, x0, eave + 2, W, 3)
    c.rect(x0 + round(W * 0.6), base - wall + 6, 9, 7, DARK); c.rect(x0 + round(W * 0.6), base - wall + 6, 9, 1, reed[1])
    px = x0 - porch
    for x in range(px, x0):
        k = (4, 3, 3, 2)[(x - px) % 4]
        for y in range(base - 18, base):
            c.p(x, y, reed[k])
    eave_roof(c, px - 3, x0, base - 18, 10, grass, thatch_tex(2, s['seed'] + 1), hip=0.6)
    ragged_eave(c, px - 3, x0, base - 18, grass)
    dx = px + porch // 2 - 5
    plain_door(c, dx, base, 11, 15, PAL['wood'], PAL['mat'])
    return c, dict(x0=px, W=W + porch, base=base, door_x=dx + 5, door_h=15, door_width=11,
                   smoke=[[x0 + round(depth * 0.5) + 3, eave - depth - 5, 'vent']])


def ridge_tent(s):
    """A camp tent, gable to the front: canvas, hide or felt over a ridge
    pole, its slopes running back, a flap tied open, guy ropes to pegs."""
    W = s['W']
    pal = PAL[s['cover']]
    rise, back = round(W * 0.7), 8
    c = C(W + 24, rise + back + 12)
    x0, base = 12, c.h - 4
    cx = x0 + W // 2
    for j in range(back):
        for x in range(x0, x0 + W + 1):
            dx = x - cx
            y = round(base - rise + abs(dx) * rise / (W / 2)) - j
            c.p(x, y, pal[(4 if dx < 0 else 2) + (1 if j == back - 1 else 0)])
    for y in range(base - rise, base):
        half = (y - base + rise) * (W / 2) / rise
        for x in range(round(cx - half), round(cx + half) + 1):
            c.p(x, y, pal[4 if x < cx - half * 0.4 else 3 if x < cx + half * 0.5 else 2])
    side = 1 if s['seed'] % 2 else -1
    dh = round(rise * 0.62)
    for y in range(base - dh, base):
        half = (y - base + dh) * 6 / dh
        for x in range(round(cx - half), round(cx + half) + 1):
            c.p(x, y, DARK)
        fx = round(cx + side * (half + 1))
        for k in range(round(half * 0.8) + 1):
            c.p(fx + side * k, y, pal[5 if side < 0 else 4])
    for i in range(3):
        c.p(cx, base - rise - 1 - i, PAL['wood'][3])
    for sgn in (-1, 1):
        ax, ay = cx + sgn * round(W * 0.25), base - round(rise * 0.5)
        gx = cx + sgn * (W // 2 + 9)
        for k in range(abs(gx - ax)):
            c.p(ax + sgn * k, round(ay + (base - ay) * k / abs(gx - ax)), PAL['rope'][3])
        c.rect(gx, base - 2, 1, 3, PAL['wood'][2])
    return c, dict(x0=x0, W=W, base=base, door_x=cx, door_h=dh, door_width=12, smoke=[])


def cart(s):
    """A felt tent lashed to a wagon bed, as the camps moved it: two big
    wheels, the shaft out to one side for the oxen."""
    W = s['W']
    tent = BUILDERS['ger'](dict(W=W - 22, felt=s['felt'], accent=s['accent'], door='flap', door_at=0.25,
                                ropes=1))
    wood = PAL['wood']
    c = C(W + 40, tent.height + 18)
    base = c.h - 3
    cx = c.w // 2
    bed_y = base - 16
    c.rect(cx - W // 2 + 6, bed_y - 4, W - 12, 4, wood[3]); c.rect(cx - W // 2 + 6, bed_y - 4, W - 12, 1, wood[5])
    c.rect(cx - W // 2 + 6, bed_y, W - 12, 2, wood[1])
    c.im.alpha_composite(tent, (cx - tent.width // 2, bed_y - tent.height + 2))
    for k in range(18):
        c.p(cx - W // 2 + 6 - k, bed_y - 1 + k // 4, wood[3]); c.p(cx - W // 2 + 6 - k, bed_y + k // 4, wood[1])
    for wx in (cx - W // 2 + 18, cx + W // 2 - 18):
        R = 10
        for yy in range(-R, R + 1):
            for xx in range(-R, R + 1):
                d = math.hypot(xx, yy)
                if R - 2 <= d <= R:
                    c.p(wx + xx, base - R + yy, wood[4 if xx + yy < 0 else 1])
                elif d < 2:
                    c.p(wx + xx, base - R + yy, wood[2])
        for k in range(6):
            a = k * math.pi / 3
            for t in range(2, R - 1):
                c.p(round(wx + math.cos(a) * t), round(base - R + math.sin(a) * t), wood[3])
    return c, dict(x0=cx - W // 2 + 6, W=W - 12, base=base, door_x=cx, door_h=20, door_width=10,
                   smoke=[[cx, bed_y - tent.height + 6, 'vent']])


def mississippian(s):
    """A Mississippian house, Cahokia to Moundville, 1050-1500: posts set
    in wall trenches, woven with cane and daubed with clay, the post lines
    showing where the daub has cracked; a tall roof of grass thatch, hipped
    or gabled, its ridge bound; a low doorway hung with a cane mat."""
    W = s['W']
    mud, wood, straw = PAL['mud'], PAL['wood'], PAL['straw-old' if s['seed'] % 3 else 'straw']
    hw = 30
    depth = round(W * 0.42) + 12
    c = C(W + 24, hw + depth + 16)
    x0, base = 12, c.h - 4
    step = max(8, W // 9)
    for yy in range(base - hw, base + 1):
        for xx in range(x0, x0 + W):
            lx = (xx - x0) % step
            k = 3
            if lx == 0:
                k = 2
            elif lx == 1:
                k = 4
            elif h2(xx // 3, yy // 4, s['seed'] + 2) > 0.9:
                k = 2
            if yy > base - 5:
                k -= 1
            c.p(xx, yy, mud[k])
    for xx in range(x0 + step, x0 + W - 2, step):  # cracks where the posts stand under the daub
        for yy in range(base - hw + 6, base - 4):
            if h2(xx, yy // 5, s['seed']) > 0.55:
                c.p(xx, yy, wood[2]); c.p(xx + 1, yy, wood[3])
    for yy in (base - hw + 1, base - hw + 2):
        c.rect(x0, yy, W, 1, mud[1])
    eave = base - hw - 1
    hip = 0.55 if s['hip'] else 0.0
    eave_roof(c, x0 - 6, x0 + W + 6, eave + 2, depth, straw, thatch_tex(5, s['seed']), hip=hip)
    ragged_eave(c, x0 - 6, x0 + W + 6, eave + 2, straw, s['seed'])
    op_cast(c, x0, eave + 4, W, 4)
    top = eave + 2 - depth
    if not hip:  # the straw rolled over the gable ends, lit left, shaded right
        for yy in range(top, eave + 3):
            for k, (l, r) in enumerate(((5, 0), (4, 1), (4, 2))):
                c.p(x0 - 6 + k, yy, straw[l]); c.p(x0 + W + 5 - k, yy, straw[r])
    inset = round(depth * hip)
    rx0, rx1 = x0 - 6 + inset, x0 + W + 6 - inset
    if rx1 - rx0 < 10:
        rx0, rx1 = x0 + W // 2 - 5, x0 + W // 2 + 5
    c.rect(rx0, top - 2, rx1 - rx0, 3, straw[4]); c.rect(rx0, top + 1, rx1 - rx0, 1, straw[1])
    for xx in range(rx0 + 2, rx1 - 1, 7):
        c.rect(xx, top - 3, 2, 5, wood[2]); c.p(xx, top - 3, wood[4])
    dx = x0 + round(W * (0.36 if s['seed'] % 2 else 0.62))
    reed = PAL['reed']
    plain_door(c, dx - 7, base, 14, 24, wood)
    for yy in range(base - 24, base - 13):
        for xx in range(dx - 7, dx + 7):
            c.p(xx, yy, reed[(4, 3, 2)[(xx - dx) % 3]] if yy < base - 14 else reed[1])
    c.rect(dx - 9, base, 18, 2, mud[4])
    return c, dict(x0=x0, W=W, base=base, door_x=dx, door_h=24, door_width=14, door_base=base,
                   smoke=[[(rx0 + rx1) // 2, top - 4, 'vent']])


LAWN = [_rgb(h) for h in ('#26361f', '#3a5027', '#506b30', '#68863a', '#84a046', '#a3b85c')]
TURF = [_rgb(h) for h in ('#2a2219', '#43372a', '#5d4c37', '#776347', '#917d5a', '#a99872')]


def turf_wall(c, x0, y0, w, h, seed):
    """Turf laid on a stone footing: a course of rounded stones, then sods
    in courses, long strips (strengur) alternating with herringbone
    (klambra); the ends rounded, lit left and in shade right."""
    stone = PAL['stone']
    base = y0 + h
    for yy in range(y0, base):
        rise = base - 1 - yy
        for xx in range(x0, x0 + w):
            if rise < 5:
                sx = (xx - x0 + int(h2((xx - x0) // 7, 0, seed) * 3)) % 7
                k = 1 if sx == 0 or rise == 4 else 3 if rise == 3 and sx < 4 else 2
            else:
                band = (rise - 5) // 4
                j = (rise - 5) % 4
                if band % 2:
                    lean = 1 if ((xx - x0) // 4) % 2 else -1
                    k = 4 if (xx * lean + rise) % 4 == 0 else 2
                    if j == 0:
                        k = 1
                else:
                    k = (1, 3, 3, 4)[j] if (xx - x0 + band * 9) % 19 else 2
                    if j == 3 and h2(xx // 2, band, seed) > 0.8:
                        k = 6
            e = min(xx - x0, x0 + w - 1 - xx)
            if e < 4:
                k = k + 1 if xx - x0 < 4 else max(0, k - 1)
            c.p(xx, yy, LAWN[3] if k == 6 else (stone if rise < 5 else TURF)[max(0, min(5, k))])
    for k in range(3):  # the rounded tops of the end walls
        for xx in (x0 + k, x0 + w - 1 - k):
            for yy in range(y0, y0 + 3 - k):
                c.p(xx, yy, (0, 0, 0, 0))


def grass_roof(c, x0, x1, eave, depth, seed, end=0.45):
    """Living grass seen from above: banded light to the ridge, the ends
    rounded off, tufts standing out of it, a ragged fringe over the eave."""
    for j in range(depth):
        y = eave - j
        t = j / depth
        inset = round((t ** 2) * depth * end)
        L, R = x0 + inset, x1 - inset
        for x in range(L, R):
            k = 2 if t < 0.18 else 3 if t < 0.5 else 4
            if j == depth - 1:
                k = 5
            if x - L < 3 + round(depth * end * (1 - t)) and x < (x0 + x1) // 2:
                k = min(5, k + 1)
            elif R - x < 4 + round(depth * end * (1 - t)) and x > (x0 + x1) // 2:
                k = max(1, k - 1)
            tuft = h2(x // 2, j // 3, seed)
            if tuft > 0.86 and j % 3 == 0:
                k = min(5, k + 1)
            elif tuft < 0.07 and j % 3 == 1:
                k = max(1, k - 1)
            c.p(x, y, LAWN[k])
    for x in range(x0, x1):
        hang = int(h2(x // 2, 7, seed) * 3)
        for k in range(hang + 1):
            c.p(x, eave + 1 + k, LAWN[2 if k < hang else 1])
    op_cast(c, x0 + 2, eave + 2, x1 - x0 - 4, 3)


def turf_gable(c, cx, gw, base, wall_h, rise, run, wood, seed, door=True):
    """A timber gable end square on: boards between the turf, the door in
    them, and over it the grass roof seen from above, its ridge running back."""
    half = gw // 2
    eave = base - wall_h

    def rake(x):
        return round(eave - (half - abs(x + 0.5 - cx)) * rise / half)
    for x in range(cx - half + 2, cx + half - 2):
        for y in range(rake(x) + 2, base):
            bx = (x - cx + half) % 5
            k = 1 if bx == 0 else 4 if bx == 1 else 3
            if y > base - 3:
                k = max(1, k - 1)
            c.p(x, y, wood[k])
    for x in range(cx - half - 3, cx + half + 3):
        left = x < cx
        yr = rake(max(cx - half, min(cx + half - 1, x)))
        for y in range(yr - run, yr + 1):
            w = yr - y
            k = (4 if left else 2) if w < run - 2 else 5 if left else 3
            if w < 3:
                k = (5, 4, 3)[w] if left else (3, 2, 1)[w]
            if h2(x // 2, y // 3, seed + 4) > 0.88:
                k = min(5, k + 1)
            c.p(x, y, LAWN[k])
        hang = int(h2(x, 3, seed) * 2)
        for k in range(hang):
            c.p(x, yr + 1 + k, LAWN[1])
    for y in range(rake(cx) - run, rake(cx) + 1):
        c.p(cx, y, LAWN[5]); c.p(cx + 1, y, LAWN[3])
    for x in range(cx - half + 2, cx + half - 2):  # shadow under the verge
        for k in range(2):
            q = c.g(x, rake(x) + 2 + k)
            if q[3]:
                c.p(x, rake(x) + 2 + k, tuple(round(q[i] * (0.72 + 0.12 * k)) for i in range(3)) + (255,))
    if not door:
        return None
    dw, dh = 12, 25
    dx = cx - dw // 2
    plain_door(c, dx, base, dw, dh, wood)
    for yy in range(base - dh, base):
        c.p(dx, yy, wood[4]); c.p(dx + 1, yy, wood[3]); c.p(dx + 2, yy, wood[2])
    c.rect(dx - 3, base, dw + 6, 2, PAL['stone'][3])
    return dx + dw // 2


def turf(s):
    """A Norse turf house, Iceland, the Faroes, Greenland and Orkney: low
    thick walls of sod on a stone footing, a roof of living grass over a
    timber frame, the entrance in a timber gable. The hall (skáli) lies long
    side on with its gabled entry; the byre or store stands gable on."""
    W = s['W']
    wood = PAL['cedar-grey' if s['seed'] % 3 else 'wood']
    seed = s['seed']
    if s.get('form') == 'byre':
        wall, rise, run = 22, 20, 12
        c = C(W + 20, wall + rise + run + 14)
        x0, base = 10, c.h - 4
        gw = round(W * 0.46)
        cx = x0 + W // 2
        turf_wall(c, x0, base - wall, W, wall, seed)
        grass_roof(c, x0 - 3, x0 + W + 3, base - wall - 1, rise + run - 6, seed)
        dx = turf_gable(c, cx, gw, base, wall, rise, run, wood, seed)
        return c, dict(x0=x0, W=W, base=base, door_x=dx, door_h=25, door_width=12, door_base=base, smoke=[])
    wall = 24
    depth = round(W * 0.12) + 16
    c = C(W + 24, wall + depth + 24)
    x0, base = 12, c.h - 4
    turf_wall(c, x0, base - wall, W, wall, seed)
    eave = base - wall - 1
    grass_roof(c, x0 - 4, x0 + W + 4, eave, depth, seed)
    top = eave - depth + 1
    hx = x0 + round(W * (0.7 if seed % 2 else 0.3))
    c.rect(hx - 4, top + 3, 9, 4, wood[3]); c.rect(hx - 3, top + 4, 7, 2, DARK)
    c.rect(hx - 4, top + 3, 9, 1, wood[5])
    gables = [0.3 if seed % 2 else 0.68] + ([0.82 if seed % 2 else 0.16] if s.get('gables', 1) > 1 else [])
    door_x = None
    for i, at in enumerate(gables):
        gx = x0 + round(W * at)
        dx = turf_gable(c, gx, 38 if i == 0 else 32, base, wall, 20, 10, wood, seed + i, door=True)
        door_x = door_x or dx
    return c, dict(x0=x0, W=W, base=base, door_x=door_x, door_h=25, door_width=12, door_base=base,
                   smoke=[[hx, top, 'vent']])


def built(fn, defaults):
    def make(spec=None, info=None):
        s = dict(seed=0, gear=(), door_at=0.3)
        s.update(defaults)
        s.update(spec or {})
        c, i = fn(s)
        # Curtains, flaps and tunnels: no hinged leaf for the game to swing.
        i.setdefault('leaf', False)
        if not i.pop('finished', False):
            finish(c)
        consolidate(c, rare=3)
        if info is not None:
            info.update(i)
        return c.im
    return make


def norse_longhouse(s):
    """Iron Age & Viking Scandinavian timber longhouse with procedural variants:
    reed thatch, weathered wood shingles, or living green turf roof; exterior
    buttress posts, carved knotwork portal, dragon-head ridge finials, gabled
    entrance porch, and painted round shields on grander halls."""
    from art import front_materials as fm
    from art import front_openings as op
    W = s['W']
    seed = s.get('seed', 0)
    roof_kind = s.get('roof', 'shingle' if s.get('shingle') else 'thatch')  # 'thatch' | 'shingle' | 'turf'
    grand = s.get('grand', False)
    porch = s.get('porch', False)
    carved = s.get('carved', grand)
    shields = s.get('shields', grand)
    dragon = s.get('dragon', grand or porch)

    wall_h = 46 if grand else 42
    rise = 46 if grand else 40
    ov = 8
    pad = 16
    H = wall_h + rise + 28
    c = C(W + pad * 2, H)
    L, R = pad, pad + W
    base = H - 4
    E = base - wall_h
    top = E - rise
    wood = fm.RAMPS['oak']
    tar = fm.ramp(38, 0.05, lift=-0.22)
    plank = tar if grand else (fm.RAMPS['pine'] if seed % 2 == 0 else wood)
    stone = fm.RAMPS['granite']
    ochre = fm.ramp(62, 0.14, lift=0.02)
    red = fm.ramp(22, 0.15, lift=-0.08)
    blue = fm.ramp(230, 0.11, lift=-0.12)
    if roof_kind == 'shingle':
        roof_r = fm.ramp(28, 0.065, lift=-0.13)
    elif roof_kind == 'turf':
        roof_r = fm.ramp(118, 0.10, lift=-0.14)
    else:
        roof_r = fm.ramp(62, 0.11, lift=-0.03)

    # Vertical oak/pine/tarred plank wall body.
    fm.boards(c, L, E, W, wall_h, plank, board=6)
    # Fieldstone plinth (or banked turf-and-stone footing on turf-roofed variant).
    ph = 9 if roof_kind == 'turf' else 7
    for yy in range(base - ph, base):
        for xx in range(L, R):
            h = fm.h2(xx // 5, yy // 3, 911 + seed)
            r_foot = roof_r if (roof_kind == 'turf' and yy < base - 4) else stone
            q = 2 if yy == base - ph else (5 if yy == base - 1 else (3 if h > 0.4 else 4))
            c.p(xx, yy, r_foot[q])
    # Exterior vertical buttress posts along the wall (signature Viking longhouse rhythm).
    n_bays = max(4, W // 26)
    post_r = tar if grand else wood
    for k in range(n_bays + 1):
        px = round(L + k * (W - 4) / n_bays)
        c.rect(px, E, 4, wall_h, post_r[5])
        c.rect(px, E, 1, wall_h, post_r[2])
        c.rect(px + 3, E, 1, wall_h, post_r[6])
    # Cast shadow under the overhanging eave.
    for dy in range(6):
        k = 0.55 + dy * 0.07
        for xx in range(L, R):
            px = c.g(xx, E + dy)
            if px[3]:
                c.p(xx, E + dy, (round(px[0] * k), round(px[1] * k), round(px[2] * k), 255))

    # Recessed plank doorway with optional carved Urnes/Oseberg knotwork portal.
    cx = (L + R) // 2 + (0 if (grand or porch) else (-12 if seed % 2 == 0 else 12))
    dw, dh = (22, 40) if grand else (18, 38)
    c.rect(cx - dw // 2 - 4, base - dh - 5, dw + 8, dh + 5, wood[5])
    c.rect(cx - dw // 2 - 4, base - dh - 5, dw + 8, 2, wood[2])
    c.rect(cx - dw // 2 - 4, base - dh - 5, 2, dh + 5, wood[3])
    if carved:
        # Carved mineral-painted knotwork chevrons on jambs & lintel.
        for yy in range(base - dh, base - 4, 4):
            c.p(cx - dw // 2 - 3, yy, ochre[1]); c.p(cx - dw // 2 - 2, yy + 1, red[2])
            c.p(cx + dw // 2 + 2, yy, ochre[1]); c.p(cx + dw // 2 + 1, yy + 1, red[2])
        for xx in range(cx - dw // 2 - 2, cx + dw // 2 + 2, 4):
            c.p(xx, base - dh - 3, ochre[1]); c.p(xx + 2, base - dh - 2, red[2])
    op.door_plank(c, cx - dw // 2, base - dh, dw, dh)
    op.reveal(c, cx - dw // 2, base - dh, dw, dh, 2)

    # Small timber-shuttered openings along the long wall.
    for sx in (L + 22, R - 22, (L + cx) // 2 if W >= 160 else None, (cx + R) // 2 if W >= 160 else None):
        if sx is None or abs(sx - cx) < 28:
            continue
        wy = E + 14
        c.rect(sx - 6, wy - 1, 12, 10, wood[5])
        c.rect(sx - 6, wy - 1, 12, 1, wood[2])
        c.rect(sx - 5, wy, 10, 8, (40, 28, 34, 255))
        c.rect(sx - 1, wy, 2, 8, wood[3])

    # Painted round Viking shields hung under the eaves on grander halls.
    if shields:
        sh_xs = [cx - 34, cx + 34] if not grand else [cx - 40, cx + 40, L + 26, R - 26]
        for idx, shx in enumerate(sh_xs):
            if shx < L + 12 or shx > R - 12 or abs(shx - cx) < 24:
                continue
            shy = E + 12
            pal_a = red if idx % 2 == 0 else blue
            pal_b = ochre
            for dy in range(-5, 6):
                for dx in range(-5, 6):
                    d2 = dx * dx + dy * dy
                    if d2 > 26:
                        continue
                    if d2 <= 3:
                        col = stone[1]  # iron boss
                    elif d2 >= 20:
                        col = wood[5]   # rawhide rim
                    else:
                        col = pal_a[2 if dx + dy < 0 else 3] if (dx * dy >= 0) else pal_b[1 if dx + dy < 0 else 2]
                    c.p(shx + dx, shy + dy, col)

    # Steep trapezoidal pitched roof (reed thatch, weathered wood shingles, or living turf).
    rx_l, rx_r = L - ov, R + ov
    taper = max(12, round(rise * 0.36))
    for yy in range(top, E + 2):
        t = (yy - top) / max(1, rise + 1)
        ins = round((1 - t) * taper)
        xl, xr = rx_l + ins, rx_r - ins - 1
        for xx in range(xl, xr + 1):
            if roof_kind == 'shingle':
                row = (yy - top) // 6
                ry = (yy - top) % 6
                col = (xx + (row % 2) * 4) // 8
                h = ((row * 31 + col * 17 + seed) * 2654435761) & 255
                shift = -1 if h < 42 else (1 if h > 215 else 0)
                q = (5 if ry == 5 else (2 if ry < 2 else 3)) + shift + (1 if t > 0.65 else 0)
            elif roof_kind == 'turf':
                # Lush living turf-sod roof with soft grassy clumps & tiny wildflowers.
                clump = ((xx // 3) * 41 + (yy // 4) * 29 + seed) * 2654435761 & 255
                q = (1 if t < 0.28 else (2 if t < 0.72 else 3)) + (1 if clump > 180 else (-1 if clump < 50 else 0))
                if yy == E:
                    q = 5
            else:
                tier = min(3, (yy - top) // max(8, rise // 4))
                ty = (yy - top) - tier * max(8, rise // 4)
                bundle = (xx + tier * 2) // 4
                bx = (xx + tier * 2) % 4
                h = ((bundle * 53 + tier * 37 + seed) * 2654435761) & 255
                if tier > 0 and ty == 0:
                    q = 5
                elif tier > 0 and ty == 1 and (h % 3) == 0:
                    q = 4
                else:
                    q = (1 if ty < 3 else 2) + (1 if bx == 3 else 0) + (1 if t > 0.7 else 0)
            if yy >= E:
                q = 6
            elif xx == xl:
                q = 5
            elif xx == xl + 1:
                q = 1
            elif xx == xr:
                q = 6
            c.p(xx, yy, roof_r[max(0, min(6, q))])
    # Shaggy thatch or overhanging grass tufts along the eave.
    if roof_kind in ('thatch', 'turf'):
        for xx in range(rx_l, rx_r):
            sag = 1 + (1 if (((xx * 37 + seed) * 2654435761) & 255) % 3 == 0 else 0)
            c.rect(xx, E + 2, 1, sag, roof_r[3 if roof_kind == 'turf' else 4])
            c.p(xx, E + 2 + sag - 1, roof_r[6])

    # Optional projecting gabled entrance porch hood over the door.
    if porch:
        pw = dw + 18
        px0, px1 = cx - pw // 2, cx + pw // 2
        ptop = E - 14
        for dy in range(16):
            span = max(2, round((dy + 2) * (pw / 2) / 16))
            c.rect(cx - span, ptop + dy, span * 2, 1, roof_r[2 if dy < 6 else 3])
            c.p(cx - span, ptop + dy, wood[2])
            c.p(cx + span - 1, ptop + dy, wood[5])
        c.rect(px0 - 1, E + 2, pw + 2, 2, wood[5])
        c.p(cx, ptop - 2, wood[2]); c.p(cx, ptop - 1, wood[3])

    # Bold timber ridge beam + central smoke louver + gable finials.
    rl, rr = rx_l + taper, rx_r - taper
    c.rect(rl - 2, top - 4, rr - rl + 4, 5, wood[4])
    c.rect(rl - 2, top - 4, rr - rl + 4, 1, wood[1])
    c.rect(rl - 2, top - 3, rr - rl + 4, 1, wood[2])
    c.rect(rl - 2, top, rr - rl + 4, 1, wood[6])
    # Smoke-vent louver box at the center of the ridge (double-wide on grand hall).
    vx = (rl + rr) // 2
    lw = 28 if grand else 18
    c.rect(vx - lw // 2, top - 8, lw, 5, wood[4])
    c.rect(vx - lw // 2 - 1, top - 9, lw + 2, 2, wood[2])
    for lx in range(vx - lw // 2 + 2, vx + lw // 2 - 1, 4):
        c.rect(lx, top - 6, 2, 3, (36, 26, 32, 255))
    # Crossed bargeboard finials (or curved carved dragon-head finials on grand/porch halls).
    for side, gx in ((-1, rl - 1), (1, rr)):
        for k in range(7 if dragon else 5):
            c.rect(gx + side * k, top - 5 - k, 2, 2, wood[2 if k < 4 else 3])
            c.rect(gx - side * (k // 2), top - 5 - k, 2, 2, wood[4])
        if dragon:
            # Upturned carved dragon head + snout highlight.
            hx, hy = gx + side * 7, top - 12
            c.rect(hx - 1, hy - 1, 3, 3, wood[2])
            c.p(hx + side * 2, hy, ochre[1])
            c.p(hx, hy - 2, wood[1])
    return c, dict(x0=L, W=W, base=base, door_x=cx, door_h=dh)


def _paint_thatch_span(c, top, E, span_fn, thatch, seed=0):
    """Organic bundled straw thatch: irregular wavy overlapping tiers, soft
    3-4px vertical reed locks, warm sunlit upper slope, shadow tucked only
    under the undulating tier fringes, and a feathery overhanging eave."""
    rise = max(1, E - top)
    tiers = 3 if rise < 36 else 4
    th = rise / tiers
    moss = (106, 122, 66, 255)
    for yy in range(top, E + 3):
        t = (yy - top) / max(1, rise + 2)
        xl, xr = span_fn(yy, t)
        for xx in range(xl, xr + 1):
            # Organic wavy offset per straw bundle so tier seams never draw a straight ruler line.
            bundle = xx // 3
            wave = round(1.6 * math.sin(xx * 0.22 + seed * 1.7) + (((bundle * 73 + seed * 19) * 2654435761) & 3) * 0.5)
            y_eff = (yy - top) + wave
            tier = max(0, min(tiers - 1, int(y_eff // th)))
            ty = y_eff - tier * th
            bx = (xx + tier) % 3
            h = ((bundle * 53 + tier * 37 + seed * 11) * 2654435761) & 255
            # Soft shadow tucked right below the wavy overlapping edge of the tier above.
            if tier > 0 and ty < 1.2:
                q = 5
            elif tier > 0 and ty < 2.2 and (h & 1):
                q = 4
            elif tier < tiers - 1 and ty > th - 1.4:
                q = 4 if bx != 0 else 3
            else:
                # Warm upper slope -> richer shaded eave; gentle vertical straw lock rounding.
                base_q = 1 if (t < 0.28 and ty < th * 0.55) else (2 if t < 0.68 else 3)
                q = base_q + (1 if bx == 2 else 0) + (1 if h > 205 else (-1 if h < 35 and t < 0.5 else 0))
            if yy >= E + 1:
                q = 6
            elif xx == xl:
                q = 5
            elif xx == xl + 1:
                q = 1
            elif xx == xr:
                q = 6
            col = moss if (h == 17 and 0.15 < t < 0.75 and xx > xl + 2 and xx < xr - 2) else thatch[max(0, min(6, q))]
            c.p(xx, yy, col)
    # Feathery uneven straw fringe overhanging the eave.
    xl0, xr0 = span_fn(E + 2, 1.0)
    for xx in range(xl0, xr0 + 1):
        h = ((xx * 37 + seed * 13) * 2654435761) & 255
        sag = 1 + (1 if h % 3 == 0 else 0) + (1 if h % 11 == 0 else 0)
        c.rect(xx, E + 3, 1, sag, thatch[3 if (xx & 1) else 4])
        c.p(xx, E + 3 + sag - 1, thatch[6])


def neolithic_service(s):
    """Neolithic village service buildings with three distinct silhouettes:
    0: raised beehive-thatch woven-wattle granary on mushroom staddle stones;
    1: open forked-post work shelter with glowing stone-ringed ember hearth;
    2: ochre-and-chalk painted communal hall with crossed antler/horn finials
       and a carved timber entrance porch."""
    from art import front_materials as fm
    from art import front_openings as op
    W = s.get('W', 100)
    v = s.get('v', 0)
    pad = 14
    wood = fm.RAMPS['oak']
    thatch = fm.ramp(64, 0.12, lift=-0.01)
    daub = fm.ramp(56, 0.085, lift=-0.01)
    ochre = fm.ramp(28, 0.145, lift=-0.06)
    chalk = fm.ramp(84, 0.02, lift=0.08)
    stone = fm.RAMPS['granite']
    ember = fm.ramp(40, 0.16, lift=0.06)

    if v == 0:
        # Raised staddle-post granary with woven hazel-wattle walls & rounded beehive thatch dome!
        stilt_h, wall_h, rise = 16, 28, 38
        H = stilt_h + wall_h + rise + 18
        c = C(W + pad * 2, H)
        L, R = pad + 4, pad + W - 4
        gw = R - L
        base = H - 4
        floor_y = base - stilt_h
        E = floor_y - wall_h
        top = E - rise
        cx = (L + R) // 2
        # Soft ground shadow + 4 timber staddle posts + sculpted mushroom capstones.
        c.rect(L + 4, floor_y, gw - 8, 5, (38, 30, 34, 255))
        for k in range(4):
            px = round(L + 6 + k * (gw - 18) / 3)
            c.rect(px, floor_y + 4, 5, stilt_h - 4, wood[5]); c.rect(px, floor_y + 4, 2, stilt_h - 4, wood[3])
            # Rounded mushroom rodent-guard stone cap.
            c.rect(px - 2, floor_y + 1, 9, 3, stone[3]); c.rect(px - 1, floor_y, 7, 1, stone[0])
        c.rect(L - 1, floor_y - 3, gw + 2, 4, wood[4]); c.rect(L - 1, floor_y - 3, gw + 2, 1, wood[2])
        # Woven horizontal hazel-wattle basketry wall!
        for yy in range(E, floor_y - 3):
            row = (yy - E) // 3
            for xx in range(L + 1, R - 1):
                weave = ((xx // 5 + row) % 2)
                q = (2 if (yy - E) % 3 == 0 else (4 if (yy - E) % 3 == 2 else 3)) + (1 if weave else 0)
                c.p(xx, yy, daub[max(0, min(6, q))])
        for px in (L + 1, L + gw // 3, L + 2 * gw // 3, R - 4):
            c.rect(px, E, 3, wall_h - 3, wood[5]); c.rect(px, E, 1, wall_h - 3, wood[3])
        # Small woven hatch door + lashed pole ladder.
        op.door_plank(c, cx - 8, floor_y - 23, 16, 20)
        c.rect(cx - 10, floor_y - 25, 20, 2, wood[2])
        for side in (-5, 4):
            c.rect(cx + side, floor_y - 2, 2, stilt_h + 2, wood[4]); c.p(cx + side, floor_y - 2, wood[2])
        for ry in range(floor_y + 1, base - 1, 4):
            c.rect(cx - 4, ry, 8, 2, wood[2]); c.rect(cx - 4, ry + 1, 8, 1, wood[5])
        # Rounded beehive/haystack thatch roof with organic wavy straw courses & top-knot!
        rx_l, rx_r = L - 9, R + 9
        rw = (rx_r - rx_l) / 2
        _paint_thatch_span(
            c, top, E,
            lambda yy, t: (
                cx - max(4, round(rw * math.sqrt(max(0.05, 1 - (1 - t) ** 2 * 0.88)))),
                cx + max(4, round(rw * math.sqrt(max(0.05, 1 - (1 - t) ** 2 * 0.88)))),
            ),
            thatch, seed=0,
        )
        # Bound straw top-knot & crossed willow pins at the crown.
        c.rect(cx - 5, top - 4, 10, 5, thatch[2]); c.rect(cx - 4, top - 5, 8, 2, thatch[0])
        c.rect(cx - 5, top - 1, 10, 2, wood[5])
        return c, dict(x0=L, W=gw, base=base, door_x=cx, door_h=36)

    if v == 1:
        # Open forked-post work shelter with glowing stone-ringed ember hearth & work log!
        wall_h, rise = 42, 32
        H = wall_h + rise + 20
        c = C(W + pad * 2, H)
        L, R = pad, pad + W
        base = H - 4
        E = base - wall_h
        top = E - rise
        cx = (L + R) // 2
        # Shaded back wattle windbreak + beaten-earth floor.
        c.rect(L + 4, E, W - 8, wall_h - 3, (56, 44, 46, 255))
        for yy in range(E + 6, base - 5, 4):
            c.rect(L + 6, yy, W - 12, 1, wood[6])
        c.rect(L, base - 4, W, 4, daub[5]); c.rect(L, base - 4, W, 1, daub[3])
        # Glowing stone-ringed ember hearth on the left + hewn work-log bench on the right!
        hx, hy = L + 24, base - 7
        for dx in range(-9, 10):
            for dy in range(-3, 4):
                if dx * dx / 81 + dy * dy / 9 <= 1:
                    c.p(hx + dx, hy + dy, ember[0 if (dx * dx + dy * dy < 8) else (1 if dx * dx + dy * dy < 24 else 3)])
        for sx in (-10, -5, 0, 5, 9):
            c.rect(hx + sx - 2, hy + 2, 4, 3, stone[3]); c.p(hx + sx - 1, hy + 2, stone[1])
        # Hewn timber work log + antler/flint tools resting on it.
        c.rect(cx + 4, base - 14, W // 2 - 14, 5, wood[3]); c.rect(cx + 4, base - 14, W // 2 - 14, 1, wood[1])
        for lx in (cx + 7, R - 16):
            c.rect(lx, base - 9, 4, 5, wood[5])
        # 4 rustic forked Y-posts with rawhide lashings!
        for px in (L + 4, L + W // 3, L + 2 * W // 3, R - 8):
            c.rect(px, E + 3, 4, wall_h - 6, wood[4]); c.rect(px, E + 3, 1, wall_h - 6, wood[2])
            c.rect(px - 1, E + 1, 2, 4, wood[4]); c.rect(px + 3, E + 1, 2, 4, wood[5])  # Y-fork
            c.rect(px - 1, E + 4, 6, 2, thatch[2])  # rawhide lashing
        # Bundled willow/reed poles tucked under the rafters.
        c.rect(L + 8, E + 2, W - 16, 3, thatch[3]); c.rect(L + 8, E + 2, W - 16, 1, thatch[1])
        # Sloped organic shaggy thatch roof.
        rx_l, rx_r = L - 8, R + 8
        taper = 8
        _paint_thatch_span(
            c, top, E,
            lambda yy, t: (rx_l + round((1 - t) * taper), rx_r - round((1 - t) * taper) - 1),
            thatch, seed=1,
        )
        rl, rr = rx_l + taper, rx_r - taper
        c.rect(rl - 1, top - 3, rr - rl + 2, 4, wood[3]); c.rect(rl - 1, top - 3, rr - rl + 2, 1, wood[1])
        for xx in range(rl + 4, rr - 3, 9):
            c.rect(xx, top - 4, 2, 5, wood[6])
        return c, dict(x0=L, W=W, base=base, door_x=cx, door_h=38)

    # v == 2: Communal meeting house with ochre-and-chalk mural, warm hearth glow inside
    # the carved timber porch, and crossed antler/horn ridge finials!
    wall_h, rise = 46, 40
    H = wall_h + rise + 28
    c = C(W + pad * 2, H)
    L, R = pad, pad + W
    base = H - 4
    E = base - wall_h
    top = E - rise
    cx = (L + R) // 2
    fm.kahgel(c, L, E, W, wall_h, daub)
    # Rich red-ochre & chalk geometric Neolithic mural band + lower dado!
    c.rect(L + 2, E + 6, W - 4, 9, ochre[3])
    c.rect(L + 2, E + 6, W - 4, 1, ochre[1]); c.rect(L + 2, E + 14, W - 4, 1, ochre[5])
    for xx in range(L + 5, R - 5, 8):
        # Chalk chevron/diamond motif along the mural frieze.
        c.p(xx, E + 10, chalk[0]); c.p(xx + 1, E + 9, chalk[0]); c.p(xx + 2, E + 8, chalk[0])
        c.p(xx + 3, E + 9, chalk[0]); c.p(xx + 4, E + 10, chalk[0])
        c.p(xx + 2, E + 12, chalk[1])
    c.rect(L, base - 7, W, 7, stone[4]); c.rect(L, base - 7, W, 1, stone[2])
    # Warm hearth-fire glow inside the open doorway + painted ancestral porch posts!
    c.rect(cx - 10, base - 38, 20, 38, (46, 30, 30, 255))
    c.rect(cx - 6, base - 20, 12, 16, ember[2]); c.rect(cx - 4, base - 16, 8, 10, ember[0])
    for px in (cx - 14, cx + 10):
        c.rect(px, base - 40, 4, 40, wood[4]); c.rect(px, base - 40, 1, 40, wood[2])
        for yy in range(base - 34, base - 8, 6):
            c.rect(px + 1, yy, 2, 2, chalk[1]); c.rect(px + 1, yy + 3, 2, 2, ochre[2])
    c.rect(cx - 16, base - 42, 32, 4, wood[3]); c.rect(cx - 16, base - 42, 32, 1, wood[1])
    # Steep organic wavy-course thatch roof with crossed horn/antler ridge finials!
    rx_l, rx_r = L - 9, R + 9
    taper = max(12, round(rise * 0.36))
    _paint_thatch_span(
        c, top, E,
        lambda yy, t: (rx_l + round((1 - t) * taper), rx_r - round((1 - t) * taper) - 1),
        thatch, seed=2,
    )
    # Projecting thatched porch hood over the painted doorway!
    ptop = E - 12
    for dy in range(14):
        sp = max(3, round((dy + 3) * 20 / 14))
        c.rect(cx - sp, ptop + dy, sp * 2, 1, thatch[2 if dy < 5 else 3])
        c.p(cx - sp, ptop + dy, thatch[1]); c.p(cx + sp - 1, ptop + dy, thatch[6])
    # Ridge beam + central smoke louver + crossed antler/timber horn finials!
    rl, rr = rx_l + taper, rx_r - taper
    c.rect(rl - 2, top - 4, rr - rl + 4, 5, wood[4]); c.rect(rl - 2, top - 4, rr - rl + 4, 1, wood[1])
    c.rect(cx - 10, top - 8, 20, 5, wood[4]); c.rect(cx - 11, top - 9, 22, 2, wood[2])
    for side, gx in ((-1, rl - 1), (1, rr)):
        for k in range(8):
            c.rect(gx + side * k, top - 5 - k, 2, 2, chalk[1] if k > 4 else wood[2])
            c.rect(gx - side * (k // 2), top - 5 - k, 2, 2, wood[4])
    return c, dict(x0=L, W=W, base=base, door_x=cx, door_h=38)


BUILDERS = {
    'ger': built(ger, dict(W=70, felt='felt-white', accent='blue', bands=True, ropes=2, door='painted',
                           door_paint='door-red', urkh=True)),
    'shell': built(shell, dict(W=50, form='dome', cover='grass')),
    'drum': built(drum_hut, dict(W=72, form='rondavel', wall='mud', thatch='straw')),
    'winter': built(winter, dict(W=80, roof='sod')),
    'longhouse': built(longhouse, dict(W=200)),
    'norse-longhouse': built(norse_longhouse, dict(W=132)),
    'neolithic-service': built(neolithic_service, dict(W=100)),
    'enkang': built(enkang, dict(W=70)),
    'plank-house': built(plank_house, dict(W=120)),
    'maloca': built(maloca, dict(W=150)),
    'chise': built(chise, dict(W=80)),
    'ridge-tent': built(ridge_tent, dict(W=40, cover='canvas')),
    'cart': built(cart, dict(W=70, felt='felt-white', accent='blue')),
    'mississippian': built(mississippian, dict(W=76, hip=True)),
    'turf': built(turf, dict(W=104, form='hall')),
}
STEPPE_GEAR = {'fuel': 'fuel', 'hitching': 'hitching', 'rack': 'rack', 'standard': 'standard'}
FORAGER_GEAR = ('coolamon', 'grindstone', 'spears', 'kayak', 'sled')
THATCHES = ('straw', 'straw-old', 'reed', 'turf-grass')


def spec_for(name, r):
    """The builder and spec for a hut, tent or lodge frame, or None. The
    recipe's own data picks the form, covering, colours and gear, seeded by
    the recipe so a camp's tents differ."""
    fw, fh = r['footprint']
    rng = random.Random(r.get('seed', 0) * 31 + 7)
    tier = r.get('wealthTier', 1)
    side = rng.choice((-1, 1))
    door_at = side * rng.uniform(0.18, 0.4)
    base = dict(seed=r.get('seed', 0) % 997, door_at=round(door_at, 2))
    if r.get('steppe'):
        st = r['steppe']
        tiered = lambda k: st[k][min(tier, len(st[k]) - 1)]
        felt = rng.choice(tiered('felts'))
        accent = rng.choice(st.get('appliqueColours') or ['door-red'])
        plan = r.get('steppePlan')
        if plan == 'winter':
            return 'winter', dict(base, W=fw * 16 - 4, roof=rng.choice(st.get('winterRoofs') or ['sod']))
        if plan == 'cart':
            return 'cart', dict(base, W=fw * 16 + 6, felt=felt, accent=accent)
        gear = tuple(STEPPE_GEAR[e] for e in st.get('extras', []) if e in STEPPE_GEAR and rng.random() < 0.15 + 0.1 * tier)[:2]
        form = rng.choice(st.get('tentForms') or ['ger'])
        W = fw * 16 + 6
        if form == 'ger':
            door = rng.choice(tiered('doors'))
            return 'ger', dict(base, W=W, felt=felt, accent=accent, door=door, door_paint='door-red',
                               bands=tier >= 1 or rng.random() < 0.4, ropes=rng.choice(st.get('ropeBands') or [2]),
                               urkh=tier >= 1, gear=gear)
        cover = 'bark-paper' if form == 'cone' and st.get('coneCover') == 'bark' else felt
        return 'shell', dict(base, W=W - (8 if form == 'cone' else 0), form=form, cover=cover, accent=accent,
                             curtain='felt-brown', gear=gear)
    if r.get('forager'):
        fg = r['forager']
        form = rng.choice(fg['forms'])
        gear = tuple(g for g in fg.get('gear', []) if g in FORAGER_GEAR and rng.random() < 0.6)[:1]
        if fg.get('windbreak') and rng.random() < 0.6:
            gear = ('windbreak',) + gear
        elif form not in ('snowhouse', 'sodhouse') and rng.random() < 0.5:
            gear = gear + ('hearth',)
        return 'shell', dict(base, W=fw * 16 + 6, form=form, cover=rng.choice(fg['covers']), gear=gear[:2])
    lodge = r.get('lodge')
    if lodge:
        kind = {'plank': 'plank-house', 'maloca': 'maloca', 'enkang': 'enkang', 'longhouse': 'longhouse',
                'chise': 'chise'}.get(lodge.get('form'))
        if kind:
            return kind, dict(base, W=fw * 16 - (20 if kind == 'chise' else 8))
        return None
    hut = r.get('hut')
    if hut:
        spec = dict(base, **{k: rng.choice(v) if isinstance(v, list) else v for k, v in hut.items() if k != 'kind'})
        kind = hut['kind']
        if 'gear' in spec:
            spec['gear'] = tuple(spec['gear'])
        spec['W'] = fw * 16 + (4 if kind == 'black-tent' else -4 if kind == 'mississippian' else -6)
        if kind == 'turf':
            spec.update(form='byre' if fw <= 4 else 'hall', gables=2 if fw >= 9 else 1)
        return kind, spec
    style = r.get('campStyle')
    if style == 'goat-hair':
        return 'black-tent', dict(base, W=fw * 16 + 8)
    if style == 'cone':
        return 'shell', dict(base, W=fw * 16 - 24, form='cone', cover='hide-pale', gear=('hearth',))
    if style:
        W = fw * 16 - 16
        if style in ('canvas', 'leather'):
            return 'ridge-tent', dict(base, W=W, cover='canvas' if style == 'canvas' else 'hide')
        if style == 'felt':
            return 'ger', dict(base, W=W - 8, felt='felt-grey', accent='blue', door='flap', urkh=False)
        if style == 'dome':
            return 'shell', dict(base, W=W, form='dome', cover='expedition', curtain='expedition')
        return 'shell', dict(base, W=W - 10, form='cone', cover='brush')
    form = r.get('round')
    if not form:
        return None
    covers = r.get('covers')
    treat = rng.choice(r.get('surfaceTreatments') or ['plain'])
    W = fw * 16 - 6
    if form == 'tent':
        return 'shell', dict(base, W=W, form='cone', cover=rng.choice(('hide', 'hide-pale')), painted=treat == 'ochre',
                             gear=('hearth',) if rng.random() < 0.5 else ())
    if form == 'dome':
        return 'shell', dict(base, W=W, form='dome', cover=rng.choice(('bark-stringy', 'mat', 'grass')))
    thatch = THATCHES[rng.choice(covers) if covers else rng.randrange(3)]
    if form == 'pit':
        return 'drum', dict(base, W=W, form='pit', wall='earth', thatch=thatch)
    if name.startswith('house-rondavel'):
        wall = 'whitewash' if treat == 'whitewash-band' else 'mud'
        return 'drum', dict(base, W=W, form='rondavel', wall=wall, thatch=thatch, band='red' if treat == 'ochre-band' else None)
    wall = 'stone' if name.startswith('house-round-stone') else 'wattle'
    return 'drum', dict(base, W=W, form='roundhouse', wall=wall, thatch=thatch,
                        gear=('hurdles',) if rng.random() < 0.6 else ())


def door_cell(kind, spec, fw):
    """The footprint column under the door this spec paints: the frame's
    entrance, so the walkable doorway and any camp path meet the drawn one."""
    info = {}
    BUILDERS[kind](spec, info)
    left = info['x0'] + info['W'] / 2 - fw * 8
    return max(0, min(fw - 1, int((info['door_x'] - left) // 16)))


STUDIES = [
    ('ger-mongol', 'ger', dict(W=76, gear=('hitching', 'fuel'), door_at=0.22)),
    ('ger-turkic', 'ger', dict(W=64, felt='felt-grey', accent='door-red', door='flap', door_at=-0.3,
                               gear=('standard',))),
    ('felt-dome', 'shell', dict(W=58, form='dome', cover='felt-brown', door_at=0.35)),
    ('chum', 'shell', dict(W=44, form='cone', cover='bark-paper', door_at=0.4, gear=('rack',))),
    ('tipi', 'shell', dict(W=46, form='cone', cover='hide-pale', door_at=-0.35, painted=True)),
    ('house-tent', 'shell', dict(W=50, form='cone', cover='hide', door_at=0.3, gear=('hearth',))),
    ('wigwam', 'shell', dict(W=56, form='dome', cover='bark-paper', door_at=-0.3, gear=('pots',))),
    ('mat-house', 'shell', dict(W=52, form='dome', cover='mat', door_at=0.3)),
    ('san', 'shell', dict(W=40, form='beehive', cover='grass', door_at=0.25, gear=('hearth', 'spears'))),
    ('bark-shelter', 'shell', dict(W=50, form='dome', cover='bark-stringy', door_at=-0.25, gear=('coolamon',))),
    ('spinifex', 'shell', dict(W=50, form='dome', cover='spinifex', door_at=0.3, gear=('windbreak', 'grindstone'))),
    ('wickiup', 'shell', dict(W=46, form='cone', cover='brush', door_at=-0.3)),
    ('snowhouse', 'shell', dict(W=60, form='snowhouse', cover='snow', door_at=0.3, gear=('sled',))),
    ('sodhouse', 'shell', dict(W=66, form='sodhouse', cover='sod', door_at=-0.3, gear=('kayak',))),
    ('rondavel', 'drum', dict(W=92, wall='mud', thatch='straw', band='red', door_at=0.25)),
    ('roundhouse', 'drum', dict(W=108, form='roundhouse', wall='wattle', thatch='straw-old', door_at=-0.2,
                                gear=('hurdles',))),
    ('roundhouse-stone', 'drum', dict(W=108, form='roundhouse', wall='stone', thatch='reed', door_at=0.3)),
    ('rondavel-white', 'drum', dict(W=88, wall='whitewash', thatch='straw-old', door_at=-0.28)),
    ('pit', 'drum', dict(W=108, form='pit', wall='earth', thatch='straw-old', door_at=0.3)),
    ('cart', 'cart', dict(W=70)),
    ('winter-sod', 'winter', dict(W=84)),
    ('winter-bark', 'winter', dict(W=70, roof='bark', seed=1)),
    ('enkang', 'enkang', dict(W=72)),
    ('longhouse', 'longhouse', dict(W=210)),
    ('plank-house', 'plank-house', dict(W=124)),
    ('maloca', 'maloca', dict(W=150)),
    ('chise', 'chise', dict(W=80)),
    ('mississippian', 'mississippian', dict(W=76, seed=1)),
    ('mississippian-gable', 'mississippian', dict(W=96, hip=False, seed=2)),
    ('turf-hall', 'turf', dict(W=106, seed=1)),
    ('turf-hall-long', 'turf', dict(W=138, seed=2, gables=2)),
    ('turf-byre', 'turf', dict(W=58, form='byre', seed=1)),
    ('turf-byre-b', 'turf', dict(W=58, form='byre', seed=3)),
    ('tent-canvas', 'ridge-tent', dict(W=40)),
    ('tent-leather', 'ridge-tent', dict(W=42, cover='hide', seed=1)),
]


def sheet(names, out):
    from PIL import Image
    from art.reference import current_adult
    ims = [BUILDERS[k](sp) for n, k, sp in STUDIES if not names or n in names]
    a = current_adult()
    rows, row, w = [], [], 0
    for im in ims:
        if w + im.width > 640 and row:
            rows.append(row); row, w = [], 0
        row.append(im); w += im.width + 4
    rows.append(row)
    W = max(sum(i.width + 4 for i in r) for r in rows) + a.width + 10
    H = sum(max(i.height for i in r) + 6 for r in rows)
    bg = Image.new('RGBA', (W, H), (146, 160, 116, 255))
    y = 0
    for r in rows:
        h = max(i.height for i in r)
        x = 4
        for im in r:
            bg.alpha_composite(im, (x, y + h - im.height)); x += im.width + 4
        bg.alpha_composite(a, (x, y + h - 6 - a.height))
        y += h + 6
    bg.resize((W * 3, H * 3), Image.NEAREST).convert('RGB').save(out)
    print(f'wrote {out}')


if __name__ == '__main__':
    sheet(sys.argv[2:], sys.argv[1] if len(sys.argv) > 1 else 'artifacts/huts/sheet.png')
