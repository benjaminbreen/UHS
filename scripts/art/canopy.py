"""Broadleaf trees grown from a branching skeleton. Foliage sits on the branch
tips and is lit as one mass, so a crown takes the shape of its limbs rather
than of a few ovals; the bare winter tree is the same skeleton with twigs.
Native pixels, opaque palette, light from the upper left."""
from PIL import Image
import math
import random

# Hue turns with value: teal in the shade, yellow in the light.
LEAF = ['#0f2e2a', '#1a4a34', '#276a36', '#3c8a33', '#62a937', '#95c646', '#c8df69']
WOOD = ['#2a1a16', '#4a2e20', '#6e4528', '#946233', '#b98445', '#d8ab62']
LIGHT = (-0.52, -0.66, 0.54)


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)


def skeleton(rng, base, height, levels, trunk_w, lean=0.0, spread=0.72, trunk=0.27):
    """Tapered segments (x0,y0,x1,y1,w0,w1,depth) and the tips they end in."""
    segs, tips = [], []

    def grow(x, y, ang, length, w, depth):
        # Two half-steps with a bend between them: limbs are never ruled lines.
        a1 = ang + rng.uniform(-0.16, 0.16)
        mx, my = x + math.sin(a1) * length * 0.5, y - math.cos(a1) * length * 0.5
        a2 = a1 + rng.uniform(-0.28, 0.28)
        ex, ey = mx + math.sin(a2) * length * 0.5, my - math.cos(a2) * length * 0.5
        wm, we = w * 0.86, w * 0.7
        segs.append((x, y, mx, my, w, wm, depth))
        segs.append((mx, my, ex, ey, wm, we, depth))
        if depth >= levels or we < 0.9:
            tips.append((ex, ey, depth, a2))
            return
        # The low forks keep a leader going up between the side limbs, or the
        # crown comes out as a flat table.
        n = 3 if depth < 2 else 2
        fan = [-1, 1] if n == 2 else [-1, rng.uniform(-0.2, 0.2), 1]
        for f in fan:
            side = abs(f) == 1
            child = a2 * 0.6 + f * (rng.uniform(0.45, 0.85) if side else 1) * spread + rng.uniform(-0.12, 0.12)
            child = max(-1.25, min(1.25, child))
            reach = rng.uniform(0.62, 0.8) if side else rng.uniform(0.85, 1.0)
            grow(ex, ey, child, length * reach, we * (0.9 if n == 2 else 0.8), depth + 1)

    grow(base[0], base[1], lean, height * trunk, trunk_w, 0)
    return segs, tips


def roots(rng, base, trunk_w, buttress=False):
    out = []
    if buttress:
        # Plank fins: they leave the trunk well above the ground and run out
        # further than the trunk is wide.
        for side in (-1.0, -0.45, 0.5, 1.0):
            sx, sy = base[0] + side * trunk_w * 0.25, base[1] - trunk_w * rng.uniform(1.5, 2.1)
            ex = base[0] + side * trunk_w * rng.uniform(1.35, 1.75)
            ey = base[1] + trunk_w * (0.32 if abs(side) == 1 else 0.42)
            mx, my = (sx + ex) / 2 - side * trunk_w * 0.18, (sy + ey) / 2 + trunk_w * 0.25
            out += [(sx, sy, mx, my, trunk_w * 0.5, trunk_w * 0.42, 0), (mx, my, ex, ey, trunk_w * 0.42, 1.2, 0)]
        return out
    for side in (-1, 1, rng.choice((-0.35, 0.35))):
        ex = base[0] + side * trunk_w * rng.uniform(0.95, 1.3)
        ey = base[1] + trunk_w * rng.uniform(0.28, 0.45)
        out.append((base[0] + side * trunk_w * 0.2, base[1] - trunk_w * 0.5, ex, ey, trunk_w * 0.55, 1.0, 0))
    return out


def paint_wood(size, segs, rng):
    """Stamp discs along each segment into a height field, then light it as
    a cylinder. Returns {(x,y): tone}."""
    W, H = size
    best = {}
    for x0, y0, x1, y1, w0, w1, _ in segs:
        steps = max(2, int(math.hypot(x1 - x0, y1 - y0) * 2))
        for i in range(steps + 1):
            t = i / steps
            cx, cy, r = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, max(0.5, (w0 + (w1 - w0) * t) / 2)
            for py in range(int(cy - r - 1), int(cy + r + 2)):
                for px in range(int(cx - r - 1), int(cx + r + 2)):
                    if not (0 <= px < W and 0 <= py < H):
                        continue
                    dx, dy = px + 0.5 - cx, py + 0.5 - cy
                    d2 = dx * dx + dy * dy
                    if d2 > r * r + 0.2:
                        continue
                    z = math.sqrt(max(0.0, r * r - d2))
                    if (px, py) not in best or best[(px, py)][0] < z + r:
                        best[(px, py)] = (z + r, dx / (r + 0.5), dy / (r + 0.5), r)
    tones = {}
    for (px, py), (_, nx, ny, r) in best.items():
        if r < 1.1:
            tones[(px, py)] = 2 if r < 0.8 else 1
            continue
        v = nx * LIGHT[0] * 1.5 + ny * LIGHT[1] * 0.35
        tone = 4 if v > 0.42 else 3 if v > 0.08 else 2 if v > -0.38 else 1
        # Bark: broken vertical furrows on the thick wood only.
        if r > 2.4 and (px * 7 + (py // 5) * 3) % 4 == 0 and rng.random() < 0.7:
            tone = max(1, tone - 1)
        if r > 3 and tone == 4 and (py + px) % 7 == 0:
            tone = 5
        tones[(px, py)] = tone
    for (px, py) in list(tones):
        if any((px + a, py + b) not in best for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))) and best[(px, py)][3] >= 1.6:
            tones[(px, py)] = 0
    return tones


