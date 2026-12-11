"""Modular 3/4 top-down industrial art parts for UHS front-on buildings.

Shared 3/4 projection (PERSP = 0.44): horizontal circles project as (rx, rx * 0.44),
cylinder seams and rings curve downward across the front belly, every hall shows a
deep top-down flat parapet deck or pitched roof slope, and industrial overlays
('flare', 'molten-pour', 'hv-arc') publish as 4-frame animation loops.
"""
import math

from PIL import Image
from art import front_materials as fm
from art.front_materials import C, RAMPS, ramp, h2
from art import front_openings as op
from art.front_kit import outline, consolidate, finish
from art.front_modern import (
    CONCRETE, ALU, BRICK, BUFF, LIMESTONE, WHITE, CREAM, INK, GOLD,
    OXBLOOD, DOVE, ROOM, cast_right, unit,
)

PERSP = 0.44

# Shared OKLab ramps on the project value ladder.
SLATE = RAMPS['slate']
OAK = RAMPS['oak']
BRICK_DARK = RAMPS['brick-dark']
BRICK_SOOT = ramp(28, 0.085, lift=-0.12)
CLINKER = ramp(22, 0.070, lift=-0.18)
IRON = ramp(252, 0.022, lift=-0.22)
IRON_WARM = ramp(36, 0.042, lift=-0.17)
IRON_BLUE = ramp(236, 0.058, lift=-0.15)
STEEL_SHEET = ramp(242, 0.028, lift=-0.08)
STEEL_DARK = ramp(248, 0.024, lift=-0.16)
RUST_STAIN = ramp(34, 0.110, lift=-0.12)
CONC_RAW = ramp(78, 0.022, lift=-0.03)
CONC_DUST = ramp(82, 0.018, lift=0.01)
COOL_CONC = ramp(74, 0.022, lift=-0.05)
TANK_SILVER = ramp(238, 0.020, warm=8, cool=12, lift=0.02)
TANK_WHITE = ramp(92, 0.015, lift=0.04)
TANK_SAND = ramp(76, 0.052, lift=0.02)
GASHOLDER_RED = ramp(26, 0.098, lift=-0.12)
GASHOLDER_SLATE = ramp(255, 0.032, lift=-0.11)
GASHOLDER_TEAL = ramp(194, 0.052, lift=-0.10)
SAFETY_YELLOW = ramp(86, 0.145, lift=0.02)
SAFETY_RED = ramp(26, 0.155, lift=-0.05)
PIPE_BLUE = ramp(232, 0.085, lift=-0.08)
PIPE_OCHRE = ramp(74, 0.105, lift=-0.03)
TURQ_GLASS = ramp(192, 0.070, lift=-0.06)
FURNACE = ramp(40, 0.165, lift=0.01)
MOSS = ramp(128, 0.065, lift=-0.12)
ROOF_TAR = ramp(260, 0.022, lift=-0.16)
ROOF_SLATE = ramp(248, 0.040, lift=-0.11)
ROOF_RUST = ramp(30, 0.090, lift=-0.14)
YARD_ASPHALT = ramp(258, 0.016, lift=-0.11)
YARD_CONC = ramp(78, 0.018, lift=-0.01)
CLAD_BLUE = ramp(242, 0.068, lift=-0.06)
SOLAR_BLUE = ramp(252, 0.095, lift=-0.20)
GLASS_DARK = ramp(224, 0.048, lift=-0.18)
ROOF_WHITE = ramp(86, 0.010, lift=0.05)


def ground_shadow_rect(c, x, y, w, h, strength=0.64):
    op.cast(c, x, y, w, h, strength)


def ground_shadow_ellipse(c, cx, cy, rx, ry, strength=0.64):
    for dy in range(-ry, ry + 1):
        for dx in range(-rx, rx + 1):
            if (dx / max(1.0, rx)) ** 2 + (dy / max(1.0, ry)) ** 2 <= 1.0:
                xx, yy = cx + dx, cy + dy
                if 0 <= xx < c.w and 0 <= yy < c.h:
                    q = c.px[xx, yy]
                    if q[3]:
                        c.px[xx, yy] = (
                            int(q[0] * strength),
                            int(q[1] * (strength - 0.02)),
                            int(min(255, q[2] * (strength + 0.06))),
                            q[3],
                        )


