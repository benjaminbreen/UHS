"""Stardew / Haunted Chocolatier 3/4 top-down agricultural complexes (3000 BCE - 2060 CE).

Composes 14 era- and region-dated farm complexes across 10 families (with
seeded procedural variants on core families) on transparent ground with zero
baked yard boxes, deep top-down sculpted roofs, calm walls, deep shadowed
openings, and live animations (`windpump`, `noria`, `doves`, `vane`, `acfan`, `smoke`).
"""
import math

from art import front_materials as fm
from art.front_materials import C, RAMPS, h2
from art import front_openings as op
from art.front_house import bevel, brace, pot, SHINGLE, RIDGE
from art.front_modern import (
    Block, ALU, DOVE, BRICK, BUFF, LIMESTONE, WHITE, CREAM, INK, OXBLOOD, ROOM, cast_right, unit,
)
from art.front_industrial_parts import (
    PERSP, OAK, BRICK_SOOT, IRON, IRON_WARM, IRON_BLUE,
    STEEL_SHEET, STEEL_DARK, CONC_RAW, CONC_DUST,
    TANK_SILVER, TANK_WHITE, SAFETY_YELLOW, PIPE_BLUE,
    TURQ_GLASS, ROOF_TAR, ROOF_SLATE, ROOF_WHITE, SOLAR_BLUE, GLASS_DARK,
    board_concrete, corrugated_sheet, flat_industrial_deck,
    pipe_h, cylinder, roll_door, industrial_lamp,
    solar_array, curtain_wall, apply_industrial_finish,
)
from art.front_farm_parts import (
    BARN_RED, BARN_CEDAR, BARN_GREEN, TIMBER_OAK, DARK_OAK, THATCH, REED,
    TERRACOTTA, TILE_WARM, LIMEWASH, OCHRE, ADOBE, STONE_FIELD,
    GLAZED_SILO, HARVESTORE, GALV_STEEL, GREEN_GLASS, FOLIAGE, HAY_GOLD,
    WATER_CANAL, GROW_PINK, BRASS, SHUT_BLUE,
    soft_contact_shadow, rafter_eave,
    stardew_gable_roof, stardew_gambrel_gable, stardew_hip_roof,
    stardew_irimoya_roof, stardew_barn_door, stardew_silo,
    stardew_barrel_glasshouse, beehive_granary, windpump_tower,
    noria_wheel, climbing_ivy,
)


class FarmComplex(Block):
    def __init__(self, name, cells_w, cells_d, height, seed=1):
        self.name = name
        self.fp = (cells_w, cells_d)
        super().__init__({'floors': 2, 'para': 8}, form='wide', cells=cells_w, seed=seed)
        self.base = height - 10
        self.top = 14
        self.c = C(cells_w * 16 + 28, height)
        self.x0 = 14
        self.x1 = self.c.w - 14
        self.W = cells_w * 16
        self.beacons = []
        self.flares = []
        self.furnaces = []
        self.door_x = self.c.w // 2
        self.door_size = (34, 44)
        self.door_ground = self.base + 1


