"""Stardew / Haunted Chocolatier 3/4 top-down scholarly precincts & outbuildings (-2600 BCE to 2060 CE).

Composes 25 historically grounded architectural sprites across 10 global scholarly families
(main hero hall + flanking library/scriptorium/lecture wing) plus 5 dedicated campus & town
outbuildings (ancient & dome observatories, historic & modern schools, botanical conservatory):

  1. alexandrian-library  — Great Library & Mouseion + Scroll Stoa (-400 to 550)
  2. mesopotamian-eduba   — House of Tablets (Eduba / Per-Ankh) + Kiln Archive (-2600 to -300)
  3. medieval-abbey       — Cloistered Abbey & Rose-Window Scriptorium + Refectory Wing (500 to 1600)
  4. collegiate-university— Collegiate Gothic Quadrangle & Clock Tower + Fellows' Library (1200 to 1945)
  5. islamic-madrasa      — Four-Iwan Madrasa & Bait al-Hikma + Astrolabe Cloister (650 to 1920)
  6. buddhist-vihara      — Mahavihara Monastery & Stupa-Hall + Tripitaka Library (-300 to 1920)
  7. east-asian-academy   — Imperial Confucian Shuyuan / Seowon + Classics Pavilion (-200 to 1920)
  8. meso-calmecac        — Calmecac / Yachaywasi Scribal House + Codex Archive (-300 to 1560)
  9. sahelian-sankore     — Sankore Adobe Madrasa & Toron Tower + Scholars' Wing (900 to 1920)
 10. modern-campus        — Contemporary Glass & Limestone Library + Science Seminar Wing (1946 to 2060)
 11-15. Outbuildings      — Ancient Armillary Observatory, Slit-Dome Telescope Observatory,
                            Historic Belfry Schoolhouse, Modern Public School, Botanical Conservatory.
"""
import math
from pathlib import Path

from art.front_materials import C, ramp, h2
from art import front_openings as op
from art.front_modern import Block, LIMESTONE, WHITE, CREAM, BRICK, BUFF, ALU
from art.front_industrial_parts import (
    IRON, CONC_RAW, ROOF_SLATE, ROOF_WHITE, SOLAR_BLUE,
    solar_array, apply_industrial_finish, soot_brick, board_concrete,
)
from art.front_farm_parts import (
    TIMBER_OAK, DARK_OAK, TERRACOTTA, TILE_WARM, OCHRE, ADOBE, STONE_FIELD,
    FOLIAGE, WATER_CANAL, BRASS, BARN_RED, LIMEWASH,
    soft_contact_shadow, stardew_hip_roof, stardew_irimoya_roof,
    stardew_gable_roof, stardew_barrel_glasshouse, climbing_ivy,
)
from art.front_market_parts import (
    TURQ_TILE, COBALT_TILE, SAFFRON, CRIMSON, VERMILION, INDIGO, EMERALD,
    VERDIGRIS, COPPER, SAND_RED, MARIGOLD, TRAVERTINE, MARBLE, POMP_RED,
    KAWARA, ZINC, SANDSTONE, PLUM_SHADE, WARM_CANVAS, GLASS_SKY, TEAK_WOOD,
    CEDAR_SLAT, IRON_GREEN,
    fluted_column, ribbed_dome, glazed_iwan_tilework, clock_face, chhatri_kiosk,
)
from art.front_government import (
    IMPERIAL_GOLD, LAPIS, TEZONTLE, GRANITE, SKY_GLASS,
    _steps, _pediment, _ashlar_wall,
)

COTSWOLD = ramp(74, 0.055, lift=0.01)
WARM_BRICK = ramp(28, 0.118, lift=-0.08)
JADE_TRIM = ramp(164, 0.105, lift=-0.06)
PATINA_DOME = ramp(174, 0.072, lift=0.01)
IVORY_DOME = ramp(78, 0.032, lift=0.06)
# Deep room-shadow glass so openings read as recessed holes in bright walls.
PANE = ramp(262, 0.05, lift=-0.06)
MODERN_GLASS = ramp(224, 0.048, lift=-0.16)
GRAVEL_DARK = ramp(250, 0.018, lift=-0.08)


def soot_brick(c, x0, y0, w, h, r=WARM_BRICK, soot_top=0.1, seed=0):
    """Calm clustered brickwork matching front_europe/front_civic: one steady tone,
    soft joints, rare single-step brick accents and subtle top-eave weathering."""
    for yy in range(y0, y0 + h):
        row, ly = (yy - y0) // 4, (yy - y0) % 4
        soot = 1 if (yy - y0) < h * soot_top * 0.4 else 0
        for xx in range(x0, x0 + w):
            bx = (xx - x0 + (row % 2) * 4) // 8
            lx = (xx - x0 + (row % 2) * 4) % 8
            if ly == 3 or lx == 7:
                c.p(xx, yy, r[min(7, 4 + soot)])
            else:
                k = h2(bx, row, seed + 41)
                q = 2 if k < 0.06 else 4 if k > 0.92 else 3
                c.p(xx, yy, r[min(7, q + soot)])


