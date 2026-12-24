"""Audit of the front-on art: the rules a picture can be checked against.

    python3 scripts/art/front_audit.py              # everything; exit 1 on a fault
    python3 scripts/art/front_audit.py mod casa     # only what you touched: a family prefix
    python3 scripts/art/front_audit.py huts meso    # or a group (see GROUPS)

It is advice, not a gate. A fault that is a deliberate choice stays.

What it checks, and why each rule exists, is in
.claude/skills/building-art/SKILL.md. It cannot judge beauty; it catches the
drift that crept in every time a session forgot the rules: black outlines,
dithered gradients, chimneys clipping the roof line, doors smaller than the
people who use them, ramps that stop shifting hue.
"""
from pathlib import Path
import colorsys
import sys

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))

from art.front_style import FIGURE  # noqa: E402
from art.front_materials import RAMPS, COOL_HUE  # noqa: E402

MAX_COLOURS = 360
# Colours used by one or two pixels: noise a hand-made palette would not have.
MAX_STRAY = 0.08
DITHER_SHARE = 0.0005
# Small checkered textures (net curtains, straw) are fine; a patch this big is
# a dithered gradient.
DITHER_PATCH = 12


def lum(c):
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def hue(c):
    h, l, s = colorsys.rgb_to_hls(*(v / 255 for v in c[:3]))
    return h * 360, s


def ramp_faults():
    out = []
    for name, r in RAMPS.items():
        ls = [lum(c) for c in r]
        if any(b >= a for a, b in zip(ls, ls[1:])):
            out.append(f'ramp {name}: lightness does not fall step by step')
        h0, s0 = hue(r[2])
        h1, s1 = hue(r[6])
        if s0 > 0.18 and s1 > 0.08:
            d0 = abs((h0 - COOL_HUE + 180) % 360 - 180)
            d1 = abs((h1 - COOL_HUE + 180) % 360 - 180)
            if d1 > d0 + 2:
                out.append(f'ramp {name}: its shadows drift away from violet')
    return out


def image_faults(name, im):
    out = []
    px = im.load()
    w, h = im.size
    opaque, colours, black, dither = 0, set(), 0, 0
    for y in range(h):
        for x in range(w):
            p = px[x, y]
            if p[3] < 200:
                continue
            opaque += 1
            colours.add(p[:3])
            if max(p[:3]) < 14:
                black += 1
    k = DITHER_PATCH
    for y in range(h - k + 1):
        for x in range(w - k + 1):
            a, b = px[x, y], px[x + 1, y]
            if a[3] < 200 or b[3] < 200 or a == b:
                continue
            if all(px[x + i, y + j] == (a if (i + j) % 2 == 0 else b) for j in range(k) for i in range(k)):
                dither += 1
    if black:
        out.append(f'{name}: {black} pure black pixels (outlines are tinted)')
    if dither > max(20, opaque * DITHER_SHARE):
        out.append(f'{name}: checkerboard dithering in {dither} places (use stepped bands)')
    from collections import Counter
    use = Counter(px[x, y][:3] for y in range(h) for x in range(w) if px[x, y][3] >= 200)
    stray = sum(1 for v in use.values() if v <= 2)
    if stray > len(use) * MAX_STRAY:
        out.append(f'{name}: {stray} of {len(use)} colours are strays of one or two pixels')
    # A great church carries more materials than a cottage; the cap grows a
    # little with the sprite.
    cap = MAX_COLOURS + max(0, opaque - 40000) // 500
    if len(colours) > cap:
        out.append(f'{name}: {len(colours)} colours (cap {cap}); a material has gone noisy')
    return out


def geometry_faults(name, b, door_h, windows):
    out = []
    if door_h is not None and door_h < FIGURE:
        out.append(f'{name}: door {door_h}px is shorter than the {FIGURE}px adult')
    lo, hi = b.roof_span
    for x, w in b.stacks:
        if x < lo or x + w > hi:
            out.append(f'{name}: a chimney stands outside the roof outline ({x}..{x + w} vs {lo}..{hi})')
    for x, y, ww, hh, _ in windows:
        if hh < FIGURE * 0.3:
            out.append(f'{name}: a window {hh}px tall reads as a slit next to the adult')
    return out


