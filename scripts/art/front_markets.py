"""Stardew / Haunted Chocolatier 3/4 top-down covered markets & bazaars (500 BCE - 2060 CE).

Composes 14 era- and region-dated covered market hero complexes across 10 families
on transparent ground with zero baked yard slabs, rich 3/4 top-down roofs/domes/vaults,
deep shadowed arcades with visible wares, scalloped awnings, warm night glows, and
live animations (`bazaar-lanterns`, `market-pennant`, `market-bunting`, `tholos-fountain`).
"""
import math
from pathlib import Path

from art import front_materials as fm
from art.front_materials import C, RAMPS, h2
from art import front_openings as op
from art.front_house import bevel, brace, RIDGE, SHINGLE
from art.front_modern import (
    Block, BRICK, BUFF, LIMESTONE, WHITE, CREAM, OXBLOOD,
)
from art.front_industrial_parts import (
    OAK, IRON, IRON_BLUE, STEEL_SHEET, CONC_RAW, ROOF_SLATE, ROOF_WHITE, SOLAR_BLUE,
    flat_industrial_deck, solar_array, apply_industrial_finish,
)
from art.front_farm_parts import (
    BARN_RED, TIMBER_OAK, DARK_OAK, THATCH, TERRACOTTA, TILE_WARM,
    LIMEWASH, OCHRE, ADOBE, STONE_FIELD, FOLIAGE, HAY_GOLD, WATER_CANAL,
    BRASS, SHUT_BLUE,
    soft_contact_shadow, rafter_eave, stardew_gable_roof, stardew_hip_roof,
    stardew_irimoya_roof,
)
from art.front_market_parts import (
    TURQ_TILE, COBALT_TILE, SAFFRON, CRIMSON, VERMILION, INDIGO, EMERALD,
    VERDIGRIS, COPPER, IRON_GREEN, SAND_RED, MARIGOLD, TRAVERTINE, MARBLE,
    POMP_RED, KAWARA, ZINC, SANDSTONE, PLUM_SHADE, WARM_CANVAS, GLASS_SKY,
    TEAK_WOOD, MINT_DECO, CEDAR_SLAT,
    scalloped_awning, recessed_market_bay, ribbed_dome, glazed_iwan_tilework,
    fluted_column, clock_face, glass_barrel_vault, noren_curtain, chhatri_kiosk,
)


class MarketComplex(Block):
    def __init__(self, name, cells_w, cells_d, height, seed=1):
        self.name = name
        self.fp = (cells_w, cells_d)
        super().__init__({'floors': 2, 'para': 8}, form='wide', cells=cells_w, seed=seed)
        self.base = height - 10
        self.top = 12
        self.c = C(cells_w * 16 + 24, height)
        self.x0 = 12
        self.x1 = self.c.w - 12
        self.W = cells_w * 16
        self.beacons = []
        self.flares = []
        self.furnaces = []
        self.door_x = self.c.w // 2
        self.door_size = (36, 46)
        self.door_ground = self.base + 1


