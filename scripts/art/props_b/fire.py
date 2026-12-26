"""Open fires in their regional forms, eight flame frames each.

The flame is drawn from a few tongues whose heights run on whole harmonics of
the eight-frame cycle, so the loop closes without a jump. Smoke and night
light are the renderer's; nothing here is part-transparent.
"""
from math import cos, pi, sin
from .core import Canvas, RAMPS, blob, jitter, soft_outline, grass, draw_grid, ramp_keys
from .workshop import WOOD7

FRAMES = 8
# outer crimson, rich orange, warm gold, pale luminous core
FLAME = ['#8c2b14', '#d4511a', '#f28b24', '#fbd04e', '#fff6c2']
EMBER = ['#451c10', '#7e2a13', '#c44519', '#f07d24', '#ffd066']
ASH = ['#2c221b', '#413329', '#5a493c', '#736050', '#8f7b68']
# Warm sun-baked river cobbles (never cold blue-grey) with a warmer ochre alternate.
STONE = ['#2c241d', '#493e34', '#685b4d', '#867867', '#a49682', '#c0b39e', '#dad0bd']
STONE_ALT = ['#2f231b', '#523f30', '#755c46', '#967a5e', '#b49879', '#ceb496', '#e3ceae']
CHAR = ['#211711', '#38271c', '#573d2a', '#78553b', '#9a714f']
FIREWOOD = ['#2b1c12', '#4c3220', '#6e492e', '#946540', '#b88558', '#d6aa7c']

FLAME_EDGE = '#6e2212'


def flame(c, cx, base, width, height, frame, seed=0, tongues=3):
 """A fire's flame: tongues that swell above the fuel and curl to a point,
 a pale luminous core low in the middle, softly rimmed above the coals."""
 ph = 2 * pi * frame / FRAMES
 spots = []
 for k in range(tongues):
  u = (k - (tongues - 1) / 2) / max((tongues - 1) / 2, 1) if tongues > 1 else 0
  a = seed * 1.7 + k * 2.3
  h = height * (1 - 0.28 * abs(u)) * (0.85 + 0.1 * sin(ph + a) + 0.06 * sin(2 * ph + a * 1.3))
  lean = 0.9 * sin(ph + a * 0.7) + u * 2.0
  spots.append((cx + u * width * 0.52, h, width * (0.74 - 0.20 * abs(u)), lean, a))
 body = {}
 top = int(base - height * 1.2) - 2
 for y in range(top, base + 1):
  for x in range(int(cx - width * 2) - 2, int(cx + width * 2) + 3):
   heat = 0
   for tx, h, hw, lean, a in spots:
    d = base - y + 0.5
    if d < 0 or d > h: continue
    t = d / h
    half = hw * (1 - t) ** 1.02 * (0.86 + 0.64 * sin(pi * t)) + 0.45
    mid = tx + lean * t * t + 1.2 * t * sin(4.0 * t + ph + a)
    v = 1 - abs(x + 0.5 - mid) / half
    if v > 0: heat = max(heat, v * (1 - 0.34 * t))
   if heat <= 0: continue
   qx, qy = (x + .5 - cx) / (width * 0.85), (base - height * 0.22 - y) / (height * 0.38)
   core = 1 - (qx * qx + qy * qy) ** 0.5
   val = heat * 0.55 + max(core, 0) * 0.78
   body[(x, y)] = 0 if val < 0.2 else 1 if val < 0.42 else 2 if val < 0.67 else 3 if val < 0.90 else 4
 tx, h, hw, lean, a = max(spots, key=lambda s: s[1])
 if frame % 4 in (1, 2):
  y = int(base - h - 2 - frame % 2); x = int(tx + lean + 1.2 * sin(4.0 + ph + a))
  body[(x, y)] = 2; body[(x, y - 1)] = 1
 for (x, y), i in body.items():
  c.set(x, y, FLAME[i])
 # Warm tinted rim only on the upper tongues (keeps base glowing softly into the coals).
 for (x, y) in list(body):
  if y >= base - 2: continue
  for dx, dy in ((1, 0), (-1, 0), (0, -1)):
   if (x + dx, y + dy) not in body: c.set(x + dx, y + dy, FLAME_EDGE)