def subjects():
    """Every front-on building the code can make, by its catalogue."""
    from art.front_kit import Front, IMMEUBLES, spec
    from art.front_house import GableHouse, ROOFS
    for n in IMMEUBLES:
        f = Front(spec(n))
        im, _ = f.build()
        yield n, im, f, f.door[2] if f.door else None, f.windows
    from art.front_houses import EUROPEAN
    from art.front_eave import EaveHouse
    for fam, (_, specs) in EUROPEAN.items():
        for suffix, sp in specs:
            if sp.get('form') == 'gable':
                continue
            e = EaveHouse(sp)
            im = e.build()
            yield f'{fam}-{suffix}', im, e, e.door_h, []
    from art.front_civic import CivicHall, HALL_STYLES
    from art.front_church import Church, STYLES as CHURCH_STYLES
    for fam, variants in HALL_STYLES.items():
        for label, sp in variants:
            h = CivicHall(dict(sp))
            im = h.build()
            yield f'hall-{fam}-{label}', im, h, h.door_h, []
    for style in CHURCH_STYLES:
        for size in ('small', 'medium', 'large'):
            ch = Church(style, size)
            im = ch.build()
            ch.roof_span, ch.stacks = (0, ch.c.w), []
            yield f'church-{style}-{size}', im, ch, 40, []
    from art.front_landmarks import landmark, studies as landmark_studies
    for label, sp in landmark_studies():
        b = landmark(sp)
        im = b.build()
        b.roof_span, b.stacks = (0, b.c.w), []
        yield label, im, b, b.door_size[1], []
    for roof in ROOFS:
        for W in (120, 152):
            g = GableHouse(roof=roof, W=W, lean_to=W > 140)
            im = g.build()
            yield f'gable-{roof}-{W}', im, g, g.door_h, []
    from types import SimpleNamespace
    from art.front_classical import BUILDERS, studies, regional_studies
    for name, _, kind, spec in (*studies(), *regional_studies()):
        info = {}
        im = BUILDERS[kind](spec, info)
        b = SimpleNamespace(roof_span=(0, im.width), stacks=[])
        yield f'classical-{name}', im, b, info['door_h'], []


def east_asian():
    """Every East Asian frame the game bakes, from its recipe."""
    import json
    from types import SimpleNamespace
    from art.regional_houses import regional_house_recipes
    from art import front_ancient as fa
    from art.period import period_recipes
    from art.religious import religious_recipes
    from art.theatres import theatre_recipes
    from art.halls import hall_recipes
    from art.sacred import sacred_recipes
    source = json.loads((ROOT / 'src/content/graphics/buildings.json').read_text())
    rec = {**regional_house_recipes(ROOT, source), **period_recipes(ROOT, source), **religious_recipes(ROOT, source),
           **theatre_recipes(ROOT, source), **hall_recipes(ROOT, source), **sacred_recipes()}
    for name, r in sorted(rec.items()):
        got = fa.spec_for(name, r)
        if not got or not (name.startswith('eastasian') or got[0][0].startswith('sino')):
            continue
        (kind, spec), _ = got
        info = {}
        im = fa.BUILDERS[kind](spec, info)
        yield name, im, SimpleNamespace(roof_span=(0, im.width), stacks=[]), info['door_h'], []


def vernacular():
    """The regional vernacular houses, from each module's studies."""
    from types import SimpleNamespace
    from art import front_africa, front_seasia, front_andes, front_pacific
    for mod in (front_africa, front_seasia, front_andes, front_pacific):
        for name, kind, spec in mod.STUDIES:
            info = {}
            im = mod.BUILDERS[kind](spec, info)
            yield f'{mod.__name__.split("_")[-1]}-{name}', im, SimpleNamespace(roof_span=(0, im.width), stacks=[]), \
                info['door_h'], []


def huts():
    """Huts, tents and lodges, from front_huts' studies. Their doorways are
    stooped or crawled through, by design, so the door-height rule is off."""
    from types import SimpleNamespace
    from art import front_huts
    for name, kind, spec in front_huts.STUDIES:
        im = front_huts.BUILDERS[kind](spec)
        yield f'hut-{name}', im, SimpleNamespace(roof_span=(0, im.width), stacks=[]), None, []


def mudbrick():
    """The early mud-brick houses. A Çatalhöyük house has no door, only the
    ladder to its roof, so its door rule is off."""
    from types import SimpleNamespace
    from art import front_mudbrick
    for name, kind, spec in front_mudbrick.STUDIES:
        info = {}
        im = front_mudbrick.BUILDERS[kind](spec, info)
        yield (f'mudbrick-{name}', im, SimpleNamespace(roof_span=(0, im.width), stacks=[]),
               None if spec['look'] == 'catal' else info['door_h'], [])


