"""Stardew / Haunted Chocolatier 3/4 top-down covered market & bazaar parts library.

Shared architectural pieces for covered markets from 500 BCE to 2060 CE:
scalloped striped awnings, recessed vaulted merchant bays with visible goods,
ribbed Persian domes & turquoise iwan tilework, Roman fluted colonnades &
tholos pavilions, cast-iron & glass barrel vaults with rose lunettes, East
Asian timber arcades & noren curtains, South Asian cusped arches & chhatris,
and 4 live animations (`bazaar-lanterns`, `market-pennant`, `market-bunting`,
`tholos-fountain`).
"""
import math

from art import front_materials as fm
from art.front_materials import C, RAMPS, ramp, mix, h2
from art import front_openings as op
from art.front_house import bevel, brace, RIDGE
from art.front_modern import (
    ALU, DOVE, BRICK, BUFF, LIMESTONE, WHITE, CREAM, OXBLOOD,
)
from art.front_industrial_parts import (
    OAK, IRON, IRON_BLUE, STEEL_SHEET, CONC_RAW, TURQ_GLASS, ROOF_SLATE,
)
from art.front_farm_parts import (
    BARN_RED, TIMBER_OAK, DARK_OAK, THATCH, TERRACOTTA, TILE_WARM,
    LIMEWASH, OCHRE, ADOBE, STONE_FIELD, FOLIAGE, HAY_GOLD, WATER_CANAL,
    BRASS, soft_contact_shadow,
)

# Curated OKLCh ramps aligned to the shared value ladder (warm lights, violet shadows).
TURQ_TILE = ramp(196, 0.125, lift=-0.03)
COBALT_TILE = ramp(256, 0.135, lift=-0.10)
SAFFRON = ramp(78, 0.145, lift=0.02)
CRIMSON = ramp(22, 0.155, lift=-0.09)
VERMILION = ramp(30, 0.160, lift=-0.05)
INDIGO = ramp(258, 0.105, lift=-0.16)
EMERALD = ramp(158, 0.108, lift=-0.10)
VERDIGRIS = ramp(176, 0.088, lift=-0.05)
COPPER = ramp(50, 0.118, lift=-0.04)
IRON_GREEN = ramp(164, 0.068, lift=-0.17)
SAND_RED = ramp(34, 0.122, lift=-0.07)
MARIGOLD = ramp(66, 0.148, lift=0.01)
TRAVERTINE = RAMPS['travertine']
MARBLE = RAMPS['marble']
POMP_RED = RAMPS['pompeian-red']
KAWARA = RAMPS['kawara']
ZINC = RAMPS['zinc']
SANDSTONE = RAMPS['sandstone']
PLUM_SHADE = ramp(282, 0.055, lift=-0.24)
WARM_CANVAS = ramp(82, 0.045, lift=0.04)
GLASS_SKY = ramp(212, 0.078, lift=0.02)
TEAK_WOOD = ramp(42, 0.088, lift=-0.16)
MINT_DECO = ramp(168, 0.068, lift=0.02)
CEDAR_SLAT = ramp(48, 0.108, lift=-0.05)