def clumps_for(rng, segs, tips, R, base_y, top_y, skirt=True):
    """Leaf masses: one on every tip, more along the outer limbs, a few deep
    ones to close the middle. (x, y, r, z, lobes)"""
    out = []

    def add(x, y, r, zbias=0.0):
        yn = (y - top_y) / max(1.0, base_y - top_y)
        lobes = (rng.uniform(0, 6.3), rng.uniform(0, 6.3), rng.uniform(0.08, 0.17), rng.uniform(0.05, 0.11))
        out.append((x, y - r * 0.35, r, yn * R * 2.2 + rng.uniform(0, R * 0.7) + zbias, lobes))

    low = sorted(y for _, y, *_ in tips)[len(tips) // 2]
    for x, y, *_ in tips:
        add(x, y, R * rng.uniform(0.85, 1.2))
        # The lowest boughs hang: a skirt of leaves below them hides the fork.
        if skirt and y >= low:
            add(x + rng.uniform(-2, 2), y + R * rng.uniform(0.7, 1.1), R * rng.uniform(0.7, 0.95), R)
        if rng.random() < 0.7:
            add(x + rng.uniform(-R, R) * 0.8, y + rng.uniform(-R, R * 0.4) * 0.8, R * rng.uniform(0.6, 0.85))
    deepest = max(s[6] for s in segs)
    for x0, y0, x1, y1, _, _, depth in segs:
        if depth >= max(2, deepest - 1):
            add((x0 + x1) / 2 + rng.uniform(-2, 2), (y0 + y1) / 2, R * rng.uniform(0.75, 1.0), -R)
        elif depth >= (1 if skirt else 2):
            # Inner boughs carry leaves too, hung a little below the limb.
            add(x1, y1 + R * 0.5, R * rng.uniform(0.9, 1.15), -R * 0.5)
    return out


def paint_leaves(size, clumps, rng, R, tuft=0.37, gaps=0.1, leafy=False, shade=0.0, needle=False, squash=None):
    W, H = size
    field = {}
    for idx, (cx, cy, r, zb, (p1, p2, a1, a2)) in enumerate(clumps):
        for py in range(int(cy - r * 1.35), int(cy + r * 1.35) + 1):
            for px in range(int(cx - r * 1.35), int(cx + r * 1.35) + 1):
                if not (2 <= px < W - 2 and 2 <= py < H - 2):
                    continue
                dx, dy = px + 0.5 - cx, py + 0.5 - cy
                th = math.atan2(dy, dx)
                # Lobed, slightly wide, flatter underneath: not a circle.
                re = r * (1 + a1 * math.sin(3 * th + p1) + a2 * math.sin(5 * th + p2))
                re *= 1.12 if abs(math.cos(th)) > 0.7 else 1.0
                if dy > 0:
                    re *= 0.86
                d = math.hypot(dx, dy * (squash or (1.9 if needle else 1.0)))
                if d > re:
                    continue
                zc = math.sqrt(max(0.0, 1 - (d / re) ** 2))
                z = zb + zc * r
                if (px, py) not in field or field[(px, py)][0] < z:
                    field[(px, py)] = (z, dx / re, dy / re, zc, idx)
    if not field:
        return {}
    xs = [p[0] for p in field]
    ys = [p[1] for p in field]
    gx, gy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    grx, gry = (max(xs) - min(xs)) / 2 + 1, (max(ys) - min(ys)) / 2 + 1
    value = {}
    for (px, py), (z, nx, ny, nz, idx) in field.items():
        local = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]
        ux, uy = (px - gx) / grx, (py - gy) / gry
        uz = math.sqrt(max(0.0, 1 - ux * ux - uy * uy))
        whole = ux * LIGHT[0] + uy * LIGHT[1] + uz * LIGHT[2]
        v = local * 0.8 + whole * 0.9 - 0.06
        # A mass nearer the light that stands well in front casts onto this one.
        for k in (1, 2, 3, 5):
            n = field.get((px - k, py - k)) or field.get((px, py - k))
            if n and n[4] != idx and n[0] - z > R * 0.4:
                v -= 0.42 if k < 3 else 0.2
                break
        value[(px, py)] = v - shade
    # Leaf tufts. The masses above give the crown its form; the tufts give it
    # leaves. Each takes one base tone from the light where it sits and is
    # drawn in three steps round it, with a dark underside and dark gaps
    # between neighbours, so the crown is crisp clusters rather than a cloud.
    tr = max(2.5, R * tuft)
    step = tr * (1.3 if leafy else 1.7 if needle else 1.45)
    tufts = []
    y = min(ys) - tr
    row = 0
    while y < max(ys) + tr:
        x = min(xs) - tr + (step / 2 if row & 1 else 0)
        while x < max(xs) + tr:
            cx, cy = x + rng.uniform(-1, 1) * step * 0.3, y + rng.uniform(-1, 1) * step * 0.3
            # Some places stay empty: dark pockets where you see into the crown.
            if (int(cx), int(cy)) in value and rng.random() > gaps:
                tufts.append((cx, cy, tr * rng.uniform(0.72, 1.4), rng.uniform(0, 6.3), rng.uniform(0, 1.5)))
            x += step
        y += step * 0.85
        row += 1
    own = {}
    for ti, (cx, cy, r, ph, pr) in enumerate(tufts):
        for py in range(int(cy - r - 1), int(cy + r + 2)):
            for px in range(int(cx - r - 1), int(cx + r + 2)):
                if (px, py) not in value:
                    continue
                dx, dy = px + 0.5 - cx, py + 0.5 - cy
                rib = False
                if needle:
                    # A flat sprig, wide and shallow, fringed underneath.
                    re = r * (1.7 if abs(dx) > abs(dy) else 0.75)
                    th = math.atan2(dy, dx * 0.45)
                    re *= 1 + (0.22 * max(0.0, math.sin(th)) * math.sin(9 * th + ph))
                    d = math.hypot(dx * 0.6, dy * 1.3)
                    if d > re:
                        continue
                elif leafy:
                    # One big leaf: a pointed blade hanging out and down from
                    # the middle of the crown, with a lit midrib.
                    turn = math.atan2((cy - gy) * 0.6 + gry * 0.55, cx - gx) + (ph - 3.15) * 0.22
                    ux, uy = math.cos(turn), math.sin(turn)
                    a, b = dx * ux + dy * uy, dy * ux - dx * uy
                    la = r * 1.25
                    lb = r * 0.8 * (1 - 0.6 * max(0.0, a / la) ** 2)
                    q = math.hypot(a / la, b / max(0.3, lb))
                    if q > 1:
                        continue
                    d, re = q * r, r
                    rib = abs(b) < 0.55 and -0.5 * la < a < 0.85 * la
                else:
                    re = r * (1 + 0.16 * math.sin(3 * math.atan2(dy, dx) + ph)) * (0.85 if dy > 0 else 1)
                    d = math.hypot(dx, dy)
                    if d > re:
                        continue
                # Lower tufts overlap the ones above them, like shingles.
                z = math.sqrt(1 - (d / re) ** 2) * r + cy * 0.22 + pr
                if (px, py) not in own or own[(px, py)][0] < z:
                    own[(px, py)] = (z, dx / re, dy / re, ti, d / re, math.atan2(dy, dx), rib)
    # Unleaved rim pixels go: the silhouette is then made of leaf tufts.
    for _ in range(3):
        for p in [p for p in value if p not in own and any((p[0] + a, p[1] + b) not in value for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
            del value[p]
    def base_of(ti):
        v = value[(int(tufts[ti][0]), int(tufts[ti][1]))]
        return 5 if v > 0.78 else 4 if v > 0.5 else 3 if v > 0.2 else 2
    tones = {}
    for p in value:
        o = own.get(p)
        if not o:
            tones[p] = 1
            continue
        _, nx, ny, ti, dn, th, rib = o
        b = base_of(ti)
        l = nx * LIGHT[0] + ny * LIGHT[1]
        under = own.get((p[0] + 1, p[1] + 1)) or own.get((p[0], p[1] + 1))
        if under and under[3] != ti and l < 0.1:
            tones[p] = max(1, b - 2)
        elif rib:
            tones[p] = min(5, b + 1)
        elif needle and ny > 0.2 and dn > 0.45:
            tones[p] = max(1, b - 1) if math.sin(11 * th + tufts[ti][3]) > 0 else max(1, b - 2)
        elif not leafy and not needle and ny > 0.1 and dn > 0.55 and math.sin(7 * th + tufts[ti][3]) > 0.55:
            # Nicks along the hanging edge: the tuft ends in leaf points.
            tones[p] = max(1, b - 2)
        else:
            tones[p] = max(1, min(6, b + (1 if l > 0.42 else 0 if l > -0.3 else -1)))
    # Leaves break the silhouette: sprigs out, nicks in. A sprig is a 2x2
    # block attached to the edge, never a detached pixel.
    edge = [p for p in tones if any((p[0] + a, p[1] + b) not in tones for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    rng.shuffle(edge)
    for (x, y) in edge[: len(edge) // 7]:
        ox = -1 if (x - 1, y) not in tones else 1 if (x + 1, y) not in tones else 0
        oy = -1 if (x, y - 1) not in tones else 1 if (x, y + 1) not in tones else 0
        if rng.random() < 0.6:
            for a, b in ((0, 0), (1, 0), (0, 1), (1, 1)):
                q = (x + ox + a - (1 if ox < 0 else 0), y + oy + b - (1 if oy < 0 else 0))
                if 2 <= q[0] < W - 2 and 2 <= q[1] < H - 2:
                    tones.setdefault(q, tones[(x, y)])
        else:
            tones.pop((x, y), None)
    # No stray pixels: a leaf mass smaller than a tuft is a fragment and goes.
    seen = set()
    for start in list(tones):
        if start in seen:
            continue
        comp, stack = [], [start]
        seen.add(start)
        while stack:
            x, y = stack.pop()
            comp.append((x, y))
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q in tones and q not in seen:
                    seen.add(q)
                    stack.append(q)
        if len(comp) < tr * tr * 2:
            for p in comp:
                del tones[p]
    # Selective outline: deepest tone under and to the right, a tone up where
    # the light lands, so the crown is held without a ruled black ring.
    for p in [p for p in tones if any((p[0] + a, p[1] + b) not in tones for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
        lit = (p[0] - 1, p[1]) not in tones or (p[0], p[1] - 1) not in tones
        shaded = (p[0] + 1, p[1]) not in tones or (p[0], p[1] + 1) not in tones
        tones[p] = 0 if shaded or not lit else 1
    return tones


def tree(size, seed, levels, trunk_w, R, lean=0.0, spread=0.72, bare=False, leaf=None, wood=None,
         trunk=0.27, tuft=0.37, gaps=0.1, leafy=False, buttress=False, lianas=0, blossom=None,
         skirt=True, shade=0.0):
    """One tree. `bare` keeps the skeleton of the leafed tree with the same
    seed and adds twigs in place of leaves."""
    W, H = size
    base = (W // 2, H - 3 - int(trunk_w * 0.5))
    height = H - 8
    pad = R * 1.5 + 3
    # Same seed, same tree: measure it once, then grow it to fit the canvas.
    _, tips = skeleton(random.Random(seed), base, height, levels, trunk_w, lean, spread, trunk)
    scale = min(
        (base[1] - pad) / max(1.0, base[1] - min(y for _, y, *_ in tips)),
        (W / 2 - pad) / max(1.0, max(abs(x - base[0]) for x, *_ in tips)),
    )
    rng = random.Random(seed)
    segs, tips = skeleton(rng, base, height * scale, levels, trunk_w, lean, spread, trunk)
    top = min(y for _, y, *_ in tips)
    im = Image.new('RGBA', size)
    leaf, wood = leaf or LEAF, wood or WOOD
    wood_segs = segs + roots(rng, base, trunk_w, buttress)
    if bare:
        trng = random.Random(seed + 1)

        def twig(x, y, ang, ln, left):
            a = ang + trng.uniform(-0.25, 0.25)
            ex, ey = x + math.sin(a) * ln, y - math.cos(a) * ln
            wood_segs.append((x, y, ex, ey, 1.3 if left > 1 else 1.0, 1.0 if left > 1 else 0.6, 9))
            if left:
                for f in (-1, 1):
                    twig(ex, ey, a * 0.8 + f * trng.uniform(0.3, 0.7), ln * 0.72, left - 1)

        for x, y, _, ang in tips:
            for f in (-1, 1):
                twig(x, y, ang * 0.8 + f * trng.uniform(0.25, 0.6), R * 0.9, 1)
    for p, t in paint_wood(size, wood_segs, random.Random(seed + 2)).items():
        if 1 <= p[0] < W - 1 and 1 <= p[1] < H - 1:
            im.putpixel(p, rgb(wood[t]))
    if not bare:
        lrng = random.Random(seed + 3)
        clumps = clumps_for(lrng, segs, tips, R, base[1], top, skirt)
        tones = paint_leaves(size, clumps, lrng, R, tuft, gaps, leafy, shade)
        for p, t in tones.items():
            im.putpixel(p, rgb(leaf[t]))
        if lianas:
            # Vines hang from the underside of the crown, clear of the trunk.
            under = {}
            for (x, y) in tones:
                under[x] = max(under.get(x, 0), y)
            cols = [x for x in under if abs(x - base[0]) > trunk_w and under[x] < base[1] - 12]
            for x in lrng.sample(sorted(cols), min(lianas, len(cols))):
                for k in range(1, lrng.randrange(8, 22)):
                    y = under[x] + k
                    if y >= base[1] - 4 or im.getpixel((x, y))[3]:
                        break
                    im.putpixel((x, y), rgb(leaf[1]))
                    if k % 4 == 2:
                        im.putpixel((x + (1 if k % 8 == 2 else -1), y), rgb(leaf[3]))
        if blossom:
            # Pale flower sprays standing on the lit top of the crown.
            lit = sorted(p for p, t in tones.items() if t >= 4 and p[1] < top + (base[1] - top) * 0.3)
            lrng.shuffle(lit)
            placed = []
            for (x, y) in lit:
                if len(placed) >= 14:
                    break
                if any(abs(x - a) + abs(y - b) < 7 for a, b in placed):
                    continue
                placed.append((x, y))
                for dx, dy, c in ((0, 0, 0), (1, -1, 0), (-1, -1, 1), (0, -2, 0), (2, 0, 1), (1, 1, 1), (-1, 1, 1), (1, -3, 0)):
                    q = (x + dx, y + dy)
                    if q in tones:
                        im.putpixel(q, rgb(blossom[c]))
    return im


TROPIC_LEAF = ['#0b2a24', '#124636', '#1c663a', '#2f8a38', '#52ab3a', '#86c944', '#c0e266']
TROPIC_WOOD = ['#2a1f1a', '#4d3a2c', '#73583f', '#987a56', '#bb9d72', '#d9c091']
TEAK_LEAF = ['#1c3324', '#2f5430', '#47763a', '#64963f', '#88b348', '#b0cc5c', '#dbe489']
TEAK_WOOD = ['#2a2622', '#4a4239', '#6c6152', '#8f8370', '#b0a48e', '#cdc3ab']


def tropical_broadleaf():
    """Rainforest canopy tree: plank buttresses, a clear bole, a broad crown of
    big dark leaves, vines hanging under it."""
    return tree((120, 136), 8, 4, 13, 10, spread=0.95, leaf=TROPIC_LEAF, wood=TROPIC_WOOD, trunk=0.4,
                tuft=0.5, gaps=0.12, leafy=True, buttress=True, lianas=5, skirt=False, shade=0.16)


def teak():
    """Tectona grandis: a tall straight grey bole, a narrow open crown of very
    large pale leaves, cream flower sprays standing on top."""
    return tree((88, 136), 8, 4, 10, 8, spread=0.5, leaf=TEAK_LEAF, wood=TEAK_WOOD, trunk=0.46,
                tuft=0.62, gaps=0.2, leafy=True, blossom=('#f6efd6', '#cdc48e'), skirt=False, shade=0.1)


PINE_LEAF = ['#0c221f', '#143a2e', '#1e5636', '#2c733a', '#3f8e42', '#62a850', '#95c26a']
PINE_WOOD = ['#2c1a14', '#5a2f22', '#8a4a2e', '#b46b3c', '#d3925a', '#eab97c']


def conifer(size, seed, R, umbrella=True, bare_trunk=0.42, leaf=None, wood=None, whorls=None,
            trunk_w=None, pad=1.0, spire=False, fluted=False):
    """A pine with a straight bole and whorls of limbs that bend up to carry
    flat needle pads, an open umbrella crown when `umbrella`. Every seed is a
    different tree: limb count, reach and pad placement all roll."""
    W, H = size
    rng = random.Random(seed)
    base = (W // 2, H - 4)
    top = 10 + rng.randrange(0, 8)
    lean = rng.uniform(-0.08, 0.08)
    segs = []
    leaf, wood = leaf or PINE_LEAF, wood or PINE_WOOD
    x, y, w = base[0], base[1], trunk_w or R * 1.05
    pts = [(x, y)]
    n = 5
    for i in range(1, n + 1):
        x += math.sin(lean) * (base[1] - top) / n + rng.uniform(-1.2, 1.2)
        y = base[1] - (base[1] - top) * i / n
        pts.append((x, y))
    for i in range(n):
        segs.append((*pts[i], *pts[i + 1], w * (1 - 0.13 * i), w * (1 - 0.13 * (i + 1)), 0))
    pads = []
    whorls = whorls or 3 + rng.randrange(0, 2)
    for k in range(whorls):
        t = bare_trunk + (0.92 - bare_trunk) * k / max(1, whorls - 1) + rng.uniform(-0.05, 0.05)
        heavy = rng.choice((-1, 1))
        py = base[1] - (base[1] - top) * t
        px = pts[0][0] + (pts[-1][0] - pts[0][0]) * t
        sides = [-1, 1] if rng.random() < 0.6 else [-1, 1, rng.choice((-0.35, 0.35))]
        for side in sides:
            reach = (W / 2 - R * 1.4) * (1 - (0.85 if spire else 0.45) * t) * rng.uniform(0.85, 1.0 if side == heavy else 0.6)
            rise = H * (0.2 if umbrella else 0.06) * rng.uniform(0.7, 1.2) * (1 - 0.5 * t)
            mx, my = px + side * reach * 0.5, py - rise * 0.2
            ex, ey = px + side * reach, py - rise
            lw = w * 0.42 * (1 - 0.4 * t)
            segs += [(px, py, mx, my, lw, lw * 0.75, 1), (mx, my, ex, ey, lw * 0.75, 1.4, 1)]
            # A wide flat pad on the limb end, a smaller one half way out.
            pads.append((ex, ey - 1, R * pad * rng.uniform(1.0, 1.25) * (1 - 0.35 * t if spire else 1), 1.0))
            if reach > R * 2.2:
                pads.append((mx + side * 3, my - 3, R * rng.uniform(0.7, 0.9), 0.5))
    pads.append((pts[-1][0], pts[-1][1] + 3, R * (0.7 if spire else 1.2) * rng.uniform(0.95, 1.1), 1.4))
    im = Image.new('RGBA', size)
    if fluted:
        # Buttressed foot: the bole flares into ridges at the ground.
        for side in (-1.0, -0.4, 0.45, 1.0):
            segs.append((base[0] + side * w * 0.2, base[1] - w * 1.6, base[0] + side * w * 0.95, base[1] + 1, w * 0.45, 1.5, 0))
    for p, t in paint_wood(size, segs, random.Random(seed + 2)).items():
        if 1 <= p[0] < W - 1 and 1 <= p[1] < H - 1:
            im.putpixel(p, rgb(wood[t]))
    lrng = random.Random(seed + 3)
    clumps = []
    for x, y, r, zb in pads:
        # Three clumps side by side make a plate, not a ball.
        for ox in (-r * 0.9, 0, r * 0.9):
            clumps.append((x + ox + lrng.uniform(-1, 1), y + lrng.uniform(-1, 1), r * lrng.uniform(0.85, 1.05),
                           (y / H) * R * 2.2 + zb * R + lrng.uniform(0, R * 0.5),
                           (lrng.uniform(0, 6.3), lrng.uniform(0, 6.3), 0.05, 0.03)))
    tones = paint_leaves(size, clumps, lrng, R, tuft=0.48, gaps=0.05, needle=True, shade=0.22)
    for p, t in tones.items():
        im.putpixel(p, rgb(leaf[t]))
    return im


MAPLE_LEAF = ['#22331f', '#365429', '#4f7a31', '#6f9c3a', '#95bd48', '#bcd65c', '#e0eb88']
MAPLE_WOOD = ['#2b2320', '#4a3a33', '#6a5449', '#8c7262', '#ad927d', '#cdb59a']
MAPLE_AUTUMN = [
    ['#3a1a10', '#6b2414', '#a3341a', '#d04f1e', '#ee7c2a', '#f7a63a', '#fbd267'],
    ['#3f1512', '#74201c', '#a82a22', '#d3402a', '#ea6a34', '#f39a4a', '#f8c878'],
    ['#3d2410', '#6e3d12', '#a35d16', '#d38a1f', '#ecb22a', '#f5d24a', '#fbe98a'],
]


def maple(seed, autumn=None, bare=False):
    """Acer: short trunk, broad dome, low-hanging outer boughs. Autumn ramps
    run from a deep shadow red or brown up to a lit yellow."""
    leaf = MAPLE_AUTUMN[autumn] if autumn is not None else MAPLE_LEAF
    return tree((96, 112), seed, 4, 11, 9.5, spread=0.85, leaf=leaf, wood=MAPLE_WOOD, trunk=0.22,
                tuft=0.34, gaps=0.08, bare=bare)


REDWOOD_LEAF = ['#0b1f1c', '#123328', '#1a4a30', '#266336', '#357d3e', '#529a4c', '#7fb668']
REDWOOD_WOOD = ['#2a1410', '#4e2418', '#7a3a24', '#a2552f', '#c27a48', '#dba36a']
FIR_LEAF = ['#0c1d1c', '#142f2c', '#1d4838', '#2a6142', '#3d7f4e', '#5f9e5e', '#8fbd7c']
FIR_WOOD = ['#241c18', '#3f312a', '#5c4a3e', '#7b6553', '#9a836c', '#b8a288']
CEDAR_LEAF = ['#0e1f1e', '#17352f', '#22503d', '#2f6a46', '#43864f', '#69a463', '#9cc283']
OAK_LEAF = ['#1e2f1a', '#324f25', '#4a722d', '#659334', '#87b040', '#acc955', '#d3df7e']
OAK_WOOD = ['#251b16', '#463328', '#66493a', '#87664e', '#a88a6a', '#c8ac88']
OAK_AUTUMN = ['#33200f', '#5e3814', '#8b561b', '#b47a25', '#d1a033', '#e4c14e', '#f2dd82']
OLIVE_LEAF = ['#1f2d24', '#334634', '#4b6247', '#65805b', '#849c74', '#a5b892', '#c8d3b0']
OLIVE_WOOD = ['#2a2620', '#4a443a', '#6c6556', '#8d8574', '#aca591', '#c9c2ae']
ACACIA_LEAF = ['#1f2c14', '#344a1e', '#4d6a27', '#6a8b30', '#8daa3c', '#b0c454', '#d4dc80']
ACACIA_WOOD = ['#241a14', '#43302a', '#644a3c', '#856650', '#a5866a', '#c2a688']


def redwood(seed):
    """Sequoia: a huge fluted red bole, bare for most of its height, then
    short sparse pads that narrow to a spire."""
    return conifer((112, 240), seed, 7, umbrella=False, bare_trunk=0.34, leaf=REDWOOD_LEAF, wood=REDWOOD_WOOD,
                   whorls=6, trunk_w=15, pad=0.9, spire=True, fluted=True)


def douglas_fir(seed):
    """A tall narrow spire of drooping pads on a straight grey trunk."""
    return conifer((80, 176), seed, 7, umbrella=False, bare_trunk=0.14, leaf=FIR_LEAF, wood=FIR_WOOD,
                   whorls=8, trunk_w=7, pad=1.1, spire=True)


def cedar(seed):
    """Cedar of Lebanon: a massive bole that forks low into a few ascending
    limbs, each carrying broad level shelves of needles, the top flat with age."""
    W, H = 128, 116
    rng = random.Random(seed)
    base = (W // 2 + rng.randint(-2, 2), H - 4)
    fork = (base[0] + rng.uniform(-2, 2), H * 0.58)
    segs = [(*base, *fork, 13, 8, 0)]
    for side in (-1, 1):
        segs.append((base[0] + side * 4, base[1] + 1, base[0] + side * 10, base[1] - 3, 5, 2, 0))
    # Shelves: (x, y, half-width), low and wide, rising to a flat table.
    shelves = []
    for k, (y, half, spread) in enumerate([(0.68, 25, 30), (0.5, 25, 26), (0.33, 23, 20), (0.17, 30, 0)]):
        sy = H * y + rng.uniform(-2, 2)
        for side in ((-1, 1) if spread else (0,)):
            sx = fork[0] + side * (spread + rng.uniform(-3, 3))
            shelves.append((sx, sy, half * rng.uniform(0.85, 1.05)))
            # The limb climbs from the fork and turns level under its shelf.
            mx = fork[0] + side * spread * 0.45
            segs.append((fork[0], fork[1], mx, sy + 6, 6 - k, 4 - k * 0.6, 1))
            segs.append((mx, sy + 6, sx + side * half * 0.6, sy + 3, 4 - k * 0.6, 1.4, 2))
    im = Image.new('RGBA', (W, H))
    for p, t in paint_wood((W, H), segs, random.Random(seed + 2)).items():
        if 1 <= p[0] < W - 1 and 1 <= p[1] < H - 1:
            im.putpixel(p, rgb(OAK_WOOD[t]))
    lrng = random.Random(seed + 3)
    clumps = []
    for sx, sy, half in shelves:
        n = max(3, int(half / 5))
        for i in range(n + 1):
            x = sx - half + 2 * half * i / n
            edge = abs(x - sx) / half
            for dy, r, zb in ((-4, 7.0, 0.0), (0, 7.5, 1.5), (3, 7.0, 3.0)):
                clumps.append((x + lrng.uniform(-1.5, 1.5), sy + dy + edge * 2 + lrng.uniform(-1, 1),
                               r * (1 - 0.3 * edge) * lrng.uniform(0.9, 1.1),
                               (sy / H) * 20 + zb + lrng.uniform(0, 2),
                               (lrng.uniform(0, 6.3), lrng.uniform(0, 6.3), lrng.uniform(0.1, 0.18), lrng.uniform(0.06, 0.12))))
    for p, t in paint_leaves((W, H), clumps, lrng, 7, tuft=0.5, gaps=0.04, shade=0.25, squash=1.35).items():
        im.putpixel(p, rgb(CEDAR_LEAF[t]))
    return im


def oak(seed, autumn=False, bare=False):
    """Quercus: a stout short trunk and a wide crooked crown, wider than tall."""
    return tree((112, 104), seed, 4, 13, 9, spread=1.05, leaf=OAK_AUTUMN if autumn else OAK_LEAF,
                wood=OAK_WOOD, trunk=0.2, tuft=0.36, gaps=0.09, bare=bare)


def olive(seed):
    """Olea: a gnarled pale trunk that leans, a loose silver-grey crown."""
    return tree((72, 72), seed, 3, 8, 6, lean=random.Random(seed).uniform(-0.25, 0.25), spread=1.0,
                leaf=OLIVE_LEAF, wood=OLIVE_WOOD, trunk=0.3, tuft=0.4, gaps=0.18, shade=0.12)


def pixel_candidate(species):
    """Review-only native-pixel oak/maple: authored boughs and flat paint shapes."""
    from PIL import ImageDraw
    oak_tree = species == 'oak'
    size = (112, 104) if oak_tree else (96, 112)
    leaf, wood = (OAK_LEAF, OAK_WOOD) if oak_tree else (MAPLE_LEAF, MAPLE_WOOD)
    im = Image.new('RGBA', size)
    W, H = size
    cx, foot = W // 2, H - 4
    segs = [
        (cx, foot-3, cx-2, foot-21, 13 if oak_tree else 10, 9 if oak_tree else 7, 0),
        (cx-2, foot-21, cx+1, foot-44, 9 if oak_tree else 7, 4, 1),
        (cx-1, foot-24, cx-15, foot-41, 4, 2.5, 1),
        (cx-15, foot-41, cx-27, foot-47, 2.5, 1, 2),
        (cx, foot-31, cx+16, foot-45, 3.5, 2, 1),
        (cx+16, foot-45, cx+25, foot-56, 2, 1, 2),
        (cx, foot-3, cx-12, foot, 4, 1.2, 0),
        (cx+1, foot-5, cx+11, foot-1, 4, 1.2, 0),
    ]
    for p, tone in paint_wood(size, segs, random.Random(113)).items():
        if 1 <= p[0] < W-1 and 1 <= p[1] < H-1:
            im.putpixel(p, rgb(wood[tone]))
    boughs = (
        [(75, 28, 21, 17), (39, 23, 23, 17), (58, 16, 19, 13),
         (24, 39, 18, 18), (89, 42, 18, 17), (51, 39, 26, 21),
         (30, 53, 17, 14), (72, 55, 23, 16), (48, 56, 22, 16)]
        if oak_tree else
        [(46, 29, 17, 14), (29, 40, 18, 18), (65, 39, 19, 17),
         (20, 55, 14, 14), (77, 56, 14, 16), (47, 47, 24, 20),
         (39, 65, 20, 15), (62, 65, 20, 16)]
    )
    for i, (x, y, rx, ry) in enumerate(boughs):
        rng = random.Random(201+i)
        phase = rng.uniform(0,math.tau)
        mask = Image.new('1', size)
        md = ImageDraw.Draw(mask)
        points = []
        for j in range(40):
            angle = j*math.tau/40
            radius = 1 + .1*math.sin(3*angle+phase) + .06*math.sin(7*angle+phase)
            points.append((round(x+math.cos(angle)*rx*radius),round(y+math.sin(angle)*ry*radius)))
        md.polygon(points, fill=1)
        layer = Image.new('RGBA', size)
        for py in range(max(1,y-ry-4), min(H-1,y+ry+4)):
            for px in range(max(1,x-rx-4), min(W-1,x+rx+4)):
                if not mask.getpixel((px,py)):
                    continue
                nx,ny = (px-x)/rx,(py-y)/ry
                light = -.42*nx-.65*ny+.35*math.sqrt(max(0,1-nx*nx-ny*ny))
                tone = 4 if light>.55 else 3 if light>.16 else 2 if light>-.35 else 1
                layer.putpixel((px,py),rgb(leaf[tone]))
        d = ImageDraw.Draw(layer)
        marks = []
        for _ in range(65):
            px,py = x+rng.randrange(-rx+3,rx-2),y+rng.randrange(-ry+3,ry-2)
            if py > y+ry*.45 or not mask.getpixel((px,py)):
                continue
            if any(math.hypot(px-a,py-b)<4.5 for a,b in marks):
                continue
            if not all(mask.getpixel((px+dx,py+dy)) for dx,dy in [(-3,0),(3,0),(0,-2),(0,2)]):
                continue
            marks.append((px,py))
            base = next((k for k,c in enumerate(leaf) if rgb(c)==layer.getpixel((px,py))),3)
            tone = max(2,min(5,base+(1 if rng.random()<.6 else -1)))
            d.polygon([(px-3,py),(px-1,py-2),(px+1,py-2),(px+3,py),
                       (px+1,py+1),(px-2,py+1)],fill=leaf[tone])
            if tone>=4:
                d.line((px-1,py-2,px+1,py-2),fill=leaf[min(5,tone+1)])
        for py in range(max(1,y-ry-4), min(H-1,y+ry+4)):
            for px in range(max(1,x-rx-4), min(W-1,x+rx+4)):
                if not mask.getpixel((px,py)):
                    continue
                shaded = not mask.getpixel((px+1,py)) or not mask.getpixel((px,py+1))
                lit = not mask.getpixel((px-1,py)) or not mask.getpixel((px,py-1))
                if shaded:
                    layer.putpixel((px,py),rgb(leaf[0] if py>y+ry*.25 else leaf[1]))
                elif lit:
                    layer.putpixel((px,py),rgb(leaf[2]))
        im.paste(layer,(0,0),mask)
    return im


# ---------------------------------------------------------------------------
# Painterly Stardew / Haunted Chocolatier tree engine
# Hierarchical scalloped leaf-rosette boughs, sculptural fluted trunks with
# perspective surface roots, cast under-bough shadows, and zero black halos.
# ---------------------------------------------------------------------------

def _hex_rgba(h):
    return (int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16), 255)


class _TreeCanvas:
    """Indexed-material pixel canvas (wood/leaf/accent) with 1-bit alpha and
    strict <= 24 color discipline."""

    def __init__(self, w, h, leaf_pal, bark_pal, accent_pal=()):
        self.W, self.H = w, h
        self.leaf = [_hex_rgba(c) for c in leaf_pal]
        self.bark = [_hex_rgba(c) for c in bark_pal]
        self.accent = [_hex_rgba(c) for c in accent_pal]
        # Grid stores (kind, tone): kind 0=empty, 1=bark, 2=leaf, 3=accent
        self.kind = [[0] * w for _ in range(h)]
        self.tone = [[0] * w for _ in range(h)]

    def inside(self, x, y):
        return 1 <= x < self.W - 1 and 1 <= y < self.H - 1

    def put(self, x, y, kind, tone):
        xi, yi = int(round(x)), int(round(y))
        if self.inside(xi, yi):
            self.kind[yi][xi] = kind
            self.tone[yi][xi] = tone

    def darken_leaf(self, x, y, drop=2, floor=0):
        xi, yi = int(round(x)), int(round(y))
        if self.inside(xi, yi) and self.kind[yi][xi] == 2:
            self.tone[yi][xi] = max(floor, self.tone[yi][xi] - drop)

    def to_image(self):
        im = Image.new('RGBA', (self.W, self.H), (0, 0, 0, 0))
        px = im.load()
        L, B, A = self.leaf, self.bark, self.accent
        nL, nB, nA = len(L) - 1, len(B) - 1, max(0, len(A) - 1)
        for y in range(self.H):
            krow, trow = self.kind[y], self.tone[y]
            for x in range(self.W):
                k = krow[x]
                if k == 1:
                    px[x, y] = B[max(0, min(nB, trow[x]))]
                elif k == 2:
                    px[x, y] = L[max(0, min(nL, trow[x]))]
                elif k == 3 and A:
                    px[x, y] = A[max(0, min(nA, trow[x]))]
        return im


def _paint_tube(tc, pts, r_start, r_end, shade_top_y=None, furrow_seed=1, pale_birch=False):
    """Paint a curved sculptural woody trunk, root, or branch segment chain
    with warm upper-left lighting, vertical bark furrows, and upper-canopy shadow."""
    total = max(1, len(pts) - 1)
    nB = len(tc.bark) - 1
    buf = {}
    for si in range(total):
        (x0, y0), (x1, y1) = pts[si], pts[si + 1]
        ra = r_start + (r_end - r_start) * (si / total)
        rb = r_start + (r_end - r_start) * ((si + 1) / total)
        dx_s, dy_s = x1 - x0, y1 - y0
        ln = math.hypot(dx_s, dy_s) or 1.0
        # Normal pointing roughly upper-left perpendicular to segment
        nx_s, ny_s = -dy_s / ln, dx_s / ln
        if nx_s * -0.7 + ny_s * -0.5 < 0:
            nx_s, ny_s = -nx_s, -ny_s
        steps = max(3, int(ln * 2.2))
        for k in range(steps + 1):
            s = k / steps
            cx = x0 + dx_s * s
            cy = y0 + dy_s * s
            rr = ra + (rb - ra) * s
            ri = int(math.ceil(rr)) + 1
            for dy in range(-ri, ri + 1):
                for dx in range(-ri, ri + 1):
                    d2 = dx * dx + dy * dy
                    if d2 > (rr + 0.15) ** 2:
                        continue
                    px, py = int(round(cx + dx)), int(round(cy + dy))
                    if not tc.inside(px, py):
                        continue
                    u = (dx * nx_s + dy * ny_s) / max(rr, 0.5)
                    z = math.sqrt(max(0.0, 1.0 - min(1.0, d2 / max(rr * rr, 0.25))))
                    # Light favors upper-left side of cylinder
                    lit = 0.65 * u + 0.35 * z - 0.12 * (dy / max(rr, 0.5))
                    if shade_top_y is not None and py < shade_top_y:
                        lit -= min(0.85, (shade_top_y - py) / 14.0)
                    # Continuous organic vertical bark furrows on thick wood
                    if rr >= 2.2:
                        if pale_birch:
                            # Horizontal papery bark lenticels
                            if (py * 3 + furrow_seed) % 9 == 0 and abs(u) < 0.65:
                                lit -= 0.72
                            elif (py * 3 + furrow_seed + 4) % 13 == 0 and u < 0.2:
                                lit -= 0.45
                        else:
                            wave = math.sin(px * 0.95 + math.sin(py * 0.16 + furrow_seed) * 1.4)
                            if wave < -0.55:
                                lit -= 0.36
                            elif wave > 0.65 and lit > 0.15:
                                lit += 0.22
                    # Soft rim darkening on shaded right/bottom edge only
                    if d2 > (max(0.4, rr - 0.85)) ** 2:
                        if lit < 0.05:
                            tone = 0
                        else:
                            tone = max(1, min(nB, int(round(1.6 + lit * 2.2))))
                    else:
                        tone = max(0, min(nB, int(round(2.1 + lit * 2.6))))
                    if (px, py) not in buf or z > buf[(px, py)][0]:
                        buf[(px, py)] = (z, tone)
    for (px, py), (_, tone) in buf.items():
        tc.put(px, py, 1, tone)


def _sculpt_broadleaf_trunk(tc, cx, foot_y, trunk_h, w_base, w_waist, limbs,
                            root_spread=1.0, seed=1, pale_birch=False, shadow_y=None):
    """Sculptural hourglass trunk with deep vertical bark furrows, flared
    perspective finger-roots gripping the soil, and upper canopy cast shadow."""
    rng = random.Random(seed)
    nB = len(tc.bark) - 1
    top_y = foot_y - trunk_h
    sh_y = shadow_y if shadow_y is not None else (top_y + int(trunk_h * 0.42))

    # 1. Rear roots first so front roots & bole overlap them cleanly
    rear_roots = [
        (-1.15 * root_spread, -0.10, 0.32),
        (1.18 * root_spread, -0.08, 0.30),
    ]
    for dx_f, dy_f, rw in rear_roots:
        r0 = max(1.6, w_base * rw)
        sx = cx + (w_base * 0.35 if dx_f > 0 else -w_base * 0.35)
        sy = foot_y - w_base * 0.65
        mx = cx + w_base * dx_f * 0.72
        my = foot_y - 1 + w_base * dy_f * 0.4
        ex = cx + w_base * dx_f * 1.18
        ey = foot_y + 1 + w_base * dy_f
        _paint_tube(tc, [(sx, sy), (mx, my), (ex, ey)], r0, 0.85,
                    shade_top_y=sh_y, furrow_seed=seed + 3, pale_birch=pale_birch)

    # 2. Main curved hourglass bole with fluted root swells
    lean = rng.uniform(-1.5, 1.5)
    for y in range(int(top_y - 2), int(foot_y + 2)):
        t = max(0.0, min(1.0, (y - top_y) / max(1.0, trunk_h)))
        # Hourglass flare: wide at foot, snug at waist (t=0.45), flares softly into fork
        flare_bot = max(0.0, (t - 0.52) / 0.48) ** 1.75
        flare_top = max(0.0, (0.28 - t) / 0.28) ** 1.4
        hw = w_waist + (w_base - w_waist) * flare_bot + (w_waist * 0.32) * flare_top
        bx = cx + lean * math.sin(t * math.pi)
        for x in range(int(bx - hw - 1), int(bx + hw + 2)):
            if not tc.inside(x, y):
                continue
            u = (x - bx) / max(hw, 0.8)
            if abs(u) > 1.0:
                continue
            nz = math.sqrt(max(0.0, 1.0 - u * u))
            # Sun from upper-left; right face sits in rich umber shadow
            lit = -0.78 * u + 0.38 * nz
            # Deep canopy overhang cast-shadow over upper bole
            if y < sh_y:
                lit -= min(0.95, (sh_y - y) / 11.0)
            # Fluted root channels fanning down into the base
            flute_freq = 7.5 + flare_bot * 4.0
            flute = math.sin(u * flute_freq + 0.5 + math.sin(y * 0.13 + seed) * 0.8)
            if pale_birch:
                if (y * 3 + seed) % 8 == 0 and abs(u) < 0.72:
                    lit -= 0.80
                elif (y * 5 + seed) % 13 == 0 and -0.4 < u < 0.5:
                    lit -= 0.45
                if t > 0.84:
                    lit -= (t - 0.84) * 3.0
            else:
                if flute < -0.45:
                    lit -= 0.38 + 0.22 * flare_bot
                elif flute > 0.58 and lit > 0.0:
                    lit += 0.26
            # Selective edge: dark umber on right/underneath, warm mid-dark on left
            if abs(u) > 0.86:
                tone = 0 if u > 0 else (1 if lit < 0.1 else 2)
            else:
                tone = max(0, min(nB, int(round(2.15 + lit * 2.55))))
            tc.put(x, y, 1, tone)

    # 3. Foreground finger-like perspective surface roots fanning onto the grass
    front_roots = [
        (-1.42 * root_spread, 0.28, 0.36),
        (-0.82 * root_spread, 0.46, 0.32),
        (-0.18 * root_spread, 0.52, 0.28),
        (0.46 * root_spread, 0.46, 0.30),
        (1.30 * root_spread, 0.26, 0.34),
    ]
    for idx, (dx_f, dy_f, rw) in enumerate(front_roots):
        r0 = max(1.5, w_base * rw)
        sx = cx + w_base * dx_f * 0.22
        sy = foot_y - w_base * 0.55
        mx = cx + w_base * dx_f * 0.68
        my = foot_y + w_base * dy_f * 0.55
        ex = cx + w_base * dx_f * 1.12
        ey = foot_y + w_base * dy_f
        _paint_tube(tc, [(sx, sy), (mx, my), (ex, ey)], r0, 0.85,
                    shade_top_y=sh_y, furrow_seed=seed + 11 + idx, pale_birch=pale_birch)

    # 4. Main spreading bough limbs disappearing into canopy shadow
    for idx, (pts, r0, r1) in enumerate(limbs):
        _paint_tube(tc, pts, r0, r1, shade_top_y=sh_y + 4,
                    furrow_seed=seed + 31 + idx, pale_birch=pale_birch)


def _stamp_rosette(tc, cx, cy, r, tone, rng, cast_shadow=True, petal_count=6,
                   droop=0.18, flat=0.84, sparkle=False, leaf_scale=1.0):
    """Draw one crisp scalloped Stardew leaf-sprig rosette: 5-7 radiating
    rounded leaf lobes with bright upper-left tips, lush mid core, dark
    scalloped underside notches, and a crescent shadow cast onto behind leaves."""
    nL = len(tc.leaf) - 1
    # 1. Cast a soft crescent shadow underneath onto any pre-existing foliage behind
    if cast_shadow:
        srx, sry = r * 1.08, r * flat * 1.05
        for dy in range(-int(sry), int(sry) + 4):
            for dx in range(-int(srx), int(srx) + 3):
                if dy < -0.15 * sry and dx < 0.1 * srx:
                    continue
                if ((dx - 0.8) / max(srx, 1.0)) ** 2 + ((dy - 1.6) / max(sry, 1.0)) ** 2 <= 1.08:
                    tc.darken_leaf(cx + dx, cy + dy, drop=2 if dy > 0 else 1, floor=0)

    # 2. Build radiating leaf petals around the rosette center
    base_ang = rng.uniform(0.0, math.tau)
    petals = []
    for k in range(petal_count):
        ang = base_ang + k * math.tau / petal_count + rng.uniform(-0.24, 0.24)
        dist = r * rng.uniform(0.46, 0.68)
        px = cx + math.cos(ang) * dist
        py = cy + math.sin(ang) * dist * flat + (r * droop if math.sin(ang) > 0.1 else 0)
        pr = max(1.8, r * rng.uniform(0.44, 0.58) * leaf_scale)
        # Depth sort: top/back petals first, bottom/front petals last
        petals.append((py, px, pr, ang))
    # Central crown leaf uniting the rosette
    petals.append((cy + 0.2, cx - r * 0.08, r * 0.56 * leaf_scale, -2.3))
    petals.sort(key=lambda p: p[0])

    # Paint crisp scalloped leaf lobes with rich local shading (NO outer black ring)
    for py, px, pr, ang in petals:
        p_lit = -math.cos(ang) * 0.55 - math.sin(ang) * 0.72
        ri = int(math.ceil(pr)) + 1
        for dy in range(-ri, ri + 1):
            for dx in range(-ri, ri + 1):
                d2 = (dx / max(pr, 0.5)) ** 2 + (dy / max(pr * 0.88, 0.5)) ** 2
                if d2 > 1.0:
                    continue
                ix, iy = int(round(px + dx)), int(round(py + dy))
                if not tc.inside(ix, iy):
                    continue
                # Local light across each leaf lobe
                ll = -0.55 * (dx / max(pr, 0.5)) - 0.65 * (dy / max(pr, 0.5))
                if dy > pr * 0.36 or (d2 > 0.62 and ll < -0.25):
                    t = max(0, tone - 2 if (p_lit < -0.15 and dy > 0) else tone - 1)
                elif d2 > 0.68 and ll > 0.35 and p_lit > 0.1:
                    t = min(nL, tone + 1)
                elif ll > 0.28 and p_lit > -0.15:
                    t = min(nL, tone + (1 if tone >= 3 else 0))
                else:
                    t = max(1, tone - (1 if p_lit < -0.35 else 0))
                tc.put(ix, iy, 2, t)
        # Warm sunlit tip highlight on upper-left outer petals of bright clusters
        if sparkle and tone >= nL - 2 and p_lit > 0.22:
            tc.put(px - pr * 0.28, py - pr * 0.28, 2, nL)
            if rng.random() < 0.55:
                tc.put(px - pr * 0.28 + 1, py - pr * 0.28, 2, nL)


def _paint_bough_cluster(tc, bx, by, rx, ry, base_tone, rng, n_rosettes=7,
                         flat=0.84, sparkle=False, leaf_scale=1.0, solid_core=False):
    """One sculptural leafy bough crown composed of overlapping rosettes,
    automatically shading from dark underside to warm sunlit upper-left."""
    nL = len(tc.leaf) - 1
    # Optional cohesive shaded foliage cushion under flat/wide boughs (pines,
    # acacias) so outer rosettes never separate into floating dots.
    if solid_core:
        c_tone = max(1, base_tone - 1)
        for dy in range(-int(ry) - 1, int(ry) + 2):
            for dx in range(-int(rx) - 1, int(rx) + 2):
                th = math.atan2(dy, dx)
                sc = 1.0 + 0.12 * math.sin(5 * th + bx)
                if (dx / max(rx * 0.92 * sc, 1.0)) ** 2 + (dy / max(ry * 0.88 * sc, 1.0)) ** 2 <= 1.0:
                    t = max(0, c_tone - 1) if dy > ry * 0.25 else c_tone
                    tc.put(bx + dx, by + dy, 2, t)
    spots = []
    eff_r = rx * 0.36 + ry * 0.64 if flat < 0.7 else min(rx, ry)
    for i in range(n_rosettes):
        ang = i * 2.39996 + rng.uniform(-0.25, 0.25)
        rad = math.sqrt((i + 0.35) / n_rosettes)
        ox = math.cos(ang) * rx * rad * 0.88
        oy = math.sin(ang) * ry * rad * 0.88
        b_lit = -0.52 * (ox / max(rx, 1.0)) - 0.68 * (oy / max(ry, 1.0))
        t = int(round(base_tone + b_lit * 1.45))
        t = max(1, min(nL - 1, t))
        rr = max(3.6, eff_r * rng.uniform(0.38, 0.54))
        spots.append((oy, ox, rr, t))
    spots.sort(key=lambda s: (-s[3], -s[0]))
    for oy, ox, rr, t in spots:
        _stamp_rosette(tc, bx + ox, by + oy, rr, t, rng,
                       cast_shadow=(t >= 2), petal_count=6, flat=flat,
                       sparkle=(sparkle and t >= nL - 2), leaf_scale=leaf_scale)


# --- Stardew Palettes (rich forest shadows, lush vibrant mids, golden tips) ---

STARDEW_OAK_LEAF = ['#142812', '#204119', '#31601f', '#4a8526', '#72af30', '#a9d842', '#e0f174']
STARDEW_OAK_AUTUMN = ['#31180d', '#552a12', '#824418', '#b0641e', '#d48d2a', '#ebb842', '#fae07c']
STARDEW_OAK_BARK = ['#25160e', '#3e2618', '#5c3c27', '#7e583a', '#a37a55', '#c9a37a']
STARDEW_CHESTNUT_LEAF = ['#112512', '#1c3c19', '#2b5920', '#3f7b27', '#5e9e30', '#8dc442', '#cce374']
STARDEW_CHESTNUT_BARK = ['#281711', '#45281c', '#673d29', '#8a573c', '#ae7858', '#d09f7c']

STARDEW_SPRUCE_LEAF = ['#0f221e', '#17352d', '#224e3d', '#31694b', '#48885a', '#6dab6d', '#a2ce8a']
STARDEW_CEDAR_LEAF = ['#10251c', '#193b29', '#255536', '#357342', '#4f944e', '#76b662', '#b0d884']
STARDEW_SUGI_LEAF = ['#112419', '#1b3a24', '#28532f', '#3a703a', '#549147', '#7db55c', '#b4d880']
STARDEW_PINE_LEAF = ['#12271e', '#1c3f2e', '#285a3a', '#3a7844', '#569850', '#80b860', '#b8d880']
STARDEW_PINE_BARK = ['#341b13', '#562e1e', '#7c442a', '#a4613b', '#c68354', '#e0a978']

STARDEW_BIRCH_LEAF = ['#1e3517', '#305320', '#487727', '#679b31', '#91bd3f', '#bfdb5b', '#e6f08c']
STARDEW_BIRCH_BARK = ['#36322d', '#5c584f', '#8e8a7e', '#bebaa9', '#dedac8', '#f4f0e0']

STARDEW_BAOBAB_LEAF = ['#1d3417', '#2f5221', '#46742a', '#669736', '#8cb744', '#b8d45e', '#dfea8c']
STARDEW_BAOBAB_BARK = ['#33221a', '#50372a', '#70513e', '#926f57', '#b39075', '#cfaea0']

STARDEW_ACACIA_LEAF = ['#1d2f12', '#2f491a', '#466822', '#658a2c', '#8aad3a', '#b6cc54', '#dee784']
STARDEW_ACACIA_BARK = ['#2d2119', '#49372a', '#68503e', '#896c54', '#ab8d71', '#cab091']
STARDEW_SAHEL_LEAF = ['#1f2d18', '#334824', '#4a6631', '#678440', '#88a354', '#aec270', '#d6e098']

STARDEW_PALM_LEAF = ['#0f2814', '#18401e', '#245d26', '#367d2e', '#529e38', '#7ec046', '#bce06e']
STARDEW_DATE_LEAF = ['#13281e', '#1e3e2f', '#2d583f', '#427650', '#5e9662', '#86b67a', '#bad69c']
STARDEW_PALM_BARK = ['#2e1e14', '#4c3321', '#6c4b31', '#8e6744', '#b2885c', '#d2ac7c']

STARDEW_SHEA_LEAF = ['#172e12', '#25471a', '#386722', '#528a2c', '#74ab38', '#a2c84e', '#d2e27c']
STARDEW_MANGO_LEAF = ['#0f2813', '#18401c', '#245e23', '#36802a', '#55a232', '#86c440', '#cde670']
STARDEW_CANDELABRA_LEAF = ['#182d20', '#264631', '#386442', '#4e8454', '#6da466', '#94c27c', '#c2de9c']
STARDEW_ENSET_LEAF = ['#112814', '#1b411e', '#295e26', '#3d802e', '#5aa238', '#86c44a', '#c0e274']


def stardew_oak(seed=1, autumn=False, size=(112, 104)):
    """Stately Stardew Valley / Haunted Chocolatier oak with fluted trunk,
    sweeping finger-roots, dark shadowed interior crotch with peeking limbs,
    and broad multi-tiered scalloped leaf-rosette boughs."""
    W, H = size
    rng = random.Random(seed * 97 + 13)
    leaf = STARDEW_OAK_AUTUMN if autumn else STARDEW_OAK_LEAF
    tc = _TreeCanvas(W, H, leaf, STARDEW_OAK_BARK)
    cx = W // 2 + rng.randint(-1, 1)
    foot_y = H - 8
    trunk_h = int(H * 0.34)
    top_y = foot_y - trunk_h

    # 1. Deep dark under-canopy shadow cavities behind the trunk fork
    back_boughs = [
        (cx - 27, top_y - 3, 17, 12, 1),
        (cx + 28, top_y - 2, 18, 12, 1),
        (cx - 11, top_y - 12, 20, 14, 1),
        (cx + 13, top_y - 11, 20, 14, 1),
        (cx, top_y - 26, 26, 17, 2),
    ]
    for bx, by, rx, ry, bt in back_boughs:
        _paint_bough_cluster(tc, bx + rng.uniform(-1.5, 1.5), by + rng.uniform(-1.2, 1.2),
                             rx, ry, bt, rng, n_rosettes=7, flat=0.82, sparkle=False)

    # 2. Sculptural hourglass trunk, sweeping perspective finger-roots, and
    #    gnarled limbs reaching up into the shadowed inner crown
    limbs = [
        ([(cx - 3, top_y + 4), (cx - 14, top_y - 6), (cx - 26, top_y - 12)], 3.9, 1.4),
        ([(cx + 3, top_y + 3), (cx + 15, top_y - 6), (cx + 26, top_y - 11)], 3.7, 1.3),
        ([(cx - 1, top_y + 2), (cx - 6, top_y - 15), (cx - 12, top_y - 25)], 3.5, 1.2),
        ([(cx + 2, top_y + 2), (cx + 8, top_y - 16), (cx + 15, top_y - 25)], 3.3, 1.2),
    ]
    _sculpt_broadleaf_trunk(tc, cx, foot_y, trunk_h, w_base=11.4, w_waist=6.6,
                            limbs=limbs, root_spread=1.38, seed=seed,
                            shadow_y=top_y + 12)

    # 3. Broad, distinct sculptural leaf-rosette bough crowns with deep crevices
    boughs = [
        (cx + 31, top_y - 14, 16, 13, 2, 8, False),   # shaded right flank
        (cx + 21, top_y - 30, 17, 13, 3, 8, False),   # upper-right shoulder
        (cx - 31, top_y - 12, 16, 12, 3, 8, False),   # lower-left overhang
        (cx + 12, top_y - 12, 17, 12, 3, 8, False),   # front-right bough
        (cx - 15, top_y - 15, 17, 13, 4, 9, True),    # front-left lush bough
        (cx - 28, top_y - 27, 17, 13, 4, 9, True),    # sunlit mid-left crown
        (cx + 7,  top_y - 39, 17, 12, 4, 8, True),    # upper-right crown
        (cx - 9,  top_y - 40, 19, 14, 5, 10, True),   # sunlit apex crown
    ]
    for bx, by, rx, ry, bt, nr, spk in boughs:
        _paint_bough_cluster(tc, bx + rng.uniform(-1.5, 1.5), by + rng.uniform(-1.2, 1.2),
                             rx, ry, bt, rng, n_rosettes=nr, flat=0.84, sparkle=spk)
    return tc.to_image()


def _paint_needle_fan(tc, bx, by, reach_x, drop_y, base_tone, rng, fingers=5, drape=1.0):
    """One feathered drooping conifer bough spray built from overlapping hanging
    needle fingers — organic ragged Stardew silhouette with zero triangle look."""
    nL = len(tc.leaf) - 1
    # Cast dark evergreen shadow onto any lower tier directly underneath
    sx0, sx1 = int(min(bx, bx + reach_x) - 3), int(max(bx, bx + reach_x) + 3)
    for px in range(sx0, sx1 + 1):
        u = (px - bx) / (reach_x or 1.0)
        if not (-0.1 <= u <= 1.15):
            continue
        sy = by + drop_y * max(0.0, u) + 3
        for dy in range(0, 5):
            tc.darken_leaf(px, sy + dy, drop=2 if dy < 3 else 1, floor=0)

    # Paint a sweeping bough backbone plus irregular hanging feathery fingerlets
    for fi in range(fingers):
        s = (fi + 0.35) / fingers
        # Slight upward flick at very outer tip for real spruce grace
        lift = -1.6 * max(0.0, s - 0.72) / 0.28 if drape < 1.2 else 0.0
        fx = bx + reach_x * s + rng.uniform(-0.8, 0.8)
        fy = by + drop_y * (s ** 1.15) + lift + rng.uniform(-0.6, 0.6)
        flen = (4.0 + (1.0 - abs(s - 0.45)) * 4.5) * drape * rng.uniform(0.82, 1.18)
        fw = 2.0 + (1.0 - s * 0.45) * 1.4
        # Each hanging needle finger tapers to a crisp dark-shadowed ragged point
        for dy in range(-2, int(flen) + 2):
            v = (dy + 2) / max(1.0, flen + 3)
            hw = fw * math.sin(min(1.0, v) * math.pi * 0.88) * (1.0 - 0.38 * v)
            # Gentle sway along bough direction
            sway = (1 if reach_x >= 0 else -1) * (dy * 0.14)
            for dx in range(-int(math.ceil(hw)) - 1, int(math.ceil(hw)) + 2):
                if abs(dx) > hw + 0.15:
                    continue
                ix, iy = int(round(fx + sway + dx)), int(round(fy + dy))
                if not tc.inside(ix, iy):
                    continue
                if dy >= flen - 1.2:
                    t = max(0, base_tone - 2)
                elif dy > flen * 0.55 or dx > hw * 0.45:
                    t = max(1, base_tone - 1)
                elif dy <= 0 and dx <= 0 and base_tone >= 3:
                    t = min(nL, base_tone + 1)
                else:
                    t = base_tone
                tc.put(ix, iy, 2, t)
        # Warm sunlit needle sparkle on upper-left crest of front/left sprays
        if base_tone >= 4 and rng.random() < 0.65:
            tc.put(fx - 1, fy - 1, 2, nL)


def stardew_spruce(seed=2, size=(76, 124), tall=False):
    """Organic feathered Stardew boreal spruce (Picea abies): ragged cascading
    drooping evergreen bough sprays with deep blue-pine shadow pockets between
    whorls and a naturally feathered narrow spire tip."""
    W, H = size
    rng = random.Random(seed * 73 + 5)
    tc = _TreeCanvas(W, H, STARDEW_SPRUCE_LEAF, STARDEW_OAK_BARK)
    cx = W / 2 + rng.uniform(-0.8, 0.8)
    foot_y = H - 6
    top_y = 6

    _sculpt_broadleaf_trunk(tc, cx, foot_y, trunk_h=28, w_base=6.6, w_waist=4.0,
                            limbs=[], root_spread=1.22, seed=seed, shadow_y=foot_y - 12)

    # 11 irregular overlapping whorls from wide ragged lower skirt to feathered spire
    tiers = 11
    skirt_bot = foot_y - 17
    for ti in range(tiers):
        f = ti / max(1, tiers - 1)  # 0 = widest bottom skirt, 1 = apex
        ty = skirt_bot - f * (skirt_bot - (top_y + 10))
        # Alternate bolder sweeping boughs and shorter tucked tiers for natural silhouette break
        step_var = 1.16 if (ti % 2 == 0) else 0.86
        max_w = (W * 0.41) * ((1.0 - f * 0.90) ** 1.08) * step_var + 2.5
        l_reach = -max_w * rng.uniform(0.88, 1.12)
        r_reach = max_w * rng.uniform(0.86, 1.10)
        drop_l = 4.6 + (1.0 - f) * 7.2 + rng.uniform(-1.0, 1.2)
        drop_r = 4.6 + (1.0 - f) * 7.2 + rng.uniform(-1.0, 1.2)
        drape = 0.86 + (1.0 - f) * 0.44
        fg = max(3, int(round(3 + (1.0 - f) * 4)))

        _paint_needle_fan(tc, cx + 1, ty, r_reach, drop_r, max(1, min(4, int(round(2.0 + f * 0.9)))), rng, fingers=fg, drape=drape)
        _paint_needle_fan(tc, cx - 1, ty - 0.5, l_reach, drop_l, max(3, min(5, int(round(3.8 + f * 1.1)))), rng, fingers=fg, drape=drape)
        if f < 0.88:
            _paint_needle_fan(tc, cx + 2, ty + 1.8, r_reach * 0.56, drop_r * 0.95, max(1, min(4, int(round(2.5 + f * 0.9)))), rng, fingers=max(2, fg - 1), drape=drape * 1.05)
            _paint_needle_fan(tc, cx - 2, ty + 1.2, l_reach * 0.58, drop_l * 0.92, max(3, min(5, int(round(4.1 + f * 0.9)))), rng, fingers=max(2, fg - 1), drape=drape * 1.05)

    # Feathered spire crown seamlessly blended into top whorls (no neck pinch!)
    for dy in range(0, 14):
        hw = 0.6 + (dy ** 1.02) * 0.44 + 0.6 * math.sin(dy * 1.7)
        for dx in range(-int(math.ceil(hw)), int(math.ceil(hw)) + 1):
            if abs(dx) <= hw:
                t = 5 if dx < -0.4 else (4 if dx <= 0.5 else (2 if dx < hw - 0.4 else 1))
                tc.put(cx + dx, top_y + dy, 2, t)
    tc.put(cx, top_y, 2, 6)
    tc.put(cx - 1, top_y + 2, 2, 6)
    return tc.to_image()


def stardew_red_cedar(seed=3, size=(104, 159)):
    """Monumental Pacific Northwest Western Red Cedar (Thuja plicata): tall
    fluted buttressed cinnamon-bark trunk with sweeping J-hooked weeping
    emerald bough drapery and deep forest-shadow interiors."""
    W, H = size
    rng = random.Random(seed * 61 + 11)
    tc = _TreeCanvas(W, H, STARDEW_CEDAR_LEAF, STARDEW_PINE_BARK)
    cx = W / 2 + rng.uniform(-1.0, 1.0)
    foot_y = H - 7
    top_y = 7

    # Tall deeply buttressed flared red-cedar trunk visible cleanly beneath lowest drapery
    _sculpt_broadleaf_trunk(tc, cx, foot_y, trunk_h=44, w_base=11.0, w_waist=6.2,
                            limbs=[], root_spread=1.35, seed=seed, shadow_y=foot_y - 18)

    tiers = 14
    skirt_bot = foot_y - 24
    for ti in range(tiers):
        f = ti / max(1, tiers - 1)
        ty = skirt_bot - f * (skirt_bot - (top_y + 12))
        max_w = (W * 0.42) * ((1.0 - f * 0.90) ** 1.05) + 3.0
        l_reach = -max_w * rng.uniform(0.86, 1.10)
        r_reach = max_w * rng.uniform(0.84, 1.08)
        drop_l = 6.0 + (1.0 - f) * 9.5 + rng.uniform(-1.2, 1.4)
        drop_r = 6.0 + (1.0 - f) * 9.5 + rng.uniform(-1.2, 1.4)
        drape = 1.05 + (1.0 - f) * 0.52  # long weeping cedar curtain fingers!
        fg = max(3, int(round(3 + (1.0 - f) * 5)))

        _paint_needle_fan(tc, cx + 1, ty, r_reach, drop_r, max(1, min(4, int(round(2.1 + f * 0.9)))), rng, fingers=fg, drape=drape)
        _paint_needle_fan(tc, cx - 1, ty - 0.5, l_reach, drop_l, max(3, min(5, int(round(3.9 + f * 1.1)))), rng, fingers=fg, drape=drape)
        if f < 0.90:
            _paint_needle_fan(tc, cx + 2, ty + 2.0, r_reach * 0.58, drop_r * 1.02, max(2, min(4, int(round(2.8 + f * 0.9)))), rng, fingers=max(2, fg - 1), drape=drape * 1.06)
            _paint_needle_fan(tc, cx - 2, ty + 1.5, l_reach * 0.60, drop_l * 0.98, max(3, min(5, int(round(4.2 + f * 0.9)))), rng, fingers=max(2, fg - 1), drape=drape * 1.06)

    for dy in range(0, 16):
        hw = 0.7 + (dy ** 1.02) * 0.46 + 0.6 * math.sin(dy * 1.6)
        for dx in range(-int(math.ceil(hw)), int(math.ceil(hw)) + 1):
            if abs(dx) <= hw:
                t = 5 if dx < -0.4 else (4 if dx <= 0.5 else (2 if dx < hw - 0.4 else 1))
                tc.put(cx + dx, top_y + dy, 2, t)
    tc.put(cx, top_y, 2, 6)
    tc.put(cx - 1, top_y + 2, 2, 6)
    return tc.to_image()


def stardew_sugi(seed=4, size=(68, 143)):
    """Stately Japanese Temple Sugi (Cryptomeria japonica): straight cinnamon-red
    cedar bole rising into a slender, sculpted cloud-tufted emerald spire built
    from layered needle-rosette clusters with deep shadowy tier crevices."""
    W, H = size
    rng = random.Random(seed * 79 + 17)
    tc = _TreeCanvas(W, H, STARDEW_SUGI_LEAF, STARDEW_PINE_BARK)
    cx = W / 2 + rng.uniform(-0.8, 0.8)
    foot_y = H - 7
    top_y = 8

    # Tall straight temple-cedar reddish trunk visible cleanly along lower 32%
    _sculpt_broadleaf_trunk(tc, cx, foot_y, trunk_h=52, w_base=7.2, w_waist=4.2,
                            limbs=[], root_spread=1.22, seed=seed, shadow_y=foot_y - 34)

    # Layered cloud-tufted sugi spire (irregular rounded cedar needle puffs, NOT a corn cob!)
    crown_bot = foot_y - 38
    levels = 11
    for li in range(levels):
        f = li / max(1, levels - 1)  # 0 = lower widest boughs, 1 = spire top
        ly = crown_bot - f * (crown_bot - (top_y + 7))
        env = math.sin(min(1.0, (1.0 - f) * 1.08) * math.pi * 0.5) ** 0.75
        half_w = (W * 0.34) * env * (0.90 + 0.18 * math.sin(li * 2.1 + seed))
        ry = 4.8 + (1.0 - f) * 2.4

        # Cast shadow crevice under each tuft tier
        if li > 0:
            for dx in range(-int(half_w + 4), int(half_w + 5)):
                for dy in range(1, 5):
                    tc.darken_leaf(cx + dx, ly + ry * 0.7 + dy, drop=2, floor=0)

        # Back dark core puff so crown never splits apart
        _paint_bough_cluster(tc, cx, ly, max(5.0, half_w * 0.92), ry, 1, rng,
                             n_rosettes=5, flat=0.72, sparkle=False, leaf_scale=0.82, solid_core=True)

        if f < 0.86:
            # Right shaded cloud tuft, left sunlit tuft, then front overlapping boss
            rx_side = max(5.5, half_w * 0.56)
            _paint_bough_cluster(tc, cx + half_w * 0.58 + rng.uniform(-1.5, 1.5), ly + rng.uniform(-1.0, 1.2),
                                 rx_side, ry * 0.92, max(2, min(4, int(round(2.2 + f * 0.9)))), rng,
                                 n_rosettes=5, flat=0.76, sparkle=False, leaf_scale=0.84, solid_core=True)
            _paint_bough_cluster(tc, cx - half_w * 0.58 + rng.uniform(-1.5, 1.5), ly + rng.uniform(-1.2, 1.0),
                                 rx_side * 1.05, ry * 0.95, max(3, min(5, int(round(3.8 + f * 1.1)))), rng,
                                 n_rosettes=6, flat=0.76, sparkle=(f > 0.25), leaf_scale=0.85, solid_core=True)
            _paint_bough_cluster(tc, cx + rng.uniform(-2.5, 1.5), ly + 1.5,
                                 max(6.0, half_w * 0.58), ry * 0.88, max(3, min(5, int(round(3.3 + f * 1.0)))), rng,
                                 n_rosettes=5, flat=0.78, sparkle=(f > 0.35), leaf_scale=0.84, solid_core=True)
        else:
            # Feathered rounded temple-cedar apex tuft
            _paint_bough_cluster(tc, cx, ly - 1, max(4.5, half_w * 0.85), ry * 1.05, 5, rng,
                                 n_rosettes=5, flat=0.85, sparkle=True, leaf_scale=0.80, solid_core=True)
    return tc.to_image()


def stardew_spreading_pine(seed=1, size=(112, 120)):
    """Graceful gnarled Scots/Japanese-style spreading pine: sinuous flaking
    cinnamon-bark trunk on flared roots, twisting asymmetric limbs, and lush
    cohesive painterly pine-needle cloud-pads."""
    W, H = size
    rng = random.Random(seed * 59 + 7)
    tc = _TreeCanvas(W, H, STARDEW_PINE_LEAF, STARDEW_PINE_BARK)
    cx = W / 2 + rng.uniform(-1.5, 1.5)
    foot_y = H - 8

    # Sweeping perspective roots gripping the ground
    for dx_f, dy_f, rw in [(-1.35, 0.28, 3.4), (-0.55, 0.46, 2.8), (0.55, 0.44, 2.8), (1.3, 0.25, 3.2)]:
        _paint_tube(tc, [(cx + dx_f * 2.5, foot_y - 9), (cx + dx_f * 9, foot_y + dy_f * 5), (cx + dx_f * 15, foot_y + dy_f * 9)],
                    rw, 0.9, furrow_seed=seed + int(dx_f * 10))
    trunk_pts = [
        (cx, foot_y - 2),
        (cx - 2.5, foot_y - 22),
        (cx + 3.5, foot_y - 46),
        (cx - 2.0, foot_y - 70),
        (cx + 1.5, foot_y - 88),
    ]
    _paint_tube(tc, trunk_pts, 6.6, 2.8, shade_top_y=foot_y - 68, furrow_seed=seed + 1)

    arms = [
        ([(cx + 1, foot_y - 46), (cx - 16, foot_y - 52), (cx - 33, foot_y - 57)], 3.6, 1.4),
        ([(cx + 2, foot_y - 53), (cx + 19, foot_y - 57), (cx + 35, foot_y - 62)], 3.4, 1.3),
        ([(cx - 1, foot_y - 67), (cx - 18, foot_y - 76), (cx - 30, foot_y - 82)], 3.0, 1.2),
        ([(cx + 1, foot_y - 73), (cx + 17, foot_y - 80), (cx + 29, foot_y - 85)], 2.8, 1.2),
        ([(cx + 1, foot_y - 84), (cx - 4, foot_y - 94)], 2.4, 1.1),
    ]
    for i, (pts, r0, r1) in enumerate(arms):
        _paint_tube(tc, pts, r0, r1, shade_top_y=foot_y - 54, furrow_seed=seed + 20 + i)

    # Cohesive, lush layered pine-needle cloud-pads (solid_core=True -> ZERO floating dots!)
    pads = [
        (cx + 31, foot_y - 63, 20, 9.5,  2, 10, False),
        (cx - 31, foot_y - 58, 21, 9.5,  3, 10, False),
        (cx + 13, foot_y - 67, 18, 9.0,  3, 9,  False),
        (cx + 24, foot_y - 85, 21, 10.0, 3, 11, False),
        (cx - 25, foot_y - 83, 22, 10.5, 4, 11, True),
        (cx - 4,  foot_y - 77, 20, 9.5,  4, 10, True),
        (cx - 1,  foot_y - 96, 24, 11.0, 5, 12, True),
    ]
    for px, py, rx, ry, bt, nr, spk in pads:
        _paint_bough_cluster(tc, px + rng.uniform(-1.2, 1.2), py + rng.uniform(-0.8, 0.8),
                             rx, ry, bt, rng, n_rosettes=nr, flat=0.56, sparkle=spk,
                             leaf_scale=0.92, solid_core=True)
    return tc.to_image()


def stardew_birch(seed=1, size=(64, 88)):
    """Delicate airy papery-white silver birch with gently curved slender bole,
    horizontal charcoal lenticels, arching fine twigs, and shimmering golden-lime
    leaf-cluster sprays with sky breathing between them."""
    W, H = size
    rng = random.Random(seed * 41 + 9)
    tc = _TreeCanvas(W, H, STARDEW_BIRCH_LEAF, STARDEW_BIRCH_BARK)
    cx = W / 2 + rng.uniform(-1.5, 1.5)
    foot_y = H - 6

    for bx, by, rx, ry in [(cx + 11, 44, 10, 8), (cx - 12, 42, 10, 8), (cx + 2, 30, 12, 9)]:
        _paint_bough_cluster(tc, bx, by, rx, ry, 2, rng, n_rosettes=6, flat=0.88, sparkle=False, leaf_scale=0.82)

    limbs = [
        ([(cx - 1, foot_y - 26), (cx - 10, foot_y - 42), (cx - 16, foot_y - 52)], 1.6, 0.7),
        ([(cx + 1, foot_y - 32), (cx + 11, foot_y - 46), (cx + 17, foot_y - 56)], 1.5, 0.7),
        ([(cx, foot_y - 44), (cx - 7, foot_y - 58), (cx - 11, foot_y - 68)], 1.3, 0.6),
        ([(cx + 1, foot_y - 48), (cx + 8, foot_y - 60), (cx + 11, foot_y - 69)], 1.2, 0.6),
    ]
    _sculpt_broadleaf_trunk(tc, cx, foot_y, trunk_h=48, w_base=4.4, w_waist=2.3,
                            limbs=limbs, root_spread=1.05, seed=seed,
                            pale_birch=True, shadow_y=foot_y - 42)

    sprays = [
        (cx + 14, 48, 9.5, 8, 3, 6, False),
        (cx - 14, 47, 10,  8, 4, 6, True),
        (cx + 12, 33, 10,  9, 4, 7, True),
        (cx - 11, 31, 11,  9, 5, 7, True),
        (cx + 1,  19, 12,  9, 5, 8, True),
        (cx - 1,  39, 10,  8, 4, 7, True),
    ]
    for bx, by, rx, ry, bt, nr, spk in sprays[:3]:
        _paint_bough_cluster(tc, bx + rng.uniform(-1, 1), by + rng.uniform(-1, 1),
                             rx, ry, bt, rng, n_rosettes=nr, flat=0.90, sparkle=spk, leaf_scale=0.80)
    # Peeking silvery-white V-fork twigs catching the light inside the airy crown
    _paint_tube(tc, [(cx, foot_y - 36), (cx - 6, foot_y - 47)], 1.2, 0.65, furrow_seed=seed + 5, pale_birch=True)
    _paint_tube(tc, [(cx + 1, foot_y - 38), (cx + 7, foot_y - 49)], 1.1, 0.65, furrow_seed=seed + 9, pale_birch=True)
    for bx, by, rx, ry, bt, nr, spk in sprays[3:]:
        _paint_bough_cluster(tc, bx + rng.uniform(-1, 1), by + rng.uniform(-1, 1),
                             rx, ry, bt, rng, n_rosettes=nr, flat=0.90, sparkle=spk, leaf_scale=0.80)
    return tc.to_image()


def stardew_baobab(seed=1, size=(96, 96)):
    """Monumental African Baobab (Adansonia digitata): massive sculpted swollen
    bottle trunk in warm reddish-taupe elephant bark, fluted sweeping buttress
    roots, gnarled twisting 'upside-down root' upper limbs, hanging fruit pods,
    and sunlit layered palmate leaf-rosette crowns."""
    W, H = size
    rng = random.Random(seed * 67 + 11)
    tc = _TreeCanvas(W, H, STARDEW_BAOBAB_LEAF, STARDEW_BAOBAB_BARK)
    cx = W // 2
    foot_y = H - 8

    for bx, by, rx, ry in [(cx - 20, 26, 14, 7), (cx + 22, 26, 14, 7), (cx, 20, 19, 8)]:
        _paint_bough_cluster(tc, bx, by, rx, ry, 1, rng, n_rosettes=6, flat=0.55,
                             sparkle=False, leaf_scale=0.88, solid_core=True)

    for dx_f in (-1.15, 1.15):
        _paint_tube(tc, [(cx + dx_f * 8, foot_y - 12), (cx + dx_f * 16, foot_y - 3), (cx + dx_f * 23, foot_y + 1)],
                    4.2, 1.2, shade_top_y=48, furrow_seed=seed + 3)

    # Smooth monumental bottle bole with natural elephant-hide wrinkles & crown shadow
    for y in range(40, foot_y + 2):
        t = (y - 40) / max(1.0, foot_y - 40)
        bx = cx + 1.1 * math.sin(t * math.pi)
        hw = 9.5 + 6.4 * math.sin(t * math.pi * 0.86) + 5.2 * max(0.0, (t - 0.68) / 0.32) ** 1.55
        for x in range(int(bx - hw - 1), int(bx + hw + 2)):
            if not tc.inside(x, y):
                continue
            u = (x - bx) / max(hw, 1.0)
            if abs(u) > 1.0:
                continue
            nz = math.sqrt(max(0.0, 1.0 - u * u))
            lit = -0.76 * u + 0.38 * nz
            if y < 55:
                lit -= (55 - y) / 15.0 * 0.88
            # Gentle vertical root flutes rising only along the lower buttress half
            flute = math.sin(u * 6.8 + 0.5 + math.sin(y * 0.11 + seed) * 0.6) * (0.08 + 0.28 * max(0.0, (t - 0.52) / 0.48))
            # Organic staggered bark folds & dappled elephant-hide texture (no horizontal stripe!)
            wrinkle = math.sin(y * 0.48 + math.sin(x * 0.35 + seed) * 2.1)
            fold = -0.18 if (wrinkle < -0.78 and abs(u) < 0.78) else (0.10 if (wrinkle > 0.82 and u < 0.1) else 0.0)
            lit += flute + fold
            if t > 0.88:
                lit -= (t - 0.88) * 1.5
            if abs(u) > 0.88:
                tone = 0 if u > 0 else (1 if lit < 0.1 else 2)
            else:
                tone = max(0, min(5, int(round(2.05 + lit * 2.35))))
            tc.put(x, y, 1, tone)

    for idx, (dx_f, dy_f, r0) in enumerate([
        (-1.35, 0.22, 4.4), (-0.72, 0.42, 3.8), (0.08, 0.46, 3.4), (0.78, 0.40, 3.8), (1.32, 0.20, 4.2)
    ]):
        _paint_tube(tc, [(cx + dx_f * 7, foot_y - 11), (cx + dx_f * 14, foot_y + dy_f * 6), (cx + dx_f * 20, foot_y + dy_f * 10)],
                    r0, 1.1, shade_top_y=48, furrow_seed=seed + 15 + idx)

    limbs = [
        ([(cx - 8, 46), (cx - 21, 38), (cx - 33, 33), (cx - 39, 29)], 4.6, 1.2),
        ([(cx - 20, 38), (cx - 27, 29), (cx - 30, 22)], 2.8, 1.0),
        ([(cx - 4, 44), (cx - 11, 31), (cx - 16, 19)], 4.0, 1.1),
        ([(cx + 1, 43), (cx + 2, 29), (cx - 2, 17)], 3.8, 1.1),
        ([(cx + 6, 44), (cx + 15, 32), (cx + 23, 21)], 3.8, 1.1),
        ([(cx + 9, 46), (cx + 22, 38), (cx + 34, 33), (cx + 39, 29)], 4.4, 1.2),
        ([(cx + 22, 38), (cx + 28, 29), (cx + 32, 23)], 2.6, 1.0),
    ]
    for i, (pts, r0, r1) in enumerate(limbs):
        _paint_tube(tc, pts, r0, r1, shade_top_y=38, furrow_seed=seed + 30 + i)

    for fx, fy in ((cx - 23, 41), (cx + 21, 41), (cx - 8, 36)):
        for dy in range(-4, 0):
            tc.put(fx, fy + dy, 1, 1)
        for dy in range(0, 5):
            for dx in (-1, 0, 1):
                if abs(dx) == 1 and dy in (0, 4):
                    continue
                tc.put(fx + dx, fy + dy, 1, 4 if (dx < 0 and dy < 3) else (3 if dx == 0 else 1))

    boughs = [
        (cx + 34, 27, 14, 7.5, 2, 8, False),
        (cx + 24, 19, 15, 7.5, 3, 8, False),
        (cx - 34, 28, 14, 7.5, 3, 8, False),
        (cx + 10, 23, 15, 7.5, 3, 8, False),
        (cx - 24, 20, 16, 7.5, 4, 9, True),
        (cx - 12, 14, 17, 7.5, 5, 9, True),
        (cx + 6,  14, 16, 7.5, 4, 9, True),
        (cx - 2,  22, 16, 7.5, 4, 9, True),
    ]
    for bx, by, rx, ry, bt, nr, spk in boughs:
        _paint_bough_cluster(tc, bx + rng.uniform(-1, 1), by + rng.uniform(-0.8, 0.8),
                             rx, ry, bt, rng, n_rosettes=nr, flat=0.58, sparkle=spk,
                             leaf_scale=0.88, solid_core=True)
    return tc.to_image()


def stardew_acacia(seed=1, size=(112, 108)):
    """Iconic African savanna umbrella thorn (Vachellia tortilis): gracefully
    crooked dark-taupe trunk splitting into wide sculptural V-limbs carrying
    lush, cohesive, flat-topped multi-tiered golden-olive umbrella canopies."""
    W, H = size
    rng = random.Random(seed * 83 + 3)
    tc = _TreeCanvas(W, H, STARDEW_ACACIA_LEAF, STARDEW_ACACIA_BARK)
    cx = W / 2 + rng.uniform(-1.5, 1.5)
    foot_y = H - 8

    # 1. Rear cohesive flat umbrella shadow pads behind upper limbs
    for bx, by, rx, ry in [(cx - 27, 37, 20, 7.5), (cx + 29, 36, 20, 7.5), (cx + 2, 27, 24, 7.5)]:
        _paint_bough_cluster(tc, bx, by, rx, ry, 1, rng, n_rosettes=9, flat=0.44,
                             sparkle=False, leaf_scale=0.84, solid_core=True)

    # 2. Gracefully leaning gnarled acacia trunk on flared roots splitting wide
    fork_x, fork_y = cx + 2, foot_y - 36
    for dx_f, dy_f, rw in [(-1.35, 0.25, 2.9), (-0.55, 0.44, 2.5), (0.55, 0.42, 2.5), (1.3, 0.24, 2.8)]:
        _paint_tube(tc, [(cx + dx_f * 2, foot_y - 7), (cx + dx_f * 8, foot_y + dy_f * 4), (cx + dx_f * 14, foot_y + dy_f * 8)],
                    rw, 0.85, furrow_seed=seed + int(dx_f * 10))
    _paint_tube(tc, [(cx - 1, foot_y - 1), (cx - 2, foot_y - 18), (fork_x, fork_y)],
                5.0, 3.3, shade_top_y=fork_y + 10, furrow_seed=seed + 1)

    limbs = [
        ([(fork_x, fork_y), (cx - 17, fork_y - 14), (cx - 36, 37)], 2.9, 1.2),
        ([(cx - 17, fork_y - 14), (cx - 24, 26)], 2.1, 1.0),
        ([(fork_x, fork_y), (cx + 19, fork_y - 15), (cx + 38, 36)], 2.9, 1.2),
        ([(cx + 19, fork_y - 15), (cx + 25, 25)], 2.1, 1.0),
        ([(fork_x, fork_y), (cx - 3, fork_y - 18), (cx - 7, 23)], 2.5, 1.0),
        ([(fork_x, fork_y), (cx + 8, fork_y - 19), (cx + 12, 22)], 2.3, 1.0),
    ]
    for i, (pts, r0, r1) in enumerate(limbs):
        _paint_tube(tc, pts, r0, r1, shade_top_y=fork_y - 2, furrow_seed=seed + 20 + i)

    # 3. Wide, crisp, flat-topped African savanna umbrella tables (Vachellia tortilis)
    tables = [
        (cx + 34, 34, 21, 6.8, 2, 10, False),
        (cx - 34, 34, 22, 6.8, 3, 10, True),
        (cx + 21, 24, 23, 6.8, 4, 11, True),
        (cx - 21, 24, 24, 7.0, 5, 11, True),
        (cx + 1,  18, 27, 7.0, 5, 12, True),
        (cx + 3,  31, 21, 6.5, 3, 9,  False),
    ]
    for bx, by, rx, ry, bt, nr, spk in tables:
        _paint_bough_cluster(tc, bx + rng.uniform(-1.0, 1.0), by + rng.uniform(-0.5, 0.5),
                             rx, ry, bt, rng, n_rosettes=nr, flat=0.38, sparkle=spk,
                             leaf_scale=0.82, solid_core=True)
    return tc.to_image()


def stardew_sahel_thorn(seed=1, size=(88, 80)):
    """Wind-sculpted Sahelian thorn tree (Acacia senegal / Balanites): low
    crooked multi-forked dark trunk on gnarled roots beneath airy flat-topped
    olive-sage foliage cloud-pads."""
    W, H = size
    rng = random.Random(seed * 47 + 7)
    tc = _TreeCanvas(W, H, STARDEW_SAHEL_LEAF, STARDEW_ACACIA_BARK)
    cx = W / 2 + rng.uniform(-1.5, 1.5)
    foot_y = H - 7
    fork_x, fork_y = cx - 2, foot_y - 20

    for bx, by, rx, ry in [(cx - 19, 30, 15, 6.5), (cx + 20, 29, 15, 6.5), (cx + 1, 21, 18, 6.5)]:
        _paint_bough_cluster(tc, bx, by, rx, ry, 1, rng, n_rosettes=7, flat=0.44,
                             sparkle=False, leaf_scale=0.80, solid_core=True)

    for dx_f, dy_f, rw in [(-1.3, 0.25, 2.4), (-0.45, 0.44, 2.0), (0.55, 0.40, 2.0), (1.25, 0.22, 2.3)]:
        _paint_tube(tc, [(cx + dx_f * 2, foot_y - 5), (cx + dx_f * 7, foot_y + dy_f * 4), (cx + dx_f * 12, foot_y + dy_f * 7)],
                    rw, 0.8, furrow_seed=seed + int(dx_f * 10))
    _paint_tube(tc, [(cx, foot_y - 1), (cx - 2, foot_y - 11), (fork_x, fork_y)],
                4.3, 2.8, shade_top_y=fork_y + 8, furrow_seed=seed + 1)

    limbs = [
        ([(fork_x, fork_y), (cx - 14, fork_y - 11), (cx - 26, 30)], 2.5, 1.0),
        ([(fork_x, fork_y), (cx + 13, fork_y - 12), (cx + 26, 29)], 2.4, 1.0),
        ([(fork_x, fork_y), (cx - 1, fork_y - 15), (cx - 5, 21)], 2.2, 0.9),
        ([(cx + 13, fork_y - 12), (cx + 16, 22)], 1.8, 0.9),
    ]
    for i, (pts, r0, r1) in enumerate(limbs):
        _paint_tube(tc, pts, r0, r1, shade_top_y=fork_y - 2, furrow_seed=seed + 15 + i)

    pads = [
        (cx + 23, 29, 15, 6.5, 2, 8, False),
        (cx - 23, 30, 16, 6.5, 3, 8, True),
        (cx + 13, 21, 16, 6.5, 4, 9, True),
        (cx - 13, 20, 17, 6.8, 5, 9, True),
        (cx + 1,  15, 19, 6.5, 5, 9, True),
    ]
    for bx, by, rx, ry, bt, nr, spk in pads:
        _paint_bough_cluster(tc, bx + rng.uniform(-1, 1), by + rng.uniform(-0.5, 0.5),
                             rx, ry, bt, rng, n_rosettes=nr, flat=0.42, sparkle=spk,
                             leaf_scale=0.80, solid_core=True)
    return tc.to_image()


def stardew_candelabra(seed=1, size=(72, 84)):
    """Painterly East African Candelabra Tree (Euphorbia candelabrum): gnarled
    corky trunk with perspective roots branching into graceful curved,
    segmented fluted blue-sage succulent candelabra arms tipped with tiny
    warm-gold cyathia crowns — ZERO black outline."""
    W, H = size
    rng = random.Random(seed * 41 + 3)
    flower_pal = ['#6a4c14', '#b68a24', '#e8c448', '#faf08c']
    tc = _TreeCanvas(W, H, STARDEW_CANDELABRA_LEAF, STARDEW_BAOBAB_BARK, flower_pal)
    cx = W // 2
    foot_y = H - 6

    # Short sculptural corky woody trunk on flared roots
    _sculpt_broadleaf_trunk(tc, cx, foot_y, trunk_h=30, w_base=7.0, w_waist=4.6,
                            limbs=[], root_spread=1.18, seed=seed, shadow_y=foot_y - 18)

    def paint_arm(dx, base_y, top_y, r_arm, shade_bias):
        """Draw one sweeping elbowed & organically segmented fluted succulent arm."""
        sx = cx + (2 if dx > 0 else (-2 if dx < 0 else 0))
        bend_h = 6 + abs(dx) * 0.42
        # Elbow curve leaving trunk and sweeping cleanly upward
        pts = []
        for i in range(7):
            ang = (i / 6.0) * (math.pi * 0.5)
            pts.append((sx + dx * math.sin(ang), base_y - bend_h * (1.0 - math.cos(ang))))
        ex, ey = pts[-1]
        # Draw curving elbow stem
        for i in range(len(pts) - 1):
            (x0, y0), (x1, y1) = pts[i], pts[i + 1]
            steps = max(4, int(math.hypot(x1 - x0, y1 - y0) * 2))
            for k in range(steps + 1):
                s = k / steps
                px, py = x0 + (x1 - x0) * s, y0 + (y1 - y0) * s
                rr = r_arm * (0.78 + 0.16 * s)
                ri = int(math.ceil(rr)) + 1
                for dy_ in range(-ri, ri + 1):
                    for dx_ in range(-ri, ri + 1):
                        d2 = dx_ * dx_ + dy_ * dy_
                        if d2 > rr * rr:
                            continue
                        lit = -0.62 * (dx_ / max(rr, 0.5)) - 0.45 * (dy_ / max(rr, 0.5)) + shade_bias
                        t = max(0, min(6, int(round(3.0 + lit * 2.3))))
                        if d2 > (rr - 0.85) ** 2 and lit < 0.0:
                            t = max(0, t - 1)
                        tc.put(px + dx_, py + dy_, 2, t)

        # Segmented upright fluted succulent column (gentle pinched nodes every ~8px!)
        seg_len = max(1.0, ey - top_y)
        for y in range(int(top_y), int(ey) + 2):
            v = (y - top_y) / seg_len
            # Gentle organic pinch at each growth segment node
            pinch = 0.78 + 0.24 * abs(math.sin((y - top_y) * 0.36 + dx * 0.1))
            # Rounded cap at very top
            cap = math.sqrt(max(0.0, 1.0 - ((top_y + 2.5 - y) / 2.6) ** 2)) if y < top_y + 2.5 else 1.0
            hw = max(0.8, r_arm * pinch * cap)
            for x in range(int(ex - hw - 1), int(ex + hw + 2)):
                u = (x - ex) / max(hw, 0.6)
                if abs(u) > 1.0:
                    continue
                nz = math.sqrt(max(0.0, 1.0 - u * u))
                # Prominent succulent vertical ribs (3 flutes facing viewer)
                rib = math.sin(u * math.pi * 2.2)
                lit = -0.68 * u + 0.36 * nz + 0.24 * rib + shade_bias
                # Shadow pinch groove at each growth constriction
                if pinch < 0.84:
                    lit -= 0.45
                if abs(u) > 0.84:
                    t = 0 if u > 0 else max(1, int(round(2.4 + lit * 2.0)))
                else:
                    t = max(0, min(6, int(round(3.1 + lit * 2.3))))
                tc.put(x, y, 2, t)
        # Warm sunlit golden cyathia crown dots at succulent arm apex
        tc.put(ex - 1, top_y, 3, 3)
        tc.put(ex, top_y - 1, 3, 2)
        tc.put(ex + 1, top_y, 3, 1)

    # Rear shaded ring of candelabra arms first
    for dx, base_y, r_a in ((-25, 53, 2.9), (-12, 46, 3.0), (0, 44, 3.1), (12, 46, 3.0), (25, 53, 2.9)):
        top_y = 9 + (dx / 25.0) ** 2 * 22 + rng.uniform(-1.5, 1.5)
        paint_arm(dx, base_y, top_y, r_a, shade_bias=-0.45 - (0.25 if dx > 0 else 0.0))

    # Front sunlit ring of fuller fluted candelabra arms overlapping cleanly
    for dx, base_y, r_a in ((-19, 57, 3.4), (-6, 49, 3.5), (6, 50, 3.4), (19, 57, 3.3)):
        top_y = 11 + (dx / 24.0) ** 2 * 20 + rng.uniform(-1.5, 1.5)
        paint_arm(dx, base_y, top_y, r_a, shade_bias=0.22 - (0.32 if dx > 0 else 0.0))

    return tc.to_image()


def stardew_enset(seed=1, size=(124, 153)):
    """Ethiopian Highland Enset / False Banana (Ensete ventricosum): swollen
    fibrous burgundy-ochre pseudostem rising into a regal vase of sweeping
    glossy pleated paddle leaves with crimson-terracotta midribs and wind-split
    notches — ZERO black outline."""
    W, H = size
    rng = random.Random(seed * 67 + 23)
    rib_pal = ['#541c14', '#8e3222', '#c45234', '#e8885c']
    tc = _TreeCanvas(W, H, STARDEW_ENSET_LEAF, STARDEW_PALM_BARK, rib_pal)
    cx = W / 2 + rng.uniform(-1.5, 1.5)
    foot_y = H - 7
    neck_y = H - 46

    # Swollen fibrous pseudostem base (sheathing overlapping leaf bases + subtle burgundy seams)
    for y in range(int(neck_y), int(foot_y) + 2):
        t = (y - neck_y) / max(1.0, foot_y - neck_y)
        hw = 5.0 + 6.8 * math.sin(min(1.0, t * 1.15) * math.pi * 0.58)
        for x in range(int(cx - hw - 1), int(cx + hw + 2)):
            u = (x - cx) / max(hw, 1.0)
            if abs(u) > 1.0:
                continue
            nz = math.sqrt(max(0.0, 1.0 - u * u))
            lit = -0.74 * u + 0.36 * nz
            if y < neck_y + 10:
                lit -= (neck_y + 10 - y) / 10.0 * 0.65
            # Overlapping vertical sheath folds
            if abs(u - 0.38) < 0.09 or abs(u + 0.28) < 0.08:
                tc.put(x, y, 3, 1 if u > 0 else 2)
                continue
            if abs(u) > 0.86:
                tone = 0 if u > 0 else 1
            else:
                tone = max(0, min(5, int(round(2.3 + lit * 2.3))))
            tc.put(x, y, 1, tone)

    def draw_paddle(ang, length, lift, droop, max_w, base_tone):
        steps = int(length * 2.2)
        pts = []
        for i in range(steps + 1):
            s = i / max(1, steps)
            h = s * length
            px = cx + math.cos(ang) * h
            py = neck_y - lift * math.sin(s * math.pi * 0.68) + droop * (s ** 2.0) + math.sin(ang) * h * 0.16
            pts.append((px, py, s))
        # Natural wind-split notch positions on this banana paddle leaf
        splits = [rng.uniform(0.35, 0.55), rng.uniform(0.62, 0.80)]
        for i in range(2, len(pts) - 1):
            px, py, s = pts[i]
            nx, ny, _ = pts[i + 1]
            tx, ty = nx - px, ny - py
            ln = math.hypot(tx, ty) or 1.0
            tx, ty = tx / ln, ty / ln
            # Perpendicular to leaf axis pointing roughly "upward"
            px_n, py_n = -ty, tx
            if py_n > 0:
                px_n, py_n = -px_n, -py_n
            # Stalk near base, then broad lush banana paddle tapering to pointed tip
            if s < 0.14:
                hw = 1.4
            else:
                u_s = (s - 0.14) / 0.86
                hw = max_w * (math.sin(u_s * math.pi) ** 0.62) * (1.0 - 0.20 * u_s)
            # Skip narrow wind-split tear on lower margin
            in_split = any(abs(s - sp) < 0.022 for sp in splits)
            k_steps = int(hw * 2.0) + 1
            for ki in range(-k_steps, k_steps + 1):
                d = ki * 0.5
                if abs(d) > hw:
                    continue
                if in_split and d < -hw * 0.35:
                    continue
                lx, ly = px + px_n * d, py + py_n * d
                # Subtle transverse banana-leaf pleating + glossy sunlit upper half
                pleat = 1 if (i % 7 == 0 and d > 0) else (-1 if (i % 7 == 3 and d < 0) else 0)
                if d > 0:
                    # Upper/sunlit lamina half
                    t = min(6, base_tone + (2 if (d > hw * 0.35 and s < 0.72) else 1))
                    if abs(d) > hw - 0.9:
                        t = max(1, base_tone)
                else:
                    # Shaded hanging underside half
                    t = max(0, base_tone - (2 if abs(d) > hw * 0.72 else 1))
                tc.put(lx, ly, 2, max(0, min(6, t + pleat * (1 if abs(d) < hw * 0.8 else 0))))
        # Signature Ethiopian enset crimson-terracotta midrib curving gracefully down leaf
        for px, py, s in pts[:int(len(pts) * 0.90)]:
            rt = 3 if s < 0.35 else (2 if s < 0.68 else 1)
            tc.put(px, py, 3, rt)
            if s < 0.45:
                tc.put(px, py + 1, 3, max(0, rt - 1))

    # 11 broad sweeping banana-paddle leaves arranged in a tall regal vase!
    leaves = [
        (-2.55, 52, 82, 22, 8.5, 2),   # far back-left tall
        (-0.58, 52, 84, 24, 8.5, 1),   # far back-right tall
        (-1.82, 46, 98, 12, 9.0, 3),   # tall central-left upright spire
        (-1.26, 44, 96, 14, 9.0, 2),   # tall central-right upright spire
        (-2.82, 54, 62, 34, 9.2, 3),   # sweeping mid-left arch
        (-0.30, 54, 60, 36, 9.0, 2),   # sweeping mid-right arch
        (-2.22, 48, 80, 20, 9.5, 4),   # front sunlit upper-left
        (-0.92, 48, 76, 24, 9.2, 3),   # front upper-right
        (-3.00, 52, 38, 42, 9.0, 4),   # low sweeping foreground left
        (-0.14, 52, 36, 44, 8.8, 3),   # low sweeping foreground right
        (-1.58, 34, 62, 18, 9.5, 5),   # bright central foreground vase leaf
    ]
    for ang, ln, lift, drp, mw, bt in leaves:
        draw_paddle(ang + rng.uniform(-0.06, 0.06), ln * rng.uniform(0.95, 1.05),
                    lift, drp, mw, bt)
    return tc.to_image()


def stardew_palm(kind='oil', seed=1, size=(124, 128)):
    """Lush tropical/African palm (oil palm, date palm, or coconut palm) with
    sculpted scaled/ringed curving trunk, rich bold sweeping feathered fronds
    with deep emerald undersides and sunlit golden arches (zero black outline),
    and glowing fruit clusters nestled in the crown heart."""
    W, H = size
    rng = random.Random(seed * 53 + 17)
    is_date = kind == 'date'
    is_coco = kind == 'coconut'
    leaf_pal = STARDEW_DATE_LEAF if is_date else STARDEW_PALM_LEAF
    fruit_pal = (
        ['#5c280c', '#a84e14', '#e69022', '#fce05c'] if is_date else
        ['#4a2812', '#825224', '#b8823c', '#e0b868'] if is_coco else
        ['#42120a', '#962812', '#de581c', '#f8a842']
    )
    tc = _TreeCanvas(W, H, leaf_pal, STARDEW_PALM_BARK, fruit_pal)
    foot_x = W / 2 + rng.uniform(-2, 2)
    foot_y = H - 7
    lean = (rng.choice([-1, 1]) * rng.uniform(10, 15)) if is_coco else rng.uniform(-4, 4)
    crown_y = 54 if is_date else (42 if is_coco else 48)
    crown_x = foot_x + lean

    # 1. Sculpted curving palm trunk with warm diamond leaf-base scales or rings
    trunk_h = foot_y - crown_y
    for y in range(int(crown_y - 2), int(foot_y + 1)):
        t = max(0.0, (y - crown_y) / max(1.0, trunk_h))
        bx = crown_x + (foot_x - crown_x) * (t ** 1.35)
        base_hw = 3.2 if is_coco else (4.2 if is_date else 5.2)
        hw = base_hw + (1.9 if not is_coco else 1.5) * max(0.0, (t - 0.80) / 0.20) ** 1.4
        row = int((y - crown_y + 20) // 4)
        ly = int((y - crown_y + 20) % 4)
        for x in range(int(bx - hw - 1), int(bx + hw + 2)):
            if not tc.inside(x, y):
                continue
            u = (x - bx) / max(hw, 1.0)
            if abs(u) > 1.0:
                continue
            nz = math.sqrt(max(0.0, 1.0 - u * u))
            lit = -0.72 * u + 0.38 * nz
            if y < crown_y + 14:
                lit -= (crown_y + 14 - y) / 14.0 * 0.82
            if is_coco:
                if ly == 0:
                    lit -= 0.42
                elif ly == 1 and u < 0.2:
                    lit += 0.22
            else:
                lx = (x - bx + 20 + 2 * (row % 2)) % 4
                if abs(lx - 1.5) > 2.0 - ly * 0.45:
                    lit -= 0.48
                elif ly == 0 and u < 0.35:
                    lit += 0.32
            if abs(u) > 0.85:
                tone = 0 if u > 0 else 1
            else:
                tone = max(0, min(5, int(round(2.25 + lit * 2.45))))
            tc.put(x, y, 1, tone)

    for dx in (-1, 1):
        _paint_tube(tc, [(foot_x + dx * 3, foot_y - 4), (foot_x + dx * 7, foot_y + 1)], 1.8, 0.9, furrow_seed=seed)

    def draw_frond(angle, length, arch, droop, base_tone, blade_w, origin=None):
        ox, oy = origin if origin else (crown_x, crown_y)
        steps = int(length * 2.4)
        spine = []
        for i in range(steps + 1):
            s = i / max(1, steps)
            h = s * length
            px = ox + math.cos(angle) * h
            py = oy + math.sin(angle) * h * 0.34 - arch * math.sin(s * math.pi * 0.74) + droop * (s ** 1.9)
            spine.append((px, py, s))

        # Solid sweeping feathered wing with crisp serrated leaflet notches along edge
        for i in range(2, len(spine) - 1):
            px, py, s = spine[i]
            nx, ny, _ = spine[min(len(spine) - 1, i + 1)]
            tx, ty = nx - px, ny - py
            ln = math.hypot(tx, ty) or 1.0
            tx, ty = tx / ln, ty / ln
            # Perpendicular normal pointing upward relative to frond curve
            upx, upy = -ty, tx
            if upy > 0:
                upx, upy = -upx, -upy
            side = 1 if tx >= 0 else -1
            # Smooth feather envelope tapering gracefully to a fine pointed tip
            env = (math.sin(min(1.0, s * 1.04) * math.pi) ** 0.58) * (1.0 - 0.18 * s)
            # Crisp sawtooth serration along the outer edge of the feather plume!
            serrate = 0.72 + 0.32 * ((i % 4) / 3.0)
            dn_len = max(1.8, blade_w * env * serrate)
            up_len = max(1.2, blade_w * 0.44 * env * (0.80 + 0.25 * (((i + 2) % 4) / 3.0)))

            # Lower hanging feather skirt: angled diagonally along frond sweep (cohesive!)
            for k in range(int(dn_len * 2.0) + 1):
                u = k / max(1.0, dn_len * 2.0)
                lx = px + (tx * 0.46 - upx * 0.56 + side * 0.10) * u * dn_len
                ly = py + (ty * 0.32 - upy * 0.82 + 0.28) * u * dn_len
                t = base_tone if u < 0.42 else (max(1, base_tone - 1) if u < 0.78 else max(0, base_tone - 2))
                tc.put(lx, ly, 2, t)
            # Upper sunlit feather crest hugging top of arching rachis
            for k in range(int(up_len * 2.0) + 1):
                u = k / max(1.0, up_len * 2.0)
                lx = px + (tx * 0.38 + upx * 0.78) * u * up_len
                ly = py + (ty * 0.28 + upy * 0.78) * u * up_len
                t = min(6, base_tone + (1 if u < 0.68 else 0))
                tc.put(lx, ly, 2, t)
        # Crisp bright curved central midrib
        for px, py, s in spine[1:int(len(spine) * 0.92)]:
            tc.put(px, py + 1, 2, max(0, base_tone - 2))
            tc.put(px, py, 2, min(6, base_tone + (2 if s < 0.48 else 1)))

    # Small offshoot palm fan nestled at the base of a date palm
    if is_date:
        off_x = foot_x + rng.choice([-1, 1]) * 9
        for ang, ln in ((-2.4, 16), (-1.9, 18), (-1.2, 18), (-0.7, 15)):
            draw_frond(ang, ln, arch=7, droop=4, base_tone=4 if ang < -1.5 else 2, blade_w=3.6, origin=(off_x, foot_y - 1))

    # Build regal starburst palm crown: tall proud upward crown fronds + sweeping wide arches!
    frond_list = []
    if is_date:
        # 6 proud soaring upper-crown date fronds reaching high toward top of canvas!
        for ang, ln, ar, dr, bt in (
            (-2.35, 50, 44, 6,  4), (-1.90, 46, 48, 4, 5), (-1.55, 44, 49, 4, 5),
            (-1.18, 46, 46, 5,  4), (-0.78, 50, 42, 8, 3), (-2.68, 54, 34, 14, 4),
        ):
            frond_list.append((-0.7, ang + rng.uniform(-0.07, 0.07), ln, ar, dr, bt, 7.6))
        # 10 broad graceful arching outer & foreground date fronds
        for i in range(10):
            ang = -math.pi + (i + 0.3) * (math.tau / 10) + rng.uniform(-0.08, 0.08)
            depth = math.sin(ang)
            ln = rng.uniform(50, 62) * (0.86 if depth < -0.3 else 1.0)
            ar = rng.uniform(24, 34)
            dr = rng.uniform(22, 34)
            bt = max(1, min(5, int(round(3.3 - math.cos(ang) * 1.15 + depth * 0.85))))
            frond_list.append((depth, ang, ln, ar, dr, bt, 8.2))
    elif is_coco:
        # 11 bold iconic sweeping coconut starburst fronds
        for ang, ln, ar, dr, bt, dp in (
            (-2.15, 42, 34, 10, 4, -0.6), (-1.52, 38, 36, 8, 5, -0.5), (-0.95, 42, 32, 12, 3, -0.6),
            (-2.78, 48, 22, 24, 4, -0.2), (-0.34, 48, 20, 26, 2, -0.2),
            (-3.08, 50, 18, 32, 4,  0.1), (-0.04, 50, 16, 34, 2,  0.1),
            ( 2.55, 46, 16, 34, 5,  0.5), ( 0.58, 46, 14, 36, 3,  0.5),
            ( 1.98, 40, 14, 30, 5,  0.8), ( 1.18, 40, 12, 32, 3,  0.8),
        ):
            frond_list.append((dp, ang + rng.uniform(-0.07, 0.07), ln, ar, dr, bt, 9.2))
    else:
        # Dense regal West African oil palm: 5 upright plume fronds + 10 lush wide sweeping arches
        for ang, ln, ar, dr, bt in (
            (-2.30, 42, 34, 8,  4), (-1.78, 38, 38, 6, 5), (-1.28, 38, 36, 7, 4),
            (-0.80, 42, 32, 10, 3), (-2.65, 46, 26, 16, 4),
        ):
            frond_list.append((-0.6, ang + rng.uniform(-0.07, 0.07), ln, ar, dr, bt, 8.8))
        for i in range(10):
            ang = -math.pi + (i + 0.35) * (math.tau / 10) + rng.uniform(-0.08, 0.08)
            depth = math.sin(ang)
            ln = rng.uniform(42, 52) * (0.85 if depth < -0.3 else 1.0)
            ar = rng.uniform(16, 26)
            dr = rng.uniform(22, 32)
            bt = max(1, min(5, int(round(3.1 - math.cos(ang) * 1.15 + depth * 0.85))))
            frond_list.append((depth, ang, ln, ar, dr, bt, 9.2))

    frond_list.sort(key=lambda f: f[0])
    for f in [f for f in frond_list if f[0] < 0.20]:
        draw_frond(*f[1:])

    # Bold glowing fruit clusters nestled right under the crown
    if is_date:
        for sx in (-7, -4, -1, 3, 6, 8):
            for dy in range(0, 17):
                fx = crown_x + sx + (1 if sx > 0 else -1) * (dy * 0.24)
                fy = crown_y + 3 + dy
                tc.put(fx, fy, 3, 3 if (dy % 3 == 0 and sx < 3) else (2 if dy % 2 else 1))
                tc.put(fx + 1, fy, 3, 1 if sx > 1 else 2)
    elif is_coco:
        for ox, oy in ((-5, 4), (1, 6), (-2, 8), (5, 4), (0, 3)):
            for dy in (-2, -1, 0, 1, 2):
                for dx in (-2, -1, 0, 1, 2):
                    if dx * dx + dy * dy <= 5:
                        tc.put(crown_x + ox + dx, crown_y + oy + dy, 3,
                               3 if (dx < 0 and dy < 0) else (2 if dx + dy <= 0 else (1 if dx + dy <= 2 else 0)))
    else:
        for ox, oy in ((-6, 5), (5, 6), (-1, 7)):
            for dy in range(-4, 5):
                for dx in range(-4, 5):
                    if (dx / 4.4) ** 2 + (dy / 4.2) ** 2 <= 1.0:
                        speck = (dx * 3 + dy * 5) % 4
                        t = 3 if (dx < 0 and dy < 1 and speck == 0) else (2 if (dx < 2 and speck < 2) else (1 if speck < 3 else 0))
                        tc.put(crown_x + ox + dx, crown_y + oy + dy, 3, t)

    for f in [f for f in frond_list if f[0] >= 0.20]:
        draw_frond(*f[1:])
    return tc.to_image()


def stardew_broadleaf_custom(leaf_pal, bark_pal, seed=1, size=(104, 100), fruit=None,
                             trunk_ratio=0.33, crown_wide=1.0, droop_skirt=False):
    """Flexible Stardew rosette broadleaf builder for regional village shade
    trees (shea, mango, chestnut, beech, maple)."""
    W, H = size
    rng = random.Random(seed * 71 + 19)
    fruit_pal = fruit[0] if fruit else ()
    tc = _TreeCanvas(W, H, leaf_pal, bark_pal, fruit_pal)
    cx = W // 2 + rng.randint(-1, 1)
    foot_y = H - 8
    trunk_h = int(H * trunk_ratio)
    top_y = foot_y - trunk_h
    sx = (W / 108.0) * crown_wide
    sy = H / 100.0

    # Back under-crown dark rosette pockets
    skirt_drop = 5 * sy if droop_skirt else 0
    for bx, by, rx, ry in [
        (cx - 25 * sx, top_y - 2 * sy + skirt_drop, 16 * sx, 11 * sy),
        (cx + 26 * sx, top_y - 1 * sy + skirt_drop, 16 * sx, 11 * sy),
        (cx, top_y - 18 * sy, 24 * sx, 15 * sy),
    ]:
        _paint_bough_cluster(tc, bx, by, rx, ry, 1, rng, n_rosettes=7, flat=0.84, sparkle=False)

    limbs = [
        ([(cx - 3, top_y + 4), (cx - 14 * sx, top_y - 6 * sy), (cx - 24 * sx, top_y - 12 * sy)], 3.6 * sx, 1.3),
        ([(cx + 3, top_y + 3), (cx + 14 * sx, top_y - 6 * sy), (cx + 24 * sx, top_y - 11 * sy)], 3.4 * sx, 1.2),
        ([(cx, top_y + 2), (cx - 4 * sx, top_y - 15 * sy)], 3.2 * sx, 1.2),
    ]
    _sculpt_broadleaf_trunk(tc, cx, foot_y, trunk_h, w_base=10.4 * sx, w_waist=6.0 * sx,
                            limbs=limbs, root_spread=1.28, seed=seed, shadow_y=top_y + int(11 * sy))

    boughs = [
        (cx + 28 * sx, top_y - 13 * sy + skirt_drop * 0.5, 16 * sx, 12 * sy, 2, 8, False),
        (cx + 18 * sx, top_y - 28 * sy, 16 * sx, 13 * sy, 3, 8, False),
        (cx - 28 * sx, top_y - 12 * sy + skirt_drop * 0.5, 16 * sx, 12 * sy, 3, 8, False),
        (cx + 11 * sx, top_y - 10 * sy + skirt_drop * 0.4, 16 * sx, 11 * sy, 3, 8, False),
        (cx - 14 * sx, top_y - 14 * sy + skirt_drop * 0.3, 16 * sx, 12 * sy, 4, 9, True),
        (cx - 25 * sx, top_y - 26 * sy, 16 * sx, 12 * sy, 4, 9, True),
        (cx + 6 * sx,  top_y - 37 * sy, 16 * sx, 12 * sy, 4, 8, True),
        (cx - 9 * sx,  top_y - 38 * sy, 18 * sx, 13 * sy, 5, 10, True),
    ]
    for bx, by, rx, ry, bt, nr, spk in boughs:
        _paint_bough_cluster(tc, bx + rng.uniform(-1.5, 1.5), by + rng.uniform(-1.2, 1.2),
                             rx, ry, bt, rng, n_rosettes=nr, flat=0.84, sparkle=spk)

    if fruit:
        _, spots = fruit
        for fx_off, fy_off in spots:
            fx, fy = int(cx + fx_off * sx), int(top_y + fy_off * sy)
            # Crisp 6x7 mango with subtle dark leaf-backing so fruit pops cleanly
            for dy in range(-3, 5):
                for dx in range(-3, 4):
                    if (dx / 2.8) ** 2 + ((dy - 0.5) / 3.3) ** 2 <= 1.0:
                        t = 3 if (dx < 0 and dy < 0) else (2 if dx + dy <= 0 else (1 if dy < 2 else 0))
                        tc.put(fx + dx, fy + dy, 3, t)
    return tc.to_image()


def stardew_trees():
    """Reviewed Phase 4 Stardew-style trees (37 frames across 17 temperate,
    boreal, African, and tropical families) matching exact atlas dimensions."""
    mango_pal = ['#5c1a0a', '#b83c10', '#ef7c1c', '#fde05c']
    mango_spots_1 = [(-22, -16), (-8, -28), (14, -20), (24, -10), (-14, -6), (4, -12), (18, -32)]
    mango_spots_2 = [(-18, -24), (-4, -14), (16, -26), (22, -12), (-24, -10), (6, -32), (-10, -34)]
    return {
        'nature-oak': stardew_oak(seed=1, autumn=False, size=(112, 104)),
        'nature-oak-2': stardew_oak(seed=4, autumn=False, size=(112, 104)),
        'nature-oak-3': stardew_oak(seed=9, autumn=False, size=(112, 104)),
        'nature-oak-autumn': stardew_oak(seed=1, autumn=True, size=(112, 104)),
        'nature-oak-2-autumn': stardew_oak(seed=4, autumn=True, size=(112, 104)),
        'nature-oak-3-autumn': stardew_oak(seed=9, autumn=True, size=(112, 104)),
        'nature-chestnut': stardew_broadleaf_custom(STARDEW_CHESTNUT_LEAF, STARDEW_CHESTNUT_BARK, seed=7, size=(128, 123), trunk_ratio=0.30, crown_wide=1.08),
        'nature-chestnut-2': stardew_broadleaf_custom(STARDEW_CHESTNUT_LEAF, STARDEW_CHESTNUT_BARK, seed=13, size=(128, 123), trunk_ratio=0.31, crown_wide=1.04),
        'nature-boreal-spruce': stardew_spruce(seed=2, size=(76, 124)),
        'nature-boreal-spruce-2': stardew_spruce(seed=7, size=(76, 112)),
        'nature-boreal-spruce-3': stardew_spruce(seed=12, size=(76, 104)),
        'nature-spreading-pine': stardew_spreading_pine(seed=1, size=(112, 120)),
        'nature-spreading-pine-2': stardew_spreading_pine(seed=5, size=(112, 120)),
        'nature-spreading-pine-3': stardew_spreading_pine(seed=11, size=(112, 120)),
        'nature-red-cedar': stardew_red_cedar(seed=3, size=(104, 159)),
        'nature-red-cedar-2': stardew_red_cedar(seed=8, size=(104, 151)),
        'nature-sugi': stardew_sugi(seed=4, size=(68, 143)),
        'nature-sugi-2': stardew_sugi(seed=9, size=(68, 129)),
        'nature-silver-birch': stardew_birch(seed=1, size=(64, 88)),
        'nature-baobab': stardew_baobab(seed=1, size=(96, 96)),
        'nature-acacia': stardew_acacia(seed=1, size=(112, 108)),
        'nature-acacia-2': stardew_acacia(seed=6, size=(112, 108)),
        'nature-acacia-3': stardew_acacia(seed=11, size=(112, 108)),
        'nature-sahel-thorn': stardew_sahel_thorn(seed=1, size=(88, 80)),
        'nature-candelabra-spurge': stardew_candelabra(seed=1, size=(72, 84)),
        'nature-oil-palm': stardew_palm('oil', seed=1, size=(128, 123)),
        'nature-oil-palm-2': stardew_palm('oil', seed=6, size=(128, 123)),
        'nature-date-palm': stardew_palm('date', seed=3, size=(144, 164)),
        'nature-date-palm-2': stardew_palm('date', seed=9, size=(144, 164)),
        'nature-coconut-palm': stardew_palm('coconut', seed=2, size=(116, 135)),
        'nature-coconut-palm-2': stardew_palm('coconut', seed=7, size=(116, 135)),
        'nature-enset': stardew_enset(seed=1, size=(124, 153)),
        'nature-enset-2': stardew_enset(seed=6, size=(124, 153)),
        'nature-shea': stardew_broadleaf_custom(STARDEW_SHEA_LEAF, STARDEW_ACACIA_BARK, seed=3, size=(104, 99), trunk_ratio=0.34, crown_wide=1.02),
        'nature-shea-2': stardew_broadleaf_custom(STARDEW_SHEA_LEAF, STARDEW_ACACIA_BARK, seed=8, size=(104, 99), trunk_ratio=0.32, crown_wide=1.05),
        'nature-mango': stardew_broadleaf_custom(STARDEW_MANGO_LEAF, STARDEW_OAK_BARK, seed=5, size=(100, 99), fruit=(mango_pal, mango_spots_1), trunk_ratio=0.28, crown_wide=1.04, droop_skirt=True),
        'nature-mango-2': stardew_broadleaf_custom(STARDEW_MANGO_LEAF, STARDEW_OAK_BARK, seed=10, size=(100, 99), fruit=(mango_pal, mango_spots_2), trunk_ratio=0.29, crown_wide=1.02, droop_skirt=True),
    }
