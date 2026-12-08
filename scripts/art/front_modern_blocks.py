"""Front-on painters for the adopted legacy modern-* blocks, works, stations,
civic halls, panel blocks, curtain-wall towers and Meiji/Taisho machiya.

    .venv/bin/python scripts/art/front_modern_blocks.py artifacts/modern-blocks.png

Every building uses the front-on house convention (walls square on, roofs seen
from above at moderate depth, scaled to the 37px adult) and is adopted through
front_civic.adopt() while preserving its original modern-* frame name and
modern-buildings atlas placement.
"""
from pathlib import Path
import math
import re
import sys

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))

from art import front_materials as fm  # noqa: E402
from art.front_materials import RAMPS, ramp, h2  # noqa: E402
from art import front_openings as op  # noqa: E402
from art import front_victorian as fv  # noqa: E402
from art import front_europe as feu  # noqa: E402
from art import front_sinitic as fs  # noqa: E402
from art.front_kit import outline, consolidate, finish, raised  # noqa: E402
from art.front_modern import (  # noqa: E402
    Block, CONCRETE, FELT, ALU, BRICK, BUFF, LIMESTONE, TRAV, GRANITE,
    WHITE, CREAM, INK, GLASS, GOLD, OXBLOOD, DOVE, TINT, BRONZE,
    cast_right, bulkhead, unit, vent, puddle, reflect,
)

SLATE = RAMPS['slate']
CLAY = RAMPS['clay-tile']
OAK = RAMPS['oak']
IRON = ramp(250, 0.02, lift=-0.22)
COPPER = ramp(168, 0.08, lift=-0.06)
BRICK_DARK = RAMPS['brick-dark']
LIME_WARM = ramp(76, 0.045, lift=0.025)
PANEL_WARM = ramp(82, 0.024, lift=0.02)
BALC_GREEN = ramp(160, 0.055, lift=-0.08)
BALC_BLUE = ramp(235, 0.055, lift=-0.08)
BALC_RUST = ramp(32, 0.07, lift=-0.10)
CLOCK_FACE = ramp(88, 0.04, lift=0.06)
SPANDREL = ramp(220, 0.025, lift=-0.20)
SPANDREL_BRONZE = ramp(52, 0.035, lift=-0.22)
AWNING_RED = ramp(24, 0.12, lift=-0.12)
AWNING_GREEN = ramp(152, 0.085, lift=-0.14)
AWNING_CREAM = ramp(86, 0.045, lift=0.04)
LANTERN_RED = ramp(26, 0.14, lift=-0.06)
BENGARA = ramp(26, 0.085, lift=-0.16)       # red iron-oxide stained Japanese cedar
KURO_SHIKKUI = ramp(260, 0.018, lift=-0.22)  # black fireproof storehouse plaster


# ------------------------------------------------------------------ shared helpers

def _apply_finish(b, deep_edge=False):
    c = b.c
    b.weather()
    if deep_edge:
        outline(c, deep=True)
    else:
        finish(c, rim=True)
    consolidate(c)
    for y in range(c.h):
        for x in range(c.w):
            q = c.px[x, y]
            if q[3] and max(q[:3]) < 14:
                c.px[x, y] = (24, 18, 28, 255)
    b.im = c.im
    b.night = b.frame(0)
    return c.im


def _enamel_lamp(b, cx, y):
    c = b.c
    c.rect(cx - 1, y - 2, 3, 2, IRON[3])
    c.rect(cx - 3, y, 7, 2, IRON[4])
    c.rect(cx - 3, y, 7, 1, IRON[2])
    c.rect(cx - 1, y + 2, 3, 2, GOLD[0])
    b.lamp(cx, y + 2, 'warm')