def scalloped_awning(c, x0, y0, w, h, stripe_a=CRIMSON, stripe_b=WARM_CANVAS, stripe_w=5, shadow_h=7):
    """Curved striped canvas market awning projecting from a facade with scalloped valance."""
    op.cast(c, x0, y0 + h - 1, w, shadow_h, 0.56)
    valance_h = max(4, min(6, h // 3))
    slope_h = max(4, h - valance_h)
    # Curved upper cloth slope (lit on upper-left, deeper tone down toward the lip)
    for dy in range(slope_h):
        t = dy / max(1, slope_h - 1)
        # Subtle outward flare as cloth slopes toward the viewer
        flare = round(t * 2)
        for x in range(x0 - flare, x0 + w + flare):
            idx = ((x - x0) // stripe_w) % 2
            pal = stripe_a if idx == 0 else stripe_b
            nx = (x - x0) / max(1.0, w)
            st = 0 if (t < 0.25 and nx < 0.45) else 1 if t < 0.52 else 2 if t < 0.82 else 3
            if nx > 0.72:
                st = min(5, st + 1)
            # Subtle seam between stripes
            if (x - x0) % stripe_w == stripe_w - 1:
                st = min(6, st + 1)
            c.p(x, y0 + dy, pal[st])
    # Top iron/wood header rail
    c.rect(x0 - 1, y0 - 1, w + 2, 2, IRON[4])
    c.rect(x0 - 1, y0 - 1, w + 2, 1, IRON[2])
    # Scalloped valance drops hanging cleanly below the awning lip
    vy = y0 + slope_h
    for x in range(x0 - 2, x0 + w + 2):
        idx = ((x - x0) // stripe_w) % 2
        pal = stripe_a if idx == 0 else stripe_b
        local = (x - (x0 - 2)) % stripe_w
        mid = (stripe_w - 1) / 2.0
        drop = valance_h - round(((local - mid) / max(1.0, mid + 0.4)) ** 2 * (valance_h - 2))
        for dy in range(drop):
            st = 3 if dy < drop - 1 else 5
            if dy == 0:
                st = 4  # crisp fold crease between slope and valance
            c.p(x, vy + dy, pal[st])


def recessed_market_bay(b, x0, y0, w, h, kind='produce', arch='round', surround=LIMESTONE, seed=0):
    """Deep shadowed market alcove showing stacked wares, counters & warm hanging lamp glow."""
    c = b.c
    cx = x0 + w // 2
    ar = min(w // 2, h // 2)

    def inside(x, y):
        if arch == 'flat':
            return True
        if y >= y0 + ar:
            return True
        dx = x - cx
        if arch == 'pointed':
            # Two-centred Islamic pointed arch
            r = ar * 1.32
            ox = r - ar
            dist = math.hypot(abs(dx) + ox, y - (y0 + ar))
            return dist <= r
        if arch == 'cusped':
            # Mughal multifoil cusped arch
            ang = math.atan2(y0 + ar - y, dx)
            lobe = 2.0 * abs(math.sin(ang * 3.5))
            return math.hypot(dx, y - (y0 + ar)) <= ar - 1.2 + lobe
        return math.hypot(dx, y - (y0 + ar)) <= ar

    # 1. Deep shadowed interior cavity with warm lamplit back-wall panelling & shelves!
    for y in range(y0, y0 + h):
        depth_t = (y - y0) / max(1, h - 1)
        for x in range(x0, x0 + w):
            if not inside(x, y):
                continue
            dx_c = abs(x - cx) / max(1.0, w / 2.0)
            # Subtle warm candlelit glow radiating from the lantern inside the alcove
            glow = max(0.0, 1.0 - math.hypot(dx_c * 1.15, (depth_t - 0.42) * 1.45))
            if depth_t < 0.24:
                c.p(x, y, PLUM_SHADE[6])
            elif glow > 0.35:
                c.p(x, y, DARK_OAK[4 if glow > 0.62 else 5])
            else:
                c.p(x, y, PLUM_SHADE[5 if depth_t < 0.72 else 4])

    # Subtle back-wall merchant shelving & hanging wares inside the shadowed bay
    shelf_y = y0 + max(12, h // 3 + 3)
    counter_y = y0 + h - max(11, h // 3)
    if shelf_y < counter_y - 6:
        c.rect(x0 + 4, shelf_y, w - 8, 2, DARK_OAK[3])
        c.rect(x0 + 4, shelf_y + 2, w - 8, 1, PLUM_SHADE[6])
        # Tiny jars / folded bolts / loaves resting on the upper back shelf
        for bi, bx in enumerate(range(x0 + 6, x0 + w - 8, 6)):
            sp = [TERRACOTTA, SAFFRON, TURQ_TILE, CREAM, CRIMSON][(bi + seed) % 5]
            c.rect(bx, shelf_y - 4, 4, 4, sp[3])
            c.rect(bx, shelf_y - 4, 2, 2, sp[1])

    # 2. Back counter & trade-specific stacked wares inside the recess
    if counter_y > y0 + 8:
        c.rect(x0 + 2, counter_y, w - 4, 3, TIMBER_OAK[2])
        c.rect(x0 + 2, counter_y, w - 4, 1, TIMBER_OAK[0])
        c.rect(x0 + 2, counter_y + 3, w - 4, y0 + h - counter_y - 3, DARK_OAK[4])
        # Panelled shopfront wainscot detail under the counter
        for px in range(x0 + 5, x0 + w - 4, 7):
            c.rect(px, counter_y + 4, 5, max(2, y0 + h - counter_y - 6), DARK_OAK[5])
            c.rect(px, counter_y + 4, 5, 1, TIMBER_OAK[3])

        # Draw vibrant miniature wares resting on the counter + hanging side accents
        if kind == 'spices':
            spice_pals = [SAFFRON, CRIMSON, MARIGOLD, EMERALD, TERRACOTTA]
            for bi, bx in enumerate(range(x0 + 4, x0 + w - 7, 7)):
                sp = spice_pals[(bi + seed) % len(spice_pals)]
                # Brass/terracotta bowl + high conical spice pyramid
                c.rect(bx, counter_y - 3, 6, 3, TERRACOTTA[4])
                c.rect(bx + 1, counter_y - 3, 2, 2, TERRACOTTA[2])
                c.rect(bx + 1, counter_y - 6, 4, 3, sp[2])
                c.rect(bx + 2, counter_y - 8, 2, 2, sp[0])
            # Hanging brass lamp / copper tray on left reveal
            c.rect(x0 + 3, counter_y - 14, 3, 5, BRASS[2]); c.p(x0 + 4, counter_y - 13, BRASS[0])
        elif kind == 'cloth':
            cloth_pals = [CRIMSON, COBALT_TILE, SAFFRON, TURQ_TILE, INDIGO]
            # Draped carpets / rolled silk bolts along counter + hanging tapestry on right jamb
            for bi, bx in enumerate(range(x0 + 3, x0 + w - 6, 6)):
                cp = cloth_pals[(bi + seed) % len(cloth_pals)]
                bh = 7 + (bi % 2) * 2
                c.rect(bx, counter_y - bh, 5, bh, cp[2])
                c.rect(bx, counter_y - bh, 2, bh, cp[1])
                c.rect(bx, counter_y - bh + 2, 5, 1, SAFFRON[0])
                c.rect(bx, counter_y - 2, 5, 1, cp[4])
            # Hanging woven rug draped on side wall
            rug = cloth_pals[(seed + 1) % len(cloth_pals)]
            c.rect(x0 + w - 7, y0 + max(8, ar // 2 + 4), 5, 11, rug[2])
            c.rect(x0 + w - 6, y0 + max(10, ar // 2 + 6), 3, 7, SAFFRON[1])
        elif kind == 'amphorae':
            for bi, bx in enumerate(range(x0 + 4, x0 + w - 6, 6)):
                ah = 7 + (bi % 2) * 2
                c.rect(bx + 1, counter_y - ah - 2, 3, 2, TERRACOTTA[1])
                c.rect(bx, counter_y - ah, 5, ah - 1, TERRACOTTA[2 if bi % 2 else 3])
                c.rect(bx + 1, counter_y - ah, 2, ah - 3, TERRACOTTA[0])
                c.rect(bx + 1, counter_y - 1, 3, 1, TERRACOTTA[5])
        elif kind == 'produce':
            fruit_pals = [CRIMSON, HAY_GOLD, FOLIAGE, MARIGOLD]
            for bi, bx in enumerate(range(x0 + 3, x0 + w - 7, 8)):
                fp = fruit_pals[(bi + seed) % len(fruit_pals)]
                c.rect(bx, counter_y - 5, 7, 5, TIMBER_OAK[2])
                c.rect(bx, counter_y - 5, 7, 1, TIMBER_OAK[0])
                c.rect(bx + 1, counter_y - 7, 5, 3, fp[1])
                c.p(bx + 2, counter_y - 8, fp[0]); c.p(bx + 4, counter_y - 7, fp[2])
            # Hanging garlic / dried herb bundle on left post
            c.rect(x0 + 3, counter_y - 14, 3, 6, FOLIAGE[2]); c.p(x0 + 4, counter_y - 13, CREAM[0])
        elif kind == 'tea':
            for bi, bx in enumerate(range(x0 + 4, x0 + w - 6, 6)):
                col = KAWARA if bi % 2 == 0 else VERMILION
                c.rect(bx, counter_y - 6, 5, 6, col[2])
                c.rect(bx + 1, counter_y - 6, 2, 4, col[0])
                c.rect(bx + 1, counter_y - 7, 3, 1, BRASS[1])
        elif kind == 'bakery':
            for bi, bx in enumerate(range(x0 + 4, x0 + w - 7, 7)):
                c.rect(bx, counter_y - 4, 6, 4, TILE_WARM[1])
                c.rect(bx + 1, counter_y - 6, 4, 3, HAY_GOLD[0])
                c.rect(bx + 2, counter_y - 5, 2, 1, TILE_WARM[3])

    # 3. Warm hanging brass/paper lantern inside top of bay + night glow registration
    ly = y0 + (5 if arch == 'flat' else max(5, ar // 2))
    c.rect(cx, y0 + 1, 1, max(2, ly - y0), IRON[5])
    c.rect(cx - 2, ly, 5, 5, BRASS[2])
    c.rect(cx - 1, ly + 1, 3, 3, SAFFRON[0])
    b.panes.append((x0 + 3, max(y0 + 4, counter_y - 9), max(4, w - 6), max(6, y0 + h - counter_y + 4), 'warm', True))

    # 4. Crisp architectural arch surround / voussoirs
    if arch != 'flat':
        for y in range(y0 - 4, y0 + ar + 1):
            for x in range(x0 - 4, x0 + w + 4):
                if inside(x, y):
                    continue
                # Check if within 3px ring of the arch boundary
                near = False
                for oy in (-3, -1, 0, 1, 3):
                    for ox in (-3, -1, 0, 1, 3):
                        if ox * ox + oy * oy <= 11 and inside(x + ox, y + oy):
                            near = True
                            break
                    if near:
                        break
                if near and y <= y0 + ar:
                    ang = math.atan2(y - (y0 + ar), x - cx)
                    vs = int((ang + math.pi) * 7 / math.pi) % 2
                    st = (1 if x < cx else 3) + vs
                    c.p(x, y, surround[min(6, st)])
    else:
        c.rect(x0 - 2, y0 - 3, w + 4, 3, surround[2])
        c.rect(x0 - 2, y0 - 3, w + 4, 1, surround[0])
        c.rect(x0 - 2, y0, w + 4, 1, surround[5])
    # Jamb piers
    c.rect(x0 - 3, y0 + (0 if arch == 'flat' else ar), 3, h - (0 if arch == 'flat' else ar), surround[1])
    c.rect(x0 + w, y0 + (0 if arch == 'flat' else ar), 3, h - (0 if arch == 'flat' else ar), surround[4])


def ribbed_dome(c, cx, base_y, rx, rise, r=TURQ_TILE, ribs=8, finial=BRASS, drum_h=8, drum_r=None):
    """Sculpted hemispherical / bulbous dome seated on an elliptical drum with cast shadow."""
    drum_r = drum_r or SANDSTONE
    # Soft cast shadow beneath the drum on the roof deck
    for dy in range(-2, 6):
        for dx in range(-rx - 2, rx + 7):
            if ((dx - 3) / (rx + 3.0)) ** 2 + (dy / 5.5) ** 2 <= 1.0:
                op.cast(c, cx + dx, base_y + dy, 1, 1, 0.45)
    # Elliptical cylindrical drum
    if drum_h > 0:
        for dy in range(drum_h):
            yy = base_y - drum_h + dy
            for dx in range(-rx + 1, rx):
                nx = dx / max(1.0, rx)
                st = 1 if nx < -0.35 else 2 if nx < 0.15 else 3 if nx < 0.55 else 5
                if dy == 0:
                    st = min(6, st + 1)
                # Tiny arched drum clerestory lights
                if drum_h >= 6 and 2 <= dy <= drum_h - 2 and abs(dx) < rx - 3 and (dx + rx) % 7 in (2, 3):
                    c.p(cx + dx, yy, IRON[5])
                else:
                    c.p(cx + dx, yy, drum_r[st])
        # Drum cornice ring
        c.rect(cx - rx, base_y - drum_h, rx * 2 + 1, 2, drum_r[1])
        c.rect(cx - rx, base_y - drum_h + 1, rx * 2 + 1, 1, drum_r[4])
    d_base = base_y - drum_h

    # Dome shell shaded by surface normal + subtle vertical ribs
    for dy in range(rise + 1):
        t = dy / max(1.0, rise)  # 0 at top, 1 at base
        # Gently pointed Persian/Islamic ogive profile
        profile = math.sin(t * math.pi * 0.52) * (0.86 + 0.14 * math.sin(t * math.pi))
        hw = max(1, round(rx * profile))
        yy = d_base - rise + dy
        for dx in range(-hw, hw + 1):
            nx = dx / max(1.0, hw)
            ny = -(1.0 - t)
            # Upper-left sun normal
            lit = max(0.0, min(1.0, 0.58 - 0.52 * nx - 0.24 * ny))
            st = max(0, min(6, int((1.0 - lit) * 6.2)))
            # Rib highlight / crease along meridian lines
            if ribs > 0 and hw >= 5:
                phi = math.acos(max(-1.0, min(1.0, nx)))
                rib_pos = (phi / math.pi) * ribs
                frac = rib_pos - math.floor(rib_pos)
                if frac < 0.12:
                    st = max(0, st - 1)
                elif frac > 0.88:
                    st = min(6, st + 1)
            c.p(cx + dx, yy, r[st])

    # Gilded brass alem / finial spire
    if finial:
        fy = d_base - rise
        c.rect(cx, fy - 11, 1, 11, finial[2])
        c.rect(cx - 2, fy - 3, 5, 2, finial[1])
        c.rect(cx - 1, fy - 7, 3, 2, finial[0])
        c.p(cx, fy - 11, finial[0])


def glazed_iwan_tilework(c, x0, y0, w, h, border=COBALT_TILE, accent=TURQ_TILE, gold=SAFFRON):
    """Crisp geometric Islamic mosaic tile border framing a monumental pishtaq / iwan portal."""
    # Outer cobalt frame + turquoise inner band + saffron geometric diamond knots
    for x in range(x0, x0 + w):
        for y in range(y0, y0 + h):
            edge_x = min(x - x0, x0 + w - 1 - x)
            edge_y = min(y - y0, y0 + h - 1 - y)
            d = min(edge_x, edge_y)
            if d == 0:
                c.p(x, y, border[5])
            elif d == 1:
                c.p(x, y, border[2 if (x + y) % 2 else 3])
            elif d in (2, 3):
                c.p(x, y, accent[1 if (x - y) % 4 == 0 else 2])
            elif d == 4:
                c.p(x, y, gold[1] if (x + y) % 3 == 0 else border[4])
            elif d == 5:
                c.p(x, y, border[3])
            else:
                # Subtle diamond mosaic diaper inside spandrel
                u, v = (x - x0) % 6, (y - y0) % 6
                if abs(u - 3) + abs(v - 3) == 2:
                    c.p(x, y, accent[1])
                elif u == 3 and v == 3:
                    c.p(x, y, gold[1])
                else:
                    c.p(x, y, border[3 if (x + y) % 5 else 2])


def fluted_column(c, cx, top_y, bot_y, w=8, r=TRAVERTINE):
    """Classical fluted stone column with moulded base plinth and carved capital."""
    h = bot_y - top_y
    if h < 10:
        return
    hw = w // 2
    # Shaft with vertical flute shading (lit left, cool-shadow right)
    for y in range(top_y + 5, bot_y - 4):
        for dx in range(-hw, hw):
            nx = (dx + 0.5) / max(1.0, hw)
            flute = (dx + hw) % 2 == 0
            st = 0 if nx < -0.5 else 1 if nx < -0.05 else 2 if nx < 0.4 else 4
            if flute and nx > -0.6:
                st = min(6, st + 1)
            c.p(cx + dx, y, r[st])
    # Moulded Attic base
    c.rect(cx - hw - 2, bot_y - 4, w + 4, 4, r[2])
    c.rect(cx - hw - 2, bot_y - 4, w + 4, 1, r[0])
    c.rect(cx - hw - 1, bot_y - 1, w + 2, 1, r[5])
    # Carved capital (echinus + abacus)
    c.rect(cx - hw - 2, top_y, w + 4, 3, r[1])
    c.rect(cx - hw - 2, top_y, w + 4, 1, r[0])
    c.rect(cx - hw - 1, top_y + 3, w + 2, 2, r[3])
    c.rect(cx - hw, top_y + 5, w, 1, r[5])


def clock_face(c, cx, cy, R=9, rim=BRASS, face=CREAM):
    """Crisp circular architectural market clock with gilded bezel & Roman hour ticks."""
    for dy in range(-R - 2, R + 3):
        for dx in range(-R - 2, R + 3):
            d = math.hypot(dx, dy)
            if R - 0.5 <= d <= R + 2.0:
                st = 0 if dx + dy < -2 else 2 if dx + dy < 3 else 5
                c.p(cx + dx, cy + dy, rim[st])
            elif d < R - 0.5:
                st = 0 if dx + dy < -2 else 1 if dx + dy < 4 else 2
                c.p(cx + dx, cy + dy, face[st])
    # Cardinal hour ticks (12, 3, 6, 9)
    for tx, ty in ((0, -R + 3), (R - 3, 0), (0, R - 3), (-R + 3, 0)):
        c.rect(cx + tx, cy + ty, 1, 2 if tx == 0 else 1, IRON[5])
    # Hands set to lively market morning (10:10)
    for s in range(1, max(3, R - 4)):
        c.p(cx - s, cy - s // 2, IRON[6])
    for s in range(1, max(4, R - 2)):
        c.p(cx + s, cy - (s * 3) // 4, IRON[6])
    c.rect(cx - 1, cy - 1, 2, 2, rim[4])


def glass_barrel_vault(b, x0, x1, eave_y, arch_h=34, depth=38, glass_r=GLASS_SKY, iron_r=IRON_GREEN, rib_step=18):
    """3/4 top-down cast-iron & glass barrel-vaulted roof (Les Halles / Victorian arcade).

    Draws the receding arched glass cylinder seen from above, crossed by cast-iron
    structural ribs, a central raised ridge monitor lantern, bright diagonal sky glints,
    and registers glowing amber night panes under the vault.
    """
    c = b.c
    W = x1 - x0
    cx = (x0 + x1) // 2
    # Receding barrel-vault glass body (sweeping up the screen by `depth`)
    for dy in range(depth):
        t = dy / max(1, depth - 1)  # 0 at far back edge, 1 at front arch lip
        yy = eave_y - depth + dy
        for x in range(x0, x1 + 1):
            nx = (x - cx) / max(1.0, W / 2.0)
            # Subtle curvature darkening near the far back & right side
            lit = max(0.0, min(1.0, 0.78 - 0.30 * nx - 0.16 * (1.0 - t)))
            st = max(0, min(5, int((1.0 - lit) * 5.2)))
            # Crisp diagonal glass sky glint bands
            if 10 < ((x - x0) + dy * 2) % 44 < 15 and 0.12 < t < 0.88:
                st = max(0, st - 2)
            # Cast-iron transverse arch ribs every `rib_step` px
            rel = (x - x0) % rib_step
            if rel in (0, 1):
                c.p(x, yy, iron_r[1 if rel == 0 else 4])
            elif dy % 9 == 0:
                # Longitudinal glazing purlins
                c.p(x, yy, iron_r[3])
            else:
                c.p(x, yy, glass_r[st])
    # Raised louvered ridge monitor skylight running along the vault crown
    mon_y = eave_y - depth - 8
    c.rect(x0 + 6, mon_y, W - 12, 9, iron_r[3])
    c.rect(x0 + 6, mon_y, W - 12, 2, iron_r[1])
    for mx in range(x0 + 10, x1 - 10, 6):
        c.rect(mx, mon_y + 3, 4, 4, glass_r[1])
    # Ornamental cast-iron cresting spikes along the ridge peak
    for fx in range(x0 + 8, x1 - 6, 8):
        c.rect(fx, mon_y - 3, 2, 3, iron_r[2])
        c.p(fx, mon_y - 4, BRASS[1])
    # Front iron-and-glass lunette gable rising cleanly over the main facade
    hw = W // 2
    for dy in range(-arch_h, 1):
        for dx in range(-hw, hw + 1):
            u = dx / max(1.0, hw)
            v = dy / max(1.0, arch_h)
            d = u * u + v * v
            if 0.86 <= d <= 1.04:
                c.p(cx + dx, eave_y + dy, iron_r[1 if dx < 0 else 4])
            elif d < 0.86:
                ang = math.atan2(-dy, dx)
                spoke = abs(math.sin(ang * 6)) < 0.08
                ring = abs(math.sqrt(d) - 0.52) < 0.06
                if spoke or ring:
                    c.p(cx + dx, eave_y + dy, iron_r[3])
                else:
                    st = 1 if (dx + dy) % 19 < 4 else 2 if dx < 0 else 3
                    c.p(cx + dx, eave_y + dy, glass_r[st])
    # Register warm twilight interior glow inside the glass vault & lunette!
    b.panes.append((x0 + 8, eave_y - depth + 6, W - 16, depth - 10, 'warm', True))
    b.panes.append((cx - hw // 2, eave_y - arch_h + 8, hw, arch_h - 10, 'warm', True))


def noren_curtain(c, x0, y0, w, h=14, pal=INDIGO, slits=3, emblem=CREAM):
    """East Asian split cloth market noren curtain hanging across a recessed shop entrance."""
    op.cast(c, x0, y0 + h, w, 4, 0.52)
    panel_w = max(4, (w - (slits - 1)) // slits)
    # Bamboo hanging rod
    c.rect(x0 - 2, y0 - 2, w + 4, 2, TIMBER_OAK[2])
    c.rect(x0 - 2, y0 - 2, w + 4, 1, TIMBER_OAK[0])
    for pi in range(slits):
        px = x0 + pi * (panel_w + 1)
        pw = min(panel_w, x0 + w - px)
        if pw < 3:
            continue
        for dy in range(h):
            for dx in range(pw):
                st = 1 if (dy < 3 and dx < pw // 2) else 2 if dx < pw - 1 else 4
                if dy == h - 1:
                    st = 5
                c.p(px + dx, y0 + dy, pal[st])
        # Subtle white crest ring in the middle of each panel
        if pw >= 6 and h >= 10:
            mx, my = px + pw // 2, y0 + h // 2
            c.rect(mx - 1, my - 2, 3, 1, emblem[0])
            c.rect(mx - 1, my + 2, 3, 1, emblem[0])
            c.rect(mx - 2, my - 1, 1, 3, emblem[0])
            c.rect(mx + 2, my - 1, 1, 3, emblem[0])


def chhatri_kiosk(c, cx, base_y, w=26, h=22, stone=SAND_RED, dome_r=MARBLE):
    """South Asian domed rooftop chhatri pavilion with slender columns & lotus finial."""
    hw = w // 2
    # Plinth
    c.rect(cx - hw - 1, base_y - 3, w + 2, 3, stone[2])
    c.rect(cx - hw - 1, base_y - 3, w + 2, 1, stone[0])
    # Open shadow cavity & four slender carved columns
    c.rect(cx - hw + 2, base_y - h + 4, w - 4, h - 7, PLUM_SHADE[6])
    for px in (cx - hw + 1, cx - hw // 3, cx + hw // 3, cx + hw - 2):
        c.rect(px, base_y - h + 4, 2, h - 7, stone[1 if px < cx else 3])
    # Projecting chhajja eave cornice
    c.rect(cx - hw - 3, base_y - h + 2, w + 6, 3, stone[2])
    c.rect(cx - hw - 3, base_y - h + 2, w + 6, 1, stone[0])
    c.rect(cx - hw - 2, base_y - h + 5, w + 4, 1, stone[5])
    # White marble lotus dome + brass finial
    ribbed_dome(c, cx, base_y - h + 2, rx=hw - 1, rise=14, r=dome_r, ribs=6, finial=BRASS, drum_h=3, drum_r=stone)


def market_animations():
    """4-frame crisp live animations for covered markets & bazaars."""
    frames = {}

    # 1. Swaying warm brass / paper bazaar lanterns hanging under an arcade (48x18)
    for fi in range(4):
        c = C(48, 18)
        sway = (0, 1, 0, -1)[fi]
        glow_boost = (0, 1, 0, 0)[fi]
        for idx, lx in enumerate((8, 24, 40)):
            dx = sway if idx % 2 == 0 else -sway
            # Hanging cord
            c.rect(lx, 0, 1, 5, IRON[4])
            c.p(lx + dx, 5, IRON[3])
            # Lantern brass cap & warm glowing body
            bx = lx + dx
            c.rect(bx - 2, 6, 5, 2, BRASS[2])
            c.rect(bx - 3, 8, 7, 6, CRIMSON[2] if idx == 1 else SAFFRON[2])
            c.rect(bx - 2, 9, 5, 4, SAFFRON[0 if glow_boost else 1])
            c.p(bx - 1, 10, WHITE[0])
            c.rect(bx - 2, 14, 5, 2, BRASS[3])
            c.p(bx, 16, CRIMSON[1])  # tiny silk tassel
        frames[f'animation-bazaar-lanterns-{fi}'] = c.im

    # 2. Fluttering medieval / guild heraldic market pennant (24x22)
    for fi in range(4):
        c = C(24, 22)
        c.rect(3, 2, 2, 20, IRON[4]); c.rect(3, 2, 1, 20, IRON[1])
        c.rect(2, 0, 4, 3, BRASS[1]); c.p(3, 0, BRASS[0])
        for x in range(5, 22):
            t = (x - 5) / 16.0
            wave = round(math.sin(t * 4.2 - fi * math.pi / 2.0) * (1.4 + t * 1.4))
            h_band = max(2, round(9 * (1.0 - t * 0.55)))
            y0 = 4 + wave
            for dy in range(h_band):
                is_stripe = (dy == h_band // 2) or (x in (8, 9) and 2 <= dy <= h_band - 2)
                pal = SAFFRON if is_stripe else CRIMSON
                st = 0 if dy == 0 else 1 if wave <= 0 else 3
                if dy == h_band - 1:
                    st = min(5, st + 2)
                c.p(x, y0 + dy, pal[st])
        frames[f'animation-market-pennant-{fi}'] = c.im

    # 3. Festive market bunting / papel picado garland swaying in the breeze (56x14)
    bunting_pals = [CRIMSON, SAFFRON, TURQ_TILE, MARIGOLD, COBALT_TILE, EMERALD]
    for fi in range(4):
        c = C(56, 14)
        for x in range(2, 54):
            u = (x - 28) / 26.0
            sag = round(4.5 * (1.0 - u * u))
            c.p(x, 1 + sag, TIMBER_OAK[4])
        for pi in range(6):
            px = 6 + pi * 8
            u = (px - 28) / 26.0
            y0 = 2 + round(4.5 * (1.0 - u * u))
            sway = (0, 1, 0, -1)[(fi + pi) % 4]
            pal = bunting_pals[pi % len(bunting_pals)]
            for dy in range(6):
                hw = max(0, 3 - dy // 2)
                shift = sway if dy >= 3 else 0
                for dx in range(-hw, hw + 1):
                    st = 0 if dy == 0 else 1 if dx < 0 else 2 if dy < 4 else 4
                    c.p(px + dx + shift, y0 + dy, pal[st])
        frames[f'animation-market-bunting-{fi}'] = c.im

    # 4. Sparkling Roman macellum tholos fountain water jet & ripples (28x18)
    for fi in range(4):
        c = C(28, 18)
        cx, cy = 14, 11
        # Expanding concentric water shimmer rings
        r1 = 3 + fi * 2
        r2 = 3 + ((fi + 2) % 4) * 2
        for deg in range(0, 360, 18):
            rad = math.radians(deg)
            c.p(round(cx + math.cos(rad) * r1), round(cy + math.sin(rad) * r1 * 0.45), WATER_CANAL[0])
            c.p(round(cx + math.cos(rad) * r2), round(cy + math.sin(rad) * r2 * 0.45), WATER_CANAL[1])
        # Central rising water plume & falling arcs
        jet_h = 6 + (fi % 2)
        c.rect(cx - 1, cy - jet_h, 2, jet_h, WATER_CANAL[0])
        c.p(cx, cy - jet_h - 1, WHITE[0])
        for side in (-1, 1):
            c.p(cx + side * (2 + fi % 2), cy - jet_h + 2, WATER_CANAL[0])
            c.p(cx + side * (3 + fi % 2), cy - jet_h + 4, WHITE[0])
            c.p(cx + side * (4 + (fi + 1) % 2), cy - 1, WATER_CANAL[0])
        frames[f'animation-tholos-fountain-{fi}'] = c.im

    return frames
