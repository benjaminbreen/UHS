"""Seats for the big fires, and the yard things of early farming and the
ancient world that the later kit lacks. ~17 source pixels to a metre."""
from math import cos, pi, sin
from .core import Canvas, RAMPS, blob, revolve, belly, soft_outline, grass, jitter
from .workshop import WOOD7, streak
from .fire import block, STONE, STONE_ALT

BARK = ['#231a14', '#3b2c20', '#58412c', '#76593b', '#95734d', '#b39064']
CUT = ['#735334', '#a48155', '#cfa976', '#ead09e']
MOSS = ['#2d4721', '#466d31', '#679944', '#8cc058']
CLAY = ['#2d1a13', '#4a2a1c', '#6b3f27', '#8d5836', '#ab7149', '#c58f63', '#dcb086']
BUFF = RAMPS['buffclay7']


def _log_x(c, x0, x1, cy, half, b=BARK, cut=CUT):
 """A log lying across the view, lit along its top, bark furrows running
 along it, the near end sawn and showing its rings."""
 ex = max(2, round(half * 0.6))
 for y in range(int(cy - half), int(cy + half) + 1):
  t = (y + .5 - cy) / half
  if abs(t) > 1: continue
  inset = round(ex * 0.8 * (1 - (1 - t * t) ** .5))
  tone = 5 if t < -0.6 else 4 if t < -0.1 else 3 if t < 0.45 else 2 if t < 0.8 else 1
  for x in range(x0 + inset, x1 + 1):
   c.set(x, y, b[tone])
  if int(y - cy) % 2 == 0 and -0.6 < t < 0.8:
   x = x0 + 2 + jitter(y) % 3
   while x < x1 - ex - 2:
    n = 3 + jitter(x, y) % 4
    for k in range(min(n, x1 - ex - 1 - x)): c.set(x + k, y, b[max(tone - 2, 0)])
    c.set(x + 1, y - 1, b[min(tone + 1, 5)])
    x += n + 2 + jitter(y, x) % 4
 for y in range(int(cy - half), int(cy + half) + 1):
  for x in range(x1 - ex, x1 + ex + 1):
   u, t = (x + .5 - x1) / (ex + .4), (y + .5 - cy) / (half + .4)
   e = u * u + t * t
   if e > 1: continue
   col = (b[1] if u + t > 0.3 else b[3]) if e > 0.62 else cut[0] if e < 0.05 else cut[1] if 0.2 < e < 0.32 else cut[3] if u + t < -0.35 else cut[2]
   c.set(x, y, col)


