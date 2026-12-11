"""Composite dumped settlements from the game's own ground raster and sprites,
laid flat (no terrain height) and depth-sorted as the game sorts.

    npm run town:sheet                      # dump and compose the whole panel
    npm run town:sheet -- london-1308       # one setting
    python3 scripts/town-sheet/compose.py --crop 300,250,1500,1250 london-1308
    npm run town:sheet -- --square paris-1888   # only the main square and its streets
    npm run town:sheet -- --districts chicago-1955   # the whole map as a land-use plan
    TOWN_PROP='wheelbarrow-.*-east$' npm run town:sheet -- manchester-1900
    TOWN_FOCUS='{"baghdad-1000":[-37,16]}' npm run town:sheet -- baghdad-1000
    TOWN_AT=-60,115 npm run town:sheet -- chicago-1955   # look that many cells off the centre

Writes artifacts/towns/<name>.png and artifacts/towns/panel.png.
"""
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS = None

ROOT = Path(__file__).resolve().parent.parent.parent
OUT = ROOT / 'artifacts/towns'

def atlases():
    out = []
    for path in ('packs/worksites', 'packs/buildings', 'packs/regional-buildings', 'packs/camp-buildings', 'packs/modern-buildings', 'packs/street-buildings', 'packs/civic', 'packs/sacred-buildings', 'packs/precincts', 'packs/atlas', 'props/atlas', 'props/vehicles', 'props/trains', 'nature/atlas'):
        out.append((Image.open(ROOT / f'public/{path}.png').convert('RGBA'),
                    json.loads((ROOT / f'public/{path}.json').read_text())['frames']))
    return out


