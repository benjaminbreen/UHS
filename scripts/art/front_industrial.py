"""Monumental 3/4 top-down industrial complexes for modern eras.

Composes 24 distinct Small, Medium, and Large industrial plants across 10 families
(Thermal Power, Oil & Gas Refinery, Integrated Steelworks, Town Gasworks, Cement Works,
Railway Freight Depot, Grain Elevator, Daylight Auto Plant, Logistics Hub, Solar Tech Campus)
from the modular parts library in `art.front_industrial_parts`.
"""
import math

from art import front_materials as fm
from art.front_materials import C
from art import front_openings as op
from art.front_modern import (
    Block, CONCRETE, ALU, DOVE, BRICK, BUFF, LIMESTONE, WHITE, INK, OXBLOOD, cast_right, unit,
)
from art.front_industrial_parts import (
    OAK, BRICK_SOOT, IRON, IRON_WARM, IRON_BLUE,
    STEEL_SHEET, STEEL_DARK, RUST_STAIN, CONC_RAW, CONC_DUST, COOL_CONC,
    TANK_SILVER, TANK_WHITE, TANK_SAND,
    GASHOLDER_RED, GASHOLDER_SLATE, GASHOLDER_TEAL,
    SAFETY_RED, SAFETY_YELLOW, PIPE_BLUE, PIPE_OCHRE, TURQ_GLASS, FURNACE,
    ROOF_TAR, ROOF_SLATE, ROOF_RUST, ROOF_WHITE, YARD_CONC, YARD_ASPHALT,
    CLAD_BLUE, SOLAR_BLUE, GLASS_DARK,
    ground_shadow_rect, ground_shadow_ellipse, industrial_yard_pad,
    rail_crossing, rail_ore_car, rail_boxcar,
    board_concrete, corrugated_sheet, soot_brick,
    flat_industrial_deck, pitched_industrial_roof,
    truss_h, truss_v, pipe_h, pipe_v, pipe_rack, stair_flight, catwalk, curved_catwalk,
    cylinder, dome_cap, horton_sphere, bullet_tank, cooling_tower, smokestack,
    rotary_kiln, switchyard_bay, roll_door, industrial_lamp,
    arched_cathedral_window, conveyor_bridge,
    gasholder_assembly, blast_furnace_tower, cyclone_preheater,
    solar_array, water_tower_tank, curtain_wall,
    apply_industrial_finish,
)


class IndustrialPlant(Block):
    def __init__(self, name, cells_w, cells_d, height, seed=1):
        self.name = name
        self.fp = (cells_w, cells_d)
        super().__init__({'floors': 2, 'para': 8}, form='wide', cells=cells_w, seed=seed)
        self.base = height - 12
        self.top = 16
        self.c = C(cells_w * 16 + 28, height)
        self.x0 = 14
        self.x1 = self.c.w - 14
        self.W = cells_w * 16
        self.beacons = []
        self.flares = []
        self.furnaces = []
        self.door_x = self.c.w // 2
        self.door_size = (32, 44)
        self.door_ground = self.base + 1