def seat_log(v=0):
 """0: mossy furrowed fire log. 1: hewn split-timber fireside bench on mortised
 legs. 2: root-flared rustic stump stool."""
 if v == 2:
  c = Canvas(16, 15)
  prof = belly(5, 13, [5.4, 5.5, 5.8, 6.4, 7.0])
  revolve(c, 7.5, prof, BARK, foot=1)
  # Vertical bark furrows & root buttress shade
  for y in range(6, 14):
   for x in (5, 9, 11):
    if c.get(x, y) and (y + x) % 3 != 0:
     c.set(x, y, BARK[1] if x > 8 else BARK[2])
  # Sunlit sawn stump top with crisp growth rings
  for y in range(2, 8):
   for x in range(1, 15):
    u, t = (x + .5 - 7.5) / 5.5, (y + .5 - 5.0) / 2.5
    r = u * u + t * t
    if r > 1: continue
    if r > 0.76: col = BARK[4] if t < 0 else BARK[2]
    elif r < 0.09: col = CUT[0]
    elif 0.30 < r < 0.44: col = CUT[1]
    else: col = CUT[3] if u + t < 0.15 else CUT[2]
    c.set(x, y, col)
  c.set(3, 12, MOSS[1]); c.set(3, 11, MOSS[2]); c.set(4, 12, MOSS[2])
  soft_outline(c, BARK[0], BARK[2])
  return c.image()
 c = Canvas(30, 14)
 if v == 1:
  # Sturdy chamfered split-oak fireside bench matching rustic plank carpentry
  for lx in (5, 22):
   for y in range(8, 13):
    splay = -1 if (lx < 15 and y >= 11) else (1 if (lx > 15 and y >= 11) else 0)
    c.set(lx + splay, y, BARK[4] if y > 8 else BARK[2])
    c.set(lx + 1 + splay, y, BARK[3] if y > 8 else BARK[1])
    c.set(lx + 2 + splay, y, BARK[1])
  # Subtle recessed under-stretcher
  for x in range(8, 22):
   c.set(x, 10, BARK[2]); c.set(x, 11, BARK[1])
  # Sunlit beveled timber plank top + bark-edged apron
  for x in range(2, 28):
   grain = (x * 5) % 9 == 0
   c.set(x, 4, CUT[3] if x < 22 else CUT[2])
   c.set(x, 5, CUT[2] if grain else (CUT[3] if x < 16 else CUT[2]))
   c.set(x, 6, CUT[1] if grain else (CUT[2] if x < 24 else CUT[1]))
   c.set(x, 7, BARK[4] if x < 18 else BARK[3])
   c.set(x, 8, BARK[2] if x < 24 else BARK[1])
  # Tenon peg marks on the plank face & rounded ends
  for px in (6, 23):
   c.set(px, 5, BARK[2])
  for y in range(5, 8):
   c.set(1, y, CUT[2] if y < 7 else BARK[2])
   c.set(28, y, CUT[1] if y < 7 else BARK[1])
 else:
  _log_x(c, 2, 27, 8.5, 4.3)
  # Tiny sunlit moss tuft & knot along the log
  for mx, my, mi in ((6, 5, 2), (7, 5, 3), (8, 6, 1), (15, 5, 2), (16, 5, 3)):
   c.set(mx, my, MOSS[mi])
 soft_outline(c, BARK[0], BARK[2])
 return c.image()


def seat_stone(v=0):
 """Warm sculpted mossy hearth boulders dragged up to the fire; v1 carries
 a soft tanned hide draped over the worn sunlit top."""
 c = Canvas(20, 14)
 ramp = STONE_ALT if v == 2 else STONE
 w, h = [(8.0, 3.6), (7.6, 3.5), (8.4, 3.1)][v]
 block(c, 10, 6.2, w, h, 3, ramp, v + 3)
 # Worn sunlit upper seat facet
 for x in range(int(10 - w * 0.52), int(10 + w * 0.25)):
  c.set(x, 5, ramp[5])
  if x < 10: c.set(x, 4, ramp[5])
 if v == 1:
  hide = HIDE[1]
  for y in range(2, 10):
   for x in range(4, 17):
    u, t = (x + .5 - 10) / 6.3, (y + .5 - 5.4) / 3.2
    if u * u + t * t <= 1 + (jitter(x, y) % 3) * 0.08:
     col = hide[6] if (t < -0.35 and u < 0.15) else (hide[5] if t < 0.1 and u < 0.3 else (hide[4] if u < 0.55 else hide[2]))
     if (x + y * 2) % 7 == 0 and t > -0.2: col = hide[3]
     c.set(x, y, col)
  c.set(4, 9, hide[3]); c.set(5, 10, hide[2])
  c.set(15, 9, hide[2]); c.set(16, 10, hide[1])
 else:
  # Soft mossy tufts nestled along the base & flank
  for mx, my, mi in ([(4, 9, 2), (5, 10, 1), (15, 9, 2)] if v == 0 else [(5, 9, 2), (6, 9, 3), (14, 8, 2)]):
   c.set(mx, my, MOSS[mi])
 soft_outline(c, ramp[0], ramp[2])
 return c.image()