def compose(name, sheets, models, crop=None):
    t = json.loads((OUT / f'{name}.json').read_text())
    R, cx, cy = t['R'], t['cx'], t['cy']
    W = (2 * R + 1) * 16
    im = Image.frombytes('RGBA', (W, W), (OUT / f'{name}.ground').read_bytes()); im.putalpha(255)
    d = ImageDraw.Draw(im)
    px = lambda x, y: ((x - cx + R) * 16, (y - cy + R) * 16)

    def frame(n):
        for sheet, frames in sheets:
            if n in frames:
                f = frames[n]['frame']
                return sheet.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h'])), frames[n].get('pivot')
        return None, None

    draw = []
    for p in t['places']:
        m = models.get(p['sprite'])
        if not m: continue
        x, y = px(p['x'], p['y'])
        draw.append(((p['y'] + p['h']) * 16 - 2 + p['x'] * .001, p['sprite'],
                     round(x + p['w'] * 8 - m['anchor'][0]), round(y + p['h'] * 16 - m['anchor'][1])))
    for o in t['objects']:
        # An open door is drawn over its building in game; here it would be a loose slab.
        if o.get('sprite') == 'door-open': continue
        spr, piv = frame(o['sprite']) if o.get('sprite') else (None, None)
        if not spr: continue
        x, y = px(o['x'], o['y'])
        ax = piv['x'] * spr.width if piv else spr.width / 2
        ay = piv['y'] * spr.height if piv else spr.height
        draw.append((o['y'] * 16 + 10, o['sprite'], round(x + 8 - ax), round(y + 16 - ay)))
    # Grounded shadows for streetcars go beneath depth-sorted sprites; streetcars and overhead wires depth-sort with trees and buildings.
    if t.get('trams'):
        sh = Image.new('RGBA', (W, W), (0, 0, 0, 0))
        sd = ImageDraw.Draw(sh)
        for tr in t['trams']:
            tx = (tr['x'] - cx + R) * 16
            ty = (tr['y'] - cy + R) * 16
            tl = tr.get('topLength', tr['length'])
            if tr['axis'] == 'x':
                rx, ry = tr['length'] / 2 - 2, 7
                sd.rounded_rectangle((tx - rx, ty - 3, tx + rx, ty + ry + 3), radius=4, fill=(24, 22, 32, 96))
            else:
                rx, ry = tr['width'] / 2, tl / 2 - 1
                sd.rounded_rectangle((tx - rx, ty - ry, tx + rx, ty + ry + 3), radius=4, fill=(24, 22, 32, 96))
            spr, _ = frame(tr['frame'])
            if not spr: continue
            x = round(tx - spr.width / 2)
            y = round((ty + 7 if tr['axis'] == 'x' else ty + tl / 2) - spr.height)
            depth = tr['y'] * 16 + 6 if tr['axis'] == 'x' else tr['y'] * 16 + tl / 2 - 2
            draw.append((depth, tr['frame'], x, y, bool(tr.get('flip'))))
        im.alpha_composite(sh)
    for w in t.get('tramWires', []):
        depth = (w['edge'] + w['span'] / 2) * 16 + 34 if w['axis'] == 'x' else 1e9
        draw.append((depth, '__wire__', w, 0))
    for item in sorted(draw, key=lambda v: v[0]):
        _, n, x, y = item[:4]
        if n == '__wire__':
            w = x
            wl = Image.new('RGBA', (W, W), (0, 0, 0, 0))
            wd = ImageDraw.Draw(wl)
            wo = w['wireOffset']
            tlo = (min(w['tracks']) - (cy if w['axis'] == 'x' else cx) + R) * 16 - 10
            thi = (max(w['tracks']) - (cy if w['axis'] == 'x' else cx) + R) * 16 + 10
            if w['axis'] == 'x':
                x0, x1 = (w['lo'] - cx + R) * 16, (w['hi'] - cx + R + 1) * 16
                for vx in range(int(x0) + 48, int(x1) - 32, 160):
                    wd.line((vx, tlo - wo, vx, thi - wo), fill=(38, 44, 54, 52), width=1)
                for ty in w['tracks']:
                    yy = round((ty - cy + R) * 16 - wo)
                    wd.line((x0, yy, x1, yy), fill=(38, 44, 54, 88), width=1)
            else:
                y0, y1 = (w['lo'] - cy + R) * 16 - wo, (w['hi'] - cy + R + 1) * 16 - wo
                for vy in range(int(y0) + 48, int(y1) - 32, 160):
                    wd.line((tlo, vy, thi, vy), fill=(38, 44, 54, 48), width=1)
                for tx in w['tracks']:
                    xx = round((tx - cx + R) * 16)
                    wd.line((xx, y0, xx, y1), fill=(38, 44, 54, 78), width=1)
            im.alpha_composite(wl)
            continue
        flip = item[4] if len(item) > 4 else False
        spr, _ = frame(n)
        if not spr: continue
        if flip:
            spr = spr.transpose(Image.FLIP_LEFT_RIGHT)
        # Clip rather than skip: a stand or a tower can rise past the crop.
        a, b = max(0, -x), max(0, -y)
        c, e = min(spr.width, W - x), min(spr.height, W - y)
        if c > a and e > b:
            im.alpha_composite(spr.crop((a, b, c, e)), (x + a, y + b))
    for a in t.get('actors', []):
        x, y = px(a['x'], a['y'])
        if 0 <= x < W and 0 <= y < W:
            d.rectangle((x + 5, y + 2, x + 10, y + 14), fill='#2b2b4a' if a['kind'] == 'human' else '#e9e4d2')
    d.text((6, 4), t['label'], fill='#10210c')
    if crop == 'square' and t.get('squares'):
        q = max(t['squares'], key=lambda q: q['w'] * q['h']); x, y = px(q['x'] + q['w'] // 2, q['y'] + q['h'] // 2)
        im = im.crop((x - 288, y - 256, x + 288, y + 256))
    elif crop and crop != 'square': im = im.crop(crop)
    im.convert('RGB').save(OUT / f'{name}.png')
    return im


USES = {'downtown': '#3b4a8c', 'commercial': '#c9483b', 'industrial': '#7d5a9c', 'rowhouse': '#c98a3b', 'tenement': '#9c6b2a',
        'villa': '#e3c84a', 'suburb': '#f0e0a0', 'estate': '#5aa0b8', 'informal': '#8a8a5a', 'historic': '#a05050', None: '#f4f4f4'}
ROLES = ['#b9c7a0', '#4a4a4a', '#9a9a92', '#5f9a4e', '#c9bfa0', '#d8d0b8', '#2a2a2a', '#3f7fa8', '#a8b878']


def districts(name):
    """The whole map as a plan: ground by role, buildings by land use."""
    t = json.loads((OUT / f'{name}.json').read_text()); R, cx, cy = t['R'], t['cx'], t['cy']
    n = 2 * R + 1
    im = Image.frombytes('P', (n, n), (OUT / f'{name}.roles').read_bytes())
    im.putpalette([int(c[i:i + 2], 16) for c in ROLES for i in (1, 3, 5)] + [0] * (768 - 27))
    im = im.convert('RGB').resize((n * 3, n * 3), Image.NEAREST); d = ImageDraw.Draw(im)
    for p in t['places']:
        x, y = (p['x'] - cx + R) * 3, (p['y'] - cy + R) * 3
        d.rectangle((x, y, x + p['w'] * 3 - 1, y + p['h'] * 3 - 1), fill=USES.get(p.get('use'), '#f4f4f4'), outline='#202020')
    def pixel(p):
        return (p['x'] - cx + R) * 3, (p['y'] - cy + R) * 3
    for wall in t.get('curtains', []):
        x, y = pixel(wall)
        d.rectangle((x, y, x + 2, y + 2), fill='#47435a')
    for q in t.get('precincts', []):
        x, y = pixel(q)
        d.rectangle((x, y, x + q['w'] * 3 - 1, y + q['h'] * 3 - 1), outline='#8b3b23', width=2)
        entry, street = pixel(q['access']), pixel(q['precinct']['street'])
        d.line((entry, street), fill='#ffd562', width=3)
        d.text((x + 2, y + 2), q['precinct']['name'], fill='#42291c', stroke_width=1, stroke_fill='#f6e7c5')
    for i, (k, c) in enumerate(USES.items()):
        d.rectangle((6, 22 + i * 15, 18, 33 + i * 15), fill=c, outline='#202020'); d.text((24, 21 + i * 15), k or 'civic, works, other', fill='#101010')
    d.text((6, 4), t['label'], fill='#101010')
    im.save(OUT / f'{name}-districts.png')
    return im


def main(argv):
    crop = None
    if '--districts' in argv:
        import os, subprocess
        argv = [v for v in argv if v not in ('--districts', '--dump')]
        subprocess.run(['npx', 'vite-node', 'scripts/town-sheet/dump.ts', '--', *argv], cwd=ROOT, check=True, env={**os.environ, 'TOWN_DISTRICTS': '1'})
        done = [districts(n) for n in argv]
        if len(done) > 1:
            panel = Image.new('RGB', (sum(i.width for i in done), done[0].height)); x = 0
            for i in done: panel.paste(i, (x, 0)); x += i.width
            panel.save(OUT / 'districts.png')
        print('wrote districts for', ', '.join(argv)); return
    if '--square' in argv:
        crop = 'square'; argv = [v for v in argv if v != '--square']
    if '--crop' in argv:
        i = argv.index('--crop'); crop = tuple(int(v) for v in argv[i + 1].split(',')); argv = argv[:i] + argv[i + 2:]
    dump = '--dump' in argv
    argv = [v for v in argv if v != '--dump']
    if dump:
        import subprocess
        subprocess.run(['npx', 'vite-node', 'scripts/town-sheet/dump.ts', '--', *argv], cwd=ROOT, check=True)
    names = argv or [p['name'] for p in json.loads((Path(__file__).parent / 'panel.json').read_text())]
    sheets = atlases()
    models = json.loads((ROOT / 'public/packs/models.json').read_text())
    done = [(n, compose(n, sheets, models, crop)) for n in names if (OUT / f'{n}.json').exists()]
    if len(done) > 1:
        # Squares side by side at their own pixels; whole towns shrunk to a tile.
        side = 480; cols = 2 if crop == 'square' else 4; rows = -(-len(done) // cols)
        tw, th = (588, 524) if crop == 'square' else (side, side)
        panel = Image.new('RGB', (cols * tw, rows * th), '#20272a')
        for i, (n, im) in enumerate(done):
            w = im.width; c = im if crop == 'square' else im.crop((w // 2 - side, w // 2 - side, w // 2 + side, w // 2 + side)).resize((side, side), Image.LANCZOS)
            panel.paste(c.convert('RGB'), ((i % cols) * tw, (i // cols) * th))
        panel.save(OUT / ('squares.png' if crop == 'square' else 'panel.png'))
    print('wrote', ', '.join(n for n, _ in done))


if __name__ == '__main__':
    main(sys.argv[1:])