def industrial_yard_pad(c, x0, y0, x1, y1, r=YARD_CONC, rail_y=None, hazard_zones=(), seed=0):
    W, H = x1 - x0, y1 - y0
    for yy in range(y0, y1):
        for xx in range(x0, x1):
            gx, gy = (xx - x0) // 28, (yy - y0) // 18
            k = h2(gx, gy, seed + 3)
            st = 2 if k < 0.58 else 3 if k < 0.88 else 1
            if (yy - y0) % 18 == 0 or (xx - x0 + (gy % 2) * 14) % 28 == 0:
                st = min(6, st + 1)
            elif h2(xx // 5, yy // 4, seed + 9) < 0.08:
                st = min(6, st + 1)
            c.p(xx, yy, r[st])
    c.rect(x0, y0, W, 2, r[0])
    c.rect(x0, y0, 2, H, r[0])
    c.rect(x0, y1 - 4, W, 4, r[4]); c.rect(x0, y1 - 4, W, 1, r[1]); c.rect(x0, y1 - 1, W, 1, r[6])
    c.rect(x1 - 2, y0, 2, H, r[5])

    for hx0, hy0, hx1, hy1 in hazard_zones:
        c.rect(hx0, hy0, hx1 - hx0, 1, SAFETY_YELLOW[1])
        c.rect(hx0, hy1, hx1 - hx0, 1, SAFETY_YELLOW[1])
        c.rect(hx0, hy0, 1, hy1 - hy0 + 1, SAFETY_YELLOW[1])
        c.rect(hx1, hy0, 1, hy1 - hy0 + 1, SAFETY_YELLOW[1])
        for dx in range(hx0 + 2, hx1 - 2, 6):
            c.rect(dx, hy1 - 3, 2, 2, SAFETY_YELLOW[2])

    if rail_y is not None:
        c.rect(x0 + 2, rail_y - 3, W - 4, 14, YARD_ASPHALT[4])
        for tx in range(x0 + 5, x1 - 5, 7):
            c.rect(tx, rail_y - 2, 3, 12, OAK[5])
            c.rect(tx, rail_y - 2, 1, 12, OAK[3])
        for ry in (rail_y, rail_y + 7):
            c.rect(x0 + 2, ry, W - 4, 2, IRON[4])
            c.rect(x0 + 2, ry, W - 4, 1, ALU[1])


def rail_crossing(c, cx, rail_y, w=48):
    x0 = cx - w // 2
    for dy in range(-2, 11):
        col = OAK[1 if dy % 3 == 0 else 2 if dy % 3 == 1 else 4]
        c.rect(x0, rail_y + dy, w, 1, col)
    c.rect(x0, rail_y - 2, 2, 13, OAK[5]); c.rect(x0 + w - 2, rail_y - 2, 2, 13, OAK[5])
    c.rect(x0, rail_y, w, 1, IRON[5]); c.rect(x0, rail_y + 7, w, 1, IRON[5])


def rail_ore_car(c, x, rail_y, w=42, cargo='coal', seed=0):
    ground_shadow_rect(c, x + 2, rail_y + 4, w + 2, 7, 0.52)
    for wx in (x + 6, x + 13, x + w - 15, x + w - 8):
        c.rect(wx, rail_y + 3, 4, 4, IRON[6]); c.rect(wx + 1, rail_y + 4, 2, 2, IRON[3])
    top_y = rail_y - 10
    c.rect(x, top_y, w, 13, IRON_WARM[3])
    c.rect(x, top_y, w, 1, IRON_WARM[1])
    c.rect(x, top_y + 12, w, 1, IRON_WARM[6])
    for rx in range(x + 4, x + w - 2, 8):
        c.rect(rx, top_y + 1, 2, 11, IRON_WARM[4]); c.rect(rx, top_y + 1, 1, 11, IRON_WARM[1])
    bed_h = 9
    c.rect(x + 1, top_y - bed_h, w - 2, bed_h, IRON_WARM[5])
    c.rect(x, top_y - bed_h, w, 2, IRON_WARM[1])
    c.rect(x, top_y - bed_h, 2, bed_h, IRON_WARM[2])
    c.rect(x + w - 2, top_y - bed_h, 2, bed_h, IRON_WARM[4])
    pal = INK if cargo == 'coal' else RUST_STAIN if cargo == 'ore' else CONC_DUST
    for dx in range(3, w - 3):
        u = abs((dx / max(1, w - 6)) * 2 - 1)
        mound = max(1, round((1 - u * u) * (bed_h - 1)))
        for dy in range(mound):
            k = h2(x + dx, dy, seed + 5)
            st = (1 if dy == mound - 1 else 2 if k < 0.5 else 3 if k < 0.85 else 4)
            c.p(x + dx, top_y - 1 - dy, pal[st])


def board_concrete(c, x, y, w, h, r=CONC_RAW, lift_h=10, seed=0):
    for yy in range(y, y + h):
        ly, lift = (yy - y) % lift_h, (yy - y) // lift_h
        for xx in range(x, x + w):
            patch = h2((xx - x) // 14, lift, seed)
            base = 2 if patch < 0.65 else 3 if patch < 0.88 else 1
            if ly == 0:
                col = r[max(0, base - 1)]
            elif ly == lift_h - 1:
                col = r[min(6, base + 2)]
            elif (xx - x + (lift % 2) * 10) % 20 == 0 and ly > 0:
                col = r[min(6, base + 1)]
            elif (xx - x) % 10 == 5 and ly == lift_h // 2:
                col = r[min(6, base + 1)]
            else:
                col = r[base]
            c.p(xx, yy, col)
    for sx in range(x + 4, x + w - 4, 9):
        if h2(sx, y, seed + 19) < 0.36:
            ln = 6 + int(h2(sx, y, seed + 23) * min(22, h // 2))
            for k in range(ln):
                if h2(sx, y + k, seed + 29) < 0.82 - k / max(1, ln) * 0.45:
                    c.p(sx, y + k, r[4 if k < ln // 2 else 3])


def corrugated_sheet(c, x, y, w, h, r=STEEL_SHEET, pitch=4, panel_h=22, rust=0.3, seed=0):
    for yy in range(y, y + h):
        py, p_row = (yy - y) % panel_h, (yy - y) // panel_h
        for xx in range(x, x + w):
            rib = (xx - x) % pitch
            p_col = (xx - x) // 20
            k = h2(p_col, p_row, seed)
            base = 2 if k < 0.58 else 3 if k < 0.86 else 1
            if py == panel_h - 1:
                col = r[min(7, base + 2)]
            elif py == 0:
                col = r[max(0, base - 1)]
            elif rib == 0:
                col = r[max(0, base - 1)]
            elif rib == pitch - 1:
                col = r[min(7, base + 2)]
            elif rib == pitch - 2:
                col = r[min(7, base + 1)]
            else:
                col = r[base]
            c.p(xx, yy, col)
    if rust > 0:
        for p_row in range(1, max(1, h // panel_h)):
            ly = y + p_row * panel_h
            for xx in range(x + 2, x + w - 2, 5):
                if h2(xx, p_row, seed + 71) < rust * 0.35:
                    ln = 3 + int(h2(xx, p_row, seed + 73) * 8)
                    for k in range(ln):
                        if ly + k < y + h:
                            c.p(xx, ly + k, RUST_STAIN[3 if k < 3 else 4])


def soot_brick(c, x, y, w, h, r=BRICK, soot_top=0.30, seed=0, bond='flemish'):
    fm.brick(c, x, y, w, h, r, bond=bond)
    top_rows = max(0, round(h * soot_top * 0.35 / 4))
    for row in range(top_rows):
        ry0 = y + row * 4
        for yy in range(ry0, min(y + h, ry0 + 3)):
            for xx in range(x, x + w):
                if row == 0 or h2(xx // 8, row, seed + 5) < 0.65 - row * 0.22:
                    q = c.g(xx, yy)
                    if q in r:
                        c.p(xx, yy, r[min(7, r.index(q) + 1)])
    for yy in range(max(y, y + h - 8), y + h):
        for xx in range(x, x + w):
            if yy >= y + h - 4 or h2(xx // 8, yy // 4, seed + 13) < 0.55:
                q = c.g(xx, yy)
                if q in r:
                    c.p(xx, yy, r[min(7, r.index(q) + 1)])


def flat_industrial_deck(b, x0, x1, front_y, depth=60, membrane=ROOF_TAR, coping=LIMESTONE,
                         skylights=0, fans=0, turbines=0, pipes=True, seed=0):
    c = b.c
    W = x1 - x0
    top_y = front_y - depth
    P = 5 if depth >= 44 else 4
    fx0, fx1 = x0 + P, x1 - P
    fy0, fy1 = top_y + P + 4, front_y - 3

    for yy in range(fy0, fy1):
        for xx in range(fx0, fx1):
            seam = ((xx - fx0) % 18 == 0)
            k = h2((xx - fx0) // 18, (yy - fy0) // 14, seed + 11)
            st = 3 if k < 0.55 else 4 if k < 0.85 else 2
            if seam:
                st = min(7, st + 1)
            elif h2(xx // 4, yy // 4, seed + 17) < 0.07:
                st = max(1, st - 1)
            c.p(xx, yy, membrane[st])

    c.rect(x0, top_y, W, P, coping[1]); c.rect(x0, top_y, W, 1, coping[0])
    c.rect(fx0, top_y + P, fx1 - fx0, 4, coping[3]); c.rect(fx0, top_y + P, fx1 - fx0, 1, coping[2])
    c.rect(fx0, top_y + P + 3, fx1 - fx0, 1, coping[5])
    c.rect(x0, top_y, P, depth, coping[1]); c.rect(x0, top_y, 1, depth, coping[0])
    c.rect(x1 - P, top_y, P, depth, coping[2]); c.rect(x1 - 1, top_y, 1, depth, coping[4])
    c.rect(x0, front_y - 3, W, 3, coping[1]); c.rect(x0, front_y - 3, W, 1, coping[0])
    op.cast(c, fx0, fy0, fx1 - fx0, 6, 0.58)
    cast_right(c, fx0, fy0 + 6, fy1 - fy0 - 6, 5, 0.62)

    if W >= 80 and depth >= 40:
        px, py = fx0 + 14 + (seed * 7) % max(8, W // 4), fy1 - 12
        for dy in range(-4, 5):
            for dx in range(-9, 10):
                if (dx / 9.0) ** 2 + (dy / 4.0) ** 2 <= 1.0:
                    c.p(px + dx, py + dy, TURQ_GLASS[4 if dy < 0 else 2])

    sky_x1 = fx0
    sky_y1 = fy0 + 10
    if skylights > 0 and W >= 70:
        usable_w = (fx1 - fx0) - (38 if turbines > 0 else 20)
        sw = min(36, max(18, (usable_w - (skylights - 1) * 12) // skylights))
        sh = min(18, max(11, (fy1 - fy0) // 3))
        total_sw = skylights * sw + (skylights - 1) * 12
        sx_start = fx0 + 10
        sy = fy0 + (12 if pipes else 6)
        sky_x1 = sx_start + total_sw
        sky_y1 = sy + sh
        for i in range(skylights):
            sx = sx_start + i * (sw + 12)
            op.cast(c, sx + 4, sy + 4, sw, sh + 4, 0.56)
            c.rect(sx, sy + sh - 4, sw, 5, IRON[4]); c.rect(sx, sy + sh, sw, 1, IRON[6])
            for dy in range(sh - 3):
                t = dy / max(1, sh - 4)
                col = TURQ_GLASS[1 if dy < 3 else 2 if t < 0.55 else 3]
                c.rect(sx + 1, sy + dy, sw - 2, 1, col)
            c.rect(sx, sy, sw, 2, ALU[1])
            for mx in range(sx + 5, sx + sw - 3, 6):
                c.rect(mx, sy + 1, 1, sh - 4, IRON[4])
            c.rect(sx, sy, 1, sh, IRON[2]); c.rect(sx + sw - 1, sy, 1, sh, IRON[5])
            b.panes.append((sx + 2, sy + 2, sw - 4, sh - 6, 'warm', True))

    if pipes and W >= 80:
        pipe_h(c, fx0 + 6, fy0 + 4, fx1 - fx0 - 12, d=4, r=TANK_SILVER, flanges=22)

    if fans > 0 and W >= 56:
        uy = max(fy0 + 16, fy1 - 3)
        if skylights > 0 and uy - 16 < sky_y1 + 2:
            ux0 = min(fx1 - 24, sky_x1 + 10)
            if ux0 >= sky_x1 + 2:
                op.cast(c, ux0 + 3, uy - 12, 22, 14, 0.58)
                unit(c, ux0, uy, 20, 8, 10, DOVE, louvres=True, fan=True)
                b.overlays.append(['acfan', ux0 + 5, uy - 16])
        else:
            for fi in range(fans):
                ux = fx0 + 14 + fi * max(36, (fx1 - fx0 - 54) // max(1, fans))
                if ux + 22 <= fx1 - 6:
                    op.cast(c, ux + 3, uy - 12, 22, 14, 0.58)
                    unit(c, ux, uy, 20, 8, 10, DOVE, louvres=True, fan=True)
                    b.overlays.append(['acfan', ux + 5, uy - 16])

    if turbines > 0 and W >= 48:
        for ti in range(turbines):
            tx = fx1 - 14
            ty = fy0 + 16 + ti * 16
            if ty + 5 <= fy1 and tx > sky_x1 + 4:
                op.cast(c, tx + 2, ty + 2, 8, 5, 0.58)
                c.rect(tx, ty - 2, 7, 5, ALU[3]); c.rect(tx, ty - 2, 2, 5, ALU[1])
                b.overlays.append(['turbine', tx, ty - 10])
                if ti == 0:
                    b.smoke.append([tx + 3, ty - 12, 'vent'])

    return top_y


def pitched_industrial_roof(b, x0, x1, eave_y, slope_h=62, roof_r=ROOF_SLATE,
                            style='slate', monitor=True, furnace=False,
                            skylights=0, vents=3, seed=0):
    c = b.c
    W = x1 - x0
    ridge_y = eave_y - slope_h
    hip = min(14, W // 14) if W >= 72 else 0

    for dy in range(slope_h):
        t = dy / max(1, slope_h - 1)
        ins = round((1.0 - t) * hip)
        rx0, rx1 = x0 - 4 + ins, x1 + 4 - ins
        yy = ridge_y + dy
        if style == 'slate':
            course_h = 8
            row, cy = dy // course_h, dy % course_h
            for xx in range(rx0, rx1):
                tw = 12
                off = (row % 2) * (tw // 2)
                tx, tile_i = (xx - x0 + off) % tw, (xx - x0 + off) // tw
                k = h2(tile_i, row, seed + 5)
                base_st = 2 if k < 0.55 else 3 if k < 0.85 else 1
                if t > 0.72:
                    base_st = min(5, base_st + 1)
                if cy == course_h - 1:
                    col = roof_r[min(7, base_st + 3)]
                elif cy == 0:
                    col = roof_r[max(0, base_st - 1)]
                elif tx == 0:
                    col = roof_r[min(7, base_st + 2)]
                elif tx == 1 and cy < course_h - 2:
                    col = roof_r[max(0, base_st - 1)]
                else:
                    col = roof_r[base_st]
                c.p(xx, yy, col)
        else:
            panel_h = 16
            py, prow = dy % panel_h, dy // panel_h
            for xx in range(rx0, rx1):
                rib = (xx - x0) % 5
                k = h2((xx - x0) // 20, prow, seed + 9)
                base_st = 2 if k < 0.58 else 3 if k < 0.86 else 1
                if py == panel_h - 1:
                    col = roof_r[min(7, base_st + 3)]
                elif py == 0:
                    col = roof_r[max(0, base_st - 1)]
                elif rib == 0:
                    col = roof_r[max(0, base_st - 1)]
                elif rib == 4:
                    col = roof_r[min(7, base_st + 2)]
                else:
                    col = roof_r[base_st]
                c.p(xx, yy, col)
                if style == 'steel' and py == 1 and h2(xx // 3, prow, seed + 33) < 0.14:
                    for rl in range(min(6, slope_h - dy)):
                        c.p(xx, yy + rl, RUST_STAIN[3 if rl < 3 else 4])

    for dy in range(slope_h):
        t = dy / max(1, slope_h - 1)
        ins = round((1.0 - t) * hip)
        c.rect(x0 - 4 + ins, ridge_y + dy, 3, 1, IRON[1])
        c.rect(x1 + 1 - ins, ridge_y + dy, 3, 1, IRON[5])
    c.rect(x0 - 4 + hip, ridge_y - 2, W + 8 - 2 * hip, 4, roof_r[1])
    c.rect(x0 - 4 + hip, ridge_y - 2, W + 8 - 2 * hip, 1, roof_r[0])
    c.rect(x0 - 4, eave_y - 3, W + 8, 4, IRON[4]); c.rect(x0 - 4, eave_y - 3, W + 8, 1, IRON[1])
    op.cast(c, x0, eave_y + 1, W, 7, 0.50)

    if skylights > 0 and W >= 90:
        sw = min(28, (W - 40) // max(1, skylights) - 10)
        sh = min(18, slope_h // 3)
        sy = eave_y - sh - 10
        span = skylights * sw + (skylights - 1) * 12
        sx0 = x0 + (W - span) // 2
        for i in range(skylights):
            sx = sx0 + i * (sw + 12)
            c.rect(sx - 1, sy - 1, sw + 2, sh + 2, IRON[4])
            for dy in range(sh):
                c.rect(sx, sy + dy, sw, 1, TURQ_GLASS[1 if dy < 3 else 2 if dy < sh - 3 else 3])
            for mx in range(sx + 6, sx + sw - 2, 6):
                c.rect(mx, sy, 1, sh, IRON[5])
            b.panes.append((sx + 1, sy + 1, sw - 2, sh - 2, 'warm', True))

    if monitor and W >= 80:
        mx0, mx1 = x0 + hip + 10, x1 - hip - 10
        mw = mx1 - mx0
        mh_wall, mh_cap = 13, 16
        m_eave = ridge_y + 16
        op.cast(c, mx0 - 2, m_eave, mw + 6, 7, 0.54)
        c.rect(mx0, m_eave - mh_wall, mw, mh_wall, IRON[4])
        pal = FURNACE if furnace else TURQ_GLASS
        for yy in range(m_eave - mh_wall + 2, m_eave - 1):
            t = (yy - (m_eave - mh_wall + 2)) / max(1, mh_wall - 3)
            c.rect(mx0 + 3, yy, mw - 6, 1, pal[0 if (furnace and t > 0.65) else 1 if (furnace and t > 0.35) else 3 if t < 0.5 else 4])
        for px in range(mx0 + 3, mx1 - 3, 7):
            c.rect(px, m_eave - mh_wall + 2, 1, mh_wall - 3, IRON[5])
        if furnace:
            b.furnaces.append((mx0 + 4, m_eave - mh_wall + 3, mw - 8, mh_wall - 5))
        else:
            b.panes.append((mx0 + 4, m_eave - mh_wall + 3, mw - 8, mh_wall - 5, 'warm', True))
        cap_top = m_eave - mh_wall - mh_cap
        for dy in range(mh_cap):
            t = dy / max(1, mh_cap - 1)
            ins = round((1 - t) * 6)
            col = roof_r[1 if dy < 3 else 2 if dy < mh_cap // 2 else 3 if dy < mh_cap - 3 else 4]
            c.rect(mx0 - 3 + ins, cap_top + dy, mw + 6 - 2 * ins, 1, col)
            for rx in range(mx0 + ins + 4, mx1 - ins - 2, 6):
                c.p(rx, cap_top + dy, roof_r[min(7, (2 if dy < mh_cap // 2 else 4) + 1)])
        c.rect(mx0 + 3, cap_top, mw - 6, 2, roof_r[0])

        if vents > 0 and mw >= 48:
            for i in range(vents):
                vx = mx0 + round(mw * (i + 0.5) / vents)
                vy = cap_top + 2
                c.rect(vx - 3, vy - 3, 7, 5, ALU[3]); c.rect(vx - 3, vy - 3, 2, 5, ALU[1])
                b.overlays.append(['turbine', vx - 3, vy - 11])
                if i == vents // 2:
                    b.smoke.append([vx, vy - 12, 'vent'])
        return cap_top
    return ridge_y


def truss_h(c, x, y, w, h=8, r=IRON):
    c.rect(x, y, w, 2, r[2]); c.rect(x, y, w, 1, r[0])
    c.rect(x, y + h - 2, w, 2, r[5]); c.rect(x, y + h - 2, w, 1, r[3])
    bay = max(6, h)
    for bx in range(x, x + w, bay):
        bw = min(bay, x + w - bx)
        c.rect(bx, y + 1, 2, h - 2, r[3]); c.rect(bx, y + 1, 1, h - 2, r[1])
        for t in range(h - 2):
            u = t / max(1, h - 3)
            dx = round(u * (bw - 1))
            c.p(bx + dx, y + 1 + t, r[4])
            c.p(bx + (bw - 1 - dx), y + 1 + t, r[2])


def truss_v(c, cx, top_y, bot_y, hw_top=4, hw_bot=9, r=IRON):
    H = max(1, bot_y - top_y)
    step = 10
    for yy in range(top_y, bot_y, step):
        t0 = (yy - top_y) / H
        t1 = min(1.0, (yy + step - top_y) / H)
        w0 = hw_top + (hw_bot - hw_top) * t0
        w1 = hw_top + (hw_bot - hw_top) * t1
        seg = min(step, bot_y - yy)
        for k in range(seg):
            u = k / max(1, seg - 1)
            lx = round((cx - w0) * (1 - u) + (cx + w1) * u)
            rx = round((cx + w0) * (1 - u) + (cx - w1) * u)
            c.p(lx, yy + k, r[5]); c.p(rx, yy + k, r[3])
        c.rect(round(cx - w0), yy, round(2 * w0) + 1, 1, r[2])
        c.rect(round(cx - w0), yy + 1, round(2 * w0) + 1, 1, r[5])
    for yy in range(top_y, bot_y):
        t = (yy - top_y) / H
        hw = round(hw_top + (hw_bot - hw_top) * t)
        c.rect(cx - hw, yy, 2, 1, r[2]); c.p(cx - hw, yy, r[0])
        c.rect(cx + hw - 1, yy, 2, 1, r[5]); c.p(cx + hw - 1, yy, r[3])


def pipe_h(c, x, y, w, d=5, r=TANK_SILVER, flanges=24):
    if d <= 2:
        c.rect(x, y, w, 1, r[1]); c.rect(x, y + 1, w, 1, r[4])
        return
    for dy in range(d):
        ny = (dy + 0.5) / d * 2 - 1
        lit = max(0.0, min(1.0, 0.55 - 0.52 * ny))
        c.rect(x, y + dy, w, 1, r[max(0, min(7, int((1 - lit) * 5.2)))])
    c.rect(x, y, w, 1, r[0]); c.rect(x, y + d - 1, w, 1, r[6])
    if flanges:
        for fx in range(x + flanges // 2, x + w - 4, flanges):
            c.rect(fx, y - 1, 2, d + 2, r[3]); c.rect(fx, y - 1, 1, d + 2, r[0])
            c.rect(fx + 2, y, 1, d, r[6])


def pipe_v(c, x, y0, y1, d=5, r=TANK_SILVER, flanges=22):
    for dx in range(d):
        nx = (dx + 0.5) / d * 2 - 1
        lit = max(0.0, min(1.0, 0.56 - 0.55 * nx))
        c.rect(x + dx, y0, 1, y1 - y0, r[max(0, min(7, int((1 - lit) * 5.4)))])
    if flanges:
        for fy in range(y0 + flanges // 2, y1 - 4, flanges):
            c.rect(x - 1, fy, d + 2, 2, r[3]); c.rect(x - 1, fy, d + 2, 1, r[0])
            c.rect(x, fy + 2, d, 1, r[6])


def pipe_rack(c, x0, x1, y, foot_y, pipes=((0, 5, TANK_SILVER), (7, 4, PIPE_OCHRE), (13, 3, PIPE_BLUE)), spacing=38):
    W = x1 - x0
    ground_shadow_rect(c, x0 + 4, foot_y - 3, W, 6, 0.62)
    for px in range(x0 + 10, x1 - 6, spacing):
        c.rect(px, y - 3, 4, foot_y - (y - 3), IRON[4])
        c.rect(px, y - 3, 1, foot_y - (y - 3), IRON[1])
        c.rect(px + 3, y - 3, 1, foot_y - (y - 3), IRON[6])
        c.rect(px - 3, y + 17, 10, 2, IRON[3])
        c.rect(px - 2, foot_y - 4, 8, 4, CONCRETE[3]); c.rect(px - 2, foot_y - 4, 8, 1, CONCRETE[1])
    truss_h(c, x0, y + 17, W, h=6, r=IRON)
    for dy, diam, pramp in pipes:
        pipe_h(c, x0, y + dy, W, d=diam, r=pramp, flanges=26)
        if diam >= 4:
            for vx in range(x0 + 24, x1 - 24, spacing * 2):
                c.rect(vx, y + dy - 4, 1, 4, IRON[3])
                c.rect(vx - 2, y + dy - 5, 5, 2, SAFETY_RED[2])
                c.rect(vx - 2, y + dy - 5, 3, 1, SAFETY_RED[0])


def stair_flight(c, x0, y0, x1, y1, r=IRON, rail=SAFETY_YELLOW):
    steps = max(1, max(abs(x1 - x0), abs(y1 - y0)))
    for i in range(steps + 1):
        u = i / steps
        xx = round(x0 + (x1 - x0) * u)
        yy = round(y0 + (y1 - y0) * u)
        c.rect(xx, yy, 2, 3, r[5]); c.p(xx, yy, r[1]); c.p(xx + 1, yy + 1, r[3])
        c.p(xx, yy - 6, rail[1]); c.p(xx, yy - 5, r[5])
        if i % 5 == 0:
            c.rect(xx, yy - 5, 1, 5, r[3])


def catwalk(b, x0, x1, y, r=IRON, rail=SAFETY_YELLOW, lamp=True):
    c = b.c
    w = x1 - x0
    c.rect(x0, y, w, 3, r[4]); c.rect(x0, y, w, 1, r[1]); c.rect(x0, y + 2, w, 1, r[6])
    op.cast(c, x0 + 1, y + 3, w - 2, 4, 0.56)
    c.rect(x0, y - 6, w, 1, rail[1])
    c.rect(x0, y - 3, w, 1, r[3])
    for px in range(x0, x1, 5):
        c.rect(px, y - 6, 1, 6, r[3])
    c.rect(x1 - 1, y - 6, 1, 6, r[4])
    if lamp:
        b.lamp(x0 + 3, y - 3, 'warm')
        if w >= 36:
            b.lamp(x1 - 4, y - 3, 'warm')


def curved_catwalk(b, cx, cy, rx, r=IRON, rail=SAFETY_YELLOW, lamp=True):
    c = b.c
    ey = max(4, round(rx * PERSP))
    for dx in range(-rx, rx + 1):
        nx = dx / max(1.0, rx)
        dy = round(ey * math.sqrt(max(0.0, 1.0 - nx * nx)))
        yy = cy + dy
        c.rect(cx + dx, yy, 1, 3, r[3 if nx < 0.1 else 5])
        c.p(cx + dx, yy, r[1 if nx < 0.2 else 3])
        c.p(cx + dx, yy - 5, rail[1])
        c.p(cx + dx, yy - 2, r[3])
        if (dx + rx) % 6 == 0:
            c.rect(cx + dx, yy - 5, 1, 5, r[3 if nx < 0 else 5])
    if lamp:
        b.lamp(cx - rx + 4, cy + 2, 'warm')
        b.lamp(cx + rx - 4, cy + 2, 'warm')


def cylinder(c, cx, foot_y, rx, h, r, rings=(), cap=True, seam_step=14, rust=0.25,
             spiral_stair=False, rail_top=False, stripes=False, shadow=True, seed=0):
    top_y = foot_y - h
    ey = max(4, round(rx * PERSP))
    if shadow:
        ground_shadow_ellipse(c, cx + max(6, rx // 4), foot_y + 4, rx + 2, max(4, ey // 2 + 2), 0.62)

    for x in range(cx - rx, cx + rx + 1):
        nx = (x - cx) / max(1.0, rx)
        arc = round(ey * math.sqrt(max(0.0, 1.0 - nx * nx)))
        lit = max(0.0, min(1.0, 0.58 - 0.58 * nx))
        if nx > 0.78:
            lit = min(1.0, lit + 0.08)
        base_st = int((1 - lit) * 6.0)
        for y in range(top_y, foot_y + arc + 1):
            y_surf = y - arc
            if y_surf < top_y - ey:
                continue
            st = base_st
            pal = (SAFETY_RED if ((y_surf - top_y) // 12) % 2 == 0 else WHITE) if stripes else r
            if seam_step and (y_surf - top_y) % seam_step == 0:
                st = min(7, st + 1)
            elif seam_step and (y_surf - top_y) % seam_step == 1 and nx < 0.25:
                st = max(0, st - 1)
            if y >= foot_y + arc - 2:
                st = min(7, st + 2)
            c.p(x, y, pal[max(0, min(7, st))])

    if rust > 0 and not stripes:
        for sx in range(cx - rx + 4, cx + rx - 4, 7):
            nx = (sx - cx) / max(1.0, rx)
            arc = round(ey * math.sqrt(max(0.0, 1.0 - nx * nx)))
            if h2(sx, top_y, seed + 31) < rust:
                ln = 8 + int(h2(sx, top_y, seed + 37) * min(32, h // 2))
                for k in range(ln):
                    if h2(sx, k, seed + 41) < 0.78 - k / max(1, ln) * 0.45:
                        yy = top_y + arc + 2 + k
                        if yy < foot_y + arc - 2:
                            c.p(sx, yy, RUST_STAIN[3 if sx < cx else 5] if rust > 0.35 else r[min(7, 4 + (sx > cx))])

    for ry in rings:
        ry_px = top_y + round(ry * h) if isinstance(ry, float) and 0 < ry < 1 else int(ry)
        for x in range(cx - rx - 1, cx + rx + 2):
            nx = (x - cx) / max(1.0, rx + 1)
            if abs(nx) > 1:
                continue
            dy = round(ey * math.sqrt(max(0.0, 1.0 - nx * nx)))
            c.p(x, ry_px + dy - 1, r[0 if nx < 0.15 else 3])
            c.p(x, ry_px + dy, r[2 if nx < 0.25 else 5])
            c.p(x, ry_px + dy + 1, r[6])

    if cap:
        for dy in range(-ey, ey + 1):
            for dx in range(-rx, rx + 1):
                d2 = (dx / max(1.0, rx)) ** 2 + (dy / max(1.0, ey)) ** 2
                if d2 <= 1.0:
                    edge = d2 > 0.84
                    ang = math.atan2(dy / max(1.0, ey), dx / max(1.0, rx))
                    rib = (rx >= 20) and (abs((ang * 6 / math.pi) - round(ang * 6 / math.pi)) < 0.08) and d2 > 0.08
                    if edge:
                        col = r[0] if dy < 0 else r[4]
                    elif rib:
                        col = r[3]
                    else:
                        col = r[1] if dx < -rx // 4 else r[2] if dx < rx // 3 else r[3]
                    c.p(cx + dx, top_y + dy, col)
        if rx >= 24:
            c.rect(cx - 4, top_y - 3, 9, 5, IRON[3]); c.rect(cx - 4, top_y - 3, 9, 1, IRON[1])
            pipe_h(c, cx + 4, top_y - 2, rx - 10, d=3, r=IRON, flanges=12)
        if rail_top:
            for dx in range(-rx + 1, rx):
                nx = dx / max(1.0, rx)
                arc = round(ey * math.sqrt(max(0.0, 1.0 - nx * nx)))
                c.p(cx + dx, top_y - arc - 4, IRON[2])
                if dx % 7 == 0:
                    c.rect(cx + dx, top_y - arc - 4, 1, 4, IRON[3])
                c.p(cx + dx, top_y + arc - 4, SAFETY_YELLOW[1] if rx >= 36 else IRON[2])
                if dx % 7 == 0:
                    c.rect(cx + dx, top_y + arc - 4, 1, 4, IRON[4])

    if spiral_stair:
        n_pts = max(16, h)
        for i in range(n_pts):
            u = i / max(1, n_pts - 1)
            ang = -math.pi * 0.44 + u * math.pi * 0.88
            nx = math.sin(ang)
            arc = round(ey * math.sqrt(max(0.0, 1.0 - nx * nx)))
            sx = cx + round(nx * (rx + 1))
            sy = foot_y + arc - round(u * (h - 2))
            c.rect(sx - 1, sy, 3, 2, IRON[5]); c.p(sx - 1, sy, IRON[1])
            c.p(sx, sy - 5, SAFETY_YELLOW[1])
            if i % 6 == 0:
                c.rect(sx, sy - 5, 1, 5, IRON[3])


def dome_cap(c, cx, base_y, rx, rise, r, ribs=True):
    ey = max(3, round(rx * PERSP))
    for dy in range(-rise, ey + 1):
        for dx in range(-rx, rx + 1):
            nx = dx / max(1.0, rx)
            max_dy = round(ey * math.sqrt(max(0.0, 1.0 - nx * nx)))
            if dy > max_dy:
                continue
            ny = (dy - max_dy * 0.35) / max(1.0, rise)
            d2 = nx * nx + ny * ny
            if d2 <= 1.0:
                nz = math.sqrt(max(0.0, 1.0 - d2))
                lit = max(0.0, -0.45 * nx - 0.55 * ny + 0.70 * nz)
                st = int((1 - lit) * 6.0)
                if ribs and rx >= 24 and abs(nx * 5 - round(nx * 5)) < 0.08 and dy < max_dy - 2:
                    st = min(7, st + 1)
                c.p(cx + dx, base_y + dy, r[max(0, min(7, st))])


def horton_sphere(c, cx, cy, R, r=TANK_WHITE, accent=None):
    foot_y = cy + R + 16
    ground_shadow_ellipse(c, cx + 5, foot_y + 2, R + 4, max(5, round(R * 0.42)), 0.58)
    for lx in (cx - R + 3, cx + R - 6):
        c.rect(lx, cy + 2, 3, foot_y - (cy + 2), IRON[4]); c.rect(lx, cy + 2, 1, foot_y - (cy + 2), IRON[2])
    for t in range(1, 14):
        u = t / 14
        x1 = round((cx - R + 5) * (1 - u) + (cx + R - 5) * u)
        y1 = round((cy + R - 4) * (1 - u) + (foot_y - 2) * u)
        c.p(x1, y1, IRON[4]); c.p(2 * cx - x1, y1, IRON[4])
    pipe_v(c, cx - 2, cy + R - 2, foot_y, d=5, r=IRON, flanges=8)

    ey_eq = round(R * 0.32)
    for dy in range(-R, R + 1):
        for dx in range(-R, R + 1):
            d2 = (dx * dx + dy * dy) / (R * R)
            if d2 <= 1.0:
                nx, ny = dx / R, dy / R
                nz = math.sqrt(max(0.0, 1.0 - d2))
                ndotl = max(0.0, -0.45 * nx - 0.55 * ny + 0.70 * nz)
                bounce = 0.14 if (nx + ny > 0.45 and d2 > 0.70) else 0.0
                st = int((1.0 - min(1.0, ndotl + bounce)) * 6.4)
                eq_y = round(ey_eq * math.sqrt(max(0.0, 1.0 - nx * nx)))
                pal = accent if (accent and abs(dy - eq_y) <= 1 and abs(nx) < 0.94) else r
                if abs(dy - eq_y) == 2 and abs(nx) < 0.94:
                    st = min(7, st + 1)
                c.p(cx + dx, cy + dy, pal[max(0, min(7, st))])

    c.rect(cx - 5, cy - R - 3, 11, 2, IRON[3])
    c.rect(cx - 5, cy - R - 7, 11, 1, SAFETY_YELLOW[1])
    for px in (cx - 5, cx, cx + 5):
        c.rect(px, cy - R - 7, 1, 5, IRON[3])
    for lx in (cx - R // 2 - 2, cx + R // 2 - 2):
        c.rect(lx, cy + R // 2 - 2, 4, foot_y - (cy + R // 2 - 2), IRON[3])
        c.rect(lx, cy + R // 2 - 2, 1, foot_y - (cy + R // 2 - 2), IRON[1])
    for lx in (cx - R + 2, cx - R // 2 - 3, cx + R // 2 - 3, cx + R - 7):
        c.rect(lx, foot_y - 3, 6, 4, CONCRETE[3]); c.rect(lx, foot_y - 3, 6, 1, CONCRETE[1])


def bullet_tank(c, x, y, w, R=10, r=TANK_WHITE, accent=None):
    ground_shadow_rect(c, x + 2, y + R + 5, w + 4, 6, 0.58)
    for sx in (x + w // 4 - 3, x + 3 * w // 4 - 3):
        c.rect(sx, y + R - 2, 7, 10, CONCRETE[3])
        c.rect(sx, y + R - 2, 2, 10, CONCRETE[1])
    pipe_h(c, x, y - R, w, d=2 * R + 1, r=r, flanges=24)
    if accent:
        c.rect(x + 2, y, w - 4, 2, accent[2])
    for end_x, sgn in ((x, -1), (x + w - 1, 1)):
        for dy in range(-R, R + 1):
            for dx in range(0, R + 1):
                nx = (dx * sgn) / max(1.0, R)
                ny = dy / max(1.0, R)
                d2 = nx * nx + ny * ny
                if d2 <= 1.0:
                    nz = math.sqrt(max(0.0, 1.0 - d2))
                    lit = max(0.0, -0.45 * nx - 0.55 * ny + 0.70 * nz)
                    c.p(end_x + dx * sgn, y + dy, r[max(0, min(7, int((1 - lit) * 6.0)))])


def cooling_tower(b, cx, foot_y, base_rx=54, height=225, r=COOL_CONC, striped_lip=False, seed=0):
    c = b.c
    top_y = foot_y - height
    neck_y = top_y + round(height * 0.30)
    rim_rx = round(base_rx * 0.72)
    ey_top = max(8, round(rim_rx * PERSP))
    ey_base = max(10, round(base_rx * PERSP))
    strut_h = max(14, round(height * 0.085))

    ground_shadow_ellipse(c, cx + 16, foot_y + 10, base_rx + 8, max(8, round(ey_base * 0.75)), 0.60)

    for x in range(cx - base_rx - 3, cx + base_rx + 4):
        nx = (x - cx) / max(1.0, base_rx + 3)
        if abs(nx) > 1.0:
            continue
        arc_b = round(ey_base * math.sqrt(max(0.0, 1.0 - nx * nx)))
        for dy in range(strut_h):
            c.p(x, foot_y - strut_h + dy + arc_b, INK[5] if dy > 3 else r[6])
        for k in range(5):
            c.p(x, foot_y + arc_b - 2 + k, CONCRETE[1 if k == 0 else 3 if k < 4 else 6])

    for k in range(-base_rx + 5, base_rx - 4, 10):
        nx0 = k / max(1.0, base_rx)
        arc_k = round(ey_base * math.sqrt(max(0.0, 1.0 - nx0 * nx0)))
        col1 = r[1 if k < -base_rx // 3 else 3 if k < base_rx // 3 else 5]
        col2 = r[2 if k < -base_rx // 3 else 4 if k < base_rx // 3 else 6]
        for dy in range(strut_h):
            t = dy / max(1, strut_h - 1)
            yy = foot_y - strut_h + dy + arc_k
            c.rect(cx + k + round((t - 0.5) * 6), yy, 2, 1, col1)
            c.rect(cx + k - round((t - 0.5) * 6), yy, 2, 1, col2)

    shell_bot = foot_y - strut_h
    for yy in range(top_y, shell_bot + ey_base + 1):
        y_clamped = max(top_y, min(shell_bot, yy))
        if y_clamped < neck_y:
            u2 = (neck_y - y_clamped) / max(1, neck_y - top_y)
            rx = round(base_rx * (0.61 + 0.11 * u2 * u2))
        else:
            u = (y_clamped - neck_y) / max(1, shell_bot - neck_y)
            rx = round(base_rx * (0.61 + 0.39 * u * u))
        ey_here = max(6, round(rx * PERSP))
        for xx in range(cx - rx, cx + rx + 1):
            nx = (xx - cx) / max(1.0, rx)
            arc = round(ey_here * math.sqrt(max(0.0, 1.0 - nx * nx)))
            y_surf = yy - arc
            if y_surf < top_y or y_surf > shell_bot:
                continue
            if y_surf < neck_y:
                u2 = (neck_y - y_surf) / max(1, neck_y - top_y)
                rx_true = round(base_rx * (0.61 + 0.11 * u2 * u2))
            else:
                u = (y_surf - neck_y) / max(1, shell_bot - neck_y)
                rx_true = round(base_rx * (0.61 + 0.39 * u * u))
            if abs(xx - cx) > rx_true:
                continue
            nx_t = (xx - cx) / max(1.0, rx_true)
            ny = -0.22 if y_surf > neck_y else 0.16
            lit = max(0.0, min(1.0, 0.58 - 0.58 * nx_t - 0.14 * ny))
            if nx_t > 0.78:
                lit = min(1.0, lit + 0.08)
            st = int((1 - lit) * 6.0)
            if (y_surf - top_y) % 12 == 0:
                st = min(7, st + 1)
            elif (y_surf - top_y) % 12 == 1 and nx_t < 0.1:
                st = max(0, st - 1)
            if y_surf > neck_y and h2(xx // 5, 1, seed + 17) < 0.24 and h2(xx, y_surf // 4, seed + 19) < 0.65:
                st = min(7, st + 1)
            if y_surf > shell_bot - 14 and h2(xx // 4, y_surf // 3, seed + 23) < 0.34:
                c.p(xx, yy, MOSS[min(7, max(4, st))])
                continue
            pal = SAFETY_RED if (striped_lip and y_surf - top_y < 10) else r
            c.p(xx, yy, pal[max(0, min(7, st))])

    for dy in range(-ey_top, ey_top + 1):
        for dx in range(-rim_rx, rim_rx + 1):
            d2 = (dx / max(1.0, rim_rx)) ** 2 + (dy / max(1.0, ey_top)) ** 2
            if d2 <= 1.0:
                inner = (dx / max(1.0, rim_rx - 4)) ** 2 + (dy / max(1.0, max(2, ey_top - 3))) ** 2
                if inner <= 1.0:
                    c.p(cx + dx, top_y + dy, r[5] if (dy < -ey_top // 3 and dx > 0) else r[7] if dy < 1 else r[6])
                else:
                    c.p(cx + dx, top_y + dy, r[0] if dy < 0 else r[2] if dx < 0 else r[4])

    for ox in (-rim_rx // 2, 0, rim_rx // 2):
        b.smoke.append([cx + ox, top_y - 2, 'steam'])


def smokestack(b, cx, foot_y, height=165, r=CONC_RAW, style='concrete', top_w=6.5, beacon=True):
    c = b.c
    top_y = foot_y - height
    for yy in range(top_y, foot_y + 4):
        t = max(0.0, min(1.0, (yy - top_y) / max(1, height)))
        hw = top_w + (2.8 if style == 'battersea' else 4.5) * t
        ey_h = max(2, round(hw * PERSP))
        lx, rx = int(math.floor(cx - hw)), int(math.ceil(cx + hw))
        for xx in range(lx, rx + 1):
            nx = (xx - cx) / max(1.0, hw)
            if abs(nx) > 1.0:
                continue
            arc = round(ey_h * math.sqrt(max(0.0, 1.0 - nx * nx)))
            y_surf = yy - arc
            if y_surf < top_y or y_surf > foot_y:
                continue
            band = (y_surf - top_y) // 16
            striped = (style == 'concrete') and ((y_surf - top_y) < height * 0.54)
            pal = (SAFETY_RED if band % 2 == 0 else WHITE) if striped else r
            lit = max(0.0, min(1.0, 0.58 - 0.56 * nx))
            st = int((1 - lit) * 5.6)
            if style == 'battersea' and (xx - cx) % 3 == 0:
                st = min(7, st + 1)
            elif style == 'victorian' and ((y_surf - top_y) % 3 == 2 or (xx + ((y_surf - top_y) // 3) * 3) % 6 == 0):
                st = min(7, st + 1)
            if (y_surf - top_y) < 10:
                st = min(7, st + 1)
            if style != 'battersea' and (y_surf - top_y) in (28, 64, 102, 138, 174):
                c.p(xx, yy, IRON[1 if nx < 0 else 5])
                continue
            c.p(xx, yy, pal[max(1, min(7, st))])

    tw = int(top_w)
    ey_t = max(3, round(tw * PERSP))
    if style == 'battersea':
        for dy in range(-ey_t - 4, ey_t + 3):
            for dx in range(-tw - 2, tw + 3):
                d2 = (dx / max(1.0, tw + 2)) ** 2 + (dy / max(1.0, ey_t + 1)) ** 2
                if d2 <= 1.0:
                    c.p(cx + dx, top_y + dy, r[7] if d2 < 0.45 else r[0] if dy < 0 else r[3])
    elif style == 'victorian':
        for dy in range(-ey_t - 4, ey_t + 4):
            for dx in range(-tw - 3, tw + 4):
                d2 = (dx / max(1.0, tw + 3)) ** 2 + (dy / max(1.0, ey_t + 2)) ** 2
                if d2 <= 1.0:
                    c.p(cx + dx, top_y + dy, INK[6] if d2 < 0.40 else LIMESTONE[0 if dy < 0 else 3])
    else:
        for dy in range(-ey_t, ey_t + 1):
            for dx in range(-tw - 1, tw + 2):
                d2 = (dx / max(1.0, tw + 1)) ** 2 + (dy / max(1.0, ey_t)) ** 2
                if d2 <= 1.0:
                    c.p(cx + dx, top_y + dy, INK[6] if d2 < 0.45 else IRON[1 if dy < 0 else 4])
        curved_catwalk(b, cx, top_y + 18, tw + 5, r=IRON, rail=SAFETY_YELLOW, lamp=False)

    b.smoke.append([cx, top_y - 4, 'stack'])
    if beacon:
        b.overlays.append(['beacon', cx - 3, top_y - 10])
        b.beacons.append((cx, top_y - 6))


def rotary_kiln(b, x0, y0, x1, y1, R=13, r=STEEL_DARK, foot_y=None):
    c = b.c
    fy = foot_y if foot_y is not None else b.base - 10
    steps = max(1, abs(x1 - x0))
    ground_shadow_rect(c, x0 + 4, fy - 4, abs(x1 - x0), 7, 0.58)
    for frac in (0.28, 0.72):
        px = round(x0 + (x1 - x0) * frac)
        py = round(y0 + (y1 - y0) * frac) + R - 2
        c.rect(px - 6, py, 13, fy - py, CONCRETE[3])
        c.rect(px - 6, py, 3, fy - py, CONCRETE[1])
        c.rect(px + 6, py, 1, fy - py, CONCRETE[5])
        c.rect(px - 7, py - 2, 15, 3, IRON[4])

    for i in range(steps + 1):
        u = i / steps
        xx = round(x0 + (x1 - x0) * u)
        cy = round(y0 + (y1 - y0) * u)
        tyre = abs(u - 0.28) < 0.045 or abs(u - 0.72) < 0.045
        rr = R + (2 if tyre else 0)
        pal = ALU if tyre else (RUST_STAIN if (0.44 < u < 0.62) else r)
        for dy in range(-rr, rr + 1):
            ny = dy / max(1.0, rr)
            lit = max(0.0, min(1.0, 0.55 - 0.56 * ny))
            st = int((1 - lit) * 5.6)
            curve_shift = round(2.5 * math.sqrt(max(0.0, 1.0 - ny * ny)))
            if not tyre and (i - curve_shift) % 14 == 0:
                st = min(7, st + 1)
            c.p(xx, cy + dy, pal[max(0, min(7, st))])


def switchyard_bay(b, x0, x1, base, fenced=True):
    c = b.c
    W = x1 - x0
    pad_top = base - 38
    c.rect(x0, pad_top, W, 38, CONCRETE[2]); c.rect(x0, pad_top, W, 2, CONCRETE[0])
    c.rect(x0, base - 3, W, 3, CONCRETE[5])
    if fenced:
        c.rect(x0, pad_top - 10, W, 1, IRON[2])
        for fx in range(x0, x1, 8):
            c.rect(fx, pad_top - 10, 1, 10, IRON[3])
    gy = base - 64
    c.rect(x0 + 4, gy, 3, 56, IRON[3]); c.rect(x0 + 4, gy, 1, 56, IRON[1])
    c.rect(x1 - 7, gy, 3, 56, IRON[4])
    truss_h(c, x0 + 4, gy, W - 8, h=6, r=IRON)
    first_arc = True
    for tx in range(x0 + 12, x1 - 30, 38):
        ground_shadow_rect(c, tx + 3, base - 10, 29, 7, 0.56)
        c.rect(tx, base - 44, 28, 10, IRON[2]); c.rect(tx, base - 44, 28, 2, IRON[1])
        c.rect(tx, base - 34, 28, 26, IRON[4]); c.rect(tx, base - 34, 2, 26, IRON[1])
        for rx in range(tx + 3, tx + 25, 4):
            c.rect(rx, base - 30, 2, 18, IRON[3]); c.rect(rx + 2, base - 30, 1, 18, IRON[6])
        pipe_h(c, tx + 4, base - 48, 20, d=5, r=DOVE, flanges=0)
        for ix in (tx + 5, tx + 14, tx + 23):
            c.rect(ix, base - 52, 2, 12, WHITE[1])
            for iy in (base - 50, base - 47, base - 44):
                c.rect(ix - 1, iy, 4, 1, DOVE[3])
            c.rect(ix, gy + 6, 1, (base - 52) - (gy + 6), IRON[5])
        if first_arc:
            b.overlays.append(['hv-arc', tx + 4, base - 58])
            first_arc = False


def roll_door(b, cx, base, w=32, h=46, open_frac=0.0, number=None, furnace=False):
    c = b.c
    x, y = cx - w // 2, base - h
    c.rect(x - 3, y - 3, w + 6, h + 3, IRON[5]); c.rect(x - 3, y - 3, w + 6, 1, IRON[2])
    if furnace:
        c.rect(x, y, w, h, IRON[6])
        for yy in range(y, base):
            t = (yy - y) / max(1, h - 1)
            for xx in range(x, x + w):
                dx_n = abs((xx - cx) / max(1.0, w * 0.5))
                heat = max(0.0, (t * 0.92 + 0.12) * (1.0 - 0.55 * dx_n * dx_n))
                col = FURNACE[0] if heat > 0.76 else FURNACE[1] if heat > 0.54 else FURNACE[3] if heat > 0.34 else FURNACE[5] if heat > 0.18 else IRON[6]
                c.p(xx, yy, col)
        c.rect(x, y + 6, w, 3, IRON[5])
        c.rect(cx - 1, y + 9, 2, 12, IRON[5])
        c.rect(cx - 6, y + 20, 13, 10, IRON[5]); c.rect(cx - 5, y + 21, 11, 2, FURNACE[1])
        c.rect(cx - 1, y + 30, 3, h - 32, FURNACE[0])
        c.rect(x + 2, base - 5, w - 4, 4, FURNACE[1])
        c.rect(x, y, 3, h, IRON[5]); c.rect(x + w - 3, y, 3, h, IRON[5])
        b.furnaces.append((x + 3, y + 10, w - 6, h - 12))
        b.overlays.append(['molten-pour', cx - 6, y + 28])
    else:
        c.rect(x, y, w, h, ROOM[5]); c.rect(x, y, w, 6, ROOM[6])
        c.rect(x + 5, y + 3, w - 10, 2, CREAM[0])
        c.rect(x + 3, base - 12, 10, 10, OAK[3]); c.rect(x + 3, base - 12, 10, 1, OAK[1])
        c.rect(x + 15, base - 8, 11, 6, CONCRETE[2])
    shut_h = round(h * (1.0 - open_frac))
    for yy in range(y, y + shut_h):
        c.rect(x, yy, w, 1, ALU[(1, 2, 2, 3)[(yy - y) % 4]])
    if 0 < shut_h < h and not furnace:
        c.rect(x, y + shut_h - 1, w, 2, IRON[4])
        b.panes.append((x + 1, y + shut_h + 1, w - 2, h - shut_h - 3, 'shop', True))
    for bx in (x - 6, x + w + 3):
        c.rect(bx, base - 13, 3, 13, SAFETY_YELLOW[2]); c.rect(bx, base - 13, 1, 13, SAFETY_YELLOW[0])
        c.rect(bx, base - 10, 3, 2, IRON[5])
    if number is not None:
        c.rect(cx - 6, y - 10, 12, 8, SAFETY_YELLOW[1])
        c.rect(cx - 5, y - 9, 10, 6, IRON[5])
        glyphs = {
            1: ('.#.', '##.', '.#.', '.#.', '###'),
            2: ('###', '..#', '###', '#..', '###'),
            3: ('###', '..#', '###', '..#', '###'),
            4: ('#.#', '#.#', '###', '..#', '..#'),
            5: ('###', '#..', '###', '..#', '###'),
            6: ('###', '#..', '###', '#.#', '###'),
            7: ('###', '..#', '..#', '.#.', '.#.'),
            8: ('###', '#.#', '###', '#.#', '###'),
            9: ('###', '#.#', '###', '..#', '###'),
        }
        g = glyphs.get(int(number) % 10, glyphs[1])
        for gy, row in enumerate(g):
            for gx, ch in enumerate(row):
                if ch == '#':
                    c.p(cx - 1 + gx, y - 8 + gy, WHITE[0])
    if not furnace:
        b.door_x = cx
        b.door_size = (w, h)
        b.door_ground = base + 1


def industrial_lamp(b, cx, y):
    c = b.c
    c.rect(cx - 3, y, 7, 2, IRON[3]); c.rect(cx - 3, y, 7, 1, IRON[1])
    c.rect(cx - 1, y + 2, 3, 2, GOLD[0])
    b.lamp(cx, y + 2, 'warm')


def arched_cathedral_window(b, x, y, w, h, frame=IRON, trim=LIMESTONE, mullions=3,
                            transoms=5, arch=True, furnace=False, lit_always=True,
                            glass=TURQ_GLASS, seed=0):
    c = b.c
    ar = w // 2 if arch else 0
    top_rect = y + ar
    if arch:
        cx, cy = x + w // 2, top_rect
        for dy in range(-ar - 3, 1):
            for dx in range(-ar - 3, ar + 4):
                d = math.hypot(dx, dy)
                if ar <= d <= ar + 3.2:
                    ang = math.atan2(dy, dx)
                    voussoir = int((ang + math.pi) / (math.pi / 7)) % 2
                    st = 1 if (dx < 0 and dy < -2) else 2 if dx < 2 else 4
                    c.p(cx + dx, cy + dy, trim[min(7, st + (1 if voussoir else 0))])
                elif d < ar:
                    shade = 4 if dy < -ar * 0.55 else 3 if dx > 0 else 2
                    c.p(cx + dx, cy + dy, (FURNACE if furnace else glass)[shade])
    else:
        c.rect(x - 2, y - 3, w + 4, 3, trim[2]); c.rect(x - 2, y - 3, w + 4, 1, trim[0])

    c.rect(x - 1, top_rect, 1, h - ar, trim[4])
    c.rect(x + w, top_rect, 1, h - ar, trim[1])
    bh = h - ar
    for yy in range(top_rect, y + h):
        t = (yy - top_rect) / max(1, bh)
        for xx in range(x, x + w):
            if furnace:
                dx_n = abs(((xx - x) / max(1.0, w)) * 2 - 1)
                glow = max(0.0, t * 1.05 - 0.25 * dx_n * dx_n)
                if ((xx - x) % 11 in (4, 5)) and 0.35 < t < 0.78:
                    c.p(xx, yy, IRON[5])
                elif glow > 0.78:
                    c.p(xx, yy, FURNACE[0])
                elif glow > 0.56:
                    c.p(xx, yy, FURNACE[1])
                elif glow > 0.34:
                    c.p(xx, yy, FURNACE[3])
                elif glow > 0.16:
                    c.p(xx, yy, FURNACE[5])
                else:
                    c.p(xx, yy, IRON[6])
            else:
                diag = ((xx - x) + (yy - top_rect)) % 19
                if 0.22 < t < 0.28 and bh >= 50:
                    c.p(xx, yy, IRON[5])
                elif t > 0.68 and (((xx - x) // 6 + seed) % 3 != 1 or t > 0.84):
                    c.p(xx, yy, glass[6])
                elif diag in (4, 5) and t < 0.65:
                    c.p(xx, yy, glass[1])
                else:
                    c.p(xx, yy, glass[4 if t < 0.14 else 3 if t < 0.55 else 5])
    if not furnace and w >= 14 and bh >= 30:
        for lx in range(x + 4, x + w - 3, max(8, w // 2)):
            c.rect(lx, top_rect + 6, 3, 2, GOLD[0]); c.rect(lx + 1, top_rect, 1, 6, IRON[5])
    for m in range(1, mullions):
        mx = x + round(w * m / mullions)
        y_start = y + (ar - round(math.sqrt(max(0, ar * ar - (mx - (x + w // 2)) ** 2)))) if arch else y
        c.rect(mx, y_start, 1, y + h - y_start, frame[5])
    for t_i in range(1, transoms + 1):
        ty = top_rect + round(bh * t_i / (transoms + 1))
        c.rect(x, ty, w, 1, frame[5])
    if arch:
        c.rect(x, top_rect, w, 2, frame[4])
        cx, cy = x + w // 2, top_rect
        for ang_deg in (45, 90, 135):
            rad = math.radians(ang_deg)
            for rr in range(2, ar):
                c.p(cx + round(math.cos(rad) * rr), cy - round(math.sin(rad) * rr), frame[5])
    c.rect(x - 2, y + h, w + 4, 3, trim[2]); c.rect(x - 2, y + h, w + 4, 1, trim[0])
    c.rect(x - 2, y + h + 3, w + 4, 1, trim[5])
    op.cast(c, x - 1, y + h + 4, w + 2, 3, 0.58)
    if furnace:
        b.furnaces.append((x + 1, top_rect + 2, w - 2, bh - 3))
    else:
        b.panes.append((x + 1, top_rect + 1, w - 2, bh - 2, 'warm', lit_always))


def conveyor_bridge(c, x0, y0, x1, y1, h=11, r=STEEL_SHEET, roof_r=ROOF_SLATE, supports=True, foot_y=None, trestle_fracs=(0.35, 0.68)):
    dx, dy = abs(x1 - x0), abs(y1 - y0)
    steps = max(1, dx, dy)
    if supports and foot_y is not None:
        for frac in trestle_fracs:
            tx = round(x0 + (x1 - x0) * frac)
            ty = round(y0 + (y1 - y0) * frac) + h
            if foot_y - ty > 16:
                truss_v(c, tx, ty, foot_y, hw_top=3, hw_bot=7, r=IRON)
    # Steep grain chutes draw as a smooth enclosed duct perpendicular to the run instead of vertical slices.
    if dy > dx:
        half = max(3, h // 2)
        for i in range(steps + 1):
            u = i / steps
            xx = round(x0 + (x1 - x0) * u)
            yy = round(y0 + (y1 - y0) * u)
            collar = (i % 18) in (0, 1)
            for ox in range(-half, half + 1):
                if ox == -half:
                    col = r[0] if not collar else IRON[2]
                elif ox < 0:
                    col = r[1] if not collar else IRON[3]
                elif ox < half - 1:
                    col = r[3] if not collar else IRON[4]
                elif ox == half - 1:
                    col = r[5]
                else:
                    col = IRON[5]
                c.p(xx + ox, yy, col)
        return
    for i in range(steps + 1):
        u = i / steps
        xx = round(x0 + (x1 - x0) * u)
        yy = round(y0 + (y1 - y0) * u)
        c.rect(xx, yy + h, 1, 4, IRON[4])
        if i % 6 == 0:
            c.p(xx, yy + h + 1, IRON[2])
        c.rect(xx, yy - 6, 1, 6, roof_r[1 if i % 5 == 0 else 2 if i % 5 < 3 else 3])
        c.p(xx, yy - 6, roof_r[0]); c.p(xx, yy - 1, roof_r[5])
        rib = r[1] if i % 4 == 0 else r[3] if i % 4 == 3 else r[2]
        c.rect(xx, yy, 1, h, rib); c.p(xx, yy + h - 1, r[5])
        if (i % 18) in (6, 7, 8, 9, 10):
            c.rect(xx, yy + 3, 1, 4, TURQ_GLASS[2 if i % 18 < 9 else 4])


def gasholder_assembly(b, cx, foot_y, rx=80, h=220, bell_r=GASHOLDER_RED, iron_r=IRON_BLUE,
                       lifts=3, brick_tank=True, seed=0):
    c = b.c
    ey = max(10, round(rx * PERSP))
    tank_h = 28 if brick_tank else 10
    bell_foot = foot_y - tank_h
    bell_h = h - tank_h - 14
    top_y = bell_foot - bell_h
    frame_top = top_y - 12

    ground_shadow_ellipse(c, cx + 14, foot_y + 10, rx + 10, max(8, round(ey * 0.72)), 0.58)

    n_cols = 7 if rx >= 68 else 5
    back_xs = [cx + round(math.sin(-math.pi * 0.44 + i * (math.pi * 0.88) / (n_cols - 1)) * (rx + 5))
               for i in range(n_cols)]
    for dx in range(-rx - 4, rx + 5):
        nx = dx / max(1.0, rx + 5)
        dy_back = -round(ey * math.sqrt(max(0.0, 1.0 - nx * nx)))
        c.rect(cx + dx, frame_top + dy_back, 1, 4, iron_r[5])
        c.p(cx + dx, frame_top + dy_back, iron_r[3])
    for gx in back_xs[1:-1]:
        nx = (gx - cx) / max(1.0, rx + 5)
        dy_b = -round(ey * math.sqrt(max(0.0, 1.0 - nx * nx)))
        c.rect(gx - 1, frame_top + dy_b - 6, 3, 24, iron_r[5])
        c.rect(gx, frame_top + dy_b - 10, 1, 5, iron_r[3])

    lift_h = bell_h // lifts
    for li in range(lifts):
        ly_foot = bell_foot - li * lift_h
        lrx = rx - 6 - li * 4
        lh = lift_h + (8 if li < lifts - 1 else 0)
        cylinder(c, cx, ly_foot, lrx, lh, bell_r, rings=(ly_foot - lh + 4,), cap=False,
                 seam_step=12, rust=0.30, shadow=False, seed=seed + li * 17)
    top_rx = rx - 6 - (lifts - 1) * 4
    dome_rise = max(16, round(top_rx * 0.34))
    dome_cap(c, cx, top_y + 2, top_rx, dome_rise, bell_r, ribs=True)
    apex_y = top_y - round(dome_rise * 0.54)
    c.rect(cx - 5, apex_y - 3, 11, 5, iron_r[3]); c.rect(cx - 5, apex_y - 3, 11, 1, iron_r[1])
    c.rect(cx - 3, apex_y - 6, 7, 3, iron_r[2]); c.rect(cx - 3, apex_y - 6, 7, 1, iron_r[0])
    b.smoke.append([cx, apex_y - 8, 'vent'])

    if brick_tank:
        pl_rx = rx + 6
        ey_pl = round(pl_rx * PERSP)
        for x in range(cx - pl_rx, cx + pl_rx + 1):
            nx = (x - cx) / max(1.0, pl_rx)
            arc = round(ey_pl * math.sqrt(max(0.0, 1.0 - nx * nx)))
            lit = max(0.0, min(1.0, 0.56 - 0.54 * nx))
            base_st = int((1 - lit) * 5.2)
            for y in range(foot_y - tank_h + arc, foot_y + arc + 1):
                y_s = y - arc
                row = (y_s - (foot_y - tank_h)) // 4
                brick_edge = ((y_s - (foot_y - tank_h)) % 4 == 3) or ((x + (row % 2) * 4) % 8 == 0)
                st = min(7, base_st + (1 if brick_edge else 0))
                if y_s < foot_y - tank_h + 4:
                    c.p(x, y, LIMESTONE[max(0, min(7, base_st - 1 if y_s == foot_y - tank_h else base_st + 1))])
                elif y >= foot_y + arc - 1:
                    c.p(x, y, BRICK_SOOT[min(7, base_st + 2)])
                else:
                    c.p(x, y, BRICK_SOOT[st])

    col_angs = [-math.pi * 0.46 + i * (math.pi * 0.92) / (n_cols - 1) for i in range(n_cols)]
    col_pts = [(cx + round(math.sin(a) * (rx + 5)), round(ey * math.cos(a))) for a in col_angs]
    tiers = 4 if h >= 190 else 3
    tier_ys = [frame_top + round((foot_y - tank_h - frame_top) * i / tiers) for i in range(tiers + 1)]

    for ti in range(tiers):
        ty0, ty1 = tier_ys[ti], tier_ys[ti + 1]
        for dx in range(-rx - 5, rx + 6):
            nx = dx / max(1.0, rx + 5)
            arc = round(ey * math.sqrt(max(0.0, 1.0 - nx * nx)))
            yy = ty0 + arc
            c.rect(cx + dx, yy, 1, 2, iron_r[1 if nx < 0.1 else 3])
            c.rect(cx + dx, yy + 5, 1, 2, iron_r[4 if nx < 0.1 else 6])
            if (dx + rx) % 5 == 0:
                c.rect(cx + dx, yy + 2, 1, 3, iron_r[2 if nx < 0 else 4])
            elif (dx + rx) % 5 in (2, 3):
                c.p(cx + dx, yy + 2 + ((dx + rx) % 2), iron_r[3])
        for ci in range(len(col_pts) - 1):
            (xA, dA), (xB, dB) = col_pts[ci], col_pts[ci + 1]
            yA0, yB0 = ty0 + dA + 6, ty0 + dB + 6
            yA1, yB1 = ty1 + dA, ty1 + dB
            steps = max(1, max(abs(xB - xA), abs(yB1 - yA0)))
            for k in range(steps + 1):
                u = k / steps
                c.p(round(xA + (xB - xA) * u), round(yA0 + (yB1 - yA0) * u), iron_r[3])
                c.p(round(xB + (xA - xB) * u), round(yB0 + (yA1 - yB0) * u), iron_r[5])

    for i, (gx, arc_g) in enumerate(col_pts):
        y_top, y_bot = frame_top + arc_g, foot_y + arc_g
        shade_l = 1 if i < len(col_pts) // 2 else 2
        shade_r = 4 if i < len(col_pts) // 2 else 6
        c.rect(gx - 2, y_top, 5, y_bot - y_top, iron_r[shade_l + 1])
        c.rect(gx - 2, y_top, 2, y_bot - y_top, iron_r[shade_l])
        c.rect(gx + 2, y_top, 1, y_bot - y_top, iron_r[shade_r])
        c.rect(gx - 4, foot_y - tank_h + arc_g - 3, 9, 7, iron_r[3])
        c.rect(gx - 4, foot_y - tank_h + arc_g - 3, 9, 1, iron_r[1])
        c.rect(gx - 3, y_top - 3, 7, 3, iron_r[2]); c.rect(gx - 3, y_top - 3, 7, 1, iron_r[0])
        c.rect(gx - 2, y_top - 7, 5, 4, iron_r[1]); c.p(gx - 1, y_top - 6, iron_r[0])
        c.rect(gx, y_top - 12, 1, 5, iron_r[2])
        if i in (0, len(col_pts) - 1):
            b.lamp(gx, y_top - 12, 'warm')


def blast_furnace_tower(b, cx, foot_y, h=245, body_r=IRON_WARM, frame_r=IRON, seed=0):
    c = b.c
    top_y = foot_y - h
    fw = 35
    ground_shadow_ellipse(c, cx + 12, foot_y + 8, 34, 15, 0.58)
    for sx in (cx - fw, cx + fw):
        c.rect(sx - 2, top_y + 24, 4, foot_y - (top_y + 24), frame_r[5])
    hearth_h = 54
    cylinder(c, cx, foot_y, 26, hearth_h, body_r, rings=(foot_y - hearth_h + 6,), cap=False,
             seam_step=12, rust=0.42, shadow=False, seed=seed)
    for tx_off in (-16, -6, 4, 14):
        nx = tx_off / 26.0
        dy_c = round(10 * math.sqrt(max(0.0, 1.0 - nx * nx)))
        tx, ty = cx + tx_off, foot_y - 26 + dy_c
        c.rect(tx, ty, 5, 6, FURNACE[1]); c.rect(tx + 1, ty + 1, 3, 4, FURNACE[0])
        b.furnaces.append((tx, ty, 5, 6))

    bustle_y = foot_y - hearth_h - 4
    for dx in range(-32, 33):
        nx = dx / 32.0
        arc = round(12 * math.sqrt(max(0.0, 1.0 - nx * nx)))
        for k in range(9):
            c.p(cx + dx, bustle_y + arc + k, RUST_STAIN[1 if k < 2 else 2 if k < 5 else 4 if k < 8 else 6])

    shaft_bot = bustle_y + 4
    shaft_top = top_y + 42
    sh = max(1, shaft_bot - shaft_top)
    for yy in range(shaft_top, shaft_bot + 10):
        t = max(0.0, min(1.0, (yy - shaft_top) / sh))
        rx = round(14 + 13 * t)
        ey_h = max(4, round(rx * PERSP))
        for xx in range(cx - rx, cx + rx + 1):
            nx = (xx - cx) / max(1.0, rx)
            arc = round(ey_h * math.sqrt(max(0.0, 1.0 - nx * nx)))
            y_s = yy - arc
            if y_s < shaft_top or y_s > shaft_bot:
                continue
            lit = max(0.0, min(1.0, 0.56 - 0.56 * nx))
            st = int((1 - lit) * 6.0)
            if (y_s - shaft_top) % 10 == 0:
                st = min(7, st + 1)
            c.p(xx, yy, body_r[max(0, min(7, st))])

    cylinder(c, cx, shaft_top + 4, 15, 18, frame_r, cap=True, seam_step=8, rust=0.3, shadow=False, seed=seed + 3)
    for bx in (cx - 10, cx + 8):
        pipe_v(c, bx, top_y - 6, shaft_top - 10, d=4, r=frame_r, flanges=10)
        c.rect(bx - 1, top_y - 8, 6, 3, frame_r[2])
    b.smoke.append([cx - 8, top_y - 9, 'stack'])
    b.overlays.append(['flame-small', cx + 7, top_y - 16])
    b.flares.append((cx + 10, top_y - 10))

    deck_ys = [foot_y - 66, foot_y - 106, foot_y - 146, foot_y - 186, shaft_top - 10]
    for sx, side in ((cx - fw, 0), (cx + fw, 1)):
        c.rect(sx - 2, top_y + 18, 5, foot_y - (top_y + 18), frame_r[2 if side == 0 else 4])
        c.rect(sx - 2, top_y + 18, 2, foot_y - (top_y + 18), frame_r[0 if side == 0 else 2])
    truss_h(c, cx - fw - 4, top_y + 16, 2 * fw + 9, h=9, r=frame_r)
    for dy in deck_ys:
        catwalk(b, cx - fw - 4, cx + fw + 5, dy, r=frame_r, lamp=True)


def cyclone_preheater(b, x, y, w, h, levels=5, conc_r=CONC_DUST, steel_r=STEEL_DARK, seed=0):
    c = b.c
    lvl_h = h // levels
    ground_shadow_rect(c, x + 6, y + h - 4, w + 4, 9, 0.56)
    c.rect(x + 4, y + 4, w - 8, h - 4, INK[5])
    for li in range(levels):
        ly = y + li * lvl_h
        cy_top, cy_bot = ly + 6, ly + lvl_h - 4
        for ci, ox in enumerate((w // 3, 2 * w // 3)):
            ccx = x + ox
            cylinder(c, ccx, cy_top + (cy_bot - cy_top) // 2, 10, (cy_bot - cy_top) // 2 - 2,
                     steel_r, cap=True, seam_step=8, rust=0.35, shadow=False, seed=seed + li * 7 + ci)
            cone_h = max(8, (cy_bot - cy_top) // 2)
            for dy in range(cone_h):
                u = dy / max(1, cone_h - 1)
                rx = max(2, round(10 * (1 - 0.78 * u)))
                for dx in range(-rx, rx + 1):
                    nx = dx / max(1.0, rx)
                    lit = max(0.0, min(1.0, 0.56 - 0.56 * nx))
                    c.p(ccx + dx, cy_top + (cy_bot - cy_top) // 2 + 2 + dy, steel_r[max(1, min(7, int((1 - lit) * 5.8)))])
        pipe_v(c, x + w // 2 - 3, ly, ly + lvl_h, d=6, r=RUST_STAIN if li % 2 else steel_r, flanges=12)

    for px in (x, x + w // 2 - 2, x + w - 5):
        board_concrete(c, px, y, 5, h, conc_r, lift_h=10, seed=seed + px)
        c.rect(px, y, 1, h, conc_r[0]); c.rect(px + 4, y, 1, h, conc_r[5])
    for li in range(levels + 1):
        ly = y + li * lvl_h
        c.rect(x - 1, ly, w + 2, 4, conc_r[3]); c.rect(x - 1, ly, w + 2, 1, conc_r[0])
        op.cast(c, x + 2, ly + 4, w - 4, 3, 0.55)
        if li < levels:
            c.rect(x + 5, ly + lvl_h - 6, w - 10, 1, SAFETY_YELLOW[1])
            b.lamp(x + 8, ly + 6, 'warm'); b.lamp(x + w - 9, ly + 6, 'warm')

    flat_industrial_deck(b, x + 2, x + w - 2, y - 18, depth=26, membrane=ROOF_TAR,
                         coping=conc_r, skylights=0, fans=1, turbines=1, pipes=False, seed=seed + 90)
    board_concrete(c, x + 4, y - 18, w - 8, 18, conc_r, lift_h=8, seed=seed + 99)
    c.rect(x + 12, y - 12, w - 24, 8, TURQ_GLASS[3])
    for mx in range(x + 16, x + w - 12, 6):
        c.rect(mx, y - 12, 1, 8, IRON[5])
    b.panes.append((x + 12, y - 12, w - 24, 8, 'warm', True))


def industrial_animations():
    """Four-frame industrial overlay animations added to the main atlas:
    'flare' (blazing petrochemical derrick flame), 'molten-pour' (liquid steel stream),
    and 'hv-arc' (switchyard electrical discharge)."""
    out = {}
    for f in range(4):
        im = Image.new('RGBA', (15, 26))
        px = im.load()
        sway = (0, 1.4, -0.8, 1.0)[f]
        ht = (21, 24, 19, 23)[f]
        for yy in range(25, 25 - ht, -1):
            u = (25 - yy) / ht
            cx_f = 7.0 + sway * u * u + math.sin(u * 5.2 + f * 1.5) * 1.3
            hw = max(0.8, (1.0 - u) * 5.2 + (0.6 if u < 0.25 else 0))
            for xx in range(15):
                d = abs(xx - cx_f) / hw
                if d <= 1.0:
                    if u < 0.38 and d < 0.55:
                        px[xx, yy] = (255, 252, 214, 255)
                    elif u < 0.68 and d < 0.82:
                        px[xx, yy] = (255, 178, 56, 255)
                    else:
                        px[xx, yy] = (228, 86, 32, 235 if d < 0.85 else 155)
        for sx, sy in [((6, 2), (10, 5)), ((8, 1), (5, 4)), ((9, 3), (6, 6)), ((7, 2), (11, 4))][f]:
            px[sx, sy] = (255, 224, 118, 255)
        out[f'animation-flare-{f}'] = im

    for f in range(4):
        im = Image.new('RGBA', (13, 22))
        px = im.load()
        for yy in range(20):
            wave = (yy + f * 2) % 4
            px[6, yy] = (255, 254, 224, 255) if wave < 2 else (255, 222, 118, 255)
            px[5, yy] = (255, 166, 54, 240)
            px[7, yy] = (255, 166, 54, 240)
        spark_sets = [
            [(3, 17), (9, 16), (2, 13), (10, 14)],
            [(2, 16), (10, 15), (4, 12), (11, 17)],
            [(4, 18), (8, 15), (1, 14), (9, 12)],
            [(3, 15), (11, 16), (2, 18), (8, 13)],
        ][f]
        for sx, sy in spark_sets:
            px[sx, sy] = (255, 236, 138, 255)
            if sy + 1 < 22:
                px[sx, sy + 1] = (242, 112, 36, 190)
        out[f'animation-molten-pour-{f}'] = im

    for f in range(4):
        im = Image.new('RGBA', (20, 10))
        px = im.load()
        if f in (0, 2):
            pts = [(1, 5), (4, 3 if f == 0 else 6), (8, 6 if f == 0 else 2),
                   (12, 3 if f == 0 else 5), (15, 5), (18, 4)]
            for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
                n = max(abs(x1 - x0), abs(y1 - y0), 1)
                for i in range(n + 1):
                    xx = round(x0 + (x1 - x0) * i / n)
                    yy = round(y0 + (y1 - y0) * i / n)
                    px[xx, yy] = (224, 248, 255, 255)
                    for dy in (-1, 1):
                        if 0 <= yy + dy < 10 and px[xx, yy + dy][3] == 0:
                            px[xx, yy + dy] = (96, 198, 255, 140)
        out[f'animation-hv-arc-{f}'] = im

    return out


def rail_boxcar(c, x, rail_y, w=54, r=OXBLOOD, seed=0):
    ground_shadow_rect(c, x + 2, rail_y + 4, w + 2, 7, 0.52)
    for wx in (x + 7, x + 14, x + w - 16, x + w - 9):
        c.rect(wx, rail_y + 3, 4, 4, IRON[6]); c.rect(wx + 1, rail_y + 4, 2, 2, IRON[3])
    c.rect(x + 1, rail_y + 1, w - 2, 3, IRON[5])
    body_h = 22
    top_y = rail_y - body_h + 1
    c.rect(x, top_y, w, body_h, r[3])
    c.rect(x, top_y, 2, body_h, r[1]); c.rect(x + w - 2, top_y, 2, body_h, r[5])
    c.rect(x, top_y + body_h - 2, w, 2, r[6])
    for sx in range(x + 4, x + w - 3, 5):
        c.rect(sx, top_y + 2, 1, body_h - 4, r[4])
    # Sliding central freight door
    dx, dw = x + w // 2 - 7, 14
    c.rect(dx - 1, top_y + 1, dw + 2, 2, IRON[4])
    c.rect(dx, top_y + 3, dw, body_h - 5, r[2])
    c.rect(dx, top_y + 3, 1, body_h - 5, r[0])
    c.rect(dx + dw - 1, top_y + 3, 1, body_h - 5, r[5])
    c.rect(dx + 2, top_y + 7, dw - 4, 1, r[4]); c.rect(dx + 2, top_y + 13, dw - 4, 1, r[4])
    # Top-down arched freight roof with catwalk board
    roof_h = 9
    c.rect(x - 1, top_y - roof_h, w + 2, roof_h, STEEL_SHEET[3])
    c.rect(x - 1, top_y - roof_h, w + 2, 2, STEEL_SHEET[1])
    c.rect(x - 1, top_y - 1, w + 2, 1, STEEL_SHEET[5])
    c.rect(x + 2, top_y - roof_h // 2 - 1, w - 4, 3, OAK[3])
    c.rect(x + 2, top_y - roof_h // 2 - 1, w - 4, 1, OAK[1])


def solar_array(c, x0, y0, x1, y1, rows=3):
    W, H = x1 - x0, y1 - y0
    if W < 24 or H < 14:
        return
    gap = 4
    rh = max(7, (H - (rows - 1) * gap) // rows)
    for ri in range(rows):
        ry = y0 + ri * (rh + gap)
        if ry + rh > y1 + 1:
            break
        op.cast(c, x0 + 2, ry + rh, W, 3, 0.56)
        c.rect(x0, ry, W, rh, SOLAR_BLUE[3])
        c.rect(x0, ry, W, 1, ALU[1])
        c.rect(x0, ry + 1, W, 2, SOLAR_BLUE[1])
        c.rect(x0, ry + rh - 1, W, 1, SOLAR_BLUE[6])
        c.rect(x0, ry, 1, rh, ALU[2]); c.rect(x1 - 1, ry, 1, rh, IRON[5])
        # Horizontal cell string divider
        if rh >= 8:
            c.rect(x0 + 1, ry + rh // 2, W - 2, 1, SOLAR_BLUE[5])
        # Individual panel dividers with bright aluminum rack seams
        for px in range(x0 + 12, x1 - 4, 12):
            c.rect(px, ry, 1, rh, ALU[2])
            c.rect(px + 1, ry + 1, 2, rh - 2, SOLAR_BLUE[2])


def water_tower_tank(c, cx, foot_y, rx=18, h=26, legs_h=24, body_r=OAK):
    # Cross-braced steel trestle legs resting on the roof deck
    for side in (-1, 1):
        lx0 = cx + side * (rx - 4)
        lx1 = cx + side * (rx + 1)
        for dy in range(legs_h):
            t = dy / max(1, legs_h - 1)
            lx = round(lx0 + (lx1 - lx0) * t)
            c.rect(lx - 1, foot_y - legs_h + dy, 2, 1, IRON[4 if side > 0 else 2])
    c.rect(cx - 1, foot_y - legs_h, 2, legs_h, IRON[3])
    for dy in range(legs_h):
        t = dy / max(1, legs_h - 1)
        span = round((rx - 3) * (1 - 2 * t))
        c.p(cx + span, foot_y - legs_h + dy, IRON[4])
        c.p(cx - span, foot_y - legs_h + dy, IRON[4])
    # Timber/iron stave tank + conical cap
    tank_foot = foot_y - legs_h + 2
    cylinder(c, cx, tank_foot, rx, h, body_r, rings=(0.22, 0.52, 0.80), cap=False, seam_step=5, rust=0.18, seed=cx)
    # Conical roof over the tank
    cone_h = 13
    for dy in range(cone_h):
        t = dy / max(1, cone_h - 1)
        hw = max(1, round((rx + 2) * t))
        yy = tank_foot - h - cone_h + dy
        for dx in range(-hw, hw + 1):
            nx = dx / max(1.0, hw)
            st = 1 if nx < -0.35 else 2 if nx < 0.1 else 3 if nx < 0.55 else 5
            c.p(cx + dx, yy, ROOF_SLATE[st])
    c.rect(cx - 1, tank_foot - h - cone_h - 4, 2, 4, ALU[2])


def curtain_wall(b, x, y, w, h, cols=4, rows=2, glass=GLASS_DARK, frame=ALU, lit_prob=0.65, seed=0):
    c = b.c
    c.rect(x - 1, y - 1, w + 2, h + 2, IRON[5])
    c.rect(x, y, w, h, glass[3])
    cw = max(6, w // max(1, cols))
    rh = max(6, h // max(1, rows))
    for r in range(rows):
        ry = y + r * rh
        r_h = (y + h - ry) if r == rows - 1 else rh
        for col in range(cols):
            cx0 = x + col * cw
            c_w = (x + w - cx0) if col == cols - 1 else cw
            # Crisp diagonal sky reflection band
            for yy in range(ry + 1, ry + r_h - 1):
                for xx in range(cx0 + 1, cx0 + c_w - 1):
                    d = (xx - cx0) + (yy - ry)
                    st = 1 if (d % 15 in (3, 4)) else 2 if (yy - ry) < r_h // 2 else 3 if (yy - ry) < r_h - 3 else 4
                    c.p(xx, yy, glass[st])
            if h2(col, r, seed + 19) < lit_prob:
                b.panes.append((cx0 + 2, ry + 2, max(2, c_w - 3), max(2, r_h - 3), 'cool' if glass is GLASS_DARK else 'warm', True))
    for col in range(1, cols):
        mx = x + col * cw
        c.rect(mx, y, 2, h, frame[2]); c.rect(mx + 1, y, 1, h, frame[4])
    for r in range(1, rows):
        my = y + r * rh
        c.rect(x, my, w, 2, frame[3]); c.rect(x, my, w, 1, frame[1])
    c.rect(x, y, w, 1, frame[0]); c.rect(x, y + h - 1, w, 1, IRON[6])


def apply_industrial_finish(b, deep_edge=True):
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
    g = b.night.load()
    for bx, by in getattr(b, 'beacons', ()):
        for dy in range(-4, 5):
            for dx in range(-4, 5):
                d = math.hypot(dx, dy)
                if d <= 4.2 and 0 <= bx + dx < b.night.width and 0 <= by + dy < b.night.height:
                    g[bx + dx, by + dy] = (255, 110, 96, 255) if d < 1.2 else (255, 68, 56, 175) if d < 2.4 else (220, 42, 42, 70)
    for fx, fy in getattr(b, 'flares', ()):
        for dy in range(-22, 28):
            for dx in range(-14, 15):
                if not (0 <= fx + dx < b.night.width and 0 <= fy + dy < b.night.height):
                    continue
                if dy <= 6:
                    d = math.hypot(dx * 0.9, (dy + 6) * 0.62)
                    if d <= 10.0:
                        g[fx + dx, fy + dy] = (255, 248, 206, 255) if d < 3.0 else (255, 166, 52, 235) if d < 5.8 else (232, 86, 32, 115)
                elif abs(dx) <= 7 and c.px[fx + dx, fy + dy][3]:
                    a = max(0, int(115 * (1 - (dy - 6) / 22.0) * (1 - abs(dx) / 8.0)))
                    if a > 12:
                        g[fx + dx, fy + dy] = (255, 152, 62, a)
    for rx, ry, rw, rh in getattr(b, 'furnaces', ()):
        for yy in range(ry, ry + rh):
            for xx in range(rx, rx + rw):
                if 0 <= xx < b.night.width and 0 <= yy < b.night.height:
                    dq = c.px[xx, yy]
                    if max(dq[:3]) < 78:
                        continue
                    t = (yy - ry) / max(1, rh - 1)
                    g[xx, yy] = (255, 236, 152, 255) if t > 0.62 else (255, 152, 54, 242) if t > 0.30 else (218, 76, 32, 190)
        if ry + rh >= b.base - 26:
            for sy in range(ry + rh, min(b.night.height, b.base + 2)):
                for sx in range(max(0, rx - 4), min(b.night.width, rx + rw + 4)):
                    a = max(0, int(130 * (1 - (sy - (ry + rh)) / 14.0)))
                    if a > 15:
                        g[sx, sy] = (255, 138, 48, a)
    return c.im