def seat_mat(v=0):
 """A pandanus mat laid on the ground, seen from above: plaited on the
 diagonal, its edge bound and turned under, a dyed band on the third."""
 c = Canvas(26, 11)
 r = [['#5a4a2a', '#7a6a40', '#9c8a58', '#bba970', '#d4c48c'],
      ['#4e3c22', '#6e5634', '#8e744a', '#ab9062', '#c4ab7c'],
      ['#5a4a2a', '#7a6a40', '#9c8a58', '#bba970', '#d4c48c']][v]
 for y in range(1, 10):
  for x in range(1, 25):
   strand = ((x + y) // 2) % 2 ^ ((x - y) // 4) % 2
   c.set(x, y, r[3] if strand else r[2])
   if strand and (x + y) % 2 == 0: c.set(x, y, r[4])
 if v == 2:
  for y in (4, 6):
   for x in range(1, 25): c.set(x, y, '#8a3a24' if (x + y) % 2 else '#a85030')
 c.hline(1, 24, 1, r[4]); c.vline(1, 1, 9, r[4])                    # the bound edge
 c.hline(1, 24, 9, r[1]); c.vline(24, 1, 9, r[1])
 soft_outline(c, r[0], r[2])
 return c.image()


HIDE = [['#2f261c', '#5e5040', '#83745c', '#a09078', '#b8a98e', '#cabda2', '#dcd0b6'],   # scraped, flesh side
        ['#241810', '#4a3020', '#6b4630', '#8a5e40', '#a67854', '#bf9068', '#d4a882'],   # cattle, hair on
        ['#2e2418', '#5a4632', '#806448', '#a3835f', '#bf9f78', '#d6b994', '#e8d0ae']]   # deer, dappled
INK = '#22170f'


def _post(c, x, top, bottom, w, knots=()):
 """A peeled pole, three pixels thick: lit edge, body, shaded edge, then a
 dark keyline down the right."""
 for y in range(top, bottom + 1):
  c.set(x - 1, y, INK); c.set(x, y, w[5]); c.set(x + 1, y, w[4]); c.set(x + 2, y, w[2]); c.set(x + 3, y, INK)
 c.hline(x, x + 2, top - 1, INK)
 for ky in knots:
  c.set(x + 1, ky, w[2]); c.set(x + 2, ky, w[1])
 c.set(x + 1, top, w[5]); c.set(x + 2, top, w[3])     # the cut top


def _bar(c, x0, x1, y, w):
 for x in range(x0, x1 + 1):
  c.set(x, y - 1, INK); c.set(x, y, w[5]); c.set(x, y + 1, w[3]); c.set(x, y + 2, w[1]); c.set(x, y + 3, INK)
 c.vline(x0 - 1, y, y + 2, INK); c.vline(x1 + 1, y, y + 2, INK)
 c.set(x0, y + 1, w[4]); c.set(x1, y + 1, w[2])       # the cut ends


def _lash(c, x, y, r=RAMPS['rope']):
 """Rope wound over a joint: three turns, the top one lit."""
 for k, yy in enumerate(range(y - 1, y + 3)):
  for xx in range(x - 1, x + 4):
   c.set(xx, yy, r[3] if (xx + yy + k) % 3 == 0 else r[2] if k < 2 else r[1])


def _hide_mask(v):
 """A pegged-out hide: a squarish body stretched between the posts, the
 neck at the top bar, forelegs pulled out to the posts, hind legs hanging.
 Edges wander a pixel, as a hide does."""
 parts = [(20, 7.6, 2.4, 1.8), (11.4, 10.0, 2.8, 1.8), (28.6, 10.0, 2.8, 1.8),
          (13.2, 28.6, 2.2, 2.8), (26.8, 28.6, 2.2, 2.8), (20, 29.8, 1.2, 1.8)]
 mask = {}
 for y in range(6, 33):
  for x in range(7, 34):
   u, t = (x + .5 - 20) / 9.2, (y + .5 - 18.2) / 10.6
   best = abs(u) ** 3 + abs(t) ** 3                   # a squarish body
   for cx, cy, rx, ry in parts:
    best = min(best, ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2)
   edge = (jitter(x, y, v) % 5) * 0.05
   if best <= 0.9 + edge: mask[(x, y)] = best
 return mask


def warp_loom(v=0):
 """A warp-weighted loom: two posts and a beam, cloth growing down from the
 top, the warp held taut by rows of clay weights."""
 c = Canvas(34, 40)
 w = RAMPS[WOOD7[1]]
 cloth = [['#5e5440', '#7e7358', '#9e9272', '#bdb18e', '#d6cba8'],
          ['#5a2a20', '#7c3a2a', '#9c5038', '#b86a4c', '#cf8a68'],
          ['#3c4a52', '#51646c', '#6c8088', '#8a9ca2', '#aabbbf']][v]
 for x in (2, 29):                                    # the uprights
  _post(c, x, 2, 39, w, knots=(18, 31))
 _bar(c, 0, 33, 4, w)                                 # the cloth beam
 for y in range(7, 17):                               # the woven cloth
  for x in range(6, 28):
   c.set(x, y, cloth[3] if (x + y) % 2 else cloth[2])
   if y in (10, 11): c.set(x, y, cloth[4] if x % 2 else cloth[1])
 c.hline(6, 27, 17, cloth[1])
 for x in range(6, 28):                               # the warp, down to the weights
  for y in range(18, 33):
   if (x % 2 == 0) or y < 25: c.set(x, y, '#d8cfb4' if x % 2 == 0 else '#b2a98f')
 _bar(c, 5, 28, 24, w)                                # the shed rod
 for k, x in enumerate(range(7, 28, 3)):              # the loom weights
  y = 33 + (k % 2)
  blob(c, [(x, y + 1, 1.7, 1.9)], BUFF)
  c.set(x, y + 1, BUFF[0])                             # the hole the warp runs through
 return c.image()


EARTH = ['#1f1710', '#33261b', '#4a3828', '#624b35', '#7b6045', '#957958', '#ae926e']
WARMSTONE = ['#2a2620', '#403a31', '#5c5447', '#766d5d', '#918776', '#aba190', '#c3baa8']
CLAYCAP = ['#2a2016', '#46382a', '#62503c', '#7c684e', '#958062', '#ab9676', '#bfab8a']


def _paste(c, im, x, y):
 """Lay a finished sprite into a canvas, its foot at (x, y)."""
 px = im.load()
 ox, oy = x - im.width // 2, y - im.height
 for j in range(im.height):
  for i in range(im.width):
   r, g, b, a = px[i, j]
   if a > 200: c.set(ox + i, oy + j, '#%02x%02x%02x' % (r, g, b))


def _apron(c, cx, cy, rx, ry):
 """Trodden clay round the pits, lighter where feet have packed it."""
 for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
  for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
   u, t = (x + .5 - cx) / rx, (y + .5 - cy) / ry
   d = u * u + t * t + (jitter(x // 2, y) % 7) * 0.02
   if d > 1: continue
   tone = 4 if d < 0.5 else 3 if d < 0.85 else 2
   if jitter(x, y // 2) % 11 == 0: tone -= 1
   if jitter(x // 3, y, 5) % 13 == 0: tone += 1
   c.set(x, y, EARTH[tone])


def _rim(c, cx, cy, rx, ry):
 """The pit's lip: packed clay, lit along the near edge where it catches
 the sun, dark along the far edge where it drops away."""
 for y in range(int(cy - ry) - 2, int(cy + ry) + 3):
  for x in range(int(cx - rx) - 2, int(cx + rx) + 3):
   u, t = (x + .5 - cx) / (rx + 1.2), (y + .5 - cy) / (ry + 1.0)
   if u * u + t * t > 1: continue
   c.set(x, y, EARTH[5] if t > 0.35 and u < 0.3 else EARTH[4] if t > -0.3 else EARTH[3])


def _open_pit(c, cx, cy, rx, ry):
 """An open pit: the far wall in bands of subsoil, the near wall hidden,
 the dark coming up from the bottom, a little grain left on the floor."""
 _rim(c, cx, cy, rx, ry)
 from math import hypot
 for y in range(int(cy - ry), int(cy + ry) + 1):
  for x in range(int(cx - rx), int(cx + rx) + 1):
   X, Y = x + .5 - cx, y + .5 - cy
   if hypot(X / rx, Y / ry) > 1: continue
   t = (Y / ry + 1) / 2                               # 0 far lip, 1 near lip
   if t < 0.58:                                       # the far wall, in strata
    band = int(t * 12)
    col = [EARTH[4], EARTH[3], '#8a6a3e', EARTH[3], EARTH[2], '#6e5230', EARTH[2], EARTH[1]][min(band, 7)]
    if jitter(x, y) % 9 == 0: col = EARTH[1]
   else:
    k = min(int((t - 0.58) * 9), 3)
    col = ['#1a130d', '#140f0a', '#0f0b08', '#0b0806'][k]
    if t > 0.62 and abs(X) < rx * 0.4 and (x + y) % 2: col = '#6b5424' if k < 2 else col
   c.set(x, y, col)


def _sealed_pit(c, cx, cy, rx, ry):
 """A pit sealed for the winter: a low dome of clay daubed over it,
 cracked as it dried, a flat stone set on top to mark it."""
 _rim(c, cx, cy, rx, ry)
 blob(c, [(cx, cy - 1.2, rx + 0.6, ry + 1.4)], CLAYCAP)
 for k in range(5):                                   # drying cracks
  x0 = int(cx - rx * 0.6 + k * rx * 0.3); y0 = int(cy - 1 + (k % 2))
  c.set(x0, y0, CLAYCAP[2]); c.set(x0 + 1, y0 + 1, CLAYCAP[2])
 for k, (px, py) in enumerate([(-4, 1), (3, 1.5), (-1, 2.2), (5, -0.5)]):   # pebbles pressed in
  blob(c, [(cx + px, cy + py - 1.5, 1.3, 0.9)], WARMSTONE[2:])


def _wicker_pit(c, cx, cy, rx, ry):
 """A pit in use, under a wicker lid weighted with two stones."""
 _rim(c, cx, cy, rx, ry)
 w = RAMPS['wicker7']
 for y in range(int(cy - ry) - 1, int(cy + ry) + 1):
  for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
   u, t = (x + .5 - cx) / (rx + .8), (y + .5 - cy + .6) / (ry + .6)
   d = u * u + t * t
   if d > 1: continue
   ring = int(d ** 0.5 * 5)                           # coiled, not criss-crossed
   tone = 5 if (ring % 2 == 0) else 3
   if (x + ring * 2) % 4 == 0: tone -= 1
   if u > 0.3: tone -= 1
   if d > 0.8: tone = 2
   c.set(x, y, w[max(1, tone)])
 blob(c, [(cx - rx * 0.45, cy - 0.8, 2.2, 1.5)], WARMSTONE[1:])
 blob(c, [(cx + rx * 0.4, cy + 0.5, 1.9, 1.3)], WARMSTONE[1:])


def grain_pit(v=0):
 """Compact, sculpted rural storage pit dug into a warm earth patch:
 v0 open pit with weighting boulder and coiled harvest basket,
 v1 coiled golden-wicker covered pit with two weighting stones,
 v2 clay-capped winter pit with pebble markers and grain basket."""
 from .vessels import open_basket
 c = Canvas(48, 28)
 cx, cy = 24, 16
 # Soft dappled warm earth mound with irregular organic edges
 for y in range(6, 26):
  for x in range(3, 45):
   u, t = (x + 0.5 - cx) / 19.5, (y + 0.5 - cy) / 8.8
   d = u * u + t * t + (jitter(x // 2, y) % 5) * 0.04
   if d > 1.0: continue
   tone = 5 if (t < 0.1 and d < 0.55) else (4 if d < 0.72 else (3 if d < 0.90 else 2))
   if jitter(x, y) % 9 == 0: tone = max(2, tone - 1)
   c.set(x, y, EARTH[tone])
 # Subtle dark ground rim under front lip of the mound
 for x in range(9, 39):
  if c.get(x, 24): c.set(x, 24, EARTH[1])
 if v == 0:
  _open_pit(c, 22, 14, 9.2, 4.6)
  block(c, 13, 14.5, 4.2, 2.7, 2, STONE, 3)
  block(c, 34, 13.0, 2.8, 1.9, 1, STONE_ALT, 7)
  c.set(11, 16, MOSS[2]); c.set(12, 16, MOSS[1])
  for gx, gy in ((26, 19), (28, 20), (29, 19), (22, 20), (24, 21)):
   c.set(gx, gy, '#e2be58' if (gx + gy) % 2 else '#c49b3c')
  _paste(c, open_basket(3), 31, 26)
 elif v == 1:
  _wicker_pit(c, 23, 14, 10.2, 5.0)
  block(c, 14, 15.5, 3.6, 2.3, 2, STONE, 5)
  block(c, 33, 12.5, 3.2, 2.1, 1, STONE_ALT, 11)
  c.set(12, 17, MOSS[2]); c.set(35, 13, MOSS[2])
  _paste(c, open_basket(4), 16, 26)
 else:
  _sealed_pit(c, 21, 14, 9.5, 4.4)
  block(c, 33, 15.0, 3.8, 2.4, 2, STONE, 9)
  c.set(35, 16, MOSS[2])
  for gx, gy in ((16, 20), (18, 21), (24, 20), (25, 21)):
   c.set(gx, gy, '#e2be58' if gx % 2 else '#c49b3c')
  _paste(c, open_basket(3), 29, 26)
 return c.image()


def pipe_hive(v=0):
 """Egyptian hives: clay pipes laid on their sides and stacked in a mud
 bank, the round ends toward us, each with its small flight hole."""
 c = Canvas(34, 32)
 mud = ['#3a2c1e', '#54402c', '#6e573c', '#8a7050', '#a58a66', '#bfa47e']
 pipe = ['#4a3422', '#6e5036', '#957050', '#b8936c', '#d2b08a']
 cols = 4 if v != 1 else 3
 top, rows = 12, (3 if v != 2 else 2)
 x0, x1 = 2, 2 + cols * 7 + 3
 y1 = top + rows * 6 + 2
 for y in range(top - 10, top):                       # the top of the bank, a pipe's length deep
  for x in range(x0 + (y == top - 10), x1 + 1 - (y == top - 10)):
   c.set(x, y, mud[4] if y == top - 10 else mud[5] if y == top - 1 else mud[4] if jitter(x, y) % 6 else mud[3])
 for k in range(5):
  x, y = x0 + 3 + jitter(k, 7) % (x1 - x0 - 5), top - 8 + jitter(k, 9) % 6
  c.set(x, y, mud[2]); c.set(x + 1, y, mud[3])
 c.rect(x0, top, x1, y1, mud[2])                      # the face
 for x in range(x0, x1 + 1):
  if jitter(x) % 4 == 0: c.set(x, top + 1 + jitter(x, 1) % (y1 - top - 1), mud[1])
 for r in range(rows):
  for k in range(cols - (r % 2 == 1 and v == 1)):
   px = x0 + 5 + k * 7 + (3 if r % 2 else 0)
   if px > x1 - 3: continue
   py = top + 3 + r * 6
   for y in range(py - 3, py + 4):
    for x in range(px - 3, px + 4):
     u, t = (x + .5 - px) / 3.2, (y + .5 - py) / 3.2
     d = u * u + t * t
     if d > 1: continue
     c.set(x, y, pipe[4] if d > 0.55 and (u + t) < -0.2 else pipe[3] if d > 0.55 else pipe[1] if d > 0.18 else '#140d08')
 c.hline(x0, x1, y1 + 1, mud[1])
 soft_outline(c, mud[1], mud[3])
 return c.image()


ANCIENT = {
 'seat-log': seat_log,
 'seat-stone': seat_stone,
 'seat-mat': seat_mat,
 'warp-loom': warp_loom,
 'grain-pit': grain_pit,
 'pipe-hive': pipe_hive,
}