def _flat_roof_deck(c, x0, y0, w, h, deck=MARBLE, para=LIMESTONE, seed=0):
    """Crisp 3/4 top-down roof deck sunk behind a coped stone parapet with deep interior cast shade."""
    c.rect(x0, y0, w, h, deck[3])
    for y in range(y0 + 4, y0 + h - 4, 6):
        for x in range(x0 + 4, x0 + w - 4, 14):
            off = (y // 6) % 2 * 7
            if h2(x, y, seed) < 0.35:
                c.rect(x + off, y, min(9, x0 + w - 4 - (x + off)), 1, deck[4])
    op.cast(c, x0 + 4, y0 + 4, w - 8, 6, 0.56)
    op.cast(c, x0 + 4, y0 + 4, 5, h - 8, 0.44)
    c.rect(x0, y0, w, 4, para[1]); c.rect(x0, y0, w, 1, para[0]); c.rect(x0, y0 + 3, w, 1, para[4])
    c.rect(x0, y0 + h - 4, w, 4, para[2]); c.rect(x0, y0 + h - 4, w, 1, para[0]); c.rect(x0, y0 + h - 1, w, 1, para[5])
    c.rect(x0, y0, 4, h, para[1]); c.rect(x0, y0, 1, h, para[0])
    c.rect(x0 + w - 4, y0, 4, h, para[3]); c.rect(x0 + w - 1, y0, 1, h, para[5])


def _tall_window(b, x, y, w=10, h=18, arch=True, frame=MARBLE, lit_prob=0.65, seed=0):
    """Deep-set academic window with dark interior glass, subtle diagonal sheen,
    crisp mullions, hood cornice and projected sill shadow."""
    c = b.c
    cx = x + w // 2
    ar = w // 2 if arch else 0
    # Moulded stone architrave, lintel hood & right drop shadow
    c.rect(x - 2, y - 3, w + 4, 2, frame[0])
    c.rect(x - 2, y - 1, w + 4, 1, frame[3])
    c.rect(x - 2, y, w + 4, h + 1, frame[2])
    c.rect(x - 2, y, 1, h + 1, frame[0])
    c.rect(x + w + 1, y, 1, h + 1, frame[4])
    op.cast(c, x + w + 2, y, 2, h + 1, 0.68)
    for py in range(y, y + h):
        for px in range(x, x + w):
            if arch and py < y + ar:
                if math.hypot(px - cx + 0.5, py - (y + ar)) > ar + 0.3:
                    continue
            col = PANE[7] if py < y + 3 or px < x + 2 else PANE[6]
            if abs((px - x) - (y + h - 3 - py)) <= 1 and py > y + ar + 1 and px < x + w - 2:
                col = PANE[4]
            c.p(px, py, col)
    # Crisp mullions & transom
    bar = WHITE if frame in (WHITE, LIMESTONE, COTSWOLD, MARBLE) else frame
    c.rect(cx, y + (2 if arch else 0), 1, h - (2 if arch else 0), bar[1])
    c.rect(x + 1, y + h // 2, w - 2, 1, bar[0])
    c.rect(x + 1, y + h // 2 + 1, w - 2, 1, bar[3])
    # Projected stone sill + cast shadow
    c.rect(x - 3, y + h, w + 6, 1, frame[0])
    c.rect(x - 3, y + h + 1, w + 6, 2, frame[2])
    c.rect(x - 3, y + h + 3, w + 6, 1, frame[4])
    op.cast(c, x - 2, y + h + 4, w + 4, 3, 0.62)
    if h2(x, y, seed) < lit_prob:
        b.lit(x + 1, y + (ar // 2 if arch else 1), max(3, w - 2), max(4, h - (ar // 2 if arch else 2)), 'warm')


def _grand_portal(b, cx, base, w=36, h=46, arch='round', stone=MARBLE, wood=TIMBER_OAK, lamp=True, fanlight=False):
    """Deeply recessed architectural portal >= 40px tall with panelled double doors,
    material-authentic trim, fanlight/archivolts and flanking wrought-iron lanterns."""
    c = b.c
    x = cx - w // 2
    y = base - h
    ar = min(w // 2, 14) if arch != 'flat' else 0
    is_glass = wood in (SKY_GLASS, GLASS_SKY, MODERN_GLASS)

    def in_open(px, py):
        if arch == 'flat' or py >= y + ar:
            return True
        dx = px - cx + 0.5
        if arch == 'pointed':
            r = ar * 1.34
            return math.hypot(abs(dx) + (r - ar), py - (y + ar)) <= r
        return math.hypot(dx, py - (y + ar)) <= ar

    # Moulded stone/timber pilasters, entablature cornice & cast drop shadow
    c.rect(x - 5, y - 5, w + 10, 2, stone[0])
    c.rect(x - 5, y - 3, w + 10, 2, stone[1])
    c.rect(x - 4, y - 1, w + 8, 1, stone[4])
    c.rect(x - 4, y, 4, h, stone[2]); c.rect(x - 4, y, 1, h, stone[0]); c.rect(x - 1, y, 1, h, stone[4])
    c.rect(x + w, y, 4, h, stone[3]); c.rect(x + w, y, 1, h, stone[1]); c.rect(x + w + 3, y, 1, h, stone[5])
    op.cast(c, x + w + 4, y - 3, 3, h + 3, 0.66)
    # Recessed stone archivolt spandrels behind arched openings
    if arch != 'flat':
        c.rect(x, y, w, ar + 1, stone[3])
        for py in range(y - 2, y + ar + 1):
            for px in range(x - 2, x + w + 2):
                if not in_open(px, py):
                    d = math.hypot(px - cx + 0.5, py - (y + ar))
                    if ar <= d <= ar + 3.2:
                        c.p(px, py, stone[0 if d > ar + 2.0 else 1])

    if is_glass:
        # Contemporary architectural glazed double lobby doors + brushed transom
        ty = y + 10
        c.rect(x, y, w, h, MODERN_GLASS[6])
        c.rect(x, y, w, 3, MODERN_GLASS[7])
        c.rect(x, ty, w, 2, stone[1])
        c.rect(x, y, 2, h, stone[2]); c.rect(x + w - 2, y, 2, h, stone[3])
        c.rect(cx - 1, ty, 2, base - ty, stone[2])
        # Subtle warm interior lobby glow & diagonal glass highlight
        for i in range(min(w - 6, 18)):
            c.p(x + 4 + i, base - 8 - i, MODERN_GLASS[3])
        c.rect(cx - 5, base - 19, 3, 1, WHITE[0]); c.rect(cx + 2, base - 19, 3, 1, WHITE[0])
        c.rect(x + 2, base - 4, w - 4, 4, stone[3])
        b.lit(x + 3, y + 3, w - 6, h - 8, 'warm')
    else:
        # Solid double panelled timber/bronze doors with deep reveal, recessed stiles & brass hardware
        dy0 = y + (ar if arch != 'flat' else 0)
        if arch != 'flat':
            if fanlight:
                # Glazed radial fanlight above historic European/university doors
                for py in range(y, dy0):
                    for px in range(x, x + w):
                        if in_open(px, py):
                            a = math.degrees(math.atan2(dy0 - py, px - cx + 0.5))
                            rad_d = math.hypot(px - cx + 0.5, dy0 - py)
                            is_bar = (rad_d < 3.0) or (a % 30 < 3.6 and rad_d > 3.0)
                            c.p(px, py, stone[1] if is_bar else PANE[6 if py < y + 4 else 5])
                b.lit(x + 4, y + 3, w - 8, max(3, ar - 4), 'warm')
                c.rect(x, dy0, w, 2, stone[1])
                dy0 += 2
            else:
                # Carved dark tympanum / solid arched door head (ancient, Islamic, monastic, South Asian)
                for py in range(y, dy0):
                    for px in range(x, x + w):
                        if in_open(px, py):
                            d = math.hypot(px - cx + 0.5, dy0 - py)
                            if d > ar - 2.2:
                                c.p(px, py, wood[6])
                            elif abs(px - cx) <= 2 and abs(py - (y + ar // 2)) <= 2:
                                c.p(px, py, BRASS[1])
                            else:
                                c.p(px, py, wood[4 if (px + py) % 4 else 5])
                c.rect(x, dy0, w, 1, wood[6])
                dy0 += 1
        dh = max(12, base - dy0)
        c.rect(x, dy0, w, dh, wood[3])
        c.rect(x, dy0, 2, dh, wood[5])
        c.rect(x, dy0, w, 2, wood[6])
        c.rect(cx - 1, dy0, 1, dh, wood[6]); c.rect(cx, dy0, 1, dh, wood[2])
        # Fielded double door panels (3 tiers per leaf)
        lw = w // 2 - 4
        ph = max(5, (dh - 10) // 3)
        if lw >= 5:
            for side in (x + 2, cx + 2):
                for j in range(3):
                    py = dy0 + 3 + j * (ph + 2)
                    if py + ph > base - 2:
                        break
                    c.rect(side, py, lw, ph, wood[5])
                    c.rect(side + 1, py + 1, lw - 2, ph - 2, wood[2])
                    c.rect(side + 1, py + 1, lw - 2, 1, wood[1])
                    c.rect(side + 1, py + 1, 1, ph - 2, wood[1])
        # Brass ring knockers / strap hardware
        ky = dy0 + dh // 2
        c.rect(cx - 4, ky, 2, 2, BRASS[0]); c.rect(cx + 2, ky, 2, 2, BRASS[0])
        c.rect(x + 2, dy0 + 4, 4, 1, IRON[3]); c.rect(x + w - 6, dy0 + 4, 4, 1, IRON[3])
        c.rect(x + 2, base - 6, 4, 1, IRON[3]); c.rect(x + w - 6, base - 6, 4, 1, IRON[3])

    if lamp:
        # Twin wrought-iron bracket lanterns flanking the doorway jambs
        for lx in (x - 6, x + w + 3):
            ly = y + max(6, h // 4)
            c.rect(lx, ly, 3, 5, (244, 220, 152, 255))
            c.rect(lx - 1, ly - 1, 5, 1, IRON[2])
            c.rect(lx, ly + 5, 3, 1, IRON[3])
            b.lamp(lx + 1, ly + 2, 'warm')
    b.door_x = cx
    b.door_size = (w, h)
    b.door_ground = base + 1


class ScholarBuilding(Block):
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
        self.door_size = (34, 44)
        self.door_ground = self.base + 1

    def lit(self, x, y, w, h, kind='warm'):
        self.panes.append((x, y, w, h, kind, True))

    def overlay(self, kind, x, y):
        self.overlays.append([kind, x, y])


# ------------------------------------------------------------------ Bespoke Scholarly Parts

def _rose_window(b, cx, cy, R=13, stone=COTSWOLD):
    """Gothic carved stone rose window with jewel-toned stained glass and warm dusk glow."""
    c = b.c
    for dy in range(-R - 2, R + 3):
        for dx in range(-R - 2, R + 3):
            dist = math.hypot(dx, dy)
            if dist > R + 2:
                continue
            if dist >= R - 1.2:
                st = 0 if (dx + dy < 0) else 2 if dist < R + 0.8 else 4
                c.p(cx + dx, cy + dy, stone[st])
            else:
                ang = math.atan2(dy, dx)
                spoke = abs(math.sin(ang * 4.0)) < 0.14 and dist > 3.5
                ring = abs(dist - R * 0.52) < 0.9 or dist < 2.6
                if spoke or ring:
                    c.p(cx + dx, cy + dy, stone[3 if dx < 0 else 4])
                else:
                    sector = int(((ang + math.pi) / (math.pi / 4.0))) % 8
                    pal = [COBALT_TILE, CRIMSON, SAFFRON, EMERALD][sector % 4]
                    st = 1 if dist < R * 0.5 else 2 if (dx < 0) else 3
                    c.p(cx + dx, cy + dy, pal[st])
    b.lit(cx - R + 3, cy - R + 3, (R - 3) * 2, (R - 3) * 2, 'warm')


def _lancet_window(b, x, y, w=8, h=20, stone=COTSWOLD, stained=False, lit_prob=0.72, seed=0):
    """Pointed Gothic lancet or mullioned collegiate window with deep room shadow & lead cames."""
    c = b.c
    cx = x + w // 2
    ar = max(4, w // 2 + 2)
    c.rect(x - 1, y + ar - 1, w + 2, h - ar + 3, stone[2])
    c.rect(x - 1, y + ar - 1, 1, h - ar + 2, stone[0])
    c.rect(x + w, y + ar - 1, 1, h - ar + 2, stone[4])
    op.cast(c, x + w + 1, y + ar, 2, h - ar + 1, 0.68)
    for py in range(y, y + h):
        for px in range(x, x + w):
            if py < y + ar:
                t = (py - y) / max(1, ar)
                hw = (w / 2.0) * math.sqrt(max(0.0, t))
                if abs(px - cx + 0.5) > hw:
                    continue
            if stained:
                pal = COBALT_TILE if (py - y) % 5 < 2 else CRIMSON if (px - x) % 3 == 0 else SAFFRON
                c.p(px, py, pal[3 if py < y + ar + 2 else 2 if px < cx else 4])
            else:
                col = PANE[7] if py < y + ar + 1 or px == x else PANE[6]
                if abs((px - x) - (y + h - 3 - py)) <= 1 and py > y + ar + 1:
                    col = PANE[4]
                c.p(px, py, col)
    c.rect(cx, y + 3, 1, h - 3, stone[2])
    c.rect(x + 1, y + h // 2, w - 2, 1, stone[2])
    c.rect(x - 2, y + h, w + 4, 1, stone[0])
    c.rect(x - 2, y + h + 1, w + 4, 2, stone[3])
    op.cast(c, x - 1, y + h + 3, w + 2, 2, 0.66)
    if h2(x, y, seed) < lit_prob:
        b.lit(x + 1, y + 4, max(3, w - 2), max(4, h - 5), 'warm')


def _buttress(c, x, y0, y1, w=7, stone=COTSWOLD):
    """Stepped stone Gothic buttress with weathered set-offs and crisp side shadow."""
    h = y1 - y0
    mid = y0 + h // 2
    c.rect(x, y0, w - 1, h, stone[2])
    c.rect(x, y0, 1, h, stone[0])
    c.rect(x + w - 2, y0, 1, h, stone[4])
    c.rect(x - 1, mid, w + 1, 3, stone[1]); c.rect(x - 1, mid, w + 1, 1, stone[0])
    c.rect(x - 1, mid + 3, w + 1, y1 - mid - 3, stone[2])
    c.rect(x - 1, mid + 3, 1, y1 - mid - 3, stone[0])
    c.rect(x + w - 1, mid + 3, 1, y1 - mid - 3, stone[4])
    op.cast(c, x + w, y0 + 2, 3, h - 2, 0.34)
    # Finial cap
    c.rect(x + 1, y0 - 4, w - 3, 4, stone[1]); c.p(x + (w - 1) // 2, y0 - 6, stone[0])


def _fleche_spire(c, cx, base_y, h=46, copper=VERDIGRIS, stone=COTSWOLD):
    """Slender Gothic copper-and-timber flèche bell turret rising cleanly off a slate ridge."""
    # Octagonal timber & stone lantern base
    c.rect(cx - 7, base_y - 16, 15, 16, stone[2])
    c.rect(cx - 7, base_y - 16, 2, 16, stone[0])
    c.rect(cx + 6, base_y - 16, 2, 16, stone[4])
    for ox in (-4, 0, 4):
        c.rect(cx + ox - 1, base_y - 13, 2, 9, PLUM_SHADE[5])
    # Hanging bronze bell silhouette in central opening
    c.rect(cx - 1, base_y - 11, 3, 4, BRASS[1]); c.p(cx, base_y - 7, BRASS[3])
    c.rect(cx - 8, base_y - 18, 17, 3, copper[1]); c.rect(cx - 8, base_y - 18, 17, 1, copper[0])
    # Tapering spire with normal-stepped sunlit left & shaded right
    spire_h = h - 18
    for dy in range(spire_h):
        t = dy / max(1, spire_h - 1)
        hw = max(1, round(6.5 * (1.0 - t)))
        yy = base_y - 18 - dy
        for dx in range(-hw, hw + 1):
            st = 0 if dx < -hw // 2 else 1 if dx <= 0 else 3 if dx < hw else 4
            c.p(cx + dx, yy, copper[st])
    # Gilded cross finial
    top = base_y - h
    c.rect(cx, top - 7, 1, 8, BRASS[0])
    c.rect(cx - 2, top - 5, 5, 1, BRASS[1])


def _armillary_sphere(c, cx, cy, R=18, metal=BRASS, stone=TRAVERTINE):
    """Monumental open-sky brass armillary sphere on a carved stone meridian pedestal."""
    # Pedestal & graduated step base
    c.rect(cx - 11, cy + R - 2, 23, 5, stone[2]); c.rect(cx - 11, cy + R - 2, 23, 1, stone[0])
    c.rect(cx - 7, cy + R - 8, 15, 6, stone[1]); c.rect(cx + 5, cy + R - 8, 3, 6, stone[4])
    c.rect(cx - 2, cy + R - 10, 5, 4, metal[2])
    # Outer meridian ring + ecliptic tilted hoop + equatorial band
    for deg in range(0, 360, 2):
        rad = math.radians(deg)
        # Outer meridian circle
        mx = round(cx + math.cos(rad) * R)
        my = round(cy + math.sin(rad) * R * 0.92)
        c.rect(mx, my, 2, 2, metal[0 if math.cos(rad) + math.sin(rad) < 0 else 2 if math.cos(rad) < 0.5 else 4])
        # Equatorial ellipse
        ex = round(cx + math.cos(rad) * (R - 2))
        ey = round(cy + math.sin(rad) * (R * 0.34))
        c.p(ex, ey, metal[1 if math.sin(rad) > 0 else 3])
        # Diagonal ecliptic ring
        tx = math.cos(rad) * (R - 2)
        ty = math.sin(rad) * (R * 0.42)
        rx = round(cx + tx * 0.84 - ty * 0.54)
        ry = round(cy + tx * 0.42 + ty * 0.84)
        c.p(rx, ry, metal[0 if tx < 0 else 3])
    # Polar axis rod + central brass terrestrial globe
    for t in range(-R + 2, R - 1):
        ax = round(cx + t * 0.45)
        ay = round(cy - t * 0.78)
        c.p(ax, ay, metal[1 if t < 0 else 3])
    for dy in range(-4, 5):
        for dx in range(-4, 5):
            if math.hypot(dx, dy) <= 4.1:
                c.p(cx + dx, cy + dy, metal[0 if (dx < 0 and dy < 0) else 1 if dx <= 0 else 3])


def _mural_quadrant(c, x0, foot_y, w=22, h=24, stone=SANDSTONE, metal=BRASS):
    """Graduated astronomical stone sextant / mural quadrant arc."""
    for dy in range(h):
        yy = foot_y - dy
        t = dy / max(1, h - 1)
        span = max(3, round(w * (1.0 - math.sqrt(max(0.0, 1.0 - (1.0 - t) ** 2)) * 0.72)))
        for dx in range(span):
            st = 0 if dx == 0 else 1 if dx < span // 2 else 2 if dx < span - 2 else 4
            c.p(x0 + dx, yy, stone[st])
        # Brass graduated arc edge
        c.rect(x0 + span - 2, yy, 2, 1, metal[1 if dy % 3 else 0])
    c.rect(x0, foot_y - 2, w, 3, stone[3]); c.rect(x0, foot_y - 2, w, 1, stone[0])


def _telescope_dome(b, cx, base_y, rx=34, rise=34, dome_r=IVORY_DOME, trim_r=PATINA_DOME, slit=True):
    """Curved-normal astronomical observatory dome with dark vertical shutter slit & brass refractor tube."""
    c = b.c
    # Molded cornice collar under dome
    c.rect(cx - rx - 3, base_y - 4, rx * 2 + 6, 5, trim_r[2])
    c.rect(cx - rx - 3, base_y - 4, rx * 2 + 6, 1, trim_r[0])
    c.rect(cx - rx - 3, base_y, rx * 2 + 6, 1, trim_r[4])
    # Hemispherical dome shaded strictly from surface normal (top-left warm sun)
    for dy in range(rise):
        ny = -(rise - dy) / max(1.0, rise)
        t = dy / max(1.0, rise - 1)
        cur_rx = max(2, round(rx * math.sqrt(max(0.0, 1.0 - ((rise - dy) / max(1.0, rise)) ** 2))))
        yy = base_y - 4 - rise + dy
        for dx in range(-cur_rx, cur_rx + 1):
            nx = dx / max(1.0, rx)
            # Light vector from upper-left (-0.58, -0.58, 0.56)
            nz = math.sqrt(max(0.0, 1.0 - min(0.99, nx * nx + ny * ny * 0.6)))
            ndotl = -0.58 * nx - 0.52 * ny + 0.62 * nz
            st = 0 if ndotl > 0.72 else 1 if ndotl > 0.48 else 2 if ndotl > 0.24 else 3 if ndotl > 0.02 else 4 if ndotl > -0.18 else 5
            # Subtle riveted panel ribs curving down the dome
            if abs(abs(dx) - round(cur_rx * 0.55)) <= 0 and dy > 3:
                st = min(5, st + 1)
            c.p(cx + dx, yy, dome_r[st])
    if slit:
        # Open observatory shutter slot offset slightly right-of-centre + peering brass telescope barrel!
        sx = cx + 3
        for dy in range(2, rise - 2):
            yy = base_y - 4 - rise + dy
            cur_rx = round(rx * math.sqrt(max(0.0, 1.0 - ((rise - dy) / max(1.0, rise)) ** 2)))
            if abs(sx - cx) + 5 > cur_rx:
                continue
            c.rect(sx - 5, yy, 2, 1, trim_r[1])
            c.rect(sx - 3, yy, 7, 1, PLUM_SHADE[6])
            c.rect(sx + 4, yy, 2, 1, trim_r[4])
        # Gleaming brass refractor telescope emerging cleanly out of the open shutter slit
        for step in range(20):
            tx = round(sx + step * 0.65)
            ty = round(base_y - 4 - rise + 10 - step * 0.68)
            c.rect(tx - 2, ty - 1, 5, 3, BRASS[1 if step % 6 else 0])
            c.p(tx - 2, ty - 1, BRASS[0])
            c.p(tx + 2, ty + 1, BRASS[4])
        # Objective lens glint at telescope mouth
        ex, ey = round(sx + 20 * 0.65), round(base_y - 4 - rise + 10 - 20 * 0.68)
        c.rect(ex - 2, ey - 1, 4, 3, GLASS_SKY[0])
    # Red dome-crest indicator light (beacon)
    c.rect(cx - 1, base_y - 4 - rise - 4, 3, 4, IRON[4])
    c.p(cx, base_y - 4 - rise - 5, CRIMSON[0])
    b.lit(cx - 1, base_y - 4 - rise - 5, 3, 3, 'warm')


def _bell_cupola(c, cx, base_y, w=20, h=30, trim=WHITE, roof_r=ROOF_SLATE):
    """White timber schoolhouse belfry cupola with visible bronze bell and pyramidal slate cap."""
    hw = w // 2
    # Square clapboard base seated on roof ridge
    c.rect(cx - hw, base_y - 10, w, 10, trim[1]); c.rect(cx - hw, base_y - 10, 2, 10, trim[0]); c.rect(cx + hw - 2, base_y - 10, 2, 10, trim[3])
    # Open louvered belfry stage with 4 corner posts and hanging bronze bell
    by = base_y - 22
    c.rect(cx - hw + 2, by, w - 4, 12, PLUM_SHADE[5])
    c.rect(cx - hw + 1, by, 3, 12, trim[0])
    c.rect(cx + hw - 4, by, 3, 12, trim[3])
    c.rect(cx - 3, by + 3, 7, 5, BRASS[1]); c.rect(cx - 4, by + 8, 9, 2, BRASS[2]); c.rect(cx - 2, by + 3, 3, 2, BRASS[0])
    c.rect(cx, by + 10, 1, 2, BRASS[4])
    # Cornice + pyramidal slate cap + weathervane finial
    c.rect(cx - hw - 1, by - 2, w + 2, 3, trim[0]); c.rect(cx - hw - 1, by, w + 2, 1, trim[3])
    cap_h = h - 22 + 6
    for dy in range(cap_h):
        cur_hw = max(1, round((hw + 1) * (1.0 - dy / max(1, cap_h))))
        yy = by - 2 - dy
        for dx in range(-cur_hw, cur_hw + 1):
            st = 0 if dx < -cur_hw // 2 else 1 if dx <= 0 else 3 if dx < cur_hw else 4
            c.p(cx + dx, yy, roof_r[st])
    c.rect(cx, by - 2 - cap_h - 6, 1, 7, BRASS[1]); c.rect(cx - 3, by - 2 - cap_h - 4, 7, 1, BRASS[0])


def _stupa_spire(c, cx, base_y, rx=22, h=52, stone=SAND_RED, gold=IMPERIAL_GOLD):
    """South/Southeast Asian stepped Mahavihara stupa-shikhara with harmika & golden chhatravali finial."""
    # Stepped lotus plinth
    for tier in range(3):
        tw = rx * 2 - tier * 6
        ty = base_y - tier * 5 - 5
        c.rect(cx - tw // 2, ty, tw, 5, stone[1 if tier % 2 == 0 else 2])
        c.rect(cx - tw // 2, ty, tw, 1, stone[0])
        c.rect(cx - tw // 2, ty + 4, tw, 1, stone[4])
    # Hemispherical anda dome
    anda_y = base_y - 15
    anda_rx = rx - 6
    anda_h = 18
    for dy in range(anda_h):
        cur_rx = max(3, round(anda_rx * math.sqrt(max(0.0, 1.0 - ((anda_h - dy) / max(1.0, anda_h)) ** 2))))
        yy = anda_y - anda_h + dy
        for dx in range(-cur_rx, cur_rx + 1):
            nx = dx / max(1.0, cur_rx)
            st = 0 if nx < -0.45 else 1 if nx < 0.05 else 2 if nx < 0.45 else 3 if nx < 0.78 else 4
            c.p(cx + dx, yy, CREAM[st])
    # Square gilded harmika relic box + tiered umbrella spire
    hy = anda_y - anda_h
    c.rect(cx - 6, hy - 5, 13, 5, gold[1]); c.rect(cx - 6, hy - 5, 13, 1, gold[0]); c.rect(cx + 4, hy - 5, 3, 5, gold[3])
    for ring in range(6):
        rw = max(1, 6 - ring)
        ry = hy - 6 - ring * 2
        c.rect(cx - rw, ry, rw * 2 + 1, 2, gold[0 if ring % 2 == 0 else 1])
    c.rect(cx, hy - 22, 1, 5, gold[0])


def _dougong_frieze(c, x0, y0, w, h=8):
    """East Asian painted teal-and-vermilion bracket set frieze under overhanging eaves."""
    c.rect(x0, y0, w, h, EMERALD[4])
    c.rect(x0, y0, w, 2, IMPERIAL_GOLD[1])
    for x in range(x0 + 4, x0 + w - 4, 12):
        c.rect(x, y0 + 2, 6, 2, VERMILION[1])
        c.rect(x + 1, y0 + 4, 4, 3, VERMILION[2])
        c.rect(x + 2, y0 + 2, 2, 1, IMPERIAL_GOLD[0])


def _sahel_tower(c, cx, base_y, hw=22, h=64, adobe=ADOBE, wood=DARK_OAK, seed=0):
    """Tapered Sudano-Sahelian earthen minaret/library tower bristling with toron palm-wood beams."""
    for dy in range(h):
        t = dy / max(1, h - 1)
        cur_hw = max(6, round(hw * (1.0 - t * 0.48)))
        yy = base_y - dy
        for dx in range(-cur_hw, cur_hw + 1):
            nx = dx / max(1.0, cur_hw)
            st = 0 if nx < -0.58 else 1 if nx < -0.05 else 2 if nx < 0.45 else 3 if nx < 0.78 else 4
            if h2(cx + dx, yy, seed) < 0.14:
                st = min(5, st + 1)
            c.p(cx + dx, yy, adobe[st])
        # Projecting toron palm-wood timber courses every 8px
        if dy > 6 and dy < h - 8 and dy % 8 == 0:
            for tx in range(-cur_hw - 3, cur_hw + 4, 7):
                c.rect(cx + tx, yy, 3, 2, wood[3])
                c.p(cx + tx, yy, wood[1])
    # Rounded apex dome + ostrich-egg finial
    top = base_y - h
    for dy in range(7):
        cur_hw = max(2, round(6 * math.sqrt(max(0.0, 1.0 - (dy / 7.0) ** 2))))
        c.rect(cx - cur_hw, top - dy, cur_hw * 2 + 1, 1, adobe[1 if dy > 3 else 2])
    c.rect(cx - 1, top - 11, 3, 4, WHITE[0]); c.p(cx + 1, top - 9, WHITE[2])


def _meso_roof_comb(c, x0, y0, w, h=14, stone=MARBLE, accent=POMP_RED, jade=JADE_TRIM):
    """Mesoamerican carved lime-stucco roof comb with stepped frets and jade chalchihuitl disks."""
    c.rect(x0, y0 - h, w, h, stone[2])
    c.rect(x0, y0 - h, w, 2, stone[0])
    c.rect(x0, y0 - 3, w, 3, accent[2]); c.rect(x0, y0 - 3, w, 1, accent[0])
    for x in range(x0 + 8, x0 + w - 10, 16):
        # Pierced roof-comb slot & circular jade medallion
        c.rect(x, y0 - h + 3, 5, 5, PLUM_SHADE[5])
        c.rect(x + 8, y0 - h + 4, 4, 4, jade[1]); c.p(x + 9, y0 - h + 5, jade[0])
    # Stepped merlons crowning top edge
    for x in range(x0 + 2, x0 + w - 6, 12):
        c.rect(x, y0 - h - 4, 7, 4, stone[1]); c.rect(x + 2, y0 - h - 6, 3, 2, stone[0])


def _finish(b):
    """Apply Stardew edge-matched outline, palette consolidation & warm dusk glow."""
    apply_industrial_finish(b, deep_edge=True)
    return b


# ------------------------------------------------------------------ 1. Alexandrian Library & Scroll Stoa

def paint_alexandrian_main(seed=6101):
    b = ScholarBuilding('worksite-scholar-alexandrian-main', 18, 6, 206, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    # Broad sunlit stylobate terrace & entrance steps
    c.rect(x0 + 4, base - 10, b.W - 8, 10, TRAVERTINE[2])
    c.rect(x0 + 4, base - 10, b.W - 8, 2, TRAVERTINE[0])
    _steps(c, cx, base + 1, 74, rows=4, r=MARBLE)

    # Cella wall behind the colonnade (warm shadowed marble with recessed scroll-hall windows)
    wall_top = base - 82
    _ashlar_wall(c, x0 + 10, wall_top, b.W - 20, 72, stone=MARBLE, rusticated_h=14, seed=seed)
    op.cast(c, x0 + 10, wall_top, b.W - 20, 10, 0.44)

    # Eight Ionic marble columns across the peristyle facade
    cols = 8
    for i in range(cols):
        px = x0 + 18 + round(i * (b.W - 36) / (cols - 1))
        if abs(px - cx) < 18:
            continue
        fluted_column(c, px, wall_top + 6, base - 10, w=8, r=MARBLE)
        # Ionic volute scrolls at capital
        c.rect(px - 6, wall_top + 4, 13, 3, MARBLE[0])
        c.p(px - 6, wall_top + 7, MARBLE[3]); c.p(px + 6, wall_top + 7, MARBLE[3])

    # Recessed tall reading-gallery windows between outer columns
    for wx in (x0 + 28, x0 + 58, x1 - 68, x1 - 38):
        _tall_window(b, wx, wall_top + 22, w=11, h=24, arch=True, frame=TRAVERTINE, lit_prob=0.88, seed=seed + wx)

    # Grand bronze & cedar scroll-hall portal
    _grand_portal(b, cx, base - 4, w=36, h=46, arch='flat', stone=MARBLE, wood=TEAK_WOOD, lamp=True)
    # Gilded Greek meander frieze band above the architrave
    c.rect(x0 + 6, wall_top - 8, b.W - 12, 9, MARBLE[1])
    c.rect(x0 + 6, wall_top - 8, b.W - 12, 2, MARBLE[0])
    for fx in range(x0 + 12, x1 - 14, 10):
        c.rect(fx, wall_top - 5, 6, 3, IMPERIAL_GOLD[1])
        c.rect(fx + 2, wall_top - 4, 2, 1, POMP_RED[2])

    # Deep terracotta hipped roof seen cleanly from 3/4 above + central triangular pediment & bronze owl/sun acroteria
    stardew_hip_roof(b, x0 + 2, x1 - 2, wall_top - 8, rise=50, hip=26, cover='pantile', r=TERRACOTTA, seed=seed)
    _pediment(c, cx, wall_top - 8, hw=76, h=30, stone=MARBLE, tymp=POMP_RED, boss=IMPERIAL_GOLD)

    # Clerestory monitor cupola behind the pediment letting daylight onto the Great Scroll Hall
    cup_y = wall_top - 52
    c.rect(cx - 28, cup_y, 56, 16, MARBLE[1]); c.rect(cx - 28, cup_y, 56, 2, MARBLE[0])
    for wx in range(cx - 22, cx + 22, 11):
        c.rect(wx, cup_y + 4, 6, 9, PANE[6])
        c.rect(wx, cup_y + 4, 6, 2, PANE[7])
        c.rect(wx + 3, cup_y + 4, 1, 9, MARBLE[1])
        b.lit(wx + 1, cup_y + 5, 4, 7, 'warm')
    stardew_hip_roof(b, cx - 32, cx + 32, cup_y, rise=14, hip=10, cover='pantile', r=TERRACOTTA, seed=seed + 3)

    # Twin corner fire braziers on the stylobate cheeks
    for bx in (x0 + 14, x1 - 14):
        c.rect(bx - 3, base - 16, 7, 6, BRASS[2]); c.rect(bx - 4, base - 17, 9, 2, BRASS[0])
        b.overlay('flame-brazier', bx, base - 21)

    return _finish(b)


def paint_alexandrian_wing(seed=6102):
    b = ScholarBuilding('worksite-scholar-alexandrian-wing', 10, 4, 148, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    c.rect(x0 + 4, base - 7, b.W - 8, 7, TRAVERTINE[2]); c.rect(x0 + 4, base - 7, b.W - 8, 1, TRAVERTINE[0])
    wall_top = base - 64
    _ashlar_wall(c, x0 + 6, wall_top, b.W - 12, 57, stone=MARBLE, seed=seed)
    for i in range(5):
        px = x0 + 14 + round(i * (b.W - 28) / 4)
        if abs(px - cx) < 16:
            continue
        fluted_column(c, px, wall_top + 4, base - 7, w=7, r=MARBLE)
    for wx in (x0 + 24, x1 - 34):
        _tall_window(b, wx, wall_top + 16, w=10, h=20, arch=True, frame=TRAVERTINE, lit_prob=0.85, seed=seed + wx)
    _grand_portal(b, cx, base - 2, w=28, h=42, arch='flat', stone=MARBLE, wood=TEAK_WOOD, lamp=True)
    stardew_hip_roof(b, x0 + 1, x1 - 1, wall_top - 2, rise=38, hip=18, cover='pantile', r=TERRACOTTA, seed=seed)
    return _finish(b)


# ------------------------------------------------------------------ 2. Mesopotamian Eduba & House of Tablets

def paint_eduba_main(seed=6201):
    b = ScholarBuilding('worksite-scholar-eduba-main', 16, 6, 192, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    # Raised baked-brick scribal terrace & steps
    c.rect(x0 + 2, base - 10, b.W - 4, 10, OCHRE[3]); c.rect(x0 + 2, base - 10, b.W - 4, 2, OCHRE[1])
    _steps(c, cx, base + 1, 64, rows=4, r=OCHRE)

    # Monumental battered mudbrick walls with recessed vertical Mesopotamian niche-pilasters
    wall_top = base - 86
    _ashlar_wall(c, x0 + 6, wall_top, b.W - 12, 76, stone=ADOBE, seed=seed)
    for px in range(x0 + 14, x1 - 14, 16):
        if abs(px - cx) < 34:
            continue
        c.rect(px, wall_top + 6, 6, 68, ADOBE[1])
        c.rect(px + 6, wall_top + 6, 3, 68, ADOBE[4])
        op.cast(c, px + 9, wall_top + 8, 2, 66, 0.28)
        # High slotted scribal clerestory windows
        c.rect(px + 1, wall_top + 18, 4, 12, PLUM_SHADE[6])
        b.lit(px + 1, wall_top + 20, 4, 9, 'warm')

    # Lapis-blue & turquoise glazed-brick portal frame (Babylonian Ishtar/Nippur craft)
    px0, pw = cx - 32, 64
    glazed_iwan_tilework(c, px0, wall_top - 8, pw, 84, border=LAPIS, accent=TURQ_TILE, gold=SAFFRON)
    _grand_portal(b, cx, base - 4, w=34, h=46, arch='round', stone=LAPIS, wood=DARK_OAK, lamp=True)

    # Stepped flat clay-tablet drying terrace deck seen from above + shaded reed awning
    deck_y = wall_top - 34
    _flat_roof_deck(c, x0 + 6, deck_y, b.W - 12, 34, deck=ADOBE, para=OCHRE, seed=seed)
    # Stepped Babylonian crenellations along roof parapet
    for mx in range(x0 + 8, x1 - 12, 12):
        c.rect(mx, deck_y - 4, 7, 4, OCHRE[1])
        c.rect(mx + 2, deck_y - 6, 3, 2, OCHRE[0])
    # Shaded timber & reed tablet-drying pergola on the upper terrace
    c.rect(cx - 46, deck_y + 6, 92, 14, TIMBER_OAK[2]); c.rect(cx - 46, deck_y + 6, 92, 2, TIMBER_OAK[0])
    for rx in range(cx - 42, cx + 42, 6):
        c.rect(rx, deck_y + 8, 3, 10, OCHRE[1 if rx % 12 else 2])
    op.cast(c, cx - 44, deck_y + 20, 88, 4, 0.36)

    for bx in (cx - 40, cx + 40):
        c.rect(bx - 3, base - 16, 7, 6, BRASS[2])
        b.overlay('flame-brazier', bx, base - 21)

    return _finish(b)


def paint_eduba_wing(seed=6202):
    b = ScholarBuilding('worksite-scholar-eduba-wing', 10, 4, 142, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    wall_top = base - 64
    _ashlar_wall(c, x0 + 6, wall_top, b.W - 12, 64, stone=ADOBE, seed=seed)
    c.rect(x0 + 6, wall_top, b.W - 12, 6, LAPIS[2]); c.rect(x0 + 6, wall_top + 2, b.W - 12, 2, SAFFRON[1])
    for wx in (x0 + 18, x1 - 26):
        c.rect(wx, wall_top + 18, 8, 14, PLUM_SHADE[6]); c.rect(wx - 1, wall_top + 16, 10, 2, OCHRE[0])
        b.lit(wx + 1, wall_top + 19, 6, 11, 'warm')
    _grand_portal(b, cx, base - 1, w=28, h=42, arch='round', stone=OCHRE, wood=DARK_OAK, lamp=True)
    deck_y = wall_top - 26
    _flat_roof_deck(c, x0 + 6, deck_y, b.W - 12, 26, deck=ADOBE, para=OCHRE, seed=seed)
    for mx in range(x0 + 8, x1 - 12, 12):
        c.rect(mx, deck_y - 3, 6, 3, OCHRE[1])
    return _finish(b)


# ------------------------------------------------------------------ 3. Medieval Abbey & Scriptorium

def paint_abbey_main(seed=6301):
    b = ScholarBuilding('worksite-scholar-abbey-main', 18, 6, 226, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    # Warm honey-limestone cloistered abbey facade with stepped Gothic buttresses
    wall_top = base - 94
    _ashlar_wall(c, x0 + 6, wall_top, b.W - 12, 94, stone=COTSWOLD, rusticated_h=12, seed=seed)
    for bx in (x0 + 6, x0 + 52, cx - 44, cx + 38, x1 - 58, x1 - 12):
        _buttress(c, bx, wall_top + 4, base, w=7, stone=COTSWOLD)

    # Tall lancet scriptorium windows on flanking wings
    for wx in (x0 + 22, x0 + 36, x0 + 66, x1 - 74, x1 - 44, x1 - 30):
        _lancet_window(b, wx, wall_top + 24, w=9, h=28, stone=COTSWOLD, stained=True, lit_prob=0.90, seed=seed + wx)
    # Lower Gothic pointed cloister arcade arches along flanking bays
    for ax in (x0 + 22, x0 + 64, x1 - 78, x1 - 36):
        aw, ah = 16, 24
        acx = ax + aw // 2
        c.rect(ax - 1, base - ah - 2, aw + 2, ah + 2, COTSWOLD[3])
        for py in range(base - ah, base):
            for px in range(ax, ax + aw):
                if py < base - ah + 8:
                    t = (py - (base - ah)) / 8.0
                    if abs(px - acx + 0.5) > (aw / 2.0) * math.sqrt(max(0.0, t)):
                        continue
                # Cloister shadow + warm recessed flagstone floor & central slender mullion column
                if py >= base - 5:
                    c.p(px, py, COTSWOLD[3 if (px + py) % 3 else 4])
                elif abs(px - acx) <= 0:
                    c.p(px, py, COTSWOLD[1 if px < acx else 2])
                else:
                    c.p(px, py, PLUM_SHADE[6 if py < base - 14 else 5])
        c.rect(ax - 1, base - ah - 3, aw + 2, 2, COTSWOLD[0])

    # Deep pitched blue-slate hipped roof + tall Gothic central gable housing a jewel-toned rose window
    stardew_hip_roof(b, x0 + 2, x1 - 2, wall_top, rise=54, hip=26, cover='slate', r=ROOF_SLATE, seed=seed)
    # Central stone gable projection with cast roof shadow & stone cross finial
    gw = 86
    gx0 = cx - gw // 2
    op.cast(c, gx0 + gw, wall_top - 34, 6, 36, 0.34)
    _ashlar_wall(c, gx0, wall_top - 6, gw, 100, stone=COTSWOLD, seed=seed + 7)
    for dy in range(36):
        cur_hw = round((gw // 2 + 2) * (1.0 - dy / 36.0))
        yy = wall_top - 6 - dy
        c.rect(cx - cur_hw, yy, cur_hw * 2, 1, COTSWOLD[2 if dy < 30 else 1])
        c.rect(cx - cur_hw - 2, yy, 4, 1, COTSWOLD[0])
        c.rect(cx + cur_hw - 2, yy, 4, 1, COTSWOLD[4])
    c.rect(cx, wall_top - 47, 1, 6, COTSWOLD[0]); c.rect(cx - 2, wall_top - 45, 5, 1, COTSWOLD[1])
    # Jewel-toned stained-glass rose window centered high above the pointed portal
    _rose_window(b, cx, wall_top + 12, R=14, stone=COTSWOLD)
    _grand_portal(b, cx, base, w=34, h=46, arch='pointed', stone=COTSWOLD, wood=TIMBER_OAK, lamp=True)
    _steps(c, cx, base + 1, 52, rows=3, r=COTSWOLD)

    # Copper flèche bell spire crowning the main ridge + warming scriptorium chimney
    _fleche_spire(c, cx, wall_top - 48, h=50, copper=VERDIGRIS, stone=COTSWOLD)
    chim_x, chim_y = x0 + 46, wall_top - 32
    c.rect(chim_x, chim_y, 10, 20, COTSWOLD[2]); c.rect(chim_x - 1, chim_y - 2, 12, 3, COTSWOLD[0])
    b.smoke.append([chim_x + 5, chim_y - 3, 'chimney'])

    # Subtle ivy climbing one buttress
    climbing_ivy(c, x0 + 13, wall_top + 38, base - 4, seed=seed)

    return _finish(b)


def paint_abbey_wing(seed=6302):
    b = ScholarBuilding('worksite-scholar-abbey-wing', 10, 4, 152, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    wall_top = base - 68
    _ashlar_wall(c, x0 + 6, wall_top, b.W - 12, 68, stone=COTSWOLD, seed=seed)
    _buttress(c, x0 + 6, wall_top + 4, base, w=6, stone=COTSWOLD)
    _buttress(c, x1 - 12, wall_top + 4, base, w=6, stone=COTSWOLD)
    for wx in (x0 + 20, x0 + 36, x1 - 44, x1 - 28):
        _lancet_window(b, wx, wall_top + 14, w=8, h=20, stone=COTSWOLD, stained=False, lit_prob=0.82, seed=seed + wx)
    _grand_portal(b, cx, base, w=28, h=42, arch='pointed', stone=COTSWOLD, wood=TIMBER_OAK, lamp=True)
    stardew_hip_roof(b, x0 + 1, x1 - 1, wall_top, rise=38, hip=18, cover='slate', r=ROOF_SLATE, seed=seed)
    chim_x, chim_y = x1 - 36, wall_top - 22
    c.rect(chim_x, chim_y, 9, 16, COTSWOLD[2]); c.rect(chim_x - 1, chim_y - 2, 11, 2, COTSWOLD[0])
    b.smoke.append([chim_x + 4, chim_y - 3, 'chimney'])
    return _finish(b)


# ------------------------------------------------------------------ 4. Collegiate University & Clock Tower

def paint_university_main(seed=6401):
    b = ScholarBuilding('worksite-scholar-university-main', 18, 6, 232, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    # Warm collegiate red-brick & Cotswold-limestone quadrangle hall (Oxford / Harvard / Salamanca vibe)
    wall_top = base - 94
    soot_brick(c, x0 + 6, wall_top, b.W - 12, 94, r=WARM_BRICK, soot_top=0.14, seed=seed)
    # Crisp limestone quoins, stringcourse & base plinth
    c.rect(x0 + 6, base - 10, b.W - 12, 10, COTSWOLD[2]); c.rect(x0 + 6, base - 10, b.W - 12, 1, COTSWOLD[0])
    c.rect(x0 + 6, wall_top + 42, b.W - 12, 4, COTSWOLD[1]); c.rect(x0 + 6, wall_top + 42, b.W - 12, 1, COTSWOLD[0])
    c.rect(x0 + 6, wall_top, b.W - 12, 5, COTSWOLD[1]); c.rect(x0 + 6, wall_top, b.W - 12, 1, COTSWOLD[0])
    for qy in range(wall_top + 6, base - 10, 8):
        qw = 7 if (qy // 8) % 2 == 0 else 5
        c.rect(x0 + 6, qy, qw, 6, COTSWOLD[1]); c.rect(x1 - 6 - qw, qy, qw, 6, COTSWOLD[3])

    # Tall mullioned collegiate reading-hall windows across two storeys
    for wx in (x0 + 20, x0 + 44, x0 + 68, x1 - 80, x1 - 56, x1 - 32):
        _tall_window(b, wx, wall_top + 10, w=12, h=24, arch=True, frame=COTSWOLD, lit_prob=0.88, seed=seed + wx)
        _tall_window(b, wx, wall_top + 52, w=12, h=24, arch=False, frame=COTSWOLD, lit_prob=0.82, seed=seed + wx + 19)

    # Steep blue-slate hipped roof with paired dormer gables & collegiate chimney stacks
    stardew_hip_roof(b, x0 + 2, x1 - 2, wall_top, rise=48, hip=24, cover='slate', r=ROOF_SLATE, seed=seed)
    for dx in (x0 + 52, x1 - 64):
        c.rect(dx, wall_top - 26, 14, 18, COTSWOLD[2])
        c.rect(dx + 3, wall_top - 21, 8, 11, PANE[6])
        c.rect(dx + 3, wall_top - 21, 8, 2, PANE[7])
        c.rect(dx + 7, wall_top - 21, 1, 11, WHITE[1])
        c.rect(dx + 3, wall_top - 16, 8, 1, WHITE[1])
        b.lit(dx + 4, wall_top - 20, 6, 9, 'warm')
        for py in range(8):
            c.rect(dx - 1 + py, wall_top - 26 - py, 16 - py * 2, 1, ROOF_SLATE[1 if py < 4 else 2])
    for chx in (x0 + 28, x1 - 38):
        c.rect(chx, wall_top - 38, 10, 22, WARM_BRICK[2]); c.rect(chx - 1, wall_top - 40, 12, 3, COTSWOLD[1])
        b.smoke.append([chx + 5, wall_top - 41, 'chimney'])

    # Soaring central Collegiate Gatehouse Clock Tower rising smoothly from ground to crenellated pinnacles
    tw = 62
    tx0 = cx - tw // 2
    t_top = wall_top - 78
    _ashlar_wall(c, tx0, t_top, tw, base - t_top, stone=COTSWOLD, seed=seed + 13)
    op.cast(c, tx0 + tw, t_top + 6, 5, base - t_top - 6, 0.32)
    # Corner tower turrets & pinnacles
    for side in (tx0 - 3, tx0 + tw - 5):
        c.rect(side, t_top - 14, 8, base - t_top + 14, COTSWOLD[1 if side < cx else 3])
        c.rect(side, t_top - 14, 2, base - t_top + 14, COTSWOLD[0])
        c.rect(side + 1, t_top - 22, 6, 8, COTSWOLD[1]); c.rect(side + 3, t_top - 27, 2, 5, BRASS[0])
    # Crenellated parapet between corner turrets
    for mx in range(tx0 + 6, tx0 + tw - 8, 9):
        c.rect(mx, t_top - 5, 5, 5, COTSWOLD[1]); c.rect(mx, t_top - 5, 5, 1, COTSWOLD[0])
    # Brass clock face high on the gatehouse tower + university crest bay window below
    clock_face(c, cx, t_top + 24, R=13, rim=BRASS, face=CREAM)
    _lancet_window(b, cx - 10, t_top + 48, w=20, h=24, stone=COTSWOLD, stained=True, lit_prob=1.0, seed=seed + 31)
    # Grand arched collegiate gatehouse archway
    _grand_portal(b, cx, base, w=36, h=46, arch='pointed', stone=COTSWOLD, wood=DARK_OAK, lamp=True, fanlight=True)
    _steps(c, cx, base + 1, 56, rows=3, r=COTSWOLD)
    # University banner staff flying from tower summit
    c.rect(cx, t_top - 24, 1, 20, IRON[4])
    b.overlay('flag-cobalt', cx + 1, t_top - 23)
    # Ivy climbing the lower brick flank
    climbing_ivy(c, x0 + 13, wall_top + 44, base - 6, seed=seed + 4)

    return _finish(b)


def paint_university_wing(seed=6402):
    b = ScholarBuilding('worksite-scholar-university-wing', 10, 4, 158, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    wall_top = base - 72
    soot_brick(c, x0 + 6, wall_top, b.W - 12, 72, r=WARM_BRICK, soot_top=0.14, seed=seed)
    c.rect(x0 + 6, base - 8, b.W - 12, 8, COTSWOLD[2]); c.rect(x0 + 6, wall_top, b.W - 12, 4, COTSWOLD[1])
    for wx in (x0 + 18, x0 + 38, x1 - 50, x1 - 30):
        _tall_window(b, wx, wall_top + 12, w=11, h=22, arch=True, frame=COTSWOLD, lit_prob=0.85, seed=seed + wx)
    _grand_portal(b, cx, base, w=28, h=42, arch='pointed', stone=COTSWOLD, wood=DARK_OAK, lamp=True, fanlight=True)
    stardew_hip_roof(b, x0 + 1, x1 - 1, wall_top, rise=36, hip=16, cover='slate', r=ROOF_SLATE, seed=seed)
    # Small copper lantern cupola on roof ridge
    _bell_cupola(c, cx, wall_top - 26, w=16, h=24, trim=COTSWOLD, roof_r=VERDIGRIS)
    return _finish(b)


# ------------------------------------------------------------------ 5. Islamic Madrasa & Bait al-Hikma

def paint_madrasa_main(seed=6501):
    b = ScholarBuilding('worksite-scholar-madrasa-main', 18, 6, 224, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    # Warm honey-sandstone two-storey madrasa facade with recessed student hujra arcades
    wall_top = base - 88
    _ashlar_wall(c, x0 + 6, wall_top, b.W - 12, 88, stone=SANDSTONE, seed=seed)
    # Glazed cobalt-and-turquoise calligraphic cornice band
    c.rect(x0 + 6, wall_top, b.W - 12, 7, COBALT_TILE[2])
    for kx in range(x0 + 10, x1 - 10, 6):
        c.rect(kx, wall_top + 2, 3, 2, TURQ_TILE[0 if kx % 12 else 1])
        c.p(kx + 1, wall_top + 4, SAFFRON[1])

    # Flanking two-storey arched hujra alcoves with cedar mashrabiya lattice screens
    for row_y in (wall_top + 14, wall_top + 50):
        for ax in (x0 + 18, x0 + 50, x1 - 68, x1 - 36):
            c.rect(ax - 1, row_y - 2, 20, 26, TURQ_TILE[3])
            for py in range(row_y, row_y + 22):
                for px in range(ax, ax + 18):
                    if py < row_y + 7 and math.hypot(px - (ax + 9), py - (row_y + 7)) > 9:
                        continue
                    is_lat = (px + py) % 3 == 0 or (px - py) % 3 == 0
                    c.p(px, py, TEAK_WOOD[2] if is_lat else PLUM_SHADE[5])
            b.lit(ax + 3, row_y + 6, 12, 13, 'warm')

    # Flat paved madrasa roof deck + twin turquoise ribbed onion domes flanking the central pishtaq
    deck_y = wall_top - 26
    _flat_roof_deck(c, x0 + 6, deck_y, b.W - 12, 26, deck=SANDSTONE, para=BUFF, seed=seed)
    ribbed_dome(c, x0 + 52, deck_y + 12, rx=24, rise=34, r=TURQ_TILE, ribs=10, finial=IMPERIAL_GOLD, drum_h=12, drum_r=COBALT_TILE)
    ribbed_dome(c, x1 - 52, deck_y + 12, rx=24, rise=34, r=TURQ_TILE, ribs=10, finial=IMPERIAL_GOLD, drum_h=12, drum_r=COBALT_TILE)

    # Soaring central Pishtaq portal framing a deep pointed iwan with gilded muqarnas crown
    pw, ph = 78, 122
    px0 = cx - pw // 2
    py0 = base - ph
    glazed_iwan_tilework(c, px0, py0, pw, ph, border=COBALT_TILE, accent=TURQ_TILE, gold=SAFFRON)
    op.cast(c, px0 + pw, py0 + 8, 5, ph - 8, 0.34)
    # Recessed pointed iwan vault + muqarnas honeycomb steps
    _grand_portal(b, cx, base, w=40, h=52, arch='pointed', stone=TURQ_TILE, wood=TEAK_WOOD, lamp=True)
    for tier in range(3):
        mw = 36 - tier * 8
        c.rect(cx - mw // 2, py0 + 18 + tier * 5, mw, 4, SAFFRON[1 if tier % 2 == 0 else 2])
        for mx in range(cx - mw // 2 + 2, cx + mw // 2 - 2, 5):
            c.rect(mx, py0 + 19 + tier * 5, 2, 3, COBALT_TILE[3])
    # Twin slender tiled guldasta corner turrets crowning the pishtaq
    for tx in (px0 - 2, px0 + pw - 6):
        c.rect(tx, py0 - 16, 8, 18, TURQ_TILE[2]); c.rect(tx, py0 - 16, 2, 18, TURQ_TILE[0])
        c.rect(tx + 1, py0 - 20, 6, 4, IMPERIAL_GOLD[1]); c.p(tx + 3, py0 - 22, IMPERIAL_GOLD[0])

    _steps(c, cx, base + 1, 56, rows=3, r=SANDSTONE)
    return _finish(b)


def paint_madrasa_wing(seed=6502):
    b = ScholarBuilding('worksite-scholar-madrasa-wing', 10, 4, 156, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    wall_top = base - 64
    _ashlar_wall(c, x0 + 6, wall_top, b.W - 12, 64, stone=SANDSTONE, seed=seed)
    c.rect(x0 + 6, wall_top, b.W - 12, 6, TURQ_TILE[2]); c.rect(x0 + 6, wall_top + 2, b.W - 12, 2, SAFFRON[1])
    for ax in (x0 + 18, x1 - 36):
        c.rect(ax - 1, wall_top + 14, 20, 24, TURQ_TILE[3])
        for py in range(wall_top + 16, wall_top + 38):
            for px in range(ax, ax + 18):
                if py < wall_top + 23 and math.hypot(px - (ax + 9), py - (wall_top + 23)) > 9:
                    continue
                is_lat = (px + py) % 3 == 0 or (px - py) % 3 == 0
                c.p(px, py, TEAK_WOOD[2] if is_lat else PLUM_SHADE[5])
        b.lit(ax + 3, wall_top + 20, 12, 14, 'warm')
    _grand_portal(b, cx, base, w=28, h=42, arch='pointed', stone=TURQ_TILE, wood=TEAK_WOOD, lamp=True)
    deck_y = wall_top - 22
    _flat_roof_deck(c, x0 + 6, deck_y, b.W - 12, 22, deck=SANDSTONE, para=BUFF, seed=seed)
    ribbed_dome(c, cx, deck_y + 10, rx=20, rise=26, r=TURQ_TILE, ribs=8, finial=IMPERIAL_GOLD, drum_h=8, drum_r=SANDSTONE)
    return _finish(b)


# ------------------------------------------------------------------ 6. Buddhist Mahavihara Monastery (Nalanda / Wat)

def paint_vihara_main(seed=6601):
    b = ScholarBuilding('worksite-scholar-vihara-main', 18, 6, 222, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    # Broad stepped brick-and-stucco monastic terrace
    c.rect(x0 + 4, base - 10, b.W - 8, 10, SAND_RED[3]); c.rect(x0 + 4, base - 10, b.W - 8, 2, SAND_RED[1])
    _steps(c, cx, base + 1, 66, rows=4, r=SAND_RED)

    # Rich Nalanda terracotta-brick two-tier monastery body with carved cream stucco chaitya niches
    wall_top = base - 84
    soot_brick(c, x0 + 8, wall_top, b.W - 16, 74, r=SAND_RED, soot_top=0.10, seed=seed)
    c.rect(x0 + 6, wall_top + 34, b.W - 12, 4, CREAM[1]); c.rect(x0 + 6, wall_top, b.W - 12, 5, CREAM[1])

    # Carved horseshoe chaitya niches with warm golden butter-lamp glow + pillared lower chanting veranda
    for nx in (x0 + 22, x0 + 52, x0 + 82, x1 - 94, x1 - 64, x1 - 34):
        ncx = nx + 6
        c.rect(nx - 1, wall_top + 9, 14, 19, CREAM[2]); c.rect(nx, wall_top + 7, 12, 3, CREAM[0])
        for py in range(wall_top + 10, wall_top + 26):
            for px in range(nx + 1, nx + 11):
                if py < wall_top + 15 and math.hypot(px - ncx + 0.5, py - (wall_top + 15)) > 5.2:
                    continue
                c.p(px, py, PLUM_SHADE[6 if py < wall_top + 20 else 5])
        c.rect(nx + 4, wall_top + 18, 4, 6, IMPERIAL_GOLD[1]); c.rect(nx + 5, wall_top + 16, 2, 2, IMPERIAL_GOLD[0])
        b.lit(nx + 2, wall_top + 13, 8, 11, 'warm')
    for px in range(x0 + 18, x1 - 18, 22):
        if abs(px - cx) < 26:
            continue
        c.rect(px, wall_top + 38, 6, 36, TEAK_WOOD[2]); c.rect(px, wall_top + 38, 2, 36, TEAK_WOOD[0])
        c.rect(px - 2, wall_top + 38, 10, 3, IMPERIAL_GOLD[1])

    _grand_portal(b, cx, base - 4, w=36, h=46, arch='round', stone=CREAM, wood=TEAK_WOOD, lamp=True)

    # Tiered sweeping terracotta hipped monastery roof + soaring central Stupa-Shikhara spire & corner chhatris
    stardew_hip_roof(b, x0 + 2, x1 - 2, wall_top, rise=42, hip=22, cover='pantile', r=TERRACOTTA, seed=seed)
    _stupa_spire(c, cx, wall_top - 20, rx=26, h=62, stone=SAND_RED, gold=IMPERIAL_GOLD)
    chhatri_kiosk(c, x0 + 44, wall_top - 22, w=22, h=20, stone=SAND_RED, dome_r=CREAM)
    chhatri_kiosk(c, x1 - 44, wall_top - 22, w=22, h=20, stone=SAND_RED, dome_r=CREAM)

    # Fluttering monastic prayer flags at outer terrace corners
    for fx in (x0 + 14, x1 - 14):
        c.rect(fx, base - 34, 2, 24, TEAK_WOOD[3])
        b.overlay('flag-saffron', fx + 1, base - 33)

    return _finish(b)


def paint_vihara_wing(seed=6602):
    b = ScholarBuilding('worksite-scholar-vihara-wing', 10, 4, 148, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    wall_top = base - 64
    soot_brick(c, x0 + 6, wall_top, b.W - 12, 64, r=SAND_RED, soot_top=0.10, seed=seed)
    c.rect(x0 + 6, wall_top, b.W - 12, 4, CREAM[1])
    for wx in (x0 + 20, x1 - 34):
        c.rect(wx - 2, wall_top + 14, 16, 22, CREAM[2]); c.rect(wx - 1, wall_top + 13, 14, 2, CREAM[0])
        c.rect(wx, wall_top + 16, 12, 18, TEAK_WOOD[3])
        c.rect(wx + 2, wall_top + 18, 8, 14, PLUM_SHADE[5])
        c.rect(wx + 5, wall_top + 18, 2, 14, TEAK_WOOD[2])
        b.lit(wx + 2, wall_top + 18, 8, 13, 'warm')
    _grand_portal(b, cx, base, w=28, h=42, arch='round', stone=CREAM, wood=TEAK_WOOD, lamp=True)
    stardew_hip_roof(b, x0 + 1, x1 - 1, wall_top, rise=36, hip=18, cover='pantile', r=TERRACOTTA, seed=seed)
    return _finish(b)


# ------------------------------------------------------------------ 7. East Asian Confucian Academy (Shuyuan / Seowon)

def paint_academy_main(seed=6701):
    b = ScholarBuilding('worksite-scholar-academy-main', 18, 6, 218, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    # White carved marble academy podium & balustrades
    c.rect(x0 + 4, base - 12, b.W - 8, 12, MARBLE[2]); c.rect(x0 + 4, base - 12, b.W - 8, 2, MARBLE[0])
    for bx in range(x0 + 12, x1 - 12, 16):
        if abs(bx - cx) < 34:
            continue
        c.rect(bx, base - 17, 3, 6, MARBLE[0])
    c.rect(x0 + 8, base - 15, cx - 38 - (x0 + 8), 2, MARBLE[1])
    c.rect(cx + 38, base - 15, (x1 - 8) - (cx + 38), 2, MARBLE[1])
    _steps(c, cx, base + 1, 68, rows=4, r=MARBLE)

    # Lower hall: limewashed plaster bays framed in vermilion columns & glowing timber lattice screens
    wall_top = base - 76
    c.rect(x0 + 10, wall_top, b.W - 20, 64, LIMEWASH[1])
    op.cast(c, x0 + 10, wall_top, b.W - 20, 10, 0.45)
    _dougong_frieze(c, x0 + 8, wall_top, b.W - 16, h=8)
    cols = 8
    for i in range(cols):
        px = x0 + 16 + round(i * (b.W - 32) / (cols - 1))
        if abs(px - cx) < 18:
            continue
        c.rect(px - 3, wall_top + 8, 6, 56, VERMILION[2])
        c.rect(px - 3, wall_top + 8, 2, 56, VERMILION[0])
        c.rect(px + 2, wall_top + 8, 1, 56, VERMILION[4])
        # Stone drum base under each column
        c.rect(px - 4, base - 15, 8, 4, MARBLE[1])

    # Lattice study windows glowing warm parchment-amber at dusk
    for wx in (x0 + 28, x0 + 62, x1 - 80, x1 - 46):
        c.rect(wx, wall_top + 18, 20, 26, DARK_OAK[3])
        c.rect(wx + 2, wall_top + 20, 16, 22, WARM_CANVAS[2])
        for gx in range(wx + 6, wx + 18, 4):
            c.rect(gx, wall_top + 20, 1, 22, DARK_OAK[3])
        for gy in range(wall_top + 25, wall_top + 42, 5):
            c.rect(wx + 2, gy, 16, 1, DARK_OAK[3])
        b.lit(wx + 2, wall_top + 20, 16, 22, 'warm')

    # Inscribed academy plaque above the grand portal
    c.rect(cx - 20, wall_top + 9, 40, 11, COBALT_TILE[3])
    c.rect(cx - 19, wall_top + 10, 38, 9, COBALT_TILE[4])
    for gx in range(cx - 13, cx + 14, 7):
        c.rect(gx, wall_top + 13, 4, 4, IMPERIAL_GOLD[0])

    _grand_portal(b, cx, base - 4, w=34, h=44, arch='flat', stone=VERMILION, wood=DARK_OAK, lamp=True)

    # Double-eaved sweeping charcoal-kawara irimoya roof with gilded ridge terminals!
    stardew_irimoya_roof(b, x0 - 2, x1 + 2, wall_top, rise=36, r=KAWARA, seed=seed)
    # Upper pavilion clerestory tier
    ux0, ux1 = x0 + 36, x1 - 36
    u_top = wall_top - 48
    c.rect(ux0, u_top, ux1 - ux0, 22, VERMILION[2])
    _dougong_frieze(c, ux0 - 2, u_top, ux1 - ux0 + 4, h=6)
    for wx in range(ux0 + 16, ux1 - 24, 28):
        c.rect(wx, u_top + 8, 16, 11, WARM_CANVAS[2])
        b.lit(wx + 1, u_top + 9, 14, 9, 'warm')
    stardew_irimoya_roof(b, ux0 - 10, ux1 + 10, u_top, rise=40, r=KAWARA, seed=seed + 9)
    # Upturned gilded chiwen dragon-ridge finials
    for fx in (ux0 + 14, ux1 - 18):
        c.rect(fx, u_top - 42, 5, 6, IMPERIAL_GOLD[1]); c.p(fx + 2, u_top - 44, IMPERIAL_GOLD[0])

    # Hanging red academy lanterns under the eave
    b.overlay('bazaar-lanterns', cx - 56, wall_top + 14)
    b.overlay('bazaar-lanterns', cx + 56, wall_top + 14)

    return _finish(b)


def paint_academy_wing(seed=6702):
    b = ScholarBuilding('worksite-scholar-academy-wing', 10, 4, 150, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    c.rect(x0 + 4, base - 7, b.W - 8, 7, MARBLE[2])
    wall_top = base - 62
    c.rect(x0 + 8, wall_top, b.W - 16, 55, LIMEWASH[1])
    _dougong_frieze(c, x0 + 6, wall_top, b.W - 12, h=6)
    for wx in (x0 + 18, x1 - 36):
        c.rect(wx, wall_top + 14, 18, 22, DARK_OAK[3]); c.rect(wx + 2, wall_top + 16, 14, 18, WARM_CANVAS[2])
        for gx in range(wx + 6, wx + 16, 4):
            c.rect(gx, wall_top + 16, 1, 18, DARK_OAK[3])
        for gy in range(wall_top + 21, wall_top + 33, 5):
            c.rect(wx + 2, gy, 14, 1, DARK_OAK[3])
        b.lit(wx + 2, wall_top + 16, 14, 18, 'warm')
    _grand_portal(b, cx, base - 2, w=28, h=42, arch='flat', stone=VERMILION, wood=DARK_OAK, lamp=True)
    stardew_irimoya_roof(b, x0 - 2, x1 + 2, wall_top, rise=40, r=KAWARA, seed=seed)
    return _finish(b)


# ------------------------------------------------------------------ 8. Mesoamerican Calmecac / Andean Yachaywasi

def paint_calmecac_main(seed=6801):
    b = ScholarBuilding('worksite-scholar-calmecac-main', 16, 6, 190, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    # Broad stepped volcanic stone & cream lime-stucco ceremonial base
    c.rect(x0 + 2, base - 16, b.W - 4, 16, TEZONTLE[3]); c.rect(x0 + 2, base - 16, b.W - 4, 2, MARBLE[0])
    c.rect(x0 + 6, base - 24, b.W - 12, 8, MARBLE[2]); c.rect(x0 + 6, base - 24, b.W - 12, 2, MARBLE[0])
    _steps(c, cx, base + 1, 70, rows=6, r=MARBLE)

    # Cream plastered scribal hall with deep-red ochre dado & jade-green stepped-fret frieze
    wall_top = base - 88
    _ashlar_wall(c, x0 + 10, wall_top, b.W - 20, 64, stone=MARBLE, seed=seed)
    c.rect(x0 + 10, base - 38, b.W - 20, 14, POMP_RED[2]); c.rect(x0 + 10, base - 38, b.W - 20, 2, POMP_RED[0])
    c.rect(x0 + 8, wall_top, b.W - 16, 11, POMP_RED[2])
    for fx in range(x0 + 14, x1 - 16, 12):
        c.rect(fx, wall_top + 3, 6, 5, JADE_TRIM[1]); c.rect(fx + 2, wall_top + 4, 2, 3, SAFFRON[0])

    # Recessed colonnade bays & timber-linteled codex chambers with warm interior torchlight
    for ax in (x0 + 22, x0 + 54, x1 - 74, x1 - 42):
        c.rect(ax - 2, wall_top + 14, 24, 5, TEAK_WOOD[2]); c.rect(ax - 2, wall_top + 14, 24, 1, TEAK_WOOD[0])
        c.rect(ax, wall_top + 19, 20, 31, PLUM_SHADE[6])
        c.rect(ax + 2, wall_top + 24, 16, 22, POMP_RED[4])
        c.rect(ax + 6, wall_top + 28, 8, 14, TEAK_WOOD[4])
        c.rect(ax + 8, wall_top + 32, 4, 6, SAFFRON[2])
        b.lit(ax + 4, wall_top + 24, 12, 20, 'warm')
    _grand_portal(b, cx, base - 8, w=34, h=44, arch='flat', stone=POMP_RED, wood=TEAK_WOOD, lamp=True)

    # Flat terrace roof deck & sculpted Mesoamerican roof comb with jade chalchihuitl disks
    deck_y = wall_top - 26
    _flat_roof_deck(c, x0 + 10, deck_y, b.W - 20, 26, deck=MARBLE, para=POMP_RED, seed=seed)
    _meso_roof_comb(c, cx - 58, deck_y + 2, 116, h=18, stone=MARBLE, accent=POMP_RED, jade=JADE_TRIM)

    for bx in (x0 + 18, x1 - 18):
        c.rect(bx - 3, base - 30, 7, 6, TEZONTLE[2])
        b.overlay('flame-brazier', bx, base - 35)

    return _finish(b)


def paint_calmecac_wing(seed=6802):
    b = ScholarBuilding('worksite-scholar-calmecac-wing', 10, 4, 144, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    c.rect(x0 + 4, base - 10, b.W - 8, 10, TEZONTLE[3]); _steps(c, cx, base + 1, 44, rows=3, r=MARBLE)
    wall_top = base - 64
    _ashlar_wall(c, x0 + 8, wall_top, b.W - 16, 54, stone=MARBLE, seed=seed)
    c.rect(x0 + 8, wall_top, b.W - 16, 8, POMP_RED[2])
    for fx in range(x0 + 14, x1 - 16, 12):
        c.rect(fx, wall_top + 2, 5, 4, JADE_TRIM[1])
    for wx in (x0 + 18, x1 - 32):
        c.rect(wx - 1, wall_top + 14, 16, 4, TEAK_WOOD[2])
        c.rect(wx, wall_top + 18, 14, 18, POMP_RED[4]); c.rect(wx + 3, wall_top + 21, 8, 12, PLUM_SHADE[5])
        b.lit(wx + 3, wall_top + 21, 8, 12, 'warm')
    _grand_portal(b, cx, base - 4, w=28, h=42, arch='flat', stone=POMP_RED, wood=TEAK_WOOD, lamp=True)
    deck_y = wall_top - 22
    _flat_roof_deck(c, x0 + 8, deck_y, b.W - 16, 22, deck=MARBLE, para=POMP_RED, seed=seed)
    return _finish(b)


# ------------------------------------------------------------------ 9. Sahelian Sankore Madrasa (Timbuktu / Djenne)

def paint_sankore_main(seed=6901):
    b = ScholarBuilding('worksite-scholar-sankore-main', 16, 6, 212, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    # Sculpted warm-ochre earthen hall with rhythmic tapered buttresses & projecting toron timber beams
    wall_top = base - 82
    _ashlar_wall(c, x0 + 6, wall_top, b.W - 12, 82, stone=ADOBE, seed=seed)
    for bx in range(x0 + 12, x1 - 12, 24):
        if abs(bx - cx) < 28:
            continue
        # Tapered adobe pilaster rising into a rounded parapet pinnacle
        c.rect(bx, wall_top - 12, 9, 94, ADOBE[1])
        c.rect(bx + 7, wall_top - 12, 3, 94, ADOBE[4])
        c.rect(bx + 1, wall_top - 16, 7, 4, ADOBE[0])
        for ty in range(wall_top + 8, base - 16, 12):
            c.rect(bx - 2, ty, 4, 2, DARK_OAK[3]); c.rect(bx + 7, ty, 4, 2, DARK_OAK[3])

    # Recessed shadowed manuscript study bays with carved cedar shutters & warm lantern glow
    for wx in (x0 + 26, x0 + 52, x1 - 70, x1 - 44):
        c.rect(wx - 2, wall_top + 18, 20, 4, DARK_OAK[2]); c.rect(wx - 2, wall_top + 18, 20, 1, DARK_OAK[0])
        c.rect(wx, wall_top + 22, 16, 28, PLUM_SHADE[5])
        c.rect(wx + 2, wall_top + 24, 12, 24, ADOBE[4])
        for bx in (wx + 5, wx + 10):
            c.rect(bx, wall_top + 24, 2, 24, DARK_OAK[3])
        c.rect(wx + 2, wall_top + 35, 12, 2, DARK_OAK[3])
        b.lit(wx + 3, wall_top + 25, 10, 18, 'warm')

    # Flat earthen terrace roof + iconic soaring tapered Sankore pyramidal minaret tower!
    deck_y = wall_top - 26
    _flat_roof_deck(c, x0 + 6, deck_y, b.W - 12, 26, deck=ADOBE, para=OCHRE, seed=seed)
    _sahel_tower(c, cx, wall_top + 2, hw=26, h=74, adobe=ADOBE, wood=DARK_OAK, seed=seed + 5)

    # Studded dark timber Sankore portal with iron bosses
    _grand_portal(b, cx, base, w=34, h=46, arch='flat', stone=OCHRE, wood=DARK_OAK, lamp=True)
    for sy in range(base - 38, base - 8, 8):
        for sx in (cx - 10, cx - 5, cx + 5, cx + 10):
            c.p(sx, sy, IRON[2])

    return _finish(b)


def paint_sankore_wing(seed=6902):
    b = ScholarBuilding('worksite-scholar-sankore-wing', 10, 4, 146, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    wall_top = base - 64
    _ashlar_wall(c, x0 + 6, wall_top, b.W - 12, 64, stone=ADOBE, seed=seed)
    for bx in (x0 + 8, x0 + 38, x1 - 46, x1 - 16):
        c.rect(bx, wall_top - 8, 7, 72, ADOBE[1]); c.rect(bx + 5, wall_top - 8, 2, 72, ADOBE[4])
        for ty in range(wall_top + 10, base - 16, 12):
            c.rect(bx - 2, ty, 3, 2, DARK_OAK[3])
    for wx in (x0 + 20, x1 - 32):
        c.rect(wx - 1, wall_top + 15, 14, 3, DARK_OAK[2])
        c.rect(wx, wall_top + 18, 12, 20, ADOBE[4]); c.rect(wx + 5, wall_top + 18, 2, 20, DARK_OAK[3])
        c.rect(wx + 1, wall_top + 27, 10, 2, DARK_OAK[3])
        b.lit(wx + 2, wall_top + 20, 8, 15, 'warm')
    _grand_portal(b, cx, base, w=28, h=42, arch='flat', stone=OCHRE, wood=DARK_OAK, lamp=True)
    deck_y = wall_top - 22
    _flat_roof_deck(c, x0 + 6, deck_y, b.W - 12, 22, deck=ADOBE, para=OCHRE, seed=seed)
    return _finish(b)


# ------------------------------------------------------------------ 10. Modern University Library & Science Commons

def paint_modern_main(seed=7001):
    b = ScholarBuilding('worksite-scholar-modern-main', 18, 6, 198, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    # Broad architectural granite steps & sleek limestone-and-cedar university library facade
    _steps(c, cx, base + 1, 86, rows=3, r=LIMESTONE)
    wall_top = base - 94
    board_concrete(c, x0 + 4, wall_top, b.W - 8, 94, r=LIMESTONE, lift_h=14, seed=seed)
    # Warm cedar-slatted academic atrium frieze across the upper cantilever + cast shadow
    c.rect(x0 + 2, wall_top - 4, b.W - 4, 14, CEDAR_SLAT[2]); c.rect(x0 + 2, wall_top - 4, b.W - 4, 2, CEDAR_SLAT[0])
    for sx in range(x0 + 6, x1 - 6, 4):
        c.rect(sx, wall_top - 2, 1, 12, CEDAR_SLAT[4])
    op.cast(c, x0 + 4, wall_top + 10, b.W - 8, 5, 0.56)

    # Double-height dark architectural glazed library reading wall revealing silhouetted bookstacks!
    for gx, gw in ((x0 + 16, 86), (x1 - 102, 86)):
        c.rect(gx - 2, wall_top + 14, gw + 4, 68, ALU[3])
        c.rect(gx, wall_top + 16, gw, 64, MODERN_GLASS[6])
        c.rect(gx, wall_top + 16, gw, 4, MODERN_GLASS[7])
        # Interior sunlit floor slab & warm bookstack silhouettes behind dark glass
        c.rect(gx, wall_top + 48, gw, 4, LIMESTONE[2])
        c.rect(gx, wall_top + 52, gw, 2, MODERN_GLASS[7])
        for shelf_y in (wall_top + 28, wall_top + 38, wall_top + 60, wall_top + 70):
            for bx in range(gx + 6, gx + gw - 10, 14):
                c.rect(bx, shelf_y, 10, 6, TIMBER_OAK[3 if (bx + shelf_y) % 28 else 2])
                c.rect(bx + 1, shelf_y + 1, 8, 1, TIMBER_OAK[1])
        # Subtle diagonal sky reflection across panes
        for k in range(28):
            c.p(gx + 4 + k, wall_top + 44 - k, MODERN_GLASS[4])
            c.p(gx + gw - 32 + k, wall_top + 76 - k, MODERN_GLASS[4])
        # Crisp anodized aluminium mullions
        for mx in range(gx + 14, gx + gw, 14):
            c.rect(mx, wall_top + 16, 2, 64, ALU[2])
        b.lit(gx + 2, wall_top + 18, gw - 4, 60, 'warm')

    # Recessed glass-and-limestone grand atrium entrance
    c.rect(cx - 28, wall_top + 14, 56, 76, LIMESTONE[1])
    _grand_portal(b, cx, base - 2, w=38, h=46, arch='flat', stone=ALU, wood=MODERN_GLASS, lamp=True)
    # Upper atrium skylight glass panel
    c.rect(cx - 20, wall_top + 20, 40, 20, MODERN_GLASS[5])
    c.rect(cx - 20, wall_top + 20, 40, 3, MODERN_GLASS[7])
    c.rect(cx - 1, wall_top + 20, 2, 20, ALU[2])
    b.lit(cx - 18, wall_top + 22, 36, 16, 'warm')

    # Walkable architectural flat roof with dark gravel membrane, green-roof strip & solar research array!
    deck_y = wall_top - 44
    _flat_roof_deck(c, x0 + 4, deck_y, b.W - 8, 40, deck=GRAVEL_DARK, para=LIMESTONE, seed=seed)
    c.rect(x0 + 14, deck_y + 8, 56, 22, FOLIAGE[3]); c.rect(x0 + 16, deck_y + 10, 52, 18, FOLIAGE[2])
    for fx in range(x0 + 18, x0 + 64, 7):
        c.rect(fx, deck_y + 12 + (fx % 5), 4, 3, FOLIAGE[1])
    solar_array(c, cx + 10, deck_y + 8, x1 - 14, deck_y + 32, rows=2)
    # Raised glass skylight monitor over central atrium
    c.rect(cx - 24, deck_y + 10, 48, 18, ALU[3]); c.rect(cx - 22, deck_y + 12, 44, 14, MODERN_GLASS[4])
    for sx in range(cx - 14, cx + 20, 10):
        c.rect(sx, deck_y + 12, 1, 14, ALU[1])

    return _finish(b)


def paint_modern_wing(seed=7002):
    b = ScholarBuilding('worksite-scholar-modern-wing', 10, 4, 146, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    wall_top = base - 68
    board_concrete(c, x0 + 4, wall_top, b.W - 8, 68, r=LIMESTONE, lift_h=12, seed=seed)
    c.rect(x0 + 4, wall_top, b.W - 8, 8, CEDAR_SLAT[2])
    op.cast(c, x0 + 4, wall_top + 8, b.W - 8, 4, 0.58)
    for wx in (x0 + 14, x1 - 46):
        c.rect(wx - 1, wall_top + 13, 34, 24, ALU[3])
        c.rect(wx, wall_top + 14, 32, 22, MODERN_GLASS[6])
        c.rect(wx, wall_top + 14, 32, 3, MODERN_GLASS[7])
        c.rect(wx + 15, wall_top + 14, 2, 22, ALU[2])
        for k in range(12):
            c.p(wx + 3 + k, wall_top + 32 - k, MODERN_GLASS[4])
        b.lit(wx + 2, wall_top + 16, 28, 18, 'warm')
    _grand_portal(b, cx, base, w=30, h=42, arch='flat', stone=ALU, wood=MODERN_GLASS, lamp=True)
    deck_y = wall_top - 28
    _flat_roof_deck(c, x0 + 4, deck_y, b.W - 8, 28, deck=GRAVEL_DARK, para=LIMESTONE, seed=seed)
    solar_array(c, x0 + 14, deck_y + 6, x1 - 14, deck_y + 22, rows=1)
    return _finish(b)


# ------------------------------------------------------------------ 11-15. Dedicated Observatories, Schools & Conservatory

def paint_observatory_ancient(seed=7101):
    """Elevated stone astronomical observatory platform with monumental brass armillary sphere & mural quadrant."""
    b = ScholarBuilding('worksite-scholar-observatory-ancient', 10, 5, 178, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    # Stepped battered stone astronomical plinth & chart-room podium
    wall_top = base - 70
    _ashlar_wall(c, x0 + 6, wall_top, b.W - 12, 70, stone=SANDSTONE, rusticated_h=14, seed=seed)
    # Turquoise astronomical star-tile frieze
    c.rect(x0 + 6, wall_top, b.W - 12, 6, COBALT_TILE[2])
    for sx in range(x0 + 14, x1 - 14, 14):
        c.p(sx, wall_top + 3, SAFFRON[0]); c.p(sx + 1, wall_top + 2, SAFFRON[1])
    for wx in (x0 + 18, x1 - 28):
        _tall_window(b, wx, wall_top + 18, w=10, h=20, arch=True, frame=TRAVERTINE, lit_prob=0.95, seed=seed + wx)
    _grand_portal(b, cx, base, w=28, h=42, arch='pointed', stone=TRAVERTINE, wood=TEAK_WOOD, lamp=True)

    # Open-sky stone observation deck seen from 3/4 above
    deck_y = wall_top - 32
    _flat_roof_deck(c, x0 + 6, deck_y, b.W - 12, 32, deck=TRAVERTINE, para=SANDSTONE, seed=seed)
    # Monumental brass armillary sphere (left-center) & graduated mural quadrant (right)
    _armillary_sphere(c, cx - 18, deck_y - 10, R=20, metal=BRASS, stone=TRAVERTINE)
    _mural_quadrant(c, cx + 22, deck_y + 18, w=24, h=28, stone=SANDSTONE, metal=BRASS)
    # Astronomer's night lantern on the parapet
    c.rect(x0 + 16, deck_y - 6, 4, 6, BRASS[2]); c.rect(x0 + 17, deck_y - 5, 2, 3, SAFFRON[0])
    b.lamp(x0 + 18, deck_y - 4, 'warm')

    return _finish(b)


def paint_observatory_dome(seed=7102):
    """Iconic domed astronomical observatory with normal-shaded slit dome, brass refractor & transit study wing."""
    b = ScholarBuilding('worksite-scholar-observatory-dome', 10, 5, 186, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    # Flanking brick-and-limestone transit-room wing on left & right
    wing_top = base - 58
    soot_brick(c, x0 + 6, wing_top, b.W - 12, 58, r=WARM_BRICK, soot_top=0.12, seed=seed)
    c.rect(x0 + 6, wing_top, b.W - 12, 4, LIMESTONE[1]); c.rect(x0 + 6, base - 8, b.W - 12, 8, LIMESTONE[2])
    _flat_roof_deck(c, x0 + 6, wing_top - 16, b.W - 12, 16, deck=ROOF_SLATE, para=LIMESTONE, seed=seed)
    for wx in (x0 + 14, x1 - 26):
        _tall_window(b, wx, wing_top + 14, w=11, h=20, arch=True, frame=LIMESTONE, lit_prob=0.92, seed=seed + wx)

    # Central cylindrical limestone rotunda drum shaded smoothly across its curve
    rx = 38
    drum_top = base - 86
    for dy in range(base - drum_top):
        for dx in range(-rx, rx + 1):
            nx = dx / max(1.0, rx)
            st = 0 if nx < -0.58 else 1 if nx < -0.14 else 2 if nx < 0.30 else 3 if nx < 0.68 else 4
            if (dy % 8 == 0) and abs(nx) < 0.92:
                st = min(5, st + 1)
            c.p(cx + dx, drum_top + dy, LIMESTONE[st])
    c.rect(cx - rx - 1, drum_top + 30, rx * 2 + 2, 3, LIMESTONE[0])
    # Curved gallery windows flanking the doorway on the drum
    for wx in (cx - 28, cx + 20):
        _tall_window(b, wx, drum_top + 10, w=8, h=16, arch=True, frame=LIMESTONE, lit_prob=0.90, seed=seed + wx)
    _grand_portal(b, cx, base, w=30, h=42, arch='round', stone=LIMESTONE, wood=DARK_OAK, lamp=True, fanlight=True)

    # Hemispherical slit telescope dome with gleaming brass refractor peeking skyward!
    _telescope_dome(b, cx, drum_top, rx=rx - 1, rise=38, dome_r=IVORY_DOME, trim_r=PATINA_DOME, slit=True)

    return _finish(b)


def paint_school_historic(seed=7103):
    """Storybook Stardew-style brick-and-limestone historic parish / grammar schoolhouse with white belfry cupola."""
    b = ScholarBuilding('worksite-scholar-school-historic', 9, 4, 164, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    wall_top = base - 64
    soot_brick(c, x0 + 6, wall_top, b.W - 12, 64, r=WARM_BRICK, soot_top=0.14, seed=seed)
    c.rect(x0 + 6, base - 7, b.W - 12, 7, COTSWOLD[2]); c.rect(x0 + 6, wall_top, b.W - 12, 4, WHITE[1])
    for wx in (x0 + 16, x0 + 36, x1 - 48, x1 - 28):
        _tall_window(b, wx, wall_top + 14, w=11, h=24, arch=True, frame=WHITE, lit_prob=0.86, seed=seed + wx)
    _grand_portal(b, cx, base, w=28, h=42, arch='round', stone=WHITE, wood=BARN_RED, lamp=True, fanlight=True)
    _steps(c, cx, base + 1, 40, rows=2, r=COTSWOLD)

    stardew_hip_roof(b, x0 + 1, x1 - 1, wall_top, rise=38, hip=16, cover='slate', r=ROOF_SLATE, seed=seed)
    _bell_cupola(c, cx, wall_top - 26, w=20, h=30, trim=WHITE, roof_r=ROOF_SLATE)
    chim_x, chim_y = x0 + 24, wall_top - 24
    c.rect(chim_x, chim_y, 8, 16, WARM_BRICK[2]); c.rect(chim_x - 1, chim_y - 2, 10, 2, COTSWOLD[1])
    b.smoke.append([chim_x + 4, chim_y - 3, 'chimney'])
    return _finish(b)


def paint_school_modern(seed=7104):
    """Bright mid-century / contemporary brick-and-limestone public school with deep ribbon windows and facade clock."""
    b = ScholarBuilding('worksite-scholar-school-modern', 11, 4, 152, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2

    wall_top = base - 74
    soot_brick(c, x0 + 4, wall_top, b.W - 8, 74, r=BUFF, soot_top=0.06, seed=seed)
    c.rect(x0 + 4, wall_top, b.W - 8, 6, LIMESTONE[1]); c.rect(x0 + 4, wall_top, b.W - 8, 2, LIMESTONE[0])
    op.cast(c, x0 + 4, wall_top + 6, b.W - 8, 4, 0.60)
    c.rect(x0 + 4, base - 7, b.W - 8, 7, LIMESTONE[2]); c.rect(x0 + 4, base - 7, b.W - 8, 1, LIMESTONE[0])
    # Horizontal ribbon classroom windows across both storeys in dark architectural glazing
    for ry in (wall_top + 12, wall_top + 42):
        for gx, gw in ((x0 + 14, 48), (x1 - 62, 48)):
            c.rect(gx - 2, ry - 2, gw + 4, 22, LIMESTONE[2])
            c.rect(gx - 2, ry - 2, gw + 4, 1, LIMESTONE[0])
            c.rect(gx, ry, gw, 18, MODERN_GLASS[6])
            c.rect(gx, ry, gw, 3, MODERN_GLASS[7])
            for k in range(10):
                c.p(gx + 3 + k, ry + 15 - k, MODERN_GLASS[4])
                c.p(gx + 27 + k, ry + 15 - k, MODERN_GLASS[4])
            for mx in range(gx + 12, gx + gw, 12):
                c.rect(mx, ry, 2, 18, ALU[2])
            c.rect(gx - 2, ry + 18, gw + 4, 2, LIMESTONE[3])
            op.cast(c, gx - 1, ry + 20, gw + 2, 2, 0.64)
            b.lit(gx + 2, ry + 2, gw - 4, 14, 'warm')
    # Central limestone entrance bay with cantilevered canopy & school wall clock
    c.rect(cx - 22, wall_top + 4, 44, 70, LIMESTONE[1])
    c.rect(cx - 22, wall_top + 4, 2, 70, LIMESTONE[0]); c.rect(cx + 20, wall_top + 4, 2, 70, LIMESTONE[3])
    clock_face(c, cx, wall_top + 16, R=8, rim=IRON, face=WHITE)
    c.rect(cx - 24, base - 46, 48, 5, ALU[2]); c.rect(cx - 24, base - 46, 48, 2, ALU[0])
    op.cast(c, cx - 22, base - 41, 44, 4, 0.56)
    _grand_portal(b, cx, base, w=32, h=42, arch='flat', stone=ALU, wood=MODERN_GLASS, lamp=True)
    deck_y = wall_top - 26
    _flat_roof_deck(c, x0 + 4, deck_y, b.W - 8, 26, deck=GRAVEL_DARK, para=LIMESTONE, seed=seed)
    c.rect(cx - 18, deck_y + 6, 36, 12, ALU[3]); c.rect(cx - 16, deck_y + 8, 32, 8, MODERN_GLASS[4])
    return _finish(b)


def paint_herbarium(seed=7105):
    """Victorian cast-iron & dark-glass palm conservatory revealing lush palms & terracotta pots inside."""
    b = ScholarBuilding('worksite-scholar-herbarium', 8, 4, 144, seed)
    c, x0, x1, base = b.c, b.x0, b.x1, b.base
    cx = (x0 + x1) // 2
    L, R = x0 + 6, x1 - 6
    wall_top = base - 46
    arch_h = 38
    # Dark botanical-tinted glass vault & straight side walls behind crisp white-painted cast-iron ribs
    for py in range(wall_top - arch_h, wall_top):
        t = (wall_top - py) / max(1.0, arch_h)
        hw = round(((R - L) / 2.0) * math.sqrt(max(0.0, 1.0 - (t * 0.96) ** 2)))
        for px in range(cx - hw, cx + hw):
            col = MODERN_GLASS[5 if px < cx - hw // 3 else 6 if px < cx + hw // 2 else 7]
            if (px - cx + py) % 13 == 0 and px < cx:
                col = MODERN_GLASS[4]
            c.p(px, py, col)
    c.rect(L, wall_top, R - L, base - wall_top, MODERN_GLASS[6])
    c.rect(L, wall_top, R - L, 3, MODERN_GLASS[7])
    # Lush layered interior tropical palms, ferns & terracotta planters behind the glass!
    for tx, ph in ((L + 16, 46), (L + 36, 34), (R - 36, 36), (R - 16, 48)):
        c.rect(tx - 4, base - 20, 9, 9, TERRACOTTA[3]); c.rect(tx - 5, base - 21, 11, 2, TERRACOTTA[1])
        c.rect(tx - 1, base - ph, 2, ph - 20, TIMBER_OAK[4])
        for dy in range(-12, 8):
            for dx in range(-10, 11):
                if math.hypot(dx * 0.85, dy * 1.1) < 10 and h2(tx + dx, dy, seed + 17) < 0.72:
                    q = 1 if dy < -4 and dx < 2 else 2 if dy < 2 else 3
                    c.p(tx + dx, base - ph + dy, FOLIAGE[q])
    # White-painted wrought-iron arched glazing ribs & horizontal purlins
    for py in range(wall_top - arch_h, wall_top):
        t = (wall_top - py) / max(1.0, arch_h)
        hw = round(((R - L) / 2.0) * math.sqrt(max(0.0, 1.0 - (t * 0.96) ** 2)))
        c.p(cx - hw, py, WHITE[0]); c.p(cx + hw - 1, py, WHITE[3])
        if (wall_top - py) % 9 == 0:
            c.rect(cx - hw, py, 2 * hw, 1, WHITE[2])
    for mx in range(L + 8, R - 4, 14):
        c.rect(mx, wall_top, 2, base - wall_top - 10, WHITE[1])
        c.rect(mx + 1, wall_top, 1, base - wall_top - 10, WHITE[3])
    c.rect(L - 2, wall_top - 2, R - L + 4, 3, WHITE[0]); c.rect(L - 2, wall_top + 1, R - L + 4, 1, WHITE[3])
    # Ornate wrought-iron Victorian ridge cresting
    crest_y = wall_top - arch_h
    c.rect(cx - 24, crest_y - 3, 48, 3, IRON_GREEN[2]); c.rect(cx - 24, crest_y - 3, 48, 1, IRON_GREEN[0])
    for fx in range(cx - 22, cx + 24, 6):
        c.rect(fx, crest_y - 7, 1, 4, IRON_GREEN[1]); c.p(fx, crest_y - 8, WHITE[0])
    # Low dressed limestone dwarf wall + cast-iron glazed portal
    c.rect(L, base - 12, R - L, 12, LIMESTONE[2]); c.rect(L, base - 12, R - L, 1, LIMESTONE[0])
    _grand_portal(b, cx, base, w=26, h=40, arch='round', stone=IRON_GREEN, wood=MODERN_GLASS, lamp=True)
    b.lit(L + 8, wall_top - 18, R - L - 16, 48, 'warm')
    return _finish(b)


# ------------------------------------------------------------------ Registry & Painter Adapter

BUILDERS = {
    'worksite-scholar-alexandrian-main': lambda: paint_alexandrian_main(6101),
    'worksite-scholar-alexandrian-wing': lambda: paint_alexandrian_wing(6102),
    'worksite-scholar-eduba-main': lambda: paint_eduba_main(6201),
    'worksite-scholar-eduba-wing': lambda: paint_eduba_wing(6202),
    'worksite-scholar-abbey-main': lambda: paint_abbey_main(6301),
    'worksite-scholar-abbey-wing': lambda: paint_abbey_wing(6302),
    'worksite-scholar-university-main': lambda: paint_university_main(6401),
    'worksite-scholar-university-wing': lambda: paint_university_wing(6402),
    'worksite-scholar-madrasa-main': lambda: paint_madrasa_main(6501),
    'worksite-scholar-madrasa-wing': lambda: paint_madrasa_wing(6502),
    'worksite-scholar-vihara-main': lambda: paint_vihara_main(6601),
    'worksite-scholar-vihara-wing': lambda: paint_vihara_wing(6602),
    'worksite-scholar-academy-main': lambda: paint_academy_main(6701),
    'worksite-scholar-academy-wing': lambda: paint_academy_wing(6702),
    'worksite-scholar-calmecac-main': lambda: paint_calmecac_main(6801),
    'worksite-scholar-calmecac-wing': lambda: paint_calmecac_wing(6802),
    'worksite-scholar-sankore-main': lambda: paint_sankore_main(6901),
    'worksite-scholar-sankore-wing': lambda: paint_sankore_wing(6902),
    'worksite-scholar-modern-main': lambda: paint_modern_main(7001),
    'worksite-scholar-modern-wing': lambda: paint_modern_wing(7002),
    'worksite-scholar-observatory-ancient': lambda: paint_observatory_ancient(7101),
    'worksite-scholar-observatory-dome': lambda: paint_observatory_dome(7102),
    'worksite-scholar-school-historic': lambda: paint_school_historic(7103),
    'worksite-scholar-school-modern': lambda: paint_school_modern(7104),
    'worksite-scholar-herbarium': lambda: paint_herbarium(7105),
}

_CACHE = {}


def build_scholar(name):
    if name not in _CACHE:
        _CACHE[name] = BUILDERS[name]()
    return _CACHE[name]


def scholar_recipes():
    out = {}
    for name in BUILDERS:
        b = build_scholar(name)
        fw, fh = b.fp
        door_cell = max(0, min(fw - 1, (b.door_x - b.x0) // 16))
        out[name] = {
            'label': name.replace('worksite-scholar-', '').replace('-', ' ').title(),
            'footprint': [fw, fh],
            'entrance': [door_cell, fh],
            'height': b.c.h,
            'wall': 'limestone',
            'roof': 'gable',
            'roofMaterial': 'tile',
            'attachments': [],
            'opening': 'door',
            'description': 'Monumental scholarly hall, library, monastery, school or observatory.',
            'frontScholar': name,
            'front': True,
        }
    return out


class FrontScholarPainter:
    def __init__(self, r, material=None):
        b = build_scholar(r['frontScholar'])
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

    out_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('artifacts/scholar-review.png')
    items = []
    faults = []
    for name in BUILDERS:
        b = build_scholar(name)
        label = name.replace('worksite-scholar-', '')
        items.append((label, b.c.im))
        faults.extend(image_faults(label, b.c.im))
        if b.door_size[1] < 37:
            faults.append(f'{label}: door height {b.door_size[1]} < 37')
    sheet(items[:10], out_path.with_name(out_path.stem + '-a.png'), zoom=2, masters=False, columns=2)
    sheet(items[10:20], out_path.with_name(out_path.stem + '-b.png'), zoom=2, masters=False, columns=2)
    sheet(items[20:], out_path.with_name(out_path.stem + '-c.png'), zoom=2, masters=False, columns=2)
    if faults:
        print('AUDIT FAULTS:')
        for f in faults:
            print(' -', f)
    else:
        print(f'ALL {len(BUILDERS)} SCHOLARLY SPRITES PASSED FRONT AUDIT WITH ZERO FAULTS!')