def sparks(c, cx, base, height, frame, seed=0, n=3):
 """Sparks climbing above the fire, each on its own place in the cycle."""
 for k in range(n):
  f = (frame + k * 3 + seed) % FRAMES
  x = cx + ((jitter(k, seed) % 7) - 3) + (f // 3) * (1 if k % 2 else -1)
  y = base - height - 2 - f * 2
  if f < 6: c.set(x, y, FLAME[4] if f < 2 else FLAME[3] if f < 4 else FLAME[2])


def embers(c, cells, frame):
 for i, (x, y) in enumerate(cells):
  k = (i * 3 + frame) % FRAMES
  c.set(x, y, EMBER[4] if k in (0, 1) else EMBER[3] if k in (2, 5) else EMBER[2])


def block(c, x, y, w, h, face, ramp=STONE, seed=0):
 """A sculpted river cobble seen from 3/4 above: sunlit rounded crown, rich
 shaded face, and warm tinted umber outline so adjacent stones separate crisply."""
 j = jitter(int(x), int(y), seed)
 mask = {}
 for yy in range(int(y - h) - 1, int(y + h + face) + 2):
  for xx in range(int(x - w) - 1, int(x + w) + 2):
   u = (xx + .5 - x) / w
   tv = (yy + .5 - y) / h
   if u * u + tv * tv <= 1:
    tone = 6 if (u < -0.22 and tv < 0.0) else 5 if u < 0.12 and tv < 0.35 else 4 if u < 0.55 else 3
    if u * u + tv * tv > 0.65 and tv > 0.25: tone = min(tone, 3)
    if (xx * 3 + yy + j) % 13 == 0: tone = max(2, tone - 1)
    mask[(xx, yy)] = ramp[tone]
   elif abs(u) <= 1 and y <= yy + .5 <= y + face + h * (1 - u * u) ** 0.5:
    mask[(xx, yy)] = ramp[3] if u < -0.35 else ramp[2] if u < 0.45 else ramp[1]
 for (xx, yy), col in mask.items(): c.set(xx, yy, col)
 for (xx, yy) in mask:
  for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
   if (xx + dx, yy + dy) not in mask:
    c.set(xx + dx, yy + dy, ramp[0] if dy >= 0 or dx > 0 else ramp[1])


def stone(c, x, y, rx, ry, ramp=STONE):
 block(c, x, y, rx, ry, max(1, int(ry * 0.85)), ramp)


def ring(c, cx, cy, rx, ry, n, size, ramp=STONE, back=True, seed=0):
 """The half of a river-cobble fire ring behind (back) or in front of the fire,
 alternating warm stone ramps so the kerb reads as gathered natural cobbles."""
 stones = []
 for k in range(n):
  a = 2 * pi * (k + 0.5) / n + seed * 0.3
  if (sin(a) < 0) != back: continue
  j = jitter(k, seed)
  s = size * (0.88 + (j % 4) * 0.08)
  r = STONE_ALT if (ramp is STONE and (k + seed) % 3 == 0) else ramp
  stones.append((cy + ry * sin(a), cx + rx * cos(a), s, r))
 for y, x, s, r in sorted(stones, key=lambda o: o[0]):
  block(c, x, y, s, s * 0.62, max(2, int(s * 0.6)), r, seed + int(x))


def ash_bed(c, cx, cy, rx, ry):
 """Dark char-and-ash hearth floor with a warm glowing ember core in the center."""
 for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
  for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
   u, v = (x + .5 - cx) / rx, (y + .5 - cy) / ry
   r = u * u + v * v
   if r > 1: continue
   if r < 0.22:
    col = EMBER[2] if (x + y) % 2 else EMBER[1]
   elif r < 0.48:
    col = EMBER[0] if (x * 3 + y) % 3 else EMBER[1]
   else:
    col = ASH[0] if r < 0.68 else ASH[1] if r < 0.86 else ASH[2] if jitter(x, y) % 3 else ASH[3]
   c.set(x, y, col)


def log(c, x0, y0, x1, y1, ramp=FIREWOOD, thick=2, char=0.45):
 """A split firewood log: sunlit warm bark on top, pale cut heartwood at the
 outer end, and glowing charred black-orange wood where it enters the fire."""
 n = max(abs(x1 - x0), abs(y1 - y0), 1)
 for i in range(n + 1):
  x = round(x0 + (x1 - x0) * i / n); y = round(y0 + (y1 - y0) * i / n)
  burnt = i > n * (1 - char)
  for k in range(thick):
   tone = (4 if k == 0 else 3 if k < thick - 1 else 1) if thick > 2 else (4 if k == 0 else 2)
   c.set(x, y + k, CHAR[min(tone, 2)] if burnt else ramp[min(tone, len(ramp) - 1)])
  if burnt and i % 3 == 0: c.set(x, y + thick - 1, EMBER[3])
 if thick > 2:
  for k in range(thick): c.set(x0, y0 + k, '#e8cda0' if 0 < k < thick - 1 else '#9e794f')


def _out(c, flame_top, cx=None, cy=None):
 """Anchored on the middle of the fire bed rather than the canvas foot, so
 the ring sits on its own cell and seats fit round it."""
 im = c.image()
 im.info['own'] = True
 im.info['shadowMinY'] = flame_top + c.PAD
 if cy is not None:
  im.info['anchor'] = [int(cx) + c.PAD, int(cy) + 6 + c.PAD]
 return im


def hearth(v=0, frame=0):
 """The domestic open hearth: warm river cobbles round crossed split logs,
 glowing coals, and lively Stardew flames."""
 c = Canvas(52, 38)
 cx, cy = 26, 25
 ring(c, cx, cy, 19.2, 6.8, 12, 3.8, back=True, seed=1)
 ash_bed(c, cx, cy, 14.5, 5.0)
 log(c, 1, 25, 23, 24, thick=3, char=0.45)
 log(c, 50, 25, 29, 24, thick=3, char=0.45)
 log(c, 16, 28, 34, 23, thick=2, char=0.55)
 flame(c, cx, 25, 7.2, 18, frame, seed=0, tongues=4)
 embers(c, [(17, 26), (21, 27), (26, 26), (30, 27), (34, 26), (22, 24), (29, 25)], frame)
 sparks(c, cx, 25, 16, frame, seed=0, n=3)
 ring(c, cx, cy + 0.6, 19.2, 6.8, 12, 3.5, back=False, seed=1)
 # Subtle warm firelight bounce on inner cobble rims facing the flames
 for fx, fy in ((12, 24), (16, 20), (35, 20), (40, 24), (22, 29), (30, 29)):
  c.set(fx, fy, '#b57b4a')
 return _out(c, 20, cx, cy)


def _hollow(c, cx, cy, rx, ry, rim='#4a3b2c', floor='#3a2e24'):
 """A scooped fire bed: a darker floor inside a trodden lip."""
 for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
  for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
   u, t = (x + .5 - cx) / rx, (y + .5 - cy) / ry
   r = u * u + t * t
   if r <= 1: c.set(x, y, rim if r > 0.62 else floor)


def camp_hearth(v=0, frame=0):
 """A hunter's or herder's fire in a scooped hollow, warm river stones banked
 round it to hold the heat and forked stakes carrying a roasting spit."""
 c = Canvas(40, 42)
 cx, cy = 20, 32
 _hollow(c, cx, cy, 16, 7)
 ring(c, cx, cy, 13, 5.5, 7, 4.3, back=True, seed=2)
 ash_bed(c, cx, cy, 9.5, 4.2)
 log(c, 10, 31, 18, 33, thick=3); log(c, 30, 31, 22, 33, thick=3)
 flame(c, cx, 32, 6.2, 24, frame, seed=1, tongues=4)
 embers(c, [(14, 34), (18, 35), (21, 33), (24, 35), (26, 34), (17, 33), (23, 34)], frame)
 sparks(c, cx, 32, 24, frame, seed=1, n=4)
 w = RAMPS[WOOD7[2]]
 for px in (4, 36):
  c.vline(px, 20, 33, w[4]); c.vline(px + 1, 20, 33, w[2])
  c.set(px - 1, 19, w[4]); c.set(px + 2, 19, w[2])
 c.hline(3, 38, 20, w[5]); c.hline(3, 38, 21, w[2])
 meat = ['#3b1c14', '#5e2b1c', '#83402a', '#a45a38', '#c07a50']
 blob(c, [(20, 22.5, 5, 2.6)], meat)
 ring(c, cx, cy + 0.5, 13, 5.5, 7, 3.9, back=False, seed=2)
 return _out(c, 24, *(20, 32))


def communal_hearth(v=0, frame=0):
 """The village gathering bonfire: chunky warm river cobbles, glowing ember bed,
 crossed split firewood logs, and bright unobstructed roaring flames."""
 c = Canvas(52, 44)
 cx, cy = 26, 32
 # Subtle scorched earth halo peeking just under the outer cobbles
 _hollow(c, cx, cy + 0.5, 21.5, 8.8, rim='#5c4530', floor='#3e2d20')
 ring(c, cx, cy, 19.2, 7.8, 12, 4.2, back=True, seed=3)
 ash_bed(c, cx, cy, 15.2, 6.0)
 # Crossed split firewood logs radiating cleanly into the glowing heart
 log(c, 10, 29, 24, 32, thick=3, char=0.52)
 log(c, 42, 29, 28, 32, thick=3, char=0.52)
 log(c, 15, 34, 29, 29, thick=3, char=0.48)
 log(c, 37, 34, 23, 29, thick=3, char=0.48)
 flame(c, cx, 32, 8.8, 25, frame, seed=2, tongues=5)
 embers(c, [(17, 33), (21, 34), (25, 33), (29, 34), (33, 33), (22, 31), (27, 31), (31, 32), (19, 32)], frame)
 sparks(c, cx, 29, 24, frame, seed=2, n=5)
 ring(c, cx, cy + 0.6, 19.2, 7.8, 12, 3.9, back=False, seed=3)
 # Warm firelight bounce kissing the inner faces of the river cobbles
 for fx, fy in ((11, 31), (16, 26), (36, 26), (41, 31), (20, 36), (32, 36)):
  c.set(fx, fy, '#bf8049')
 return _out(c, 24, cx, cy)


def long_fire(v=0, frame=0):
 """A northern long hearth: a stone-kerbed trench of fire the length of a
 hall floor, logs laid end to end along it."""
 c = Canvas(72, 44)
 cx, cy = 36, 34
 k = STONE
 back = [(x, cy - 5, 3.4) for x in range(6, 67, 6)]
 front = [(x + 3, cy + 5, 3.2) for x in range(5, 64, 6)]
 for i, (x, y, s) in enumerate(back): block(c, x, y, s, s * 0.6, 2, STONE_ALT if i % 3 == 0 else k, x)
 for x, y, s in [(3, cy, 3.4), (69, cy, 3.4)]: block(c, x, y, s * 0.8, s * 0.8, 2, k, x)
 for y in range(cy - 3, cy + 4):
  for x in range(7, 66):
   c.set(x, y, EMBER[1] if abs(y - cy) < 2 and (x + y) % 3 == 0 else ASH[0] if abs(y - cy) < 2 else ASH[1] if jitter(x, y) % 3 else ASH[2])
 for x0 in (9, 27, 45):
  log(c, x0, cy, x0 + 17, cy - 1, thick=3)
 for i, fx in enumerate((18, 36, 54)):
  flame(c, fx, cy + 1, 5.0 if i != 1 else 6.0, 17 if i != 1 else 22, frame, seed=i + 3, tongues=3)
 embers(c, [(x, cy + 2 - (x % 3 == 0)) for x in range(10, 64, 4)], frame)
 sparks(c, 36, cy + 1, 22, frame, seed=4, n=4)
 for i, (x, y, s) in enumerate(front): block(c, x, y, s, s * 0.6, 2, STONE_ALT if i % 3 == 1 else k, x + 1)
 return _out(c, 24, *(36, 34))


def council_fire(v=0, frame=0):
 """A woodland people's fire: long logs laid like the spokes of a wheel and
 pushed inward as they burn, in a ring of trodden earth. No kerb."""
 c = Canvas(56, 50)
 cx, cy = 28, 38
 _hollow(c, cx, cy, 24, 10, rim='#6a5a3c', floor='#5e4d34')
 ash_bed(c, cx, cy, 11.5, 4.8)
 w = RAMPS[WOOD7[0]]
 bark = [w[0], w[1], w[2], w[3], w[4], w[5]]
 spokes = [(5, 35), (11, 30), (45, 30), (51, 35)]
 for x, y in spokes: log(c, x, y, cx + (x - cx) // 4, cy - 2 + (y - cy) // 4, ramp=bark, thick=4, char=0.35)
 c.set(4, 35, bark[3]); c.set(52, 35, bark[2])
 flame(c, cx, 38, 8.5, 28, frame, seed=5, tongues=4)
 embers(c, [(22, 40), (26, 41), (30, 40), (34, 41), (24, 39), (32, 39)], frame)
 sparks(c, cx, 38, 28, frame, seed=5, n=5)
 for x, y in [(12, 47), (44, 47)]:
  log(c, x, y - 2, cx + (x - cx) // 4, cy + 1, ramp=bark, thick=4, char=0.35)
 return _out(c, 26, *(28, 38))


def earth_oven(v=0, frame=0):
 """A Pacific earth oven: food on hot stones under a dome of leaves and
 earth, steam finding its way out, and beside it the fire heating the next
 load of stones."""
 c = Canvas(58, 44)
 leaf = ['#1c2e17', '#2a4420', '#3c5e2a', '#527a35', '#6c9642', '#8cb356']
 earth = ['#2a1f16', '#3c2d22', '#54402f', '#6e5640', '#8a6f52', '#a38866']
 blob(c, [(22, 34, 18, 9)], earth)
 for k, (x, y, rx, a) in enumerate([(8, 38, 5, 1), (15, 41, 6, 0), (27, 41, 6, 0),
                                    (36, 38, 5, -1), (10, 30, 4, 1), (33, 30, 4, -1)]):
  for i in range(-rx, rx + 1):
   yy = y + (i * a) // 3
   half = max(1, round(2.2 * (1 - (i / (rx + 1)) ** 2)))
   for j in range(-half, half + 1):
    c.set(x + i, yy + j, leaf[4] if j < 0 else leaf[3] if j == 0 else leaf[2])
   c.set(x + i, yy, leaf[5] if i % 2 else leaf[4])
 for k, (sx, sy) in enumerate([(13, 27), (22, 25), (31, 28)]):
  for i in range(2):
   f = (frame + k * 3 + i * 4) % FRAMES
   yy = sy - f * 2
   xx = sx + round(1.5 * sin(f * 0.8 + k))
   col = '#e2e0d8' if f < 3 else '#c8c6be' if f < 6 else '#a9a79f'
   if f < 7:
    c.rect(xx, yy - 1, xx + 1, yy, col)
    if f < 4: c.set(xx - 1, yy, col)
 cx, cy = 48, 37
 ash_bed(c, cx, cy, 7, 3)
 flame(c, cx, 36, 4.2, 16, frame, seed=6, tongues=3)
 for x, y in [(43, 37), (47, 38), (51, 37), (45, 40), (50, 40)]:
  block(c, x, y, 2.4, 1.5, 1, STONE, x)
 sparks(c, cx, 36, 16, frame, seed=6, n=2)
 return _out(c, 26, *(30, 36))


def three_stone(v=0, frame=0):
 """Human-scaled three-stone cooking hearth: three warm sculpted hearthstones,
 long sticks fed in from three sides, lively flames, and a burnished clay pot
 with curved handles and simmering steam."""
 from .core import belly, revolve
 c = Canvas(54, 38)
 cx, cy = 27, 30
 ash_bed(c, cx, cy, 13.5, 4.8)
 # Firewood sticks pushed inward from left, right, and front with pale cut ends
 log(c, 1, 29, 22, 30, thick=3, char=0.38)
 log(c, 53, 29, 32, 30, thick=3, char=0.38)
 log(c, 23, 35, 27, 31, thick=2, char=0.52)
 # Rear warm hearthstone
 block(c, cx, 24, 4.0, 2.4, 3, STONE_ALT, 1)
 # Flames licking up behind/around the lower pot belly
 flame(c, cx - 6, 30, 3.4, 11, frame, seed=1, tongues=2)
 flame(c, cx + 6, 30, 3.4, 11, frame, seed=4, tongues=2)
 embers(c, [(20, 31), (24, 32), (27, 32), (30, 32), (34, 31), (27, 30)], frame)
 # Hand-thrown burnished terracotta cooking pot (human-scaled, revolved with soot base + ear handles)
 clay = ['#361b12', '#5b2e1c', '#824327', '#a95c36', '#ca784a', '#e39a68', '#f5c090']
 prof = belly(13, 27, [5.4, 7.6, 8.6, 8.2, 6.6, 4.6])
 pot_c = Canvas(54, 38)
 revolve(pot_c, cx - 0.5, prof, clay, foot=1, rimlight=True)
 for y in range(23, 29):
  for x in range(cx - 9, cx + 9):
   if pot_c.get(x, y):
    if y >= 26 or (y >= 24 and (x + y) % 2 == 0):
     pot_c.set(x, y, clay[0] if y >= 27 else clay[1])
 for y in range(11, 16):
  for x in range(cx - 7, cx + 7):
   u, t = (x + 0.5 - cx) / 5.6, (y + 0.5 - 13.0) / 2.0
   r = u * u + t * t
   if r <= 1.0:
    if r > 0.52:
     pot_c.set(x, y, clay[6] if (t < 0.0 and u < 0.25) else clay[4] if t < 0.35 else clay[2])
    else:
     pot_c.set(x, y, clay[0])
 for side in (-1, 1):
  hx = cx + side * 8 + (0 if side > 0 else -1)
  pot_c.set(hx, 15, clay[4 if side < 0 else 2])
  pot_c.set(hx + side, 16, clay[5 if side < 0 else 3])
  pot_c.set(hx + side, 17, clay[3 if side < 0 else 2])
  pot_c.set(hx + side, 18, clay[2 if side < 0 else 1])
  pot_c.set(hx, 19, clay[1])
 soft_outline(pot_c, clay[0], clay[2])
 for (px, py), col in pot_c.px.items():
  c.set(px, py, col)
 # Gentle rising pale cooking steam wisps above mouth
 for i, (sx, sy) in enumerate([(26, 9), (28, 6), (27, 3)]):
  if (i + frame) % 4 != 3:
   ox = [0, 1, 0, -1][(i + frame) % 4]
   c.set(sx + ox, sy - (frame % 2), '#ece8dc' if i == 0 else '#d4d0c2')
 # Two front hearthstones framing the pot & front flame lick
 block(c, cx - 8.5, 30.5, 4.2, 2.5, 3, STONE, 2)
 block(c, cx + 8.5, 30.5, 4.2, 2.5, 3, STONE_ALT, 3)
 flame(c, cx, 33, 3.0, 8, frame, seed=2, tongues=2)
 return _out(c, 22, cx, cy)


FIRES_B = {
 'hearth': hearth,
 'camp-hearth': camp_hearth,
 'communal-hearth': communal_hearth,
 'long-fire': long_fire,
 'council-fire': council_fire,
 'earth-oven': earth_oven,
 'three-stone-hearth': three_stone,
}


# Ovens and stoves, drawn by hand. Digits are the clay, brick or mud, a-e the
# fire inside: EMBER when lit, ASH in the cold frame the renderer shows when
# the household is not cooking. A-G is the iron plate.
TANNUR = [
 "......456666554......",
 "....4566666666554....",
 "...456cddeeeddc543...",
 "..456bcdddddddcb542..",
 "..556abbcccccbba432..",
 "..45566aabbbaa65432..",
 "..45566666655543321..",
 "..34455555444332211..",
 "..45555554443332211..",
 "..45556554443332212..",
 ".3455565544433322121.",
 ".3344444433332221110.",
 ".3455555444333222121.",
 ".3445554443332221111.",
 ".3445544322233322110.",
 ".34455443bcb33322110.",
 ".3344443adeda3222110.",
 "..3333332aaa2221100..",
 "...123333322221101...",
 ".....11111111111.....",
]

BANKED_TANNUR = [
 "..456666666666666555554..",
 ".45666666666666655555543.",
 "4566666456666654555555543",
 "45666645cddeeeddc54555543",
 "4566655bcdddddddcb4555543",
 "455555 5abbcccccbba4555543".replace(' ', ''),
 "455555456aabbbaa654555543",
 "4555554566666665543555543",
 "4555555544444444455555543",
 "4555555555555555555544432",
 "3444444444444433333333221",
 "3454444444443333333333221",
 "34444444422aaa22332333221",
 "3444444442aaaaa2333233221",
 "3444454442bcdcb2333333221",
 "3444444442cdedc2333333221",
 "2333333332bcdcb2222222111",
 "1233333332abbba2222221110",
]

BRICK_STOVE = [
 "CDEEEEEEEEEEEEEEEEDCB",
 "DFFFFFFFFFFFFFCCCCEDC",
 "DFFFFFFFFFFFFCDEEDCDC",
 "DEFFFFFFFFFFFCDDDDCDC",
 "DEEEEEEEEEEEEECCCCEDC",
 "DEEEEEEEEEEEEEEEEEDDC",
 "CDDDDDDDDDDDDDDDDDDCB",
 "444454444443333433221",
 "444454444443333433221",
 "666666666665555555443",
 "444444445443333334221",
 "44444442aaa2333334221",
 "6666662aaaaa255555443",
 "4444442bcdcb233343221",
 "4544442cdedc233343221",
 "6666662bcdcb255555443",
 "4444542bcdcb233433221",
 "3333332abbba222222111",
 "122222222222222221110",
]

CHARCOAL_STOVE = [
 "....4566654....",
 "..45cddeedc54..",
 ".45bcddeddcb54.",
 "456abcccccba543",
 "455666666655432",
 "345555544443321",
 "345555544433221",
 "3455542aaa23221",
 "345552bcdcb2221",
 "345552cdedc2221",
 "234442bcdcb2211",
 ".23442abbba211.",
 "..12222222221..",
]

KETTLE = [
 ".....45......",
 "...356653....",
 "..23444432...",
 ".3566666543..",
 "45666665443.5",
 "456666554434.",
 "455665544333.",
 ".3445544332..",
 "..23333221...",
 "...111111....",
]

KETTLE_HANDLE = [
 "...22222.....",
 "..2.....2....",
 "..2.....2....",
]

OVEN_LOOKS = {
 'tannur': [('buffclay7', TANNUR), ('sandstone', BANKED_TANNUR), ('redearth7', TANNUR)],
 'stove': [('tile', BRICK_STOVE, 'iron7', 'iron7'), ('terracotta7', CHARCOAL_STOVE, None, 'brasspot7'),
           ('granite', BRICK_STOVE, 'iron7', 'blackiron7')],
}


def _glow(rows, at):
 return [(at[0] + x, at[1] + y) for y, r in enumerate(rows) for x, ch in enumerate(r) if ch in 'de']


def tannur(v=0, frame=0):
 """A clay oven, freestanding or banked into a mud platform. Flatbread is
 slapped on the inner wall; the small hole at the foot draws the air."""
 ramp, rows = OVEN_LOOKS['tannur'][v]
 body = RAMPS[ramp]
 lit = frame != 'out'
 c = Canvas(len(rows[0]), len(rows) + 8)
 draw_grid(rows, ramp_keys(body, EMBER if lit else ASH), c, (0, 8))
 soft_outline(c, body[0], body[2])
 if lit:
  cx = len(rows[0]) / 2
  embers(c, _glow(rows[4:], (0, 12)), frame * 2)
  flame(c, cx, 12 + (0 if rows is TANNUR else 1), 3.2, 8, frame * 2, tongues=2)
 return _stand(c, len(rows[0]) // 2, len(rows) + 8, 8)


def stove(v=0, frame=0):
 """A brick stove with an iron plate and a hob, or a clay charcoal stove
 holding the kettle on its rim. The fire is fed through the arch in front."""
 ramp, rows, plate, metal = OVEN_LOOKS['stove'][v]
 body = RAMPS[ramp]
 lit = frame != 'out'
 top = 9
 c = Canvas(len(rows[0]), len(rows) + top)
 draw_grid(rows, ramp_keys(body, EMBER if lit else ASH, RAMPS[plate] if plate else None), c, (0, top))
 soft_outline(c, body[0], body[2])
 metal = RAMPS[metal]
 kettle = Canvas(13, 13)
 draw_grid(KETTLE, ramp_keys(metal), kettle, (0, 3))
 soft_outline(kettle, metal[0], metal[2])
 draw_grid(KETTLE_HANDLE, ramp_keys(metal), kettle)
 # It stands on the plate or the rim: its foot three rows into the top.
 at = (1, top + 3 - 12)
 for (x, y), col in kettle.px.items(): c.set(at[0] + x, at[1] + y, col)
 if lit: embers(c, _glow(rows, (0, top)), frame * 2)
 return _stand(c, len(rows[0]) // 2, len(rows) + top, at[1])


def _stand(c, cx, foot, top):
 im = c.image()
 im.info['own'] = True
 im.info['anchor'] = [cx + c.PAD, foot + c.PAD]
 im.info['shadowMinY'] = top + c.PAD
 return im


FIRES_B['tannur'] = tannur
FIRES_B['stove'] = stove
# Fires that draw a cold frame, `-out`, for when the household is not cooking.
COLD = {'tannur', 'stove'}