def _roof_deck(c, x0, y0, w, h, stone=SANDSTONE, para=LIMESTONE, seed=0):
    """Quiet top-down flat roof terrace with low coped parapet and inner cast shadows."""
    c.rect(x0, y0, w, h, stone[2])
    # Quiet broken paver joints
    for y in range(y0 + 3, y0 + h - 3, 6):
        for x in range(x0 + 3, x0 + w - 3, 12):
            off = (y // 6) % 2 * 6
            if h2(x, y, seed) < 0.45:
                c.rect(x + off, y, min(8, x0 + w - 3 - (x + off)), 1, stone[3])
    # Cast shadow under far parapet & left parapet
    op.cast(c, x0 + 4, y0 + 4, w - 8, 5, 0.48)
    op.cast(c, x0 + 4, y0 + 4, 5, h - 8, 0.36)
    # Four-sided stone coping ring
    c.rect(x0, y0, w, 4, para[1]); c.rect(x0, y0, w, 1, para[0]); c.rect(x0, y0 + 3, w, 1, para[4])
    c.rect(x0, y0 + h - 4, w, 4, para[2]); c.rect(x0, y0 + h - 4, w, 1, para[0]); c.rect(x0, y0 + h - 1, w, 1, para[5])
    c.rect(x0, y0, 4, h, para[1]); c.rect(x0, y0, 1, h, para[0])
    c.rect(x0 + w - 4, y0, 4, h, para[3]); c.rect(x0 + w - 1, y0, 1, h, para[5])


def _arched_portal(b, cx, base, w=36, h=48, arch='round', stone=LIMESTONE, wood=TIMBER_OAK, lantern=True):
    """Grand arched market gateway with shadowed threshold, wooden leaves & warm lantern."""
    c = b.c
    x = cx - w // 2
    y = base - h
    ar = w // 2

    def in_arch(px, py):
        if py >= y + ar:
            return True
        dx = px - cx
        if arch == 'pointed':
            r = ar * 1.32
            return math.hypot(abs(dx) + (r - ar), py - (y + ar)) <= r
        if arch == 'cusped':
            ang = math.atan2(y + ar - py, dx)
            return math.hypot(dx, py - (y + ar)) <= ar - 1.5 + 2.2 * abs(math.sin(ang * 3.5))
        return math.hypot(dx, py - (y + ar)) <= ar

    # Deep shadowed doorway recess with warm receding lantern-lit market hall floor!
    for py in range(y, base):
        depth_t = (py - y) / max(1, h - 1)
        for px in range(x, x + w):
            if not in_arch(px, py):
                continue
            dx_n = abs(px - cx) / max(1.0, w / 2.0)
            # Warm inviting floor & distant lantern glow receding inside the hall
            if py >= base - 14 and dx_n < 0.62:
                # Sunlit/lamplit stone threshold tiles receding into the market aisle
                ft = (py - (base - 14)) / 14.0
                st = 4 if ft < 0.35 else 3 if ft < 0.72 else 2
                if (px + py) % 7 == 0:
                    st = min(5, st + 1)
                c.p(px, py, stone[st])
            else:
                glow = max(0.0, 1.0 - math.hypot(dx_n * 1.25, (depth_t - 0.56) * 1.5))
                if glow > 0.45:
                    c.p(px, py, DARK_OAK[4 if glow > 0.72 else 5])
                else:
                    c.p(px, py, PLUM_SHADE[6 if depth_t < 0.42 else 5])
    # Open folded-back panelled timber double leaves flanking the passage
    leaf_w = max(6, w // 5)
    for li, sx in enumerate((x + 1, x + w - leaf_w - 1)):
        lh = h - ar + 2
        c.rect(sx, y + ar - 2, leaf_w, lh, wood[3])
        c.rect(sx, y + ar - 2, 1, lh, wood[1])
        c.rect(sx + leaf_w - 1, y + ar - 2, 1, lh, wood[5])
        # Inset door panels + wrought-iron strap hinges + brass ring handle
        if leaf_w >= 6 and lh >= 18:
            c.rect(sx + 2, y + ar + 2, leaf_w - 4, lh // 2 - 4, wood[4])
            c.rect(sx + 2, y + ar + lh // 2 + 1, leaf_w - 4, lh // 2 - 4, wood[4])
        c.rect(sx + 1, y + ar + 5, leaf_w - 2, 2, IRON[4])
        c.rect(sx + 1, base - 9, leaf_w - 2, 2, IRON[4])
        hx = sx + leaf_w - 2 if li == 0 else sx + 1
        c.rect(hx, base - 16, 2, 2, BRASS[0])
    b.panes.append((cx - 9, y + ar + 2, 18, h - ar - 4, 'warm', True))
    # Stone threshold steps
    c.rect(x - 6, base - 1, w + 12, 3, stone[2]); c.rect(x - 6, base - 1, w + 12, 1, stone[0])
    c.rect(x - 4, base + 2, w + 8, 2, stone[3]); c.rect(x - 4, base + 2, w + 8, 1, stone[1])
    # Voussoir ring
    for py in range(y - 5, y + ar + 1):
        for px in range(x - 5, x + w + 5):
            if in_arch(px, py):
                continue
            near = any(
                in_arch(px + ox, py + oy)
                for ox in (-4, -2, 0, 2, 4) for oy in (-4, -2, 0, 2, 4)
                if ox * ox + oy * oy <= 18
            )
            if near and py <= y + ar:
                ang = math.atan2(py - (y + ar), px - cx)
                vs = int((ang + math.pi) * 8 / math.pi) % 2
                c.p(px, py, stone[min(6, (1 if px < cx else 3) + vs)])
    # Moulded jambs
    c.rect(x - 4, y + ar, 4, h - ar, stone[1]); c.rect(x - 4, y + ar, 1, h - ar, stone[0])
    c.rect(x + w, y + ar, 4, h - ar, stone[4]); c.rect(x + w + 3, y + ar, 1, h - ar, stone[5])
    if lantern:
        c.rect(cx, y + 3, 1, 5, IRON[5])
        c.rect(cx - 2, y + 8, 5, 6, BRASS[2])
        c.rect(cx - 1, y + 9, 3, 4, SAFFRON[0])
        b.lamp(cx, y + 11, 'warm')
    b.door_x = cx
    b.door_size = (w, h)
    b.door_ground = base + 1


# ------------------------------------------------------------------ 1. Roman Macellum (2 variants)

def paint_macellum(variant=0, seed=2101):
    """Roman colonnaded macellum with Pompeian-red portico bays & central marble tholos fountain."""
    greek = variant == 1
    b = MarketComplex(f'worksite-market-macellum-{variant}', 15, 6, 232, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    x0, x1 = b.x0, b.x1
    cx = W // 2
    stone = MARBLE if greek else TRAVERTINE
    roof_r = TILE_WARM if greek else TERRACOTTA
    fresco = OCHRE if greek else POMP_RED

    # Upper courtyard deck & flanking roofed peristyle wings framing the central circular tholos!
    wall_h = 68
    wy = base - wall_h
    court_top = wy - 56
    soft_contact_shadow(c, x0, x1, base, h=4)

    # 1. Open paved marble peristyle court behind the front colonnade (seen from above!)
    _roof_deck(c, x0 + 26, court_top, b.W - 52, 58, stone=MARBLE if greek else TRAVERTINE, para=stone, seed=seed)
    # Checkerboard opus sectile paving center round the tholos
    for py in range(court_top + 8, wy - 4, 6):
        for px in range(x0 + 36, x1 - 36, 6):
            if ((px // 6) + (py // 6)) % 2 == 0:
                c.rect(px, py, 6, 6, (OCHRE if greek else STONE_FIELD)[1])

    # 2. Rear colonnaded terracotta roof range behind the court
    stardew_hip_roof(b, x0 + 6, x1 - 6, court_top + 6, rise=28, hip=14, cover='plain', r=roof_r, wear=0.25, seed=seed + 1)

    # 3. Left & right pitched peristyle wings enclosing the market court
    wing_w = 52
    for wx0, wx1 in ((x0, x0 + wing_w), (x1 - wing_w, x1)):
        stardew_hip_roof(b, wx0, wx1, wy, rise=30, hip=10, cover='plain', r=roof_r, wear=0.30, seed=seed + wx0)

    # 4. Central circular marble Tholos fountain pavilion clearly visible inside the sunlit court!
    t_base = wy - 24
    # Flanking potted Roman bay-laurel planters in the peristyle court
    for px in (cx - 42, cx + 42):
        c.rect(px - 4, t_base + 2, 8, 6, TERRACOTTA[2]); c.rect(px - 5, t_base + 1, 10, 2, TERRACOTTA[0])
        c.rect(px - 5, t_base - 6, 10, 7, FOLIAGE[2]); c.rect(px - 3, t_base - 8, 6, 4, FOLIAGE[0])
    # Circular marble fountain basin with shimmering azure water fully visible above the front pediment!
    for dy in range(-9, 10):
        for dx in range(-28, 29):
            d = (dx / 28.0) ** 2 + (dy / 9.5) ** 2
            if 0.68 <= d <= 1.0:
                c.p(cx + dx, t_base + dy, stone[0 if dx + dy < -6 else 1 if dx + dy < 4 else 3])
            elif d < 0.68:
                st = 0 if (dx + dy) % 9 == 0 else 1 if dy < 0 else 2
                c.p(cx + dx, t_base + dy, WATER_CANAL[st])
    # Slender tholos columns & conical terracotta umbrella roof behind the fountain basin
    for ox in (-20, -8, 8, 20):
        fluted_column(c, cx + ox, t_base - 29, t_base - 3, w=5, r=MARBLE)
    cone_h = 22
    ctop = t_base - 29
    for dy in range(cone_h):
        t = dy / max(1, cone_h - 1)
        hw = max(2, round(29 * t))
        yy = ctop - cone_h + dy
        for dx in range(-hw, hw + 1):
            nx = dx / max(1.0, hw)
            st = 1 if nx < -0.35 else 2 if nx < 0.15 else 3 if nx < 0.55 else 5
            if dy % 5 == 4:
                st = min(6, st + 1)
            c.p(cx + dx, yy, roof_r[st])
    c.rect(cx - 2, ctop - cone_h - 5, 4, 5, BRASS[1]); c.p(cx, ctop - cone_h - 6, BRASS[0])
    b.overlays.append(['tholos-fountain', cx - 14, t_base - 11])

    # 5. Front colonnaded facade: travertine entablature, frescoed back wall & stocked tabernae
    fm.ashlar(c, x0, wy, b.W, wall_h, stone)
    # Recessed Pompeian-red stucco frieze with classical triglyphs & gilded rosettes
    c.rect(x0 + 4, wy + 5, b.W - 8, 9, fresco[3])
    c.rect(x0 + 4, wy + 5, b.W - 8, 2, fresco[2])
    for tx in range(x0 + 10, x1 - 10, 14):
        c.rect(tx, wy + 6, 4, 7, stone[1]); c.rect(tx + 1, wy + 6, 1, 7, stone[3])
        c.rect(tx + 7, wy + 8, 3, 3, BRASS[1]); c.p(tx + 8, wy + 9, BRASS[0])
    # Crisp carved travertine cornice & dentil row
    c.rect(x0 - 3, wy - 2, b.W + 6, 5, stone[1]); c.rect(x0 - 3, wy - 2, b.W + 6, 1, stone[0])
    c.rect(x0 - 2, wy + 3, b.W + 4, 2, stone[4])
    for dx in range(x0 + 2, x1 - 4, 6):
        c.rect(dx, wy + 5, 3, 2, stone[2])

    # Front taberna shop bays flanking the central arched entrance
    recessed_market_bay(b, x0 + 14, base - 42, 34, 42, kind='amphorae', arch='flat', surround=stone, seed=seed)
    recessed_market_bay(b, x0 + 58, base - 42, 32, 42, kind='produce', arch='flat', surround=stone, seed=seed + 2)
    recessed_market_bay(b, x1 - 90, base - 42, 32, 42, kind='bakery', arch='flat', surround=stone, seed=seed + 4)
    recessed_market_bay(b, x1 - 48, base - 42, 34, 42, kind='spices', arch='flat', surround=stone, seed=seed + 6)

    # Fluted marble/travertine portico columns rhythmically framing the facade
    for px in (x0 + 7, x0 + 52, cx - 26, cx + 26, x1 - 52, x1 - 7):
        fluted_column(c, px, wy + 14, base, w=8, r=stone)

    # Terracotta-and-cream sun awnings shading the outer bays
    scalloped_awning(c, x0 + 11, wy + 16, 40, 12, stripe_a=POMP_RED if not greek else COBALT_TILE, stripe_b=WARM_CANVAS, stripe_w=5)
    scalloped_awning(c, x1 - 51, wy + 16, 40, 12, stripe_a=POMP_RED if not greek else COBALT_TILE, stripe_b=WARM_CANVAS, stripe_w=5)

    # Monumental triangular pediment with sculpted tympanum + central arched entrance
    ped_hw = 36
    ped_h = 16
    for dy in range(ped_h):
        hw = round(ped_hw * dy / max(1, ped_h - 1))
        yy = wy - ped_h + dy
        for dx in range(-hw, hw + 1):
            edge = abs(dx) >= hw - 3 or dy >= ped_h - 3
            c.p(cx + dx, yy, stone[0 if (edge and dx < 0) else 2 if edge else 4])
    # Miniature gilded eagle/wreath boss inside tympanum + terracotta corner acroteria
    c.rect(cx - 4, wy - 8, 9, 4, BRASS[1]); c.rect(cx - 2, wy - 9, 5, 2, BRASS[0])
    c.rect(cx - 2, wy - ped_h - 4, 4, 4, BRASS[1])
    for ax in (cx - ped_hw - 1, cx + ped_hw - 2):
        c.rect(ax, wy - 5, 3, 4, roof_r[1])
    _arched_portal(b, cx, base, w=38, h=48, arch='round', stone=stone, wood=TIMBER_OAK, lantern=True)

    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 2. Vaulted Islamic Bazaar & Qaysariyya (2 variants)

def paint_bazaar_qaysariyya(variant=0, seed=2202):
    """Vaulted Islamic covered bazaar & qaysariyya with ribbed domes, glazed pishtaq & awnings."""
    levant = variant == 1
    b = MarketComplex(f'worksite-market-bazaar-qaysariyya-{variant}', 16, 6, 246, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    x0, x1 = b.x0, b.x1
    cx = W // 2
    wall_h = 74
    wy = base - wall_h
    wall_r = LIMESTONE if levant else SANDSTONE
    dome_r = ZINC if levant else TURQ_TILE
    sub_dome_r = SANDSTONE if levant else ADOBE

    soft_contact_shadow(c, x0, x1, base, h=4)

    # 1. Deep top-down bazaar roof deck with an unmistakable rhythm of vaulted market domes!
    deck_top = wy - 56
    _roof_deck(c, x0 + 2, deck_top, b.W - 4, 58, stone=ADOBE if not levant else LIMESTONE, para=wall_r, seed=seed)

    # Rear windcatcher (badgir) tower rising on the far right in Persian variant
    if not levant:
        bx_w = x1 - 36
        fm.render(c, bx_w, deck_top - 26, 26, 32, ADOBE)
        c.rect(bx_w - 2, deck_top - 29, 30, 4, TURQ_TILE[2]); c.rect(bx_w - 2, deck_top - 29, 30, 1, TURQ_TILE[0])
        for vx in range(bx_w + 3, bx_w + 22, 5):
            c.rect(vx, deck_top - 22, 3, 20, PLUM_SHADE[6])
            c.rect(vx, deck_top - 22, 1, 20, ADOBE[4])

    # Rhythm of 4 vaulted bazaar aisle domes (back row + side bays) with oculus skylights
    for dcx, dcy in ((x0 + 42, deck_top + 24), (x1 - 42, deck_top + 24),
                     (x0 + 82, deck_top + 42), (x1 - 82, deck_top + 42)):
        ribbed_dome(c, dcx, dcy, rx=18, rise=17, r=sub_dome_r, ribs=6, finial=BRASS, drum_h=4, drum_r=wall_r)
        # Central skylight oculus glow speck on each bazaar vault
        c.rect(dcx - 2, dcy - 17, 4, 2, SAFFRON[0])

    # Hero central ribbed dome towering behind the monumental pishtaq portal!
    ribbed_dome(c, cx, deck_top + 28, rx=32, rise=36, r=dome_r, ribs=10, finial=BRASS, drum_h=12,
                drum_r=COBALT_TILE if not levant else LIMESTONE)
    # Turquoise calligraphic frieze band around the Persian dome drum
    if not levant:
        for dx in range(-28, 29, 5):
            c.rect(cx + dx, deck_top + 20, 3, 2, SAFFRON[1])

    # 2. Main bazaar facade (calm sandstone/limestone with ablaq stone banding in Levant variant)
    if levant:
        fm.ashlar(c, x0, wy, b.W, wall_h, LIMESTONE)
        for by_s in range(wy + 8, base - 4, 12):
            c.rect(x0 + 2, by_s, b.W - 4, 4, BUFF[4])
    else:
        fm.render(c, x0, wy, b.W, wall_h, SANDSTONE)
        # Warm tiled frieze band below the roof crenellations
        c.rect(x0 + 2, wy + 5, b.W - 4, 7, COBALT_TILE[3])
        for tx in range(x0 + 6, x1 - 6, 8):
            c.rect(tx, wy + 7, 4, 3, TURQ_TILE[1])
            c.p(tx + 2, wy + 8, SAFFRON[0])

    # Stepped crenellated merlons & turquoise tile medallions along the front parapet
    for mx in range(x0 + 2, x1 - 6, 10):
        if abs(mx + 3 - cx) < 34:
            continue
        c.rect(mx, wy - 5, 6, 5, wall_r[1]); c.rect(mx + 1, wy - 7, 4, 2, wall_r[0])
        c.rect(mx + 5, wy - 5, 1, 5, wall_r[4])
    # Glazed turquoise/gold star medallions in the outer bazaar spandrels
    for mx in (x0 + 49, x1 - 51):
        c.rect(mx - 2, wy + 18, 5, 5, COBALT_TILE[2] if not levant else OXBLOOD[2])
        c.p(mx, wy + 20, SAFFRON[0]); c.p(mx - 1, wy + 20, TURQ_TILE[0] if not levant else CREAM[0])
        c.p(mx + 1, wy + 20, TURQ_TILE[0] if not levant else CREAM[0])
        c.p(mx, wy + 19, TURQ_TILE[0] if not levant else CREAM[0]); c.p(mx, wy + 21, TURQ_TILE[0] if not levant else CREAM[0])

    # 3. Four deep pointed-arch bazaar merchant bays with vibrant striped sun-awnings
    bay_specs = [
        (x0 + 12, 'spices', SAFFRON, CRIMSON),
        (x0 + 54, 'cloth', COBALT_TILE, WARM_CANVAS),
        (x1 - 88, 'cloth', CRIMSON, WARM_CANVAS),
        (x1 - 46, 'spices', TURQ_TILE, WARM_CANVAS),
    ]
    for bx, bkind, sa, sb in bay_specs:
        recessed_market_bay(b, bx, base - 44, 34, 44, kind=bkind, arch='pointed', surround=wall_r, seed=seed + bx)
        scalloped_awning(c, bx - 2, wy + 18, 38, 13, stripe_a=sa, stripe_b=sb, stripe_w=5)

    # 4. Monumental Central Pishtaq Gateway rising cleanly above the parapet!
    pw, ph = 64, wall_h + 26
    px0, py0 = cx - pw // 2, base - ph
    fm.ashlar(c, px0, py0, pw, ph, wall_r)
    glazed_iwan_tilework(
        c, px0 + 3, py0 + 3, pw - 6, ph - 5,
        border=COBALT_TILE if not levant else OXBLOOD,
        accent=TURQ_TILE if not levant else CREAM,
        gold=SAFFRON,
    )
    # Recessed muqarnas-hinted pointed iwan portal + dark welcoming bazaar vault passage
    _arched_portal(b, cx, base, w=40, h=54, arch='pointed', stone=wall_r, wood=DARK_OAK, lantern=True)

    # Animated swaying brass bazaar lanterns hanging under the central & flanking bays!
    b.overlays.append(['bazaar-lanterns', cx - 24, wy + 22])

    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 3. Medieval European Guild Market Hall (2 variants)

def paint_guild_market_hall(variant=0, seed=2303):
    """Arcaded medieval market hall with open ground shambles, jettied upper hall & clock cupola."""
    brick_flemish = variant == 1
    b = MarketComplex(f'worksite-market-guild-hall-{variant}', 15, 6, 258, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    x0, x1 = b.x0, b.x1
    cx = W // 2

    ground_h = 46
    upper_h = 40
    uy = base - ground_h - upper_h
    gy = base - ground_h
    soft_contact_shadow(c, x0, x1, base, h=4)

    # 1. Ground-floor open market arcade (stone piers in brick variant, heavy oak posts in timber variant)
    pier_r = LIMESTONE if brick_flemish else TIMBER_OAK
    fm.rubble(c, x0, gy, b.W, ground_h, STONE_FIELD)
    # Recessed open market shambles bays visible under the overhanging jetty!
    recessed_market_bay(b, x0 + 12, gy + 4, 38, ground_h - 4, kind='produce', arch='round' if brick_flemish else 'flat', surround=pier_r, seed=seed)
    recessed_market_bay(b, x0 + 56, gy + 4, 34, ground_h - 4, kind='bakery', arch='round' if brick_flemish else 'flat', surround=pier_r, seed=seed + 3)
    recessed_market_bay(b, x1 - 90, gy + 4, 34, ground_h - 4, kind='cloth', arch='round' if brick_flemish else 'flat', surround=pier_r, seed=seed + 5)
    recessed_market_bay(b, x1 - 50, gy + 4, 38, ground_h - 4, kind='produce', arch='round' if brick_flemish else 'flat', surround=pier_r, seed=seed + 7)
    # Heavy chamfered arcade posts & curved knee-braces
    for px in (x0 + 4, x0 + 51, cx - 22, cx + 17, x1 - 56, x1 - 9):
        bevel(c, px, gy, 6, ground_h, pier_r)
        if not brick_flemish:
            brace(c, px - 6, gy + 10, px + 1, gy + 2, TIMBER_OAK, t=3)
            brace(c, px + 11, gy + 10, px + 5, gy + 2, TIMBER_OAK, t=3)
    # Striped canvas market awnings over outer stalls
    scalloped_awning(c, x0 + 10, gy + 6, 40, 11, stripe_a=CRIMSON if not brick_flemish else EMERALD, stripe_b=WARM_CANVAS, stripe_w=5)
    scalloped_awning(c, x1 - 50, gy + 6, 40, 11, stripe_a=CRIMSON if not brick_flemish else EMERALD, stripe_b=WARM_CANVAS, stripe_w=5)

    # 2. Overhanging jettied upper guild chamber + deep jetty shadow on ground arcade!
    op.cast(c, x0, gy, b.W, 8, 0.58)
    jx0, jx1 = x0 - 4, x1 + 4
    jw = jx1 - jx0
    if brick_flemish:
        fm.brick(c, jx0, uy, jw, upper_h, BRICK)
        # Carved limestone quoins & belt course
        for qy in range(uy, gy, 8):
            c.rect(jx0, qy, 6 if (qy // 8) % 2 else 4, 6, LIMESTONE[1])
            c.rect(jx1 - (6 if (qy // 8) % 2 else 4), qy, 6 if (qy // 8) % 2 else 4, 6, LIMESTONE[3])
        c.rect(jx0 - 1, gy - 4, jw + 2, 5, LIMESTONE[2]); c.rect(jx0 - 1, gy - 4, jw + 2, 1, LIMESTONE[0])
    else:
        fm.render(c, jx0, uy, jw, upper_h, LIMEWASH)
        # Molded jettied bressummer beam & corbel brackets
        bevel(c, jx0 - 1, gy - 5, jw + 2, 6, TIMBER_OAK)
        for kx in range(jx0 + 6, jx1 - 6, 18):
            c.rect(kx, gy + 1, 4, 5, DARK_OAK[4]); c.rect(kx, gy + 1, 2, 4, TIMBER_OAK[2])
        # Crisp half-timber framing with diagonal saltire braces
        bevel(c, jx0, uy, jw, 4, TIMBER_OAK)
        for px in (jx0, jx0 + 44, jx0 + 88, jx1 - 92, jx1 - 48, jx1 - 4):
            bevel(c, px, uy, 4, upper_h - 4, TIMBER_OAK)
        brace(c, jx0 + 5, gy - 6, jx0 + 18, uy + 5, TIMBER_OAK, t=3)
        brace(c, jx1 - 6, gy - 6, jx1 - 19, uy + 5, TIMBER_OAK, t=3)

    # Leaded upper guild-chamber windows + grand central mullioned guild bay & heraldic shield!
    for wx in (jx0 + 16, jx0 + 56, jx1 - 76, jx1 - 36):
        op.window(c, wx, uy + 9, 20, 20, frame='stone' if brick_flemish else 'timber', infill='leaded')
        op.flower_box(c, wx - 1, uy + 30, 22, seed=seed + wx)
        b.panes.append((wx + 2, uy + 11, 16, 16, 'warm', True))
    # Central hero guild-chamber twin oriel window & painted town heraldic shield directly below the clock!
    op.window(c, cx - 22, uy + 8, 18, 22, frame='stone' if brick_flemish else 'timber', infill='leaded')
    op.window(c, cx + 4, uy + 8, 18, 22, frame='stone' if brick_flemish else 'timber', infill='leaded')
    b.panes.append((cx - 20, uy + 10, 14, 18, 'warm', True))
    b.panes.append((cx + 6, uy + 10, 14, 18, 'warm', True))
    # Carved wooden / stone heraldic guild shield centered between the twin windows
    c.rect(cx - 3, uy + 11, 7, 9, CRIMSON[2]); c.rect(cx - 2, uy + 12, 5, 7, CRIMSON[1])
    c.rect(cx - 2, uy + 15, 5, 2, SAFFRON[0]); c.rect(cx, uy + 12, 1, 7, SAFFRON[0])
    c.rect(cx - 2, uy + 20, 5, 2, CRIMSON[4]); c.p(cx, uy + 22, CRIMSON[5])
    # Moulded sill uniting the central guild oriel
    c.rect(cx - 25, uy + 30, 50, 3, pier_r[1]); c.rect(cx - 25, uy + 33, 50, 2, pier_r[4])

    # 3. Deep sweeping Stardew hipped shingle / slate roof!
    roof_r = ROOF_SLATE if brick_flemish else TERRACOTTA
    stardew_hip_roof(b, jx0, jx1, uy, rise=54, hip=24, cover='shingle' if not brick_flemish else 'slate',
                     r=roof_r, wear=0.38, seed=seed + 9)
    rafter_eave(c, jx0, jx1, uy, wood=DARK_OAK, step=9, shadow_h=6)

    # 4. Central projecting front gable (Flemish stepped crow-steps in v1, timber bargeboards in v0) + clock!
    ghw = 34
    gh = 32
    g_base = uy + 2
    for dy in range(gh):
        hw = max(2, round(ghw * dy / max(1, gh - 1)))
        if brick_flemish:
            # Crisp Flemish crow-stepped brick gable silhouette!
            step_hw = ((hw + 5) // 6) * 6
            yy = g_base - gh + dy
            for dx in range(-step_hw, step_hw + 1):
                is_cap = (dy % 6 == 0 and abs(dx) >= step_hw - 6) or abs(dx) >= step_hw - 2
                c.p(cx + dx, yy, LIMESTONE[0 if dx < 0 else 2] if is_cap else BRICK[2 if (dx + dy) % 7 else 3])
        else:
            yy = g_base - gh + dy
            for dx in range(-hw, hw + 1):
                is_edge = abs(dx) >= hw - 3
                c.p(cx + dx, yy, TIMBER_OAK[2 if dx < 0 else 4] if is_edge else LIMEWASH[1 if (dx + dy) % 11 else 2])
    clock_face(c, cx, g_base - 13, R=9, rim=BRASS, face=CREAM)
    b.panes.append((cx - 7, g_base - 20, 14, 14, 'warm', True))

    # 5. Sculpted octagonal copper-domed market bell cupola crowning the roof ridge!
    cup_y = uy - 52
    c.rect(cx - 11, cup_y - 20, 22, 22, LIMESTONE[2] if brick_flemish else TIMBER_OAK[3])
    c.rect(cx - 8, cup_y - 16, 16, 14, PLUM_SHADE[6])
    # Hanging bronze market bell visible inside the cupola!
    c.rect(cx - 3, cup_y - 13, 6, 7, BRASS[2]); c.rect(cx - 4, cup_y - 7, 8, 2, BRASS[1]); c.p(cx, cup_y - 5, BRASS[4])
    for px in (cx - 10, cx - 4, cx + 3, cx + 9):
        c.rect(px, cup_y - 18, 2, 18, LIMESTONE[0 if px < cx else 3] if brick_flemish else TIMBER_OAK[1 if px < cx else 4])
    ribbed_dome(c, cx, cup_y - 20, rx=13, rise=14, r=VERDIGRIS, ribs=6, finial=BRASS, drum_h=3, drum_r=IRON)
    # Animated fluttering guild market pennant atop the roof!
    b.overlays.append(['market-pennant', x0 + 28, uy - 70])

    # Central double-arched entrance leading into the market hall
    _arched_portal(b, cx, base, w=36, h=46, arch='round', stone=pier_r, wood=TIMBER_OAK, lantern=True)

    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 4. East Asian Covered Market Arcade (2 variants)

def paint_asian_arcade(variant=0, seed=2404):
    """Two-storey East Asian covered market arcade & tea gallery with noren & curved tiled roof."""
    chinese = variant == 1
    b = MarketComplex(f'worksite-market-asian-arcade-{variant}', 15, 6, 250, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    x0, x1 = b.x0, b.x1
    cx = W // 2

    ground_h = 46
    upper_h = 34
    gy = base - ground_h
    uy = gy - upper_h
    post_r = VERMILION if chinese else DARK_OAK
    wall_r = CREAM if chinese else LIMEWASH
    roof_r = TERRACOTTA if chinese else KAWARA

    soft_contact_shadow(c, x0, x1, base, h=4)

    # 1. Ground-floor timber colonnade & recessed merchant bays
    fm.render(c, x0, gy, b.W, ground_h, wall_r)
    # Stone plinth foundation
    fm.ashlar(c, x0, base - 10, b.W, 10, STONE_FIELD)
    bay_xs = [(x0 + 10, 'tea'), (x0 + 50, 'cloth'), (x1 - 84, 'produce'), (x1 - 44, 'tea')]
    for bx, bkind in bay_xs:
        recessed_market_bay(b, bx, gy + 4, 34, ground_h - 4, kind=bkind, arch='flat', surround=post_r, seed=seed + bx)
        # Signature hanging split noren curtain across each stall bay!
        noren_curtain(
            c, bx + 1, gy + 5, 32, h=13,
            pal=CRIMSON if (chinese and bx < cx) else INDIGO if not chinese else COBALT_TILE,
            slits=3, emblem=SAFFRON if chinese else CREAM,
        )
    # Carved vermilion or charred-cedar gallery columns
    for px in (x0 + 4, x0 + 45, cx - 22, cx + 17, x1 - 49, x1 - 9):
        bevel(c, px, gy, 5, ground_h, post_r)
        # Stone column drum bases
        c.rect(px - 1, base - 4, 7, 4, STONE_FIELD[2]); c.rect(px - 1, base - 4, 7, 1, STONE_FIELD[0])

    # Projecting lower tiled pent-roof skirt shading the street stalls
    for dy in range(10):
        yy = gy - 8 + dy
        for x in range(x0 - 6, x1 + 6):
            st = 1 if dy < 3 else 2 if dy < 7 else 4
            if (x - x0) % 6 == 0:
                st = min(6, st + 1)
            c.p(x, yy, roof_r[st])
    op.cast(c, x0 - 4, gy + 2, b.W + 8, 5, 0.54)

    # 2. Upper tea-gallery storey with carved balustrade & warm shoji/lattice windows
    fm.render(c, x0 + 6, uy, b.W - 12, upper_h - 6, wall_r)
    for px in range(x0 + 8, x1 - 8, 36):
        bevel(c, px, uy, 4, upper_h - 6, post_r)
    # Warm glowing shoji / wooden lattice gallery windows
    for wx in (x0 + 16, x0 + 52, cx - 16, x1 - 74, x1 - 38):
        ww = 32 if wx == cx - 16 else 26
        c.rect(wx, uy + 5, ww, 18, post_r[4])
        c.rect(wx + 2, uy + 7, ww - 4, 14, SAFFRON[1] if chinese else CREAM[1])
        for gx in range(wx + 6, wx + ww - 2, 5):
            c.rect(gx, uy + 7, 1, 14, post_r[3])
        c.rect(wx + 2, uy + 13, ww - 4, 1, post_r[3])
        b.panes.append((wx + 2, uy + 7, ww - 4, 14, 'warm', True))
    # Carved upper gallery veranda railing
    c.rect(x0 + 4, gy - 14, b.W - 8, 2, post_r[1])
    c.rect(x0 + 4, gy - 9, b.W - 8, 2, post_r[3])
    for rx in range(x0 + 6, x1 - 6, 6):
        c.rect(rx, gy - 14, 2, 6, post_r[2])

    # 3. Sweeping upturned Stardew Irimoya curved ceramic-tile roof + central Chidorihafu gable!
    stardew_irimoya_roof(b, x0 - 2, x1 + 2, uy + 2, rise=54, r=roof_r, seed=seed + 5)
    # Upturned sweeping eaves at both outer roof corners (authentic East Asian winged silhouette!)
    for side in (-1, 1):
        ex = (x0 - 2) if side < 0 else (x1 + 2)
        for dx in range(1, 9):
            lift = (dx * dx) // 10
            xx = ex + side * dx
            c.rect(xx, uy - 5 - lift, 1, 6, roof_r[1 if side < 0 else 3])
            c.p(xx, uy - 6 - lift, roof_r[0])
            c.p(xx, uy + 1 - lift, post_r[4])
    # Central projecting triangular Chidorihafu dormer gable breaking the long roof line!
    ghw, gh = 34, 24
    for dy in range(gh):
        hw = max(2, round(ghw * dy / max(1, gh - 1)))
        yy = uy - gh + dy + 1
        for dx in range(-hw, hw + 1):
            is_rake = abs(dx) >= hw - 3
            if is_rake:
                c.p(cx + dx, yy, roof_r[0 if dx < 0 else 2])
            else:
                # Carved wooden lattice & gilded gable pendant
                is_bar = (dx % 6 == 0) or (dy == gh - 3)
                c.p(cx + dx, yy, post_r[2 if is_bar else 5] if is_bar else CREAM[1])
    # Gilded gegyo pendant ornament hanging at the central gable apex
    c.rect(cx - 2, uy - gh + 5, 5, 7, SAFFRON[1]); c.rect(cx - 1, uy - gh + 6, 3, 4, SAFFRON[0])
    # Ornate painted dougong bracket clusters along the upper eave in Chinese variant
    if chinese:
        for bx in range(x0 + 12, x1 - 12, 18):
            c.rect(bx, uy + 1, 8, 3, EMERALD[2]); c.rect(bx + 2, uy + 4, 4, 2, VERMILION[2])
    # Carved gilded ridge terminals (shachihoko / chiwen) at both ends of the upper ridge
    for tx in (x0 + 26, x1 - 31):
        c.rect(tx, uy - 59, 6, 8, SAFFRON[1] if chinese else KAWARA[1])
        c.rect(tx + 1, uy - 62, 4, 3, SAFFRON[0] if chinese else WHITE[1])

    # Central market passage doorway with carved gilded signboard & warm hanging lanterns
    _arched_portal(b, cx, base, w=34, h=46, arch='flat', stone=post_r, wood=TIMBER_OAK, lantern=True)
    # Vertical lacquer signboard plaque above entrance
    c.rect(cx - 18, gy - 7, 36, 10, DARK_OAK[5]); c.rect(cx - 17, gy - 6, 34, 8, post_r[4])
    c.rect(cx - 16, gy - 5, 32, 6, DARK_OAK[6])
    for gx in range(cx - 11, cx + 12, 6):
        c.rect(gx, gy - 4, 3, 4, SAFFRON[1])
    # Live swaying glowing market lanterns!
    b.overlays.append(['bazaar-lanterns', cx - 24, gy + 1])

    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 5. South Asian Chowk Bazaar Pavilion

def paint_south_asian_chowk(seed=2505):
    """Red-sandstone & marble Chowk bazaar arcade with cusped arches, chhatris & spice awnings."""
    b = MarketComplex('worksite-market-south-asian-chowk-0', 15, 6, 244, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    x0, x1 = b.x0, b.x1
    cx = W // 2
    wall_h = 74
    wy = base - wall_h

    soft_contact_shadow(c, x0, x1, base, h=4)

    # 1. Top-down roof terrace with pierced stone jali parapet & 3 domed marble chhatri pavilions!
    deck_top = wy - 44
    _roof_deck(c, x0 + 4, deck_top, b.W - 8, 46, stone=SAND_RED, para=MARBLE, seed=seed)
    # Central larger marble chhatri + two flanking corner chhatris
    chhatri_kiosk(c, x0 + 34, deck_top + 24, w=24, h=20, stone=SAND_RED, dome_r=MARBLE)
    chhatri_kiosk(c, x1 - 34, deck_top + 24, w=24, h=20, stone=SAND_RED, dome_r=MARBLE)
    chhatri_kiosk(c, cx, deck_top + 20, w=34, h=26, stone=SAND_RED, dome_r=MARBLE)

    # 2. Warm Agra red-sandstone facade with white marble inlaid panels & projecting chhajja eave
    fm.ashlar(c, x0, wy, b.W, wall_h, SAND_RED)
    # Carved white-marble jali parapet screen along roof edge
    c.rect(x0, wy - 7, b.W, 7, MARBLE[1])
    for jx in range(x0 + 4, x1 - 4, 6):
        c.rect(jx, wy - 5, 3, 4, SAND_RED[4])
    # Sloping chhajja stone eave casting rich shade across upper wall
    for dy in range(6):
        c.rect(x0 - 4 - dy // 2, wy + dy, b.W + 8 + dy, 1, SAND_RED[1 if dy < 2 else 3 if dy < 5 else 5])
    op.cast(c, x0 - 4, wy + 6, b.W + 8, 6, 0.56)

    # 3. Four cusped-arch bazaar bays with vivid saffron/crimson spice & cloth awnings
    for bx, bkind, sa, sb in (
        (x0 + 10, 'spices', SAFFRON, CRIMSON),
        (x0 + 50, 'cloth', MARIGOLD, WARM_CANVAS),
        (x1 - 84, 'cloth', CRIMSON, SAFFRON),
        (x1 - 44, 'spices', EMERALD, SAFFRON),
    ):
        recessed_market_bay(b, bx, base - 44, 34, 44, kind=bkind, arch='cusped', surround=MARBLE, seed=seed + bx)
        scalloped_awning(c, bx - 2, wy + 18, 38, 12, stripe_a=sa, stripe_b=sb, stripe_w=5)

    # 4. Central inlaid sandstone & marble cusped-arch market gateway + upper jharokha balcony!
    c.rect(cx - 28, wy - 12, 56, wall_h + 12, SAND_RED[2])
    c.rect(cx - 26, wy - 10, 52, wall_h + 8, MARBLE[1])
    c.rect(cx - 24, wy - 8, 48, wall_h + 6, SAND_RED[3])
    # Delicate white-marble arched jharokha balcony nestled right above the market portal!
    jy = wy - 4
    c.rect(cx - 16, jy, 32, 18, MARBLE[1]); c.rect(cx - 14, jy + 2, 28, 14, SAND_RED[4])
    for ax in (cx - 11, cx - 3, cx + 5):
        c.rect(ax, jy + 4, 6, 10, PLUM_SHADE[6])
        c.rect(ax + 1, jy + 5, 4, 8, SAFFRON[3])
        b.panes.append((ax + 1, jy + 5, 4, 8, 'warm', True))
    c.rect(cx - 18, jy - 2, 36, 3, MARBLE[0]); c.rect(cx - 18, jy + 17, 36, 3, MARBLE[2])
    # Lotus rosette bosses in the portal spandrels
    for rx in (cx - 18, cx + 18):
        c.rect(rx - 2, wy + 22, 5, 5, MARBLE[0]); c.p(rx, wy + 24, SAFFRON[1])
    _arched_portal(b, cx, base, w=38, h=50, arch='cusped', stone=MARBLE, wood=TEAK_WOOD, lantern=True)
    b.overlays.append(['bazaar-lanterns', cx - 24, wy + 14])

    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 6. Colonial / Iberian Plaza Portales & Mercado

def paint_colonial_portales(seed=2606):
    """Sun-warmed ochre stucco Plaza Portales with barrel-tile roof, wrought-iron balconies & bunting."""
    b = MarketComplex('worksite-market-colonial-portales-0', 15, 6, 238, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    x0, x1 = b.x0, b.x1
    cx = W // 2
    wall_h = 84
    wy = base - wall_h

    soft_contact_shadow(c, x0, x1, base, h=4)

    # 1. Warm ochre render facade with terracotta lower dado (matching casa-oaxaca gold master!)
    fm.render(c, x0, wy, b.W, wall_h, OCHRE)
    c.rect(x0, base - 16, b.W, 16, TERRACOTTA[3])
    c.rect(x0, base - 16, b.W, 2, TERRACOTTA[1])
    # Moulded stone cornice & string course between floors
    c.rect(x0 - 2, wy + 34, b.W + 4, 4, LIMESTONE[2]); c.rect(x0 - 2, wy + 34, b.W + 4, 1, LIMESTONE[0])
    op.cast(c, x0, wy + 38, b.W, 4, 0.45)

    # 2. Deep ground-floor round-arched stone portales shading market stalls!
    for bx, bkind, sa, sb in (
        (x0 + 10, 'produce', COBALT_TILE, WARM_CANVAS),
        (x0 + 50, 'amphorae', MARIGOLD, CRIMSON),
        (x1 - 84, 'spices', CRIMSON, WARM_CANVAS),
        (x1 - 44, 'produce', TURQ_TILE, WARM_CANVAS),
    ):
        recessed_market_bay(b, bx, base - 42, 34, 42, kind=bkind, arch='round', surround=LIMESTONE, seed=seed + bx)
        scalloped_awning(c, bx - 1, base - 46, 36, 11, stripe_a=sa, stripe_b=sb, stripe_w=5)

    # 3. Upper tall shuttered balcony doors + grand central colonial Juliette balcony & talavera tile frieze!
    # Vibrant Puebla/Iberian talavera blue-and-gold tile trim band below the eaves
    for tx in range(x0 + 4, x1 - 4, 6):
        c.rect(tx, wy + 2, 4, 3, COBALT_TILE[2] if (tx // 6) % 2 == 0 else MARIGOLD[1])
        c.p(tx + 1, wy + 3, CREAM[0])
    for wx in (x0 + 16, x0 + 56, x1 - 76, x1 - 36):
        op.window(c, wx, wy + 7, 20, 25, frame='stone', infill='sash')
        b.panes.append((wx + 2, wy + 9, 16, 21, 'warm', True))
        # Wrought-iron balcony rail + bright terracotta flowerpots
        c.rect(wx - 3, wy + 25, 26, 2, IRON[4]); c.rect(wx - 3, wy + 32, 26, 2, LIMESTONE[2])
        for rx in range(wx - 2, wx + 22, 4):
            c.rect(rx, wy + 26, 1, 6, IRON[5])
        c.rect(wx + 2, wy + 22, 5, 3, CRIMSON[1]); c.p(wx + 4, wy + 21, FOLIAGE[1])
    # Grand central colonial balcony French doors framed by carved stone pilasters!
    for px in (cx - 24, cx + 20):
        c.rect(px, wy + 5, 4, 29, LIMESTONE[1]); c.rect(px + 3, wy + 5, 1, 29, LIMESTONE[4])
    op.window(c, cx - 15, wy + 7, 30, 25, frame='stone', infill='sash')
    b.panes.append((cx - 13, wy + 9, 26, 21, 'warm', True))
    # Louvered verdigris shutters flanking the central balcony doors
    for sx in (cx - 20, cx + 15):
        c.rect(sx, wy + 8, 5, 23, VERDIGRIS[2]); c.rect(sx, wy + 8, 1, 23, VERDIGRIS[0])
        for ly in range(wy + 10, wy + 30, 3):
            c.rect(sx + 1, ly, 3, 1, VERDIGRIS[4])
    c.rect(cx - 21, wy + 25, 42, 2, IRON[4]); c.rect(cx - 21, wy + 32, 42, 2, LIMESTONE[2])
    for rx in range(cx - 19, cx + 20, 4):
        c.rect(rx, wy + 26, 1, 6, IRON[5])

    # 4. Deep sweeping terracotta barrel-tile hipped roof!
    stardew_hip_roof(b, x0 - 2, x1 + 2, wy, rise=46, hip=18, cover='plain', r=TERRACOTTA, wear=0.35, seed=seed + 3)
    rafter_eave(c, x0 - 2, x1 + 2, wy, wood=DARK_OAK, step=8, shadow_h=5)

    # 5. Curved baroque-colonial central clock espadaña gable rising above the eaves!
    c.rect(cx - 24, wy - 24, 48, 28, OCHRE[2])
    c.rect(cx - 26, wy - 26, 52, 4, LIMESTONE[1]); c.rect(cx - 26, wy - 26, 52, 1, LIMESTONE[0])
    # Scrolled stucco pediment crown + stone pinnacles
    for dx in range(-18, 19):
        h_arc = round(12 * math.cos(dx / 18.0 * math.pi / 2.0))
        c.rect(cx + dx, wy - 26 - h_arc, 1, h_arc, OCHRE[1 if dx < 0 else 2])
        c.p(cx + dx, wy - 26 - h_arc, LIMESTONE[0])
    for px in (cx - 23, cx + 21):
        c.rect(px, wy - 33, 3, 7, LIMESTONE[2]); c.p(px + 1, wy - 35, LIMESTONE[0])
    clock_face(c, cx, wy - 12, R=8, rim=BRASS, face=CREAM)
    b.panes.append((cx - 6, wy - 18, 12, 12, 'warm', True))

    # Central carved stone portal + festive swaying papel-picado bunting!
    _arched_portal(b, cx, base, w=36, h=46, arch='round', stone=LIMESTONE, wood=TIMBER_OAK, lantern=True)
    b.overlays.append(['market-bunting', cx - 28, wy + 34])

    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 7. Sub-Saharan & Swahili Covered Market Court

def paint_african_market_court(seed=2707):
    """Sculpted Sudano-Sahelian earthen buttressed arcade with shaded thatch roofs & indigo stalls."""
    b = MarketComplex('worksite-market-african-court-0', 14, 6, 224, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    x0, x1 = b.x0, b.x1
    cx = W // 2
    wall_h = 62
    wy = base - wall_h

    soft_contact_shadow(c, x0, x1, base, h=4)

    # 1. Rear raised shade pavilion roof & courtyard parapet visible from above
    deck_top = wy - 36
    _roof_deck(c, x0 + 6, deck_top, b.W - 12, 38, stone=ADOBE, para=OCHRE, seed=seed)
    # Central conical woven-thatch shade pavilion rising from the inner court!
    stardew_hip_roof(b, cx - 42, cx + 42, deck_top + 22, rise=34, hip=18, cover='thatch', r=THATCH, wear=0.45, seed=seed + 2)
    # Flanking sculpted mudbrick corner pinnacles with projecting toron timber joists
    for px in (x0 + 4, x1 - 24):
        fm.render(c, px, deck_top - 12, 20, 48, ADOBE)
        # Tapered Sahelian pinnacle cap
        for dy in range(12):
            hw = max(2, round(10 * (1.0 - dy / 13.0)))
            c.rect(px + 10 - hw, deck_top - 12 - dy, hw * 2, 1, ADOBE[1 if dy > 6 else 2])
        c.rect(px + 9, deck_top - 26, 2, 3, CREAM[0])  # traditional ceramic/ostrich-egg finial
        for ty in range(deck_top, deck_top + 28, 9):
            for tx in (px + 4, px + 13):
                c.rect(tx, ty, 3, 2, DARK_OAK[4]); c.p(tx, ty + 2, PLUM_SHADE[6])

    # 2. Main earthen buttressed facade with projecting timber toron beams
    fm.render(c, x0, wy, b.W, wall_h, ADOBE)
    # Sculpted vertical mudbrick pilasters tapering gently upward
    for px in (x0 + 2, x0 + 46, cx - 24, cx + 18, x1 - 52, x1 - 8):
        for dy in range(wall_h):
            w_p = 7 if dy > wall_h // 2 else 6
            c.rect(px, wy + dy, w_p, 1, ADOBE[1])
            c.rect(px + w_p - 2, wy + dy, 2, 1, ADOBE[4])
        # Toron timber sticks projecting from each pilaster
        for ty in (wy + 10, wy + 22):
            c.rect(px + 1, ty, 4, 2, DARK_OAK[4]); c.p(px + 1, ty, TIMBER_OAK[2])

    # 3. Four cool shaded market bays showing indigo cloth, spices, calabashes & woven baskets
    for bx, bkind, sa, sb in (
        (x0 + 10, 'cloth', INDIGO, WARM_CANVAS),
        (x0 + 53, 'spices', TERRACOTTA, SAFFRON),
        (x1 - 84, 'produce', TERRACOTTA, WARM_CANVAS),
        (x1 - 42, 'cloth', INDIGO, SAFFRON),
    ):
        recessed_market_bay(b, bx, base - 40, 32, 40, kind=bkind, arch='flat', surround=ADOBE, seed=seed + bx)
        scalloped_awning(c, bx - 1, wy + 12, 34, 11, stripe_a=sa, stripe_b=sb, stripe_w=5)
    # Sculpted Sudano-Sahelian stepped mudbrick pinnacle crest framing the central market portal!
    for dx in (-22, -14, -6, 6, 14, 22):
        h_pin = 11 if abs(dx) < 10 else 8 if abs(dx) < 18 else 6
        c.rect(cx + dx - 2, wy - h_pin, 4, h_pin + 2, ADOBE[1 if dx < 0 else 2])
        c.rect(cx + dx - 1, wy - h_pin - 2, 2, 2, ADOBE[0])
    # Carved earthen geometric lozenge frieze above the central portal
    for gx in range(cx - 18, cx + 19, 6):
        c.rect(gx, wy + 3, 3, 3, ADOBE[4]); c.p(gx + 1, wy + 4, OCHRE[0])

    # Thick overhanging woven-thatch shade eave along left & right wings
    for wx0, wx1 in ((x0 - 4, cx - 26), (cx + 26, x1 + 4)):
        for dy in range(9):
            yy = wy - 4 + dy
            for x in range(wx0, wx1):
                wave = round(math.sin(x * 0.4) * 0.8)
                st = 1 if dy < 3 else 2 if dy < 6 else 4
                if (x + dy) % 5 == 0:
                    st = min(6, st + 1)
                c.p(x, yy + wave, THATCH[st])
        op.cast(c, wx0, wy + 5, wx1 - wx0, 5, 0.52)

    # Central stepped mudbrick gateway + festive woven cloth bunting
    _arched_portal(b, cx, base, w=36, h=46, arch='round', stone=ADOBE, wood=TEAK_WOOD, lantern=True)
    b.overlays.append(['market-bunting', cx - 28, wy + 4])

    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 8. Victorian / Les Halles Iron-and-Glass Market Hall (2 variants)

def paint_victorian_hall(variant=0, seed=2808):
    """Showstopping 19th-c. cast-iron & glass market hall (Les Halles / Covent Garden)."""
    brick_uk = variant == 1
    b = MarketComplex(f'worksite-market-victorian-hall-{variant}', 16, 6, 268, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    x0, x1 = b.x0, b.x1
    cx = W // 2

    wall_h = 84
    wy = base - wall_h
    pav_w = 56
    wall_r = BRICK if brick_uk else LIMESTONE
    trim_r = CREAM if brick_uk else WHITE
    iron_r = IRON_GREEN if brick_uk else VERDIGRIS
    roof_r = ROOF_SLATE if brick_uk else ZINC

    soft_contact_shadow(c, x0, x1, base, h=4)

    # 1. Sweeping 3/4 top-down Cast-Iron & Glass Barrel-Vaulted Central Nave!
    nave_x0, nave_x1 = x0 + pav_w - 6, x1 - pav_w + 6
    glass_barrel_vault(
        b, nave_x0, nave_x1, wy + 2, arch_h=40, depth=46,
        glass_r=GLASS_SKY, iron_r=iron_r, rib_step=16,
    )

    # 2. Left & Right Masonry Corner Pavilions with mansard/hipped slate/zinc roofs
    for side, (px0, px1) in enumerate(((x0, x0 + pav_w), (x1 - pav_w, x1))):
        pw = px1 - px0
        if brick_uk:
            fm.brick(c, px0, wy, pw, wall_h, BRICK)
            # Cream stone quoins
            for qy in range(wy, base - 4, 8):
                qw = 5 if (qy // 8) % 2 == 0 else 3
                c.rect(px0, qy, qw, 6, CREAM[1]); c.rect(px1 - qw, qy, qw, 6, CREAM[3])
        else:
            fm.ashlar(c, px0, wy, pw, wall_h, LIMESTONE)
        # Moulded entablature & dentil cornice
        c.rect(px0 - 2, wy - 2, pw + 4, 5, trim_r[1]); c.rect(px0 - 2, wy - 2, pw + 4, 1, trim_r[0])
        c.rect(px0 - 1, wy + 3, pw + 2, 2, trim_r[4])
        # Steep hipped Parisian/Victorian pavilion roof with iron cresting & oeil-de-boeuf dormer!
        stardew_hip_roof(b, px0 - 2, px1 + 2, wy - 2, rise=34, hip=12, cover='slate', r=roof_r, wear=0.22, seed=seed + side)
        for fx in range(px0 + 10, px1 - 10, 6):
            c.rect(fx, wy - 39, 2, 3, iron_r[2])
        # Circular oeil-de-boeuf dormer window nestled cleanly on each corner pavilion roof
        dcx, dcy = (px0 + px1) // 2, wy - 16
        for dy in range(-7, 8):
            for dx in range(-7, 8):
                dd = math.hypot(dx, dy)
                if 5.0 <= dd <= 7.2:
                    c.p(dcx + dx, dcy + dy, trim_r[1 if dx + dy < 0 else 4])
                elif dd < 5.0:
                    c.p(dcx + dx, dcy + dy, GLASS_SKY[1 if dx < 0 else 3])
        c.rect(dcx, dcy - 4, 1, 9, trim_r[2]); c.rect(dcx - 4, dcy, 9, 1, trim_r[2])
        b.panes.append((dcx - 4, dcy - 4, 8, 8, 'warm', True))
        # Upper arched clerical window with stone keystone & bright flowerbox
        op.window(c, px0 + 16, wy + 12, 24, 24, frame='stone', infill='sash')
        op.flower_box(c, px0 + 15, wy + 37, 26, seed=seed + side * 19)
        b.panes.append((px0 + 18, wy + 14, 20, 20, 'warm', True))
        # Street-level arched produce/flower market bay + striped canvas awning
        recessed_market_bay(
            b, px0 + 10, base - 42, pw - 20, 42,
            kind='produce' if side == 0 else 'bakery',
            arch='round', surround=trim_r, seed=seed + side * 7,
        )
        scalloped_awning(
            c, px0 + 7, base - 46, pw - 14, 12,
            stripe_a=EMERALD if not brick_uk else CRIMSON,
            stripe_b=WARM_CANVAS, stripe_w=5,
        )

    # 3. Central Cast-Iron & Glass Arcade Screen connecting the corner pavilions
    nw = nave_x1 - nave_x0
    c.rect(nave_x0, wy, nw, wall_h, iron_r[4])
    # Tall multi-pane arched glass transoms along the upper nave wall
    for gx in range(nave_x0 + 8, nave_x1 - 18, 22):
        c.rect(gx, wy + 8, 18, 26, GLASS_SKY[2])
        c.rect(gx + 2, wy + 10, 5, 22, GLASS_SKY[1])
        c.rect(gx + 8, wy + 8, 2, 26, iron_r[3])
        c.rect(gx, wy + 19, 18, 2, iron_r[3])
        b.panes.append((gx + 1, wy + 9, 16, 24, 'warm', True))
    # Iron spandrel frieze & decorative filigree rosettes
    c.rect(nave_x0, wy + 35, nw, 4, iron_r[2]); c.rect(nave_x0, wy + 35, nw, 1, iron_r[0])
    c.rect(nave_x0, wy + 39, nw, 2, iron_r[5])
    for rx in range(nave_x0 + 14, nave_x1 - 10, 22):
        c.rect(rx - 2, wy + 35, 5, 4, BRASS[1]); c.p(rx, wy + 36, BRASS[0])

    # Flanking inner market arcade bays inside the iron nave
    recessed_market_bay(b, nave_x0 + 6, base - 42, 34, 42, kind='produce', arch='round', surround=iron_r, seed=seed + 11)
    recessed_market_bay(b, nave_x1 - 40, base - 42, 34, 42, kind='spices', arch='round', surround=iron_r, seed=seed + 13)
    scalloped_awning(c, nave_x0 + 5, base - 44, 36, 11, stripe_a=CRIMSON if not brick_uk else EMERALD, stripe_b=WARM_CANVAS, stripe_w=5)
    scalloped_awning(c, nave_x1 - 41, base - 44, 36, 11, stripe_a=CRIMSON if not brick_uk else EMERALD, stripe_b=WARM_CANVAS, stripe_w=5)

    # 4. Grand Central Cast-Iron Archway + Ornate Gilded Scroll Pediment Clock crowning the lunette!
    # Curved arched cast-iron crest & brass scrolls embracing the clock dial cleanly
    for dy in range(-15, 7):
        for dx in range(-18, 19):
            d = (dx / 17.5) ** 2 + ((dy + 2) / 13.5) ** 2
            if d <= 1.0:
                c.p(cx + dx, wy - 15 + dy, iron_r[2 if d > 0.78 else 4])
    for sx in (cx - 17, cx + 14):
        c.rect(sx, wy - 15, 3, 7, BRASS[2]); c.p(sx + 1, wy - 16, BRASS[0])
    c.rect(cx - 3, wy - 31, 7, 4, BRASS[1]); c.rect(cx - 1, wy - 34, 3, 3, BRASS[0])
    clock_face(c, cx, wy - 16, R=10, rim=BRASS, face=CREAM)
    b.panes.append((cx - 8, wy - 24, 16, 16, 'warm', True))
    _arched_portal(b, cx, base, w=42, h=50, arch='round', stone=trim_r, wood=DARK_OAK, lantern=True)
    # Iron entrance fanlight glazing over the portal
    for dx in range(-18, 19, 4):
        c.p(cx + dx, base - 46, BRASS[1])
    b.overlays.append(['market-pennant', cx - 5, wy - 68])

    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 9. Art Deco / Mid-Century Municipal Mercado

def paint_municipal_mercado(seed=2909):
    """Art Deco / mid-century municipal market hall with sawtooth skylight roof & tiled marquee."""
    b = MarketComplex('worksite-market-municipal-mercado-0', 15, 6, 226, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    x0, x1 = b.x0, b.x1
    cx = W // 2
    wall_h = 74
    wy = base - wall_h

    soft_contact_shadow(c, x0, x1, base, h=4)

    # 1. Top-down Art Deco roof deck with crisp sawtooth glass skylight monitors!
    deck_top = wy - 44
    _roof_deck(c, x0 + 2, deck_top, b.W - 4, 46, stone=CONC_RAW, para=CREAM, seed=seed)
    for sy in (deck_top + 9, deck_top + 25):
        c.rect(x0 + 12, sy, b.W - 24, 10, GLASS_SKY[2])
        c.rect(x0 + 12, sy, b.W - 24, 3, GLASS_SKY[0])
        c.rect(x0 + 12, sy - 2, b.W - 24, 2, MINT_DECO[3])
        for rx in range(x0 + 18, x1 - 16, 14):
            c.rect(rx, sy, 2, 10, MINT_DECO[4])
        op.cast(c, x0 + 12, sy + 10, b.W - 24, 3, 0.42)
        b.panes.append((x0 + 14, sy + 1, b.W - 28, 8, 'warm', True))

    # 2. Stepped cream stucco & mint-green glazed terracotta Art Deco facade
    fm.render(c, x0, wy, b.W, wall_h, CREAM)
    # Mint-green tiled frieze band with Art Deco chevron trim
    c.rect(x0 + 2, wy + 5, b.W - 4, 11, MINT_DECO[3])
    c.rect(x0 + 2, wy + 5, b.W - 4, 2, MINT_DECO[1])
    for chx in range(x0 + 6, x1 - 8, 8):
        c.rect(chx, wy + 9, 4, 2, SAFFRON[1]); c.rect(chx + 2, wy + 11, 2, 2, SAFFRON[0])
    # Fluted Art Deco vertical pilasters
    for px in (x0 + 3, x0 + 48, cx - 32, cx + 26, x1 - 54, x1 - 9):
        c.rect(px, wy - 4, 6, wall_h + 4, CREAM[1])
        c.rect(px + 2, wy - 4, 1, wall_h + 4, CREAM[3])
        c.rect(px + 5, wy - 4, 1, wall_h + 4, CREAM[4])

    # 3. Cantilevered concrete & brass marquee canopy shading the market windows
    my = base - 46
    c.rect(x0 - 4, my, b.W + 8, 6, MINT_DECO[2])
    c.rect(x0 - 4, my, b.W + 8, 2, MINT_DECO[0])
    c.rect(x0 - 3, my + 5, b.W + 6, 2, BRASS[1])
    op.cast(c, x0 - 2, my + 7, b.W + 4, 6, 0.56)

    # Large bright produce & bakery display windows flanking the central entrance
    for bx, bkind in ((x0 + 11, 'produce'), (x0 + 55, 'bakery'), (x1 - 88, 'produce'), (x1 - 44, 'spices')):
        recessed_market_bay(b, bx, base - 38, 33, 38, kind=bkind, arch='flat', surround=MINT_DECO, seed=seed + bx)

    # 4. Stepped Central Art Deco Clock Tower with fluted setback fins & brass sunburst fanlight!
    c.rect(cx - 30, wy - 20, 60, 26, CREAM[1])
    c.rect(cx - 24, wy - 30, 48, 12, CREAM[0])
    c.rect(cx - 16, wy - 37, 32, 8, MINT_DECO[2])
    c.rect(cx - 8, wy - 42, 16, 6, MINT_DECO[1]); c.rect(cx - 2, wy - 46, 4, 4, BRASS[1])
    # Vertical Art Deco brass setback ribs flanking the clock
    for sx in (cx - 26, cx - 20, cx + 19, cx + 25):
        c.rect(sx, wy - 19, 2, 24, MINT_DECO[3]); c.rect(sx, wy - 19, 1, 24, MINT_DECO[1])
    c.rect(cx - 24, wy - 20, 48, 2, BRASS[1])
    clock_face(c, cx, wy - 10, R=9, rim=BRASS, face=WHITE)
    b.panes.append((cx - 7, wy - 17, 14, 14, 'warm', True))
    # Gilded Art Deco sunburst transom rays directly above the main doors
    for ang_deg in (-60, -35, -12, 12, 35, 60):
        rad = math.radians(ang_deg)
        for rr in range(4, 15):
            c.p(cx + round(math.sin(rad) * rr), base - 47 - round(math.cos(rad) * rr * 0.6), BRASS[1 if rr % 2 else 0])
    _arched_portal(b, cx, base, w=40, h=46, arch='flat', stone=MINT_DECO, wood=TEAK_WOOD, lantern=True)
    # Potted laurel urns flanking the grand market steps
    for ux in (cx - 27, cx + 27):
        c.rect(ux - 3, base - 7, 6, 7, MINT_DECO[3]); c.rect(ux - 4, base - 8, 8, 2, CREAM[0])
        c.rect(ux - 4, base - 15, 8, 7, FOLIAGE[2]); c.rect(ux - 2, base - 17, 4, 4, FOLIAGE[0])

    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ 10. Modern Glass-Canopy Food Hall / Supermarket (2 variants)

def paint_modern_market_hall(variant=0, seed=3010):
    """Contemporary glass-and-timber urban food hall / market with skylight deck & street canopy."""
    night_arcade = variant == 1
    b = MarketComplex(f'worksite-market-modern-hall-{variant}', 16, 6, 224, seed=seed)
    c, W, base = b.c, b.c.w, b.base
    x0, x1 = b.x0, b.x1
    cx = W // 2
    wall_h = 68
    wy = base - wall_h
    accent_r = VERMILION if night_arcade else EMERALD

    soft_contact_shadow(c, x0, x1, base, h=4)

    # 1. Clean architectural flat roof deck seen from above: central glass skylight atrium, solar array & lush green-roof planters!
    deck_top = wy - 48
    _roof_deck(c, x0 + 2, deck_top, b.W - 4, 50, stone=CONC_RAW, para=STEEL_SHEET, seed=seed)
    # Central architectural glass skylight lantern illuminating the food hall below
    c.rect(cx - 48, deck_top + 9, 96, 30, IRON[4])
    for sy in range(deck_top + 11, deck_top + 37):
        for sx in range(cx - 46, cx + 46):
            if (sx - (cx - 46)) % 14 in (0, 1) or (sy - (deck_top + 11)) % 11 == 0:
                c.p(sx, sy, IRON[3])
            else:
                st = 0 if (sx + sy) % 21 < 4 else 1 if sx < cx else 2
                c.p(sx, sy, GLASS_SKY[st])
    b.panes.append((cx - 44, deck_top + 12, 88, 24, 'warm', True))
    # Left roof wing: proper angled blue solar panel array (`solar_array` takes x0, y0, x1, y1!)
    solar_array(c, x0 + 10, deck_top + 9, x0 + 70, deck_top + 39, rows=3)
    # Right roof wing: lush architectural timber-edged green-roof planter + rooftop HVAC fan
    c.rect(x1 - 70, deck_top + 10, 34, 28, CEDAR_SLAT[3])
    c.rect(x1 - 68, deck_top + 12, 30, 24, FOLIAGE[2])
    for py in range(deck_top + 13, deck_top + 34, 5):
        for px in range(x1 - 66, x1 - 40, 6):
            c.rect(px, py, 4, 3, FOLIAGE[0 if (px + py) % 3 == 0 else 1])
            if (px + py) % 7 == 0:
                c.p(px + 1, py + 1, MARIGOLD[0] if night_arcade else CREAM[0])
    fx = x1 - 30
    c.rect(fx, deck_top + 15, 18, 18, STEEL_SHEET[3])
    c.rect(fx + 2, deck_top + 17, 14, 14, IRON[5])
    b.overlays.append(['acfan', fx + 3, deck_top + 18])

    # 2. Modern architectural facade: warm brick piers + cedar-slat canopy + full-height mullioned glass!
    if night_arcade:
        fm.ashlar(c, x0, wy, b.W, wall_h, KAWARA)
    else:
        fm.brick(c, x0, wy, b.W, wall_h, BUFF)
    # Deep overhanging warm timber-slat canopy running the whole facade
    c.rect(x0 - 6, wy + 2, b.W + 12, 15, CEDAR_SLAT[2])
    for sy in range(wy + 3, wy + 16, 3):
        c.rect(x0 - 6, sy, b.W + 12, 1, CEDAR_SLAT[4])
    c.rect(x0 - 6, wy + 2, b.W + 12, 2, CEDAR_SLAT[0])
    c.rect(x0 - 6, wy + 17, b.W + 12, 2, IRON[4])
    op.cast(c, x0 - 4, wy + 19, b.W + 8, 6, 0.54)
    # Crisp architectural market fascia signbar + warm glowing brass emblem dots
    c.rect(cx - 46, wy + 5, 92, 9, accent_r[4]); c.rect(cx - 45, wy + 6, 90, 7, accent_r[2])
    for lx in range(cx - 34, cx + 35, 8):
        c.rect(lx, wy + 8, 5, 3, CREAM[0])
    b.panes.append((cx - 44, wy + 6, 88, 7, 'warm', True))

    # 3. Full-height warm glazed market bays showcasing produce, bakery & coffee counters inside!
    for bx, bkind, sa in (
        (x0 + 10, 'produce', EMERALD),
        (x0 + 54, 'bakery', MARIGOLD),
        (x1 - 90, 'tea', VERMILION if night_arcade else COBALT_TILE),
        (x1 - 46, 'produce', SAFFRON if night_arcade else EMERALD),
    ):
        recessed_market_bay(b, bx, base - 44, 36, 44, kind=bkind, arch='flat', surround=IRON, seed=seed + bx)
        # Glass mullion sheen lines across the display front
        c.rect(bx + 17, base - 44, 2, 44, IRON[4])
        c.rect(bx + 4, base - 40, 2, 14, GLASS_SKY[0])
        if night_arcade:
            scalloped_awning(c, bx - 1, base - 46, 38, 10, stripe_a=sa, stripe_b=WARM_CANVAS, stripe_w=5)
        else:
            # Crisp steel-framed glass transoms + produce awning on the outer bays
            if bx == x0 + 10 or bx == x1 - 46:
                scalloped_awning(c, bx - 1, base - 46, 38, 10, stripe_a=accent_r, stripe_b=WARM_CANVAS, stripe_w=5)

    # 4. Wide automatic sliding-glass market hall entrance
    _arched_portal(b, cx, base, w=44, h=46, arch='flat', stone=IRON, wood=CEDAR_SLAT, lantern=False)
    # Subtle recessed LED entrance header glow
    c.rect(cx - 20, base - 44, 40, 2, CREAM[0])
    b.lamp(cx, base - 43, 'warm')
    if night_arcade:
        b.overlays.append(['bazaar-lanterns', cx - 24, wy + 17])

    apply_industrial_finish(b)
    return b


# ------------------------------------------------------------------ Registry & Bake Integration

BUILDERS = {
    'worksite-market-macellum-0': lambda: paint_macellum(0, 2101),
    'worksite-market-macellum-1': lambda: paint_macellum(1, 2102),
    'worksite-market-bazaar-qaysariyya-0': lambda: paint_bazaar_qaysariyya(0, 2202),
    'worksite-market-bazaar-qaysariyya-1': lambda: paint_bazaar_qaysariyya(1, 2203),
    'worksite-market-guild-hall-0': lambda: paint_guild_market_hall(0, 2303),
    'worksite-market-guild-hall-1': lambda: paint_guild_market_hall(1, 2304),
    'worksite-market-asian-arcade-0': lambda: paint_asian_arcade(0, 2404),
    'worksite-market-asian-arcade-1': lambda: paint_asian_arcade(1, 2405),
    'worksite-market-south-asian-chowk-0': lambda: paint_south_asian_chowk(2505),
    'worksite-market-colonial-portales-0': lambda: paint_colonial_portales(2606),
    'worksite-market-african-court-0': lambda: paint_african_market_court(2707),
    'worksite-market-victorian-hall-0': lambda: paint_victorian_hall(0, 2808),
    'worksite-market-victorian-hall-1': lambda: paint_victorian_hall(1, 2809),
    'worksite-market-municipal-mercado-0': lambda: paint_municipal_mercado(2909),
    'worksite-market-modern-hall-0': lambda: paint_modern_market_hall(0, 3010),
    'worksite-market-modern-hall-1': lambda: paint_modern_market_hall(1, 3011),
}

_CACHE = {}


def build_market(name):
    if name not in _CACHE:
        _CACHE[name] = BUILDERS[name]()
    return _CACHE[name]


def market_recipes():
    out = {}
    for name in BUILDERS:
        b = build_market(name)
        fw, fh = b.fp
        door_cell = max(0, min(fw - 1, (b.door_x - b.x0) // 16))
        out[name] = {
            'label': name.replace('worksite-market-', '').replace('-', ' ').title(),
            'footprint': [fw, fh],
            'entrance': [door_cell, fh],
            'height': b.c.h,
            'wall': 'limestone',
            'roof': 'gable',
            'roofMaterial': 'tile',
            'attachments': [],
            'opening': 'door',
            'description': 'Covered market and commercial hub.',
            'frontMarket': name,
            'front': True,
        }
    return out


class FrontMarketPainter:
    def __init__(self, r, material=None):
        b = build_market(r['frontMarket'])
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

    out_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('artifacts/markets-review.png')
    items = []
    faults = []
    for name in BUILDERS:
        b = build_market(name)
        label = name.replace('worksite-market-', '')
        items.append((label, b.c.im))
        faults.extend(image_faults(label, b.c.im))
        if b.door_size[1] < 37:
            faults.append(f'{label}: door height {b.door_size[1]} < 37')
    # Split into 2 sheets so every sprite is crystal clear at 2x-3x zoom
    sheet(items[:8], out_path.with_name(out_path.stem + '-a.png'), zoom=2, masters=True, columns=3)
    sheet(items[8:], out_path.with_name(out_path.stem + '-b.png'), zoom=2, masters=False, columns=3)
    if faults:
        print('AUDIT FAULTS:')
        for f in faults:
            print(' -', f)
    else:
        print(f'ALL {len(BUILDERS)} MARKET SPRITES PASSED FRONT AUDIT WITH ZERO FAULTS!')
