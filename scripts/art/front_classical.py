"""Street houses, watchtowers and deity shrines of the ancient Mediterranean.

    .venv/bin/python scripts/art/front_classical.py artifacts/classical-native

Specs and entrance metadata use the existing FrontAncientPainter contract.
Regional presets are shared with the settlement planner.
"""
from pathlib import Path
import json
import math
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))

from art.front_materials import C, RAMPS, h2
from art import front_materials as fm
from art import front_openings as op
from art import front_goods as fg
from art import front_props as shared_props
from art import front_parts as fp
from art import front_solid as so
from art.front_house import bevel
from art.front_eave import TONES
from art.front_kit import finish, consolidate
from art import front_classical_props as pr
from art.front_style import FIGURE, DOOR

STONE = RAMPS['travertine']
WOOD = RAMPS['oak']
VOID = (39, 30, 43, 255)
DEITIES = ('athena', 'isis', 'hadad')


def colour(name):
    return RAMPS[name] if name in RAMPS else op.PAINT[name]


def step(r, q):
    return r[max(0, min(7, q))]


# ------------------------------------------------------------------ walls and roofs

def blocks(u, v, course=10, block=22, seed=0):
    """How many steps below its face a stone wall is at (u, v): beds and
    joints one step down, some of them closed, the odd block a step darker."""
    row = v // course
    a = u + (row % 2) * (block // 2)
    if v % course == course - 1:
        return 1 if h2(a // block, row, seed + 3) < 0.8 else 0
    if a % block == 0:
        return 1
    return 1 if h2(a // block, row, seed) < 0.07 else 0


def masonry(c, x, y, w, h, r, course=10, block=22, seed=0, face=2):
    for yy in range(h):
        for xx in range(w):
            c.p(x + xx, y + yy, step(r, face + blocks(xx, yy, course, block, seed)))


def plaster(c, x, y, w, h, r, seed=0, patches=2, face=1):
    """A limed wall: one flat tone and two or three worn patches."""
    c.rect(x, y, w, h, r[face])
    for k in range(patches):
        px = x + 8 + h2(k, seed, 71) * (w - 16)
        py = y + 8 + (k + h2(k, seed, 72)) * (h - 16) / max(1, patches)
        fm.blob(c, px, py, 5, 2.5, r[face + 1], seed + k)


def deck(c, x, top, w, d, r, floor, merlons=None):
    """A flat roof seen from above behind its parapet. The near parapet's top
    is row `top`; the far one shows its inner face. Merlons: None, 'square'
    or 'stepped'. Returns the row of the far coping."""
    far = top - d
    c.rect(x, far, w, d, floor[2])
    for yy in range(far + 5, top - 4, 9):
        for xx in range(x + 6, x + w - 6):
            if h2(xx // 11, yy, 91) < 0.35:
                c.p(xx, yy, floor[3])
    c.rect(x, far, w, 7, r[4])
    c.rect(x + 3, far + 7, w - 6, 3, floor[4])
    c.rect(x + 3, far + 7, 3, d - 7, floor[4])
    for side, edge in ((x, x + 2), (x + w - 3, x + w - 3)):
        c.rect(side, far, 3, d, r[1])
        c.rect(edge, far + 3, 1, d - 3, r[3])
    c.rect(x, far, w, 2, r[1]); c.rect(x, far + 2, w, 1, r[3])
    if merlons:
        merlon_row(c, x, far, w, r, merlons)
    c.rect(x, top, w, 2, r[0]); c.rect(x, top + 2, w, 1, r[2])
    return far


def merlon_row(c, x, y, w, r, kind):
    n = max(3, round(w / 18))
    mw = 10
    for i in range(n):
        mx = x + round(i * (w - mw) / (n - 1))
        for k in range(8):
            inset = (3 if k < 3 else 1 if k < 5 else 0) if kind == 'stepped' else 0
            c.rect(mx + inset, y - 8 + k, mw - 2 * inset, 1, r[0 if k < 2 else 2])
            c.p(mx + mw - 1 - inset, y - 8 + k, r[4])
        if kind == 'stepped':
            c.rect(mx + 1, y - 5, 2, 1, r[0]); c.rect(mx + 7, y - 5, 2, 1, r[1])


def slope_tiles(c, cx, half, rake, depth, r):
    """A gabled roof running back from its front edge: calm pans, their lit
    ribs running down each slope to the side eaves. The right slope is a
    step darker."""
    for xx in range(cx - half, cx + half + 1):
        shade = int(xx > cx)
        u = abs(xx - cx)
        for w in range(depth):
            q = (3, 4, 3, 3, 3, 3, 3, 2, 2)[w % 9]
            if u % 17 == 16 and q == 3:
                q = 4
            c.p(xx, rake(xx) - w, step(r, q + shade))
    top = rake(cx) - depth
    for yy in range(top - 2, rake(cx) + 1):
        for k, q in enumerate((2, 1, 1, 2, 4)):
            c.p(cx - 2 + k, yy, r[q + ((yy - top) % 12 == 0)])


def eave_roof(c, x, eave, w, rise, r):
    """A low tiled roof with its ridge along the street."""
    for yy in range(rise):
        for xx in range(w):
            a, lap = xx % 11, (rise - yy) % 11 == 0
            c.p(x + xx, eave - rise + yy, r[((1, 2, 5)[a] if a < 3 else 3) + lap])
    c.rect(x, eave - rise, w, 2, r[4])
    c.rect(x, eave - rise - 5, w, 5, r[2])
    c.rect(x, eave - rise - 5, w, 1, r[0]); c.rect(x, eave - rise - 1, w, 1, r[5])
    for xx in range(x + 12, x + w - 4, 13):
        c.rect(xx, eave - rise - 4, 1, 3, r[4])
    c.rect(x, eave, w, 1, r[1]); c.rect(x, eave + 1, w, 1, r[4]); c.rect(x, eave + 2, w, 1, r[6])


def light(c, x, y, w, h, frame, kind):
    """A small window: `frame` ramp round a dark room, shut with boards,
    barred with upright slats, or open."""
    op.raised(c, x - 2, y - 2, w + 4, h + 4, frame, 2)
    op.raised(c, x - 4, y - 5, w + 8, 4, frame, 2)
    if kind == 'boards':
        op.boards(c, x, y, w, h)
    else:
        c.rect(x, y, w, h, VOID)
        if kind == 'slats':
            for xx in range(x + 2, x + w - 1, 4):
                c.rect(xx, y, 1, h, WOOD[3])
    op.reveal(c, x, y, w, h, 2)
    c.rect(x - 4, y + h + 1, w + 8, 1, frame[0]); c.rect(x - 4, y + h + 2, w + 8, 2, frame[3])
    op.cast(c, x - 3, y + h + 4, w + 6, 2, 0.75)


# ------------------------------------------------------------------ the street house

HOUSE_FLOORS = (58, 44, 42)


def insula(spec=None, info=None):
    """A narrow street house: an open shop and a street door, with rooms over
    them. `look` picks the region, and the seed the shop's trade."""
    s = {**dict(width=96, storeys=3, roof_depth=104, seed=21, look='greek'), **(spec or {})}
    n, w = s['storeys'], s['width']
    if n not in (1, 2, 3):
        raise ValueError('insula storeys must be 1, 2 or 3')
    look = s['look']
    s.setdefault('wall', 'whitewash' if look == 'egypt' else 'plaster-ochre')
    # The canvas is a fixed size the bake's footprints were measured from.
    base, x = round(s['roof_depth'] * so.K) + round((w + 16) * 0.29) + 60 + (n - 1) * 50 + 10, 17
    c = C(w + 35, base + 9)
    top = base - sum(HOUSE_FLOORS[:n])
    tops = [base - sum(HOUSE_FLOORS[:k + 1]) for k in range(n)]
    door_x = x + round(w * 0.74)
    paint, trades, frame = HOUSES[look]
    goods = trades[s['seed'] % len(trades)]
    goods = fg.SPECS.get(goods, goods) if isinstance(goods, str) else goods
    paint(c, x, top, base, w, tops, s)
    dw, dh = DOOR
    shop(c, x + 10, base, 37, 42, frame, goods)
    street_door(c, door_x, base, dw, dh, frame)
    return complete(c, info, x, w, base, door_x, dh, roof_depth=s['roof_depth'])


def shop(c, x, base, w, h, frame, goods):
    """An open shop: a dark room under a heavy lintel, a stone sill."""
    y = base - 2 - h
    op.raised(c, x - 3, y, w + 6, h, frame, 2)
    c.rect(x, y, w, h, VOID)
    fg.bay(c, x, y, w, h, goods)
    op.cast(c, x, y, w, 4, 0.55)
    op.raised(c, x - 6, y - 6, w + 12, 6, frame, 2)
    op.cast(c, x - 3, y, w + 6, 2, 0.7)
    c.rect(x - 4, base - 2, w + 8, 2, STONE[0]); c.rect(x - 4, base, w + 8, 2, STONE[3])


def street_door(c, cx, base, w, h, frame):
    """A boarded street door in a heavy frame, over a stone threshold."""
    x, y = cx - w // 2, base - h
    op.raised(c, x - 4, y - 2, w + 8, h + 2, frame, 2)
    for yy in range(y, base):
        for xx in range(w):
            c.p(x + xx, yy, WOOD[5 if xx % 6 == 5 else 3 if xx % 6 else 2])
    for yy in (y + 8, base - 12):
        c.rect(x, yy, w, 1, WOOD[2]); c.rect(x, yy + 1, w, 2, WOOD[4])
    op.reveal(c, x, y, w, h, 3)
    op.raised(c, x - 6, y - 7, w + 12, 6, frame, 2)
    op.cast(c, x - 4, y - 1, w + 8, 2, 0.7)
    c.rect(x - 5, base - 1, w + 10, 1, STONE[0]); c.rect(x - 5, base, w + 10, 2, STONE[3])


def house_greek(c, x, top, base, w, tops, s):
    """Mud brick, limed, on a socle of squared stone; a timber floor band; a
    low roof of pale tile; the third floor an open loggia."""
    r = RAMPS[s['wall']]
    plaster(c, x, top, w, base - top, r, s['seed'], len(tops))
    masonry(c, x, base - 15, w, 15, RAMPS['limestone'], 15, 24, s['seed'])
    c.rect(x - 1, base - 16, w + 2, 1, RAMPS['limestone'][0]); c.rect(x - 1, base - 15, w + 2, 1, RAMPS['limestone'][1])
    for k, y in enumerate(tops[1:], 1):
        floor = tops[k - 1]
        op.raised(c, x - 1, floor - 2, w + 2, 5, WOOD, 3)
        op.cast(c, x, floor + 3, w, 3, 0.7)
        if k == 2:
            loggia(c, x + 10, y + 11, w - 20, floor - y - 13)
        else:
            for i, wx in enumerate((x + 24, x + 71)):
                light(c, wx - 6, y + 14, 12, 16, WOOD, 'boards' if i else 'open')
    op.cast(c, x, top, w, 7, 0.6)
    eave_roof(c, x - 7, top, w + 14, 34, TONES['tegula-pale'])


def loggia(c, x, y, w, h):
    c.rect(x, y, w, h, VOID)
    c.rect(x, y + h - 14, w, 14, WOOD[6])
    op.raised(c, x - 4, y - 5, w + 8, 5, WOOD, 3)
    for px in (x - 2, x + w // 2 - 3, x + w - 4):
        op.raised(c, px, y, 6, h, WOOD, 3)
        op.raised(c, px - 2, y, 10, 3, WOOD, 3)
    for px in range(x + 5, x + w - 4, 6):
        if abs(px - x - w // 2) > 5:
            c.rect(px, y + h - 12, 2, 12, WOOD[3])
    op.raised(c, x - 4, y + h - 14, w + 8, 3, WOOD, 2)


def house_egypt(c, x, top, base, w, tops, s):
    """Whitewashed mud brick with leaning walls, the brick bare at the foot;
    small barred windows set high; a flat mud roof, with a wind catcher over
    the taller houses."""
    r, mud = RAMPS[s['wall']], RAMPS['adobe']
    ph = 7
    head = top - ph
    plaster(c, x, head, w, base - head, r, s['seed'], len(tops))
    for yy in range(base - 14, base):
        for xx in range(x, x + w):
            row, a = (base - yy) // 5, xx - x + ((base - yy) // 5 % 2) * 6
            c.p(xx, yy, mud[4 if a % 12 == 0 or (base - yy) % 5 == 4 else 3])
    for xx in range(x, x + w):
        c.p(xx, base - 15 - int(h2((xx - x) // 7, 5, 9) * 3), mud[2])
        for yy in range(base - 15 - int(h2((xx - x) // 7, 5, 9) * 3) + 1, base - 14):
            c.p(xx, yy, mud[3])
    for k, y in enumerate(tops[1:], 1):
        for i, wx in enumerate((x + 25, x + 71) if k == 1 else (x + 25, x + 48, x + 71)):
            light(c, wx - 5, y + 10, 10, 13, WOOD, 'slats')
    lean = lambda yy: round(3 * (base - yy) / (base - head))
    for yy in range(head, base):
        for k in range(lean(yy)):
            c.px[x + k, yy] = c.px[x + w - 1 - k, yy] = (0, 0, 0, 0)
    dx, dw = x + 3, w - 6
    c.rect(dx, head + 5, dw, 1, r[2])
    far = deck(c, dx, head, dw, 34, r, RAMPS['kahgel'])
    if len(tops) > 1:
        wind_catcher(c, dx + dw - 36, far + 22, r)
    hatch(c, dx + 14, far + 14)


def wind_catcher(c, x, by, r):
    """The malqaf of Theban tomb paintings: a sloping hood open to the wind."""
    for yy in range(by - 4, by + 3):
        c.rect(x + 22, yy, 6, 1, RAMPS['kahgel'][4])
    op.raised(c, x, by - 16, 22, 18, r, 2)
    c.rect(x + 3, by - 12, 16, 9, VOID)
    c.rect(x + 3, by - 12, 16, 2, r[5])
    c.rect(x - 1, by - 24, 24, 8, r[1]); c.rect(x - 1, by - 24, 24, 1, r[0]); c.rect(x - 1, by - 17, 24, 1, r[3])


def hatch(c, x, y):
    """The ladder's opening in a flat roof."""
    op.raised(c, x - 2, y - 2, 18, 13, WOOD, 3)
    c.rect(x, y, 14, 9, VOID)
    for xx in (x + 4, x + 9):
        c.rect(xx, y - 4, 1, 12, WOOD[2])
    for yy in range(y - 2, y + 8, 3):
        c.rect(x + 4, yy, 6, 1, WOOD[2])


def house_levant(c, x, top, base, w, tops, s):
    """Limed rubble with squared stone at the corners and foot, beam ends
    under a flat mud roof, and the roller that kept the mud tight."""
    r, q = RAMPS['kahgel'], RAMPS['sandstone']
    head = top - 7
    plaster(c, x, head, w, base - head, r, s['seed'], len(tops))
    for yy in range(head + 14, base - 12, 10):
        for side in (0, 1):
            k = 12 if ((yy - head) // 10 + side) % 2 else 8
            op.raised(c, x if not side else x + w - k, yy, k, 10, q, 2)
    masonry(c, x, base - 13, w, 13, q, 13, 22, s['seed'])
    c.rect(x, base - 14, w, 1, q[1])
    for k, y in enumerate(tops[1:], 1):
        c.rect(x, tops[k - 1], w, 1, q[1]); c.rect(x, tops[k - 1] + 1, w, 2, q[3])
        op.cast(c, x, tops[k - 1] + 3, w, 2, 0.75)
        for i, wx in enumerate((x + 28, x + 68)):
            light(c, wx - 5, y + 14, 10, 16, RAMPS['limestone'], 'slats' if (i + k) % 2 else 'boards')
    for xx in range(x + 7, x + w - 6, 12):
        op.raised(c, xx, top + 1, 5, 4, WOOD, 3)
        op.cast(c, xx, top + 5, 6, 3, 0.7)
    far = deck(c, x, head, w, 34, r, RAMPS['adobe'])
    hatch(c, x + 14, far + 14)
    by = far + 25
    c.rect(x + 54, by, 28, 2, RAMPS['adobe'][4])
    for k, a in enumerate((1, 0, 1, 2, 3, 4, 5)):
        c.rect(x + 52 + (k in (0, 6)), by - 7 + k, 28 - 2 * (k in (0, 6)), 1, RAMPS['limestone'][a])
    c.rect(x + 50, by - 4, 2, 2, WOOD[3]); c.rect(x + 80, by - 4, 2, 2, WOOD[3])


HOUSES = {
    'greek': (house_greek, ('wine shop', 'grain', 'draper'), WOOD),
    'egypt': (house_egypt, (dict(back='shelves', shelf='pots:jug', floor='sacks'), 'grain', 'draper'), WOOD),
    'levant': (house_levant, ('draper', 'wine shop', 'grain'), RAMPS['limestone']),
}


# ------------------------------------------------------------------ the tower

def turn(nx):
    """Steps a round wall falls as it turns from the light at the upper left."""
    return 1 if nx < -0.9 else 0 if nx < 0.3 else 1 if nx < 0.66 else 2 if nx < 0.9 else 3


def bow(R, nx):
    return round(R * so.K * math.sqrt(max(0, 1 - nx * nx)))


def drum(c, cx, by, R, z0, z1, paint, cast=0):
    """The wall of a cylinder between two heights. paint(u, z) gives a ramp
    and an index; u runs round the wall in pixels."""
    for dx in range(-R, R):
        nx = (dx + 0.5) / R
        u, t, foot = round(math.asin(nx) * R) + 200, turn(nx), by + bow(R, nx)
        for z in range(z0, z1):
            r, q = paint(u, z)
            c.p(cx + dx, foot - z, step(r, q + t))
        for k in range(cast):
            q = c.g(cx + dx, foot - z0 + 1 + k)
            if q[3]:
                op.cast(c, cx + dx, foot - z0 + 1 + k, 1, 1, 0.72)


def band(c, cx, by, R, z, r, rows=(3, 1, 0)):
    """A course standing out from a round wall, bottom row first."""
    drum(c, cx, by, R, z, z + len(rows), lambda u, zz: (r, rows[zz - z]), cast=3)


def tower_wall(texture, r, foot, H, seed):
    socle = 24
    patches = [(150 + h2(k, seed, 5) * 100, 40 + (k + h2(k, seed, 6)) * (H - 60) / 4) for k in range(4)]

    def paint(u, z):
        v = H - z
        if texture in ('ashlar', 'rubble'):
            return r, 1 + blocks(u, v, *((10, 22) if texture == 'ashlar' else (8, 15)), seed)
        if z < socle:
            return foot, 1 + blocks(u, socle - 1 - z, 12, 22, seed)
        if texture == 'boards':
            return r, 4 if u % 8 == 0 else 1 if u % 8 == 1 else 2
        if texture == 'kahgel':
            return r, 2 if h2(u // 4, z, 81) > 0.985 else 1
        worn = any(((u - px) / 6) ** 2 + ((z - pz) / 3) ** 2 < 1 - 0.3 * h2(u, z, 7) for px, pz in patches)
        return r, 2 if worn else 1
    return paint


def cone(c, cx, by, R, height, cover, r):
    """A conical roof. Ribs or slates close up toward the crown, so half of
    them stop short of it, as a roofer would lay them."""
    N = {'imbrex': 40, 'lead': 28, 'shingle': 56, 'slate': 44}[cover]
    course = {'imbrex': 12, 'lead': 99, 'shingle': 9, 'slate': 8}[cover]
    slope = math.hypot(height, R)
    base_q = 1 if cover in ('imbrex', 'lead') else 0
    for i in range(1600):
        # From the back of the cone round to the front, both sides at once.
        t = math.pi * (i / 1600) - math.pi / 2
        for side in (-1, 1):
            nx, ny = side * math.cos(t), math.sin(t)
            q0 = base_q + so.tone((nx * height / slope, ny * height / slope, R / slope), 0.12)
            a = (math.atan2(ny, nx) / math.tau + 0.25) % 1
            for k in range(round(R * 2)):
                rho = R - k / 2
                n = N if rho > R * 0.55 else N // 2 if rho > R * 0.25 else N // 4
                down = (R - rho) * slope / R
                row = int(down // course)
                f = (a * n + (row % 2) * 0.5 * (cover in ('slate', 'shingle'))) % 1
                px = f * math.tau * rho / n
                q = q0
                if cover in ('slate', 'shingle'):
                    if down % course < 1.2:
                        q += 2
                    elif px < 1 and abs(nx) < 0.93:
                        q += 1
                elif abs(nx) < 0.95 and px < 1.3:
                    q -= 1
                elif abs(nx) < 0.95 and px < 2.4:
                    q += 1
                elif down % course < 1 and row:
                    q += 1
                y = by - height * (1 - rho / R) + so.K * rho * ny
                c.p(min(cx + R - 1, cx + nx * rho), round(y), r[max(1, min(5, q))])
    for dx in range(-R, R):
        nx = (dx + 0.5) / R
        y = by + bow(R, nx)
        for k, q in enumerate((1, 4, 6)):
            c.p(cx + dx, y + k, step(r, q + min(1, turn(nx))))


def eave_shadow(c, cx, by, R):
    for dx in range(-R, R):
        y = by + bow(R + 8, dx / (R + 8))
        for k in range(6):
            q = c.g(cx + dx, y + k)
            if q[3]:
                op.cast(c, cx + dx, y + k, 1, 1, 0.62 if k < 4 else 0.8)


def round_deck(c, cx, top, R, r, floor, battlements):
    """The flat top of a round tower: a parapet seen from above, its far
    inner face, the deck with the ladder's hatch, and merlons if it was built
    for defence."""
    P, H = R + 2, 7
    rim, inner = top - H, P - 5
    drum(c, cx, top, P, -1, H, lambda u, z: (r, 3 if z < 1 else 1), cast=3)
    inside = lambda dx, dy, q: (dx / q) ** 2 + (dy / (q * so.K)) ** 2 <= 1
    for yy in range(-P, P):
        for dx in range(-P, P):
            if not inside(dx + 0.5, yy + 0.5, P):
                continue
            if not inside(dx + 0.5, yy + 0.5, inner):
                q = r[0] if yy > 0 or dx < 0 else r[1]
            elif not inside(dx + 0.5, yy - 5.5, inner):
                q = r[5 if dx < -inner * 0.4 else 4 if dx < inner * 0.5 else 3]
            else:
                q = floor[2] if inside(dx - 3.5, yy - 8.5, inner - 1) else floor[4]
            c.p(cx + dx, rim + yy, q)
    hatch(c, cx - 7, rim - 3)
    if not battlements:
        return
    n = 10
    for i in sorted(range(n), key=lambda i: math.sin(math.tau * (i + 0.5) / n)):
        a = math.tau * (i + 0.5) / n
        w = round(6 + 4 * abs(math.sin(a)))
        mx = round(cx + math.cos(a) * (P - 3)) - w // 2
        by = round(rim + math.sin(a) * (P - 3) * so.K) + 1
        t = turn(math.cos(a)) if math.sin(a) > 0 else 2
        c.rect(mx, by - 6, w, 7, step(r, 1 + t))
        c.rect(mx + w - 1, by - 6, 1, 7, step(r, 3 + t))
        c.rect(mx, by - 9, w, 3, r[0]); c.rect(mx, by - 6, w, 1, step(r, 2 + t))


def rounded_opening(c, cx, top, w, h, r=STONE):
    x = cx - w // 2
    spring = fp.surround(c, x, top, w, h, 'round', r, depth=3)
    for yy in range(top, top + h):
        for xx in range(x, x + w):
            if fp.rounded(xx, yy, x, spring, w):
                c.p(xx, yy, VOID)
    fp.sill(c, x, w, top + h, r)


def tower_opening(c, cx, top, kind, dress, seed=0):
    if kind == 'none':
        return
    if kind == 'round':
        rounded_opening(c, cx, top, 8, 15, dress)
    elif kind == 'slit':
        fp.surround(c, cx - 2, top, 4, 18, 'square', dress, 2)
        c.rect(cx - 2, top, 4, 18, VOID)
    elif kind == 'shuttered':
        light(c, cx - 5, top + 2, 10, 15, dress, 'slats')
    else:
        fp.window(c, kind, cx, top, 10, 20, dress, seed=seed, glass='clear')


def tower_door(c, cx, base, spec, dress):
    w, h = 24, 44
    shape = spec['door_shape']
    y = base - h - 3
    x = cx - w // 2
    spring = fp.surround(c, x, y - 6, w, h + 7, shape, dress, 4)
    wood = RAMPS[spec['wood']]
    inside = lambda xx, yy: xx >= x and yy >= y - 6 and fp.SHAPES[shape](xx, yy, x, spring, w)
    for yy in range(y - 6, base - 3):
        for xx in range(x, x + w):
            if not inside(xx, yy):
                continue
            a = xx - x
            q = 5 if a % 6 == 5 or a == 12 else 2 if a % 6 == 0 else 3
            for hy in (y + 8, base - 16):
                if yy == hy:
                    q = 2
                elif yy in (hy + 1, hy + 2):
                    q = 4
            if not inside(xx - 3, yy - 1) or not inside(xx, yy - 4):
                q = min(7, q + 2)
            c.p(xx, yy, wood[q])
            if spec['door'] == 'studded' and a % 6 == 2 and yy in (y + 9, base - 15):
                c.p(xx, yy, pr.BRONZE[1])
    so.ellipse(c, cx + 3, y + 26, 1.5, 1.5, pr.BRONZE[2])
    fp.sill(c, x, w, base - 2, dress)


def banner(c, cx, top, w, h, cloth, trim):
    """A plain cloth on a rod, hemmed in gold."""
    gold = pr.BRONZE if trim == 'bronze' else colour(trim)
    fabric = colour(cloth)
    x = cx - w // 2
    c.rect(x, top, w, h, fabric[3])
    for xx in range(x + 4, x + w - 2, 6):
        c.rect(xx, top + 2, 1, h - 7, fabric[4])
    c.rect(x, top + h - 5, w, 2, gold[1]); c.rect(x, top + h - 3, w, 1, gold[3])
    c.rect(x + w - 1, top, 1, h, fabric[5])
    op.cast(c, x + 1, top + h, w, 2, 0.75)
    c.rect(x - 2, top - 2, w + 4, 1, gold[1]); c.rect(x - 2, top - 1, w + 4, 1, gold[4])


def tower(spec=None, info=None):
    s = {**dict(width=84, storeys=3, roof_depth=96, wall='render', roof='tegula',
                seed=8, shape='round', banner=True, cloth='pompeian-red', trim='bronze',
                wall_texture='render', dress='travertine', base_stone='travertine', roof_form='cone',
                cover='imbrex', door='studded', door_shape='round', wood='oak', window='round', turret=False), **(spec or {})}
    if s['shape'] == 'square':
        return square_tower(s, info)
    n, w = s['storeys'], s['width']
    if n not in (1, 2, 3):
        raise ValueError('tower storeys must be 1, 2 or 3')
    R, H = w // 2, 60 + (n - 1) * 50
    roof_h, roof_R = round(R * 0.9), R + 8
    top = roof_h + round(roof_R * so.K) + 12
    by = top + H
    base = by + round(R * so.K) + 3
    c = C(w + (60 if s['turret'] else 40), base + 10)
    cx = c.w // 2
    wall, dress, foot, cover = (RAMPS[s[k]] for k in ('wall', 'dress', 'base_stone', 'roof'))
    drum(c, cx, by, R, 0, H, tower_wall(s['wall_texture'], wall, foot, H, s['seed']))
    if s['wall_texture'] not in ('ashlar', 'rubble'):
        band(c, cx, by, R + 1, 23, foot)
    band(c, cx, by, R + 2, 0, foot, (4, 2, 2, 1, 0))
    if n > 1:
        band(c, cx, by, R + 1, H - 46, dress)
        for dx in (-22, 0, 22):
            tower_opening(c, cx + dx, top + bow(R, dx / R) + 14, s['window'], dress, s['seed'])
    if n == 3 and s['banner']:
        banner(c, cx, base - 114, 20, 44, s['cloth'], s['trim'])
    tower_door(c, cx, base, s, dress)
    if s['roof_form'] in ('flat', 'battlement'):
        coping = dress if s['wall_texture'] != 'ashlar' else wall
        round_deck(c, cx, top, R, coping, RAMPS['kahgel' if s['roof_form'] == 'flat' else 'limestone'],
                   s['roof_form'] == 'battlement')
    elif s['roof_form'] == 'dome':
        round_deck(c, cx, top, R, wall, wall, False)
        shell(c, cx, top - 6, R - 6, cover)
    else:
        eave_shadow(c, cx, top, R)
        cone(c, cx, top, roof_R, roof_h, s['cover'], cover)
        so.lathe(c, cx, top, [(roof_h - 3, 4), (roof_h + 1, 3), (roof_h + 5, 1)], cover)
    if s['turret'] and n > 1:
        tx, ty = cx + R - 3, top + 44
        so.lathe(c, tx, ty, [(-12, 1), (-4, 6), (0, 10), (3, 10), (3, 9), (32, 9)], dress)
        tower_opening(c, tx, ty - 21, 'slit', dress)
        cone(c, tx, ty - 32, 12, 18, s['cover'], cover)
    return complete(c, info, cx - R - 2, w + 4, base + 1, cx, 44, roof_depth=s['roof_depth'],
                    door_base=base - 3, door_width=24)


def shell(c, cx, by, R, r):
    """A brick dome a little pointed, its courses bowed round it."""
    n = 14
    prof = [(R * 1.05 * i / n, R * math.cos(i / n * math.pi / 2) ** 0.85) for i in range(n + 1)]
    so.lathe(c, cx, by, prof, r, courses=7, bias=-0.12)


def square_tower(s, info=None):
    n, w = s['storeys'], s['width']
    if n not in (1, 2, 3):
        raise ValueError('tower storeys must be 1, 2 or 3')
    # The canvas is a fixed size the bake's footprints were measured from.
    top = round(s['roof_depth'] * so.K) + round((w + 20) * 0.29) + 10
    base, x = top + 60 + (n - 1) * 50, 20
    c = C(w + 41, base + 9)
    r, dress = RAMPS[s['wall']], RAMPS[s['dress']]
    plaster(c, x, top, w, base - top, r, s['seed'], n, face=2)
    # The lifts of a rammed-earth wall, with the holes its shuttering left.
    for yy in range(base - 34, top + 14, -22):
        for xx in range(x, x + w):
            if h2(xx // 9, yy, 21) < 0.75:
                c.p(xx, yy, r[3])
        for xx in range(x + 10, x + w - 6, 18):
            c.rect(xx, yy + 5, 2, 2, r[4])
    c.rect(x + w - 3, top, 3, base - top, r[3])
    masonry(c, x - 3, base - 12, w + 6, 12, dress, 12, 20, s['seed'])
    c.rect(x - 4, base - 14, w + 8, 1, dress[0]); c.rect(x - 4, base - 13, w + 8, 1, dress[2])
    for floor in range(1, n):
        yy = base - 60 - (floor - 1) * 50
        c.rect(x - 1, yy, w + 2, 1, r[1]); c.rect(x - 1, yy + 1, w + 2, 2, r[3])
        op.cast(c, x, yy + 3, w, 2, 0.75)
        for wx in ((x + w // 2,) if floor < n - 1 else (x + 20, x + w - 20)):
            tower_opening(c, wx, yy - 36, s['window'], dress, s['seed'])
    tower_door(c, x + w // 2, base, s, dress)
    c.rect(x, top + 8, w, 1, r[1]); c.rect(x, top + 9, w, 1, r[4])
    far = deck(c, x - 2, top, w + 4, 36, r, RAMPS['kahgel'], 'stepped')
    hatch(c, x + w // 2 - 7, far + 15)
    merlon_row(c, x - 2, top, w + 4, r, 'stepped')
    return complete(c, info, x - 5, w + 10, base, x + w // 2, DOOR[1], roof_depth=s['roof_depth'],
                    door_base=base - 3, door_width=24)


def sculpture(c, cx, by, deity='athena', material='marble'):
    from art.city_kit import C as FigureCanvas
    from art.props_b.monuments import standing
    if deity not in DEITIES:
        raise ValueError(f'unknown sculpture {deity}')
    r = pr.BRONZE if material == 'bronze' else RAMPS[material]
    layer = FigureCanvas(c.w, c.h)
    palette = ['#%02x%02x%02x' % q[:3] for q in reversed(r[:7])]
    standing(layer, cx, by, 0.46, palette, pose='raise' if deity == 'hadad' else 'chest', robe=True)
    c.im.alpha_composite(layer.im)
    c.px = c.im.load()
    head = by - 44
    if deity == 'athena':
        so.ellipse(c, cx, head - 1, 4, 2, r[2])
        pr.line(c, cx - 2, head - 4, cx + 2, head - 6, r[1])
        c.rect(cx + 2, head - 6, 2, 5, r[4])
        pr.line(c, cx - 11, head - 5, cx - 11, by - 1, r[3])
        c.p(cx - 11, head - 7, r[1]); c.p(cx - 12, head - 6, r[2])
        so.ellipse(c, cx + 7, by - 13, 6, 9, r[4])
        so.ellipse(c, cx + 6.5, by - 14, 4.5, 7, r[2])
        so.ellipse(c, cx + 7, by - 13, 2, 3, r[1])
    elif deity == 'isis':
        so.ellipse(c, cx, head - 5, 3, 3, r[2])
        for side in (-1, 1):
            pr.line(c, cx + side * 4, head - 1, cx + side * 5, head - 6, r[3])
            pr.line(c, cx + side * 5, head - 6, cx + side * 2, head - 10, r[1 if side < 0 else 4])
        pr.line(c, cx - 7, head + 22, cx - 9, head + 9, r[3])
        so.ellipse(c, cx - 9, head + 7, 2.5, 3.5, r[3])
        so.ellipse(c, cx - 9, head + 7, 1.2, 2.2, VOID)
    else:
        for yy in range(8):
            half = 1 + yy // 3
            c.rect(cx - half, head - 7 + yy, half * 2 + 1, 1, r[2 if yy % 3 else 4])
        pr.line(c, cx + 12, head - 10, cx + 12, head + 2, r[3])
        c.rect(cx + 10, head - 13, 5, 6, r[3])
        pr.line(c, cx - 9, head + 15, cx - 9, by - 2, r[3])
        for dy in (12, 16, 20):
            pr.line(c, cx - 10, head + dy, cx - 7, head + dy - 2, r[1])


def lotus_column(c, cx, top, base, r, paint):
    """An Egyptian column: a plain shaft on a disc, bound under a flaring
    capital of painted leaves."""
    so.lathe(c, cx, base - 3, [(0, 8), (2, 8)], r)
    for yy in range(top + 14, base - 3):
        for i, q in enumerate((2, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5)):
            c.p(cx - 6 + i, yy, r[q])
    for yy in range(top + 14, top + 20, 2):
        c.rect(cx - 6, yy, 12, 1, paint[3])
    for k in range(14):
        half = round(6 + 4 * (1 - k / 13) ** 1.6)
        for xx in range(-half, half):
            q = 1 if xx < -half * 0.4 else 2 if xx < half * 0.4 else 4
            c.p(cx + xx, top + k, r[q])
        if 3 < k < 12:
            for leaf in (-1, 0, 1):
                c.rect(cx + round(leaf * half * 0.62) - 1, top + k, 2, 1, paint[3 if leaf < 1 else 4])
    c.rect(cx - 6, top - 2, 12, 3, r[1]); c.rect(cx - 6, top, 12, 1, r[4])


def cavetto(c, x, y, w, r, paint):
    """The hollow Egyptian cornice over its roll, painted in upright leaves."""
    for k in range(12):
        out = round(4 * (1 - k / 11) ** 2)
        c.rect(x - out, y + k, w + 2 * out, 1, r[0 if k == 0 else 1 if k < 3 else 2 if k < 7 else 3 if k < 10 else 4])
    for xx in range(x + 2, x + w - 3, 8):
        c.rect(xx, y + 3, 4, 7, paint[3]); c.rect(xx + 3, y + 3, 1, 7, paint[4])
    c.rect(x - 1, y + 12, w + 2, 1, r[1]); c.rect(x - 1, y + 13, w + 2, 2, r[2]); c.rect(x - 1, y + 15, w + 2, 1, r[5])
    op.cast(c, x, y + 16, w, 3, 0.7)


def winged_disc(c, cx, y, gold, paint):
    for side in (-1, 1):
        for i in range(4, 24):
            c.rect(cx + side * i, y - 2 + i // 9, 1, max(2, 6 - i // 5), paint[3 if i % 4 else 2] if i > 7 else gold[2])
    so.ellipse(c, cx, y, 4, 4, gold[2]); so.ellipse(c, cx - 1, y - 1, 2, 2, gold[1])


def pediment(c, cx, half, eave, r, field, tile, depth):
    """A gable front, its raking cornice in stone round a painted field, with
    the tiled roof running back from it."""
    rake = lambda xx: eave - round((half - abs(xx - cx)) * 0.4)
    slope_tiles(c, cx, half, rake, depth, tile)
    for xx in range(cx - half, cx + half + 1):
        y, side = rake(xx), int(xx > cx)
        for yy in range(y + 6, eave + 1):
            c.p(xx, yy, field[4 if yy < y + 9 else 3])
        for k, q in enumerate((0, 1, 1, 2, 2, 4)):
            if y + k <= eave + 2:
                c.p(xx, y + k, r[q + side * (q > 0)])
    y = eave - round(half * 0.4) + 19
    so.ellipse(c, cx, y, 6, 6, r[4]); so.ellipse(c, cx - 0.5, y - 0.5, 5, 5, r[1])
    so.ellipse(c, cx, y, 3, 3, r[3]); so.ellipse(c, cx - 0.5, y - 0.5, 1.5, 1.5, r[0])


def hip_roof(c, x, eave, w, rise, r):
    """The street roof with its two ends sloped back, their hips capped."""
    layer = C(c.w, c.h)
    eave_roof(layer, x, eave, w, rise, r)
    for yy in range(eave - rise - 5, eave + 3):
        cut = max(0, min(rise, eave - yy)) // 2
        for xx in range(x + cut, x + w - cut):
            k = min(xx - x - cut, x + w - 1 - cut - xx)
            left = xx < x + w // 2
            c.p(xx, yy, layer.g(xx, yy) if k > 2 or yy > eave else r[(2, 1, 4)[k] if left else (5, 2, 4)[k]])


def shrine(spec=None, info=None):
    """A small temple open at the front: the image stands in its dark room
    between the inner columns. The stone, order and roof name the cult:
    a pedimented Greek or Roman front, an Egyptian kiosk with screen walls,
    a Syrian porch under stepped battlements."""
    s = {**dict(width=144, roof_depth=100, deity='athena', stone='travertine', sculpture='marble',
                order='ionic', roof='tegula', seed=9, plants=True, roof_form='gable',
                cloth='pompeian-red', trim='bronze', accent='pompeian-red',
                wall='render', banners=True), **(spec or {})}
    w, x = s['width'], 26
    r, accent, wall = RAMPS[s['stone']], colour(s['accent']), RAMPS[s['wall']]
    # The canvas is a fixed size the bake's footprints were measured from.
    eave = round((w - 20) * 0.29) + round(s['roof_depth'] * so.K) + 15
    col_top, floor = eave + 17, eave + 94
    base = floor + 22
    c = C(w + 53, base + 11)
    cx, x1 = x + w // 2, x + w
    egypt, doric = s['deity'] == 'isis', s['order'] == 'doric'
    if s['plants']:
        for side, px in ((-1, x - 11), (1, x1 + 11)):
            if egypt:
                so.lathe(c, px, base - 24, [(0, 2), (18, 2)], shared_props.BARK, courses=3)
                shared_props.tree(c, px, base - 40, 'palm', size=0.72)
            else:
                shared_props.tree(c, px, base - 12, 'cypress', size=1.15)
            precinct_wall(c, x - 21 if side < 0 else x1 - 2, base, 23, r, s['seed'])

    # The front wall in the shade of the porch, then the open room.
    c.rect(x + 4, eave, w - 8, floor - eave, wall[2])
    masonry(c, x + 4, floor - 22, w - 8, 22, r, 11, 22, s['seed'], face=3)
    c.rect(x + 4, floor - 38, w - 8, 15, accent[4]); c.rect(x + 4, floor - 39, w - 8, 1, accent[2])
    c.rect(x + 4, floor - 23, w - 8, 1, r[1])
    c.rect(x + 4, col_top, w - 8, 6, wall[4]); c.rect(x + 4, col_top + 6, w - 8, 3, wall[3])
    half = 27
    c.rect(cx - half - 4, col_top + 4, half * 2 + 8, floor - col_top - 4, r[2])
    c.rect(cx - half, col_top + 8, half * 2, floor - col_top - 8, accent[6])
    c.rect(cx - half, col_top + 8, half * 2, 6, accent[7]); c.rect(cx - half, col_top + 8, 4, floor - col_top - 8, accent[7])
    c.rect(cx - half, floor - 12, half * 2, 12, r[5]); c.rect(cx - half, floor - 12, half * 2, 1, r[6])
    inner, outer = half + 8, w // 2 - 12
    if s['banners']:
        for side in (-1, 1):
            banner(c, cx + side * (inner + outer) // 2, col_top + 12, 10 if w < 160 else 14, 46, s['cloth'], s['trim'])

    steps(c, cx, floor, base, w, r, s['seed'], doric)
    so.box(c, cx - 12, floor - 1, 24, 13, 10, r)
    c.rect(cx - 13, floor - 15, 26, 1, r[0]); c.rect(cx - 13, floor - 14, 26, 2, r[2])
    sculpture(c, cx, floor - 17, s['deity'], s['sculpture'])
    for side in (-1, 1):
        pr.lamp(c, cx + side * 20, floor + 1)
        for off in (inner, outer):
            if egypt:
                lotus_column(c, cx + side * off, col_top, floor + 1, r, accent)
            else:
                fp.column(c, cx + side * off, col_top, floor + 1, r, 12, s['order'])
    if egypt:
        for side in (-1, 1):
            sx, sw = (cx - outer + 6, outer - inner - 12) if side < 0 else (cx + inner + 6, outer - inner - 12)
            masonry(c, sx, floor - 36, sw, 37, r, 12, 40, s['seed'], face=2)
            c.rect(sx, floor - 40, sw, 4, r[1]); c.rect(sx, floor - 40, sw, 1, r[0]); c.rect(sx, floor - 36, sw, 1, r[4])

    if egypt:
        dx, dw = x - 1, w + 2
        deck(c, dx - 3, eave - 2, dw + 6, 34, r, r)
        cavetto(c, dx, eave, dw, r, accent)
        c.rect(dx, eave + 16, dw, 4, r[2]); c.rect(dx, eave + 19, dw, 1, r[4])
        c.rect(cx - 28, eave + 1, 56, 10, r[2]); winged_disc(c, cx, eave + 5, pr.BRONZE, accent)
    else:
        entablature(c, x - 1, eave, w + 2, r, accent, doric)
        if s['roof_form'] == 'gable':
            pediment(c, cx, w // 2 + 5, eave - 1, r, accent, RAMPS[s['roof']], 36)
        else:
            hip_roof(c, x + 1, eave - 9, w - 2, 35, RAMPS[s['roof']])
            c.rect(x - 1, eave - 8, w + 2, 8, r[2])
            c.rect(x - 1, eave - 8, w + 2, 1, r[0]); c.rect(x - 1, eave - 1, w + 2, 1, r[3])
            merlon_row(c, x - 1, eave - 8, w + 2, r, 'stepped')
    return complete(c, info, x - 22 if s['plants'] else x - 3,
                    w + 44 if s['plants'] else w + 6, base + 1, cx, 56, roof_depth=s['roof_depth'], doorless=True)


def precinct_wall(c, x, base, w, r, seed):
    """A length of the low wall round the sacred ground."""
    masonry(c, x, base - 22, w, 22, r, 11, 18, seed, face=3)
    c.rect(x - 1, base - 26, w + 2, 3, r[1]); c.rect(x - 1, base - 23, w + 2, 2, r[3])
    op.cast(c, x, base - 21, w, 3, 0.72)
    c.rect(x, base - 3, w, 3, r[4])


def entablature(c, x, y, w, r, accent, doric):
    c.rect(x, y, w, 17, r[2])
    for k, q in enumerate((0, 1, 2, 4)):
        c.rect(x - 3 + k // 2, y + k, w + 6 - k // 2 * 2, 1, r[q])
    op.cast(c, x, y + 4, w, 2, 0.75)
    if doric:
        n = round(w / 18)
        for i in range(n + 1):
            tx = x + 1 + round(i * (w - 10) / n)
            for k, q in enumerate((2, 4, 3, 4, 3, 4, 3, 5)):
                c.rect(tx + k, y + 6, 1, 7, accent[q])
    else:
        c.rect(x, y + 7, w, 4, accent[3]); c.rect(x, y + 7, w, 1, accent[4])
    c.rect(x, y + 13, w, 1, r[0]); c.rect(x, y + 14, w, 2, r[2]); c.rect(x, y + 16, w, 1, r[4])


def steps(c, cx, floor, base, w, r, seed, doric):
    if doric:
        for i in range(3):
            half = w // 2 - 3 + i * 3
            y0, y1 = floor + i * 22 // 3, floor + (i + 1) * 22 // 3
            c.rect(cx - half, y0, half * 2, 3, r[0 if i < 1 else 1]); c.rect(cx - half, y0 + 3, half * 2, y1 - y0 - 3, r[3])
            c.rect(cx - half, y1 - 1, half * 2, 1, r[4])
        return
    half = w // 2
    masonry(c, cx - half, floor, half * 2, base - floor, r, 11, 22, seed)
    c.rect(cx - half - 2, floor, half * 2 + 4, 2, r[0]); c.rect(cx - half - 2, floor + 2, half * 2 + 4, 1, r[3])
    c.rect(cx - half - 2, base - 3, half * 2 + 4, 1, r[1]); c.rect(cx - half - 2, base - 2, half * 2 + 4, 2, r[3])
    sw = 38
    for i in range(4):
        y0 = floor + 2 + i * 5
        c.rect(cx - sw, y0, sw * 2, 3, r[1]); c.rect(cx - sw, y0, sw * 2, 1, r[0]); c.rect(cx - sw, y0 + 3, sw * 2, 2, r[4])
    for side in (cx - sw - 8, cx + sw):
        op.raised(c, side, floor + 3, 8, base - floor - 3, r, 2)
        c.rect(side - 1, floor, 10, 4, r[0]); c.rect(side - 1, floor + 4, 10, 1, r[4])


def complete(c, info, x, w, base, door_x, door_h, **extra):
    finish(c)
    consolidate(c, rare=5, reach=35)
    # Shadows laid over dark rooms and leaves bottom out at black.
    for yy in range(c.h):
        for xx in range(c.w):
            q = c.px[xx, yy]
            if q[3] and max(q[:3]) < 24:
                c.px[xx, yy] = VOID
    if info is not None:
        info.update(x0=x, W=w, base=base, door_x=door_x, door_h=door_h, **extra)
    return c.im


def cached(builder):
    images = {}

    def paint(spec=None, info=None):
        key = json.dumps(spec or {}, sort_keys=True)
        if key not in images:
            metadata = {}
            images[key] = builder(spec, metadata), metadata
        im, metadata = images[key]
        if info is not None:
            info.update(metadata)
        return im
    paint.images, paint.builder = images, builder
    return paint


BUILDERS = {name: cached(builder) for name, builder in
            [('classical-insula', insula), ('classical-tower', tower), ('classical-shrine', shrine)]}


def _paint_one(job):
    kind, spec = job
    metadata = {}
    return BUILDERS[kind].builder(spec, metadata), metadata


def prime(jobs):
    """Paint these (kind, spec) pairs across the cores into the builders'
    caches: the towers and shrines are the slowest sprites in the bake."""
    import multiprocessing as mp
    import os
    todo = list({(k, json.dumps(sp or {}, sort_keys=True)): (k, sp) for k, sp in jobs
                 if json.dumps(sp or {}, sort_keys=True) not in BUILDERS[k].images}.values())
    n = int(os.environ.get('UHS_BAKE_JOBS') or os.cpu_count() or 1)
    if n < 2 or len(todo) < 2:
        return
    with mp.get_context('fork').Pool(min(n, len(todo))) as pool:
        for (kind, spec), done in zip(todo, pool.map(_paint_one, todo)):
            BUILDERS[kind].images[json.dumps(spec or {}, sort_keys=True)] = done


def game_specs(styles):
    """Every (kind, spec) game_recipes paints, in its order."""
    for look, parts in styles.items():
        for n in (1, 2, 3):
            yield 'classical-tower', dict(parts['tower'], storeys=n, seed=31 + n)
        if 'shrine' in parts and look != 'roman':
            for i, n in enumerate((2, 2, 3, 1, 1)):
                yield 'classical-insula', dict(storeys=n, seed=18 + i, look=look)
            for scale, width in (('small', 144), ('medium', 160), ('large', 184)):
                yield 'classical-shrine', dict(parts['shrine'], width=width, seed=41, plants=scale != 'large')


def game_recipes(recipes):
    styles = json.loads((ROOT / 'src/content/graphics/mediterranean-buildings.json').read_text())['styles']
    house = recipes['house-roman-ob-0']
    temple = recipes['religious-mesopotamian-temple-small-0']
    prime(game_specs(styles))
    for look, parts in styles.items():
        for n in (1, 2, 3):
            spec = dict(parts['tower'], storeys=n, seed=31 + n)
            info = {}
            im = BUILDERS['classical-tower'](spec, info)
            fw, fh = math.ceil(info['W'] / 16), math.ceil(info['roof_depth'] / 16)
            recipes[f'house-watchtower-{look}-{n}'] = {
                **{k: v for k, v in house.items() if k not in ('shadowFrame', 'frontAncient', 'roofVoid')},
                'label': 'Storehouse' if n == 1 else 'Watchtower', 'family': 'watchtower',
                'description': 'A round or square storehouse.' if n == 1 else 'A watchtower beside the town gate, with a stair to its upper lookout.',
                'front': True, 'frontClassical': True, 'frontAncient': ('classical-tower', spec),
                'footprint': [fw, fh], 'entrance': [fw // 2, fh], 'height': im.height,
                'roof': 'flat' if spec.get('roof_form') == 'battlement' else 'gable'}
        # A Roman town's street houses are front_roman's own insulae and shop rows.
        if 'shrine' in parts and look != 'roman':
            for i, (form, n) in enumerate(((None, 2), ('row', 2), ('tall', 3), ('shop', 1), ('cottage', 1))):
                spec = dict(storeys=n, seed=18 + i, look=look)
                info = {}
                im = BUILDERS['classical-insula'](spec, info)
                fw, fh = math.ceil(info['W'] / 16), math.ceil(info['roof_depth'] / 16)
                name = f'house-classical-insula-{look}-0' + (f'-urban-{form}' if form else '')
                recipes[name] = {
                    **{k: v for k, v in house.items() if k not in ('shadowFrame', 'frontAncient', 'roofVoid')},
                    'label': 'Insula', 'description': 'A narrow street-front house, with rented rooms above a shop.',
                    'front': True, 'frontClassical': True, 'frontAncient': ('classical-insula', spec),
                    'footprint': [fw, fh], 'entrance': [(info['door_x'] - info['x0']) // 16, fh],
                    'height': im.height, 'roof': 'gable' if look == 'greek' else 'flat'}
        if 'shrine' not in parts:
            continue
        for scale, width in (('small', 144), ('medium', 160), ('large', 184)):
            spec = dict(parts['shrine'], width=width, seed=41, plants=scale != 'large')
            info = {}
            im = BUILDERS['classical-shrine'](spec, info)
            fw, fh = math.ceil(info['W'] / 16), math.ceil(info['roof_depth'] / 16)
            recipes[f'religious-mediterranean-shrine-{scale}-{look}'] = {
                **{k: v for k, v in temple.items() if k not in ('shadowFrame', 'sacredVoxel', 'style', 'roofVoid')},
                'label': 'Shrine', 'description': 'A small cult shrine: the sacred image under its porch, lamps and offerings before it.',
                'family': 'mediterranean-shrine', 'recipe': 'mediterranean-shrine', 'religious': True,
                'front': True, 'frontClassical': True, 'frontAncient': ('classical-shrine', spec),
                'footprint': [fw, fh], 'entrance': [fw // 2, fh], 'height': im.height,
                'roof': 'flat' if spec.get('roof_form') == 'flat' else 'gable'}


def candidate_recipes(template):
    recipes = {}
    for name, label, kind, spec in studies():
        info = {}
        im = BUILDERS[kind](spec, info)
        fw = math.ceil(info['W'] / 16)
        fh = math.ceil(info['roof_depth'] / 16)
        recipes[f'classical-{name}'] = {
            **{k: v for k, v in template.items() if k not in ('shadowFrame', 'sacredVoxel', 'frontHouse', 'frontCivic')},
            'label': label, 'family': kind, 'candidate': True, 'front': True,
            'roof': 'gable', 'roofMaterial': 'tile', 'wall': 'lime-plaster',
            'footprint': [fw, fh], 'entrance': [min(fw - 1, (info['door_x'] - info['x0']) // 16), fh], 'height': im.height,
            'frontAncient': (kind, spec)}
    return recipes


def studies():
    for n, deity in zip((3, 2, 1), DEITIES):
        yield f'insula-{n}', f'Insula / {n} storeys', 'classical-insula', dict(storeys=n, seed=21)
        yield f'tower-{n}', f'Watchtower / {n} storeys', 'classical-tower', dict(storeys=n, seed=8)
        sculpture_material = {'athena': 'marble', 'isis': 'granite', 'hadad': 'bronze'}[deity]
        yield f'shrine-{deity}', f'Shrine / {deity.title()}', 'classical-shrine', dict(deity=deity, sculpture=sculpture_material)


def regional_studies():
    styles = json.loads((ROOT / 'src/content/graphics/mediterranean-buildings.json').read_text())['styles']
    for name, parts in styles.items():
        for n in (3, 1):
            yield f'{name}-tower-{n}', f'{name.title()} / {n} storeys', 'classical-tower', dict(parts['tower'], storeys=n)
        if 'shrine' in parts:
            yield f'{name}-shrine', f'{name.title()} shrine', 'classical-shrine', parts['shrine']


def make(out):
    from art.front_review import sheet
    from art.front_audit import image_faults
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    items, records, faults = [], {}, []
    for name, label, kind, spec in studies():
        info = {}
        im = BUILDERS[kind](spec, info)
        im.save(out / f'{name}.png')
        items.append((label, im))
        records[name] = {'builder': kind, 'spec': spec, 'size': im.size, 'entrance': info}
        faults.extend(image_faults(name, im))
    sheet(items, out / 'buildings-contact-sheet.png', masters=False, columns=3)
    sheet([items[0], items[1], items[2]], out / 'gold-master-comparison.png')
    props = []
    for name in pr.PROPS:
        im = pr.sprite(name)
        im.save(out / f'prop-{name}.png')
        props.append((name.replace('-', ' ').title(), im))
        faults.extend(image_faults(name, im))
    sheet(props, out / 'props-contact-sheet.png', zoom=4, masters=False, columns=4)
    variants, by_name = [], {}
    for name, label, kind, spec in regional_studies():
        info = {}
        im = BUILDERS[kind](spec, info)
        im.save(out / f'{name}.png')
        variants.append((label, im))
        by_name[name] = (label, im)
        faults.extend(image_faults(name, im))
        records[name] = {'builder': kind, 'spec': spec, 'size': im.size, 'entrance': info}
    sheet(variants, out / 'procedural-variants.png', masters=False, columns=4)
    names = ['roman-tower-3', 'anatolia-tower-3', 'maghreb-tower-3', 'western-tower-3',
             'roman-tower-1', 'iran-tower-1', 'timber-tower-1', 'greek-tower-1',
             'roman-shrine', 'egypt-shrine', 'levant-shrine', 'greek-shrine']
    sheet([by_name[n] for n in names], out / 'game-variants-contact-sheet.png', zoom=2, masters=False, columns=4)
    (out / 'sprites.json').write_text(json.dumps({'figureHeight': FIGURE, 'buildings': records,
                                                'props': list(pr.PROPS)}, indent=2) + '\n')
    if faults:
        raise RuntimeError('\n'.join(faults))
    print(f'classical art: {len(records)} building studies, 12 props; pixel audit clean')


if __name__ == '__main__':
    make(sys.argv[1] if len(sys.argv) > 1 else 'artifacts/classical-native')