def _monumental_door(b, cx, base, w=34, h=46, frame_r=LIMESTONE, door_r=IRON, transoms=True):
    c = b.c
    x, y = cx - w // 2, base - h
    c.rect(x - 5, y - 6, w + 10, h + 6, frame_r[2])
    c.rect(x - 5, y - 6, w + 10, 2, frame_r[0])
    c.rect(x - 5, y - 6, 2, h + 6, frame_r[1])
    c.rect(x + w + 3, y - 6, 2, h + 6, frame_r[5])
    c.rect(x - 1, y - 1, w + 2, h + 1, INK[5])
    th = 11 if transoms else 0
    if transoms:
        c.rect(x, y, w, th, TURQ_GLASS[2])
        for mx in range(x + 6, x + w - 2, 7):
            c.rect(mx, y, 1, th, door_r[5])
        c.rect(x, y + th, w, 2, frame_r[4])
        b.panes.append((x + 1, y + 1, w - 2, th - 1, 'warm', True))
    dy = y + th + (2 if transoms else 0)
    dh = base - dy
    c.rect(x, dy, w, dh, door_r[3]); c.rect(x, dy, 2, dh, door_r[1]); c.rect(cx - 1, dy, 2, dh, door_r[6])
    for lx in (x + 4, cx + 3):
        lw = w // 2 - 7
        c.rect(lx, dy + 4, lw, dh // 2 - 4, TURQ_GLASS[3])
        c.rect(lx, dy + dh // 2 + 4, lw, dh // 2 - 8, door_r[4])
        c.rect(lx, dy + dh // 2 + 4, lw, 1, door_r[2])
        b.panes.append((lx, dy + 4, lw, dh // 2 - 4, 'warm', True))
    industrial_lamp(b, x - 8, y + 6)
    industrial_lamp(b, x + w + 8, y + 6)
    b.door_x = cx
    b.door_size = (w, h)
    b.door_ground = base + 1


# ------------------------------------------------------------------ 1. Thermal Power Stations

def paint_power_station(size='large', style='battersea', seed=101):
    if size == 'large':
        b = IndustrialPlant(f'modern-ind-power-large-{style}', 27, 14, 464, seed=seed)
        c, W, base = b.c, b.c.w, b.base
        industrial_yard_pad(c, 10, base - 118, W - 10, base, r=YARD_CONC,
                            rail_y=base - 18,
                            hazard_zones=((18, base - 30, 68, base - 8),), seed=seed)
        cooling_tower(b, 86, base - 92, base_rx=58, height=238, r=COOL_CONC, striped_lip=False, seed=seed + 1)
        cooling_tower(b, 368, base - 90, base_rx=54, height=224, r=COOL_CONC, striped_lip=False, seed=seed + 2)

        hall_foot = base - 22
        hx0, hx1 = 68, 324
        hw, hh = hx1 - hx0, 152
        hy = hall_foot - hh

        bx0, bx1 = 16, hx0 + 2
        bunk_foot = base - 24
        bunk_y = bunk_foot - 84
        ground_shadow_rect(c, bx0 + 8, bunk_foot, bx1 - bx0, 10, 0.56)
        flat_industrial_deck(b, bx0, bx1, bunk_y, depth=42, membrane=ROOF_TAR, coping=LIMESTONE,
                             skylights=0, fans=1, turbines=1, pipes=False, seed=seed + 4)
        soot_brick(c, bx0, bunk_y, bx1 - bx0, 84, BRICK_SOOT, soot_top=0.30, seed=seed + 5)
        c.rect(bx0 - 2, bunk_y - 2, bx1 - bx0 + 4, 4, LIMESTONE[2]); c.rect(bx0 - 2, bunk_y - 2, bx1 - bx0 + 4, 1, LIMESTONE[0])
        conveyor_bridge(c, 16, bunk_y + 20, hx0 + 6, bunk_y - 16, h=10, r=STEEL_SHEET, roof_r=ROOF_SLATE, supports=False)
        roll_door(b, bx0 + 26, bunk_foot, w=26, h=42, open_frac=0.35, number=1)

        ground_shadow_rect(c, hx0 + 10, hall_foot, hw + 6, 12, 0.55)
        flat_industrial_deck(b, hx0 + 36, hx1 - 36, hy, depth=70, membrane=ROOF_TAR,
                             coping=LIMESTONE, skylights=3, fans=2, turbines=2, pipes=True, seed=seed + 7)
        for px0 in (hx0, hx1 - 40):
            flat_industrial_deck(b, px0, px0 + 40, hy - 8, depth=48, membrane=ROOF_TAR,
                                 coping=LIMESTONE, skylights=0, fans=0, turbines=0, pipes=False, seed=seed + px0)

        smokestack(b, hx0 + 20, hy - 30, height=176, r=LIMESTONE, style='battersea', top_w=8.5, beacon=True)
        smokestack(b, hx1 - 20, hy - 30, height=176, r=LIMESTONE, style='battersea', top_w=8.5, beacon=True)

        soot_brick(c, hx0, hy, hw, hh, BRICK, soot_top=0.22, seed=seed + 9)
        fm.rustication(c, hx0 - 2, hall_foot - 20, hw + 4, 20, LIMESTONE)
        c.rect(hx0 - 3, hall_foot - 21, hw + 6, 3, LIMESTONE[0]); c.rect(hx0 - 3, hall_foot - 18, hw + 6, 1, LIMESTONE[5])

        for px0, is_left in ((hx0, True), (hx1 - 40, False)):
            soot_brick(c, px0, hy - 8, 40, hh + 8, BRICK_SOOT, soot_top=0.26, seed=seed + px0)
            for rx in range(px0 + 6, px0 + 36, 7):
                c.rect(rx, hy - 4, 3, hh - 16, BRICK[4 if not is_left else 2])
                c.rect(rx, hy - 4, 1, hh - 16, BRICK[0 if is_left else 2])
            c.rect(px0 - 2, hy - 10, 44, 5, LIMESTONE[2]); c.rect(px0 - 2, hy - 10, 44, 2, LIMESTONE[0])
            cast_right(c, px0 + 40, hy, 5, hh, 0.52) if is_left else op.cast(c, px0 - 4, hy, 4, hh, 0.45)

        c.rect(hx0 + 40, hy, hw - 80, 9, LIMESTONE[2]); c.rect(hx0 + 40, hy, hw - 80, 2, LIMESTONE[0])
        c.rect(hx0 + 40, hy + 9, hw - 80, 2, LIMESTONE[5])
        op.cast(c, hx0 + 40, hy + 11, hw - 80, 5, 0.56)
        for dx in range(hx0 + 44, hx1 - 44, 6):
            c.rect(dx, hy + 4, 3, 4, LIMESTONE[4])

        win_y, win_h = hy + 20, 84
        for wi in range(4):
            wx = hx0 + 49 + wi * 41
            if wi > 0:
                c.rect(wx - 7, win_y - 4, 4, win_h + 10, LIMESTONE[2])
                c.rect(wx - 7, win_y - 4, 1, win_h + 10, LIMESTONE[0])
            arched_cathedral_window(b, wx, win_y, 30, win_h, frame=IRON, trim=LIMESTONE,
                                    mullions=3, transoms=5, arch=False, lit_always=True,
                                    glass=TURQ_GLASS, seed=seed + wi * 11)
            c.rect(wx + 4, win_y - 6, 22, 3, LIMESTONE[1])
            c.rect(wx + 9, win_y - 9, 12, 3, LIMESTONE[0])

        _monumental_door(b, (hx0 + hx1) // 2, hall_foot, w=40, h=46, frame_r=LIMESTONE, door_r=IRON)
        rail_crossing(c, (hx0 + hx1) // 2, base - 18, w=54)
        rail_ore_car(c, 22, base - 16, w=42, cargo='coal', seed=seed + 15)
        switchyard_bay(b, hx1 + 6, W - 14, base - 6, fenced=True)
        industrial_lamp(b, hx1 + 32, base - 64)
        industrial_lamp(b, W - 36, base - 64)
        for by in (base - 66, base - 58):
            pipe_h(c, hx1 - 2, by, 24, d=3, r=IRON, flanges=8)
            c.rect(hx1 - 2, by - 1, 5, 5, WHITE[1])
        apply_industrial_finish(b)
        return b

    if size == 'medium':
        b = IndustrialPlant(f'modern-ind-power-medium-{style}', 21, 12, 364, seed=seed)
        c, W, base = b.c, b.c.w, b.base
        industrial_yard_pad(c, 10, base - 94, W - 10, base, r=YARD_CONC, seed=seed)
        cooling_tower(b, 86, base - 74, base_rx=44, height=184, r=COOL_CONC, striped_lip=True, seed=seed + 1)
        cooling_tower(b, 276, base - 74, base_rx=40, height=170, r=COOL_CONC, striped_lip=False, seed=seed + 2)

        hall_foot = base - 16
        hx0, hx1 = 22, 244
        hw, hh = hx1 - hx0, 106
        hy = hall_foot - hh
        ground_shadow_rect(c, hx0 + 8, hall_foot, hw + 6, 10, 0.56)
        flat_industrial_deck(b, hx0, hx1, hy, depth=58, membrane=ROOF_TAR, coping=CONC_RAW,
                             skylights=2, fans=1, turbines=1, pipes=True, seed=seed + 3)
        smokestack(b, 198, hy - 32, height=166, r=CONC_RAW, style='concrete', top_w=6.0, beacon=True)

        board_concrete(c, hx0, hy, hw, hh, CONC_RAW, lift_h=12, seed=seed + 4)
        c.rect(hx0 - 2, hy, hw + 4, 8, OXBLOOD[3]); c.rect(hx0 - 2, hy, hw + 4, 2, OXBLOOD[1])
        op.cast(c, hx0, hy + 8, hw, 4, 0.55)
        for wi in range(4):
            arched_cathedral_window(b, hx0 + 16 + wi * 49, hy + 16, 36, 42, frame=IRON, trim=CONC_RAW,
                                    mullions=4, transoms=3, arch=False, glass=TURQ_GLASS, seed=seed + wi)
        roll_door(b, hx0 + 54, hall_foot, w=34, h=44, open_frac=0.35, number=2)
        _monumental_door(b, hx0 + 168, hall_foot, w=32, h=44, frame_r=CONC_RAW, door_r=IRON)
        switchyard_bay(b, hx1 + 4, W - 14, base - 6, fenced=True)
        apply_industrial_finish(b)
        return b

    b = IndustrialPlant(f'modern-ind-power-small-{style}', 15, 10, 294, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    industrial_yard_pad(c, 10, base - 76, W - 10, base, r=YARD_CONC, seed=seed)
    cooling_tower(b, 194, base - 58, base_rx=36, height=144, r=COOL_CONC, striped_lip=False, seed=seed + 1)
    hall_foot = base - 14
    hx0, hx1 = 20, 168
    hy, hh = hall_foot - 86, 86
    ground_shadow_rect(c, hx0 + 6, hall_foot, hx1 - hx0 + 4, 9, 0.56)
    pitched_industrial_roof(b, hx0, hx1, hy, slope_h=52, roof_r=ROOF_SLATE, style='slate',
                            monitor=True, furnace=False, skylights=0, vents=2, seed=seed + 3)
    smokestack(b, 48, hy - 34, height=130, r=BRICK_SOOT, style='victorian', top_w=5.0, beacon=False)
    soot_brick(c, hx0, hy, hx1 - hx0, hh, BRICK, soot_top=0.22, seed=seed + 4)
    for wi in range(3):
        arched_cathedral_window(b, hx0 + 14 + wi * 42, hy + 10, 30, 32, frame=IRON, trim=LIMESTONE,
                                mullions=3, transoms=2, arch=True, seed=seed + wi)
    _monumental_door(b, (hx0 + hx1) // 2, hall_foot, w=32, h=42, frame_r=LIMESTONE, door_r=IRON)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 2. Oil & Gas Refineries

def paint_refinery(size='large', style='petro', seed=202):
    tank_r = TANK_SAND if style == 'gulf' else TANK_SILVER
    ctrl_r = BUFF if style == 'gulf' else BRICK_SOOT
    accent_r = PIPE_BLUE if style != 'gulf' else SAFETY_RED

    if size == 'large':
        b = IndustrialPlant(f'modern-ind-refinery-large-{style}', 27, 14, 464, seed=seed)
        c, W, base = b.c, b.c.w, b.base
        industrial_yard_pad(c, 10, base - 116, W - 10, base, r=YARD_CONC,
                            hazard_zones=((86, base - 30, 140, base - 6),), seed=seed)

        fx = W - 36
        flare_foot = base - 54
        flare_top = flare_foot - 362
        ground_shadow_ellipse(c, fx + 8, flare_foot + 4, 16, 8, 0.56)
        truss_v(c, fx, flare_top + 18, flare_foot, hw_top=4, hw_bot=13, r=IRON)
        pipe_v(c, fx - 2, flare_top, flare_foot, d=4, r=STEEL_DARK, flanges=18)
        c.rect(fx - 4, flare_top - 3, 9, 4, IRON[2])
        catwalk(b, fx - 14, fx + 15, flare_top + 130, r=IRON, lamp=True)
        b.overlays.append(['flare', fx - 7, flare_top - 26])
        b.flares.append((fx, flare_top - 8))
        b.smoke.append([fx + 2, flare_top - 24, 'stack'])
        b.beacons.append((fx, flare_top + 60))

        sx_col = 374
        cylinder(c, sx_col, base - 66, 13, 152, STEEL_SHEET, rings=(base - 180, base - 130),
                 cap=False, seam_step=12, rust=0.28, seed=seed + 7)
        dome_cap(c, sx_col, base - 218, 13, 10, STEEL_SHEET)
        curved_catwalk(b, sx_col, base - 188, 17, r=IRON, lamp=True)
        curved_catwalk(b, sx_col, base - 138, 17, r=IRON, lamp=False)
        pipe_h(c, sx_col + 10, base - 196, fx - (sx_col + 10), d=5, r=TANK_SILVER, flanges=14)
        b.smoke.append([sx_col, base - 230, 'vent'])

        tx = 304
        cylinder(c, tx, base - 66, 52, 106, tank_r, rings=(base - 150, base - 108), cap=True,
                 seam_step=14, rust=0.22, spiral_stair=True, rail_top=True, seed=seed + 3)
        board_concrete(c, tx - 58, base - 54, 116, 16, CONC_RAW, lift_h=8, seed=seed + 4)
        c.rect(tx - 59, base - 56, 118, 3, CONC_RAW[0])

        s0, s1 = 22, 204
        cracker_foot = base - 56
        for sx in (s0, 84, 138, s1):
            c.rect(sx, cracker_foot - 266, 4, 266, IRON[5])
        c1x = 70
        cylinder(c, c1x, cracker_foot, 21, 256, tank_r, rings=(cracker_foot - 220, cracker_foot - 156, cracker_foot - 96),
                 cap=False, seam_step=14, rust=0.24, seed=seed + 10)
        dome_cap(c, c1x, cracker_foot - 256, 21, 15, tank_r)
        pipe_v(c, c1x - 2, cracker_foot - 284, cracker_foot - 268, d=4, r=IRON, flanges=0)
        b.beacons.append((c1x, cracker_foot - 286))
        b.overlays.append(['beacon', c1x - 3, cracker_foot - 290])

        c2x = 162
        cylinder(c, c2x, cracker_foot, 15, 116, STEEL_SHEET, cap=False, seam_step=12, rust=0.34, seed=seed + 11)
        cylinder(c, c2x, cracker_foot - 116, 25, 104, tank_r, rings=(cracker_foot - 200, cracker_foot - 156), cap=False,
                 seam_step=12, rust=0.26, seed=seed + 12)
        dome_cap(c, c2x, cracker_foot - 220, 25, 18, tank_r)
        smokestack(b, c2x, cracker_foot - 236, height=44, r=STEEL_DARK, style='concrete', top_w=4.0, beacon=False)
        pipe_v(c, c1x + 20, cracker_foot - 268, cracker_foot - 236, d=7, r=TANK_SILVER, flanges=14)
        pipe_h(c, c1x + 20, cracker_foot - 268, (c2x - 16) - (c1x + 20), d=7, r=TANK_SILVER, flanges=18)
        pipe_v(c, c2x - 22, cracker_foot - 268, cracker_foot - 224, d=7, r=TANK_SILVER, flanges=14)

        for sx, col_i in ((s0, 2), (112, 3), (s1, 4)):
            c.rect(sx, cracker_foot - 266, 5, 266, IRON[col_i])
            c.rect(sx, cracker_foot - 266, 2, 266, IRON[max(0, col_i - 2)])
        deck_ys = [cracker_foot - 244, cracker_foot - 196, cracker_foot - 148, cracker_foot - 100, cracker_foot - 52]
        for idx, dy in enumerate(deck_ys):
            if idx == 0:
                truss_h(c, s0, dy + 2, s1 - s0 + 5, h=8, r=IRON)
            catwalk(b, s0 - 3, s1 + 8, dy, r=IRON, lamp=(idx % 2 == 0))
            if idx < len(deck_ys) - 1:
                y_lo, y_hi = deck_ys[idx + 1], dy
                stair_flight(c, s0 + 6 if idx % 2 == 0 else s0 + 36, y_lo - 2,
                             s0 + 36 if idx % 2 == 0 else s0 + 6, y_hi + 4, r=IRON)

        pipe_rack(c, 198, fx - 10, base - 64, base - 16,
                  pipes=((0, 6, TANK_SILVER), (8, 5, PIPE_OCHRE), (15, 4, PIPE_BLUE)), spacing=42)

        ctrl_foot = base - 10
        cx0, cx1 = 16, 144
        cy = ctrl_foot - 70
        ground_shadow_rect(c, cx0 + 8, ctrl_foot, cx1 - cx0 + 4, 8, 0.56)
        flat_industrial_deck(b, cx0, cx1, cy, depth=46, membrane=ROOF_TAR, coping=CONCRETE,
                             skylights=1, fans=1, turbines=1, pipes=True, seed=seed + 19)
        soot_brick(c, cx0, cy, cx1 - cx0, 70, ctrl_r, soot_top=0.18, seed=seed + 20)
        c.rect(cx0 + 8, cy + 8, cx1 - cx0 - 16, 15, TURQ_GLASS[3])
        c.rect(cx0 + 7, cy + 7, cx1 - cx0 - 14, 1, CONCRETE[0])
        c.rect(cx0 + 7, cy + 23, cx1 - cx0 - 14, 2, CONCRETE[2])
        for mx in range(cx0 + 18, cx1 - 12, 12):
            c.rect(mx, cy + 8, 1, 15, IRON[5])
        b.panes.append((cx0 + 9, cy + 9, cx1 - cx0 - 18, 13, 'warm', True))
        roll_door(b, cx0 + 98, ctrl_foot, w=30, h=42, open_frac=0.35, number=4)
        _monumental_door(b, cx0 + 36, ctrl_foot, w=30, h=42, frame_r=CONCRETE, door_r=IRON)

        horton_sphere(c, 224, base - 46, 22, r=TANK_WHITE, accent=accent_r)
        horton_sphere(c, 278, base - 44, 20, r=TANK_WHITE, accent=accent_r)
        bullet_tank(c, 326, base - 26, 66, R=10, r=TANK_WHITE, accent=SAFETY_RED)
        apply_industrial_finish(b)
        return b

    if size == 'medium':
        b = IndustrialPlant(f'modern-ind-refinery-medium-{style}', 21, 12, 364, seed=seed)
        c, W, base = b.c, b.c.w, b.base
        industrial_yard_pad(c, 10, base - 96, W - 10, base, r=YARD_CONC, seed=seed)
        fx = W - 28
        flare_foot = base - 42
        flare_top = flare_foot - 284
        truss_v(c, fx, flare_top + 14, flare_foot, hw_top=3, hw_bot=10, r=IRON)
        pipe_v(c, fx - 1, flare_top, flare_foot, d=3, r=STEEL_DARK, flanges=16)
        b.overlays.append(['flare', fx - 7, flare_top - 24])
        b.flares.append((fx, flare_top - 6))
        b.smoke.append([fx + 1, flare_top - 22, 'stack'])

        cylinder(c, 234, base - 58, 42, 82, tank_r, rings=(base - 118,), cap=True,
                 seam_step=12, rust=0.18, spiral_stair=True, rail_top=True, seed=seed + 2)
        c1x = 96
        cylinder(c, c1x, base - 54, 18, 214, tank_r, rings=(base - 210, base - 150, base - 98),
                 cap=False, seam_step=14, rust=0.2, seed=seed + 5)
        dome_cap(c, c1x, base - 268, 18, 12, tank_r)
        for sx in (62, 126):
            c.rect(sx, base - 256, 4, 204, IRON[3]); c.rect(sx, base - 256, 1, 204, IRON[1])
        for dy in (base - 236, base - 186, base - 136, base - 88):
            catwalk(b, 59, 132, dy, r=IRON, lamp=True)
        stair_flight(c, 66, base - 138, 94, base - 182, r=IRON)
        stair_flight(c, 94, base - 188, 66, base - 232, r=IRON)

        pipe_rack(c, 132, fx - 8, base - 56, base - 14, spacing=38)
        ctrl_foot = base - 10
        flat_industrial_deck(b, 16, 118, ctrl_foot - 66, depth=42, membrane=ROOF_TAR, coping=LIMESTONE,
                             skylights=0, fans=1, turbines=1, pipes=False, seed=seed + 7)
        if style == 'gulf':
            board_concrete(c, 16, ctrl_foot - 66, 102, 66, BUFF, lift_h=10, seed=seed + 8)
        else:
            soot_brick(c, 16, ctrl_foot - 66, 102, 66, BRICK_SOOT, soot_top=0.18, seed=seed + 8)
        c.rect(24, ctrl_foot - 58, 86, 14, TURQ_GLASS[3])
        b.panes.append((25, ctrl_foot - 57, 84, 12, 'warm', True))
        _monumental_door(b, 48, ctrl_foot, w=28, h=42, frame_r=LIMESTONE, door_r=IRON)
        horton_sphere(c, 180, base - 44, 20, r=TANK_WHITE, accent=accent_r)
        bullet_tank(c, 228, base - 24, 60, R=9, r=TANK_WHITE, accent=PIPE_BLUE)
        apply_industrial_finish(b)
        return b

    b = IndustrialPlant(f'modern-ind-refinery-small-{style}', 15, 10, 238, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    industrial_yard_pad(c, 10, base - 82, W - 10, base, r=YARD_CONC, seed=seed)
    cylinder(c, 178, base - 48, 46, 86, tank_r, rings=(base - 114, base - 80), cap=True,
             seam_step=12, rust=0.25, spiral_stair=True, rail_top=True, seed=seed + 1)
    pipe_rack(c, 96, 174, base - 50, base - 12, pipes=((0, 5, TANK_SILVER), (7, 4, PIPE_OCHRE)), spacing=34)
    ctrl_foot = base - 10
    flat_industrial_deck(b, 16, 104, ctrl_foot - 62, depth=38, membrane=ROOF_TAR, coping=CONCRETE,
                         skylights=0, fans=1, turbines=1, pipes=False, seed=seed + 2)
    soot_brick(c, 16, ctrl_foot - 62, 88, 62, BRICK_SOOT, soot_top=0.2, seed=seed + 3)
    roll_door(b, 60, ctrl_foot, w=32, h=42, open_frac=0.4, number=1)
    bullet_tank(c, 128, base - 22, 58, R=8, r=TANK_WHITE, accent=SAFETY_RED)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 3. Integrated Steelworks

def paint_steelworks(size='large', style='ruhr', seed=303):
    if size == 'medium':
        b = IndustrialPlant(f'modern-ind-steelworks-medium-{style}', 21, 12, 372, seed=seed)
        c, W, base = b.c, b.c.w, b.base
        industrial_yard_pad(c, 10, base - 98, W - 10, base, r=YARD_CONC, rail_y=base - 18, seed=seed)
        stove_foot = base - 56
        for si, sx in enumerate((126, 164)):
            cylinder(c, sx, stove_foot, 17, 146, IRON_WARM, rings=(stove_foot - 112, stove_foot - 64),
                     cap=False, seam_step=12, rust=0.40, seed=seed + si * 7)
            dome_cap(c, sx, stove_foot - 146, 17, 14, IRON_WARM, ribs=True)
        pipe_h(c, 68, stove_foot - 154, 104, d=9, r=RUST_STAIN, flanges=16)
        blast_furnace_tower(b, 68, stove_foot + 8, h=220, body_r=IRON_WARM, frame_r=IRON, seed=seed + 5)

        mill_foot = base - 24
        mx0, mx1 = 176, W - 14
        mw, mh = mx1 - mx0, 114
        my = mill_foot - mh
        ground_shadow_rect(c, mx0 + 8, mill_foot, mw + 4, 11, 0.56)
        smokestack(b, W - 38, my - 30, height=166, r=STEEL_DARK, style='concrete', top_w=5.5, beacon=True)
        pitched_industrial_roof(b, mx0, mx1, my, slope_h=58, roof_r=ROOF_SLATE, style='steel',
                                monitor=True, furnace=True, skylights=0, vents=2, seed=seed + 9)
        corrugated_sheet(c, mx0, my, mw, mh, STEEL_SHEET, pitch=4, panel_h=22, rust=0.42, seed=seed + 10)
        for bi in range(4):
            px = mx0 + round(mw * bi / 3) - 2
            c.rect(px, my, 4, mh, IRON[4]); c.rect(px, my, 1, mh, IRON[1])
        for bi in range(3):
            wx = mx0 + round(mw * bi / 3) + 8
            ww = round(mw / 3) - 16
            arched_cathedral_window(b, wx, my + 10, ww, 34, frame=IRON, trim=STEEL_DARK,
                                    mullions=3, transoms=2, arch=False, furnace=(bi == 1), seed=seed + bi)
        roll_door(b, mx0 + 48, mill_foot, w=38, h=48, open_frac=0.88, furnace=True)
        roll_door(b, mx0 + 124, mill_foot, w=34, h=44, open_frac=0.35, number=2)
        rail_crossing(c, mx0 + 124, base - 18, w=46)
        rail_ore_car(c, 92, base - 16, w=42, cargo='ore', seed=seed + 22)
        apply_industrial_finish(b)
        return b

    b = IndustrialPlant(f'modern-ind-steelworks-large-{style}', 27, 14, 444, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    industrial_yard_pad(c, 10, base - 114, W - 10, base, r=YARD_CONC,
                        rail_y=base - 18,
                        hazard_zones=((272, base - 30, 336, base - 6),), seed=seed)

    stove_foot = base - 64
    stove_xs = (148, 188, 228)
    for si, sx in enumerate(stove_xs):
        cylinder(c, sx, stove_foot, 18, 164, IRON_WARM, rings=(stove_foot - 130, stove_foot - 86, stove_foot - 44),
                 cap=False, seam_step=12, rust=0.40, seed=seed + si * 7)
        dome_cap(c, sx, stove_foot - 164, 18, 16, IRON_WARM, ribs=True)
    catwalk(b, stove_xs[0] - 18, stove_xs[-1] + 20, stove_foot - 160, r=IRON, lamp=True)
    pipe_h(c, 86, stove_foot - 176, stove_xs[-1] - 86, d=10, r=RUST_STAIN, flanges=18)
    pipe_v(c, 86, stove_foot - 176, stove_foot - 52, d=10, r=RUST_STAIN, flanges=16)

    board_concrete(c, 14, base - 68, 44, 42, CONC_RAW, lift_h=10, seed=seed + 1)
    conveyor_bridge(c, 22, base - 68, 78, stove_foot - 216, h=12, r=IRON_WARM, roof_r=ROOF_RUST,
                    supports=True, foot_y=base - 26, trestle_fracs=(0.45,))
    blast_furnace_tower(b, 86, stove_foot + 10, h=256, body_r=IRON_WARM, frame_r=IRON, seed=seed + 5)

    mill_foot = base - 24
    mx0, mx1 = 236, W - 14
    mw, mh = mx1 - mx0, 128
    my = mill_foot - mh
    ground_shadow_rect(c, mx0 + 8, mill_foot, mw + 4, 12, 0.56)

    smokestack(b, W - 46, my - 38, height=192, r=STEEL_DARK, style='concrete', top_w=6.5, beacon=True)
    pitched_industrial_roof(b, mx0, mx1, my, slope_h=66, roof_r=ROOF_SLATE, style='steel',
                            monitor=True, furnace=True, skylights=0, vents=3, seed=seed + 9)
    corrugated_sheet(c, mx0, my, mw, mh, STEEL_SHEET, pitch=4, panel_h=24, rust=0.42, seed=seed + 10)
    bays = 4
    for bi in range(bays + 1):
        px = mx0 + round(mw * bi / bays) - 2
        c.rect(px, my, 5, mh, IRON[4]); c.rect(px, my, 2, mh, IRON[1])
    c.rect(mx0, my + 56, mw, 4, IRON[4]); c.rect(mx0, my + 56, mw, 1, IRON[1])
    for bi in range(bays):
        wx = mx0 + round(mw * bi / bays) + 8
        ww = round(mw / bays) - 16
        arched_cathedral_window(b, wx, my + 12, ww, 38, frame=IRON, trim=STEEL_DARK,
                                mullions=3, transoms=2, arch=False, furnace=(bi in (1, 2)),
                                glass=TURQ_GLASS, seed=seed + bi * 13)
    roll_door(b, mx0 + 58, mill_foot, w=44, h=52, open_frac=0.88, furnace=True)
    roll_door(b, mx0 + 146, mill_foot, w=36, h=46, open_frac=0.35, number=3)
    pipe_h(c, 114, base - 56, mx0 - 110, d=7, r=IRON, flanges=22)

    rail_crossing(c, mx0 + 146, base - 18, w=48)
    rail_ore_car(c, 154, base - 16, w=46, cargo='ore', seed=seed + 22)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 4. Town Gasworks

def paint_gasworks(size='large', style='victorian', seed=404):
    bell_r = GASHOLDER_RED if style == 'victorian' else GASHOLDER_SLATE if style == 'ruhr' else GASHOLDER_TEAL
    iron_r = IRON_BLUE if style == 'victorian' else IRON

    if size == 'large':
        b = IndustrialPlant(f'modern-ind-gasworks-large-{style}', 26, 14, 428, seed=seed)
        c, W, base = b.c, b.c.w, b.base
        industrial_yard_pad(c, 10, base - 114, W - 10, base, r=YARD_CONC, rail_y=base - 18, seed=seed)

        smokestack(b, 214, base - 46, height=306, r=BRICK_SOOT, style='victorian', top_w=7.0, beacon=False)
        fm.rustication(c, 202, base - 76, 25, 32, LIMESTONE)
        gasholder_assembly(b, 336, base - 54, rx=82, h=238, bell_r=bell_r, iron_r=iron_r,
                           lifts=3, brick_tank=True, seed=seed + 30)

        for px in (224, 244):
            cylinder(c, px, base - 38, 9, 82, iron_r, rings=(base - 96, base - 68), cap=True,
                     seam_step=12, rust=0.3, seed=seed + px)
        pipe_h(c, 206, base - 114, 74, d=8, r=iron_r, flanges=14)
        pipe_h(c, 206, base - 94, 74, d=6, r=GASHOLDER_RED, flanges=14)

        ret_foot = base - 24
        rx0, rx1 = 16, 212
        rw, rh = rx1 - rx0, 134
        ry = ret_foot - rh
        ground_shadow_rect(c, rx0 + 8, ret_foot, rw + 4, 10, 0.56)
        pitched_industrial_roof(b, rx0, rx1, ry, slope_h=66, roof_r=ROOF_SLATE, style='slate',
                                monitor=True, furnace=True, skylights=0, vents=3, seed=seed + 2)
        soot_brick(c, rx0, ry, rw, rh, BRICK, soot_top=0.28, seed=seed + 3)
        fm.rustication(c, rx0 - 2, ret_foot - 16, rw + 4, 16, LIMESTONE)
        c.rect(rx0 - 2, ry + 64, rw + 4, 4, LIMESTONE[2]); c.rect(rx0 - 2, ry + 64, rw + 4, 1, LIMESTONE[0])
        for bx in (rx0, rx0 + 64, rx0 + 130, rx1 - 6):
            soot_brick(c, bx, ry + 2, 6, rh - 2, BRICK_SOOT, soot_top=0.32, seed=seed + bx)
            c.rect(bx, ry + 2, 1, rh - 2, BRICK[1])
            c.rect(bx - 1, ry + 62, 8, 3, LIMESTONE[1])

        for wi in range(3):
            arched_cathedral_window(b, rx0 + 14 + wi * 64, ry + 10, 40, 46, frame=IRON, trim=LIMESTONE,
                                    mullions=3, transoms=3, arch=True, glass=TURQ_GLASS, seed=seed + wi * 5)
        arched_cathedral_window(b, rx0 + 16, ret_foot - 56, 36, 38, frame=IRON, trim=LIMESTONE,
                                mullions=2, transoms=2, arch=True, furnace=True, seed=seed + 19)
        _monumental_door(b, rx0 + 99, ret_foot, w=38, h=46, frame_r=LIMESTONE, door_r=OAK)
        arched_cathedral_window(b, rx0 + 144, ret_foot - 56, 36, 38, frame=IRON, trim=LIMESTONE,
                                mullions=2, transoms=2, arch=True, furnace=True, seed=seed + 20)

        rail_crossing(c, rx0 + 99, base - 18, w=50)
        rail_ore_car(c, 28, base - 16, w=44, cargo='coal', seed=seed + 44)
        apply_industrial_finish(b)
        return b

    if size == 'medium':
        b = IndustrialPlant(f'modern-ind-gasworks-medium-{style}', 21, 12, 344, seed=seed)
        c, W, base = b.c, b.c.w, b.base
        industrial_yard_pad(c, 10, base - 94, W - 10, base, r=YARD_CONC, seed=seed)
        smokestack(b, 160, base - 38, height=238, r=BRICK_SOOT, style='victorian', top_w=5.5, beacon=False)
        gasholder_assembly(b, 260, base - 46, rx=66, h=196, bell_r=bell_r, iron_r=iron_r,
                           lifts=2, brick_tank=True, seed=seed + 10)
        ret_foot = base - 16
        rx0, rx1 = 16, 156
        ry, rh = ret_foot - 104, 104
        ground_shadow_rect(c, rx0 + 6, ret_foot, rx1 - rx0 + 4, 9, 0.56)
        pitched_industrial_roof(b, rx0, rx1, ry, slope_h=56, roof_r=ROOF_SLATE, style='slate',
                                monitor=True, furnace=True, skylights=0, vents=2, seed=seed + 2)
        soot_brick(c, rx0, ry, rx1 - rx0, rh, BRICK_SOOT, soot_top=0.30, seed=seed + 3)
        for wi in range(2):
            arched_cathedral_window(b, rx0 + 14 + wi * 62, ry + 10, 44, 38, frame=IRON, trim=LIMESTONE,
                                    mullions=3, transoms=2, arch=True, seed=seed + wi)
        _monumental_door(b, (rx0 + rx1) // 2, ret_foot, w=34, h=42, frame_r=LIMESTONE, door_r=IRON)
        pipe_h(c, rx1 - 2, base - 76, 48, d=7, r=iron_r, flanges=12)
        apply_industrial_finish(b)
        return b

    b = IndustrialPlant(f'modern-ind-gasworks-small-{style}', 15, 10, 264, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    industrial_yard_pad(c, 10, base - 78, W - 10, base, r=YARD_CONC, seed=seed)
    gasholder_assembly(b, 174, base - 38, rx=52, h=148, bell_r=bell_r, iron_r=iron_r,
                       lifts=2, brick_tank=True, seed=seed + 11)
    ret_foot = base - 14
    rx0, rx1 = 16, 98
    ry, rh = ret_foot - 74, 74
    ground_shadow_rect(c, rx0 + 6, ret_foot, rx1 - rx0 + 4, 8, 0.56)
    pitched_industrial_roof(b, rx0, rx1, ry, slope_h=44, roof_r=ROOF_SLATE, style='slate',
                            monitor=False, skylights=0, vents=0, seed=seed + 1)
    soot_brick(c, rx0, ry, rx1 - rx0, rh, BRICK, soot_top=0.22, seed=seed + 2)
    arched_cathedral_window(b, 24, ry + 8, 22, 22, frame=IRON, trim=LIMESTONE, mullions=2, transoms=1, arch=True)
    arched_cathedral_window(b, 62, ry + 8, 22, 22, frame=IRON, trim=LIMESTONE, mullions=2, transoms=1, arch=True)
    _monumental_door(b, 57, ret_foot, w=28, h=42, frame_r=LIMESTONE, door_r=OAK)
    pipe_h(c, 96, base - 58, 30, d=6, r=iron_r, flanges=10)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 5. Cement Works

def paint_cement_works(size='large', style='postwar', seed=505):
    if size == 'medium':
        b = IndustrialPlant(f'modern-ind-cement-medium-{style}', 21, 12, 368, seed=seed)
        c, W, base = b.c, b.c.w, b.base
        industrial_yard_pad(c, 10, base - 98, W - 10, base, r=YARD_CONC, rail_y=base - 18, seed=seed)
        smokestack(b, W - 34, base - 82, height=224, r=CONC_DUST, style='concrete', top_w=5.5, beacon=True)
        px0, pw = 244, 62
        py = base - 236
        cyclone_preheater(b, px0, py, pw, 192, levels=4, conc_r=CONC_DUST, steel_r=STEEL_DARK, seed=seed + 20)

        silo_foot = base - 24
        sx0, silo_rx, silo_step, base_h = 18, 15, 26, 54
        board_concrete(c, sx0 - 4, silo_foot - base_h, 4 * silo_step + 12, base_h, CONC_RAW, lift_h=10, seed=seed + 1)
        for si in range(4):
            scx = sx0 + 15 + si * silo_step
            cylinder(c, scx, silo_foot - base_h + 2, silo_rx, 124, CONC_DUST,
                     rings=(silo_foot - base_h - 82, silo_foot - base_h - 38), cap=True,
                     seam_step=16, rust=0.14, shadow=False, seed=seed + si * 5)
            if si > 0:
                op.cast(c, scx - silo_rx - 2, silo_foot - base_h - 118, 3, 120, 0.62)
        hx0, hx1 = sx0 + 4, sx0 + 3 * silo_step + 26
        hy = silo_foot - base_h - 146
        flat_industrial_deck(b, hx0, hx1, hy, depth=30, membrane=ROOF_TAR, coping=CONC_DUST,
                             skylights=1, fans=1, turbines=1, pipes=False, seed=seed + 11)
        board_concrete(c, hx0, hy, hx1 - hx0, 22, CONC_DUST, lift_h=8, seed=seed + 10)
        for ti in range(2):
            roll_door(b, sx0 + 30 + ti * 52, silo_foot, w=30, h=42, open_frac=(0.7 if ti == 0 else 0.3), number=ti + 1)
        conveyor_bridge(c, hx1 - 4, hy + 8, px0 + 4, py + 18, h=10, r=STEEL_SHEET, roof_r=ROOF_SLATE,
                        supports=True, foot_y=base - 24, trestle_fracs=(0.48,))
        kiln_foot = base - 24
        board_concrete(c, 138, kiln_foot - 68, 36, 68, CONC_RAW, lift_h=10, seed=seed + 30)
        bcx, bcy = 156, kiln_foot - 44
        for dy in range(-9, 10):
            for dx in range(-9, 10):
                d = math.hypot(dx, dy)
                if 7.0 <= d <= 9.0:
                    c.p(bcx + dx, bcy + dy, IRON[2 if dx < 0 else 5])
                elif d < 7.0:
                    c.p(bcx + dx, bcy + dy, FURNACE[0 if d < 2.5 else 1 if d < 4.5 else 3])
        b.furnaces.append((bcx - 5, bcy - 5, 10, 10))
        rotary_kiln(b, 168, kiln_foot - 44, 246, kiln_foot - 64, R=11, r=STEEL_DARK, foot_y=kiln_foot)
        rail_crossing(c, sx0 + 82, base - 18, w=46)
        rail_ore_car(c, 172, base - 16, w=42, cargo='limestone', seed=seed + 50)
        apply_industrial_finish(b)
        return b

    b = IndustrialPlant(f'modern-ind-cement-large-{style}', 27, 14, 444, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    industrial_yard_pad(c, 10, base - 114, W - 10, base, r=YARD_CONC,
                        rail_y=base - 18,
                        hazard_zones=((30, base - 30, 198, base - 6),), seed=seed)

    smokestack(b, W - 36, base - 104, height=264, r=CONC_DUST, style='concrete', top_w=6.5, beacon=True)
    px0, pw = 318, 76
    py = base - 306
    cyclone_preheater(b, px0, py, pw, 256, levels=5, conc_r=CONC_DUST, steel_r=STEEL_DARK, seed=seed + 20)

    silo_foot = base - 24
    sx0, silo_rx, silo_step, base_h = 18, 16, 28, 56
    ground_shadow_rect(c, sx0 + 4, silo_foot, 6 * silo_step + 14, 10, 0.56)
    board_concrete(c, sx0 - 4, silo_foot - base_h, 6 * silo_step + 12, base_h, CONC_RAW, lift_h=10, seed=seed + 1)
    for si in range(6):
        scx = sx0 + 16 + si * silo_step
        cylinder(c, scx, silo_foot - base_h + 2, silo_rx, 146, CONC_DUST,
                 rings=(silo_foot - base_h - 96, silo_foot - base_h - 46), cap=True,
                 seam_step=16, rust=0.14, shadow=False, seed=seed + si * 5)
        if si > 0:
            op.cast(c, scx - silo_rx - 2, silo_foot - base_h - 140, 3, 142, 0.62)

    hx0, hx1 = sx0 + 4, sx0 + 5 * silo_step + 28
    hy = silo_foot - base_h - 170
    flat_industrial_deck(b, hx0, hx1, hy, depth=36, membrane=ROOF_TAR, coping=CONC_DUST,
                         skylights=2, fans=1, turbines=2, pipes=True, seed=seed + 11)
    board_concrete(c, hx0, hy, hx1 - hx0, 24, CONC_DUST, lift_h=8, seed=seed + 10)
    for gx in range(hx0 + 10, hx1 - 14, 16):
        c.rect(gx, hy + 6, 11, 10, TURQ_GLASS[3]); c.rect(gx + 5, hy + 6, 1, 10, IRON[5])
        b.panes.append((gx + 1, hy + 7, 9, 8, 'warm', True))
    for ti in range(3):
        roll_door(b, sx0 + 30 + ti * 54, silo_foot, w=32, h=44, open_frac=(0.8 if ti == 1 else 0.3), number=ti + 1)
    b.door_x = sx0 + 84

    conveyor_bridge(c, hx1 - 4, hy + 8, px0 + 4, py + 22, h=11, r=STEEL_SHEET, roof_r=ROOF_SLATE,
                    supports=True, foot_y=base - 24, trestle_fracs=(0.48,))

    kiln_foot = base - 24
    flat_industrial_deck(b, 198, 240, kiln_foot - 74, depth=28, membrane=ROOF_TAR, coping=CONC_RAW,
                         skylights=0, fans=0, turbines=1, pipes=False, seed=seed + 29)
    board_concrete(c, 198, kiln_foot - 74, 42, 74, CONC_RAW, lift_h=10, seed=seed + 30)
    bcx, bcy = 219, kiln_foot - 48
    for dy in range(-11, 12):
        for dx in range(-11, 12):
            d = math.hypot(dx, dy)
            if 8.5 <= d <= 11.0:
                c.p(bcx + dx, bcy + dy, IRON[2 if dx < 0 else 5])
            elif d < 8.5:
                c.p(bcx + dx, bcy + dy, FURNACE[0 if d < 3.0 else 1 if d < 5.5 else 3 if d < 7.2 else 5])
    pipe_v(c, bcx - 1, kiln_foot - 74, bcy - 10, d=3, r=PIPE_OCHRE, flanges=8)
    b.furnaces.append((bcx - 6, bcy - 6, 12, 12))
    rotary_kiln(b, 232, kiln_foot - 48, 322, kiln_foot - 72, R=13, r=STEEL_DARK, foot_y=kiln_foot)

    sh_x0, sh_x1 = px0 + pw - 2, W - 14
    pitched_industrial_roof(b, sh_x0, sh_x1, base - 94, slope_h=34, roof_r=ROOF_SLATE, style='steel',
                            monitor=False, vents=0, seed=seed + 34)
    corrugated_sheet(c, sh_x0, base - 94, sh_x1 - sh_x0, 70, STEEL_SHEET, pitch=4, rust=0.25, seed=seed + 35)
    pipe_h(c, px0 + pw - 4, base - 134, (W - 36) - (px0 + pw - 4), d=9, r=STEEL_SHEET, flanges=16)

    rail_crossing(c, sx0 + 84, base - 18, w=54)
    rail_ore_car(c, 224, base - 16, w=46, cargo='limestone', seed=seed + 50)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 6. Railway Goods Shed & Brick Freight Warehouses

def _sliding_freight_door(b, cx, base, w=34, h=44, open_frac=0.35):
    c = b.c
    x, y = cx - w // 2, base - h
    # Stone relieving arch & dressed quoins
    c.rect(x - 4, y - 4, w + 8, h + 4, LIMESTONE[3])
    c.rect(x - 4, y - 4, w + 8, 2, LIMESTONE[1])
    c.rect(x - 1, y - 1, w + 2, h + 1, INK[6])
    # Dark interior bay with stacked sacks/crates
    c.rect(x, y, w, h, IRON[6])
    c.rect(x + 3, base - 11, 11, 11, OAK[4]); c.rect(x + 3, base - 11, 11, 1, OAK[2])
    c.rect(x + 15, base - 8, 10, 8, BUFF[3])
    # Iron overhead sliding track & half-drawn timber door
    c.rect(x - 4, y - 1, w + 12, 3, IRON[4]); c.rect(x - 4, y - 1, w + 12, 1, IRON[2])
    door_w = round(w * (1.0 - open_frac))
    dx = x + w - door_w
    c.rect(dx, y + 2, door_w, h - 2, OAK[3])
    c.rect(dx, y + 2, 2, h - 2, OAK[1]); c.rect(dx + door_w - 1, y + 2, 1, h - 2, OAK[5])
    for px in range(dx + 4, dx + door_w - 1, 4):
        c.rect(px, y + 2, 1, h - 2, OAK[4])
    c.rect(dx, y + h // 2 - 1, door_w, 2, IRON[4])
    if open_frac > 0.15:
        b.panes.append((x + 2, y + 4, max(4, dx - x - 3), h - 10, 'warm', True))


def paint_freight_depot(size='medium', style='victorian', seed=606):
    if size == 'small':
        b = IndustrialPlant(f'modern-ind-freight-small-{style}', 15, 10, 260, seed=seed)
        c, W, base = b.c, b.c.w, b.base
        industrial_yard_pad(c, 10, base - 76, W - 10, base, r=YARD_CONC, rail_y=base - 15, seed=seed)
        hall_foot = base - 24
        hx0, hx1 = 22, W - 22
        hw, hh = hx1 - hx0, 84
        hy = hall_foot - hh
        ground_shadow_rect(c, hx0 + 6, hall_foot, hw + 6, 10, 0.56)
        pitched_industrial_roof(b, hx0, hx1, hy, slope_h=56, roof_r=ROOF_SLATE, style='slate',
                                monitor=True, furnace=False, skylights=0, vents=2, seed=seed + 2)
        soot_brick(c, hx0, hy, hw, hh, BRICK, soot_top=0.26, seed=seed + 3)
        # Raised stone freight platform & timber rubbing bumper
        c.rect(hx0 - 4, hall_foot - 5, hw + 8, 7, LIMESTONE[2])
        c.rect(hx0 - 4, hall_foot - 5, hw + 8, 2, LIMESTONE[0])
        c.rect(hx0 - 4, hall_foot + 1, hw + 8, 2, OAK[4])
        # Brick pilasters dividing 3 loading bays
        for px in (hx0 + 4, hx0 + 74, hx1 - 78, hx1 - 10):
            c.rect(px, hy + 4, 6, hh - 9, BRICK_SOOT[3]); c.rect(px, hy + 4, 2, hh - 9, BRICK[1])
        # Projecting corrugated iron loading canopy over the freight doors
        can_y = hall_foot - 49
        op.cast(c, hx0 + 10, can_y + 10, hw - 20, 6, 0.55)
        for dy in range(10):
            c.rect(hx0 + 8, can_y + dy, hw - 16, 1, ROOF_SLATE[1 if dy < 2 else 2 if dy < 6 else 4])
        for rx in range(hx0 + 14, hx1 - 12, 8):
            c.rect(rx, can_y + 1, 1, 8, ROOF_SLATE[5])
        # Freight bays + central monumental entrance
        _sliding_freight_door(b, hx0 + 42, hall_foot - 4, w=32, h=40, open_frac=0.45)
        _sliding_freight_door(b, hx1 - 42, hall_foot - 4, w=32, h=40, open_frac=0.25)
        _monumental_door(b, W // 2, hall_foot - 4, w=32, h=42, frame_r=LIMESTONE, door_r=OAK)
        # Upper clerestory sack-loft windows & projecting iron jib-crane hoist
        for wx in (hx0 + 28, W // 2 - 14, hx1 - 56):
            arched_cathedral_window(b, wx, hy + 5, 28, 18, frame=IRON, trim=LIMESTONE,
                                    mullions=3, transoms=1, arch=True, seed=seed + wx)
        # Jib crane arm & hanging chain on right loft
        jx = hx1 - 34
        c.rect(jx, hy + 12, 22, 3, IRON[4]); c.rect(jx, hy + 12, 22, 1, IRON[1])
        for k in range(12):
            c.p(jx + k, hy + 24 - k, IRON[4])
        c.rect(jx + 19, hy + 15, 2, 16, IRON[5]); c.rect(jx + 18, hy + 30, 4, 4, IRON[3])
        rail_crossing(c, W // 2, base - 15, w=48)
        rail_ore_car(c, 18, base - 14, w=42, cargo='coal', seed=seed + 9)
        apply_industrial_finish(b)
        return b

    b = IndustrialPlant(f'modern-ind-freight-medium-{style}', 21, 12, 314, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    industrial_yard_pad(c, 10, base - 94, W - 10, base, r=YARD_CONC, rail_y=base - 17, seed=seed)
    hall_foot = base - 25
    hx0, hx1 = 20, W - 20
    hw, hh = hx1 - hx0, 114
    hy = hall_foot - hh
    ground_shadow_rect(c, hx0 + 8, hall_foot, hw + 6, 11, 0.56)
    pitched_industrial_roof(b, hx0, hx1, hy, slope_h=62, roof_r=ROOF_SLATE, style='slate',
                            monitor=False, furnace=False, skylights=0, vents=3, seed=seed + 4)
    soot_brick(c, hx0, hy, hw, hh, BRICK, soot_top=0.24, seed=seed + 5)
    # Stone string-course separating upper warehouse loft from ground loading bays
    c.rect(hx0 - 2, hy + 52, hw + 4, 4, LIMESTONE[2]); c.rect(hx0 - 2, hy + 52, hw + 4, 1, LIMESTONE[0])
    op.cast(c, hx0, hy + 56, hw, 4, 0.52)
    # Projecting central brick hoist gable rising cleanly into the slate slope
    gx0, gw = W // 2 - 30, 60
    gy = hy - 34
    soot_brick(c, gx0, gy, gw, hh + 34, BRICK_SOOT, soot_top=0.22, seed=seed + 7)
    for dy in range(24):
        hw_t = max(2, round((gw // 2 + 2) * (dy / 23.0)))
        c.rect(W // 2 - hw_t, gy - 24 + dy, hw_t * 2, 1, BRICK_SOOT[3 if dy < 10 else 4])
        c.rect(W // 2 - hw_t - 2, gy - 24 + dy, 3, 2, LIMESTONE[1])
        c.rect(W // 2 + hw_t - 1, gy - 24 + dy, 3, 2, LIMESTONE[4])
    cast_right(c, gx0 + gw, gy, 5, hh + 34, 0.52)
    # Hoist beam & hanging pulley hook projecting out of gable apex
    c.rect(W // 2 - 2, gy - 12, 4, 14, OAK[3]); c.rect(W // 2 - 1, gy - 12, 1, 14, OAK[1])
    c.rect(W // 2 - 1, gy + 2, 2, 16, IRON[4]); c.rect(W // 2 - 3, gy + 16, 6, 5, IRON[3])
    # Double arched loft shutter doors inside hoist tower
    c.rect(W // 2 - 14, gy + 22, 28, 34, LIMESTONE[2]); c.rect(W // 2 - 12, gy + 24, 24, 30, OAK[3])
    c.rect(W // 2 - 1, gy + 24, 2, 30, OAK[6])
    b.panes.append((W // 2 - 10, gy + 26, 20, 10, 'warm', True))
    # Upper-storey arched warehouse windows flanking the hoist tower
    for wx in (hx0 + 18, hx0 + 62, hx0 + 106, gx0 + gw + 14, gx0 + gw + 58, gx0 + gw + 102):
        if wx + 26 < hx1 - 8:
            arched_cathedral_window(b, wx, hy + 12, 26, 32, frame=IRON, trim=LIMESTONE,
                                    mullions=3, transoms=2, arch=True, seed=seed + wx)
    # Raised freight platform + iron loading canopy along flanking bays
    c.rect(hx0 - 4, hall_foot - 5, hw + 8, 7, LIMESTONE[2]); c.rect(hx0 - 4, hall_foot - 5, hw + 8, 2, LIMESTONE[0])
    c.rect(hx0 - 4, hall_foot + 1, hw + 8, 2, OAK[4])
    for cx0, cx1 in ((hx0 + 8, gx0 - 2), (gx0 + gw + 2, hx1 - 8)):
        can_y = hall_foot - 50
        op.cast(c, cx0, can_y + 10, cx1 - cx0, 5, 0.56)
        for dy in range(10):
            c.rect(cx0, can_y + dy, cx1 - cx0, 1, ROOF_SLATE[1 if dy < 2 else 2 if dy < 6 else 4])
    # Four recessed sliding timber freight bays + central monumental dispatch door
    _sliding_freight_door(b, hx0 + 40, hall_foot - 4, w=32, h=42, open_frac=0.45)
    _sliding_freight_door(b, hx0 + 96, hall_foot - 4, w=32, h=42, open_frac=0.20)
    _sliding_freight_door(b, gx0 + gw + 40, hall_foot - 4, w=32, h=42, open_frac=0.35)
    _sliding_freight_door(b, gx0 + gw + 96, hall_foot - 4, w=32, h=42, open_frac=0.50)
    _monumental_door(b, W // 2, hall_foot - 4, w=34, h=44, frame_r=LIMESTONE, door_r=OAK)
    rail_crossing(c, W // 2, base - 17, w=52)
    rail_boxcar(c, hx1 - 82, base - 15, w=62, r=OXBLOOD, seed=seed + 11)
    rail_ore_car(c, 22, base - 15, w=42, cargo='coal', seed=seed + 12)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 7. Concrete Grain Elevator Complexes

def paint_grain_elevator(size='large', style='prairie', seed=707):
    if size == 'medium':
        b = IndustrialPlant(f'modern-ind-grain-medium-{style}', 21, 12, 396, seed=seed)
        c, W, base = b.c, b.c.w, b.base
        industrial_yard_pad(c, 10, base - 96, W - 10, base, r=YARD_CONC, rail_y=base - 17, seed=seed)
        # Staggered rear row of 4 slip-formed concrete silos
        for i in range(4):
            sx = 74 + i * 44
            cylinder(c, sx, base - 64, 21, 158, CONC_RAW, rings=(0.30, 0.65), cap=True, seam_step=18, rust=0.0, seed=seed + i)
        # Front battery of 5 towering cream-concrete silos
        for i in range(5):
            sx = 54 + i * 44
            ground_shadow_ellipse(c, sx + 5, base - 34, 24, 10, 0.56)
            cylinder(c, sx, base - 38, 22, 166, CONC_DUST, rings=(0.25, 0.55, 0.85), cap=True, seam_step=16, rust=0.0, seed=seed + 20 + i)
            if i > 0:
                op.cast(c, sx - 22, base - 202, 3, 166, 0.58)
        # Overhead horizontal conveyor gallery spanning the silo tops
        gal_x0, gal_x1, gal_y, gal_h = 34, 250, base - 226, 26
        op.cast(c, gal_x0 + 4, gal_y + gal_h, gal_x1 - gal_x0, 5, 0.54)
        flat_industrial_deck(b, gal_x0, gal_x1, gal_y, depth=18, membrane=ROOF_TAR, coping=CONC_DUST,
                             skylights=0, fans=0, turbines=0, pipes=False, seed=seed + 30)
        corrugated_sheet(c, gal_x0, gal_y, gal_x1 - gal_x0, gal_h, CONC_DUST, pitch=5, rust=0.08, seed=seed + 31)
        for wx in range(gal_x0 + 12, gal_x1 - 18, 26):
            c.rect(wx, gal_y + 7, 16, 9, TURQ_GLASS[3]); c.rect(wx, gal_y + 7, 16, 1, IRON[4])
            b.panes.append((wx + 1, gal_y + 8, 14, 7, 'warm', True))
        # Central towering headhouse rising above the gallery
        hx0, hw, hh = 114, 58, 92
        hy = gal_y - hh + 4
        flat_industrial_deck(b, hx0, hx0 + hw, hy, depth=26, membrane=ROOF_TAR, coping=CONC_RAW,
                             skylights=0, fans=0, turbines=1, pipes=False, seed=seed + 33)
        board_concrete(c, hx0, hy, hw, hh, CONC_DUST, lift_h=12, seed=seed + 34)
        cast_right(c, hx0 + hw, hy, 5, hh, 0.50)
        for row_y in (hy + 14, hy + 44):
            arched_cathedral_window(b, hx0 + 10, row_y, hw - 20, 18, frame=IRON, trim=CONC_RAW,
                                    mullions=4, transoms=1, arch=False, glass=TURQ_GLASS, seed=seed + row_y)
        # Aviation beacon & dust-cyclone vent atop the headhouse
        c.rect(hx0 + hw // 2 - 1, hy - 34, 2, 12, IRON[4])
        c.rect(hx0 + hw // 2 - 2, hy - 36, 4, 3, SAFETY_RED[1])
        b.beacons.append((hx0 + hw // 2, hy - 35))
        b.smoke.append([hx0 + 14, hy - 22, 'vent'])
        # Right-hand brick weigh-office & rail-loading annex + inclined grain chute
        ax0, ax1 = 264, W - 18
        ann_foot = base - 24
        ann_h = 74
        ann_y = ann_foot - ann_h
        ground_shadow_rect(c, ax0 + 6, ann_foot, ax1 - ax0 + 4, 10, 0.56)
        flat_industrial_deck(b, ax0, ax1, ann_y, depth=38, membrane=ROOF_TAR, coping=LIMESTONE,
                             skylights=0, fans=0, turbines=0, pipes=False, seed=seed + 40)
        soot_brick(c, ax0, ann_y, ax1 - ax0, ann_h, BRICK, soot_top=0.14, seed=seed + 41, bond='stretcher')
        _monumental_door(b, (ax0 + ax1) // 2, ann_foot, w=32, h=42, frame_r=LIMESTONE, door_r=IRON)
        # Compact 1935 skylight on right half of annex roof + receiving hopper on left for the grain chute
        sx_sky, sy_sky, sw_sky, sh_sky = ax0 + 38, ann_y - 24, max(22, ax1 - ax0 - 48), 11
        op.cast(c, sx_sky + 2, sy_sky + 3, sw_sky, sh_sky + 2, 0.56)
        c.rect(sx_sky, sy_sky + sh_sky - 3, sw_sky, 4, IRON[4])
        for dy_ in range(sh_sky - 2):
            c.rect(sx_sky + 1, sy_sky + dy_, sw_sky - 2, 1, TURQ_GLASS[1 if dy_ < 3 else 2 if dy_ < 6 else 3])
        c.rect(sx_sky, sy_sky, sw_sky, 2, ALU[1])
        for mx in range(sx_sky + 5, sx_sky + sw_sky - 3, 6):
            c.rect(mx, sy_sky + 1, 1, sh_sky - 3, IRON[4])
        c.rect(sx_sky, sy_sky, 1, sh_sky, IRON[2]); c.rect(sx_sky + sw_sky - 1, sy_sky, 1, sh_sky, IRON[5])
        b.panes.append((sx_sky + 2, sy_sky + 2, sw_sky - 4, sh_sky - 5, 'warm', True))
        hx, hy_hop = ax0 + 18, ann_y - 18
        c.rect(hx - 6, hy_hop - 4, 14, 10, IRON[4])
        c.rect(hx - 6, hy_hop - 4, 14, 2, TANK_SILVER[1])
        c.rect(hx - 5, hy_hop - 2, 12, 6, TANK_SILVER[3])
        op.cast(c, hx - 5, hy_hop + 6, 14, 3, 0.56)
        conveyor_bridge(c, gal_x1 - 6, gal_y + 12, hx + 1, hy_hop - 2, h=8, r=TANK_SILVER, roof_r=ROOF_SLATE, supports=False)
        rail_crossing(c, (ax0 + ax1) // 2, base - 17, w=48)
        rail_boxcar(c, 36, base - 15, w=62, r=OXBLOOD, seed=seed + 45)
        rail_ore_car(c, 122, base - 15, w=44, cargo='limestone', seed=seed + 46)
        apply_industrial_finish(b)
        return b

    b = IndustrialPlant(f'modern-ind-grain-large-{style}', 27, 14, 456, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    industrial_yard_pad(c, 10, base - 116, W - 10, base, r=YARD_CONC, rail_y=base - 18, seed=seed)
    # Rear staggered row of 6 towering concrete cylinders
    for i in range(6):
        sx = 70 + i * 44
        cylinder(c, sx, base - 72, 22, 188, CONC_RAW, rings=(0.25, 0.55, 0.85), cap=True, seam_step=18, rust=0.0, seed=seed + i)
    # Front battery of 7 monumental cream-concrete cylinders
    for i in range(7):
        sx = 50 + i * 44
        ground_shadow_ellipse(c, sx + 5, base - 38, 25, 11, 0.56)
        cylinder(c, sx, base - 42, 23, 198, CONC_DUST, rings=(0.22, 0.48, 0.74), cap=True, seam_step=16, rust=0.0, seed=seed + 25 + i)
        if i > 0:
            op.cast(c, sx - 23, base - 238, 3, 198, 0.58)
    # Full-length top distribution gallery spanning all 7 silos
    gal_x0, gal_x1, gal_y, gal_h = 30, 336, base - 262, 28
    op.cast(c, gal_x0 + 4, gal_y + gal_h, gal_x1 - gal_x0, 6, 0.54)
    flat_industrial_deck(b, gal_x0, gal_x1, gal_y, depth=20, membrane=ROOF_TAR, coping=CONC_DUST,
                         skylights=0, fans=0, turbines=0, pipes=False, seed=seed + 35)
    board_concrete(c, gal_x0, gal_y, gal_x1 - gal_x0, gal_h, CONC_DUST, lift_h=10, seed=seed + 36)
    for wx in range(gal_x0 + 14, gal_x1 - 20, 28):
        c.rect(wx, gal_y + 8, 18, 10, TURQ_GLASS[3]); c.rect(wx, gal_y + 8, 18, 1, IRON[4])
        b.panes.append((wx + 1, gal_y + 9, 16, 8, 'warm', True))
    # Monumental 2-tier central concrete headhouse
    hx0, hw, hh = 148, 72, 102
    hy = gal_y - hh + 4
    flat_industrial_deck(b, hx0, hx0 + hw, hy, depth=28, membrane=ROOF_TAR, coping=CONC_RAW,
                         skylights=0, fans=0, turbines=1, pipes=False, seed=seed + 40)
    board_concrete(c, hx0, hy, hw, hh, CONC_DUST, lift_h=12, seed=seed + 41)
    cast_right(c, hx0 + hw, hy, 6, hh, 0.52)
    # Upper penthouse cupola atop headhouse
    px0, pw, ph = hx0 + 14, hw - 28, 30
    py = hy - 22 - ph
    board_concrete(c, px0, py, pw, ph, CONC_RAW, lift_h=10, seed=seed + 42)
    c.rect(px0 - 2, py - 2, pw + 4, 4, CONC_DUST[1])
    for row_y in (hy + 14, hy + 46, hy + 74):
        arched_cathedral_window(b, hx0 + 10, row_y, hw - 20, 18, frame=IRON, trim=CONC_RAW,
                                mullions=5, transoms=1, arch=False, glass=TURQ_GLASS, seed=seed + row_y)
    for bx in (px0 + 6, px0 + pw - 6):
        c.rect(bx, py - 12, 2, 10, IRON[4])
        c.rect(bx - 1, py - 14, 4, 3, SAFETY_RED[1])
        b.beacons.append((bx, py - 13))
    b.smoke.append([hx0 + hw - 12, hy - 22, 'vent'])
    # Right-hand truck/rail scale house & bagging annex
    ax0, ax1 = 352, W - 16
    ann_foot = base - 24
    ann_h = 88
    ann_y = ann_foot - ann_h
    ground_shadow_rect(c, ax0 + 6, ann_foot, ax1 - ax0 + 4, 10, 0.56)
    flat_industrial_deck(b, ax0, ax1, ann_y, depth=44, membrane=ROOF_TAR, coping=LIMESTONE,
                         skylights=0, fans=0, turbines=0, pipes=True, seed=seed + 50)
    soot_brick(c, ax0, ann_y, ax1 - ax0, ann_h, BRICK, soot_top=0.14, seed=seed + 51, bond='stretcher')
    arched_cathedral_window(b, ax0 + 14, ann_y + 12, ax1 - ax0 - 28, 22, frame=IRON, trim=LIMESTONE,
                            mullions=4, transoms=1, arch=False, glass=TURQ_GLASS, seed=seed + 52)
    roll_door(b, ax0 + 26, ann_foot, w=28, h=42, open_frac=0.40, number=1)
    _monumental_door(b, ax1 - 28, ann_foot, w=32, h=44, frame_r=LIMESTONE, door_r=IRON)
    # Compact skylight on right of scale-house roof + receiving hopper on left for the grain chute
    sx_sky, sy_sky, sw_sky, sh_sky = ax0 + 44, ann_y - 26, max(24, ax1 - ax0 - 56), 12
    op.cast(c, sx_sky + 2, sy_sky + 3, sw_sky, sh_sky + 2, 0.56)
    c.rect(sx_sky, sy_sky + sh_sky - 3, sw_sky, 4, IRON[4])
    for dy_ in range(sh_sky - 2):
        c.rect(sx_sky + 1, sy_sky + dy_, sw_sky - 2, 1, TURQ_GLASS[1 if dy_ < 3 else 2 if dy_ < 6 else 3])
    c.rect(sx_sky, sy_sky, sw_sky, 2, ALU[1])
    for mx in range(sx_sky + 5, sx_sky + sw_sky - 3, 6):
        c.rect(mx, sy_sky + 1, 1, sh_sky - 3, IRON[4])
    c.rect(sx_sky, sy_sky, 1, sh_sky, IRON[2]); c.rect(sx_sky + sw_sky - 1, sy_sky, 1, sh_sky, IRON[5])
    b.panes.append((sx_sky + 2, sy_sky + 2, sw_sky - 4, sh_sky - 5, 'warm', True))
    hx, hy_hop = ax0 + 20, ann_y - 22
    c.rect(hx - 6, hy_hop - 4, 15, 10, IRON[4])
    c.rect(hx - 6, hy_hop - 4, 15, 2, TANK_SILVER[1])
    c.rect(hx - 5, hy_hop - 2, 13, 6, TANK_SILVER[3])
    op.cast(c, hx - 5, hy_hop + 6, 15, 3, 0.56)
    conveyor_bridge(c, gal_x1 - 6, gal_y + 12, hx + 1, hy_hop - 2, h=9, r=TANK_SILVER, roof_r=ROOF_SLATE, supports=False)
    rail_crossing(c, ax1 - 28, base - 18, w=52)
    rail_boxcar(c, 34, base - 16, w=64, r=OXBLOOD, seed=seed + 55)
    rail_boxcar(c, 114, base - 16, w=64, r=IRON_BLUE, seed=seed + 56)
    rail_ore_car(c, 212, base - 16, w=46, cargo='limestone', seed=seed + 57)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 8. Albert Kahn Daylight Engineering & Auto Plants

def paint_auto_plant(size='large', style='kahn', seed=808):
    if size == 'medium':
        b = IndustrialPlant(f'modern-ind-auto-medium-{style}', 21, 12, 316, seed=seed)
        c, W, base = b.c, b.c.w, b.base
        industrial_yard_pad(c, 10, base - 94, W - 10, base, r=YARD_CONC,
                            hazard_zones=((30, base - 22, 84, base - 6), (W - 84, base - 22, W - 30, base - 6)), seed=seed)
        hall_foot = base - 18
        hx0, hx1 = 18, W - 18
        hw, hh = hx1 - hx0, 110
        hy = hall_foot - hh
        ground_shadow_rect(c, hx0 + 8, hall_foot, hw + 6, 10, 0.56)
        flat_industrial_deck(b, hx0, hx1, hy, depth=60, membrane=ROOF_TAR, coping=CONC_RAW,
                             skylights=0, fans=2, turbines=1, pipes=False, seed=seed + 2)
        # Raised full-length Albert Kahn glazed clerestory monitor roof
        mx0, mx1 = hx0 + 34, hx1 - 28
        my, mh = hy - 54, 24
        op.cast(c, mx0 + 4, my + mh, mx1 - mx0, 6, 0.56)
        flat_industrial_deck(b, mx0, mx1, my, depth=22, membrane=ROOF_TAR, coping=CONC_RAW,
                             skylights=0, fans=0, turbines=0, pipes=False, seed=seed + 3)
        board_concrete(c, mx0, my, mx1 - mx0, mh, CONC_RAW, lift_h=10, seed=seed + 4)
        for wx in range(mx0 + 8, mx1 - 26, 36):
            arched_cathedral_window(b, wx, my + 4, 28, 16, frame=IRON, trim=CONC_RAW,
                                    mullions=4, transoms=1, arch=False, glass=TURQ_GLASS, seed=seed + wx)
        # Iconic rooftop timber water tank on steel trestle legs
        water_tower_tank(c, hx0 + 44, hy - 36, rx=16, h=24, legs_h=22, body_r=OAK)
        # Reinforced-concrete daylight facade with continuous horizontal steel-sash bays
        board_concrete(c, hx0, hy, hw, hh, CONC_RAW, lift_h=12, seed=seed + 6)
        c.rect(hx0 - 2, hy, hw + 4, 7, LIMESTONE[2]); c.rect(hx0 - 2, hy, hw + 4, 2, LIMESTONE[0])
        c.rect(hx0, hy + 54, hw, 8, CONC_RAW[2]); c.rect(hx0, hy + 54, hw, 1, CONC_RAW[0])
        # Vertical concrete structural piers dividing 5 wide daylight bays
        n_bays = 5
        bay_w = (hw - 16) // n_bays
        for i in range(n_bays + 1):
            px = hx0 + 4 + i * bay_w
            c.rect(px, hy + 7, 8, hh - 7, CONC_RAW[2]); c.rect(px, hy + 7, 2, hh - 7, CONC_RAW[0])
            c.rect(px + 7, hy + 7, 2, hh - 7, CONC_RAW[5])
        for i in range(n_bays):
            bx = hx0 + 13 + i * bay_w
            bw = bay_w - 10
            # Upper continuous steel-sash daylight ribbon
            arched_cathedral_window(b, bx, hy + 13, bw, 37, frame=IRON, trim=CONC_RAW,
                                    mullions=5, transoms=3, arch=False, lit_always=True, glass=TURQ_GLASS, seed=seed + i * 7)
            # Lower floor: bay 0 & 4 are truck loading bays, bay 2 is main entrance, 1 & 3 are lower daylight glass
            if i in (1, 3):
                arched_cathedral_window(b, bx, hy + 66, bw, 34, frame=IRON, trim=CONC_RAW,
                                        mullions=5, transoms=2, arch=False, glass=TURQ_GLASS, seed=seed + 40 + i)
        roll_door(b, hx0 + 13 + (bay_w - 10) // 2, hall_foot, w=32, h=42, open_frac=0.35, number=1)
        roll_door(b, hx0 + 13 + 4 * bay_w + (bay_w - 10) // 2, hall_foot, w=32, h=42, open_frac=0.45, number=2)
        _monumental_door(b, W // 2, hall_foot, w=34, h=44, frame_r=LIMESTONE, door_r=IRON)
        apply_industrial_finish(b)
        return b

    b = IndustrialPlant(f'modern-ind-auto-large-{style}', 27, 14, 364, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    industrial_yard_pad(c, 10, base - 116, W - 10, base, r=YARD_CONC, rail_y=base - 18,
                        hazard_zones=((332, base - 30, W - 20, base - 8),), seed=seed)
    hall_foot = base - 22
    hx0, hx1 = 16, 322
    hw, hh = hx1 - hx0, 132
    hy = hall_foot - hh
    ground_shadow_rect(c, hx0 + 8, hall_foot, hw + 6, 12, 0.56)
    flat_industrial_deck(b, hx0, hx1, hy, depth=66, membrane=ROOF_TAR, coping=CONC_RAW,
                         skylights=0, fans=2, turbines=1, pipes=True, seed=seed + 10)
    # Full-length glazed clerestory monitor + rooftop water tank + boiler stack
    mx0, mx1 = hx0 + 28, hx1 - 44
    my, mh = hy - 58, 24
    op.cast(c, mx0 + 4, my + mh, mx1 - mx0, 6, 0.56)
    flat_industrial_deck(b, mx0, mx1, my, depth=22, membrane=ROOF_TAR, coping=CONC_RAW,
                         skylights=0, fans=0, turbines=0, pipes=False, seed=seed + 11)
    board_concrete(c, mx0, my, mx1 - mx0, mh, CONC_RAW, lift_h=10, seed=seed + 12)
    for wx in range(mx0 + 10, mx1 - 28, 36):
        arched_cathedral_window(b, wx, my + 4, 28, 16, frame=IRON, trim=CONC_RAW,
                                mullions=4, transoms=1, arch=False, glass=TURQ_GLASS, seed=seed + wx)
    water_tower_tank(c, hx0 + 50, hy - 38, rx=18, h=26, legs_h=24, body_r=OAK)
    smokestack(b, hx1 - 24, hy - 34, height=138, r=CONC_RAW, style='concrete', top_w=5.5, beacon=True)

    # Main 2-storey daylight concrete assembly facade
    board_concrete(c, hx0, hy, hw, hh, CONC_RAW, lift_h=12, seed=seed + 15)
    c.rect(hx0 - 2, hy, hw + 4, 8, LIMESTONE[2]); c.rect(hx0 - 2, hy, hw + 4, 2, LIMESTONE[0])
    c.rect(hx0, hy + 64, hw, 8, CONC_RAW[2]); c.rect(hx0, hy + 64, hw, 1, CONC_RAW[0])

    # Central projecting Art-Deco/Streamline entrance pylon
    px0, pw = 138, 62
    py = hy - 14
    board_concrete(c, px0, py, pw, hh + 14, LIMESTONE, lift_h=12, seed=seed + 16)
    c.rect(px0 - 2, py - 4, pw + 4, 5, LIMESTONE[1]); c.rect(px0 + 8, py - 10, pw - 16, 6, LIMESTONE[0])
    for fl in (px0 + 4, px0 + 10, px0 + pw - 12, px0 + pw - 6):
        c.rect(fl, py + 4, 3, hh - 46, LIMESTONE[4]); c.rect(fl, py + 4, 1, hh - 46, LIMESTONE[0])
    # Factory clock medallion over the main door
    cx_p = px0 + pw // 2
    arched_cathedral_window(b, cx_p - 14, py + 18, 28, 42, frame=IRON, trim=LIMESTONE,
                            mullions=3, transoms=3, arch=False, lit_always=True, glass=TURQ_GLASS, seed=seed + 17)
    cast_right(c, px0 + pw, py, 5, hh + 14, 0.52)

    # Continuous Albert Kahn daylight glass bays left & right of entrance pylon
    for bx in (hx0 + 10, hx0 + 68, px0 + pw + 10, px0 + pw + 66):
        bw = 48
        arched_cathedral_window(b, bx, hy + 14, bw, 44, frame=IRON, trim=CONC_RAW,
                                mullions=5, transoms=3, arch=False, lit_always=True, glass=TURQ_GLASS, seed=seed + bx)
        arched_cathedral_window(b, bx, hy + 76, bw, 42, frame=IRON, trim=CONC_RAW,
                                mullions=5, transoms=3, arch=False, glass=TURQ_GLASS, seed=seed + bx + 9)
    _monumental_door(b, cx_p, hall_foot, w=38, h=46, frame_r=LIMESTONE, door_r=IRON)

    # Right-hand sawtooth press-shop & shipping annex linked by elevated body-conveyor bridge
    sx0, sx1 = hx1 + 6, W - 16
    sh = 90
    sy = hall_foot - sh
    ground_shadow_rect(c, sx0 + 6, hall_foot, sx1 - sx0 + 4, 10, 0.56)
    pitched_industrial_roof(b, sx0, sx1, sy, slope_h=46, roof_r=ROOF_SLATE, style='steel',
                            monitor=False, skylights=2, vents=1, seed=seed + 22)
    board_concrete(c, sx0, sy, sx1 - sx0, sh, CONC_RAW, lift_h=12, seed=seed + 23)
    arched_cathedral_window(b, sx0 + 10, sy + 10, sx1 - sx0 - 20, 22, frame=IRON, trim=CONC_RAW,
                            mullions=6, transoms=1, arch=False, glass=TURQ_GLASS, seed=seed + 24)
    roll_door(b, sx0 + 30, hall_foot, w=30, h=42, open_frac=0.40, number=1)
    roll_door(b, sx1 - 30, hall_foot, w=30, h=42, open_frac=0.25, number=2)
    conveyor_bridge(c, hx1 - 8, hy + 30, sx0 + 16, sy + 6, h=14, r=STEEL_SHEET, roof_r=ROOF_SLATE, supports=False)
    # Keep the plant's walkable entrance on the central Art-Deco main portal.
    b.door_x = cx_p
    b.door_size = (38, 46)
    b.door_ground = hall_foot + 1

    rail_crossing(c, cx_p, base - 18, w=54)
    rail_boxcar(c, 26, base - 16, w=62, r=OXBLOOD, seed=seed + 30)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 9. Modern Logistics & Portal-Frame Warehouses (1965-2060)

def paint_logistics_hub(size='large', style='portal', seed=909):
    if size == 'small':
        b = IndustrialPlant(f'modern-ind-logistics-small-{style}', 15, 10, 246, seed=seed)
        c, W, base = b.c, b.c.w, b.base
        industrial_yard_pad(c, 10, base - 74, W - 10, base, r=YARD_ASPHALT,
                            hazard_zones=((66, base - 20, W - 20, base - 4),), seed=seed)
        # Concrete truck dock apron along building front
        c.rect(14, base - 24, W - 28, 12, YARD_CONC[2]); c.rect(14, base - 24, W - 28, 1, YARD_CONC[0])
        hall_foot = base - 18
        hx0, hx1 = 16, W - 16
        hw, hh = hx1 - hx0, 84
        hy = hall_foot - hh
        ground_shadow_rect(c, hx0 + 6, hall_foot, hw + 6, 10, 0.56)
        pitched_industrial_roof(b, hx0, hx1, hy, slope_h=44, roof_r=ROOF_WHITE, style='steel',
                                monitor=False, skylights=0, vents=0, seed=seed + 2)
        # Two rooftop HVAC chiller units on the white ribbed roof
        for ux in (hx0 + 42, hx1 - 68):
            uy = hy - 14
            op.cast(c, ux + 3, uy - 12, 22, 14, 0.56)
            unit(c, ux, uy, 20, 8, 10, DOVE, louvres=True, fan=True)
            b.overlays.append(['acfan', ux + 5, uy - 16])
        # Blue corrugated steel upper cladding + precast concrete lower dado + bright fascia stripe
        corrugated_sheet(c, hx0, hy, hw, hh - 32, CLAD_BLUE, pitch=4, rust=0.04, seed=seed + 3)
        board_concrete(c, hx0, hy + hh - 32, hw, 32, CONC_RAW, lift_h=16, seed=seed + 4)
        c.rect(hx0 - 1, hy, hw + 2, 5, WHITE[1]); c.rect(hx0 - 1, hy + 5, hw + 2, 4, SAFETY_RED[2])
        # Modern glazed dispatch office door on left + 3 numbered truck dock bays
        curtain_wall(b, hx0 + 10, hy + 16, 36, 20, cols=3, rows=1, glass=GLASS_DARK, frame=ALU, lit_prob=0.8, seed=seed + 5)
        for bi, bx in enumerate((hx0 + 82, hx0 + 138, hx0 + 194), start=1):
            # Black rubber dock seal collar around each roll-up door
            c.rect(bx - 18, hall_foot - 44, 36, 44, INK[5])
            roll_door(b, bx, hall_foot, w=30, h=42, open_frac=0.35 if bi == 2 else 0.0, number=bi)
            industrial_lamp(b, bx, hall_foot - 52)
        _monumental_door(b, hx0 + 28, hall_foot, w=28, h=42, frame_r=ALU, door_r=IRON)
        apply_industrial_finish(b)
        return b

    b = IndustrialPlant(f'modern-ind-logistics-large-{style}', 26, 14, 298, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    industrial_yard_pad(c, 10, base - 108, W - 10, base, r=YARD_ASPHALT,
                        hazard_zones=((108, base - 24, W - 18, base - 4),), seed=seed)
    c.rect(14, base - 26, W - 28, 12, YARD_CONC[2]); c.rect(14, base - 26, W - 28, 1, YARD_CONC[0])
    hall_foot = base - 18
    # Main cavernous portal-frame logistics warehouse (right 3/4)
    hx0, hx1 = 104, W - 14
    hw, hh = hx1 - hx0, 96
    hy = hall_foot - hh
    ground_shadow_rect(c, hx0 + 8, hall_foot, hw + 6, 10, 0.56)
    flat_industrial_deck(b, hx0, hx1, hy, depth=68, membrane=ROOF_WHITE, coping=CLAD_BLUE,
                         skylights=3, fans=3, turbines=1, pipes=False, seed=seed + 10)
    corrugated_sheet(c, hx0, hy, hw, hh - 38, CLAD_BLUE, pitch=4, rust=0.04, seed=seed + 11)
    board_concrete(c, hx0, hy + hh - 38, hw, 38, CONC_DUST, lift_h=18, seed=seed + 12)
    c.rect(hx0, hy, hw, 5, WHITE[1]); c.rect(hx0, hy + 5, hw, 4, SAFETY_RED[2])
    # Painted yellow truck lane stripes leading to 5 numbered dock bays
    for bi in range(5):
        bx = hx0 + 32 + bi * 62
        c.rect(bx - 19, hall_foot - 45, 38, 45, INK[5])
        roll_door(b, bx, hall_foot, w=30, h=42, open_frac=(0.45 if bi in (1, 3) else 0.0), number=bi + 1)
        industrial_lamp(b, bx, hall_foot - 53)
        c.rect(bx - 22, hall_foot + 3, 2, 12, SAFETY_YELLOW[1])
    # Left two-storey glass-curtain dispatch & office wing
    ox0, ox1 = 16, hx0 + 2
    ow, oh = ox1 - ox0, 102
    oy = hall_foot - oh
    ground_shadow_rect(c, ox0 + 6, hall_foot, ow + 4, 10, 0.56)
    flat_industrial_deck(b, ox0, ox1, oy, depth=56, membrane=ROOF_WHITE, coping=ALU,
                         skylights=0, fans=1, turbines=0, pipes=False, seed=seed + 15)
    board_concrete(c, ox0, oy, ow, oh, TANK_WHITE, lift_h=16, seed=seed + 16)
    c.rect(ox0 - 1, oy, ow + 2, 5, CLAD_BLUE[2]); c.rect(ox0 - 1, oy + 5, ow + 2, 3, SAFETY_RED[2])
    curtain_wall(b, ox0 + 8, oy + 14, ow - 16, 32, cols=4, rows=2, glass=GLASS_DARK, frame=ALU, lit_prob=0.80, seed=seed + 17)
    # Cantilevered aluminum lobby canopy over modern glazed entrance
    can_y = hall_foot - 47
    op.cast(c, ox0 + 14, can_y + 6, ow - 28, 6, 0.56)
    c.rect(ox0 + 12, can_y, ow - 24, 5, ALU[1]); c.rect(ox0 + 12, can_y + 4, ow - 24, 2, IRON[4])
    _monumental_door(b, (ox0 + ox1) // 2, hall_foot, w=34, h=44, frame_r=ALU, door_r=IRON)
    cast_right(c, ox1, oy, 5, oh, 0.50)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 10. Clean-Room / Data-Center & Solar Tech Campuses (1995-2060)

def paint_tech_campus(size='large', style='solar', seed=1010):
    if size == 'medium':
        b = IndustrialPlant(f'modern-ind-tech-medium-{style}', 21, 12, 290, seed=seed)
        c, W, base = b.c, b.c.w, b.base
        industrial_yard_pad(c, 10, base - 92, W - 10, base, r=YARD_CONC, seed=seed)
        c.rect(14, base - 16, W - 28, 14, YARD_ASPHALT[3]); c.rect(14, base - 16, W - 28, 2, YARD_CONC[0])
        hall_foot = base - 18
        hx0, hx1 = 18, 286
        hw, hh = hx1 - hx0, 96
        hy = hall_foot - hh
        ground_shadow_rect(c, hx0 + 8, hall_foot, hw + 6, 10, 0.56)
        flat_industrial_deck(b, hx0, hx1, hy, depth=64, membrane=ROOF_WHITE, coping=ALU,
                             skylights=0, fans=0, turbines=0, pipes=False, seed=seed + 2)
        # Angled rooftop photovoltaic solar array spanning left & center roof deck
        solar_array(c, hx0 + 12, hy - 54, hx1 - 58, hy - 8, rows=3)
        # Clean-room rooftop chiller & HEPA scrubber units on the right roof bay
        for uy in (hy - 38, hy - 14):
            ux = hx1 - 44
            op.cast(c, ux + 3, uy - 12, 22, 14, 0.54)
            unit(c, ux, uy, 22, 8, 10, ALU, louvres=True, fan=True)
            b.overlays.append(['acfan', ux + 6, uy - 16])
        # Sleek white/silver architectural insulated composite panel facade
        board_concrete(c, hx0, hy, hw, hh, TANK_WHITE, lift_h=16, seed=seed + 4)
        for vx in range(hx0 + 24, hx1 - 12, 28):
            c.rect(vx, hy + 4, 1, hh - 4, ALU[3])
        c.rect(hx0 - 1, hy, hw + 2, 5, ALU[1]); c.rect(hx0 - 1, hy + 5, hw + 2, 2, GLASS_DARK[2])
        # Upper horizontal architectural glass ribbon + lower clean-room louver wall
        curtain_wall(b, hx0 + 12, hy + 14, hw - 24, 24, cols=8, rows=1, glass=GLASS_DARK, frame=ALU, lit_prob=0.75, seed=seed + 6)
        # Brushed-aluminum sun-shade fins below upper ribbon
        c.rect(hx0 + 10, hy + 40, hw - 20, 3, ALU[1]); op.cast(c, hx0 + 12, hy + 43, hw - 24, 4, 0.52)
        # Central cantilevered architectural glass lobby
        cx_l = (hx0 + hx1) // 2
        curtain_wall(b, cx_l - 48, hy + 48, 96, 46, cols=4, rows=2, glass=GLASS_DARK, frame=ALU, lit_prob=0.90, seed=seed + 7)
        c.rect(cx_l - 52, hy + 46, 104, 4, ALU[0]); op.cast(c, cx_l - 50, hy + 50, 100, 4, 0.55)
        _monumental_door(b, cx_l, hall_foot, w=34, h=44, frame_r=ALU, door_r=IRON)
        # Right-hand liquid-nitrogen / chilled-water clean-room utility compound
        ux0 = hx1 + 6
        ground_shadow_ellipse(c, ux0 + 20, base - 20, 15, 7, 0.54)
        cylinder(c, ux0 + 20, base - 22, 13, 66, TANK_WHITE, rings=(0.35, 0.72), cap=True, seam_step=14, rust=0.02, seed=seed + 10)
        ground_shadow_ellipse(c, ux0 + 46, base - 22, 13, 6, 0.54)
        cylinder(c, ux0 + 46, base - 24, 11, 56, TANK_SILVER, rings=(0.45,), cap=True, seam_step=14, rust=0.02, seed=seed + 11)
        pipe_h(c, hx1 - 2, base - 58, 38, d=4, r=TANK_SILVER, flanges=12)
        pipe_h(c, hx1 - 2, base - 48, 38, d=3, r=PIPE_BLUE, flanges=12)
        c.rect(ux0 + 19, base - 94, 2, 6, IRON[4]); b.beacons.append((ux0 + 20, base - 94))
        apply_industrial_finish(b)
        return b

    b = IndustrialPlant(f'modern-ind-tech-large-{style}', 27, 14, 336, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    industrial_yard_pad(c, 10, base - 114, W - 10, base, r=YARD_CONC, seed=seed)
    c.rect(14, base - 18, W - 28, 16, YARD_ASPHALT[3]); c.rect(14, base - 18, W - 28, 2, YARD_CONC[0])
    hall_foot = base - 18
    hx0, hx1 = 16, 372
    hw, hh = hx1 - hx0, 114
    hy = hall_foot - hh
    ground_shadow_rect(c, hx0 + 8, hall_foot, hw + 6, 12, 0.56)
    flat_industrial_deck(b, hx0, hx1, hy, depth=74, membrane=ROOF_WHITE, coping=ALU,
                         skylights=0, fans=0, turbines=0, pipes=False, seed=seed + 20)
    # Left & right broad photovoltaic solar-panel banks flanking a central skylight spine
    solar_array(c, hx0 + 12, hy - 64, hx0 + 138, hy - 10, rows=4)
    solar_array(c, hx0 + 208, hy - 64, hx1 - 46, hy - 10, rows=4)
    # Central raised architectural glass skylight spine + 3 modular cooling chillers
    sx_c = hx0 + 148
    op.cast(c, sx_c + 4, hy - 58, 52, 48, 0.52)
    curtain_wall(b, sx_c, hy - 60, 50, 44, cols=3, rows=4, glass=TURQ_GLASS, frame=ALU, lit_prob=0.85, seed=seed + 22)
    for cy_u in (hy - 54, hy - 34, hy - 14):
        ux = hx1 - 36
        op.cast(c, ux + 3, cy_u - 12, 22, 14, 0.54)
        unit(c, ux, cy_u, 22, 8, 10, ALU, louvres=True, fan=True)
        b.overlays.append(['acfan', ux + 6, cy_u - 16])
    # Paired stainless clean-room scrubbed exhaust vents + rooftop safety beacons
    for ex in (hx0 + 146, hx0 + 196):
        cylinder(c, ex, hy - 60, 5, 22, TANK_SILVER, rings=(), cap=True, rust=0.02, seed=ex)
        b.smoke.append([ex, hy - 84, 'vent'])
    b.beacons.append((hx0 + 12, hy - 70))
    b.beacons.append((hx1 - 12, hy - 70))

    # Symmetrical composite white-aluminum & dark-slate facade
    board_concrete(c, hx0, hy, hw, hh, TANK_WHITE, lift_h=18, seed=seed + 24)
    for vx in range(hx0 + 28, hx1 - 16, 30):
        c.rect(vx, hy + 4, 1, hh - 4, ALU[3])
    c.rect(hx0 - 1, hy, hw + 2, 6, ALU[1]); c.rect(hx0 - 1, hy + 6, hw + 2, 3, GLASS_DARK[2])
    # Left & right clean-room wings: upper ribbon glass + lower dark acoustic louver bays
    for wx0, wx1 in ((hx0 + 12, hx0 + 124), (hx0 + 232, hx1 - 12)):
        curtain_wall(b, wx0, hy + 16, wx1 - wx0, 28, cols=4, rows=1, glass=GLASS_DARK, frame=ALU, lit_prob=0.75, seed=seed + wx0)
        c.rect(wx0 - 2, hy + 46, wx1 - wx0 + 4, 3, ALU[1]); op.cast(c, wx0, hy + 49, wx1 - wx0, 4, 0.52)
        # Architectural acoustic louver bay
        c.rect(wx0, hy + 58, wx1 - wx0, 42, IRON_BLUE[4])
        for ly in range(hy + 61, hy + 98, 4):
            c.rect(wx0 + 2, ly, wx1 - wx0 - 4, 1, IRON_BLUE[2])
            c.rect(wx0 + 2, ly + 1, wx1 - wx0 - 4, 1, IRON[6])
    # Central 2-storey structural glass atrium & cantilevered campus entrance
    ax0, aw = hx0 + 132, 92
    curtain_wall(b, ax0, hy + 14, aw, hh - 16, cols=4, rows=3, glass=GLASS_DARK, frame=ALU, lit_prob=0.92, seed=seed + 28)
    c.rect(ax0 - 6, hall_foot - 50, aw + 12, 5, ALU[0]); op.cast(c, ax0 - 4, hall_foot - 45, aw + 8, 5, 0.56)
    _monumental_door(b, ax0 + aw // 2, hall_foot, w=38, h=46, frame_r=ALU, door_r=IRON)

    # Right-hand high-voltage substation & liquid-nitrogen storage yard
    ux0 = hx1 + 6
    ground_shadow_ellipse(c, ux0 + 22, base - 64, 14, 7, 0.54)
    cylinder(c, ux0 + 22, base - 66, 12, 58, TANK_WHITE, rings=(0.40, 0.76), cap=True, seam_step=14, rust=0.02, seed=seed + 30)
    cylinder(c, ux0 + 48, base - 66, 11, 50, TANK_SILVER, rings=(0.50,), cap=True, seam_step=14, rust=0.02, seed=seed + 31)
    pipe_h(c, hx1 - 2, base - 94, 42, d=4, r=TANK_SILVER, flanges=12)
    switchyard_bay(b, ux0, W - 14, base - 8, fenced=True)
    industrial_lamp(b, ux0 + 18, base - 62)
    industrial_lamp(b, W - 26, base - 62)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ Catalogue & Painter

PLANTS = {
    'modern-ind-power-small-0':      ('Thermal Power Station (Brick)',        paint_power_station, 'small',  'victorian', 111, (15, 10), 120),
    'modern-ind-power-medium-0':     ('Thermal Power Station (Concrete)',     paint_power_station, 'medium', 'soviet',    112, (21, 12), 165),
    'modern-ind-power-large-0':      ('Monumental Power Station',             paint_power_station, 'large',  'battersea', 101, (27, 14), 220),
    'modern-ind-refinery-small-0':   ('Fuel Tank Depot',                      paint_refinery,      'small',  'petro',     211, (15, 10), 105),
    'modern-ind-refinery-medium-0':  ('Gas Processing Plant (Arid)',          paint_refinery,      'medium', 'gulf',      212, (21, 12), 165),
    'modern-ind-refinery-medium-1':  ('Oil Refinery (Medium)',                paint_refinery,      'medium', 'petro',     213, (21, 12), 165),
    'modern-ind-refinery-large-0':   ('Integrated Petrochemical Refinery',    paint_refinery,      'large',  'petro',     202, (27, 14), 225),
    'modern-ind-steelworks-medium-0':('Foundry & Blast Furnace',              paint_steelworks,    'medium', 'ruhr',      312, (21, 12), 175),
    'modern-ind-steelworks-large-0': ('Integrated Steelworks',                paint_steelworks,    'large',  'ruhr',      303, (27, 14), 220),
    'modern-ind-gasworks-small-0':   ('District Gasholder Station',           paint_gasworks,      'small',  'district',  411, (15, 10), 110),
    'modern-ind-gasworks-medium-0':  ('Town Gasworks (Medium)',               paint_gasworks,      'medium', 'ruhr',      412, (21, 12), 160),
    'modern-ind-gasworks-large-0':   ('Victorian Gasworks',                   paint_gasworks,      'large',  'victorian', 404, (26, 14), 210),
    'modern-ind-cement-medium-0':    ('Cement Mill & Kiln',                   paint_cement_works,  'medium', 'postwar',   512, (21, 12), 170),
    'modern-ind-cement-large-0':     ('Cement Works & Preheater Plant',       paint_cement_works,  'large',  'postwar',   505, (27, 14), 215),
    'modern-ind-freight-small-0':    ('Brick Goods Shed',                     paint_freight_depot, 'small',  'victorian', 611, (15, 10), 115),
    'modern-ind-freight-medium-0':   ('Railway Freight Warehouse',            paint_freight_depot, 'medium', 'victorian', 606, (21, 12), 150),
    'modern-ind-grain-medium-0':     ('Concrete Grain Elevator',              paint_grain_elevator,'medium', 'prairie',   712, (21, 12), 195),
    'modern-ind-grain-large-0':      ('Terminal Grain Elevator',              paint_grain_elevator,'large',  'prairie',   707, (27, 14), 235),
    'modern-ind-auto-medium-0':      ('Daylight Engineering Works',           paint_auto_plant,    'medium', 'kahn',      812, (21, 12), 155),
    'modern-ind-auto-large-0':       ('Automobile Assembly Plant',            paint_auto_plant,    'large',  'kahn',      808, (27, 14), 190),
    'modern-ind-logistics-small-0':  ('Distribution Depot',                   paint_logistics_hub, 'small',  'portal',    911, (15, 10), 110),
    'modern-ind-logistics-large-0':  ('Logistics & Fulfillment Center',       paint_logistics_hub, 'large',  'portal',    909, (26, 14), 145),
    'modern-ind-tech-medium-0':      ('Solar-Roofed Clean-Room Plant',        paint_tech_campus,   'medium', 'solar',    1012, (21, 12), 140),
    'modern-ind-tech-large-0':       ('Hyperscale Data & Fab Campus',         paint_tech_campus,   'large',  'solar',    1010, (27, 14), 175),
}

_CACHE = {}


def build_industrial(name):
    if name not in _CACHE:
        _, fn, size, style, seed, _, _ = PLANTS[name]
        _CACHE[name] = fn(size=size, style=style, seed=seed)
    return _CACHE[name]


def industrial_recipes():
    out = {}
    for name, (label, _, _, _, _, (fw, fh), height) in PLANTS.items():
        b = build_industrial(name)
        door = max(0, min(fw - 1, (b.door_x - b.x0) // 16))
        out[name] = {
            'label': label,
            'footprint': [fw, fh],
            'entrance': [door, fh],
            'height': height,
            'wall': 'grey-brick',
            'roof': 'flat',
            'roofMaterial': 'slate',
            'attachments': [],
            'opening': 'gate',
            'description': label,
            'obliqueModern': True,
            'front': True,
            'frontIndustrial': name,
        }
    return out


class FrontIndustrialPainter:
    def __init__(self, r, material=None):
        b = build_industrial(r['frontIndustrial'])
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
