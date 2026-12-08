"""Stardew / Haunted Chocolatier 3/4 top-down agricultural parts library.

Built directly on the project's gold-master materials (`front_materials`),
openings (`front_openings`), gabled slope geometry (`front_house`), weathering
(`front_weather`) and finish (`front_kit`) — transparent backgrounds with zero
baked ground slabs, deep top-down sculpted roofs (45-55% of building height),
calm walls with deep shadowed openings, and 4 live farm animations
(`windpump`, `noria`, `doves`, `vane`).
"""
import math

from art import front_materials as fm
from art.front_materials import C, RAMPS, ramp, mix, h2
from art import front_openings as op
from art.front_house import bevel, brace, recess, pot, roof_slope, SHINGLE, RIDGE
from art.front_kit import outline, consolidate, finish
from art.front_weather import moss as roof_moss
from art.front_modern import (
    Block, ALU, DOVE, BRICK, BUFF, LIMESTONE, WHITE, CREAM, INK, OXBLOOD, ROOM, cast_right, unit,
)
from art.front_industrial_parts import (
    PERSP, OAK, BRICK_SOOT, IRON, IRON_WARM, IRON_BLUE,
    STEEL_SHEET, STEEL_DARK, CONC_RAW, CONC_DUST,
    TANK_SILVER, TANK_WHITE, SAFETY_YELLOW, SAFETY_RED, PIPE_BLUE,
    TURQ_GLASS, ROOF_TAR, ROOF_SLATE, ROOF_WHITE, SOLAR_BLUE, GLASS_DARK,
    ground_shadow_rect, ground_shadow_ellipse,
    board_concrete, corrugated_sheet,
    flat_industrial_deck, pipe_h, cylinder, roll_door, industrial_lamp,
    solar_array, curtain_wall, apply_industrial_finish,
)

# Agricultural OKLab ramps aligned to the project value ladder.
BARN_RED = ramp(24, 0.138, lift=-0.09)
BARN_CEDAR = ramp(44, 0.072, lift=-0.10)
BARN_GREEN = ramp(148, 0.082, lift=-0.13)
TIMBER_OAK = RAMPS['oak']
DARK_OAK = ramp(44, 0.062, lift=-0.20)
THATCH = RAMPS['thatch']
REED = ramp(58, 0.064, lift=-0.06)
TERRACOTTA = RAMPS['terracotta']
TILE_WARM = ramp(46, 0.115, lift=-0.04)
LIMEWASH = ramp(88, 0.022, lift=0.05)
OCHRE = RAMPS['plaster-ochre']
ADOBE = ramp(66, 0.072, lift=-0.02)
STONE_FIELD = ramp(80, 0.028, lift=-0.03)
GLAZED_SILO = ramp(30, 0.098, lift=-0.10)
HARVESTORE = ramp(248, 0.095, lift=-0.15)
GALV_STEEL = ramp(235, 0.015, warm=6, cool=10, lift=0.04)
GREEN_GLASS = ramp(168, 0.058, lift=-0.01)
FOLIAGE = ramp(136, 0.095, lift=-0.11)
HAY_GOLD = ramp(88, 0.118, lift=0.02)
WATER_CANAL = ramp(206, 0.098, lift=-0.04)
GROW_PINK = ramp(336, 0.148, lift=0.02)
BRASS = ramp(74, 0.115, lift=-0.02)
SHUT_BLUE = ramp(236, 0.075, lift=-0.05)


def soft_contact_shadow(c, x0, x1, base_y, h=4):
    """Subtle dark contact rim right beneath a wall standing on transparent ground."""
    for dy in range(h):
        a = int(105 * (1.0 - dy / max(1, h)))
        inset = dy * 2
        for xx in range(x0 + inset, x1 - inset):
            if 0 <= xx < c.w and 0 <= base_y + dy < c.h:
                q = c.px[xx, base_y + dy]
                if q[3] == 0:
                    c.px[xx, base_y + dy] = (24, 22, 34, a)


def rafter_eave(c, x0, x1, eave_y, wood=DARK_OAK, step=8, shadow_h=6):
    """Exposed timber rafter tails under a deep eave + rich cast shadow on wall below."""
    op.cast(c, x0, eave_y, x1 - x0, shadow_h, 0.56)
    c.rect(x0 - 2, eave_y - 2, x1 - x0 + 4, 3, wood[4])
    c.rect(x0 - 2, eave_y - 2, x1 - x0 + 4, 1, wood[2])
    for rx in range(x0 + 2, x1 - 3, step):
        c.rect(rx, eave_y, 3, 4, wood[4])
        c.rect(rx, eave_y, 1, 3, wood[2])
        c.rect(rx, eave_y + 4, 3, 1, wood[6])


def _ridge_roll(c, cx, y0, y1, r=RIDGE, half=4):
    """Sculpted vertical cylindrical ridge roll seen from above (gable-shingle style)."""
    for y in range(y0, y1 + 1):
        lap = (y - y0) % 10 == 9
        for dx in range(-half, half + 1):
            nx = dx / max(1.0, half)
            st = 1 if nx < -0.35 else 2 if nx < 0.15 else 3 if nx < 0.6 else 5
            if lap:
                st = min(6, st + 2)
            elif (y - y0) % 10 == 0 and nx < 0.2:
                st = max(0, st - 1)
            c.p(cx + dx, y, r[st])
    # Sculpted rounded front ridge finial boss
    for dy in range(-half, half + 1):
        for dx in range(-half, half + 1):
            if dx * dx + dy * dy <= half * half:
                st = 1 if dx + dy < -1 else 2 if dx + dy < 2 else 4
                c.p(cx + dx, y1 + dy, r[st])