def meso():
    """Mesoamerican houses. The granary's hatch and the sweat bath's crawl
    door are not doors people walk through, so the door rule is off."""
    from types import SimpleNamespace
    from art import front_meso
    for name, kind, spec in front_meso.STUDIES:
        info = {}
        im = front_meso.BUILDERS[kind](spec, info)
        yield (f'meso-{name}', im, SimpleNamespace(roof_span=(0, im.width), stacks=[]),
               None if kind == 'meso-service' else info['door_h'], [])


def worksites():
    from types import SimpleNamespace
    from art.front_worksites import worksite_recipes, FrontWorksitePainter
    for name, recipe in worksite_recipes(ROOT, {}).items():
        p = FrontWorksitePainter(recipe)
        im = p.render()
        yield name, im, SimpleNamespace(roof_span=(0, im.width), stacks=[]), p.door_size[1], []


def sacred():
    from art.front_sacred import studies
    yield from studies()


def modern_blocks():
    from art.front_modern_blocks import MODERN_VARIANTS, build_modern_block
    for name, sp in sorted(MODERN_VARIANTS.items()):
        b = build_modern_block(sp)
        im = b.build()
        yield name, im, b, b.door_h, []


def industrial():
    """Modular 3/4 top-down industrial complexes (power, refinery, steelworks, gasworks, cement)."""
    from art.front_industrial import PLANTS, build_industrial
    for name in sorted(PLANTS):
        b = build_industrial(name)
        yield name, b.im, b, b.door_size[1], []


def farms():
    """Modular 3/4 top-down agricultural complexes across eras and regions."""
    from art.front_farms import FARMS, build_farm
    for name in sorted(FARMS):
        b = build_farm(name)
        yield name, b.im, b, b.door_size[1], []


def markets():
    """Modular 3/4 top-down covered markets and bazaars across eras and regions."""
    from art.front_markets import BUILDERS, build_market
    for name in sorted(BUILDERS):
        b = build_market(name)
        yield name, b.im, b, b.door_size[1], []


def government():
    """Modular 3/4 top-down monumental government and capital complexes across eras and regions."""
    from art.front_government import BUILDERS, build_gov
    for name in sorted(BUILDERS):
        b = build_gov(name)
        yield name, b.im, b, b.door_size[1], []


def scholar():
    """Modular 3/4 top-down scholarly precincts, monasteries, universities, libraries and observatories."""
    from art.front_scholar import BUILDERS, build_scholar
    for name in sorted(BUILDERS):
        b = build_scholar(name)
        yield name, b.im, b, b.door_size[1], []


def families(prefixes=None):
    """Every look of the registered house families, at every street form."""
    from art.front_family import subjects as registered
    for name, im, h in registered(prefixes):
        yield name, im, h, None if h.all_shop else h.door_h, []


GROUPS = dict(subjects=subjects, east_asian=east_asian, vernacular=vernacular, huts=huts, mudbrick=mudbrick,
              meso=meso, worksites=worksites, sacred=sacred, modern_blocks=modern_blocks, industrial=industrial, farms=farms, markets=markets, government=government, scholar=scholar)


def _check(job):
    group, prefix = job
    faults, n = [], 0
    for name, im, b, door_h, windows in (families([prefix]) if prefix else GROUPS[group]()):
        faults += image_faults(name, im)
        faults += geometry_faults(name, b, door_h, windows)
        n += 1
    return faults, n


def audit(only=()):
    """Groups and family prefixes in `only`, or everything; each in its own process."""
    from multiprocessing import Pool
    from art.front_family import load
    prefixes = list(load())
    jobs = [(g, None) for g in GROUPS if not only or g in only] + [('families', p) for p in prefixes
                                                                   if not only or p in only]
    unknown = set(only) - set(GROUPS) - set(prefixes)
    if unknown:
        sys.exit(f'unknown: {", ".join(sorted(unknown))}; groups are {", ".join(GROUPS)}, families {", ".join(prefixes)}')
    faults, n = ramp_faults(), 0
    with Pool(min(len(jobs), 8)) as pool:
        for f, k in pool.imap(_check, jobs):
            faults += f
            n += k
    for f in faults:
        print(f)
    print(f'front audit: {"clean" if not faults else f"{len(faults)} faults"} ({n} buildings, {len(RAMPS)} ramps)')
    return not faults


if __name__ == '__main__':
    sys.exit(0 if audit(sys.argv[1:]) else 1)