def _paint_clock(b, cx, cy, R=7):
    c = b.c
    for dy in range(-R - 1, R + 2):
        for dx in range(-R - 1, R + 2):
            d = math.hypot(dx, dy)
            if d <= R + 1.0:
                if d > R - 0.5:
                    c.p(cx + dx, cy + dy, GOLD[1] if dx + dy < 0 else GOLD[4])
                elif d > R - 1.5:
                    c.p(cx + dx, cy + dy, CLOCK_FACE[3])
                else:
                    c.p(cx + dx, cy + dy, CLOCK_FACE[0] if dy < 1 else CLOCK_FACE[1])
    for tx, ty in ((0, -R + 3), (R - 3, 0), (0, R - 3), (-R + 3, 0)):
        c.p(cx + tx, cy + ty, IRON[4])
    for i in range(1, max(2, R - 3)):
        c.p(cx - i, cy - i, IRON[5])
    for i in range(1, max(2, R - 2)):
        c.p(cx + i, cy - (i // 2), IRON[5])
    c.p(cx, cy, GOLD[3])
    return (cx, cy, R - 1.1)


def _glow_clock(b, disc):
    cx, cy, rr = disc
    g, p = b.night.load(), b.c.px
    for dy in range(-int(rr) - 1, int(rr) + 2):
        for dx in range(-int(rr) - 1, int(rr) + 2):
            if math.hypot(dx, dy) <= rr:
                xx, yy = cx + dx, cy + dy
                if 0 <= xx < b.night.width and 0 <= yy < b.night.height:
                    q = p[xx, yy]
                    g[xx, yy] = (255, 232, 168, 240) if sum(q[:3]) > 3 * 120 else (54, 42, 48, 255)


def _brick_stack(c, x, by, w, h, brick=BRICK, trim=LIMESTONE, pots=2):
    for yy in range(by - h, by):
        row = (yy - (by - h)) // 3
        for xx in range(x, x + w):
            u = (xx - x) / max(1, w - 1)
            band = 2 if u < 0.25 else 3 if u < 0.72 else 4
            if (yy - (by - h)) % 3 == 2 or (xx - x + (row % 2) * 3) % 6 == 0:
                col = brick[min(6, band + 1)]
            else:
                col = brick[band]
            c.p(xx, yy, col)
    c.rect(x, by - h, 1, h, brick[1])
    c.rect(x + w - 1, by - h, 1, h, brick[5])
    c.rect(x - 1, by - h - 3, w + 2, 1, trim[0])
    c.rect(x - 1, by - h - 2, w + 2, 2, trim[2])
    c.rect(x - 1, by - h, w + 2, 1, trim[5])
    if pots:
        spacing = max(4, (w - 2) // pots)
        for k in range(pots):
            px = x + 2 + k * spacing
            if px + 3 <= x + w - 1:
                c.rect(px, by - h - 7, 3, 4, CLAY[3])
                c.rect(px, by - h - 7, 1, 4, CLAY[1])
                c.rect(px + 2, by - h - 7, 1, 4, CLAY[5])
                c.rect(px, by - h - 7, 3, 1, CLAY[0])
                c.p(px + 1, by - h - 7, INK[4])
    op.cast(c, x + w, by - h + 2, 3, h - 2, 0.64)
    op.cast(c, x + 1, by, w + 1, 2, 0.64)


def _mill_chimney(b, cx, foot_y, height=84):
    c = b.c
    top_y = foot_y - height
    fm.brick(c, cx - 8, foot_y - 16, 16, 16, BRICK_DARK)
    c.rect(cx - 9, foot_y - 17, 18, 2, LIMESTONE[2])
    c.rect(cx - 9, foot_y - 17, 18, 1, LIMESTONE[0])
    for yy in range(top_y, foot_y - 16):
        t = (yy - top_y) / max(1, (foot_y - 16) - top_y)
        hw = 4.8 + 2.6 * t
        lx, rx = int(math.floor(cx - hw)), int(math.ceil(cx + hw))
        row = (yy - top_y) // 3
        soot = (yy - top_y) < 12
        for xx in range(lx, rx + 1):
            nx = (xx - cx) / max(1.0, hw)
            lit_v = max(0.0, min(1.0, 0.56 - 0.54 * nx))
            step = int((1 - lit_v) * 5.2) + (1 if soot and (yy - top_y) < 8 else 0)
            if (yy - top_y) % 3 == 2 or (xx + (row % 2) * 3) % 6 == 0:
                step += 1
            c.p(xx, yy, BRICK[max(1, min(7, step))])
        if (yy - top_y) in (18, 36, 54):
            c.rect(lx, yy, rx - lx + 1, 1, IRON[4])
            c.rect(lx, yy, max(2, (rx - lx) // 3), 1, IRON[2])
    for dy, ew, col in ((-5, 7, LIMESTONE[0]), (-4, 7, LIMESTONE[2]),
                        (-3, 7, LIMESTONE[4]), (-2, 6, BRICK[2]),
                        (-1, 6, BRICK[4]), (0, 5, BRICK[5])):
        c.rect(cx - ew, top_y + dy, 2 * ew + 1, 1, col)
    c.rect(cx - 4, top_y - 5, 9, 1, INK[4])
    c.rect(cx - 5, top_y - 6, 11, 1, LIMESTONE[1])
    b.smoke.append([cx, top_y - 7, 'chimney'])


def _multi_pane_window(b, cx, sill, w, h, frame=IRON, arch_ramp=BRICK_DARK, trim=LIMESTONE,
                       cols=3, rows=4, lit_kind='warm', on=True):
    c = b.c
    x, y = cx - w // 2, sill - h
    if arch_ramp is not None:
        for i in range(-2, w + 2):
            t = (i - w / 2 + 0.5) / (w / 2 + 2)
            lift = round(3 * math.sqrt(max(0.0, 1 - t * t)))
            col = arch_ramp[5] if i % 3 == 2 else arch_ramp[4 if lift > 1 else 3]
            c.rect(x + i, y - 4 - lift, 1, 4 + lift, col)
            c.p(x + i, y - 4 - lift, arch_ramp[1])
        c.rect(cx - 2, y - 8, 4, 5, trim[2])
        c.rect(cx - 2, y - 8, 4, 1, trim[0])
        c.rect(cx + 1, y - 8, 1, 5, trim[4])
    else:
        c.rect(x - 2, y - 4, w + 4, 4, trim[2])
        c.rect(x - 2, y - 4, w + 4, 1, trim[0])
        c.rect(x - 2, y - 1, w + 4, 1, trim[4])
        op.cast(c, x - 1, y, w + 2, 2, 0.72)

    c.rect(x - 1, y - 1, w + 2, h + 1, frame[5])
    c.rect(x, y, w, h, frame[4])
    gx, gy, gw, gh = x + 2, y + 2, w - 4, h - 4
    op.glass(c, gx, gy, gw, gh)
    op.reveal(c, gx, gy, gw, gh, 2)
    for k in range(1, cols):
        c.rect(gx + round(gw * k / cols), gy, 1, gh, frame[3])
    for k in range(1, rows):
        my = gy + round(gh * k / rows)
        c.rect(gx, my, gw, 1, frame[3])
        if k == rows // 2:
            c.rect(gx, my - 1, gw, 1, frame[2])
    c.rect(x, y, w, 1, frame[2])
    c.rect(x, y, 1, h, frame[2])
    c.rect(x - 2, sill, w + 4, 1, trim[0])
    c.rect(x - 2, sill + 1, w + 4, 2, trim[2])
    c.rect(x - 2, sill + 3, w + 4, 1, trim[4])
    op.cast(c, x - 1, sill + 4, w + 2, 3, 0.68)
    b.panes.append((gx, gy, gw, gh, lit_kind, on))


def _double_workshop_door(b, cx, base, w=26, h=44, wood=OAK, trim=LIMESTONE, arch_ramp=BRICK_DARK, transom=True):
    c = b.c
    x, y = cx - w // 2, base - h
    c.rect(x - 3, y - 5, w + 6, 5, trim[2])
    c.rect(x - 3, y - 5, w + 6, 1, trim[0])
    c.rect(x - 3, y - 1, w + 6, 1, trim[4])
    if arch_ramp is not None:
        for i in range(-2, w + 2):
            t = (i - w / 2 + 0.5) / (w / 2 + 2)
            lift = round(2 * math.sqrt(max(0.0, 1 - t * t)))
            c.rect(x + i, y - 7 - lift, 1, 2 + lift, arch_ramp[3 if i % 2 else 4])
    c.rect(x - 3, y, 3, h, trim[2])
    c.rect(x - 3, y, 1, h, trim[0])
    c.rect(x + w, y, 3, h, trim[3])
    c.rect(x + w + 2, y, 1, h, trim[5])
    c.rect(x - 4, base - 2, w + 8, 2, trim[1])
    c.rect(x - 4, base - 2, w + 8, 1, trim[0])
    c.rect(x - 4, base, w + 8, 2, trim[4])

    c.rect(x, y, w, h - 2, wood[6])
    dy = y + 2
    if transom:
        th = 9
        op.glass(c, x + 2, dy, w - 4, th)
        op.reveal(c, x + 2, dy, w - 4, th, 1)
        for mx in range(x + 7, x + w - 4, 6):
            c.rect(mx, dy, 1, th, IRON[3])
        b.panes.append((x + 2, dy, w - 4, th, 'warm', True))
        c.rect(x + 1, dy + th, w - 2, 2, wood[4])
        c.rect(x + 1, dy + th, w - 2, 1, wood[2])
        dy += th + 2

    dh = base - 2 - dy
    c.rect(x + 1, dy, w - 2, dh, wood[3])
    for xx in range(x + 1, x + w - 1):
        if (xx - x) % 4 == 0:
            c.rect(xx, dy, 1, dh, wood[5])
        elif (xx - x) % 4 == 1:
            c.rect(xx, dy, 1, dh, wood[2])
    if w >= 24:
        c.rect(cx, dy, 1, dh, wood[6])
        c.rect(cx - 1, dy, 1, dh, wood[4])
    for ry in (dy + 4, dy + dh - 8):
        c.rect(x + 1, ry, w - 2, 2, wood[4])
        c.rect(x + 1, ry, w - 2, 1, wood[2])
        c.rect(x + 1, ry, min(7, w // 3), 2, IRON[4])
        c.p(x + 3, ry, IRON[2])
        if w >= 24:
            c.rect(x + w - 8, ry, 7, 2, IRON[4])
            c.p(x + w - 4, ry, IRON[2])
    if w >= 24:
        c.rect(cx - 3, dy + dh // 2, 2, 4, IRON[2])
        c.rect(cx + 2, dy + dh // 2, 2, 4, IRON[2])
    else:
        c.rect(x + w - 5, dy + dh // 2, 2, 4, IRON[2])
    op.cast(c, x + 1, dy, w - 2, 2, 0.65)
    return y


def _pitched_roof(c, x0, x1, eave, rise, tone, cover='pantile', ridge_over=2):
    L, R = x0 - ridge_over, x1 + ridge_over
    W = R - L
    top = eave - rise
    if cover == 'pantile':
        fm.pantiles(c, L, top, W, rise, tone)
    elif cover == 'slate':
        fm.slate(c, L, top, W, rise, tone)
    else:
        fm.plain_tiles(c, L, top, W, rise, tone)
    for yy in range(top, eave):
        t = (yy - top) / max(1, rise - 1)
        if t < 0.22:
            for xx in range(L, R):
                q = c.g(xx, yy)
                if q[3] and q in tone:
                    c.p(xx, yy, tone[max(0, tone.index(q) - 1)])
        elif t > 0.78:
            for xx in range(L, R):
                q = c.g(xx, yy)
                if q[3] and q in tone:
                    c.p(xx, yy, tone[min(7, tone.index(q) + 1)])
    c.rect(L, top - 2, W, 1, tone[0])
    c.rect(L, top - 1, W, 2, tone[2])
    c.rect(L, top + 1, W, 1, tone[5])
    c.rect(L, top, 2, rise, tone[1])
    c.rect(R - 2, top, 2, rise, tone[5])
    c.rect(L, eave - 1, W, 2, tone[6])
    c.rect(L, eave - 2, W, 1, tone[1])
    op.cast(c, x0, eave + 1, x1 - x0, 5, 0.56)
    return top - 2


def _hipped_roof(c, x0, x1, eave, rise, tone, hip_inset=30):
    L, R = x0 - 3, x1 + 3
    top = eave - rise
    rl, rr = L + hip_inset, R - hip_inset
    for yy in range(top, eave):
        t = (yy - top) / max(1, rise - 1)
        xl = round(rl - hip_inset * t)
        xr = round(rr + hip_inset * t)
        hl = round(rl - (hip_inset * 0.42) * t)
        hr = round(rr + (hip_inset * 0.42) * t)
        course, ly = divmod(yy - top, 5)
        for xx in range(xl, xr):
            base_i = 2 if xx < hl else 4 if xx >= hr else (3 if t < 0.72 else 4)
            col = tone[base_i - 1] if ly == 0 else tone[base_i + 1] if ly == 4 else tone[base_i]
            if (xx + course * 4) % 8 == 0:
                col = tone[min(6, base_i + 1)]
            c.p(xx, yy, col)
        c.p(xl, yy, tone[0]); c.p(xl + 1, yy, tone[1])
        c.p(xr - 1, yy, tone[5]); c.p(xr - 2, yy, tone[4])
        c.p(hl, yy, tone[1]); c.p(hl + 1, yy, tone[4])
        c.p(hr - 1, yy, tone[2]); c.p(hr, yy, tone[5])
    c.rect(rl, top - 2, rr - rl, 1, tone[0])
    c.rect(rl, top - 1, rr - rl, 2, tone[2])
    c.rect(rl, top + 1, rr - rl, 1, tone[5])
    c.rect(L, eave - 1, R - L, 2, tone[6])
    c.rect(L, eave - 2, R - L, 1, tone[1])
    op.cast(c, x0, eave + 1, x1 - x0, 4, 0.60)
    return top - 2


# ------------------------------------------------------------------ 1. Yard Atelier

class FrontAtelier(Block):
    """modern-atelier-0..3 (cells=4..7): brick or render yard workshop with
    pitched clay-tile or slate roof, skylight, chimney, and workshop doors."""
    FLOORS = dict(row=1)
    H0, H1, PARA, HEAD = 60, 48, 0, 52

    def __init__(self, cells=5, seed=0, roof='pantile', plaster=False, coach=False):
        self.roof_kind = roof
        self.plaster = plaster
        self.coach = coach
        super().__init__(dict(floors=1, para=0, wear=0.55, roof_depth=0), 'row', cells, seed)
        self.roof_rise = 28 if cells <= 4 else 30 if cells <= 6 else 32

    def headroom(self):
        return 54

    def plan(self):
        dw = 22 if self.W <= 64 else 30 if self.coach else 26
        self.door_x = self.x0 + (21 if self.W <= 64 else 27 if self.coach else 25)
        self.door_size = (dw, 44 if not self.coach else 46)

    def paint(self):
        c, x0, x1, W, base = self.c, self.x0, self.x1, self.W, self.base
        eave = base - self.hs[0]
        if self.plaster:
            fm.render(c, x0, eave, W, self.hs[0], LIME_WARM)
        else:
            fm.brick(c, x0, eave, W, self.hs[0], BRICK, bond='flemish')
        fm.rubble(c, x0, base - 7, W, 7, RAMPS['granite'])
        c.rect(x0, base - 8, W, 1, LIMESTONE[1])
        c.rect(x0, base - 7, W, 1, LIMESTONE[4])
        for qy in range(eave + 4, base - 10, 10):
            qw = 4 if W <= 64 else (5 if ((qy - eave) // 10) % 2 == 0 else 3)
            raised(c, x0, qy, qw, 6, LIMESTONE, 0, 2, 4)
            raised(c, x1 - qw, qy, qw, 6, LIMESTONE, 1, 2, 4)

        tone = SLATE if self.roof_kind == 'slate' else CLAY
        rtop = _pitched_roof(c, x0, x1, eave, self.roof_rise, tone, self.roof_kind)
        if W >= 80:
            sx, sy = x1 - 26, eave - 19
            c.rect(sx - 1, sy - 1, 16, 11, IRON[4])
            c.rect(sx - 1, sy - 1, 16, 1, IRON[2])
            op.glass(c, sx, sy, 14, 9)
            c.rect(sx + 7, sy, 1, 9, IRON[3])
            c.rect(sx, sy + 4, 14, 1, IRON[3])
            self.panes.append((sx, sy, 14, 9, 'warm', True))
        _brick_stack(c, x0 + (10 if W <= 64 else 13), rtop + 14, 10, 14, BRICK, LIMESTONE, pots=2)
        self.smoke.append([x0 + (15 if W <= 64 else 18), rtop - 8, 'chimney'])

        dw, dh = self.door_size
        dy = _double_workshop_door(self, self.door_x, base, w=dw, h=dh, wood=OAK,
                                   trim=LIMESTONE, arch_ramp=None if self.plaster else BRICK_DARK, transom=True)
        _enamel_lamp(self, self.door_x, dy - 10)

        right_start = self.door_x + dw // 2 + 6
        rem = x1 - 6 - right_start
        if rem >= 52:
            for k in range(2):
                wx = right_start + round(rem * (k + 0.5) / 2)
                _multi_pane_window(self, wx, base - 16, w=20, h=28, frame=IRON,
                                   arch_ramp=None if self.plaster else BRICK_DARK, trim=LIMESTONE,
                                   cols=3, rows=4, lit_kind='warm', on=True)
        else:
            wx = right_start + rem // 2
            ww = min(20, max(14, rem - 6))
            _multi_pane_window(self, wx, base - 16, w=ww, h=28, frame=IRON,
                               arch_ramp=None if self.plaster else BRICK_DARK, trim=LIMESTONE,
                               cols=2 if ww < 18 else 3, rows=4, lit_kind='warm', on=True)
        self.foot(LIMESTONE)

    def build(self):
        self.paint()
        return _apply_finish(self)


# ------------------------------------------------------------------ 2. Sawtooth Weaving Shed

class FrontSawtoothShed(Block):
    """modern-sawtooth-shed-0..1 (cells=10, 8): industrial brick weaving shed
    with 3 or 4 front-on sawtooth roof peaks and cylindrical mill stack."""
    FLOORS = dict(row=1)
    H0, H1, PARA, HEAD = 68, 48, 8, 96

    def __init__(self, cells=10, seed=2):
        self.bay_n = 4 if cells >= 10 else 3
        self.saw_peak = 22
        self.saw_depth = 18
        super().__init__(dict(floors=1, para=8, wear=0.65, roof_depth=0), 'row', cells, seed)

    def headroom(self):
        return 104

    def plan(self):
        bw = self.W // self.bay_n
        self.door_x = self.x0 + bw // 2 + 4
        self.door_size = (26, 46)

    def _sawtooth_roof(self, x0, x1, eave):
        c = self.c
        W = x1 - x0
        bw = W // self.bay_n
        P, D = self.saw_peak, self.saw_depth
        _mill_chimney(self, x0 + 28, eave - 4, height=84)
        self.skylight_px = []
        for b in range(self.bay_n):
            bx0 = x0 + b * bw
            bx1 = x1 if b == self.bay_n - 1 else bx0 + bw
            ridge_x = bx0 + 11
            glaze_w = ridge_x - bx0
            slate_w = bx1 - ridge_x
            for xx in range(bx0, bx1):
                if xx <= ridge_x:
                    frac = (xx - bx0) / max(1, glaze_w)
                    fy = eave - round(P * frac)
                    for dy in range(D + 1):
                        yy = fy - dy
                        t = dy / max(1, D)
                        if (xx - bx0) % 4 == 0:
                            col = IRON[2 if t < 0.5 else 3]
                        elif dy % 6 == 0:
                            col = IRON[3]
                        else:
                            col = GLASS[1] if t < 0.35 else GLASS[2] if t < 0.72 else GLASS[3]
                            if 1 < dy < D - 1 and xx > bx0 and xx < ridge_x:
                                self.skylight_px.append((xx, yy))
                        c.p(xx, yy, col)
                    c.p(xx, fy, ALU[0]); c.p(xx, fy + 1, IRON[4])
                else:
                    frac = (xx - ridge_x) / max(1, slate_w - 1)
                    fy = eave - round(P * (1 - frac))
                    for dy in range(D + 1):
                        yy = fy - dy
                        course, ly = divmod(xx - ridge_x, 5)
                        base_i = 2 if frac < 0.25 else 3 if frac < 0.72 else 4
                        col = (SLATE[max(1, base_i - 1)] if ly == 0 else
                               SLATE[min(6, base_i + 1)] if ly == 4 or (dy + course * 3) % 7 == 0 else
                               SLATE[base_i])
                        c.p(xx, yy, col)
                    for yy in range(fy + 1, eave + 1):
                        row = (yy - (eave - P)) // 3
                        c.p(xx, yy, BRICK_DARK[4] if ((yy - (eave - P)) % 3 == 2 or (xx + (row % 2) * 3) % 6 == 0) else BRICK_DARK[3])
                    c.p(xx, fy, LIMESTONE[1]); c.p(xx, fy + 1, LIMESTONE[4])
            for xx in range(bx0, ridge_x + 1):
                frac = (xx - bx0) / max(1, glaze_w)
                fy = eave - round(P * frac)
                for yy in range(fy + 2, eave + 1):
                    c.p(xx, yy, BRICK_DARK[3 if (yy % 3) else 4])
                c.p(xx, fy - D, ALU[0])
            for xx in range(ridge_x + 1, bx1):
                frac = (xx - ridge_x) / max(1, slate_w - 1)
                c.p(xx, eave - round(P * (1 - frac)) - D, SLATE[1])
            for dy in range(D + 1):
                yy = (eave - P) - dy
                c.p(ridge_x, yy, ALU[0]); c.p(ridge_x + 1, yy, ALU[2])
                c.p(bx1 - 1, eave - dy, SLATE[6])

    def paint(self):
        c, x0, x1, W, base = self.c, self.x0, self.x1, self.W, self.base
        wall_top = base - self.hs[0]
        eave = wall_top - self.para
        self._sawtooth_roof(x0, x1, eave)
        fm.brick(c, x0, eave, W, self.para, BRICK_DARK)
        c.rect(x0 - 1, eave - 1, W + 2, 1, LIMESTONE[0])
        c.rect(x0 - 1, eave, W + 2, 2, LIMESTONE[2])
        c.rect(x0 - 1, eave + 2, W + 2, 1, LIMESTONE[5])
        c.rect(x0 - 1, wall_top - 3, W + 2, 1, BRICK[1])
        c.rect(x0 - 1, wall_top - 2, W + 2, 2, BRICK[3])
        for dx in range(x0 + 2, x1 - 3, 5):
            c.rect(dx, wall_top, 3, 2, BRICK[2]); c.rect(dx + 3, wall_top, 2, 2, BRICK[6])
        op.cast(c, x0, wall_top + 2, W, 3, 0.62)

        fm.brick(c, x0, wall_top, W, self.hs[0], BRICK, bond='flemish')
        fm.ashlar(c, x0, base - 8, W, 8, RAMPS['grey-limestone'], 8, 18)
        c.rect(x0, base - 9, W, 1, LIMESTONE[1])
        c.rect(x0, base - 8, W, 1, LIMESTONE[4])

        bw = W // self.bay_n
        for k in range(self.bay_n + 1):
            px = x0 + k * bw - (4 if k == self.bay_n else 0 if k == 0 else 2)
            c.rect(px, wall_top, 4, self.hs[0] - 8, BRICK[3])
            c.rect(px, wall_top, 1, self.hs[0] - 8, BRICK[1])
            c.rect(px + 3, wall_top, 1, self.hs[0] - 8, BRICK[5])
            if k < self.bay_n:
                cast_right(c, px + 4, wall_top + 2, self.hs[0] - 10, 2, 0.76)

        dy = _double_workshop_door(self, self.door_x, base, w=26, h=46, wood=OAK,
                                   trim=LIMESTONE, arch_ramp=BRICK_DARK, transom=True)
        _enamel_lamp(self, self.door_x, dy - 10)
        for k in range(1, self.bay_n):
            px = x0 + k * bw
            c.rect(px - 1, wall_top + 12, 3, 5, IRON[4]); c.p(px, wall_top + 13, IRON[1])

        for b in range(1, self.bay_n):
            cx = x0 + b * bw + bw // 2
            kind = 'dim' if b == self.bay_n - 1 and self.bay_n > 3 else 'warm'
            _multi_pane_window(self, cx, base - 16, w=26, h=36, frame=IRON,
                               arch_ramp=BRICK_DARK, trim=LIMESTONE, cols=4, rows=5, lit_kind=kind, on=True)
        self.foot(RAMPS['grey-limestone'])

    def build(self):
        self.paint()
        im = _apply_finish(self)
        g = self.night.load()
        for xx, yy in self.skylight_px:
            if 0 <= xx < self.night.width and 0 <= yy < self.night.height:
                g[xx, yy] = (232, 206, 148, 175)
        return im


# ------------------------------------------------------------------ 3. Municipal Civic Hall

class FrontCivicHall(Block):
    """modern-civic-hall-0..1 (cells=14, 18): Edwardian/Beaux-Arts limestone
    municipal hall with channelled rusticated base, pilasters, hipped slate roof,
    copper cupola, and backlit circular clock pediment."""
    FLOORS = dict(row=2)
    H0, H1, PARA, HEAD = 66, 56, 10, 76

    def __init__(self, cells=14, seed=0):
        super().__init__(dict(floors=2, para=10, wear=0.35, roof_depth=0), 'row', cells, seed)
        self.roof_rise = 40 if cells <= 14 else 44

    def headroom(self):
        return 78

    def plan(self):
        self.door_x = self.x0 + self.W // 2
        self.door_size = (30, 48)

    def paint(self):
        c, x0, x1, W, base = self.c, self.x0, self.x1, self.W, self.base
        cx = x0 + W // 2
        f0_top, _ = self.floor(0)
        f1_top, _ = self.floor(1)
        eave = f1_top - self.para

        rtop = _hipped_roof(c, x0, x1, eave, self.roof_rise, SLATE, hip_inset=30)
        _brick_stack(c, x0 + 40, rtop + 14, 11, 14, LIME_WARM, LIMESTONE, pots=2)
        _brick_stack(c, x1 - 51, rtop + 14, 11, 14, LIME_WARM, LIMESTONE, pots=2)
        self.smoke.append([x0 + 45, rtop - 8, 'chimney'])
        self.smoke.append([x1 - 46, rtop - 8, 'chimney'])

        cup_y = rtop + 2
        c.rect(cx - 8, cup_y - 12, 16, 12, LIMESTONE[2])
        c.rect(cx - 8, cup_y - 12, 2, 12, LIMESTONE[0])
        c.rect(cx + 6, cup_y - 12, 2, 12, LIMESTONE[4])
        for lx in (cx - 4, cx + 1):
            c.rect(lx, cup_y - 10, 3, 8, SLATE[6])
        for dy, hw in enumerate((9, 8, 7, 5, 3, 1)):
            yy = cup_y - 13 - dy
            c.rect(cx - hw, yy, hw * 2, 1, COPPER[2])
            c.rect(cx - hw, yy, max(1, hw // 2), 1, COPPER[1])
            c.rect(cx + hw // 2, yy, max(1, hw - hw // 2), 1, COPPER[4])
        c.rect(cx, cup_y - 24, 1, 6, GOLD[1]); c.p(cx, cup_y - 25, GOLD[0])

        fm.ashlar(c, x0, f1_top, W, self.hs[1], LIME_WARM, 10, 22)
        c.rect(x0, eave, W, self.para, LIME_WARM[3])
        c.rect(x0 - 1, eave, W + 2, 2, LIMESTONE[1])
        c.rect(x0 - 1, eave, W + 2, 1, LIMESTONE[0])
        pw = 74 if W <= 224 else 82
        px0, px1 = cx - pw // 2, cx + pw // 2
        for bx in range(x0 + 6, x1 - 6, 6):
            if abs(bx - cx) > pw // 2:
                c.rect(bx, eave + 3, 3, self.para - 4, LIME_WARM[5])
                c.rect(bx + 1, eave + 3, 1, self.para - 4, LIME_WARM[1])
        for ux in (x0 + 6, x1 - 7, px0 - 2, px1 + 1):
            fv.urn(c, ux, eave, LIMESTONE)

        fv.rustic(c, x0, f0_top, W, self.hs[0], LIME_WARM, course=8, block=24)
        c.rect(x0 - 1, base - 7, W + 2, 7, RAMPS['granite'][3])
        c.rect(x0 - 1, base - 7, W + 2, 1, RAMPS['granite'][1])
        c.rect(x0 - 1, base - 1, W + 2, 1, RAMPS['granite'][5])
        fv.ledge(c, x0 - 2, f0_top - 3, W + 4, LIMESTONE, d=4)
        fv.cornice(c, x0, f1_top - 2, W, LIMESTONE, over=3)

        cast_right(c, px1, f1_top + 6, self.hs[0] + self.hs[1] - 12, 3, 0.72)
        for px in (x0 + 7, px0 - 9, px0 + 3, px1 - 9, px1 + 3, x1 - 13):
            c.rect(px, f1_top + 7, 6, self.hs[1] - 10, LIMESTONE[2])
            c.rect(px, f1_top + 7, 2, self.hs[1] - 10, LIMESTONE[0])
            c.rect(px + 5, f1_top + 7, 1, self.hs[1] - 10, LIMESTONE[4])
            c.rect(px - 1, f1_top + 6, 8, 3, LIMESTONE[1])
            c.rect(px - 1, f1_top + 6, 8, 1, LIMESTONE[0])
            c.rect(px - 1, f0_top - 6, 8, 3, LIMESTONE[3])
            cast_right(c, px + 6, f1_top + 9, self.hs[1] - 13, 2, 0.78)

        feu.tiles_back(c, px0 + 2, px1 - 2, lambda x: eave - round(18 * (1 - abs(x - cx) / (pw / 2))),
                       16, SLATE, cx, cover='slate')
        fv.pediment(c, cx, eave + 4, pw + 4, LIMESTONE, curved=False)
        self.clock_disc = _paint_clock(self, cx, eave - 8, R=8)

        # Wing bays scale cleanly with building width (2 per wing at 224px, 3 per wing at 288px)
        wing_n = 2 if W <= 224 else 3
        l_span = (px0 - 11) - (x0 + 13)
        r_span = (x1 - 13) - (px1 + 11)
        wing_xs = ([x0 + 13 + round(l_span * (k + 0.5) / wing_n) for k in range(wing_n)] +
                   [px1 + 11 + round(r_span * (k + 0.5) / wing_n) for k in range(wing_n)])
        for idx, wx in enumerate(wing_xs):
            lg = h2(idx, 0, self.seed + 5) < 0.72
            lu = h2(idx, 1, self.seed + 9) < 0.62
            fv.light(self, wx, base - 16, 16, 34, WHITE, head='round', ring=LIMESTONE, on=lg)
            fv.ledge(c, wx - 10, base - 16, 20, LIMESTONE, d=3)
            top_w = fv.light(self, wx, f0_top - 10, 16, 34, WHITE, head='flat', on=lu)
            fv.pediment(c, wx, top_w, 20, LIMESTONE, curved=False)
            fv.ledge(c, wx - 10, f0_top - 10, 20, LIMESTONE, d=3)

        fv.light(self, cx, f0_top - 10, 22, 36, WHITE, head='round', ring=LIMESTONE, on=True)
        for sx in (cx - 21, cx + 21):
            fv.light(self, sx, f0_top - 10, 10, 28, WHITE, head='flat', on=True)
            fv.ledge(c, sx - 6, f0_top - 10, 12, LIMESTONE, d=2)
        by = f0_top - 11
        c.rect(cx - 28, by, 56, 3, LIMESTONE[1]); c.rect(cx - 28, by, 56, 1, LIMESTONE[0])
        c.rect(cx - 28, by + 3, 56, 2, LIMESTONE[4])
        for bxx in range(cx - 25, cx + 26, 4):
            c.rect(bxx, by - 5, 2, 5, LIMESTONE[2]); c.p(bxx, by - 5, LIMESTONE[0])
        c.rect(cx - 28, by - 6, 56, 2, LIMESTONE[1]); c.rect(cx - 28, by - 6, 56, 1, LIMESTONE[0])
        op.cast(c, cx - 26, by + 5, 52, 4, 0.62)

        dx0, dw, dh = cx - 16, 32, 48
        dy0 = base - dh - 2
        c.rect(dx0 - 6, dy0 - 2, dw + 12, dh + 2, LIMESTONE[3])
        c.rect(dx0 - 6, dy0 - 2, 4, dh + 2, LIMESTONE[1])
        c.rect(dx0 + dw + 2, dy0 - 2, 4, dh + 2, LIMESTONE[5])
        c.rect(dx0 - 8, dy0 - 5, dw + 16, 4, LIMESTONE[1])
        c.rect(dx0 - 8, dy0 - 5, dw + 16, 1, LIMESTONE[0])
        c.rect(dx0, dy0, dw, dh, OAK[6])
        op.glass(c, dx0 + 2, dy0 + 2, dw - 4, 10)
        for mx in (cx - 5, cx, cx + 5):
            c.rect(mx, dy0 + 2, 1, 10, WHITE[1])
        self.panes.append((dx0 + 2, dy0 + 2, dw - 4, 10, 'warm', True))
        c.rect(dx0 + 2, dy0 + 13, dw - 4, dh - 13, OAK[3])
        c.rect(cx, dy0 + 13, 1, dh - 13, OAK[6])
        for leaf_x in (dx0 + 4, cx + 2):
            for py, ph in ((dy0 + 16, 10), (dy0 + 29, 12)):
                c.rect(leaf_x, py, 10, ph, OAK[4])
                c.rect(leaf_x, py, 10, 1, OAK[5])
                c.rect(leaf_x, py + ph - 1, 10, 1, OAK[2])
        c.rect(cx - 3, dy0 + 28, 2, 4, GOLD[1]); c.rect(cx + 2, dy0 + 28, 2, 4, GOLD[1])
        op.cast(c, dx0 + 1, dy0 + 13, dw - 2, 3, 0.6)
        for s in range(3):
            sw = dw + 14 + s * 6
            sy = base - 4 + s * 2
            c.rect(cx - sw // 2, sy, sw, 1, LIMESTONE[0])
            c.rect(cx - sw // 2, sy + 1, sw, 1, LIMESTONE[3])
        for lx in (dx0 - 11, dx0 + dw + 8):
            c.rect(lx, dy0 + 11, 3, 7, IRON[3])
            c.rect(lx - 1, dy0 + 7, 5, 4, GOLD[0])
            c.p(lx + 1, dy0 + 6, IRON[3])
            self.lamp(lx + 1, dy0 + 9, 'warm')
        self.foot(RAMPS['granite'])

    def build(self):
        self.paint()
        im = _apply_finish(self)
        _glow_clock(self, self.clock_disc)
        return im


# ------------------------------------------------------------------ 4. Five-Storey Panel Block (Khrushchyovka)

class FrontKhrushchyovka(Block):
    """modern-khrushchyovka-0..2 (cells=12, 10, 8): 5-storey precast concrete
    panel block with kozyryok entry porch(es), stairwell landing windows, real
    balcony-door + window pairs, DIY glazed loggias, and walkable felt roof."""
    FLOORS = dict(row=5)
    H0, H1, PARA, HEAD = 54, 40, 10, 34
    DEPTH = dict(row=38)

    def __init__(self, cells=8, seed=2):
        self.two_entries = cells >= 12
        super().__init__(dict(floors=5, para=10, wear=0.55, roof_depth=38), 'row', cells, seed)

    def plan(self):
        self.door_x = self.x0 + (self.W // 4 if self.two_entries else self.W // 2)
        self.door_size = (22, 42)

    def _flat_window(self, cx, sill, w=22, h=22, lit_kind='warm', on=False, curtain=True):
        c = self.c
        x, y = cx - w // 2, sill - h
        c.rect(x - 1, y - 1, w + 2, h + 1, CONCRETE[5])
        c.rect(x, y, w, h, WHITE[2]); c.rect(x, y, w, 1, WHITE[0])
        gx, gy, gw, gh = x + 2, y + 2, w - 4, h - 4
        op.glass(c, gx, gy, gw, gh)
        if curtain and h2(cx, sill, self.seed + 13) < 0.6:
            c.rect(gx, gy, 3, gh, CREAM[1]); c.rect(gx + gw - 3, gy, 3, gh, CREAM[2])
        c.rect(gx, gy + 5, gw, 1, WHITE[1])
        c.rect(cx, gy, 1, gh, WHITE[1]); c.rect(cx + 1, gy, 1, gh, WHITE[3])
        op.reveal(c, gx, gy, gw, gh, 1)
        c.rect(x - 1, sill, w + 2, 1, ALU[1]); c.rect(x - 1, sill + 1, w + 2, 1, CONCRETE[4])
        op.cast(c, x, sill + 2, w, 2, 0.74)
        self.panes.append((gx, gy, gw, gh, lit_kind, on))

    def _balcony_bay(self, cx, floor_top, floor_bot, bw=30, panel_ramp=BALC_GREEN,
                     glazed=False, lit_kind='warm', on=False):
        c = self.c
        x = cx - bw // 2
        slab_y = floor_bot - 4
        rail_h = 13
        rail_top = slab_y - rail_h
        win_top = floor_top + 6
        if glazed:
            gh = rail_top - win_top
            c.rect(x, win_top - 1, bw, gh + 1, WHITE[2]); c.rect(x, win_top - 1, bw, 1, WHITE[0])
            op.glass(c, x + 2, win_top + 1, bw - 4, gh - 1)
            op.reveal(c, x + 2, win_top + 1, bw - 4, gh - 1, 2)
            for mx in (x + bw // 3, x + bw // 2, x + 2 * bw // 3):
                c.rect(mx, win_top + 1, 1, gh - 1, WHITE[2])
            c.rect(x + 2, win_top + 5, bw - 4, 1, WHITE[1])
            self.panes.append((x + 2, win_top + 1, bw - 4, gh - 1, lit_kind, on))
        else:
            dx, dw = x + 3, 10
            dh = slab_y - win_top
            c.rect(dx - 1, win_top - 1, dw + 2, dh + 1, CONCRETE[5])
            c.rect(dx, win_top, dw, dh, WHITE[2])
            op.glass(c, dx + 2, win_top + 2, dw - 4, rail_top - win_top - 1)
            op.reveal(c, dx + 2, win_top + 2, dw - 4, rail_top - win_top - 1, 1)
            self.panes.append((dx + 2, win_top + 2, dw - 4, rail_top - win_top - 1, lit_kind, on))
            wx, ww = x + 15, max(10, bw - 18)
            wh = rail_top - win_top + 2
            c.rect(wx - 1, win_top - 1, ww + 2, wh + 1, CONCRETE[5])
            c.rect(wx, win_top, ww, wh, WHITE[2])
            op.glass(c, wx + 2, win_top + 2, ww - 4, wh - 4)
            c.rect(wx + 2, win_top + 6, ww - 4, 1, WHITE[1])
            op.reveal(c, wx + 2, win_top + 2, ww - 4, wh - 4, 1)
            self.panes.append((wx + 2, win_top + 2, ww - 4, wh - 4, lit_kind, on))
        c.rect(x + 1, rail_top + 2, bw - 2, rail_h - 2, panel_ramp[3])
        for xx in range(x + 2, x + bw - 2, 3):
            c.rect(xx, rail_top + 2, 1, rail_h - 2, panel_ramp[2])
            c.rect(xx + 1, rail_top + 2, 1, rail_h - 2, panel_ramp[4])
        c.rect(x, rail_top, bw, 2, IRON[3]); c.rect(x, rail_top, bw, 1, IRON[1])
        c.rect(x, rail_top, 2, rail_h, IRON[4]); c.rect(x + bw - 2, rail_top, 2, rail_h, IRON[5])
        c.rect(x - 1, slab_y, bw + 2, 1, CONCRETE[0])
        c.rect(x - 1, slab_y + 1, bw + 2, 2, CONCRETE[2])
        c.rect(x - 1, slab_y + 3, bw + 2, 1, CONCRETE[5])
        op.cast(c, x, slab_y + 4, bw, 5, 0.56)

    def _entry_column(self, ecx):
        c, base = self.c, self.base
        dx0, dw, dh = ecx - 11, 22, 42
        dy0 = base - dh
        c.rect(dx0 - 5, dy0, 3, dh, CONCRETE[3]); c.rect(dx0 - 5, dy0, 1, dh, CONCRETE[1])
        c.rect(dx0 + dw + 2, dy0, 3, dh, CONCRETE[4]); c.rect(dx0 + dw + 4, dy0, 1, dh, CONCRETE[5])
        c.rect(dx0 - 2, dy0, dw + 4, dh, CONCRETE[5])
        c.rect(dx0, dy0 + 1, dw, dh - 2, BALC_BLUE[4])
        c.rect(dx0 + 1, dy0 + 2, dw - 2, dh - 4, BALC_BLUE[3])
        c.rect(dx0 + 2, dy0 + 4, dw - 4, 14, BALC_BLUE[4])
        c.rect(dx0 + 3, dy0 + 5, dw - 6, 12, GLASS[3])
        c.rect(dx0 + 3, dy0 + 5, dw - 6, 4, GLASS[2])
        self.panes.append((dx0 + 3, dy0 + 5, dw - 6, 12, 'warm', True))
        c.rect(dx0 + dw - 5, dy0 + 22, 2, 5, ALU[1])
        c.rect(dx0 - 6, dy0 - 5, dw + 12, 2, CONCRETE[0])
        c.rect(dx0 - 6, dy0 - 3, dw + 12, 3, CONCRETE[2])
        c.rect(dx0 - 6, dy0, dw + 12, 1, CONCRETE[5])
        op.cast(c, dx0 - 5, dy0 + 1, dw + 10, 5, 0.54)
        c.rect(ecx - 1, dy0 + 1, 3, 2, GOLD[0])
        self.lamp(ecx, dy0 + 2, 'warm')
        c.rect(dx0 - 5, base - 2, dw + 10, 2, CONCRETE[1])
        c.rect(dx0 - 5, base, dw + 10, 2, CONCRETE[4])
        for i in range(1, self.floors):
            _, fb = self.floor(i)
            self._flat_window(ecx, fb + 2, w=14, h=22, lit_kind='dim', on=((i + ecx) % 2 == 1), curtain=False)

    def paint(self):
        c, x0, x1, W, base = self.c, self.x0, self.x1, self.W, self.base
        wall_h = sum(self.hs) + self.para
        deck_top = self.deck(depth=38, membrane=FELT, coping=CONCRETE, furnish=False)
        bulkhead(c, x0 + 18, deck_top + 22, 24, 14, 8, CONCRETE)
        if self.two_entries:
            bulkhead(c, x1 - 44, deck_top + 22, 24, 14, 8, CONCRETE)
        vent(c, x1 - 24, deck_top + 18, 7)
        vent(c, x0 + W // 2 - 4, deck_top + 20, 6)
        puddle(c, x0 + W // 2 + 2, deck_top + 26, FELT, self.seed)
        ax, ay = x1 - 18, deck_top + 14
        c.rect(ax, ay - 22, 1, 22, IRON[3])
        c.rect(ax - 7, ay - 20, 15, 1, ALU[1])
        c.rect(ax - 5, ay - 16, 11, 1, ALU[2])
        c.rect(ax - 3, ay - 12, 7, 1, ALU[2])

        c.rect(x0, self.top, W, wall_h, PANEL_WARM[2])
        panel_w = 32
        for i in range(self.floors):
            ft, fb = self.floor(i)
            for px in range(x0, x1, panel_w):
                pw = min(panel_w, x1 - px)
                k = h2(px // panel_w, i, self.seed + 3)
                col = PANEL_WARM[1] if k < 0.2 else PANEL_WARM[3] if k > 0.82 else PANEL_WARM[2]
                c.rect(px, ft, pw, fb - ft, col)
                c.rect(px, ft, pw, 1, PANEL_WARM[0]); c.rect(px, fb - 1, pw, 1, PANEL_WARM[4])
                if px > x0:
                    c.rect(px, ft, 1, fb - ft, PANEL_WARM[4])
        c.rect(x0, base - 10, W, 10, CONCRETE[4]); c.rect(x0, base - 10, W, 1, CONCRETE[1])
        for vx in range(x0 + 18, x1 - 20, 44):
            c.rect(vx, base - 6, 8, 4, IRON[5])
            c.rect(vx + 2, base - 6, 1, 4, IRON[3]); c.rect(vx + 5, base - 6, 1, 4, IRON[3])
        c.rect(x0, self.top, W, self.para, CONCRETE[3])
        self.coping(CONCRETE, self.top + self.para, over=1)

        balc_pal = (BALC_GREEN, BALC_BLUE, BALC_RUST, CONCRETE)
        if self.two_entries:
            entries = (x0 + W // 4, x0 + 3 * W // 4)
            bay_xs = (x0 + 18, x0 + W // 2 - 16, x0 + W // 2 + 16, x1 - 18)
            bw = 26
        elif W >= 160:
            entries = (x0 + W // 2,)
            bay_xs = (x0 + 20, x0 + 50, x1 - 50, x1 - 20)
            bw = 26
        else:
            entries = (x0 + W // 2,)
            bay_xs = (x0 + 28, x1 - 28)
            bw = 30

        for ecx in entries:
            self._entry_column(ecx)

        for i in range(self.floors):
            ft, fb = self.floor(i)
            for side, wx in enumerate(bay_xs):
                r = h2(side, i, self.seed + 19)
                on = r < 0.60
                kind = 'tv' if (on and r < 0.16) else 'warm'
                if i == 0:
                    self._flat_window(wx, fb - 12, w=min(22, bw - 4), h=24, lit_kind=kind, on=on)
                else:
                    pal = balc_pal[int(h2(side, i, self.seed + 7) * len(balc_pal))]
                    glazed = h2(side, i, self.seed + 29) < 0.28
                    self._balcony_bay(wx, ft, fb, bw=bw, panel_ramp=pal, glazed=glazed, lit_kind=kind, on=on)
        self.foot(CONCRETE)

    def build(self):
        self.paint()
        return _apply_finish(self)


# ------------------------------------------------------------------ 5. Victorian Brick Works / Factory

class FrontWorks(Block):
    """modern-works-0..2 (cells=18, 14, 10; 2 or 3 storeys): Victorian brick mill
    with projecting left clock tower, arched factory bays, carriage gateway, and
    cylindrical brick smokestack."""
    FLOORS = dict(row=2)
    H0, H1, PARA, HEAD = 62, 46, 10, 96

    def __init__(self, cells=10, storeys=2, seed=2):
        self.tw = 36 if cells <= 10 else 38 if cells <= 14 else 40
        h1 = 52 if storeys == 2 else 44
        super().__init__(dict(floors=storeys, h0=62, h1=h1, para=10, wear=0.65, roof_depth=0), 'row', cells, seed)

    def headroom(self):
        return 98

    def plan(self):
        self.door_x = self.x0 + self.tw + (self.W - self.tw) // 2
        self.door_size = (30, 48)

    def paint(self):
        c, x0, x1, W, base = self.c, self.x0, self.x1, self.W, self.base
        f0_top, _ = self.floor(0)
        top_floor_top, _ = self.floor(self.floors - 1)
        eave = top_floor_top - self.para
        tw = self.tw
        mx0 = x0 + tw

        _mill_chimney(self, x1 - 24, eave - 4, height=90)
        _pitched_roof(c, mx0 - 2, x1 + 1, eave, 22, SLATE, 'slate', ridge_over=0)

        fm.brick(c, mx0, eave, x1 - mx0, base - eave, BRICK, bond='flemish')
        fm.ashlar(c, x0, base - 8, W, 8, RAMPS['grey-limestone'], 8, 18)
        c.rect(x0, base - 9, W, 1, LIMESTONE[1]); c.rect(x0, base - 8, W, 1, LIMESTONE[4])

        c.rect(mx0 - 1, eave - 2, x1 - mx0 + 3, 1, LIMESTONE[0])
        c.rect(mx0 - 1, eave - 1, x1 - mx0 + 3, 2, LIMESTONE[2])
        c.rect(mx0 - 1, eave + 1, x1 - mx0 + 3, 1, LIMESTONE[5])
        c.rect(mx0, top_floor_top - 3, x1 - mx0 + 1, 1, BRICK[1])
        c.rect(mx0, top_floor_top - 2, x1 - mx0 + 1, 2, BRICK[3])
        for dx in range(mx0 + 2, x1 - 3, 5):
            c.rect(dx, top_floor_top, 3, 2, BRICK[2]); c.rect(dx + 3, top_floor_top, 2, 2, BRICK[6])
        op.cast(c, mx0, top_floor_top + 2, x1 - mx0, 3, 0.64)
        for i in range(self.floors - 1):
            ft, _ = self.floor(i)
            fv.ledge(c, mx0, ft - 3, x1 - mx0 + 1, LIMESTONE, d=3)

        mw = x1 - mx0
        bays = 4 if mw < 160 else 5 if mw < 220 else 6
        bw = mw // bays
        for k in range(bays + 1):
            px = mx0 + k * bw - (4 if k == bays else 0 if k == 0 else 2)
            c.rect(px, top_floor_top, 4, base - 9 - top_floor_top, BRICK[3])
            c.rect(px, top_floor_top, 1, base - 9 - top_floor_top, BRICK[1])
            c.rect(px + 3, top_floor_top, 1, base - 9 - top_floor_top, BRICK[5])
            if k < bays:
                cast_right(c, px + 4, top_floor_top + 2, base - 11 - top_floor_top, 2, 0.78)

        # Upper storeys: arched multi-pane factory windows across all bays
        for i in range(1, self.floors):
            ft, fb = self.floor(i)
            wh = min(30, (fb - ft) - 18)
            for b in range(bays):
                wx = mx0 + b * bw + bw // 2
                r = h2(b, i, self.seed + 7)
                _multi_pane_window(self, wx, fb - 9, w=min(22, bw - 10), h=wh, frame=IRON,
                                   arch_ramp=BRICK_DARK, trim=LIMESTONE, cols=3, rows=4,
                                   lit_kind='dim' if r > 0.6 else 'warm', on=r < 0.78)

        # Ground storey: windows flanking the grand arched carriage gateway
        dcx = self.door_x
        dw, dh = 30, 48
        for b in range(bays):
            wx = mx0 + b * bw + bw // 2
            if abs(wx - dcx) > dw // 2 + 12:
                _multi_pane_window(self, wx, base - 16, w=min(22, bw - 10), h=32, frame=IRON,
                                   arch_ramp=BRICK_DARK, trim=LIMESTONE, cols=3, rows=4, lit_kind='warm', on=True)

        dx0, dy0 = dcx - dw // 2, base - dh
        R = dw // 2
        spring = dy0 + R
        for yy in range(dy0 - 4, base):
            for xx in range(dx0 - 4, dx0 + dw + 4):
                inside = (xx >= dx0 and xx < dx0 + dw and yy >= spring) or (yy < spring and math.hypot(xx + 0.5 - dcx, yy + 0.5 - spring) <= R)
                ring = (xx >= dx0 - 4 and xx < dx0 + dw + 4 and yy >= spring) or (yy < spring and math.hypot(xx + 0.5 - dcx, yy + 0.5 - spring) <= R + 4)
                if ring and not inside:
                    col = LIMESTONE[1] if xx < dcx else LIMESTONE[3]
                    if yy < spring and int(math.atan2(spring - yy, xx - dcx) / 0.35 + 20) % 2:
                        col = LIMESTONE[2 if xx < dcx else 4]
                    c.p(xx, yy, col)
                elif inside:
                    c.p(xx, yy, OAK[6])
        for yy in range(dy0 + 2, base - 2):
            for xx in range(dx0 + 2, dx0 + dw - 2):
                if yy >= spring or math.hypot(xx + 0.5 - dcx, yy + 0.5 - spring) <= R - 2:
                    col = OAK[6] if xx == dcx else OAK[5] if (xx - dx0) % 4 == 0 else OAK[2] if (xx - dx0) % 4 == 1 else OAK[3]
                    c.p(xx, yy, col)
        for ry in (spring + 4, base - 12):
            c.rect(dx0 + 2, ry, 8, 2, IRON[4]); c.p(dx0 + 4, ry, IRON[2])
            c.rect(dx0 + dw - 10, ry, 8, 2, IRON[4]); c.p(dx0 + dw - 5, ry, IRON[2])
        c.rect(dcx - 3, spring + 14, 2, 4, IRON[2]); c.rect(dcx + 2, spring + 14, 2, 4, IRON[2])
        c.rect(dx0 - 4, base - 2, dw + 8, 2, LIMESTONE[1]); c.rect(dx0 - 4, base, dw + 8, 2, LIMESTONE[4])
        _enamel_lamp(self, dcx, dy0 - 7)

        # Left projecting Victorian brick clock tower
        ttop = eave - 34
        fm.brick(c, x0, ttop, tw, base - 8 - ttop, BRICK, bond='flemish')
        for qy in range(ttop + 4, base - 12, 10):
            qw = 5 if ((qy - ttop) // 10) % 2 == 0 else 3
            raised(c, x0, qy, qw, 6, LIMESTONE, 0, 2, 4)
            raised(c, x0 + tw - qw, qy, qw, 6, LIMESTONE, 1, 2, 4)
        cast_right(c, x0 + tw, ttop + 8, base - 8 - ttop - 8, 3, 0.68)
        for i in range(self.floors - 1):
            ft, _ = self.floor(i)
            fv.ledge(c, x0 - 1, ft - 3, tw + 2, LIMESTONE, d=3)
        fv.ledge(c, x0 - 1, eave - 2, tw + 2, LIMESTONE, d=3)
        fv.cornice(c, x0, ttop - 2, tw, LIMESTONE, over=2)

        tcx = x0 + tw // 2
        cap_h = 22
        cap_top = ttop - 2 - cap_h
        for yy in range(cap_top, ttop - 2):
            t = (yy - cap_top) / max(1, cap_h - 1)
            hw = round(2 + (tw // 2) * t)
            course, ly = divmod(yy - cap_top, 4)
            for xx in range(tcx - hw, tcx + hw + 1):
                bi = 2 if xx < tcx else 4
                col = SLATE[bi - 1] if ly == 0 else SLATE[bi + 1] if ly == 3 or (xx + course * 3) % 6 == 0 else SLATE[bi]
                c.p(xx, yy, col)
            c.p(tcx - hw, yy, SLATE[0]); c.p(tcx + hw, yy, SLATE[5]); c.p(tcx, yy, SLATE[1])
        c.rect(tcx - 3, cap_top - 2, 7, 2, IRON[3]); c.rect(tcx - 3, cap_top - 2, 7, 1, IRON[1])
        c.rect(tcx, cap_top - 11, 1, 9, IRON[3]); c.rect(tcx - 3, cap_top - 8, 7, 1, GOLD[1]); c.p(tcx, cap_top - 12, GOLD[0])

        self.clock_disc = _paint_clock(self, tcx, ttop + 16, R=7)
        for i in range(1, self.floors):
            ft, fb = self.floor(i)
            _multi_pane_window(self, tcx, fb - 10, w=12, h=min(24, (fb - ft) - 16), frame=IRON,
                               arch_ramp=None, trim=LIMESTONE, cols=2, rows=3, lit_kind='dim', on=(i == 1))
        tdx, tdw, tdh = tcx - 8, 16, 40
        tdy = base - tdh
        c.rect(tdx - 2, tdy - 4, tdw + 4, 4, LIMESTONE[2]); c.rect(tdx - 2, tdy - 4, tdw + 4, 1, LIMESTONE[0])
        c.rect(tdx, tdy, tdw, tdh - 2, OAK[5]); c.rect(tdx + 2, tdy + 2, tdw - 4, tdh - 4, OAK[3])
        c.rect(tdx + 2, tdy + 4, tdw - 4, 10, GLASS[3]); c.rect(tdx + 2, tdy + 4, tdw - 4, 4, GLASS[2])
        self.panes.append((tdx + 2, tdy + 4, tdw - 4, 10, 'warm', True))
        c.rect(tdx + tdw - 5, tdy + 22, 2, 3, GOLD[1])
        self.foot(RAMPS['grey-limestone'])

    def build(self):
        self.paint()
        im = _apply_finish(self)
        _glow_clock(self, self.clock_disc)
        return im


# ------------------------------------------------------------------ 6. Victorian Town Railway Station

class FrontStationTown(Block):
    """modern-station-town-small/medium-0..1 (cells=10, 14): Victorian country/town
    railway station with gabled stationmaster's house and scalloped booking-hall canopy."""
    FLOORS = dict(row=2)
    H0, H1, PARA, HEAD = 60, 44, 0, 56

    def __init__(self, cells=10, look='brick', seed=0):
        self.look = look
        self.house_w = 64 if cells <= 10 else 72
        super().__init__(dict(floors=2, para=0, wear=0.45, roof_depth=0), 'row', cells, seed)

    def headroom(self):
        return 58

    def plan(self):
        self.door_x = self.x0 + self.house_w + (self.W - self.house_w) // 2
        self.door_size = (26, 44)

    def paint(self):
        c, x0, x1, W, base = self.c, self.x0, self.x1, self.W, self.base
        hw = self.house_w
        hx1 = x0 + hw
        hall_w = x1 - hx1
        eave_hall = base - self.hs[0]
        eave_house = base - self.hs[0] - self.hs[1]
        wall_ramp = BUFF if self.look == 'stock' else BRICK
        trim_col = AWNING_GREEN if self.look in ('green', 'stock') else AWNING_RED
        door_col = AWNING_GREEN if self.look in ('green', 'stock') else OXBLOOD

        rtop_hall = _pitched_roof(c, hx1 - 2, x1 + 3, eave_hall, 32, SLATE, 'slate', ridge_over=0)
        _brick_stack(c, hx1 + 16, rtop_hall + 15, 10, 14, wall_ramp, LIMESTONE, pots=2)
        _brick_stack(c, x1 - 24, rtop_hall + 15, 10, 14, wall_ramp, LIMESTONE, pots=2)
        self.smoke.append([hx1 + 21, rtop_hall - 7, 'chimney'])
        self.smoke.append([x1 - 19, rtop_hall - 7, 'chimney'])

        fm.brick(c, hx1, eave_hall, hall_w, self.hs[0], wall_ramp, bond='flemish')
        fm.ashlar(c, hx1, base - 7, hall_w, 7, RAMPS['grey-limestone'], 7, 16)
        c.rect(hx1, base - 8, hall_w, 1, LIMESTONE[1])
        for qy in range(eave_hall + 4, base - 10, 10):
            qw = 5 if ((qy - eave_hall) // 10) % 2 == 0 else 3
            raised(c, x1 - qw, qy, qw, 6, LIMESTONE, 1, 2, 4)

        dcx = self.door_x
        dw, dh = 26, 44
        dx0, dy0 = dcx - dw // 2, base - dh
        c.rect(dx0 - 3, dy0 - 3, dw + 6, dh + 3, LIMESTONE[2])
        c.rect(dx0 - 3, dy0 - 3, dw + 6, 1, LIMESTONE[0])
        c.rect(dx0 + dw + 2, dy0 - 3, 1, dh + 3, LIMESTONE[4])
        c.rect(dx0, dy0, dw, dh - 2, door_col[5])
        c.rect(dx0 + 1, dy0 + 1, dw - 2, dh - 3, door_col[3])
        c.rect(dcx, dy0 + 1, 1, dh - 3, door_col[6])
        for gx in (dx0 + 3, dcx + 2):
            op.glass(c, gx, dy0 + 4, 9, 16)
            op.reveal(c, gx, dy0 + 4, 9, 16, 1)
            self.panes.append((gx, dy0 + 4, 9, 16, 'warm', True))
            c.rect(gx, dy0 + 24, 9, 12, door_col[4])
            c.rect(gx, dy0 + 24, 9, 1, door_col[5]); c.rect(gx, dy0 + 35, 9, 1, door_col[2])
        c.rect(dcx - 3, dy0 + 21, 2, 3, GOLD[1]); c.rect(dcx + 2, dy0 + 21, 2, 3, GOLD[1])
        c.rect(dx0 - 4, base - 2, dw + 8, 2, LIMESTONE[1]); c.rect(dx0 - 4, base, dw + 8, 2, LIMESTONE[4])

        # Ticket windows flanking booking-hall entrance (1 each side at small, 2 each side at medium)
        wing_l, wing_r = (hx1 + 8, dx0 - 6), (dx0 + dw + 6, x1 - 8)
        per_side = 2 if hall_w >= 130 else 1
        for a, b_end in (wing_l, wing_r):
            for k in range(per_side):
                wx = a + round((b_end - a) * (k + 0.5) / per_side)
                fv.light(self, wx, base - 13, 16, 25, WHITE, head='round', ring=LIMESTONE, on=True)
                fv.ledge(c, wx - 10, base - 13, 20, LIMESTONE, d=3)

        cy = eave_hall + 2
        for dy in range(10):
            yy = cy - 4 + dy
            for xx in range(hx1 - 1, x1 + 4):
                c.p(xx, yy, SLATE[2 if dy < 4 else 3] if (xx - hx1) % 6 != 0 else ALU[1])
        c.rect(hx1 - 1, cy - 4, hall_w + 5, 1, ALU[0])
        c.rect(hx1 - 1, cy + 6, hall_w + 5, 2, trim_col[3]); c.rect(hx1 - 1, cy + 6, hall_w + 5, 1, trim_col[1])
        for xx in range(hx1, x1 + 3):
            u = (xx - hx1) % 4
            vh = 5 if u in (1, 2) else 3
            col = AWNING_CREAM[1] if ((xx - hx1) // 4) % 2 == 0 else trim_col[2]
            c.rect(xx, cy + 8, 1, vh, col); c.p(xx, cy + 8 + vh, trim_col[5])
        for col_x in (hx1 + 6, x1 - 4):
            c.rect(col_x, cy + 12, 3, base - (cy + 12), IRON[3])
            c.rect(col_x, cy + 12, 1, base - (cy + 12), IRON[1])
            c.rect(col_x - 2, cy + 12, 7, 3, IRON[2]); c.rect(col_x - 1, cy + 15, 5, 2, IRON[4])
        op.cast(c, hx1, cy + 13, hall_w, 7, 0.54)
        self.clock_disc = _paint_clock(self, dcx, cy + 3, R=7)
        for lx in (hx1 + 26, x1 - 26):
            c.rect(lx, cy + 11, 1, 3, IRON[4]); c.rect(lx - 2, cy + 14, 5, 2, IRON[3])
            c.rect(lx - 1, cy + 16, 3, 2, GOLD[0]); self.lamp(lx, cy + 16, 'warm')

        # Left 2-storey gabled stationmaster's house
        hcx = x0 + hw // 2
        fm.brick(c, x0, eave_house, hw, base - eave_house, wall_ramp, bond='flemish')
        fm.ashlar(c, x0, base - 7, hw, 7, RAMPS['grey-limestone'], 7, 16)
        c.rect(x0, base - 8, hw, 1, LIMESTONE[1])
        fv.ledge(c, x0 - 1, eave_hall - 2, hw + 2, LIMESTONE, d=3)
        cast_right(c, hx1, eave_hall + 10, base - eave_hall - 10, 3, 0.70)
        for qy in range(eave_house + 4, base - 10, 10):
            qw = 5 if ((qy - eave_house) // 10) % 2 == 0 else 3
            raised(c, x0, qy, qw, 6, LIMESTONE, 0, 2, 4)
            raised(c, hx1 - qw, qy, qw, 6, LIMESTONE, 1, 2, 4)

        gable_h, ridge_depth = 34, 16
        for xx in range(x0 - 2, hx1 + 3):
            dist = abs(xx - hcx) / (hw / 2 + 2)
            fy = eave_house - round(gable_h * max(0.0, 1 - dist))
            bi = 2 if xx < hcx else 4
            for dy in range(ridge_depth):
                yy = fy - dy
                course, ly = divmod(abs(xx - hcx), 6)
                col = SLATE[bi - 1] if ly == 0 else SLATE[bi + 1] if ly == 5 or (dy + course * 3) % 8 == 0 else SLATE[bi]
                c.p(xx, yy, col)
            for yy in range(fy + 2, eave_house + 1):
                row = (yy - (eave_house - gable_h)) // 3
                c.p(xx, yy, wall_ramp[4] if ((yy - (eave_house - gable_h)) % 3 == 2 or (xx + (row % 2) * 3) % 6 == 0) else wall_ramp[3])
            c.p(xx, fy - 1, CREAM[0]); c.p(xx, fy, CREAM[1]); c.p(xx, fy + 1, CREAM[3]); c.p(xx, fy + 2, BRICK_DARK[5])
        for dy in range(ridge_depth):
            yy = eave_house - gable_h - dy
            c.p(hcx - 1, yy, SLATE[0]); c.p(hcx, yy, SLATE[2]); c.p(hcx + 1, yy, SLATE[4])
        c.rect(hcx, eave_house - gable_h - 9, 1, 9, CREAM[1]); c.rect(hcx - 1, eave_house - gable_h - 6, 3, 2, CREAM[0])
        _brick_stack(c, hx1 - 21, eave_house - 22, 9, 15, wall_ramp, LIMESTONE, pots=1)
        self.smoke.append([hx1 - 17, eave_house - 44, 'chimney'])

        fv.light(self, hcx, eave_house - 5, 10, 16, WHITE, head='point', ring=LIMESTONE, on=False)
        for wx, on in ((hcx - 13, True), (hcx + 13, False)):
            fv.light(self, wx, eave_hall - 8, 14, 26, WHITE, head='round', ring=LIMESTONE, on=on)
            fv.ledge(c, wx - 9, eave_hall - 8, 18, LIMESTONE, d=2)
        bw = 36
        bx, by, bh = hcx - bw // 2, base - 42, 28
        for dy in range(6):
            ins = 5 - dy
            c.rect(bx - 2 + ins, by - 6 + dy, bw + 4 - 2 * ins, 1, SLATE[1 if dy < 2 else 3 if dy < 5 else 5])
        c.rect(bx - 2, by, bw + 4, 2, WHITE[1]); c.rect(bx - 2, by, bw + 4, 1, WHITE[0])
        c.rect(bx, by + 2, bw, bh, WHITE[2])
        for gx, gw in ((bx + 2, 9), (bx + 13, 10), (bx + 25, 9)):
            op.glass(c, gx, by + 4, gw, bh - 6); op.reveal(c, gx, by + 4, gw, bh - 6, 1)
            c.rect(gx, by + 11, gw, 1, WHITE[1])
            self.panes.append((gx, by + 4, gw, bh - 6, 'warm', True))
        c.rect(bx - 2, by + bh, bw + 4, 2, LIMESTONE[1]); c.rect(bx - 2, by + bh, bw + 4, 1, LIMESTONE[0])
        fm.brick(c, bx, by + bh + 2, bw, base - 7 - (by + bh + 2), wall_ramp)
        op.cast(c, bx - 1, by + bh + 2, bw + 2, 3, 0.66)
        self.foot(RAMPS['grey-limestone'])

    def build(self):
        self.paint()
        im = _apply_finish(self)
        _glow_clock(self, self.clock_disc)
        return im


# ------------------------------------------------------------------ 7. Curtain-Wall Office Tower

class FrontCurtainTower(Block):
    """modern-curtain-tower-0..2 (cells=6, 8, 8): International Style office
    tower in green, blue or bronze architectural glass with travertine lobby
    and walkable mechanical roof deck."""
    FLOORS = dict(row=6)
    H0, H1, PARA, HEAD = 60, 36, 8, 34
    DEPTH = dict(row=36)
    EDGE = True

    def __init__(self, cells=6, storeys=6, tint='green', seed=5):
        self.glass_ramp = TINT[tint]
        self.bronze = tint == 'bronze'
        self.mullion = BRONZE if self.bronze else ALU
        self.spandrel = SPANDREL_BRONZE if self.bronze else SPANDREL
        h1 = 38 if storeys <= 6 else 34 if storeys <= 8 else 32
        super().__init__(dict(floors=storeys, h0=60, h1=h1, para=8, wear=0.15, roof_depth=36), 'row', cells, seed)

    def plan(self):
        self.door_x = self.x0 + self.W // 2
        self.door_size = (24, 44)

    def paint(self):
        c, x0, x1, W, base = self.c, self.x0, self.x1, self.W, self.base
        cx = x0 + W // 2
        f0_top, _ = self.floor(0)
        G, M, SP = self.glass_ramp, self.mullion, self.spandrel

        deck_top = self.deck(depth=36, membrane=FELT, coping=CONCRETE, furnish=False)
        pw = 44 if W <= 96 else 64
        ph, pd = 18, 12
        px0, py = cx - pw // 2, deck_top + 24
        unit(c, px0, py, pw, ph, pd, DOVE, louvres=True, fan=False)
        cast_right(c, px0 + pw, py - ph + 1, ph, 4, 0.62)
        op.cast(c, px0 + 1, py, pw + 2, 3, 0.65)
        vent(c, x0 + 12, deck_top + 22, 6)
        puddle(c, x1 - 24, deck_top + 27, FELT, self.seed)
        mx = px0 + pw - 8
        mtop = py - ph - pd - 12
        c.rect(mx, mtop, 1, 13, ALU[2])
        c.rect(mx - 1, mtop - 2, 3, 2, LANTERN_RED[1])
        self.overlays.append(['beacon', mx - 1, mtop - 2])
        self.beacon_pt = (mx, mtop - 1)

        top_wall = self.top
        c.rect(x0, top_wall, W, f0_top - top_wall, SP[4])
        c.rect(x0, top_wall, W, self.para, M[2])
        c.rect(x0, top_wall, W, 1, M[0]); c.rect(x0, top_wall + self.para - 1, W, 1, M[4])
        op.cast(c, x0, top_wall + self.para, W, 2, 0.68)

        pier_w = 4
        n_bays = 4 if W <= 96 else 5
        bay_w = (W - 2 * pier_w) // n_bays
        for i in range(1, self.floors):
            ft, fb = self.floor(i)
            sp_h = 10
            gl_h = (fb - ft) - sp_h
            sy = fb - sp_h
            c.rect(x0, sy, W, sp_h, SP[4])
            c.rect(x0, sy, W, 1, M[1]); c.rect(x0, sy + 1, W, 1, SP[3]); c.rect(x0, fb - 1, W, 1, SP[6])
            floor_lit = h2(i, 3, self.seed + 17) < 0.62
            for b in range(n_bays):
                bx = x0 + pier_w + b * bay_w
                gx, gy, gw, gh = bx + 2, ft + 1, bay_w - 4, gl_h - 1
                k = h2(b, i, self.seed + 11)
                c.rect(gx, gy, gw, gh, G[3 if k < 0.7 else 4])
                c.rect(gx, gy, gw, gh // 3, G[2 if k < 0.7 else 3])
                if k > 0.65:
                    c.rect(gx, gy, gw, 5, DOVE[2]); c.rect(gx, gy + 5, gw, 1, DOVE[4])
                if (i + b) % 4 == 1:
                    c.rect(gx + 2, gy + 3, 4, 1, G[1]); c.rect(gx + 3, gy + 4, 3, 1, G[0]); c.rect(gx + 2, gy + 5, 2, 1, G[1])
                c.rect(gx, gy, gw, 1, SP[6]); c.rect(gx, gy, 1, gh, SP[5])
                c.rect(bx + bay_w // 2, ft, 1, gl_h, M[2]); c.rect(bx + bay_w // 2 + 1, ft, 1, gl_h, M[4])
                self.panes.append((gx, gy, gw, gh, 'office', floor_lit and h2(b, i, self.seed + 23) < 0.82))

        for b in range(n_bays + 1):
            mx_b = x0 + pier_w + b * bay_w - (1 if b > 0 else 0)
            c.rect(mx_b, top_wall + self.para, 2, f0_top - (top_wall + self.para), M[2])
            c.rect(mx_b, top_wall + self.para, 1, f0_top - (top_wall + self.para), M[0])
        c.rect(x0, top_wall + self.para, pier_w, f0_top - (top_wall + self.para), M[2])
        c.rect(x0, top_wall + self.para, 1, f0_top - (top_wall + self.para), M[0])
        c.rect(x1 - pier_w, top_wall + self.para, pier_w, f0_top - (top_wall + self.para), M[3])
        c.rect(x1 - 1, top_wall + self.para, 1, f0_top - (top_wall + self.para), M[5])

        c.rect(x0 - 1, f0_top - 4, W + 2, 8, TRAV[2])
        c.rect(x0 - 1, f0_top - 4, W + 2, 1, TRAV[0]); c.rect(x0 - 1, f0_top + 3, W + 2, 1, TRAV[4])
        op.cast(c, x0, f0_top + 4, W, 4, 0.60)
        lp = 10
        for px, hi in ((x0, True), (x1 - lp, False)):
            c.rect(px, f0_top + 4, lp, base - (f0_top + 4), TRAV[2])
            c.rect(px, f0_top + 4, 2 if hi else 1, base - (f0_top + 4), TRAV[0])
            c.rect(px + lp - 1, f0_top + 4, 1, base - (f0_top + 4), TRAV[4])
            for jy in range(f0_top + 14, base - 4, 12):
                c.rect(px, jy, lp, 1, TRAV[3])

        lx0, lw = x0 + lp, W - 2 * lp
        ly0, lh = f0_top + 4, base - (f0_top + 4)
        c.rect(lx0, ly0, lw, lh, SP[5])
        c.rect(lx0 + 2, ly0 + 2, lw - 4, lh - 4, G[4])
        for sx in range(lx0 + 6, lx0 + lw - 10, 14):
            c.rect(sx, ly0 + 5, 8, 2, CREAM[0])
        c.rect(lx0 + 6, base - 16, 16, 12, OAK[4]); c.rect(lx0 + 6, base - 16, 16, 2, TRAV[1])
        reflect(c, lx0 + 2, ly0 + 2, lw - 4, lh - 4, GLASS, self.seed + 7)
        dx0, dw, dh = cx - 12, 24, 44
        dy0 = base - dh
        for mx_l in (dx0 - 2, dx0 + dw):
            c.rect(mx_l, ly0, 2, lh, M[2]); c.rect(mx_l, ly0, 1, lh, M[0])
        c.rect(dx0 - 6, dy0 - 5, dw + 12, 2, M[0])
        c.rect(dx0 - 6, dy0 - 3, dw + 12, 3, M[2])
        c.rect(dx0 - 6, dy0, dw + 12, 1, M[5])
        op.cast(c, dx0 - 5, dy0 + 1, dw + 10, 4, 0.56)
        c.rect(dx0, dy0, dw, dh, M[3]); c.rect(dx0, dy0, dw, 1, M[1])
        c.rect(dx0 + 2, dy0 + 2, dw - 4, dh - 6, G[3])
        c.rect(cx, dy0, 1, dh, M[4])
        c.rect(cx - 3, dy0 + 22, 2, 6, ALU[0]); c.rect(cx + 2, dy0 + 22, 2, 6, ALU[0])
        c.rect(dx0, base - 4, dw, 4, M[4])
        for lxx in (cx - 6, cx + 6):
            c.rect(lxx, dy0 + 1, 2, 1, GOLD[0]); self.lamp(lxx, dy0 + 2, 'warm')

        self.panes.append((lx0 + 2, ly0 + 2, dx0 - lx0 - 4, lh - 6, 'warm', True))
        self.panes.append((dx0 + dw + 2, ly0 + 2, lx0 + lw - (dx0 + dw) - 4, lh - 6, 'warm', True))
        self.panes.append((dx0 + 2, dy0 + 2, dw // 2 - 2, dh - 6, 'shop', True))
        self.panes.append((cx + 1, dy0 + 2, dw // 2 - 3, dh - 6, 'shop', True))
        self.foot(GRANITE)

    def build(self):
        self.paint()
        im = _apply_finish(self, deep_edge=True)
        bx, by = self.beacon_pt
        g = self.night.load()
        for dy in range(-2, 3):
            for dx in range(-2, 3):
                d = abs(dx) + abs(dy)
                if d <= 2 and 0 <= bx + dx < self.night.width and 0 <= by + dy < self.night.height:
                    g[bx + dx, by + dy] = (255, 86, 72, 255 if d == 0 else 150 if d == 1 else 65)
        return im


# ------------------------------------------------------------------ 8. Meiji/Taisho Japanese Machiya & Dozo

class FrontMachiya(Block):
    """modern-machiya-0..5 (cells=5..7): Meiji/Taisho merchant townhouse or
    kura-zukuri dozo storehouse shop, built on front_sinitic's smoked-kawara
    tiles, koshi lattices, mushiko-mado / renji-goshi uppers, noren & chochin."""
    FLOORS = dict(row=2)
    H0, H1, PARA, HEAD = 56, 38, 0, 48

    def __init__(self, cells=5, wood='dark', upper='mushiko', shop=True, dozo=False, seed=0):
        self.wood_kind = wood
        self.upper_kind = upper
        self.shop = shop
        self.dozo = dozo
        super().__init__(dict(floors=2, para=0, wear=0.35, roof_depth=0), 'row', cells, seed)
        self.roof_rise = 36 if dozo else 32

    def headroom(self):
        return 54 if self.dozo else 50

    def plan(self):
        self.door_x = self.x0 + (self.W // 2 if not self.shop else 23)
        self.door_size = (26 if not self.shop else 34, 44)

    def _kawara_band(self, L, R, eave, rise, ridge=True, heavy=False):
        c = self.c
        T = fs.TILE_DARK
        top = eave - rise
        for yy in range(top, eave):
            for xx in range(L, R):
                c.p(xx, yy, fs.tile(xx - L, yy - top, T))
        for xx in range(L, R - 3, fs.PITCH):
            c.rect(xx, eave - 3, 4, 3, T[2])
            c.rect(xx + 1, eave - 3, 2, 1, T[0])
            c.rect(xx + 1, eave - 2, 2, 1, T[1])
            c.rect(xx, eave, 4, 1, T[6])
            c.rect(xx + 4, eave - 1, 2, 2, T[7])
        c.rect(L, eave + 1, R - L, 1, T[7])
        op.cast(c, L + 1, eave + 2, R - L - 2, 5, 0.56)
        if ridge:
            rh = 6 if heavy else 4
            c.rect(L - 1, top - rh, R - L + 2, 1, T[0])
            c.rect(L - 1, top - rh + 1, R - L + 2, rh - 2, T[2])
            c.rect(L - 1, top - 1, R - L + 2, 2, T[5])
            for ox in (L - 1, R - 4):
                c.rect(ox, top - rh - 3, 5, rh + 2, T[2])
                c.rect(ox, top - rh - 3, 5, 1, T[0])
                c.rect(ox + 1, top - rh - 1, 3, 2, T[1])
                c.rect(ox + 4, top - rh - 2, 1, rh + 1, T[6])
        return top - 4

    def _koshi_panel(self, lx0, ly0, lw, lh, W_TIM):
        c = self.c
        PAPER = fs.PAPER
        c.rect(lx0 - 1, ly0 - 1, lw + 2, lh + 2, W_TIM[6])
        c.rect(lx0, ly0, lw, lh, PAPER[2])
        c.rect(lx0, ly0, lw, 4, PAPER[4])
        for xx in range(lx0, lx0 + lw, 3):
            c.rect(xx, ly0, 2, lh, W_TIM[3])
            c.rect(xx, ly0, 1, lh, W_TIM[2])
            sx = xx + 2
            if sx < lx0 + lw:
                for yy in range(ly0 + 4, ly0 + lh):
                    if yy not in (ly0 + 10, ly0 + 11, ly0 + lh - 10, ly0 + lh - 9):
                        self.slit_px.append((sx, yy, (255, 212, 126, 235)))
        for ry in (ly0 + 10, ly0 + lh - 10):
            c.rect(lx0, ry, lw, 2, W_TIM[4]); c.rect(lx0, ry, lw, 1, W_TIM[2])

    def paint(self):
        c, x0, x1, W, base = self.c, self.x0, self.x1, self.W, self.base
        W_TIM = BENGARA if self.wood_kind == 'bengara' else fs.DARK_TIMBER
        S_WALL = KURO_SHIKKUI if self.dozo else fs.WHITE
        NOREN = fs.CLOTH['red'] if self.wood_kind == 'bengara' else fs.CLOTH['indigo']
        PAPER = fs.PAPER
        f0_top, _ = self.floor(0)
        f1_top, _ = self.floor(1)
        self.slit_px = []
        self.lantern_pt = None

        # 1) Upper floor
        fm.render(c, x0, f1_top, W, self.hs[1], S_WALL)
        if self.dozo:
            # Fireproof kura-zukuri storehouse: thick stepped cornice & twin heavy fire-shutter windows!
            c.rect(x0, f1_top, W, 4, KURO_SHIKKUI[1])
            c.rect(x0, f1_top + 4, W, 2, KURO_SHIKKUI[5])
            for mx in (x0 + 16, x1 - 40):
                mw, mh, my = 24, 22, f1_top + 10
                # white shikkui stepped surround + heavy black lacquered kannon-biraki shutters open!
                c.rect(mx - 3, my - 2, mw + 6, mh + 4, fs.WHITE[1])
                c.rect(mx - 2, my - 1, mw + 4, mh + 2, KURO_SHIKKUI[4])
                c.rect(mx, my, mw, mh, PAPER[2])
                for bx in range(mx + 3, mx + mw - 1, 4):
                    c.rect(bx, my, 2, mh, IRON[4])
                    for yy in range(my + 2, my + mh - 1):
                        if bx - 1 >= mx:
                            self.slit_px.append((bx - 1, yy, (255, 210, 124, 230)))
                # thick fire shutters folded back on each side
                c.rect(mx - 7, my, 5, mh, KURO_SHIKKUI[2]); c.rect(mx - 7, my, 1, mh, KURO_SHIKKUI[0])
                c.rect(mx + mw + 2, my, 5, mh, KURO_SHIKKUI[3]); c.rect(mx + mw + 6, my, 1, mh, KURO_SHIKKUI[5])
        else:
            n_u = 2 if W < 104 else 3
            post_xs = [x0 + round(W * k / n_u) - (4 if k == n_u else 0 if k == 0 else 2) for k in range(n_u + 1)]
            for px in post_xs:
                c.rect(px, f1_top, 4, self.hs[1], W_TIM[3])
                c.rect(px, f1_top, 1, self.hs[1], W_TIM[1]); c.rect(px + 3, f1_top, 1, self.hs[1], W_TIM[5])
            c.rect(x0, f1_top, W, 3, W_TIM[4])
            c.rect(x0, f0_top - 3, W, 3, W_TIM[3]); c.rect(x0, f0_top - 3, W, 1, W_TIM[1])
            for k in range(n_u):
                a, b_end = post_xs[k] + 5, post_xs[k + 1] - 1
                mw = max(16, b_end - a - 4)
                mx, my, mh = a + (b_end - a - mw) // 2, f1_top + 10, 20
                if self.upper_kind == 'lattice':
                    c.rect(mx - 1, my - 1, mw + 2, mh + 2, W_TIM[5])
                    c.rect(mx, my, mw, mh, PAPER[3])
                    for bx in range(mx, mx + mw, 3):
                        c.rect(bx, my, 2, mh, W_TIM[3]); c.rect(bx, my, 1, mh, W_TIM[2])
                        if k == 0 and bx + 2 < mx + mw:
                            for yy in range(my + 3, my + mh - 1):
                                self.slit_px.append((bx + 2, yy, (255, 208, 120, 225)))
                else:
                    c.rect(mx - 2, my - 2, mw + 4, mh + 4, S_WALL[3])
                    c.rect(mx - 2, my - 2, mw + 4, 1, S_WALL[0]); c.rect(mx - 2, my + mh + 1, mw + 4, 1, S_WALL[5])
                    c.rect(mx, my, mw, mh, PAPER[3]); c.rect(mx, my, mw, 3, W_TIM[6])
                    for bx in range(mx + 2, mx + mw - 1, 4):
                        c.rect(bx, my, 2, mh, S_WALL[2]); c.rect(bx, my, 1, mh, S_WALL[0]); c.rect(bx + 2, my, 1, mh, S_WALL[5])
                    if k == 0:
                        for xx in range(mx, mx + mw):
                            if (xx - mx) % 4 == 1:
                                for yy in range(my + 3, my + mh):
                                    self.slit_px.append((xx, yy, (255, 208, 120, 230)))
            if self.shop:
                kx, ky = x1 - 11, f1_top + 9
                c.rect(kx, ky, 7, 18, OAK[3]); c.rect(kx, ky, 7, 1, OAK[1]); c.rect(kx + 6, ky, 1, 18, OAK[5])
                for cy_s in (ky + 4, ky + 9, ky + 14):
                    c.rect(kx + 2, cy_s, 3, 2, INK[4])

        self._kawara_band(x0 - 3, x1 + 3, f1_top + 2, self.roof_rise, ridge=True, heavy=self.dozo)

        # 2) Ground floor
        c.rect(x0, f0_top, W, self.hs[0], W_TIM[4])
        fm.ashlar(c, x0, base - 6, W, 6, fs.STONE, 6, 16)
        c.rect(x0, base - 7, W, 1, fs.STONE[1])

        if self.shop:
            dx0, dw, dh = x0 + 6, 34, 44
            dy0 = base - dh
            self._koshi_panel(x0 + 44, f0_top + 11, W - 48, base - 7 - (f0_top + 11), W_TIM)
            c.rect(dx0, dy0, dw, dh, W_TIM[6]); c.rect(dx0 + 2, dy0 + 2, dw - 4, dh - 2, OAK[5])
            c.rect(dx0 + 2, dy0 + 2, 14, dh - 2, W_TIM[3])
            c.rect(dx0 + 4, dy0 + 4, 10, 22, PAPER[1])
            for py in range(dy0 + 8, dy0 + 26, 5):
                c.rect(dx0 + 4, py, 10, 1, W_TIM[4])
            c.rect(dx0 + 9, dy0 + 4, 1, 22, W_TIM[4])
            self.panes.append((dx0 + 4, dy0 + 4, 10, 22, 'warm', True))
            c.rect(dx0 + 17, dy0 + 14, 15, dh - 14, fs.VOID)
            c.rect(dx0 + 18, base - 5, 13, 3, OAK[3]); c.rect(dx0 + 18, base - 5, 13, 1, OAK[1])
            self.panes.append((dx0 + 17, dy0 + 15, 15, dh - 20, 'dim', True))
            ny, nh = dy0 + 1, 16
            c.rect(dx0 - 1, ny - 1, dw + 2, 2, OAK[2])
            for p_i in range(3):
                px = dx0 + 1 + p_i * 11
                c.rect(px, ny + 1, 10, nh, NOREN[3])
                c.rect(px, ny + 1, 2, nh, NOREN[2]); c.rect(px + 8, ny + 1, 2, nh, NOREN[4])
                c.rect(px, ny + nh, 10, 1, NOREN[5])
                if p_i == 1:
                    mcx, mcy = px + 5, ny + 8
                    c.rect(mcx - 2, mcy - 2, 5, 5, fs.WHITE[0])
                    c.rect(mcx - 1, mcy - 1, 3, 3, NOREN[3]); c.p(mcx, mcy, fs.WHITE[0])
            op.cast(c, dx0 + 1, ny + nh + 1, dw - 2, 3, 0.62)
            posts = (x0, x0 + 41, x1 - 4)
        else:
            # Residential merchant house: central recessed sliding lattice entry + flanking koshi screens
            dcx = self.door_x
            dx0, dw, dh = dcx - 13, 26, 44
            dy0 = base - dh
            self._koshi_panel(x0 + 6, f0_top + 11, dx0 - x0 - 10, base - 7 - (f0_top + 11), W_TIM)
            self._koshi_panel(dx0 + dw + 4, f0_top + 11, x1 - (dx0 + dw + 10), base - 7 - (f0_top + 11), W_TIM)
            c.rect(dx0, dy0, dw, dh, W_TIM[6])
            c.rect(dx0 + 2, dy0 + 2, dw - 4, dh - 2, W_TIM[3])
            c.rect(dx0 + 4, dy0 + 4, dw - 8, 22, PAPER[2])
            for xx in range(dx0 + 4, dx0 + dw - 4, 3):
                c.rect(xx, dy0 + 4, 1, 22, W_TIM[4])
            self.panes.append((dx0 + 4, dy0 + 4, dw - 8, 22, 'warm', True))
            c.rect(dx0 + 2, base - 4, dw - 4, 3, fs.STONE[2])
            posts = (x0, dx0 - 4, dx0 + dw, x1 - 4)

        for px in posts:
            c.rect(px, f0_top + 8, 4, base - 6 - (f0_top + 8), W_TIM[3])
            c.rect(px, f0_top + 8, 1, base - 6 - (f0_top + 8), W_TIM[1])
            c.rect(px + 3, f0_top + 8, 1, base - 6 - (f0_top + 8), W_TIM[5])

        self._kawara_band(x0 - 3, x1 + 3, f0_top + 10, 12, ridge=False)

        if self.shop:
            lx, ly = x0 + 42, f0_top + 13
            c.rect(lx, ly - 2, 1, 2, W_TIM[5]); c.rect(lx - 2, ly, 5, 1, W_TIM[6])
            c.rect(lx - 3, ly + 1, 7, 7, LANTERN_RED[2]); c.rect(lx - 2, ly + 1, 5, 7, LANTERN_RED[1])
            c.rect(lx - 1, ly + 2, 3, 5, CREAM[0]); c.rect(lx - 2, ly + 8, 5, 1, W_TIM[6])
            self.lantern_pt = (lx, ly + 4)
            self.lamp(lx, ly + 4, 'warm')
        self.foot(fs.STONE)

    def build(self):
        self.paint()
        im = _apply_finish(self)
        g = self.night.load()
        for xx, yy, col in self.slit_px:
            if 0 <= xx < self.night.width and 0 <= yy < self.night.height:
                g[xx, yy] = col
        if self.lantern_pt:
            lx, ly = self.lantern_pt
            for dy in range(-3, 4):
                for dx in range(-3, 4):
                    xx, yy = lx + dx, ly + dy
                    if 0 <= xx < self.night.width and 0 <= yy < self.night.height:
                        if abs(dx) <= 1 and abs(dy) <= 2:
                            g[xx, yy] = (255, 240, 190, 255)
                        elif abs(dx) <= 2 and abs(dy) <= 3:
                            g[xx, yy] = (255, 128, 72, 230)
        return im


# ------------------------------------------------------------------ adoption table & hook

MODERN_VARIANTS = {
    'modern-atelier-0': dict(kind='atelier', cells=5, seed=31, roof='pantile', plaster=False, coach=False),
    'modern-atelier-1': dict(kind='atelier', cells=7, seed=33, roof='slate', plaster=True, coach=True),
    'modern-atelier-2': dict(kind='atelier', cells=4, seed=35, roof='slate', plaster=False, coach=False),
    'modern-atelier-3': dict(kind='atelier', cells=6, seed=37, roof='pantile', plaster=False, coach=True),
    'modern-sawtooth-shed-0': dict(kind='sawtooth', cells=10, seed=2),
    'modern-sawtooth-shed-1': dict(kind='sawtooth', cells=8, seed=6),
    'modern-civic-hall-0': dict(kind='civic-hall', cells=14, seed=3),
    'modern-civic-hall-1': dict(kind='civic-hall', cells=18, seed=11),
    'modern-khrushchyovka-0': dict(kind='khrushchyovka', cells=12, seed=4),
    'modern-khrushchyovka-1': dict(kind='khrushchyovka', cells=10, seed=12),
    'modern-khrushchyovka-2': dict(kind='khrushchyovka', cells=8, seed=20),
    'modern-works-0': dict(kind='works', cells=18, storeys=3, seed=5),
    'modern-works-1': dict(kind='works', cells=14, storeys=3, seed=13),
    'modern-works-2': dict(kind='works', cells=10, storeys=2, seed=21),
    'modern-station-town-medium-0': dict(kind='station-town', cells=14, look='stock', seed=121),
    'modern-station-town-medium-1': dict(kind='station-town', cells=14, look='brick', seed=122),
    'modern-station-town-small-0': dict(kind='station-town', cells=10, look='brick', seed=123),
    'modern-station-town-small-1': dict(kind='station-town', cells=10, look='green', seed=124),
    'modern-curtain-tower-0': dict(kind='curtain-tower', cells=6, storeys=6, tint='green', seed=9),
    'modern-curtain-tower-1': dict(kind='curtain-tower', cells=8, storeys=8, tint='blue', seed=5),
    'modern-curtain-tower-2': dict(kind='curtain-tower', cells=8, storeys=11, tint='bronze', seed=17),
    'modern-machiya-0': dict(kind='machiya', cells=5, wood='dark', upper='mushiko', shop=True, dozo=False, seed=111),
    'modern-machiya-1': dict(kind='machiya', cells=6, wood='bengara', upper='mushiko', shop=True, dozo=False, seed=112),
    'modern-machiya-2': dict(kind='machiya', cells=7, wood='dark', upper='lattice', shop=False, dozo=False, seed=113),
    'modern-machiya-3': dict(kind='machiya', cells=5, wood='bengara', upper='lattice', shop=True, dozo=False, seed=114),
    'modern-machiya-4': dict(kind='machiya', cells=7, wood='dark', upper='mushiko', shop=True, dozo=True, seed=115),
    'modern-machiya-5': dict(kind='machiya', cells=6, wood='dark', upper='mushiko', shop=True, dozo=False, seed=116),
}

_BUILDERS = {
    'atelier': FrontAtelier,
    'sawtooth': FrontSawtoothShed,
    'civic-hall': FrontCivicHall,
    'khrushchyovka': FrontKhrushchyovka,
    'works': FrontWorks,
    'station-town': FrontStationTown,
    'curtain-tower': FrontCurtainTower,
    'machiya': FrontMachiya,
}


def build_modern_block(spec):
    s = dict(spec)
    kind = s.pop('kind')
    return _BUILDERS[kind](**s)


def modern_block_spec(name, r):
    """Returns (spec_dict, (fw, fh)) for an adopted modern-* frame, else None."""
    base = re.sub(r'-(north|east|west)$', '', name)
    sp = MODERN_VARIANTS.get(base)
    if not sp:
        return None
    fw, fh = r['footprint']
    return dict(modernBlock=dict(sp)), (fw, fh)


if __name__ == '__main__':
    from art.front_review import sheet
    out = sys.argv[1] if len(sys.argv) > 1 else 'artifacts/modern-blocks.png'
    items = [(n, build_modern_block(sp).build()) for n, sp in sorted(MODERN_VARIANTS.items())]
    sheet(items, out, zoom=2, masters=False, columns=4)