def stardew_gable_roof(b, x0, x1, eave_y, rise=46, depth=66, cover='shingle',
                       tones=None, ridge_r=None, trim=TIMBER_OAK, wear=0.45, seed=0):
    """Front-facing Stardew Valley gable roof seen from high above (like gable-shingle.png).

    Two deep roof slopes sweep up the screen from the front rake, meeting along
    a sculpted central ridge roll, with thick timber bargeboards and moss tufts.
    Returns `(cx, apex_y, back_apex_y)` so the caller can fill the front gable triangle.
    """
    c = b.c
    cx = (x0 + x1) // 2
    hw = (x1 - x0) // 2
    over = 7
    lx0, rx1 = x0 - over, x1 + over
    apex_y = eave_y - rise

    def rake(x):
        return apex_y + round(abs(x - cx) * rise / max(1, hw))

    roof_set, shade_set = set(), set()
    if cover == 'thatch':
        # Sweeping organic thatch slopes running down from the central ridge
        tr = tones[0] if tones else THATCH
        for x in range(lx0, rx1 + 1):
            yr = rake(x)
            right = x > cx
            for y in range(yr - depth, yr + 2):
                w = yr - y
                u = abs(x - cx)
                wave = round(math.sin(u * 0.28 + (w // 9) * 1.5) * 1.2)
                course = (w + wave) % 9
                st = 1 if (not right and course == 1) else 2 if not right else 3
                if course == 0:
                    st = min(6, st + 2)
                elif h2(x // 3, (w + wave) // 9, seed + 13) < 0.18:
                    st = min(6, st + 1)
                elif h2(x // 3, (w + wave) // 9, seed + 29) > 0.88:
                    st = max(0, st - 1)
                if y >= yr:
                    st = min(6, st + 2)
                c.p(x, y, tr[max(0, min(6, st))])
                roof_set.add((x, y))
                if right:
                    shade_set.add((x, y))
        _ridge_roll(c, cx, apex_y - depth - 2, apex_y + 1, r=tr, half=4)
    else:
        mat = 'plain' if cover == 'plain' else 'shingle'
        pal = tones or (SHINGLE if cover == 'shingle' else [TERRACOTTA, TILE_WARM, BARN_RED])
        roof_slope(c, cx, lx0, rake, depth, False, mat, roof_set, shade_set, tones=pal)
        roof_slope(c, cx, rx1, rake, depth, True, mat, roof_set, shade_set, tones=pal)
        _ridge_roll(c, cx, apex_y - depth - 2, apex_y + 1, r=ridge_r or pal[0], half=4)

    # Thick timber bargeboards framing the front triangular gable rake
    for x in range(lx0, rx1 + 1):
        yr = rake(x)
        for dy in range(4):
            c.p(x, yr + dy, trim[1 if dy == 0 else 3 if dy < 3 else 5])
        # Subtle rake shadow on the gable wall directly beneath
        op.cast(c, x, yr + 4, 1, 5, 0.58)
    if wear > 0:
        roof_moss(c, roof_set, shade_set, rake, wear, seed)
    return cx, apex_y, apex_y - depth


def stardew_gambrel_gable(b, x0, x1, eave_y, knee_h=34, upper_h=20, depth=72,
                          roof_r=ROOF_SLATE, wall_r=BARN_RED, trim=WHITE,
                          cupola=True, vane=True, seed=0):
    """Iconic Stardew Valley Deluxe Barn front-facing GAMBREL roof & pentagonal gable!

    Four faceted slopes seen from high top-down: steep lower left/right skirts
    breaking into shallower upper left/right slopes that meet along a bright
    central ridge roll topped with a louvered cupola and animated weathervane.
    """
    c = b.c
    cx = (x0 + x1) // 2
    hw = (x1 - x0) // 2
    over = 7
    lx0, rx1 = x0 - over, x1 + over
    knee_dx = round(hw * 0.56)
    apex_y = eave_y - knee_h - upper_h
    knee_y = eave_y - knee_h

    def rake(x):
        u = abs(x - cx)
        if u <= knee_dx:
            return apex_y + round(u * upper_h / max(1, knee_dx))
        return knee_y + round((u - knee_dx) * knee_h / max(1, hw - knee_dx))

    # Paint all 4 sloped roof planes with hand-shaded staggered shingles & bevelled breaks
    roof_set, shade_set = set(), set()
    for x in range(lx0, rx1 + 1):
        yr = rake(x)
        u = abs(x - cx)
        right = x > cx
        lower = u > knee_dx
        # 4 distinct luminance bands across the 4 gambrel planes!
        plane_shift = (0 if not right and not lower else
                       1 if not right and lower else
                       1 if right and not lower else 2)
        for y in range(yr - depth, yr + 1):
            w = yr - y
            tw, th = 8, 6
            course = w // th
            a = (u + (course % 2) * (tw // 2)) % tw
            by = w % th
            st = 1 + plane_shift
            if by == 0:
                st += 2
            elif by == th - 1 and a > 1:
                st -= 1
            elif a == 0:
                st += 1
            k = h2((u + (course % 2) * 4) // tw, course, seed + 17)
            if k < 0.14:
                st += 1
            elif k > 0.88:
                st -= 1
            # Subtle crisp highlight right along the gambrel knee crease
            if abs(u - knee_dx) <= 1:
                st = max(0, st - 1) if not right else min(6, st + 1)
            c.p(x, y, roof_r[max(0, min(6, st))])
            roof_set.add((x, y))
            if right:
                shade_set.add((x, y))

    # Sculpted ridge cap running back up the top of the gambrel roof
    _ridge_roll(c, cx, apex_y - depth - 2, apex_y + 1, r=trim, half=3)

    # Fill the front pentagonal barn gable inside the gambrel rake with barn-red vertical boards!
    for x in range(x0, x1):
        yr = rake(x) + 3
        for y in range(yr, eave_y + 1):
            bi = (x - x0) // 6
            bx = (x - x0) % 6
            st = 2 if h2(bi, 0, seed + 5) < 0.6 else 3
            if bx == 0:
                st = min(6, st + 2)
            elif bx == 1:
                st = max(0, st - 1)
            c.p(x, y, wall_r[st])

    # Crisp white gambrel bargeboards & cast shadow under the overhang
    for x in range(lx0, rx1 + 1):
        yr = rake(x)
        for dy in range(4):
            c.p(x, yr + dy, trim[0 if dy == 0 else 1 if dy < 3 else 4])
        if x0 <= x < x1:
            op.cast(c, x, yr + 4, 1, 5, 0.58)

    # Projecting hay-hoist peak beam, iron trolley & white-trimmed hayloft double doors!
    c.rect(cx - 2, apex_y + 2, 5, 13, TIMBER_OAK[3]); c.rect(cx - 2, apex_y + 2, 2, 13, TIMBER_OAK[1])
    c.rect(cx - 1, apex_y + 14, 2, 5, IRON[4]); c.rect(cx - 2, apex_y + 18, 4, 3, IRON[3])
    # Hayloft double doors tucked snugly in the gable center
    hy0, hw_d, hh_d = apex_y + 21, 26, 26
    c.rect(cx - hw_d // 2 - 2, hy0 - 2, hw_d + 4, hh_d + 4, trim[1])
    c.rect(cx - hw_d // 2 - 2, hy0 - 2, hw_d + 4, 1, trim[0])
    c.rect(cx - hw_d // 2, hy0, hw_d, hh_d, wall_r[3])
    c.rect(cx - 1, hy0, 2, hh_d, trim[0])
    # White X-trim on each hayloft door leaf
    for sx in (cx - hw_d // 2 + 2, cx + 2):
        for k in range(9):
            c.p(sx + k, hy0 + 2 + k * 2, trim[1])
            c.p(sx + 8 - k, hy0 + 2 + k * 2, trim[1])
    # Warm hayloft glow spilling through the upper hayloft transom
    c.rect(cx - 8, hy0 - 7, 16, 5, trim[1])
    c.rect(cx - 7, hy0 - 6, 14, 3, TURQ_GLASS[2])
    b.panes.append((cx - 7, hy0 - 6, 14, 3, 'warm', True))
    b.panes.append((cx - hw_d // 2 + 2, hy0 + 2, hw_d - 4, 8, 'warm', True))

    # Louvered wooden barn cupola seated squarely on the upper ridge + animated weathervane
    if cupola:
        cw, ch = 26, 22
        cy_base = apex_y - depth // 2 + 6
        op.cast(c, cx - cw // 2 + 3, cy_base - 4, cw + 4, 8, 0.52)
        c.rect(cx - cw // 2, cy_base - ch, cw, ch, trim[1])
        c.rect(cx - cw // 2, cy_base - ch, 2, ch, trim[0])
        c.rect(cx + cw // 2 - 2, cy_base - ch, 2, ch, trim[4])
        # Louvered dark vents
        c.rect(cx - cw // 2 + 4, cy_base - ch + 4, cw - 8, ch - 8, IRON[5])
        for ly in range(cy_base - ch + 6, cy_base - 5, 3):
            c.rect(cx - cw // 2 + 5, ly, cw - 10, 1, trim[2])
        # Flared concave cupola pyramid cap
        cap_h = 12
        for dy in range(cap_h):
            t = dy / max(1, cap_h - 1)
            hw_c = max(1, round((cw // 2 + 4) * (t ** 0.85)))
            for dx in range(-hw_c, hw_c + 1):
                st = 1 if dx < -hw_c // 3 else 2 if dx < hw_c // 3 else 4
                c.p(cx + dx, cy_base - ch - cap_h + dy, roof_r[st])
        if vane:
            b.overlays.append(['vane', cx - 8, cy_base - ch - cap_h - 15])
        else:
            c.rect(cx, cy_base - ch - cap_h - 10, 1, 10, BRASS[2])
            c.rect(cx - 5, cy_base - ch - cap_h - 7, 11, 2, BRASS[1])
    roof_moss(c, roof_set, shade_set, rake, 0.25, seed)
    return cx, apex_y, apex_y - depth


def stardew_hip_roof(b, x0, x1, eave_y, rise=54, hip=22, cover='pantile',
                     r=None, ridge_r=None, rafter_wood=DARK_OAK, wear=0.4, seed=0):
    """Deep Stardew/casa-bahay hipped roof seen from high above with angled hips & rafter tails."""
    c = b.c
    W = x1 - x0
    top_y = eave_y - rise
    over = 5
    lx0, rx1 = x0 - over, x1 + over
    # Paint the full rectangular material swatch onto a scratch canvas, then clip to hip trapezoid
    swatch = C(W + over * 2 + 4, rise + 4)
    if cover == 'pantile':
        fm.pantiles(swatch, 0, 0, swatch.w, swatch.h, r or TERRACOTTA, col=8, course=10)
    elif cover == 'thatch':
        fm.thatch(swatch, 0, 0, swatch.w, swatch.h, r or THATCH, course=10)
    elif cover == 'shingle':
        fm.shingles(swatch, 0, 0, swatch.w, swatch.h, r or RAMPS['shingle'], tw=9, th=7, mix_=True)
    elif cover == 'plain':
        fm.plain_tiles(swatch, 0, 0, swatch.w, swatch.h, r or TERRACOTTA)
    elif cover == 'kawara':
        fm.kawara(swatch, 0, 0, swatch.w, swatch.h, r or ROOF_SLATE, col=8, course=10)
    elif cover == 'slate':
        fm.slate(swatch, 0, 0, swatch.w, swatch.h, r or ROOF_SLATE)
    else:
        fm.shingles(swatch, 0, 0, swatch.w, swatch.h, r or ROOF_SLATE, tw=9, th=7, mix_=False)

    roof_set, shade_set = set(), set()
    ridge_pal = ridge_r or r or (TERRACOTTA if cover in ('pantile', 'plain') else THATCH if cover == 'thatch' else ROOF_SLATE)
    for dy in range(rise):
        t = 1.0 - dy / max(1, rise - 1)  # 1 at top ridge, 0 at eave
        inset = round(hip * t)
        yy = top_y + dy
        for xx in range(lx0 + inset, rx1 - inset):
            sx = xx - lx0
            col = swatch.px[sx, dy]
            # Brighten sunlit left hip plane, deepen shaded right hip plane!
            on_left_hip = (xx - (lx0 + inset)) < max(2, round(hip * (1 - t) * 0.45)) and hip > 0
            on_right_hip = ((rx1 - inset - 1) - xx) < max(2, round(hip * (1 - t) * 0.55)) and hip > 0
            if on_left_hip and col[3]:
                col = (min(255, int(col[0] * 1.12)), min(255, int(col[1] * 1.10)), min(255, int(col[2] * 1.05)), col[3])
            elif on_right_hip and col[3]:
                col = (int(col[0] * 0.78), int(col[1] * 0.77), min(255, int(col[2] * 0.85)), col[3])
                shade_set.add((xx, yy))
            c.p(xx, yy, col)
            roof_set.add((xx, yy))
        # Crisp hip seam caps along the angled left and right ridges
        if hip > 0:
            c.rect(lx0 + inset - 1, yy, 3, 1, ridge_pal[1])
            c.rect(rx1 - inset - 2, yy, 3, 1, ridge_pal[4])

    # Sculpted rounded horizontal ridge roll along the top
    rl0, rl1 = lx0 + hip, rx1 - hip
    for xx in range(rl0, rl1):
        lap = (xx - rl0) % 8 == 7
        c.p(xx, top_y - 3, ridge_pal[0 if not lap else 2])
        c.p(xx, top_y - 2, ridge_pal[1 if not lap else 3])
        c.p(xx, top_y - 1, ridge_pal[2 if not lap else 4])
        c.p(xx, top_y, ridge_pal[4 if not lap else 6])
    # Exposed timber rafter tails & eave shadow
    if cover == 'thatch':
        for xx in range(lx0, rx1):
            feath = 1 + int(h2(xx, 7, seed) * 3)
            for fy in range(feath):
                c.p(xx, eave_y + fy, (r or THATCH)[3 if fy == 0 else 5])
        op.cast(c, x0, eave_y + 2, W, 6, 0.56)
    else:
        rafter_eave(c, x0, x1, eave_y, wood=rafter_wood, step=7, shadow_h=6)
    if wear > 0:
        roof_moss(c, roof_set, shade_set, lambda _x, ey=eave_y: ey, wear, seed)
    return top_y


def stardew_irimoya_roof(b, x0, x1, eave_y, rise=54, r=ROOF_SLATE, seed=0):
    """Sweeping concave East Asian irimoya hip-and-gable ceramic-tiled roof."""
    c = b.c
    W = x1 - x0
    top_y = eave_y - rise
    swatch = C(W + 32, rise + 4)
    fm.kawara(swatch, 0, 0, swatch.w, swatch.h, r, col=8, course=10)
    roof_set, shade_set = set(), set()
    for dy in range(rise):
        t = dy / max(1, rise - 1)  # 0 top, 1 eave
        # Sweeping concave upturned flare toward the eaves!
        flare = round(14 * (t ** 1.7))
        lx = x0 - 2 - flare
        rx = x1 + 2 + flare
        yy = top_y + dy
        for xx in range(lx, rx):
            sx = max(0, min(swatch.w - 1, xx - (x0 - 16)))
            col = swatch.px[sx, dy]
            if xx > x1 - 4:
                col = (int(col[0] * 0.80), int(col[1] * 0.80), min(255, int(col[2] * 0.88)), col[3])
                shade_set.add((xx, yy))
            c.p(xx, yy, col)
            roof_set.add((xx, yy))
        # Crisp bright corner rib lines
        c.rect(lx, yy, 2, 1, LIMEWASH[1]); c.rect(rx - 2, yy, 2, 1, r[5])
    # White circular eave-end tile roundels (nokimarugawara) + timber rafter brackets
    for xx in range(x0 - 14, x1 + 14, 8):
        c.rect(xx, eave_y - 3, 4, 4, LIMEWASH[1]); c.rect(xx + 1, eave_y - 2, 2, 2, LIMEWASH[0])
    rafter_eave(c, x0 - 4, x1 + 4, eave_y + 1, wood=DARK_OAK, step=8, shadow_h=6)
    # Heavy sculpted white-plaster ridge beam & upturned oni-gawara finials
    c.rect(x0 - 4, top_y - 6, W + 8, 7, LIMEWASH[1]); c.rect(x0 - 4, top_y - 6, W + 8, 2, WHITE[0])
    c.rect(x0 - 4, top_y + 1, W + 8, 2, r[5])
    for ex in (x0 - 8, x1 + 3):
        c.rect(ex, top_y - 11, 6, 12, r[2]); c.rect(ex + 1, top_y - 12, 4, 3, LIMEWASH[0])
    roof_moss(c, roof_set, shade_set, lambda _x, ey=eave_y: ey, 0.25, seed)
    return top_y


def stardew_barn_door(b, cx, base, w=42, h=46, r=BARN_RED, trim=WHITE, open_frac=0.25):
    """Deep recessed cross-braced Stardew double wagon barn door with warm hay glow."""
    c = b.c
    x, y = cx - w // 2, base - h
    # Deep projecting surround + threshold stone slab
    c.rect(x - 4, y - 4, w + 8, h + 4, trim[1]); c.rect(x - 4, y - 4, w + 8, 1, trim[0])
    c.rect(x - 4, y - 4, 1, h + 4, trim[0]); c.rect(x + w + 3, y - 4, 1, h + 4, trim[4])
    c.rect(x - 6, base, w + 12, 3, STONE_FIELD[2]); c.rect(x - 6, base, w + 12, 1, STONE_FIELD[0])
    c.rect(x - 1, y - 1, w + 2, h + 1, INK[6])
    # Warm sunlit hay-filled barn interior behind open leaves
    c.rect(x, y, w, h, ROOM[6])
    c.rect(x + 2, base - 14, w - 4, 14, HAY_GOLD[4])
    c.rect(x + 6, base - 19, 14, 10, HAY_GOLD[2]); c.rect(x + 8, base - 20, 10, 3, HAY_GOLD[0])
    leaf_w = w // 2
    gap = round(leaf_w * open_frac)
    for side in (-1, 1):
        lx = (x - gap) if side < 0 else (cx + gap)
        lx = max(x, min(x + w - leaf_w, lx))
        for yy in range(y, base):
            for xx in range(lx, lx + leaf_w):
                st = 3 if (xx - lx) % 4 else 4
                c.p(xx, yy, r[st])
        c.rect(lx, y, leaf_w, 2, trim[1]); c.rect(lx, base - 2, leaf_w, 2, trim[2])
        c.rect(lx, y, 2, h, trim[0] if side < 0 else trim[2])
        c.rect(lx + leaf_w - 2, y, 2, h, trim[2] if side < 0 else trim[4])
        for k in range(leaf_w - 4):
            yy1 = y + 3 + round((h - 6) * k / max(1, leaf_w - 5))
            yy2 = base - 4 - round((h - 6) * k / max(1, leaf_w - 5))
            c.rect(lx + 2 + k, yy1, 2, 2, trim[1]); c.rect(lx + 2 + k, yy2, 2, 2, trim[1])
        hx = lx if side < 0 else lx + leaf_w - 7
        for hy in (y + 9, base - 14):
            c.rect(hx, hy, 7, 2, IRON[5]); c.p(hx + (5 if side < 0 else 1), hy, IRON[2])
    if open_frac > 0.15:
        b.panes.append((cx - gap + 1, y + 4, max(4, gap * 2 - 2), h - 10, 'warm', True))
    # Hanging brass barn lantern over the lintel
    c.rect(cx - 2, y - 9, 5, 5, IRON[5]); c.rect(cx - 1, y - 8, 3, 3, HAY_GOLD[0])
    b.lamp(cx, y - 7, 'warm')
    b.door_x = cx
    b.door_size = (w, h)
    b.door_ground = base + 1


def stardew_silo(b, cx, foot_y, rx=22, h=136, style='tile', chute=True, seed=0):
    """Curved Stardew cylindrical farm silo (vitrified tile, concrete, blue Harvestore, or galv bin)."""
    c = b.c
    r = (GLAZED_SILO if style == 'tile' else HARVESTORE if style == 'harvestore'
         else GALV_STEEL if style == 'galv' else CONC_DUST)
    seam = 6 if style == 'galv' else 10
    cylinder(c, cx, foot_y, rx, h, r, rings=(0.24, 0.50, 0.76), cap=False, seam_step=seam,
             rust=(0.05 if style == 'galv' else 0.12), shadow=False, seed=seed)
    soft_contact_shadow(c, cx - rx, cx + rx, foot_y + round(rx * PERSP), h=4)
    top_y = foot_y - h
    if style == 'galv':
        cone_h = round(rx * 0.72)
        for dy in range(cone_h):
            t = dy / max(1, cone_h - 1)
            hw = max(2, round((rx + 2) * t))
            yy = top_y - cone_h + dy
            for dx in range(-hw, hw + 1):
                nx = dx / max(1.0, hw)
                rib = abs((nx * 5) - round(nx * 5)) < 0.14
                st = 0 if nx < -0.35 else 1 if nx < 0.05 else 2 if nx < 0.5 else 4
                if rib:
                    st = min(6, st + 1)
                c.p(cx + dx, yy, GALV_STEEL[st])
        c.rect(cx - 4, top_y - cone_h - 4, 8, 5, GALV_STEEL[2]); c.rect(cx - 4, top_y - cone_h - 4, 8, 1, WHITE[0])
    else:
        dome_h = round(rx * 0.88)
        cap_r = GALV_STEEL if style in ('concrete', 'tile') else WHITE
        for dy in range(dome_h):
            t = dy / max(1, dome_h - 1)
            hw = max(2, round((rx + 1) * math.sqrt(max(0.0, 1.0 - (1.0 - t) ** 2))))
            yy = top_y - dome_h + dy
            for dx in range(-hw, hw + 1):
                nx = dx / max(1.0, rx)
                st = 0 if (nx < -0.25 and t < 0.5) else 1 if nx < 0.1 else 2 if nx < 0.5 else 4
                c.p(cx + dx, yy, cap_r[st])
        c.rect(cx - 3, top_y - dome_h - 4, 6, 5, cap_r[2])
    if chute:
        ch_x = cx + rx - 7
        c.rect(ch_x, top_y + 4, 7, h - 4, IRON[4]); c.rect(ch_x, top_y + 4, 2, h - 4, IRON[2])
        for ry in range(top_y + 10, foot_y - 6, 8):
            c.rect(ch_x + 2, ry, 3, 2, IRON[6])


def stardew_barrel_glasshouse(b, x0, x1, foot_y, wall_h=38, arch_h=44, style='victorian',
                              glow_kind='warm', seed=0):
    """Curved top-down arched iron-and-glass conservatory with lush visible foliage beds inside."""
    c = b.c
    W = x1 - x0
    eave_y = foot_y - wall_h
    top_y = eave_y - arch_h
    frame_r = WHITE if style == 'victorian' else ALU
    # Curved top-down barrel-vault roof shading (bright sunlit crest, cool teal shadow toward eave)
    for dy in range(arch_h):
        t = dy / max(1, arch_h - 1)
        yy = top_y + dy
        for xx in range(x0, x1):
            rib = (xx - x0) % 16 == 0
            purlin = dy in (0, 11, 23, 35, arch_h - 1)
            if rib or purlin:
                c.p(xx, yy, frame_r[0 if t < 0.35 else 1 if t < 0.7 else 2])
            else:
                d = (xx - x0) + dy
                # Lush leafy silhouettes visible through the curved glass!
                leaf_blob = (t > 0.32 and ((xx - x0) % 16) in range(3, 13) and
                             h2((xx - x0) // 4, dy // 4, seed + 19) < 0.42)
                if leaf_blob:
                    col = FOLIAGE[1 if t < 0.6 else 2]
                elif d % 19 in (3, 4) and t < 0.7:
                    col = WHITE[0]
                else:
                    col = GREEN_GLASS[0 if t < 0.25 else 1 if t < 0.65 else 2]
                c.p(xx, yy, col)
    # Ornamental cresting ridge along the crown
    c.rect(x0 - 1, top_y - 2, W + 2, 3, frame_r[0])
    if style == 'victorian':
        for rx in range(x0 + 4, x1 - 4, 8):
            c.rect(rx, top_y - 6, 2, 4, WHITE[0])
    # Glazed front wall with dense foliage benches & low brick/concrete knee wall
    knee = 13
    glass_h = wall_h - knee
    for yy in range(eave_y + 1, foot_y - knee):
        for xx in range(x0, x1):
            rib = (xx - x0) % 16 == 0 or (yy - eave_y) == glass_h // 2
            if rib:
                c.p(xx, yy, frame_r[2])
            else:
                pot_row = yy > foot_y - knee - 5 and ((xx - x0) % 16) in range(4, 12)
                leaf = yy > foot_y - knee - 15 and ((xx - x0) % 16) in range(3, 13)
                col = (TERRACOTTA[2] if pot_row else
                       FOLIAGE[1 if (xx + yy) % 3 else 2] if leaf else
                       GREEN_GLASS[2 if yy < eave_y + 12 else 3])
                c.p(xx, yy, col)
    if style == 'victorian':
        fm.brick(c, x0, foot_y - knee, W, knee, BRICK)
    else:
        board_concrete(c, x0, foot_y - knee, W, knee, CONC_RAW, lift_h=12, seed=seed + 5)
    c.rect(x0, foot_y - knee, W, 2, LIMESTONE[0])
    soft_contact_shadow(c, x0, x1, foot_y, h=3)
    # Night radiance across the glass vault & front wall
    gkind = 'cool' if glow_kind == 'grow' else 'warm'
    b.panes.append((x0 + 3, top_y + 3, W - 6, arch_h - 5, gkind, True))
    b.panes.append((x0 + 3, eave_y + 3, W - 6, glass_h - 5, gkind, True))
    if glow_kind == 'grow':
        for lx in range(x0 + 5, x1 - 10, 16):
            c.rect(lx, eave_y + 5, 9, 2, GROW_PINK[1])


def beehive_granary(c, cx, foot_y, rx=16, h=52, r=ADOBE, seed=0):
    """Sculpted parabolic mudbrick beehive granary with warm normal lighting."""
    soft_contact_shadow(c, cx - rx, cx + rx, foot_y + 1, h=3)
    for dy in range(h):
        t = dy / max(1, h - 1)
        hw = max(4, round(rx * (0.35 + 0.65 * math.sin(t * math.pi * 0.58))))
        yy = foot_y - h + dy
        for dx in range(-hw, hw + 1):
            nx = dx / max(1.0, hw)
            lit = max(0.0, min(1.0, 0.64 - 0.56 * nx - 0.14 * t))
            st = max(0, min(6, int((1 - lit) * 6.0)))
            if h2((cx + dx) // 5, yy // 5, seed + 9) < 0.10:
                st = min(6, st + 1)
            c.p(cx + dx, yy, r[st])
    c.rect(cx - 5, foot_y - h - 2, 10, 4, TIMBER_OAK[3]); c.rect(cx - 5, foot_y - h - 2, 10, 1, TIMBER_OAK[1])
    c.rect(cx - 4, foot_y - 14, 8, 12, DARK_OAK[4]); c.rect(cx - 3, foot_y - 13, 6, 10, TIMBER_OAK[2])


def windpump_tower(b, cx, foot_y, h=124):
    """Cross-braced Aeromotor prairie windpump tower & wooden/galv stock water tank."""
    c = b.c
    soft_contact_shadow(c, cx - 14, cx + 36, foot_y + 1, h=3)
    for dy in range(h):
        t = dy / max(1, h - 1)
        hw = round(2 + 11 * t)
        yy = foot_y - h + dy
        c.rect(cx - hw, yy, 2, 1, GALV_STEEL[1])
        c.rect(cx + hw - 1, yy, 2, 1, GALV_STEEL[4])
        if dy % 16 == 0 and dy > 10:
            c.rect(cx - hw, yy, hw * 2, 1, GALV_STEEL[3])
        if dy > 8:
            seg = dy % 16
            bx = round(-hw + (2 * hw) * (seg / 15.0))
            c.p(cx + bx, yy, GALV_STEEL[3]); c.p(cx - bx, yy, GALV_STEEL[3])
    c.rect(cx, foot_y - h, 2, h, IRON[4])
    vy = foot_y - h - 4
    c.rect(cx + 2, vy, 14, 2, IRON[4])
    c.rect(cx + 12, vy - 5, 9, 11, GALV_STEEL[2]); c.rect(cx + 12, vy - 5, 9, 2, BARN_RED[2])
    c.rect(cx - 2, vy - 2, 5, 5, IRON[5]); c.rect(cx - 1, vy - 1, 3, 3, BARN_RED[1])
    b.overlays.append(['windpump', cx - 18, vy - 18])
    cylinder(c, cx + 22, foot_y, 14, 12, GALV_STEEL, rings=(), cap=False, seam_step=5, rust=0.05, shadow=False, seed=cx)
    for dy in range(-5, 6):
        for dx in range(-12, 13):
            if (dx / 12.0) ** 2 + (dy / 5.0) ** 2 <= 1.0:
                c.p(cx + 22 + dx, foot_y - 12 + dy, WATER_CANAL[1 if dy < 0 else 2])


def noria_wheel(b, cx, cy, R=24):
    """Stone irrigation aqueduct trough + animated turning timber noria waterwheel."""
    c = b.c
    c.rect(cx - R - 10, cy + R - 6, (R + 10) * 2, 12, STONE_FIELD[3])
    c.rect(cx - R - 10, cy + R - 6, (R + 10) * 2, 2, STONE_FIELD[1])
    c.rect(cx - R - 8, cy + R - 3, (R + 8) * 2, 6, WATER_CANAL[2])
    c.rect(cx - R - 6, cy + R - 2, (R + 6) * 2, 2, WATER_CANAL[0])
    c.rect(cx + R - 4, cy - R + 6, 10, R * 2 - 10, STONE_FIELD[3])
    c.rect(cx + R - 4, cy - R + 6, 2, R * 2 - 10, STONE_FIELD[1])
    c.rect(cx + R - 2, cy - R + 6, 22, 5, WATER_CANAL[1])
    c.rect(cx - 2, cy, 4, R - 2, DARK_OAK[4])
    b.overlays.append(['noria', cx - 26, cy - 26])


def climbing_ivy(c, x, y0, y1, seed=0):
    """Subtle organic dark-green climbing ivy accent hugging one stone/timber corner."""
    for yy in range(y0, y1, 3):
        dx = round(math.sin((yy - y0) * 0.28 + seed) * 2.5)
        w = 3 + int(h2(x, yy, seed) * 3)
        c.rect(x + dx, yy, w, 3, FOLIAGE[2 if (yy // 3) % 2 else 3])
        c.p(x + dx, yy, FOLIAGE[0])


def farm_animations():
    """4-frame crisp live animations for farm windpumps, norias, doves and weathervanes."""
    frames = {}
    # 1. Spinning 16-blade galvanized prairie Aeromotor windpump rotor (36x36)
    for fi in range(4):
        c = C(36, 36)
        cx, cy, R = 18, 18, 15
        phase = fi * (math.pi / 16.0)
        for bi in range(8):
            ang = phase + bi * (math.pi / 4.0)
            for rr in range(3, R + 1):
                px = round(cx + math.cos(ang) * rr)
                py = round(cy + math.sin(ang) * rr)
                col = GALV_STEEL[0 if math.sin(ang) < 0 else 2 if math.cos(ang) < 0 else 4]
                c.p(px, py, col)
                c.p(px + (1 if abs(math.sin(ang)) > 0.5 else 0), py + (1 if abs(math.cos(ang)) >= 0.5 else 0), GALV_STEEL[3])
        for deg in range(0, 360, 6):
            rad = math.radians(deg)
            c.p(round(cx + math.cos(rad) * (R - 2)), round(cy + math.sin(rad) * (R - 2)), IRON[4])
        c.rect(cx - 2, cy - 2, 5, 5, BARN_RED[2]); c.rect(cx - 1, cy - 1, 3, 3, BARN_RED[0])
        frames[f'animation-windpump-{fi}'] = c.im

    # 2. Turning timber irrigation noria waterwheel with dripping water pots (52x52)
    for fi in range(4):
        c = C(52, 52)
        cx, cy, R = 26, 26, 22
        phase = fi * (math.pi / 12.0)
        for deg in range(0, 360, 4):
            rad = math.radians(deg)
            for rr, col in ((R, TIMBER_OAK[4]), (R - 1, TIMBER_OAK[2]), (R - 4, DARK_OAK[5])):
                c.p(round(cx + math.cos(rad) * rr), round(cy + math.sin(rad) * rr), col)
        for si in range(8):
            ang = phase + si * (math.pi / 4.0)
            for rr in range(3, R):
                c.p(round(cx + math.cos(ang) * rr), round(cy + math.sin(ang) * rr), TIMBER_OAK[3 if si % 2 else 4])
            px = round(cx + math.cos(ang) * (R + 1))
            py = round(cy + math.sin(ang) * (R + 1))
            c.rect(px - 1, py - 1, 3, 3, TERRACOTTA[2])
            if math.sin(ang) < 0.25 and math.cos(ang) > -0.4:
                c.p(px + 2, py + 2 + (fi % 2), WATER_CANAL[0])
                c.p(px + 1, py + 4, WATER_CANAL[1])
        c.rect(cx - 3, cy - 3, 6, 6, IRON[4]); c.rect(cx - 1, cy - 1, 2, 2, IRON[1])
        frames[f'animation-noria-{fi}'] = c.im

    # 3. Gently swaying brass rooster weathervane atop dairy barn cupola (16x16)
    for fi in range(4):
        c = C(16, 16)
        c.rect(8, 3, 1, 13, IRON[4])
        c.rect(5, 11, 7, 1, BRASS[2])
        # Subtle breeze sway of the arrow & brass rooster crest
        shift = (0, 1, 0, -1)[fi]
        c.rect(3 + shift, 7, 10, 1, BRASS[1])
        c.rect(3 + shift, 6, 2, 3, BRASS[0])  # arrow tail
        c.rect(11 + shift, 6, 2, 2, BRASS[0])  # arrow tip
        # Tiny brass rooster silhouette perched on the crossbar
        c.rect(6 + shift, 3, 4, 4, BRASS[1]); c.p(9 + shift, 2, BARN_RED[1]); c.p(6 + shift, 3, BRASS[0])
        frames[f'animation-vane-{fi}'] = c.im

    # 4. Fluttering white dovecote pigeons circling & bobbing (32x24)
    for fi in range(4):
        c = C(32, 24)
        # Bird 1: banking across upper left-to-right
        b1x, b1y = (4 + fi * 6, 8 - (1 if fi % 2 else -1))
        c.rect(b1x, b1y, 3, 2, WHITE[0]); c.p(b1x + 3, b1y, DOVE[2])
        wing = -2 if fi % 2 == 0 else 2
        c.p(b1x + 1, b1y + wing, WHITE[1]); c.p(b1x + 2, b1y + (wing // 2), WHITE[0])
        # Bird 2: perched/hopping lower right
        b2x, b2y = (22 - fi * 2, 16 - (2 if fi == 1 else 0))
        c.rect(b2x, b2y, 3, 2, WHITE[1]); c.p(b2x, b2y - 1, WHITE[0])
        if fi in (1, 2):
            c.p(b2x + 1, b2y - 2, WHITE[0])
        frames[f'animation-doves-{fi}'] = c.im

    return frames
