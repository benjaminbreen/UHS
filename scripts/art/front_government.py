"""Stardew / Haunted Chocolatier 3/4 top-down monumental government & capital complexes (-2600 BCE to 2060 CE).

Composes 16 hero + flanking wing sprites across 8 historically grounded regional/era families:
  1. capitol-mall      — Federal / Neoclassical Republic Capitol & Ministry Wing (1790-2060)
  2. beaux-arts-palais — European Beaux-Arts Palais / Assemblée & Chancery Wing (1790-1945)
  3. egyptian-karnak   — Ancient Egyptian Pylon Temple-Palace & Archive Colonnade (-2600 to -30)
  4. imperial-sinitic  — East Asian Hall of Supreme Harmony & Secretariat Pavilion (-200 to 1912)
  5. classical-forum   — Greco-Roman Capitolium / Imperial Basilica & Stoa Archive (-500 to 550)
  6. imperial-divan    — Islamic / Persian / Mughal Grand Iwan Divan & Vizier Cloister (650-1910)
  7. meso-ceremonial   — Mesoamerican / Andean Stepped Ceremonial Palace & Council Hall (-300 to 1535)
  8. modern-civic      — Modernist Parliament / International Civic Plaza & Ministry Wing (1946-2060)
  9. civic-colonial    — Colonial / Baroque-Neoclassical Cabildo, Palacio & Chancery (1550-1945)
 10. african-royal     — Sub-Saharan Monumental Earthen / Stone Royal & Civic Court (800-1910)

All sprites render on transparent ground with zero baked yard slabs, top-left warm lighting,
plum/umber shadows (never pure black), doors >= 38px tall, warm dusk -glow masks, and live animations.
"""
import math
from pathlib import Path

from art import front_materials as fm
from art.front_materials import C, ramp, h2
from art import front_openings as op
from art.front_modern import Block, LIMESTONE, WHITE, CREAM, BRICK, BUFF
from art.front_industrial_parts import (
    IRON, CONC_RAW, ROOF_SLATE, ROOF_WHITE, SOLAR_BLUE,
    solar_array, apply_industrial_finish,
)
from art.front_farm_parts import (
    TIMBER_OAK, DARK_OAK, TERRACOTTA, TILE_WARM, OCHRE, STONE_FIELD,
    FOLIAGE, WATER_CANAL, BRASS,
    soft_contact_shadow, stardew_hip_roof, stardew_irimoya_roof,
)
from art.front_market_parts import (
    TURQ_TILE, COBALT_TILE, SAFFRON, CRIMSON, VERMILION, INDIGO, EMERALD,
    VERDIGRIS, COPPER, SAND_RED, MARIGOLD, TRAVERTINE, MARBLE, POMP_RED,
    KAWARA, ZINC, SANDSTONE, PLUM_SHADE, WARM_CANVAS, GLASS_SKY, TEAK_WOOD,
    fluted_column, ribbed_dome, glazed_iwan_tilework, clock_face, chhatri_kiosk,
)

# Dedicated ceremonial ramps aligned to the shared OKLCh value ladder.
IMPERIAL_GOLD = ramp(80, 0.155, lift=0.04)
LAPIS = ramp(252, 0.135, lift=-0.12)
TEZONTLE = ramp(24, 0.115, lift=-0.18)
GRANITE = ramp(28, 0.065, lift=-0.16)
NAVY_FLAG = ramp(258, 0.115, lift=-0.20)
SKY_GLASS = ramp(210, 0.092, lift=0.04)


class GovBuilding(Block):
    def __init__(self, name, cells_w, cells_d, height, seed=1):
        self.name = name
        self.fp = (cells_w, cells_d)
        super().__init__({'floors': 3, 'para': 8}, form='wide', cells=cells_w, seed=seed)
        self.base = height - 10
        self.top = 10
        self.c = C(cells_w * 16 + 24, height)
        self.x0 = 12
        self.x1 = self.c.w - 12
        self.W = cells_w * 16
        self.beacons = []
        self.flares = []
        self.furnaces = []
        self.door_x = self.c.w // 2
        self.door_size = (36, 44)
        self.door_ground = self.base + 1

    def lit(self, x, y, w, h, kind='warm'):
        self.panes.append((x, y, w, h, kind, True))

    def overlay(self, kind, x, y):
        self.overlays.append([kind, x, y])