def _chimney(b, x, top_y, bot_y, w=16, r=BRICK, pots=2, smoke=True):
    """Brick/stone chimney stack with cap, terracotta pots & optional curling smoke."""
    c = b.c
    h = bot_y - top_y
    if h < 10:
        return
    fm.brick(c, x, top_y, w, h, r)
    c.rect(x, top_y, 1, h, r[1]); c.rect(x + w - 1, top_y, 1, h, r[5])
    c.rect(x - 2, top_y - 3, w + 4, 4, LIMESTONE[2]); c.rect(x - 2, top_y - 3, w + 4, 1, LIMESTONE[0])
    c.rect(x - 1, top_y + 1, w + 2, 1, LIMESTONE[5])
    for pi in range(pots):
        px = x + 2 + pi * (w - 9) if pots > 1 else x + (w - 7) // 2
        pot(c, px, top_y - 10)
    if smoke:
        b.smoke.append([x + w // 2, top_y - 11, 'chimney'])


def _arched_wood_portal(b, cx, base, w=32, h=46, stone=LIMESTONE, wood=TIMBER_OAK):
    """Deep recessed stone-arched double farm portal with iron studs & brass rings."""
    c = b.c
    x, y = cx - w // 2, base - h
    ar = w // 2
    for dy in range(-ar - 4, 1):
        for dx in range(-ar - 4, ar + 5):
            d = math.hypot(dx, dy)
            if ar <= d <= ar + 4.2:
                # Alternating voussoir stone blocks around the arch
                ang = math.atan2(dy, dx)
                vs = int((ang + math.pi) * 6 / math.pi) % 2
                c.p(cx + dx, y + ar + dy, stone[(1 if dx < 0 else 3) + vs])
            elif d < ar:
                c.p(cx + dx, y + ar + dy, wood[4])
    c.rect(x - 4, y + ar, 4, h - ar, stone[1]); c.rect(x + w, y + ar, 4, h - ar, stone[4])
    c.rect(x - 6, base, w + 12, 3, stone[2]); c.rect(x - 6, base, w + 12, 1, stone[0])
    op.door_studded(c, x, y + ar - 4, w, h - ar + 4, wood=wood, studs=BRASS)
    c.rect(cx - 2, y - 8, 5, 5, IRON[5]); c.rect(cx - 1, y - 7, 3, 3, HAY_GOLD[0])
    b.lamp(cx, y - 6, 'warm')
    b.door_x = cx
    b.door_size = (w, h)
    b.door_ground = base + 1


# ------------------------------------------------------------------ 1. European Timber Tithe Barn & Dovecote (2 variants)

def paint_tithe_barn(variant=0, seed=1101):
    """Front-gabled Stardew tithe barn with tucked lean-to & circular stone dovecote."""
    tiled = variant == 1
    b = FarmComplex(f'worksite-farm-tithe-barn-{variant}', 18, 11, 286, seed=seed)
    c, W, base = b.c, b.c.w, b.base

    # Barn main body center-left (variant 0) or center-right (variant 1)
    bx0, bx1 = (68, 224) if not tiled else (96, 252)
    bw, bh = bx1 - bx0, 74
    by = base - bh

    # 1. Tucked side implement lean-to wing behind main eaves
    lx0, lx1 = (20, bx0 + 4) if not tiled else (bx1 - 4, W - 20)
    lh = 46
    ly = base - lh
    soft_contact_shadow(c, lx0, lx1, base, h=3)
    fm.render(c, lx0, ly, lx1 - lx0, lh, LIMEWASH)
    fm.rubble(c, lx0, base - 16, lx1 - lx0, 16, STONE_FIELD)
    bevel(c, lx0, ly, 4, lh - 16, TIMBER_OAK); bevel(c, lx1 - 4, ly, 4, lh - 16, TIMBER_OAK)
    stardew_hip_roof(b, lx0, lx1, ly, rise=34, hip=10,
                     cover='plain' if tiled else 'thatch',
                     r=TERRACOTTA if tiled else THATCH, wear=0.45, seed=seed + 1)
    # Recessed wooden shuttered shed window with flowerbox
    op.window(c, (lx0 + lx1) // 2 - 9, ly + 10, 18, 18, frame='timber', infill='leaded')
    b.panes.append(((lx0 + lx1) // 2 - 7, ly + 12, 14, 14, 'warm', True))

    # 2. Cylindrical fieldstone dovecote tower with conical roof & fluttering doves!
    dcx = (bx1 + 36) if not tiled else (bx0 - 36)
    dfoot = base - 2
    cylinder(c, dcx, dfoot, 27, 80, STONE_FIELD, rings=(0.38, 0.72), cap=False, seam_step=12, rust=0.04, shadow=False, seed=seed + 4)
    soft_contact_shadow(c, dcx - 27, dcx + 27, dfoot + 10, h=3)
    climbing_ivy(c, dcx - 22, dfoot - 48, dfoot + 4, seed=seed + 5)
    # Conical shingled dovecote roof + wooden pigeon cupola
    cone_h = 38
    dtop = dfoot - 80
    cap_r = TERRACOTTA if tiled else ROOF_SLATE
    for dy in range(cone_h):
        t = dy / max(1, cone_h - 1)
        hw_c = max(2, round(32 * t))
        yy = dtop - cone_h + dy
        for dx in range(-hw_c, hw_c + 1):
            nx = dx / max(1.0, hw_c)
            st = 1 if nx < -0.35 else 2 if nx < 0.1 else 3 if nx < 0.55 else 5
            if dy % 6 == 5:
                st = min(6, st + 1)
            c.p(dcx + dx, yy, cap_r[st])
    c.rect(dcx - 6, dtop - cone_h - 9, 12, 10, TIMBER_OAK[3]); c.rect(dcx - 4, dtop - cone_h - 7, 8, 6, IRON[6])
    c.rect(dcx - 8, dtop - cone_h - 12, 16, 3, cap_r[2])
    op.door_plank(c, dcx - 8, dfoot - 20, 16, 28)
    for px in (dcx - 10, dcx, dcx + 9):
        c.rect(px - 1, dtop + 16, 3, 5, IRON[6])
    # Animated fluttering white doves circling the dovecote peak!
    b.overlays.append(['doves', dcx - 16, dtop - cone_h - 26])

    # 3. Hero front-gabled Stardew tithe barn (deep sweeping roof slopes!)
    soft_contact_shadow(c, bx0, bx1, base, h=4)
    # Ground-floor dressed fieldstone plinth + calm cream render half-timbered upper wall
    fm.render(c, bx0, by, bw, bh, LIMEWASH)
    fm.rubble(c, bx0, base - 22, bw, 22, STONE_FIELD)
    bevel(c, bx0, by, bw, 5, TIMBER_OAK)
    for px in (bx0, bx0 + 42, bx1 - 46, bx1 - 4):
        bevel(c, px, by, 4, bh - 20, TIMBER_OAK)
    # Deep front-facing Stardew gable roof!
    cx, apex_y, back_y = stardew_gable_roof(
        b, bx0, bx1, by, rise=44, depth=64,
        cover='plain' if tiled else 'thatch',
        tones=[TERRACOTTA, TILE_WARM, BARN_RED] if tiled else [THATCH],
        ridge_r=RIDGE if tiled else THATCH, trim=TIMBER_OAK, wear=0.50, seed=seed + 9,
    )
    # Fill the front triangular timber-framed gable pediment (calm cream plaster + oak king-post!)
    hw = bw // 2
    for x in range(bx0 + 3, bx1 - 3):
        yr = apex_y + round(abs(x - cx) * 44 / max(1, hw)) + 4
        for y in range(yr, by):
            c.p(x, y, LIMEWASH[1 if (x + y) % 19 else 2])
    bevel(c, cx - 2, apex_y + 6, 5, by - apex_y - 6, TIMBER_OAK)
    brace(c, cx - 28, by - 4, cx - 4, apex_y + 18, TIMBER_OAK, t=4)
    brace(c, cx + 24, by - 4, cx, apex_y + 18, TIMBER_OAK, t=4)
    # Hayloft twin leaded windows + timber hoist beam
    op.window(c, cx - 22, by - 22, 16, 16, frame='timber', infill='leaded')
    op.window(c, cx + 6, by - 22, 16, 16, frame='timber', infill='leaded')
    b.panes.append((cx - 20, by - 20, 12, 12, 'warm', True))
    b.panes.append((cx + 8, by - 20, 12, 12, 'warm', True))
    # Ground-floor leaded windows with slatted shutters + grand X-braced wagon doors
    for wx in (bx0 + 12, bx1 - 32):
        op.window(c, wx, by + 16, 20, 22, frame='timber', infill='leaded')
        op.flower_box(c, wx - 1, by + 39, 22, seed=seed + wx)
        b.panes.append((wx + 2, by + 18, 16, 18, 'warm', True))
    stardew_barn_door(b, cx, base, w=44, h=46, r=TIMBER_OAK, trim=OAK, open_frac=0.25)
    if tiled:
        _chimney(b, bx1 - 26, apex_y - 24, apex_y + 6, w=15, r=BRICK, pots=2, smoke=True)

    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 2. Mediterranean Villa & Oil Fattoria (2 variants)

def paint_fattoria(variant=0, seed=1202):
    """Deep hipped pantile Mediterranean oil/wine fattoria (Tuscan ochre vs Aegean white)."""
    aegean = variant == 1
    b = FarmComplex(f'worksite-farm-fattoria-{variant}', 19, 11, 274, seed=seed)
    c, W, base = b.c, b.c.w, b.base

    wall_r = LIMEWASH if aegean else OCHRE
    shut_paint = 'blue' if aegean else 'green'
    roof_r = TILE_WARM if aegean else TERRACOTTA

    # Main 2-storey fattoria house (left in v0, right in v1)
    hx0, hx1 = (20, 232) if not aegean else (100, W - 20)
    hw, hh = hx1 - hx0, 100
    hy = base - hh

    # Lower attached wine-cellar & press wing
    wx0, wx1 = (hx1 - 4, W - 20) if not aegean else (20, hx0 + 4)
    wh = 60
    wy = base - wh
    soft_contact_shadow(c, wx0, wx1, base, h=3)
    fm.whitewash(c, wx0, wy, wx1 - wx0, wh, wall_r)
    fm.rubble(c, wx0, base - 14, wx1 - wx0, 14, STONE_FIELD)
    stardew_hip_roof(b, wx0, wx1, wy, rise=38, hip=12, cover='pantile', r=roof_r, wear=0.35, seed=seed + 1)
    op.door_plank(c, (wx0 + wx1) // 2 - 11, base - 36, 22, 36)
    # Stone courtyard cistern tucked neatly beside the cellar wing
    cis_x = (wx1 - 24) if not aegean else (wx0 + 24)
    cylinder(c, cis_x, base + 2, 14, 14, STONE_FIELD, rings=(), cap=False, seam_step=7, rust=0.02, shadow=False, seed=seed + 2)
    for dy in range(-5, 6):
        for dx in range(-11, 12):
            if (dx / 11.0) ** 2 + (dy / 5.0) ** 2 <= 1.0:
                c.p(cis_x + dx, base - 12 + dy, WATER_CANAL[1 if dy < 0 else 2])

    # Main fattoria hall with deep hipped barrel-tile roof & chimney!
    soft_contact_shadow(c, hx0, hx1, base, h=4)
    fm.whitewash(c, hx0, hy, hw, hh, wall_r) if aegean else fm.render(c, hx0, hy, hw, hh, wall_r)
    fm.ashlar(c, hx0, base - 18, hw, 18, STONE_FIELD, course=6, block=18)
    # Dressed stone corner quoins + mid-storey band
    for qy in range(hy + 4, base - 18, 9):
        qw = 7 if ((qy - hy) // 9) % 2 == 0 else 5
        for qx in (hx0, hx1 - qw):
            c.rect(qx, qy, qw, 8, LIMESTONE[2]); c.rect(qx, qy, qw, 1, LIMESTONE[0])
    c.rect(hx0, hy + 46, hw, 3, LIMESTONE[1]); op.cast(c, hx0, hy + 49, hw, 2, 0.7)
    top_y = stardew_hip_roof(b, hx0, hx1, hy, rise=58, hip=22, cover='pantile', r=roof_r, wear=0.35, seed=seed + 4)
    _chimney(b, hx0 + 34, top_y - 16, top_y + 18, w=15, r=BRICK, pots=1, smoke=True)
    climbing_ivy(c, hx1 - 10, hy + 16, base - 14, seed=seed + 6)

    # Upper storey casements with bright slatted open shutters & flowerboxes
    for wx in (hx0 + 26, hx0 + 78, hx0 + 130, hx0 + 174):
        if wx + 22 < hx1 - 10:
            op.window(c, wx, hy + 12, 18, 22, frame='stone', infill='casement', paint='white')
            op.open_shutters(c, wx, hy + 12, 18, 22, paint=shut_paint, leaf=7)
            op.flower_box(c, wx - 1, hy + 36, 20, seed=seed + wx)
            b.panes.append((wx + 2, hy + 14, 14, 18, 'warm', True))

    # Ground-floor arched stone loggia bays with terracotta oil amphorae + central arched portal
    cx = (hx0 + hx1) // 2
    for ax in (hx0 + 34, hx0 + 72, hx1 - 72, hx1 - 34):
        if abs(ax - cx) < 28:
            continue
        ar = 12
        for dy in range(-ar, 1):
            for dx in range(-ar, ar + 1):
                d = math.hypot(dx, dy)
                if ar - 2 <= d <= ar + 1:
                    c.p(ax + dx, base - 30 + dy, LIMESTONE[1 if dx < 0 else 4])
                elif d < ar - 2:
                    c.p(ax + dx, base - 30 + dy, ROOM[6])
        c.rect(ax - ar + 2, base - 30, (ar - 2) * 2, 30, ROOM[6])
        # Terracotta oil amphora inside each loggia bay
        c.rect(ax - 4, base - 14, 8, 13, TERRACOTTA[2]); c.rect(ax - 2, base - 17, 4, 3, TERRACOTTA[1])
    _arched_wood_portal(b, cx, base, w=34, h=46, stone=LIMESTONE, wood=TIMBER_OAK)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 3. Nile / West & South Asian Irrigation Noria & Granary

def paint_noria_granary(seed=1303):
    """Mudbrick granary with walkable drying terrace, beehive silos & animated noria wheel."""
    b = FarmComplex('worksite-farm-noria-granary-0', 19, 11, 276, seed=seed)
    c, W, base = b.c, b.c.w, b.base

    # 1. Mudbrick granary storehouse (left-center) with deep top-down walkable parapet terrace
    hx0, hx1 = 20, 192
    hw, hh = hx1 - hx0, 82
    hy = base - hh
    soft_contact_shadow(c, hx0, hx1, base, h=4)
    deck_d = 54
    top_y = hy - deck_d
    # Walkable top-down packed earth roof terrace with woven grain mats & timber ladder hatch
    fm.kahgel(c, hx0 + 5, top_y + 5, hw - 10, deck_d - 7, ADOBE)
    c.rect(hx0, top_y, hw, 5, ADOBE[1]); c.rect(hx0, top_y, hw, 1, ADOBE[0])
    c.rect(hx0, top_y, 5, deck_d, ADOBE[1]); c.rect(hx1 - 5, top_y, 5, deck_d, ADOBE[4])
    c.rect(hx0, hy - 3, hw, 3, ADOBE[1]); c.rect(hx0, hy - 3, hw, 1, ADOBE[0])
    op.cast(c, hx0 + 5, top_y + 5, hw - 10, 6, 0.56)
    # Woven reed mats drying golden wheat & dates on the sunlit roof terrace
    c.rect(hx0 + 20, top_y + 16, 22, 16, DARK_OAK[4]); c.rect(hx0 + 22, top_y + 18, 18, 12, TIMBER_OAK[2])
    c.rect(hx0 + 72, top_y + 14, 58, 22, THATCH[2]); c.rect(hx0 + 76, top_y + 17, 50, 16, HAY_GOLD[1])
    for gx in range(hx0 + 80, hx0 + 122, 7):
        c.rect(gx, top_y + 19, 4, 10, HAY_GOLD[0])
    # Calm battered mudbrick kahgel facade with palm-beam ends & stepped parapet crenellations
    fm.kahgel(c, hx0, hy, hw, hh, ADOBE)
    for mx in range(hx0 + 4, hx1 - 6, 12):
        c.rect(mx, hy - 6, 7, 6, ADOBE[1]); c.rect(mx, hy - 6, 7, 1, ADOBE[0])
    for bx in range(hx0 + 10, hx1 - 8, 13):
        c.rect(bx, hy + 6, 4, 4, DARK_OAK[4]); c.rect(bx, hy + 6, 4, 1, TIMBER_OAK[2])
    # Mashrabiya lattice grain-store vents glowing warm at night
    for wx in (hx0 + 22, hx1 - 44):
        op.window(c, wx, hy + 20, 22, 20, frame='adobe', infill='mashrabiya')
        b.panes.append((wx + 2, hy + 22, 18, 16, 'warm', True))
    _arched_wood_portal(b, (hx0 + hx1) // 2, base, w=34, h=44, stone=ADOBE, wood=TIMBER_OAK)
    # Leaning wooden roof ladder & terracotta water jars beside the granary portal
    lx = hx0 + 18
    for ly in range(hy - 2, base - 2):
        c.p(lx, ly, DARK_OAK[4]); c.p(lx + 1, ly, TIMBER_OAK[2])
        c.p(lx + 8, ly, DARK_OAK[4]); c.p(lx + 9, ly, TIMBER_OAK[2])
    for ry in range(hy + 4, base - 6, 8):
        c.rect(lx + 1, ry, 8, 2, TIMBER_OAK[3]); c.rect(lx + 1, ry, 8, 1, TIMBER_OAK[1])
    for jx in ((hx0 + hx1) // 2 + 24, (hx0 + hx1) // 2 + 34):
        c.rect(jx, base - 12, 7, 11, TERRACOTTA[2]); c.rect(jx + 1, base - 12, 2, 10, TERRACOTTA[0])
        c.rect(jx + 2, base - 15, 3, 3, TERRACOTTA[1])

    # 2. Cluster of 3 sculpted parabolic beehive granaries nestled on the right flank
    beehive_granary(c, 222, base - 24, rx=18, h=62, r=ADOBE, seed=seed + 3)
    beehive_granary(c, 258, base - 18, rx=20, h=68, r=LIMEWASH, seed=seed + 4)
    beehive_granary(c, 294, base - 24, rx=17, h=58, r=ADOBE, seed=seed + 5)

    # 3. Stone aqueduct & animated turning timber noria irrigation waterwheel!
    noria_wheel(b, 268, base - 22, R=24)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 4. East & SE Asian Rice Granary (Kura) & Hulling Lean-To

def paint_rice_kura(seed=1404):
    """Sweeping concave irimoya-roofed white kura with namako-kabe dado & timber hulling shed."""
    b = FarmComplex('worksite-farm-rice-kura-0', 18, 11, 278, seed=seed)
    c, W, base = b.c, b.c.w, b.base

    # 1. Attached open-post timber rice-hulling lean-to on the right
    sx0, sx1 = 186, W - 22
    sh = 56
    sy = base - sh
    soft_contact_shadow(c, sx0, sx1, base, h=3)
    c.rect(sx0 + 4, sy, sx1 - sx0 - 8, sh, ROOM[6])
    for px in (sx0 + 4, (sx0 + sx1) // 2 - 2, sx1 - 8):
        bevel(c, px, sy, 4, sh, DARK_OAK)
    bevel(c, sx0 + 4, sy, sx1 - sx0 - 8, 5, DARK_OAK)
    # Stacked golden woven straw rice barrels (kome-dawara) inside the open hulling bay
    for (bx, by) in ((sx0 + 18, base - 14), (sx0 + 36, base - 14), (sx0 + 54, base - 14),
                     (sx0 + 27, base - 25), (sx0 + 45, base - 25)):
        c.rect(bx, by, 14, 12, HAY_GOLD[2]); c.rect(bx, by, 14, 2, HAY_GOLD[0])
        c.rect(bx + 3, by, 2, 12, TIMBER_OAK[4]); c.rect(bx + 9, by, 2, 12, TIMBER_OAK[4])
    stardew_irimoya_roof(b, sx0, sx1, sy, rise=36, r=ROOF_SLATE, seed=seed + 1)

    # 2. Hero raised kura rice storehouse (left-center) with sweeping concave tiled roof!
    hx0, hx1 = 26, 192
    hw, hh = hx1 - hx0, 88
    hy = base - hh
    soft_contact_shadow(c, hx0, hx1, base, h=4)
    fm.whitewash(c, hx0, hy, hw, hh - 30, LIMEWASH)
    # Iconic black-and-white namako-kabe diamond tile dado on lower storehouse wall
    c.rect(hx0, base - 30, hw, 24, ROOF_SLATE[4])
    for yy in range(base - 28, base - 8, 8):
        for xx in range(hx0 + 4, hx1 - 6, 10):
            c.rect(xx, yy, 6, 6, ROOF_SLATE[5])
            c.p(xx + 3, yy, LIMEWASH[0]); c.p(xx, yy + 3, LIMEWASH[0])
            c.p(xx + 6, yy + 3, LIMEWASH[0]); c.p(xx + 3, yy + 6, LIMEWASH[0])
    # Raised dressed-granite foundation piers
    fm.ashlar(c, hx0 - 2, base - 7, hw + 4, 7, STONE_FIELD, course=7, block=18)
    stardew_irimoya_roof(b, hx0, hx1, hy, rise=58, r=ROOF_SLATE, seed=seed + 3)
    # Fireproof shuttered grain-loft windows
    for wx in (hx0 + 24, hx1 - 48):
        op.window(c, wx, hy + 16, 22, 18, frame='asian', infill='lattice')
        b.panes.append((wx + 2, hy + 18, 18, 14, 'warm', True))
    # Heavy recessed kura double vault door
    cx = (hx0 + hx1) // 2
    c.rect(cx - 21, base - 50, 42, 46, ROOF_SLATE[4]); c.rect(cx - 21, base - 50, 42, 2, LIMEWASH[1])
    op.door_studded(c, cx - 17, base - 46, 34, 44, wood=DARK_OAK, studs=IRON)
    c.rect(cx - 2, base - 55, 5, 5, IRON[5]); c.rect(cx - 1, base - 54, 3, 3, HAY_GOLD[0])
    b.lamp(cx, base - 53, 'warm')
    b.door_x = cx; b.door_size = (34, 44); b.door_ground = base + 1
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 5. Americas Terrace Storehouses (Qullqa) & Cuexcomatl

def paint_andean_qullqa(seed=1505):
    """Stepped fieldstone qullqa storehouses under shaggy thatch + twin adobe cuexcomatl granaries."""
    b = FarmComplex('worksite-farm-andean-qullqa-0', 18, 11, 270, seed=seed)
    c, W, base = b.c, b.c.w, b.base

    # Rear left elevated stone qullqa storehouse
    q1x0, q1x1 = 22, 114
    q1h, q1foot = 66, base - 10
    q1y = q1foot - q1h
    soft_contact_shadow(c, q1x0, q1x1, q1foot, h=3)
    fm.rubble(c, q1x0, q1y, q1x1 - q1x0, q1h, STONE_FIELD)
    stardew_hip_roof(b, q1x0, q1x1, q1y, rise=46, hip=14, cover='thatch', r=THATCH, wear=0.45, seed=seed + 1)
    op.door_plank(c, (q1x0 + q1x1) // 2 - 10, q1foot - 36, 20, 36)

    # Front center hero fieldstone qullqa storehouse with trapezoidal Andean niches & thick thatch
    q2x0, q2x1 = 104, 212
    q2h = 74
    q2y = base - q2h
    soft_contact_shadow(c, q2x0, q2x1, base, h=4)
    fm.rubble(c, q2x0, q2y, q2x1 - q2x0, q2h, STONE_FIELD)
    stardew_hip_roof(b, q2x0, q2x1, q2y, rise=52, hip=16, cover='thatch', r=THATCH, wear=0.45, seed=seed + 2)
    for vx in (q2x0 + 16, q2x1 - 28):
        c.rect(vx, q2y + 16, 12, 14, IRON[6]); c.rect(vx - 1, q2y + 14, 14, 2, LIMESTONE[1])
        b.panes.append((vx + 2, q2y + 18, 8, 10, 'warm', True))
    _arched_wood_portal(b, (q2x0 + q2x1) // 2, base, w=32, h=44, stone=STONE_FIELD, wood=TIMBER_OAK)

    # Twin sculpted clay cuexcomatl granaries with shaggy conical thatched caps on the right
    for ci, (cx_g, cfoot) in enumerate(((246, base - 6), (286, base))):
        beehive_granary(c, cx_g, cfoot, rx=18, h=46, r=ADOBE, seed=seed + 5 + ci)
        cap_y = cfoot - 44
        for dy in range(26):
            hw_c = max(2, round(24 * (dy / 25.0)))
            for dx in range(-hw_c, hw_c + 1):
                st = 1 if dx < -5 else 2 if dx < 5 else 4
                if dy % 6 == 5:
                    st = min(6, st + 1)
                c.p(cx_g + dx, cap_y - 24 + dy, THATCH[st])
        c.rect(cx_g - 3, cap_y - 26, 6, 3, TERRACOTTA[2])

    # Stone irrigation acequia spout along the front-left plinth
    c.rect(22, base - 7, 78, 8, STONE_FIELD[3]); c.rect(22, base - 7, 78, 2, STONE_FIELD[1])
    c.rect(24, base - 4, 74, 3, WATER_CANAL[2]); c.rect(26, base - 3, 70, 1, WATER_CANAL[0])
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 6. Iconic Stardew Front-Gabled Gambrel Dairy Barn & Silos (2 variants)

def paint_dairy_barn(variant=0, seed=1606):
    """Iconic Stardew Deluxe Barn: front-facing gambrel roof, cupola + weathervane, milk house & twin silos!"""
    cedar = variant == 1
    b = FarmComplex(f'worksite-farm-dairy-barn-{variant}', 21, 13, 352, seed=seed)
    c, W, base = b.c, b.c.w, b.base

    wall_r = BARN_CEDAR if cedar else BARN_RED
    roof_r = BARN_GREEN if cedar else ROOF_SLATE
    trim_r = CREAM if cedar else WHITE

    # 1. Towering silos nestled behind the barn shoulder (right in v0, left in v1)
    if not cedar:
        stardew_silo(b, 270, base - 16, rx=22, h=144, style='tile', chute=True, seed=seed + 1)
        stardew_silo(b, 320, base - 10, rx=21, h=134, style='concrete', chute=True, seed=seed + 2)
    else:
        stardew_silo(b, 50, base - 10, rx=22, h=144, style='harvestore', chute=True, seed=seed + 1)
        stardew_silo(b, 98, base - 16, rx=21, h=134, style='concrete', chute=True, seed=seed + 2)

    # 2. Tucked whitewashed stone milk-house lean-to with stove chimney & milk cans
    mx0, mx1 = (242, 308) if not cedar else (60, 126)
    mh = 48
    my = base - mh
    soft_contact_shadow(c, mx0, mx1, base, h=3)
    fm.whitewash(c, mx0, my, mx1 - mx0, mh, LIMEWASH)
    fm.rubble(c, mx0, base - 14, mx1 - mx0, 14, STONE_FIELD)
    mtop = stardew_hip_roof(b, mx0, mx1, my, rise=30, hip=8, cover='slate', r=roof_r, wear=0.25, seed=seed + 3)
    _chimney(b, (mx0 + mx1) // 2 + 10, mtop - 14, mtop + 6, w=12, r=BRICK, pots=1, smoke=True)
    op.door_plank(c, mx0 + 16, base - 34, 18, 34)
    for cx_m in (mx0 + 42, mx0 + 50):
        c.rect(cx_m, base - 11, 6, 11, GALV_STEEL[2]); c.rect(cx_m + 1, base - 13, 4, 2, GALV_STEEL[0])

    # 3. Hero Stardew front-gabled GAMBREL barn!
    bx0, bx1 = (24, 246) if not cedar else (118, W - 24)
    bw, bh = bx1 - bx0, 74
    by = base - bh
    soft_contact_shadow(c, bx0, bx1, base, h=4)
    # Board-and-batten timber siding over dressed fieldstone dairy foundation
    fm.boards(c, bx0, by, bw, bh - 18, wall_r, board=6)
    fm.rubble(c, bx0 - 1, base - 18, bw + 2, 18, STONE_FIELD)
    c.rect(bx0 - 1, base - 19, bw + 2, 2, LIMESTONE[0])
    # Crisp white corner boards
    for tx in (bx0, bx1 - 4):
        c.rect(tx, by, 4, bh - 18, trim_r[1]); c.rect(tx, by, 1, bh - 18, trim_r[0])
    # Deep sweeping 4-plane gambrel roof + front hayloft gable + cupola + animated rooster weathervane!
    cx, _, _ = stardew_gambrel_gable(
        b, bx0, bx1, by, knee_h=38, upper_h=22, depth=74,
        roof_r=roof_r, wall_r=wall_r, trim=trim_r, cupola=True, vane=True, seed=seed + 5,
    )
    # Cross-casement barn windows with charming flowerboxes + grand X-braced wagon doors!
    for wx in (bx0 + 18, bx0 + 52, bx1 - 70, bx1 - 36):
        op.window(c, wx, by + 16, 18, 22, frame='painted', infill='cross', paint='white')
        op.flower_box(c, wx - 1, by + 39, 20, seed=seed + wx)
        b.panes.append((wx + 2, by + 18, 14, 18, 'warm', True))
    stardew_barn_door(b, cx, base, w=46, h=46, r=wall_r, trim=trim_r, open_frac=0.30)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 7. Prairie Ranch & Spinning Steel Windpump

def paint_ranch_windpump(seed=1707):
    """Weathered front-gabled cedar-shingle ranch barn, tack porch & animated Aeromotor windpump."""
    b = FarmComplex('worksite-farm-ranch-windpump-0', 19, 11, 296, seed=seed)
    c, W, base = b.c, b.c.w, b.base

    # 1. Towering animated Aeromotor prairie windpump & stock water tank on the right
    windpump_tower(b, 274, base - 4, h=132)

    # 2. Shaded timber lean-to tack & saddle porch on the left wing
    px0, px1 = 20, 90
    ph = 48
    py = base - ph
    soft_contact_shadow(c, px0, px1, base, h=3)
    c.rect(px0 + 4, py, px1 - px0 - 4, ph, ROOM[6])
    fm.boards(c, px0 + 4, py, px1 - px0 - 4, ph - 12, BARN_CEDAR, board=6)
    for tx in (px0 + 4, px0 + 36, px1 - 6):
        bevel(c, tx, py, 4, ph, DARK_OAK)
    stardew_hip_roof(b, px0, px1, py, rise=32, hip=8, cover='shingle', r=RAMPS['shingle'], wear=0.5, seed=seed + 1)
    # Wooden horse water trough under the tack veranda
    c.rect(px0 + 12, base - 10, 28, 10, TIMBER_OAK[4]); c.rect(px0 + 14, base - 9, 24, 4, WATER_CANAL[1])

    # 3. Hero weathered-timber front-gabled ranch barn
    bx0, bx1 = 84, 232
    bw, bh = bx1 - bx0, 74
    by = base - bh
    soft_contact_shadow(c, bx0, bx1, base, h=4)
    fm.boards(c, bx0, by, bw, bh, BARN_CEDAR, board=7)
    fm.rubble(c, bx0, base - 14, bw, 14, STONE_FIELD)
    cx, apex_y, _ = stardew_gable_roof(
        b, bx0, bx1, by, rise=42, depth=64, cover='shingle',
        tones=SHINGLE, ridge_r=TIMBER_OAK, trim=DARK_OAK, wear=0.55, seed=seed + 3,
    )
    # Fill front weathered plank gable + loft hoist beam & hayloft shutter
    hw = bw // 2
    for x in range(bx0 + 3, bx1 - 3):
        yr = apex_y + round(abs(x - cx) * 42 / max(1, hw)) + 4
        for y in range(yr, by):
            c.p(x, y, BARN_CEDAR[3 if (x - bx0) % 6 else 4])
    # Hoist beam + iron pulley + X-braced timber hayloft doors
    c.rect(cx - 2, apex_y + 4, 4, 14, DARK_OAK[3]); c.rect(cx - 1, apex_y + 4, 1, 14, TIMBER_OAK[1])
    c.rect(cx - 3, apex_y + 15, 6, 4, IRON[4]); c.rect(cx - 1, apex_y + 19, 2, 4, IRON[5])
    c.rect(cx - 11, by - 25, 22, 21, CREAM[1]); c.rect(cx - 9, by - 23, 18, 17, BARN_CEDAR[4])
    c.rect(cx - 1, by - 23, 2, 17, CREAM[0])
    for d in range(15):
        c.p(cx - 8 + d // 2, by - 22 + d, CREAM[2]); c.p(cx - 2 - d // 2, by - 22 + d, CREAM[2])
        c.p(cx + 2 + d // 2, by - 22 + d, CREAM[2]); c.p(cx + 8 - d // 2, by - 22 + d, CREAM[2])
    b.panes.append((cx - 8, by - 22, 16, 6, 'warm', True))
    for wx in (bx0 + 14, bx1 - 32):
        op.window(c, wx, by + 16, 18, 20, frame='timber', infill='cross', paint='white')
        b.panes.append((wx + 2, by + 18, 14, 16, 'warm', True))
    stardew_barn_door(b, cx, base, w=42, h=46, r=BARN_CEDAR, trim=CREAM, open_frac=0.35)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 8. Victorian Glasshouse Nursery & Potting Cottage

def paint_glasshouse(seed=1808):
    """Front-gabled brick potting cottage (with smoking chimney) + barrel-vaulted conservatory!"""
    b = FarmComplex('worksite-farm-glasshouse-0', 19, 11, 286, seed=seed)
    c, W, base = b.c, b.c.w, b.base

    # 1. Luminous twin-range curved barrel-vaulted white-iron Victorian conservatory (right 2/3)
    gx0, gx1 = 116, W - 20
    # Rear glazed propagation range peeking above the front barrel vault
    stardew_barrel_glasshouse(b, gx0 + 6, gx1 - 6, base - 36, wall_h=30, arch_h=38,
                              style='victorian', glow_kind='warm', seed=seed + 1)
    stardew_barrel_glasshouse(b, gx0, gx1, base, wall_h=40, arch_h=44,
                              style='victorian', glow_kind='warm', seed=seed + 2)
    # Ornate arched conservatory garden door in the centre of the glass wall
    cx_g = (gx0 + gx1) // 2
    c.rect(cx_g - 14, base - 38, 28, 38, WHITE[1])
    c.rect(cx_g - 12, base - 36, 24, 24, GREEN_GLASS[1])
    c.rect(cx_g - 1, base - 36, 2, 36, WHITE[0])
    c.rect(cx_g - 12, base - 12, 24, 12, BARN_GREEN[3])

    # 2. Charming front-gabled red-brick Victorian potting & boiler cottage (left 1/3)
    bx0, bx1 = 20, 122
    bw, bh = bx1 - bx0, 74
    by = base - bh
    soft_contact_shadow(c, bx0, bx1, base, h=4)
    fm.brick(c, bx0, by, bw, bh, BRICK, bond='flemish')
    fm.ashlar(c, bx0, base - 14, bw, 14, LIMESTONE, course=7, block=16)
    cx, apex_y, back_y = stardew_gable_roof(
        b, bx0, bx1, by, rise=36, depth=60, cover='shingle',
        tones=SHINGLE, ridge_r=RIDGE, trim=WHITE, wear=0.35, seed=seed + 4,
    )
    # Fill brick gable pediment + tall smoking brick boiler chimney!
    hw = bw // 2
    for x in range(bx0 + 3, bx1 - 3):
        yr = apex_y + round(abs(x - cx) * 36 / max(1, hw)) + 4
        for y in range(yr, by):
            c.p(x, y, BRICK[3 if (y % 4) else 4])
    _chimney(b, bx0 + 12, back_y - 26, apex_y + 16, w=16, r=BRICK_SOOT, pots=2, smoke=True)
    # Round gable oculus window + green potting-shed door with terracotta flowerbox
    c.rect(cx - 7, by - 20, 14, 14, WHITE[1]); c.rect(cx - 5, by - 18, 10, 10, GREEN_GLASS[1])
    b.panes.append((cx - 5, by - 18, 10, 10, 'warm', True))
    op.window(c, bx0 + 12, by + 16, 20, 22, frame='stone', infill='sash', paint='white')
    op.flower_box(c, bx0 + 11, by + 39, 22, seed=seed + 7)
    b.panes.append((bx0 + 14, by + 18, 16, 18, 'warm', True))
    op.door_transom(c, cx + 10, base - 46, 26, 46, paint='green', arch=True)
    b.panes.append((cx + 13, base - 42, 20, 9, 'warm', True))
    c.rect(cx + 21, base - 52, 5, 5, IRON[5]); c.rect(cx + 22, base - 51, 3, 3, HAY_GOLD[0])
    b.lamp(cx + 23, base - 50, 'warm')
    b.door_x = cx + 23; b.door_size = (26, 46); b.door_ground = base + 1
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 9. Modern Galvanized Grain-Bin & Machine Farm (2 variants)

def paint_grain_bins(variant=0, seed=1909):
    """Deep-roofed modern steel machinery barn + gleaming ribbed galvanized grain-bin cluster!"""
    flip = variant == 1
    b = FarmComplex(f'worksite-farm-grain-bins-{variant}', 21, 12, 316, seed=seed)
    c, W, base = b.c, b.c.w, b.base

    accent_r = IRON_BLUE if flip else BARN_GREEN

    # 1. Sculptural cluster of 3 gleaming ribbed galvanized steel grain bins + grain leg & augers
    gx_off = 32 if flip else 234
    stardew_silo(b, gx_off + 52, base - 44, rx=28, h=112, style='galv', chute=False, seed=seed + 1)
    stardew_silo(b, gx_off + 18, base - 10, rx=24, h=92, style='galv', chute=True, seed=seed + 2)
    stardew_silo(b, gx_off + 84, base - 8, rx=24, h=88, style='galv', chute=True, seed=seed + 3)
    leg_x = gx_off + 50
    c.rect(leg_x - 2, base - 196, 6, 114, GALV_STEEL[3]); c.rect(leg_x - 2, base - 196, 2, 114, GALV_STEEL[0])
    for sy in range(base - 190, base - 88, 10):
        c.rect(leg_x - 2, sy, 6, 1, IRON[4])
    for (tx, ty) in ((gx_off + 18, base - 120), (gx_off + 84, base - 114)):
        steps = max(abs(tx - leg_x), abs(ty - (base - 190)))
        for k in range(steps + 1):
            ax = round(leg_x + (tx - leg_x) * k / max(1, steps))
            ay = round((base - 190) + (ty - (base - 190)) * k / max(1, steps))
            c.rect(ax - 1, ay - 1, 3, 3, GALV_STEEL[2]); c.p(ax - 1, ay - 1, WHITE[0])

    # 2. Deep top-down ribbed-steel equipment & tractor barn
    hx0, hx1 = (146, W - 20) if flip else (20, 218)
    hw, hh = hx1 - hx0, 74
    hy = base - hh
    soft_contact_shadow(c, hx0, hx1, base, h=4)
    corrugated_sheet(c, hx0, hy, hw, hh - 22, TANK_WHITE, pitch=4, rust=0.03, seed=seed + 5)
    corrugated_sheet(c, hx0, base - 22, hw, 22, accent_r, pitch=4, rust=0.03, seed=seed + 6)
    c.rect(hx0 - 1, base - 23, hw + 2, 3, WHITE[0])
    # Deep ribbed standing-seam pitched roof with bright skylights & ventilator cupola
    top_y = stardew_hip_roof(b, hx0, hx1, hy, rise=54, hip=14, cover='slate', r=accent_r,
                             ridge_r=WHITE, rafter_wood=IRON, wear=0.1, seed=seed + 7)
    for sx in (hx0 + 42, hx1 - 74):
        c.rect(sx, top_y + 18, 30, 14, TURQ_GLASS[1]); c.rect(sx, top_y + 18, 30, 1, WHITE[0])
        b.panes.append((sx + 2, top_y + 20, 26, 10, 'cool', True))
    # Two numbered roll-up combine/tractor bays + side farm office portal
    roll_door(b, hx0 + 44, base, w=38, h=44, open_frac=0.45, number=1)
    roll_door(b, hx0 + 108, base, w=38, h=44, open_frac=0.25, number=2)
    op.door_transom(c, hx1 - 38, base - 44, 24, 44, paint='green' if not flip else 'blue')
    industrial_lamp(b, hx1 - 26, base - 49)
    b.door_x = hx1 - 26; b.door_size = (24, 44); b.door_ground = base + 1
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 10. Solar Hydroponic Greenhouse Complex (1995-2060)

def paint_hydroponic_farm(seed=2010):
    """Solar-roofed climate hall + twin curved commercial hydroponic greenhouses glowing magenta at night."""
    b = FarmComplex('worksite-farm-hydroponic-0', 21, 12, 286, seed=seed)
    c, W, base = b.c, b.c.w, b.base

    # 1. Twin curved commercial hydroponic glasshouse vaults (right-center)
    gx0, gx1 = 148, 314
    stardew_barrel_glasshouse(b, gx0 + 4, gx1 - 4, base - 34, wall_h=28, arch_h=36,
                              style='hydro', glow_kind='grow', seed=seed + 1)
    stardew_barrel_glasshouse(b, gx0, gx1, base, wall_h=38, arch_h=40,
                              style='hydro', glow_kind='grow', seed=seed + 2)

    # 2. Clean white architectural packing & climate-control hall with deep solar-panel roof deck
    px0, px1 = 20, 148
    pw, ph = px1 - px0, 78
    py = base - ph
    soft_contact_shadow(c, px0, px1, base, h=4)
    flat_industrial_deck(b, px0, px1, py, depth=62, membrane=ROOF_WHITE, coping=ALU,
                         skylights=0, fans=0, turbines=0, pipes=False, seed=seed + 3)
    solar_array(c, px0 + 10, py - 54, px1 - 36, py - 8, rows=3)
    ux, uy = px1 - 30, py - 14
    op.cast(c, ux + 2, uy - 12, 22, 14, 0.54)
    unit(c, ux, uy, 20, 8, 10, ALU, louvres=True, fan=True)
    b.overlays.append(['acfan', ux + 5, uy - 16])

    board_concrete(c, px0, py, pw, ph, TANK_WHITE, lift_h=16, seed=seed + 4)
    c.rect(px0 - 1, py, pw + 2, 5, BARN_GREEN[2]); c.rect(px0 - 1, py + 5, pw + 2, 2, ALU[1])
    curtain_wall(b, px0 + 10, py + 12, pw - 20, 20, cols=4, rows=1, glass=GLASS_DARK, frame=ALU, lit_prob=0.85, seed=seed + 5)
    roll_door(b, px0 + 36, base, w=32, h=42, open_frac=0.35, number=1)
    op.door_transom(c, px1 - 38, base - 44, 26, 44, paint='green')
    industrial_lamp(b, px1 - 25, base - 49)
    b.door_x = px1 - 25; b.door_size = (26, 44); b.door_ground = base + 1

    # 3. Gleaming white rainwater & nutrient cistern cylinders on the right flank
    cylinder(c, 330, base - 20, 12, 52, TANK_WHITE, rings=(0.45,), cap=True, seam_step=14, rust=0.02, shadow=False, seed=seed + 6)
    cylinder(c, 348, base - 4, 11, 46, TANK_SILVER, rings=(0.50,), cap=True, seam_step=14, rust=0.02, shadow=False, seed=seed + 7)
    soft_contact_shadow(c, 318, 358, base + 2, h=3)
    pipe_h(c, gx1 - 4, base - 42, 22, d=4, r=PIPE_BLUE, flanges=10)

    apply_industrial_finish(b)
    # Signature warm rose-magenta LED grow-light radiance across the hydroponic vaults at night
    if b.night:
        npx = b.night.load()
        for yy in range(base - 80, base - 12):
            for xx in range(gx0 + 2, gx1 - 2):
                rr, gg, bb, aa = npx[xx, yy]
                if aa > 0:
                    npx[xx, yy] = (min(255, int(rr * 1.18 + 40)), int(gg * 0.58), min(255, int(bb * 1.16 + 34)), aa)
    return b


# ------------------------------------------------------------------ Catalogue & Painter

FARMS = {
    'worksite-farm-tithe-barn-0':     ('Timber Tithe Barn & Dovecote',          paint_tithe_barn,     0, 1101, (18, 11), 150),
    'worksite-farm-tithe-barn-1':     ('Tiled Tithe Barn & Dovecote',           paint_tithe_barn,     1, 1102, (18, 11), 150),
    'worksite-farm-fattoria-0':       ('Tuscan Villa & Oil Fattoria',           paint_fattoria,       0, 1202, (19, 11), 145),
    'worksite-farm-fattoria-1':       ('Aegean Whitewashed Fattoria',           paint_fattoria,       1, 1203, (19, 11), 145),
    'worksite-farm-noria-granary-0':  ('Irrigation Noria & Granary Court',      paint_noria_granary,  None, 1303, (19, 11), 135),
    'worksite-farm-rice-kura-0':      ('Rice Kura & Hulling Compound',          paint_rice_kura,      None, 1404, (18, 11), 140),
    'worksite-farm-andean-qullqa-0':  ('Terrace Qullqa & Cuexcomatl Granaries', paint_andean_qullqa,  None, 1505, (18, 11), 135),
    'worksite-farm-dairy-barn-0':     ('Red Gambrel Dairy Barn & Twin Silos',   paint_dairy_barn,     0, 1606, (21, 13), 185),
    'worksite-farm-dairy-barn-1':     ('Cedar Gambrel Barn & Harvestore Silo',  paint_dairy_barn,     1, 1607, (21, 13), 185),
    'worksite-farm-ranch-windpump-0': ('Prairie Ranch & Aeromotor Windpump',    paint_ranch_windpump, None, 1707, (19, 11), 165),
    'worksite-farm-glasshouse-0':     ('Victorian Glasshouse & Potting House',  paint_glasshouse,     None, 1808, (19, 11), 155),
    'worksite-farm-grain-bins-0':     ('Galvanized Grain-Bin & Machine Farm',   paint_grain_bins,     0, 1909, (21, 12), 175),
    'worksite-farm-grain-bins-1':     ('Modern Slate Grain-Bin Complex',        paint_grain_bins,     1, 1910, (21, 12), 175),
    'worksite-farm-hydroponic-0':     ('Solar Hydroponic Greenhouse Complex',   paint_hydroponic_farm,None, 2010, (21, 12), 150),
}

_CACHE = {}


def build_farm(name):
    if name not in _CACHE:
        _, fn, var, seed, _, _ = FARMS[name]
        _CACHE[name] = fn(seed=seed) if var is None else fn(variant=var, seed=seed)
    return _CACHE[name]


def farm_recipes():
    out = {}
    for name, (label, _, _, _, (fw, fh), height) in FARMS.items():
        b = build_farm(name)
        door = max(0, min(fw - 1, (b.door_x - b.x0) // 16))
        out[name] = {
            'label': label,
            'footprint': [fw, fh],
            'entrance': [door, fh],
            'height': height,
            'wall': 'timber',
            'roof': 'gable',
            'roofMaterial': 'thatch',
            'attachments': [],
            'opening': 'gate',
            'description': label,
            'front': True,
            'frontFarm': name,
        }
    return out


class FrontFarmPainter:
    def __init__(self, r, material=None):
        b = build_farm(r['frontFarm'])
        self.image = b.im
        self.night = b.night
        self.w, self.h = b.im.size
        self.door_x, self.door_size = b.door_x, b.door_size
        self.door_ground = b.door_ground
        self.anchor_x = b.x0 + b.W // 2
        self.bottom = b.base + 1
        self.smoke = b.smoke or None
        self.overlays = b.overlays or None

    def render(self):
        return self.image