def _steps(c, cx, base, w, rows=4, r=MARBLE):
    """Broad ceremonial stone staircase descending cleanly to the ground line."""
    for s in range(rows):
        sw = w + s * 6
        sy = base - (rows - s) * 3
        c.rect(cx - sw // 2, sy, sw, 3, r[1 if s % 2 == 0 else 2])
        c.rect(cx - sw // 2, sy, sw, 1, r[0])
        c.rect(cx - sw // 2, sy + 2, sw, 1, r[4])
        # Flanking cheek walls
        c.rect(cx - sw // 2 - 2, sy, 3, 3, r[2])
        c.rect(cx + sw // 2 - 1, sy, 3, 3, r[4])


def _flat_roof_deck(c, x0, y0, w, h, deck=MARBLE, para=LIMESTONE, seed=0):
    """Clean 3/4 top-down stone terrace roof with coped balustrade and subtle paver joints."""
    c.rect(x0, y0, w, h, deck[2])
    for y in range(y0 + 4, y0 + h - 4, 6):
        for x in range(x0 + 4, x0 + w - 4, 14):
            off = (y // 6) % 2 * 7
            if h2(x, y, seed) < 0.45:
                c.rect(x + off, y, min(9, x0 + w - 4 - (x + off)), 1, deck[3])
    op.cast(c, x0 + 4, y0 + 4, w - 8, 5, 0.42)
    op.cast(c, x0 + 4, y0 + 4, 5, h - 8, 0.30)
    c.rect(x0, y0, w, 4, para[1]); c.rect(x0, y0, w, 1, para[0]); c.rect(x0, y0 + 3, w, 1, para[4])
    c.rect(x0, y0 + h - 4, w, 4, para[2]); c.rect(x0, y0 + h - 4, w, 1, para[0]); c.rect(x0, y0 + h - 1, w, 1, para[5])
    c.rect(x0, y0, 4, h, para[1]); c.rect(x0, y0, 1, h, para[0])
    c.rect(x0 + w - 4, y0, 4, h, para[3]); c.rect(x0 + w - 1, y0, 1, h, para[5])


def _tall_window(b, x, y, w=10, h=18, arch=True, frame=MARBLE, lit_prob=0.65, seed=0):
    """Monumental glazed civic window with dark mullioned panes and warm dusk glow."""
    c = b.c
    cx = x + w // 2
    ar = w // 2 if arch else 0
    # Outer stone trim + pediment cap
    c.rect(x - 2, y - 3, w + 4, 3, frame[0])
    c.rect(x - 1, y - 1, w + 2, h + 3, frame[3])
    c.rect(x - 2, y + h + 1, w + 4, 2, frame[4])
    for py in range(y, y + h):
        for px in range(x, x + w):
            if arch and py < y + ar:
                if math.hypot(px - cx + 0.5, py - (y + ar)) > ar + 0.3:
                    continue
            pane = GLASS_SKY[4] if py < y + 4 else GLASS_SKY[3] if px < cx else GLASS_SKY[5]
            c.p(px, py, pane)
    # Crisp mullions
    c.rect(cx, y + (2 if arch else 0), 1, h - (2 if arch else 0), frame[2])
    c.rect(x, y + h // 2, w, 1, frame[2])
    if h2(x, y, seed) < lit_prob:
        b.lit(x + 1, y + (ar // 2 if arch else 1), max(3, w - 2), max(4, h - (ar // 2 if arch else 2)), 'warm')


def _grand_portal(b, cx, base, w=36, h=46, arch='round', stone=MARBLE, wood=TIMBER_OAK, lamp=True):
    """Monumental recessed state entrance >= 42px tall with panelled timber/bronze doors."""
    c = b.c
    x = cx - w // 2
    y = base - h
    ar = w // 2 if arch != 'flat' else 0

    def in_open(px, py):
        if arch == 'flat' or py >= y + ar:
            return True
        dx = px - cx
        if arch == 'pointed':
            r = ar * 1.32
            return math.hypot(abs(dx) + (r - ar), py - (y + ar)) <= r
        return math.hypot(dx, py - (y + ar)) <= ar

    # Heavy carved jambs & architrave
    c.rect(x - 4, y - 3, w + 8, 4, stone[1]); c.rect(x - 4, y - 3, w + 8, 1, stone[0])
    c.rect(x - 4, y, 4, h, stone[2]); c.rect(x - 4, y, 1, h, stone[0])
    c.rect(x + w, y, 4, h, stone[4]); c.rect(x + w + 3, y, 1, h, stone[5])

    for py in range(y, base):
        depth_t = (py - y) / max(1, h - 1)
        for px in range(x, x + w):
            if not in_open(px, py):
                continue
            dx_n = abs(px - cx) / max(1.0, w / 2.0)
            if py >= base - 10 and dx_n < 0.72:
                c.p(px, py, stone[3 if (px + py) % 4 else 4])
            elif dx_n > 0.34:
                # Folded bronze/oak monumental leaves
                panel = 1 if (py % 9 in (2, 3, 4, 5) and abs(px - cx) % 6 in (2, 3, 4)) else 2
                c.p(px, py, wood[panel if px < cx else panel + 1])
            else:
                glow = max(0.0, 1.0 - math.hypot(dx_n * 1.8, (depth_t - 0.52) * 1.6))
                c.p(px, py, DARK_OAK[4] if glow > 0.5 else PLUM_SHADE[6 if depth_t < 0.45 else 5])

    if lamp:
        c.rect(cx - 2, y + 6, 5, 6, BRASS[2])
        c.rect(cx - 1, y + 7, 3, 4, SAFFRON[0])
        b.lamp(cx, y + 9, 'warm')
    b.door_x = cx
    b.door_size = (w, h)
    b.door_ground = base + 1


def _pediment(c, cx, base_y, hw, h, stone=MARBLE, tymp=None, boss=BRASS):
    """Classical triangular pediment with deep recessed tympanum & gilded relief boss."""
    tymp = tymp or stone
    op.cast(c, cx - hw, base_y, hw * 2, 5, 0.46)
    for dy in range(h):
        cur_hw = round(hw * dy / max(1, h - 1))
        yy = base_y - h + dy
        for dx in range(-cur_hw, cur_hw + 1):
            is_rim = abs(dx) >= cur_hw - 3 or dy >= h - 3
            if is_rim:
                st = 0 if (dx < 0 and dy < h - 3) else 1 if dy < h - 2 else 3
                c.p(cx + dx, yy, stone[st])
            else:
                c.p(cx + dx, yy, tymp[4 if dy < h // 2 else 3])
    # Sculpted relief boss + apex acroterion
    c.rect(cx - 6, base_y - 7, 13, 4, boss[1])
    c.rect(cx - 3, base_y - 9, 7, 3, boss[0])
    c.rect(cx - 2, base_y - h - 4, 5, 4, boss[1]); c.p(cx, base_y - h - 5, boss[0])


def _ashlar_wall(c, x0, y0, w, h, stone=MARBLE, rusticated_h=0, seed=0):
    """Clean sunlit ashlar masonry facade with optional ground-floor rustication."""
    c.rect(x0, y0, w, h, stone[2])
    c.rect(x0, y0, w, 3, stone[0])
    for y in range(y0 + 4, y0 + h, 6):
        c.rect(x0, y, w, 1, stone[3])
        for x in range(x0 + 4, x0 + w - 4, 14):
            off = (y // 6) % 2 * 7
            if h2(x, y, seed) < 0.55:
                c.rect(x + off, y - 5, 1, 5, stone[3])
    if rusticated_h > 0:
        ry = y0 + h - rusticated_h
        c.rect(x0, ry, w, rusticated_h, stone[3])
        c.rect(x0, ry, w, 2, stone[1])
        for y in range(ry + 5, y0 + h, 5):
            c.rect(x0, y, w, 1, stone[4])
    # Soft right-edge shade & bottom ground AO
    op.cast(c, x0 + w - 6, y0, 6, h, 0.25)
    op.cast(c, x0, y0 + h - 4, w, 4, 0.30)


def _classical_dome(c, cx, base_y, rx, h, stone=MARBLE, rib=LIMESTONE, finial=BRASS):
    """Monumental tiered Neoclassical dome with colonnaded drum, ribbed cupola & lantern."""
    # 1. Cylindrical colonnaded drum
    drum_h = max(18, h // 2)
    drum_w = rx * 2
    drum_y = base_y - drum_h
    for dy in range(drum_h):
        for dx in range(-rx, rx + 1):
            nx = dx / max(1.0, rx)
            st = 0 if nx < -0.55 else 1 if nx < -0.15 else 2 if nx < 0.30 else 3 if nx < 0.68 else 4
            c.p(cx + dx, drum_y + dy, stone[st])
    # Drum windows & engaged columns
    cols = max(5, drum_w // 10)
    for i in range(cols):
        px = cx - rx + 5 + round(i * (drum_w - 10) / max(1, cols - 1))
        c.rect(px - 1, drum_y + 4, 3, drum_h - 6, stone[0 if px < cx else 3])
        if i < cols - 1:
            wx = px + (drum_w - 10) // (2 * max(1, cols - 1))
            c.rect(wx - 2, drum_y + 5, 4, drum_h - 9, GLASS_SKY[4 if wx < cx else 5])
    # Cornice ring above drum
    c.rect(cx - rx - 3, drum_y - 2, drum_w + 6, 4, stone[1])
    c.rect(cx - rx - 3, drum_y - 2, drum_w + 6, 1, stone[0])
    c.rect(cx - rx - 3, drum_y + 2, drum_w + 6, 1, stone[4])

    # 2. Ribbed hemisphere dome
    dome_h = h - drum_h + 6
    dome_rx = rx - 2
    for dy in range(dome_h):
        t = dy / max(1, dome_h - 1)
        cur_rx = max(4, round(dome_rx * math.sin(t * math.pi * 0.5 + 0.16)))
        yy = drum_y - 2 - dome_h + dy
        for dx in range(-cur_rx, cur_rx + 1):
            nx = dx / max(1.0, cur_rx)
            st = 0 if (nx < -0.35 and t < 0.65) else 1 if nx < 0.05 else 2 if nx < 0.42 else 3 if nx < 0.72 else 4
            # Vertical ribs radiating cleanly down the dome
            if abs(dx) in (0, max(2, cur_rx // 3), max(4, (cur_rx * 2) // 3)):
                st = 0 if nx <= 0 else min(5, st + 1)
            c.p(cx + dx, yy, (rib if st >= 4 else stone)[st])

    # 3. Lantern tholos & gilded statue finial
    top_y = drum_y - 2 - dome_h
    c.rect(cx - 7, top_y - 11, 14, 12, stone[2])
    c.rect(cx - 8, top_y - 12, 16, 2, stone[0])
    for ox in (-4, 0, 4):
        c.rect(cx + ox - 1, top_y - 9, 2, 8, GLASS_SKY[4])
    c.rect(cx - 5, top_y - 16, 10, 4, stone[1]); c.rect(cx - 3, top_y - 19, 6, 3, stone[0])
    c.rect(cx - 1, top_y - 28, 3, 9, finial[1]); c.p(cx, top_y - 29, finial[0])
    return top_y - 29


def _mansard_roof(c, x0, x1, eave_y, h, r=ROOF_SLATE, trim=BRASS, dormers=4, seed=0):
    """Steep French Beaux-Arts slate mansard roof with gilt cresting & oeil-de-boeuf dormers."""
    w = x1 - x0
    op.cast(c, x0, eave_y, w, 5, 0.48)
    for dy in range(h):
        t = dy / max(1, h - 1)
        inset = round((1.0 - t) * min(14, w // 7))
        yy = eave_y - h + dy
        for x in range(x0 + inset, x1 - inset):
            nx = (x - x0) / max(1.0, w)
            st = 1 if (nx < 0.35 and dy < h // 2) else 2 if nx < 0.65 else 3 if nx < 0.85 else 4
            if dy % 4 == 0:
                st = min(5, st + 1)
            elif (x + dy) % 9 == 0 and h2(x, yy, seed) < 0.25:
                st = max(0, st - 1)
            c.p(x, yy, r[st])
    # Top flat lead deck + gilded iron ridge cresting
    top_in = min(14, w // 7)
    c.rect(x0 + top_in, eave_y - h, w - top_in * 2, 3, trim[2])
    for x in range(x0 + top_in + 2, x1 - top_in - 2, 5):
        c.rect(x, eave_y - h - 3, 2, 3, trim[1]); c.p(x, eave_y - h - 4, trim[0])
    # Stone cornice + crisp arched dormer windows
    c.rect(x0 - 2, eave_y - 3, w + 4, 4, LIMESTONE[1]); c.rect(x0 - 2, eave_y - 3, w + 4, 1, LIMESTONE[0])
    if dormers > 0 and w >= 56:
        step = (w - top_in * 2 - 16) / max(1, dormers - 1)
        for i in range(dormers):
            dx = round(x0 + top_in + 8 + i * step)
            dy = eave_y - h + max(6, h // 3)
            c.rect(dx - 5, dy - 2, 10, 13, LIMESTONE[2]); c.rect(dx - 6, dy - 3, 12, 2, LIMESTONE[0])
            c.rect(dx - 3, dy + 1, 6, 8, GLASS_SKY[4])
            c.rect(dx, dy + 1, 1, 8, LIMESTONE[1])


# ------------------------------------------------------------------ 1. Capitol & Federal Mall (DC / Republics)

def paint_capitol_main(seed=4101):
    b = GovBuilding('worksite-gov-capitol-mall-main', 18, 6, 252, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    wy = base - 76
    soft_contact_shadow(c, x0, x1, base, h=5)

    # Flat balustraded stone roof decks on flanking legislative wings
    _flat_roof_deck(c, x0 + 2, wy - 28, b.W - 4, 30, deck=MARBLE, para=MARBLE, seed=seed)

    # Grand classical dome soaring above the central rotunda
    dome_top = _classical_dome(c, cx, wy - 20, rx=34, h=86, stone=MARBLE, rib=LIMESTONE, finial=BRASS)

    # Symmetrical legislative wings + rusticated base story
    _ashlar_wall(c, x0 + 2, wy, b.W - 4, 76, stone=MARBLE, rusticated_h=24, seed=seed + 1)

    # Tall arched piano-nobile & ground windows across both wings
    for wx in (x0 + 14, x0 + 34, x0 + 54, x0 + 74, x1 - 84, x1 - 64, x1 - 44, x1 - 24):
        _tall_window(b, wx, wy + 12, w=10, h=22, arch=True, frame=MARBLE, lit_prob=0.75, seed=seed + wx)
        _tall_window(b, wx, wy + 44, w=10, h=14, arch=False, frame=LIMESTONE, lit_prob=0.55, seed=seed + wx + 7)
        # Engaged pilasters between windows
        c.rect(wx - 4, wy + 6, 3, 44, MARBLE[0 if wx < cx else 3])

    # Projecting central hexastyle Corinthian portico
    port_w = 104
    px0 = cx - port_w // 2
    c.rect(px0, wy + 2, port_w, 74, MARBLE[3])
    op.cast(c, px0 + 4, wy + 12, port_w - 8, 56, 0.35)
    # Six fluted marble columns across the portico
    for i in range(6):
        col_x = px0 + 8 + round(i * (port_w - 16) / 5)
        fluted_column(c, col_x, wy + 10, base - 10, w=7, r=MARBLE)
    # Grand triangular pediment & entablature
    c.rect(px0 - 4, wy + 2, port_w + 8, 9, MARBLE[1]); c.rect(px0 - 4, wy + 2, port_w + 8, 2, MARBLE[0])
    _pediment(c, cx, wy + 2, hw=port_w // 2 + 5, h=22, stone=MARBLE, tymp=LIMESTONE, boss=BRASS)

    # Broad marble steps & monumental bronze portal
    _grand_portal(b, cx, base - 6, w=38, h=46, arch='round', stone=MARBLE, wood=TEAK_WOOD, lamp=True)
    _steps(c, cx, base + 1, w=58, rows=4, r=MARBLE)
    b.door_ground = base + 1

    # Waving state flag perched cleanly beside the right balustrade
    b.overlay('flag-gov', x1 - 28, wy - 44)
    apply_industrial_finish(b)
    return b


def paint_capitol_wing(seed=4102):
    b = GovBuilding('worksite-gov-capitol-mall-wing', 10, 4, 156, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    wy = base - 68
    soft_contact_shadow(c, x0, x1, base, h=4)

    _flat_roof_deck(c, x0 + 2, wy - 24, b.W - 4, 26, deck=LIMESTONE, para=MARBLE, seed=seed)
    _ashlar_wall(c, x0 + 2, wy, b.W - 4, 68, stone=LIMESTONE, rusticated_h=20, seed=seed + 3)

    for wx in (x0 + 12, x0 + 30, x1 - 40, x1 - 22):
        _tall_window(b, wx, wy + 10, w=10, h=20, arch=True, frame=MARBLE, lit_prob=0.7, seed=seed + wx)
        _tall_window(b, wx, wy + 40, w=10, h=14, arch=False, frame=LIMESTONE, lit_prob=0.5, seed=seed + wx + 9)

    # Tetrastyle classical portico + pediment
    pw = 62
    px0 = cx - pw // 2
    for i in range(4):
        fluted_column(c, px0 + 6 + round(i * (pw - 12) / 3), wy + 10, base - 8, w=6, r=MARBLE)
    _pediment(c, cx, wy + 4, hw=pw // 2 + 4, h=16, stone=MARBLE, tymp=LIMESTONE, boss=BRASS)
    _grand_portal(b, cx, base - 4, w=32, h=42, arch='round', stone=MARBLE, wood=TEAK_WOOD, lamp=True)
    _steps(c, cx, base + 1, w=46, rows=3, r=MARBLE)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 2. Beaux-Arts Palais & Ministry (Paris / Europe)

def paint_beaux_arts_main(seed=4201):
    b = GovBuilding('worksite-gov-beaux-arts-palais-main', 18, 6, 246, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    wy = base - 78
    soft_contact_shadow(c, x0, x1, base, h=5)

    # Steep French slate mansard roofs on wings + towering central pavilion dome
    _mansard_roof(c, x0 + 2, x1 - 2, wy + 2, h=36, r=ROOF_SLATE, trim=BRASS, dormers=6, seed=seed)
    # Central quadrangular Beaux-Arts pavilion dome rising above the roof
    pw = 88
    px0 = cx - pw // 2
    _mansard_roof(c, px0 + 4, px0 + pw - 4, wy - 30, h=48, r=ROOF_SLATE, trim=BRASS, dormers=0, seed=seed + 5)
    # Gilded lantern finial atop central mansard dome
    c.rect(cx - 10, wy - 86, 20, 8, BRASS[2]); c.rect(cx - 10, wy - 86, 20, 2, BRASS[0])
    c.rect(cx - 2, wy - 96, 4, 10, BRASS[1]); c.p(cx, wy - 97, BRASS[0])

    # Warm cream Lutetian limestone facade with rusticated base
    _ashlar_wall(c, x0 + 2, wy, b.W - 4, 78, stone=CREAM, rusticated_h=28, seed=seed + 2)
    # Tall French arched windows with wrought-iron balustrades
    for wx in (x0 + 14, x0 + 36, x0 + 58, x0 + 80, x1 - 90, x1 - 68, x1 - 46, x1 - 24):
        _tall_window(b, wx, wy + 12, w=11, h=24, arch=True, frame=LIMESTONE, lit_prob=0.80, seed=seed + wx)
        # Gilt-tipped wrought iron balcony rail
        c.rect(wx - 2, wy + 33, 15, 4, IRON[4]); c.rect(wx - 2, wy + 33, 15, 1, BRASS[1])
        _tall_window(b, wx, wy + 47, w=11, h=16, arch=True, frame=LIMESTONE, lit_prob=0.60, seed=seed + wx + 3)

    # Central projecting Beaux-Arts pavilion with paired columns & gilded clock pediment
    c.rect(px0, wy - 4, pw, 82, CREAM[1])
    op.cast(c, px0 - 3, wy, 3, 78, 0.25)
    op.cast(c, px0 + pw, wy, 3, 78, 0.35)
    for col_x in (px0 + 8, px0 + 18, px0 + pw - 18, px0 + pw - 8):
        fluted_column(c, col_x, wy + 8, base - 2, w=6, r=LIMESTONE)
    # Segmental curved Beaux-Arts clock pediment
    for dy in range(18):
        t = dy / 17.0
        hw = round((pw // 2 - 4) * math.sqrt(max(0.0, 1.0 - (1.0 - t) ** 2)))
        yy = wy - 18 + dy
        for dx in range(-hw, hw + 1):
            rim = abs(dx) >= hw - 3 or dy < 3
            c.p(cx + dx, yy, LIMESTONE[0 if (rim and dx < 0) else 2 if rim else 3])
    clock_face(c, cx, wy - 4, R=8)
    _grand_portal(b, cx, base - 4, w=38, h=46, arch='round', stone=LIMESTONE, wood=TIMBER_OAK, lamp=True)
    _steps(c, cx, base + 1, w=54, rows=3, r=LIMESTONE)

    b.overlay('flag-gov', cx + pw // 2 - 6, wy - 68)
    apply_industrial_finish(b)
    return b


def paint_beaux_arts_wing(seed=4202):
    b = GovBuilding('worksite-gov-beaux-arts-palais-wing', 10, 4, 156, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    wy = base - 68
    soft_contact_shadow(c, x0, x1, base, h=4)

    _mansard_roof(c, x0 + 2, x1 - 2, wy + 2, h=30, r=ROOF_SLATE, trim=BRASS, dormers=3, seed=seed)
    _ashlar_wall(c, x0 + 2, wy, b.W - 4, 68, stone=CREAM, rusticated_h=24, seed=seed + 1)
    for wx in (x0 + 14, x0 + 34, x1 - 45, x1 - 25):
        _tall_window(b, wx, wy + 10, w=10, h=20, arch=True, frame=LIMESTONE, lit_prob=0.75, seed=seed + wx)
        c.rect(wx - 1, wy + 28, 12, 3, IRON[4]); c.rect(wx - 1, wy + 28, 12, 1, BRASS[1])
    _grand_portal(b, cx, base - 2, w=32, h=42, arch='round', stone=LIMESTONE, wood=TIMBER_OAK, lamp=True)
    _steps(c, cx, base + 1, w=44, rows=2, r=LIMESTONE)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 3. Ancient Egyptian Pylon Temple-Palace (Luxor / Thebes)

def paint_egyptian_main(seed=4301):
    b = GovBuilding('worksite-gov-egyptian-karnak-main', 18, 6, 224, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    soft_contact_shadow(c, x0, x1, base, h=5)

    # Sunlit inner hypostyle court & papyrus columns rising behind the twin pylon towers
    court_y = base - 122
    _flat_roof_deck(c, x0 + 28, court_y, b.W - 56, 48, deck=SANDSTONE, para=OCHRE, seed=seed)
    for px in range(x0 + 44, x1 - 40, 26):
        fluted_column(c, px, court_y + 10, court_y + 42, w=8, r=SANDSTONE)
        # Papyrus bell capital painted turquoise & ochre
        c.rect(px - 6, court_y + 8, 12, 4, TURQ_TILE[2]); c.rect(px - 5, court_y + 6, 10, 2, SAFFRON[1])

    # Twin massive battered sandstone pylon towers flanking the central monumental portal
    pylon_h = 104
    py_top = base - pylon_h
    gap_half = 26
    for side, (tx0, tx1) in enumerate(((x0 + 2, cx - gap_half), (cx + gap_half, x1 - 2))):
        tw = tx1 - tx0
        for dy in range(pylon_h):
            t = dy / max(1, pylon_h - 1)
            batter = round((1.0 - t) * 9)
            lx = tx0 + batter
            rx = tx1 - batter
            yy = py_top + dy
            for x in range(lx, rx):
                st = 1 if (x < lx + 12 or dy < 12) else 2 if x < rx - 14 else 3
                if dy % 10 == 0:
                    st = min(5, st + 1)
                elif (x + (dy // 10) * 7) % 19 == 0:
                    st = min(5, st + 1)
                c.p(x, yy, SANDSTONE[st])
            # Crisp torus roll moulding down battered pylon corners
            c.rect(lx, yy, 2, 1, OCHRE[0]); c.rect(rx - 2, yy, 2, 1, SANDSTONE[5])
        # Painted cavetto cornice flaring out across the pylon crown
        cx0 = tx0 + 6
        cw = tw - 12
        c.rect(cx0 - 3, py_top - 8, cw + 6, 9, SANDSTONE[1])
        c.rect(cx0 - 4, py_top - 9, cw + 8, 2, SANDSTONE[0])
        for rx_i in range(cx0 - 1, cx0 + cw + 1, 5):
            col = (LAPIS, CRIMSON, TURQ_TILE, SAFFRON)[((rx_i - cx0) // 5) % 4]
            c.rect(rx_i, py_top - 6, 3, 5, col[2])
        c.rect(cx0 - 2, py_top + 1, cw + 4, 2, SANDSTONE[4])
        # Incised painted hieroglyphic frieze register across mid-pylon
        ry = py_top + 34
        c.rect(tx0 + 12, ry, tw - 24, 24, SANDSTONE[3])
        for gx in range(tx0 + 18, tx1 - 22, 16):
            c.rect(gx, ry + 4, 6, 16, CRIMSON[2 if side == 0 else 3])
            c.rect(gx + 1, ry + 2, 4, 3, SAFFRON[1])
            c.rect(gx + 8, ry + 6, 4, 12, LAPIS[2])
        # Two vertical recessed flagstaff grooves + tall crimson cedar masts
        for fx in (tx0 + tw // 3, tx0 + (tw * 2) // 3):
            c.rect(fx - 2, py_top + 6, 5, pylon_h - 8, SANDSTONE[4])
            c.rect(fx - 1, py_top - 32, 3, pylon_h + 26, CRIMSON[3])
            c.rect(fx - 1, py_top - 32, 1, pylon_h + 26, CRIMSON[1])
            c.rect(fx - 2, py_top - 35, 5, 3, BRASS[0])

    # Central stone bridge lintel with winged solar disc above the monumental gateway
    ly = py_top + 30
    c.rect(cx - gap_half - 2, ly - 8, gap_half * 2 + 4, 16, SANDSTONE[1])
    c.rect(cx - gap_half - 4, ly - 10, gap_half * 2 + 8, 3, SANDSTONE[0])
    # Winged sun disc (crimson solar orb + turquoise/gold outspread wings)
    c.rect(cx - 18, ly - 3, 36, 5, TURQ_TILE[2]); c.rect(cx - 14, ly - 4, 28, 2, SAFFRON[1])
    c.rect(cx - 4, ly - 5, 8, 7, CRIMSON[1]); c.rect(cx - 2, ly - 4, 4, 4, SAFFRON[0])

    # Deep shadowed doorway + twin seated colossal granite pharaoh statues flanking the gate!
    _grand_portal(b, cx, base, w=38, h=58, arch='flat', stone=SANDSTONE, wood=TEAK_WOOD, lamp=True)
    for sx in (cx - gap_half - 10, cx + gap_half + 10):
        # Pedestal + seated granite colossus with nemes headdress
        c.rect(sx - 8, base - 10, 16, 10, GRANITE[2]); c.rect(sx - 9, base - 11, 18, 2, GRANITE[0])
        c.rect(sx - 6, base - 30, 12, 20, GRANITE[3]); c.rect(sx - 5, base - 30, 5, 18, GRANITE[1])
        c.rect(sx - 5, base - 41, 10, 11, LAPIS[2]); c.rect(sx - 3, base - 39, 6, 7, OCHRE[2])
        c.rect(sx - 5, base - 41, 10, 2, SAFFRON[0])  # royal uraeus crown

    # Fluttering temple flagstaff banners & live braziers
    b.overlay('flag-imperial', x0 + 38, py_top - 36)
    b.overlay('flame-brazier', cx - gap_half - 22, base - 20)
    b.overlay('flame-brazier', cx + gap_half + 10, base - 20)
    apply_industrial_finish(b)
    return b


def paint_egyptian_wing(seed=4302):
    b = GovBuilding('worksite-gov-egyptian-karnak-wing', 10, 4, 142, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    wy = base - 64
    soft_contact_shadow(c, x0, x1, base, h=4)

    _flat_roof_deck(c, x0 + 4, wy - 18, b.W - 8, 20, deck=SANDSTONE, para=OCHRE, seed=seed)
    _ashlar_wall(c, x0 + 4, wy, b.W - 8, 64, stone=SANDSTONE, rusticated_h=0, seed=seed + 1)
    # Painted cavetto cornice
    c.rect(x0, wy - 6, b.W, 7, SANDSTONE[1]); c.rect(x0 - 1, wy - 7, b.W + 2, 2, SANDSTONE[0])
    for rx_i in range(x0 + 4, x1 - 4, 6):
        c.rect(rx_i, wy - 4, 3, 4, (TURQ_TILE, CRIMSON, SAFFRON, LAPIS)[((rx_i - x0) // 6) % 4][2])
    # Papyrus colonnade across the front
    for px in (x0 + 16, x0 + 38, x1 - 38, x1 - 16):
        fluted_column(c, px, wy + 8, base, w=7, r=SANDSTONE)
        c.rect(px - 5, wy + 6, 10, 4, TURQ_TILE[2])
    _grand_portal(b, cx, base, w=32, h=44, arch='flat', stone=SANDSTONE, wood=TEAK_WOOD, lamp=True)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 4. Imperial East Asian Palace Hall (Beijing / Kyoto / Seoul)

def paint_sinitic_main(seed=4401):
    b = GovBuilding('worksite-gov-imperial-sinitic-main', 18, 6, 236, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    soft_contact_shadow(c, x0, x1, base, h=5)

    # Triple-tiered carved white marble sumeru terrace plinth!
    plinth_h = 28
    py = base - plinth_h
    for tier, (inset, th) in enumerate(((12, 10), (6, 9), (0, 9))):
        ty = py + tier * 9
        c.rect(x0 + inset, ty, b.W - inset * 2, th, MARBLE[1 if tier == 0 else 2])
        c.rect(x0 + inset, ty, b.W - inset * 2, 2, MARBLE[0])
        c.rect(x0 + inset, ty + th - 2, b.W - inset * 2, 2, MARBLE[4])
        # Carved marble balustrade posts along each terrace tier
        for bx in range(x0 + inset + 4, x1 - inset - 4, 10):
            c.rect(bx, ty - 3, 2, 4, MARBLE[0])

    # Deep vermilion imperial timber hall with turquoise-and-gold dougong bracket frieze
    wall_h = 56
    wy = py - wall_h
    c.rect(x0 + 16, wy, b.W - 32, wall_h, VERMILION[3])
    op.cast(c, x0 + 16, wy, b.W - 32, 8, 0.45)
    # Ornate turquoise/cobalt/gold dougong bracket band directly under lower eaves
    c.rect(x0 + 14, wy + 2, b.W - 28, 10, COBALT_TILE[3])
    for bx in range(x0 + 18, x1 - 18, 8):
        c.rect(bx, wy + 4, 5, 5, TURQ_TILE[2])
        c.rect(bx + 1, wy + 5, 3, 2, IMPERIAL_GOLD[0])

    # Vermilion colonnade & warm golden lattice doors across the hall facade
    for col_x in range(x0 + 22, x1 - 18, 24):
        if abs(col_x - cx) < 22:
            continue
        c.rect(col_x - 3, wy + 12, 6, wall_h - 12, VERMILION[2])
        c.rect(col_x - 3, wy + 12, 2, wall_h - 12, VERMILION[0])
        c.rect(col_x + 2, wy + 12, 1, wall_h - 12, VERMILION[5])
        c.rect(col_x - 4, py - 4, 8, 4, MARBLE[2])  # stone column drum
    for wx in (x0 + 32, x0 + 56, x0 + 80, x1 - 92, x1 - 68, x1 - 44):
        c.rect(wx, wy + 18, 14, 28, DARK_OAK[4])
        c.rect(wx + 2, wy + 20, 10, 22, IMPERIAL_GOLD[2])
        for ly in range(wy + 24, wy + 40, 4):
            c.rect(wx + 2, ly, 10, 1, VERMILION[4])
        b.lit(wx + 2, wy + 20, 10, 22, 'warm')

    # Sweeping double-eave imperial-yellow glazed hip-and-gable roof (irimoya)!
    stardew_irimoya_roof(b, x0 + 2, x1 - 2, wy + 4, rise=34, r=IMPERIAL_GOLD, seed=seed)
    # Upper recessed clerestory tier + soaring upper imperial roof!
    uy = wy - 32
    c.rect(x0 + 38, uy - 16, b.W - 76, 18, VERMILION[3])
    c.rect(x0 + 38, uy - 14, b.W - 76, 6, COBALT_TILE[3])
    stardew_irimoya_roof(b, x0 + 26, x1 - 26, uy - 14, rise=36, r=IMPERIAL_GOLD, seed=seed + 5)
    # Golden chiwen dragon ridge finials
    for rx_i in (x0 + 52, x1 - 56):
        c.rect(rx_i, uy - 54, 6, 8, BRASS[1]); c.rect(rx_i + 1, uy - 56, 4, 3, BRASS[0])

    # Central imperial throne-axis portal & white marble carved dragon ramp (danbi)
    _grand_portal(b, cx, py + 2, w=38, h=44, arch='flat', stone=IMPERIAL_GOLD, wood=VERMILION, lamp=True)
    _steps(c, cx, base + 1, w=60, rows=5, r=MARBLE)
    # Central imperial marble relief ramp down the center of the steps
    c.rect(cx - 8, py + 2, 16, plinth_h - 1, MARBLE[0])
    for ry in range(py + 5, base - 2, 5):
        c.rect(cx - 5, ry, 10, 2, MARBLE[3])

    b.overlay('bazaar-lanterns', cx - 24, wy + 10)
    apply_industrial_finish(b)
    return b


def paint_sinitic_wing(seed=4402):
    b = GovBuilding('worksite-gov-imperial-sinitic-wing', 10, 4, 152, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    py = base - 14
    wy = py - 48
    soft_contact_shadow(c, x0, x1, base, h=4)

    # White marble plinth
    c.rect(x0 + 4, py, b.W - 8, 14, MARBLE[2]); c.rect(x0 + 4, py, b.W - 8, 2, MARBLE[0])
    # Vermilion pavilion body + turquoise bracket band
    c.rect(x0 + 10, wy, b.W - 20, 48, VERMILION[3])
    c.rect(x0 + 8, wy + 2, b.W - 16, 8, COBALT_TILE[3])
    for wx in (x0 + 18, x0 + 38, x1 - 48, x1 - 28):
        c.rect(wx, wy + 14, 11, 22, IMPERIAL_GOLD[2])
        b.lit(wx + 1, wy + 15, 9, 20, 'warm')
    stardew_irimoya_roof(b, x0 + 2, x1 - 2, wy + 4, rise=34, r=IMPERIAL_GOLD, seed=seed)
    _grand_portal(b, cx, py + 2, w=32, h=40, arch='flat', stone=IMPERIAL_GOLD, wood=VERMILION, lamp=True)
    _steps(c, cx, base + 1, w=44, rows=3, r=MARBLE)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 5. Greco-Roman Imperial Capitolium & Forum Basilica

def paint_classical_forum_main(seed=4501):
    b = GovBuilding('worksite-gov-classical-forum-main', 18, 6, 224, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    py = base - 18
    wy = py - 68
    soft_contact_shadow(c, x0, x1, base, h=5)

    # Flanking colonnaded travertine wings with terracotta hip roofs
    stardew_hip_roof(b, x0 + 2, x1 - 2, wy + 6, rise=28, hip=14, cover='plain', r=TERRACOTTA, wear=0.22, seed=seed)
    # Central raised cella terracotta roof rising behind the monumental pediment
    stardew_hip_roof(b, cx - 64, cx + 64, wy - 12, rise=34, hip=12, cover='plain', r=TERRACOTTA, wear=0.18, seed=seed + 2)

    # High podium base
    c.rect(x0 + 4, py, b.W - 8, 18, TRAVERTINE[2]); c.rect(x0 + 4, py, b.W - 8, 2, TRAVERTINE[0])
    # Shaded Pompeian-red & marble cella wall behind colonnade
    _ashlar_wall(c, x0 + 6, wy, b.W - 12, 68, stone=TRAVERTINE, rusticated_h=0, seed=seed + 1)
    c.rect(cx - 56, wy + 12, 112, 56, POMP_RED[4])
    op.cast(c, cx - 56, wy + 12, 112, 12, 0.45)

    # Twelve fluted marble Corinthian columns spanning the entire facade & central hexastyle portico
    for col_x in (x0 + 14, x0 + 36, x0 + 58, cx - 50, cx - 32, cx - 16, cx + 16, cx + 32, cx + 50, x1 - 58, x1 - 36, x1 - 14):
        fluted_column(c, col_x, wy + 10, py, w=7, r=MARBLE)
    # Entablature & carved metope frieze
    c.rect(x0 + 4, wy + 2, b.W - 8, 9, MARBLE[1]); c.rect(x0 + 4, wy + 2, b.W - 8, 2, MARBLE[0])
    for fx in range(x0 + 10, x1 - 10, 10):
        c.rect(fx, wy + 5, 4, 4, POMP_RED[2])

    # Monumental central triangular pediment with gilded eagle & acroteria
    _pediment(c, cx, wy + 2, hw=60, h=26, stone=MARBLE, tymp=POMP_RED, boss=BRASS)
    for ax in (cx - 60, cx + 56):
        c.rect(ax, wy - 4, 4, 6, BRASS[1])

    _grand_portal(b, cx, py + 2, w=38, h=48, arch='flat', stone=MARBLE, wood=BRASS, lamp=True)
    _steps(c, cx, base + 1, w=96, rows=5, r=MARBLE)
    b.overlay('flame-brazier', cx - 64, py - 12)
    b.overlay('flame-brazier', cx + 52, py - 12)
    apply_industrial_finish(b)
    return b


def paint_classical_forum_wing(seed=4502):
    b = GovBuilding('worksite-gov-classical-forum-wing', 10, 4, 146, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    py = base - 10
    wy = py - 56
    soft_contact_shadow(c, x0, x1, base, h=4)

    stardew_hip_roof(b, x0 + 2, x1 - 2, wy + 4, rise=26, hip=12, cover='plain', r=TERRACOTTA, wear=0.20, seed=seed)
    c.rect(x0 + 4, py, b.W - 8, 10, TRAVERTINE[2]); c.rect(x0 + 4, py, b.W - 8, 2, TRAVERTINE[0])
    c.rect(x0 + 6, wy, b.W - 12, 56, POMP_RED[4])
    op.cast(c, x0 + 6, wy, b.W - 12, 10, 0.45)
    for px in (x0 + 14, x0 + 34, x0 + 54, x1 - 54, x1 - 34, x1 - 14):
        fluted_column(c, px, wy + 8, py, w=6, r=MARBLE)
    c.rect(x0 + 4, wy + 2, b.W - 8, 7, MARBLE[1]); c.rect(x0 + 4, wy + 2, b.W - 8, 2, MARBLE[0])
    _grand_portal(b, cx, py + 2, w=32, h=42, arch='flat', stone=MARBLE, wood=TIMBER_OAK, lamp=True)
    _steps(c, cx, base + 1, w=48, rows=3, r=MARBLE)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 6. Islamic / Persian / Mughal Imperial Divan & Grand Iwan

def paint_divan_main(seed=4601):
    b = GovBuilding('worksite-gov-imperial-divan-main', 18, 6, 242, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    wy = base - 76
    soft_contact_shadow(c, x0, x1, base, h=5)

    # Terraced sandstone roof deck + flanking domed chhatri pavilions
    _flat_roof_deck(c, x0 + 4, wy - 20, b.W - 8, 22, deck=SANDSTONE, para=LIMESTONE, seed=seed)
    # Soaring ribbed turquoise imperial dome behind the grand pishtaq iwan!
    ribbed_dome(c, cx, wy - 16, rx=34, rise=56, r=TURQ_TILE, ribs=9, finial=BRASS)
    # Twin corner chhatri kiosks crowning the palace wings
    chhatri_kiosk(c, x0 + 26, wy - 16, stone=MARBLE, dome_r=TURQ_TILE)
    chhatri_kiosk(c, x1 - 26, wy - 16, stone=MARBLE, dome_r=TURQ_TILE)

    # Warm carved sandstone & marble facade with pointed-arch royal loggias
    _ashlar_wall(c, x0 + 4, wy, b.W - 8, 76, stone=SANDSTONE, rusticated_h=0, seed=seed + 1)
    # Crenellated rooftop merlons
    for mx in range(x0 + 6, x1 - 8, 8):
        if abs(mx - cx) < 38:
            continue
        c.rect(mx, wy - 5, 5, 5, MARBLE[1]); c.rect(mx + 1, wy - 7, 3, 2, MARBLE[0])

    # Symmetrical cusped/pointed arch gallery bays with glowing interior lamps
    for ax in (x0 + 18, x0 + 46, x0 + 74, x1 - 92, x1 - 64, x1 - 36):
        _tall_window(b, ax, wy + 12, w=16, h=22, arch=True, frame=MARBLE, lit_prob=0.75, seed=seed + ax)
        c.rect(ax - 1, wy + 10, 18, 4, TURQ_TILE[2])
        _tall_window(b, ax, wy + 44, w=16, h=24, arch=True, frame=SANDSTONE, lit_prob=0.60, seed=seed + ax + 5)

    # Monumental soaring turquoise-and-cobalt tiled Pishtaq Iwan gateway!
    iw = 76
    ix0 = cx - iw // 2
    iy = wy - 28
    c.rect(ix0, iy, iw, base - iy, COBALT_TILE[3])
    glazed_iwan_tilework(c, ix0 + 3, iy + 3, iw - 6, base - iy - 4, border=COBALT_TILE, accent=TURQ_TILE, gold=SAFFRON)
    c.rect(ix0 - 2, iy - 3, iw + 4, 4, MARBLE[1]); c.rect(ix0 - 2, iy - 3, iw + 4, 1, MARBLE[0])
    # Slender twin gilded finials flanking the pishtaq frame
    for fx in (ix0 - 2, ix0 + iw - 2):
        c.rect(fx, iy - 22, 4, 22, MARBLE[1])
        c.rect(fx, iy - 26, 4, 4, TURQ_TILE[1]); c.p(fx + 1, iy - 28, BRASS[0])

    _grand_portal(b, cx, base - 2, w=40, h=54, arch='pointed', stone=MARBLE, wood=TEAK_WOOD, lamp=True)
    _steps(c, cx, base + 1, w=56, rows=3, r=MARBLE)
    b.overlay('bazaar-lanterns', cx - 24, base - 46)
    apply_industrial_finish(b)
    return b


def paint_divan_wing(seed=4602):
    b = GovBuilding('worksite-gov-imperial-divan-wing', 10, 4, 152, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    wy = base - 64
    soft_contact_shadow(c, x0, x1, base, h=4)

    _flat_roof_deck(c, x0 + 4, wy - 16, b.W - 8, 18, deck=SANDSTONE, para=MARBLE, seed=seed)
    ribbed_dome(c, cx, wy - 12, rx=18, rise=30, r=TURQ_TILE, ribs=7, finial=BRASS)
    _ashlar_wall(c, x0 + 4, wy, b.W - 8, 64, stone=SANDSTONE, rusticated_h=0, seed=seed + 2)
    for ax in (x0 + 14, x0 + 36, x1 - 48, x1 - 26):
        _tall_window(b, ax, wy + 12, w=12, h=22, arch=True, frame=MARBLE, lit_prob=0.7, seed=seed + ax)
        c.rect(ax - 1, wy + 10, 14, 3, TURQ_TILE[2])
    _grand_portal(b, cx, base - 2, w=32, h=44, arch='pointed', stone=MARBLE, wood=TEAK_WOOD, lamp=True)
    _steps(c, cx, base + 1, w=44, rows=2, r=MARBLE)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 7. Mesoamerican / Andean Stepped Ceremonial Palace

def paint_meso_main(seed=4701):
    b = GovBuilding('worksite-gov-meso-ceremonial-main', 18, 6, 226, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    soft_contact_shadow(c, x0, x1, base, h=5)

    # Three monumental stepped lime-stuccoed talud-tablero tiers with cinnabar/ochre friezes!
    tiers = [
        (x0 + 2, x1 - 2, base - 46, 46),
        (x0 + 24, x1 - 24, base - 82, 36),
        (x0 + 46, x1 - 46, base - 114, 32),
    ]
    for idx, (tx0, tx1, ty, th) in enumerate(tiers):
        tw = tx1 - tx0
        _ashlar_wall(c, tx0, ty, tw, th, stone=LIMESTONE, rusticated_h=0, seed=seed + idx * 7)
        # Tablero inset framed in lime stucco & painted cinnabar/tezontle band
        c.rect(tx0 + 6, ty + 6, tw - 12, 12, TEZONTLE[2 if idx % 2 == 0 else 3])
        c.rect(tx0 + 4, ty + 4, tw - 8, 2, MARBLE[0])
        c.rect(tx0 + 4, ty + 18, tw - 8, 2, LIMESTONE[4])
        for gx in range(tx0 + 12, tx1 - 14, 14):
            c.rect(gx, ty + 8, 6, 8, OCHRE[1])
            c.rect(gx + 2, ty + 10, 2, 4, TEZONTLE[4])
        # Crisp top deck lip
        c.rect(tx0 - 2, ty - 2, tw + 4, 3, MARBLE[0])

    # Twin summit sanctuaries (rain shrine in turquoise-blue + solar shrine in crimson/ochre)
    top_y = base - 114
    for sx, accent in ((cx - 34, TURQ_TILE), (cx + 34, CRIMSON)):
        sw = 44
        sh = 38
        sy = top_y - sh
        c.rect(sx - sw // 2, sy, sw, sh, LIMESTONE[1])
        c.rect(sx - sw // 2 - 2, sy - 6, sw + 4, 10, accent[2])
        c.rect(sx - sw // 2 - 3, sy - 7, sw + 6, 2, accent[0])
        # Pierced roof comb merlons
        for mx in range(sx - sw // 2 + 2, sx + sw // 2 - 4, 7):
            c.rect(mx, sy - 14, 4, 7, MARBLE[1]); c.rect(mx + 1, sy - 15, 2, 2, MARBLE[0])
        # Dark sanctuary doorway
        c.rect(sx - 8, top_y - 22, 16, 22, PLUM_SHADE[6])
        c.rect(sx - 10, top_y - 24, 20, 3, accent[1])

    # Sweeping central balustraded stone staircase climbing all three tiers
    stair_w = 56
    for y in range(top_y, base + 1, 3):
        t = (y - top_y) / max(1, base - top_y)
        hw = stair_w // 2 + round(t * 10)
        c.rect(cx - hw, y, hw * 2, 3, LIMESTONE[1 if (y // 3) % 2 == 0 else 2])
        c.rect(cx - hw, y, hw * 2, 1, MARBLE[0])
        # Heavy stucco alfarda balustrades
        c.rect(cx - hw - 5, y, 6, 3, MARBLE[1]); c.rect(cx - hw - 5, y, 2, 3, MARBLE[0])
        c.rect(cx + hw - 1, y, 6, 3, LIMESTONE[3]); c.rect(cx + hw + 4, y, 1, 3, LIMESTONE[5])

    # Ground-level royal council/audience portal nestled into the lower terrace axis
    _grand_portal(b, cx, base, w=36, h=42, arch='flat', stone=MARBLE, wood=TEZONTLE, lamp=True)
    b.overlay('flame-brazier', cx - 50, top_y - 16)
    b.overlay('flame-brazier', cx + 38, top_y - 16)
    apply_industrial_finish(b)
    return b


def paint_meso_wing(seed=4702):
    b = GovBuilding('worksite-gov-meso-ceremonial-wing', 10, 4, 142, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    py = base - 12
    wy = py - 50
    soft_contact_shadow(c, x0, x1, base, h=4)

    _flat_roof_deck(c, x0 + 4, wy - 16, b.W - 8, 18, deck=LIMESTONE, para=MARBLE, seed=seed)
    c.rect(x0 + 4, py, b.W - 8, 12, LIMESTONE[2]); c.rect(x0 + 4, py, b.W - 8, 2, MARBLE[0])
    _ashlar_wall(c, x0 + 6, wy, b.W - 12, 50, stone=LIMESTONE, rusticated_h=0, seed=seed + 1)
    # Bold crimson frieze band & roof merlons
    c.rect(x0 + 4, wy + 2, b.W - 8, 11, CRIMSON[2]); c.rect(x0 + 4, wy + 2, b.W - 8, 2, MARBLE[0])
    for mx in range(x0 + 8, x1 - 10, 10):
        c.rect(mx, wy - 6, 5, 6, MARBLE[1]); c.rect(mx + 1, wy - 8, 3, 2, MARBLE[0])
    for px in (x0 + 18, x0 + 38, x1 - 38, x1 - 18):
        c.rect(px - 3, wy + 14, 6, py - (wy + 14), MARBLE[1])
        c.rect(px + 2, wy + 14, 2, py - (wy + 14), LIMESTONE[4])
    _grand_portal(b, cx, py + 2, w=32, h=40, arch='flat', stone=MARBLE, wood=TEZONTLE, lamp=True)
    _steps(c, cx, base + 1, w=44, rows=3, r=LIMESTONE)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 8. Modernist / Contemporary Parliament & Civic Plaza

def paint_modern_civic_main(seed=4801):
    b = GovBuilding('worksite-gov-modern-civic-main', 18, 6, 232, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    wy = base - 74
    soft_contact_shadow(c, x0, x1, base, h=5)

    # Clean architectural white-concrete roof terrace with solar array
    _flat_roof_deck(c, x0 + 2, wy - 28, b.W - 4, 30, deck=ROOF_WHITE, para=MARBLE, seed=seed)
    solar_array(c, x0 + 16, wy - 22, x0 + 70, wy - 8, rows=2)

    # Sculptural modernist council-chamber saucer dome (left-center) + sleek glass secretariat slab (right-center)!
    # 1. White concrete parabolic saucer dome
    scx = cx - 44
    sy_base = wy - 14
    for dy in range(34):
        t = dy / 33.0
        rx = round(38 * math.sin(t * math.pi * 0.5 + 0.22))
        yy = sy_base - 34 + dy
        for dx in range(-rx, rx + 1):
            nx = dx / max(1.0, rx)
            st = 0 if (nx < -0.35 and t < 0.7) else 1 if nx < 0.15 else 2 if nx < 0.6 else 3
            c.p(scx + dx, yy, WHITE[st])
    c.rect(scx - 40, sy_base - 2, 80, 4, CONC_RAW[1])

    # 2. Sleek glass-and-white-concrete legislative tower rising right of center
    tx0 = cx + 18
    tw = 68
    th = 64
    ty = wy - th - 6
    c.rect(tx0, ty, tw, th, WHITE[1]); c.rect(tx0, ty, tw, 3, WHITE[0])
    c.rect(tx0 + 4, ty + 6, tw - 8, th - 10, SKY_GLASS[3])
    for fy in range(ty + 14, ty + th - 6, 10):
        c.rect(tx0 + 4, fy, tw - 8, 2, WHITE[1])
        for fx in range(tx0 + 8, tx0 + tw - 12, 12):
            if h2(fx, fy, seed) < 0.65:
                b.lit(fx, fy - 7, 8, 6, 'warm')
    for vx in range(tx0 + 14, tx0 + tw - 6, 12):
        c.rect(vx, ty + 6, 2, th - 10, WHITE[2])

    # Luminous curtain-wall glass facade wrapped in rhythmic sculpted white-concrete brise-soleil arches!
    c.rect(x0 + 2, wy, b.W - 4, 74, SKY_GLASS[4])
    op.cast(c, x0 + 2, wy, b.W - 4, 10, 0.35)
    # Lit interior floors glowing through the curtain wall
    for floor_y in (wy + 12, wy + 34, wy + 52):
        c.rect(x0 + 6, floor_y + 12, b.W - 12, 2, WHITE[1])
        for gx in range(x0 + 10, x1 - 16, 18):
            if abs(gx - cx) < 22:
                continue
            c.rect(gx, floor_y, 12, 11, SKY_GLASS[2 if gx < cx else 3])
            if h2(gx, floor_y, seed + 3) < 0.72:
                b.lit(gx + 1, floor_y + 1, 10, 9, 'warm')
    # Iconic sweeping white concrete Niemeyer-style parabolic arcade piers along the front!
    c.rect(x0, wy - 2, b.W, 6, WHITE[0]); c.rect(x0, wy + 3, b.W, 2, CONC_RAW[3])
    for px in range(x0 + 8, x1 - 4, 24):
        if abs(px - cx) < 20:
            continue
        for dy in range(66):
            t = dy / 65.0
            hw = 2 + round(abs(t - 0.55) * 3.5)
            c.rect(px - hw, wy + 5 + dy, hw * 2, 1, WHITE[0 if dy < 20 else 1])
            c.p(px + hw, wy + 5 + dy, CONC_RAW[3])

    # Cantilevered glass-and-concrete ceremonial entrance canopy + steps
    c.rect(cx - 32, base - 50, 64, 5, WHITE[0]); c.rect(cx - 32, base - 45, 64, 2, CONC_RAW[3])
    op.cast(c, cx - 30, base - 43, 60, 7, 0.42)
    _grand_portal(b, cx, base - 4, w=40, h=42, arch='flat', stone=WHITE, wood=SKY_GLASS, lamp=True)
    _steps(c, cx, base + 1, w=68, rows=4, r=TRAVERTINE)

    b.overlay('flag-gov', x0 + 12, wy - 44)
    apply_industrial_finish(b)
    return b


def paint_modern_civic_wing(seed=4802):
    b = GovBuilding('worksite-gov-modern-civic-wing', 10, 4, 148, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    wy = base - 64
    soft_contact_shadow(c, x0, x1, base, h=4)

    _flat_roof_deck(c, x0 + 2, wy - 20, b.W - 4, 22, deck=ROOF_WHITE, para=WHITE, seed=seed)
    solar_array(c, x0 + 14, wy - 16, x0 + 56, wy - 4, rows=2)
    c.rect(x0 + 2, wy, b.W - 4, 64, SKY_GLASS[4])
    c.rect(x0, wy - 2, b.W, 5, WHITE[0]); c.rect(x0, wy + 3, b.W, 2, CONC_RAW[3])
    for floor_y in (wy + 10, wy + 32):
        c.rect(x0 + 6, floor_y + 12, b.W - 12, 2, WHITE[1])
        for gx in range(x0 + 10, x1 - 14, 16):
            if abs(gx - cx) < 18:
                continue
            c.rect(gx, floor_y, 11, 10, SKY_GLASS[2])
            if h2(gx, floor_y, seed) < 0.7:
                b.lit(gx + 1, floor_y + 1, 9, 8, 'warm')
    for px in range(x0 + 8, x1 - 4, 20):
        if abs(px - cx) < 18:
            continue
        c.rect(px - 2, wy + 4, 4, 60, WHITE[1]); c.rect(px + 2, wy + 4, 1, 60, CONC_RAW[3])
    c.rect(cx - 24, base - 46, 48, 4, WHITE[0])
    _grand_portal(b, cx, base - 3, w=32, h=40, arch='flat', stone=WHITE, wood=SKY_GLASS, lamp=True)
    _steps(c, cx, base + 1, w=48, rows=3, r=TRAVERTINE)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 9. Colonial / Iberian / Statehouse Palacio & Cabildo

def paint_colonial_main(seed=4901):
    b = GovBuilding('worksite-gov-civic-colonial-main', 18, 6, 234, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    wy = base - 76
    soft_contact_shadow(c, x0, x1, base, h=5)

    # Warm terracotta hipped tile roof across the long colonial palacio range
    stardew_hip_roof(b, x0 + 2, x1 - 2, wy + 4, rise=30, hip=16, cover='plain', r=TERRACOTTA, wear=0.18, seed=seed)
    # Central baroque-classical stone clock belfry & tiled cupola rising above the roofline!
    bw = 62
    bx0 = cx - bw // 2
    by = wy - 56
    _ashlar_wall(c, bx0 + 8, by + 16, bw - 16, 44, stone=CREAM, rusticated_h=0, seed=seed + 2)
    c.rect(bx0 + 4, by + 14, bw - 8, 4, LIMESTONE[0])
    # Scroll volutes flanking the clock tower
    for sx in (bx0, bx0 + bw - 8):
        c.rect(sx, by + 26, 8, 28, CREAM[2]); c.rect(sx + 1, by + 24, 6, 4, LIMESTONE[0])
    clock_face(c, cx, by + 32, R=8)
    ribbed_dome(c, cx, by + 14, rx=16, rise=22, r=VERDIGRIS, ribs=7, finial=BRASS)

    # Sun-warmed ochre/cream stucco facade with stone quoins & deep ground-floor portales arcade!
    _ashlar_wall(c, x0 + 2, wy, b.W - 4, 76, stone=OCHRE, rusticated_h=0, seed=seed + 1)
    c.rect(x0 + 2, wy, b.W - 4, 4, CREAM[0])
    # Upper gallery windows with wrought-iron colonial balconies
    for wx in (x0 + 16, x0 + 40, x0 + 64, x0 + 88, x1 - 98, x1 - 74, x1 - 50, x1 - 26):
        _tall_window(b, wx, wy + 10, w=11, h=22, arch=True, frame=CREAM, lit_prob=0.72, seed=seed + wx)
        c.rect(wx - 2, wy + 29, 15, 4, IRON[4]); c.rect(wx - 2, wy + 29, 15, 1, IRON[2])
    # Lower arcaded stone portales walk across both flanks (round arched vaults with lit warm sills)
    for ax in (x0 + 14, x0 + 42, x0 + 70, x1 - 92, x1 - 64, x1 - 36):
        acx = ax + 10
        for py in range(wy + 44, base):
            for px in range(ax, ax + 20):
                if py < wy + 52 and math.hypot(px - acx + 0.5, py - (wy + 52)) > 9.5:
                    continue
                c.p(px, py, LIMESTONE[4] if py >= base - 5 else PLUM_SHADE[6 if py < wy + 56 else 5])
        c.rect(ax - 2, wy + 42, 24, 3, CREAM[1]); c.rect(ax - 2, wy + 42, 24, 1, CREAM[0])
        c.rect(ax - 2, wy + 45, 3, 31, CREAM[2]); c.rect(ax + 19, wy + 45, 3, 31, CREAM[3])
        c.rect(acx - 1, wy + 50, 3, 3, SAFFRON[1])
        if h2(ax, wy, seed) < 0.72:
            b.lit(ax + 4, wy + 50, 12, 18, 'warm')

    # Central stone entrance bay with paired columns & coat-of-arms pediment
    _pediment(c, cx, wy + 4, hw=36, h=18, stone=CREAM, tymp=OCHRE, boss=BRASS)
    for px in (cx - 28, cx + 28):
        fluted_column(c, px, wy + 8, base - 4, w=6, r=CREAM)
    _grand_portal(b, cx, base - 4, w=36, h=46, arch='round', stone=CREAM, wood=TIMBER_OAK, lamp=True)
    _steps(c, cx, base + 1, w=54, rows=3, r=LIMESTONE)

    b.overlay('flag-gov', cx + 32, wy - 44)
    apply_industrial_finish(b)
    return b


def paint_colonial_wing(seed=4902):
    b = GovBuilding('worksite-gov-civic-colonial-wing', 10, 4, 148, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    wy = base - 64
    soft_contact_shadow(c, x0, x1, base, h=4)

    stardew_hip_roof(b, x0 + 2, x1 - 2, wy + 4, rise=26, hip=12, cover='plain', r=TERRACOTTA, wear=0.18, seed=seed)
    _ashlar_wall(c, x0 + 2, wy, b.W - 4, 64, stone=OCHRE, rusticated_h=0, seed=seed + 1)
    for wx in (x0 + 14, x0 + 36, x1 - 46, x1 - 24):
        _tall_window(b, wx, wy + 10, w=10, h=18, arch=True, frame=CREAM, lit_prob=0.7, seed=seed + wx)
        c.rect(wx - 1, wy + 26, 12, 3, IRON[4])
    _grand_portal(b, cx, base - 2, w=32, h=42, arch='round', stone=CREAM, wood=TIMBER_OAK, lamp=True)
    _steps(c, cx, base + 1, w=44, rows=2, r=LIMESTONE)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 10. Sub-Saharan African Monumental Royal & Civic Court

def paint_african_royal_main(seed=5001):
    b = GovBuilding('worksite-gov-african-royal-main', 18, 6, 226, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    wy = base - 80
    soft_contact_shadow(c, x0, x1, base, h=5)

    # Terraced sunlit earthen roof deck behind monumental Sahelian / stone-court facade
    _flat_roof_deck(c, x0 + 10, wy - 20, b.W - 20, 22, deck=SAND_RED, para=OCHRE, seed=seed)

    # Three towering battered earthen/masonry royal pinnacles (central palace tower + flanking corner towers)!
    towers = [
        (cx - 28, cx + 28, wy - 56, 58),
        (x0 + 4, x0 + 46, wy - 36, 38),
        (x1 - 46, x1 - 4, wy - 36, 38),
    ]
    for tidx, (tx0, tx1, ty, th) in enumerate(towers):
        for dy in range(th):
            t = dy / max(1, th - 1)
            inset = round((1.0 - t) * (7 if tidx == 0 else 5))
            lx, rx = tx0 + inset, tx1 - inset
            yy = ty + dy
            for x in range(lx, rx):
                st = 1 if x < lx + 8 else 2 if x < rx - 10 else 3
                c.p(x, yy, SAND_RED[st])
        # Conical earthen crown & ostrich-egg / brass pinnacle finial!
        tcx = (tx0 + tx1) // 2
        c.rect(tcx - 5, ty - 6, 10, 6, SAND_RED[1])
        c.rect(tcx - 3, ty - 11, 6, 5, SAND_RED[0])
        c.rect(tcx - 2, ty - 15, 4, 4, MARBLE[0])  # white pinnacle orb
        # Projecting dark palm-timber toron beams across tower faces
        for by in range(ty + 10, ty + th - 6, 10):
            for bx in range(tx0 + 10, tx1 - 10, 10):
                c.rect(bx, by, 4, 2, DARK_OAK[4]); c.p(bx, by, DARK_OAK[2])

    # Main monumental buttressed facade wall with rhythmic vertical pilasters & toron timbers
    _ashlar_wall(c, x0 + 4, wy, b.W - 8, 80, stone=SAND_RED, rusticated_h=0, seed=seed + 2)
    for bx in range(x0 + 14, x1 - 12, 18):
        if abs(bx - cx) < 26:
            continue
        # Tapered buttress pilaster rising cleanly into a rooftop pinnacle merlon!
        c.rect(bx - 3, wy - 10, 6, 90, SAND_RED[1 if bx < cx else 3])
        c.rect(bx - 3, wy - 10, 2, 90, SAND_RED[0])
        c.rect(bx - 2, wy - 14, 4, 4, OCHRE[0])
        # Projecting timber toron struts
        for ty in (wy + 12, wy + 26, wy + 40):
            c.rect(bx - 5, ty, 3, 2, DARK_OAK[4]); c.rect(bx + 3, ty, 3, 2, DARK_OAK[4])

    # Geometric painted ochre-and-white royal relief band across the upper frieze
    c.rect(x0 + 8, wy + 6, b.W - 16, 8, OCHRE[2])
    for gx in range(x0 + 12, x1 - 14, 10):
        c.rect(gx, wy + 8, 4, 4, MARBLE[1]); c.rect(gx + 5, wy + 8, 3, 4, TEZONTLE[3])

    # Deep shaded pointed-arch audience veranda bays flanking the royal palace gate
    for ax in (x0 + 48, x0 + 76, x1 - 96, x1 - 68):
        acx = ax + 9
        for py in range(wy + 36, base):
            for px in range(ax, ax + 18):
                if py < wy + 44 and abs(px - acx) > max(1, (py - (wy + 36)) + 2):
                    continue
                c.p(px, py, SAND_RED[4] if py >= base - 5 else PLUM_SHADE[6 if py < wy + 52 else 5])
        c.rect(ax - 1, wy + 34, 20, 3, OCHRE[1])
        c.rect(acx - 1, wy + 44, 3, 3, SAFFRON[1])
        b.lit(ax + 4, wy + 44, 10, 20, 'warm')

    _grand_portal(b, cx, base, w=38, h=50, arch='pointed', stone=OCHRE, wood=TEAK_WOOD, lamp=True)
    _steps(c, cx, base + 1, w=56, rows=3, r=SAND_RED)
    b.overlay('flame-brazier', cx - 34, base - 18)
    b.overlay('flame-brazier', cx + 22, base - 18)
    apply_industrial_finish(b)
    return b


def paint_african_royal_wing(seed=5002):
    b = GovBuilding('worksite-gov-african-royal-wing', 10, 4, 144, seed=seed)
    c, cx, base = b.c, b.c.w // 2, b.base
    x0, x1 = b.x0, b.x1
    wy = base - 64
    soft_contact_shadow(c, x0, x1, base, h=4)

    _flat_roof_deck(c, x0 + 4, wy - 16, b.W - 8, 18, deck=SAND_RED, para=OCHRE, seed=seed)
    _ashlar_wall(c, x0 + 4, wy, b.W - 8, 64, stone=SAND_RED, rusticated_h=0, seed=seed + 1)
    for bx in range(x0 + 12, x1 - 10, 18):
        if abs(bx - cx) < 20:
            continue
        c.rect(bx - 3, wy - 8, 6, 72, SAND_RED[1 if bx < cx else 3])
        c.rect(bx - 2, wy - 11, 4, 3, OCHRE[0])
        for ty in (wy + 12, wy + 28):
            c.rect(bx - 4, ty, 3, 2, DARK_OAK[4])
    c.rect(x0 + 8, wy + 6, b.W - 16, 6, OCHRE[2])
    _grand_portal(b, cx, base, w=32, h=42, arch='pointed', stone=OCHRE, wood=TEAK_WOOD, lamp=True)
    _steps(c, cx, base + 1, w=44, rows=2, r=SAND_RED)
    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ Live Animations (Flags & Ceremonial Braziers)

def gov_animations():
    """4-frame live animations for government complexes: waving civic/imperial flags and ceremonial flames."""
    frames = {}

    # 1. Waving civic/republic state flag (24x24)
    for fi in range(4):
        c = C(24, 24)
        c.rect(3, 2, 2, 22, MARBLE[2]); c.rect(3, 2, 1, 22, MARBLE[0])
        c.rect(2, 0, 4, 3, BRASS[1]); c.p(3, 0, BRASS[0])
        for x in range(5, 22):
            t = (x - 5) / 16.0
            wave = round(math.sin(t * 4.4 - fi * math.pi / 2.0) * (1.2 + t * 1.4))
            y0 = 4 + wave
            for dy in range(10):
                if x < 12 and dy < 5:
                    pal = NAVY_FLAG
                else:
                    pal = CRIMSON if dy % 2 == 0 else MARBLE
                st = 0 if dy == 0 else 1 if wave <= 0 else 3
                c.p(x, y0 + dy, pal[st])
        frames[f'animation-flag-gov-{fi}'] = c.im

    # 2. Fluttering ancient crimson-and-gold imperial temple streamer (20x26)
    for fi in range(4):
        c = C(20, 26)
        for x in range(2, 18):
            t = (x - 2) / 15.0
            wave = round(math.sin(t * 4.0 - fi * math.pi / 2.0) * (1.5 + t * 1.6))
            h_band = max(2, round(10 * (1.0 - t * 0.45)))
            y0 = 6 + wave
            for dy in range(h_band):
                pal = SAFFRON if dy in (0, h_band - 1) else CRIMSON
                st = 0 if dy == 0 else 1 if wave <= 0 else 3
                c.p(x, y0 + dy, pal[st])
        frames[f'animation-flag-imperial-{fi}'] = c.im

    # 3. Flickering ceremonial brazier flame & rising ember wisp (14x20)
    for fi in range(4):
        c = C(14, 20)
        # Bronze tripod bowl at bottom
        c.rect(3, 14, 8, 4, BRASS[3]); c.rect(2, 13, 10, 2, BRASS[1])
        c.rect(4, 18, 2, 2, BRASS[4]); c.rect(8, 18, 2, 2, BRASS[4])
        sway = (0, 1, 0, -1)[fi]
        fh = 7 + (fi % 2) * 2
        for dy in range(fh):
            t = dy / max(1, fh - 1)
            hw = max(1, round(3.4 * (1.0 - t * 0.72)))
            fx = 7 + (sway if dy > 2 else 0)
            yy = 12 - dy
            for dx in range(-hw, hw + 1):
                col = WHITE[0] if (dy < 3 and abs(dx) <= 1) else SAFFRON[0 if dy < 5 else 1] if abs(dx) < hw else CRIMSON[1]
                c.p(fx + dx, yy, col)
        c.p(7 - sway, 12 - fh - 1, SAFFRON[0])
        frames[f'animation-flame-brazier-{fi}'] = c.im

    return frames


# ------------------------------------------------------------------ Registry & Painter Adapter

BUILDERS = {
    'worksite-gov-capitol-mall-main': lambda: paint_capitol_main(4101),
    'worksite-gov-capitol-mall-wing': lambda: paint_capitol_wing(4102),
    'worksite-gov-beaux-arts-palais-main': lambda: paint_beaux_arts_main(4201),
    'worksite-gov-beaux-arts-palais-wing': lambda: paint_beaux_arts_wing(4202),
    'worksite-gov-egyptian-karnak-main': lambda: paint_egyptian_main(4301),
    'worksite-gov-egyptian-karnak-wing': lambda: paint_egyptian_wing(4302),
    'worksite-gov-imperial-sinitic-main': lambda: paint_sinitic_main(4401),
    'worksite-gov-imperial-sinitic-wing': lambda: paint_sinitic_wing(4402),
    'worksite-gov-classical-forum-main': lambda: paint_classical_forum_main(4501),
    'worksite-gov-classical-forum-wing': lambda: paint_classical_forum_wing(4502),
    'worksite-gov-imperial-divan-main': lambda: paint_divan_main(4601),
    'worksite-gov-imperial-divan-wing': lambda: paint_divan_wing(4602),
    'worksite-gov-meso-ceremonial-main': lambda: paint_meso_main(4701),
    'worksite-gov-meso-ceremonial-wing': lambda: paint_meso_wing(4702),
    'worksite-gov-modern-civic-main': lambda: paint_modern_civic_main(4801),
    'worksite-gov-modern-civic-wing': lambda: paint_modern_civic_wing(4802),
    'worksite-gov-civic-colonial-main': lambda: paint_colonial_main(4901),
    'worksite-gov-civic-colonial-wing': lambda: paint_colonial_wing(4902),
    'worksite-gov-african-royal-main': lambda: paint_african_royal_main(5001),
    'worksite-gov-african-royal-wing': lambda: paint_african_royal_wing(5002),
}

_CACHE = {}


def build_gov(name):
    if name not in _CACHE:
        _CACHE[name] = BUILDERS[name]()
    return _CACHE[name]


def gov_recipes():
    out = {}
    for name in BUILDERS:
        b = build_gov(name)
        fw, fh = b.fp
        door_cell = max(0, min(fw - 1, (b.door_x - b.x0) // 16))
        out[name] = {
            'label': name.replace('worksite-gov-', '').replace('-', ' ').title(),
            'footprint': [fw, fh],
            'entrance': [door_cell, fh],
            'height': b.c.h,
            'wall': 'limestone',
            'roof': 'gable',
            'roofMaterial': 'tile',
            'attachments': [],
            'opening': 'door',
            'description': 'Monumental government and civic complex.',
            'frontGov': name,
            'front': True,
        }
    return out


class FrontGovPainter:
    def __init__(self, r, material=None):
        b = build_gov(r['frontGov'])
        self.image = b.c.im
        self.night = getattr(b, 'night', None)
        self.w, self.h = self.image.size
        self.anchor_x = b.x0 + b.W // 2
        self.door_x = b.door_x
        self.door_size = b.door_size
        self.door_ground = b.door_ground
        self.bottom = b.base + 1
        self.smoke = b.smoke
        self.overlays = b.overlays

    def render(self):
        return self.image


if __name__ == '__main__':
    import sys
    from art.front_review import sheet
    from art.front_audit import image_faults

    out_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('artifacts/government-review.png')
    items = []
    faults = []
    for name in BUILDERS:
        b = build_gov(name)
        label = name.replace('worksite-gov-', '')
        items.append((label, b.c.im))
        faults.extend(image_faults(label, b.c.im))
        if b.door_size[1] < 37:
            faults.append(f'{label}: door height {b.door_size[1]} < 37')
    sheet(items[:10], out_path.with_name(out_path.stem + '-a.png'), zoom=2, masters=False, columns=2)
    sheet(items[10:], out_path.with_name(out_path.stem + '-b.png'), zoom=2, masters=False, columns=2)
    if faults:
        print('AUDIT FAULTS:')
        for f in faults:
            print(' -', f)
    else:
        print(f'ALL {len(BUILDERS)} GOVERNMENT SPRITES PASSED FRONT AUDIT WITH ZERO FAULTS!')
