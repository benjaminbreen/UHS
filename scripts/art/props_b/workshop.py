"""Workshop furniture: anvil, bench, chest, loom. ~17 source pixels to a metre."""
from .core import Canvas, RAMPS, WOOD, jitter, dither, grass
from .solid import K, lathe


WOOD7 = ['oak7', 'walnut7', 'ash7']


def streak(c, a, b, y, ramp, tone):
 """Grain runs with the board. Scattered single pixels read as dirt, not wood."""
 x = a + jitter(y) % 5
 while x <= b:
  run = 2 + jitter(x, y) % 4
  if jitter(x * 3, y) % 3 == 0:
   shade = ramp[max(tone - 1, 1)] if jitter(x, y * 2) % 2 else ramp[min(tone + 1, 6)]
   for i in range(run):
    if x + i <= b: c.set(x + i, y, shade)
  x += run + 2 + jitter(y, x) % 3


def chest(v=0):
 """A bound trunk seen square on: domed lid, plank courses, iron and rivets.

 Front elevation, not three-quarter: a chest this size is read off its face,
 and the receding side only eats pixels that the grain and the ironwork want.
 """
 c = Canvas(30, 24)
 w = RAMPS[WOOD7[v]]
 m = RAMPS['iron7']
 br = RAMPS['brass7']
 x0, x1 = 2, 27
 lid_top, lid_base, foot = 1, 11, 21
 for y in range(lid_top, lid_base):               # the domed lid
  t = (y - lid_top) / (lid_base - 1 - lid_top)
  inset = 3 if t < .10 else 2 if t < .24 else 1 if t < .44 else 0
  tone = 6 if t < .18 else 5 if t < .42 else 4 if t < .70 else 3
  c.hline(x0 + inset, x1 - inset, y, w[tone])
  streak(c, x0 + inset, x1 - inset, y, w, tone)
 for y in (lid_top + 3, lid_top + 6):             # lid board joints
  c.hline(x0 + 1, x1 - 1, y, w[2])
 c.hline(x0 + 3, x1 - 3, lid_top, w[6])
 c.hline(x0, x1, lid_base, m[0])                  # the lid's shut line
 c.hline(x0, x1, lid_base + 1, w[5])
 for y in range(lid_base + 1, foot):              # the body, three courses
  band = (y - lid_base - 1) // 3
  tone = 5 - band
  c.hline(x0, x1, y, w[tone])
  streak(c, x0, x1, y, w, tone)
  if (y - lid_base - 1) % 3 == 0 and y > lid_base + 1: c.hline(x0, x1, y, w[2])
 c.rect(x0 - 1, foot, x1 + 1, foot + 1, w[3])     # the plinth it stands on
 c.hline(x0 - 1, x1 + 1, foot, w[5]); c.hline(x0 - 1, x1 + 1, foot + 1, w[1])
 for sx in (6, 22):                               # iron straps, lid to floor
  for y in range(lid_top + 1, foot + 1):
   c.vline(sx, y, y, m[5]); c.vline(sx + 1, y, y, m[3]); c.vline(sx + 2, y, y, m[1])
  c.set(sx, lid_top + 1, m[6]); c.hline(sx, sx + 2, foot + 1, m[0])
  for ry in (lid_top + 2, lid_base - 2, lid_base + 4, foot - 2):
   c.set(sx, ry, m[2]); c.set(sx + 1, ry, m[6]); c.set(sx + 2, ry, m[0])
 for cx, cy in [(x0, lid_base + 1), (x1 - 2, lid_base + 1), (x0, foot - 3), (x1 - 2, foot - 3)]:
  c.rect(cx, cy, cx + 2, cy + 2, m[3])            # corner plates
  c.set(cx + 1, cy + 1, m[5])
 c.rect(12, lid_base - 3, 17, lid_base + 6, m[3])  # the lock plate, hasp down
 c.rect(13, lid_base - 2, 16, lid_base + 5, m[4])
 c.hline(13, 16, lid_base - 2, m[6])
 c.rect(13, lid_base + 1, 16, lid_base + 4, br[4])
 c.set(14, lid_base + 2, br[6]); c.set(15, lid_base + 3, br[1])
 c.set(14, lid_base + 3, m[0]); c.set(15, lid_base + 2, br[5])
 for hx in (9, 20):                                # lid hinges
  c.rect(hx, lid_base - 2, hx + 1, lid_base + 1, m[3]); c.set(hx, lid_base, m[6])
 c.rim(m)
 return c.image()


def bench(v=0):
 """A plank bench about 2.2 m long and knee high."""
 c = Canvas(52, 17)
 w = RAMPS[WOOD7[v]]
 x0, x1, dx, dy = 0, 46, 5, 4
 seat = 5
 for lx, back in [(3, False), (40, False), (9, True), (46, True)]:
  top = seat + (1 if back else 3)
  base = 14 if back else 16
  for y in range(top, base + 1):
   c.set(lx, y, w[3] if back else w[4])
   c.set(lx + 1, y, w[4] if back else w[5])
   c.set(lx + 2, y, w[1] if back else w[2])
   if jitter(lx, y) % 5 == 0: c.set(lx + 1, y, w[3])
  c.hline(lx, lx + 2, base, w[0])
 for i in range(dx):                              # the seat's top face
  shade = 6 if i < 2 else 5
  for x in range(x0 + 1 + i, x1 + 1 + i):
   c.set(x, seat - 1 - (i * dy) // dx, w[shade])
 for i in range(dx):                              # grain running along the boards
  streak(c, x0 + 1 + i, x1 + i, seat - 1 - (i * dy) // dx, w, 6 if i < 2 else 5)
 for x in range(3, x1, 11):                       # plank joins
  for i in range(dx): c.set(x + i, seat - 1 - (i * dy) // dx, w[2])
 for y, tone in [(seat, 5), (seat + 1, 4), (seat + 2, 3)]:   # the front edge
  c.hline(x0, x1, y, w[tone]); streak(c, x0, x1, y, w, tone)
 c.hline(x0, x1, seat - 1, w[6])
 for x in (2, 14, 26, 38):                        # nail heads
  c.set(x, seat - 2, RAMPS['iron7'][5]); c.set(x, seat - 1, RAMPS['iron7'][2])
 c.rim(w)
 return c.image()


def park_bench(v=0):
 c = Canvas(49, 26)
 w, iron = RAMPS[WOOD7[v]], RAMPS['blackiron7']
 for x in (5, 42):
  c.rect(x, 3, x + 2, 24, iron[2])
  c.vline(x, 4, 23, iron[4])
  c.hline(x - 1, x + 3, 25, iron[1])
 for y in (4, 8, 12):
  c.rect(3, y, 45, y + 2, w[4])
  c.hline(3, 45, y, w[6])
  c.hline(3, 45, y + 2, w[2])
  streak(c, 8, 40, y + 1, w, 4)
  for x in (6, 43): c.set(x, y + 1, iron[4])
 for y in (14, 16):
  c.hline(1, 47, y, w[5])
  c.hline(1, 47, y + 1, w[3])
 c.hline(1, 47, 18, w[1])
 for x in (1, 46):
  c.rect(x, 12, x + 1, 20, iron[2])
  c.hline(x, x + 2, 12, iron[5])
 c.rim(iron)
 return c.image()


def anvil(v=0):
 """A smith's anvil on its block: horn out to the left, face about 0.8 m up,
 the struck face and the horn seen from above."""
 c = Canvas(28, 30)
 m = RAMPS['iron7']
 w = RAMPS[WOOD7[(v + 1) % 3]]
 cx, by = 14, 28
 def staves(z, a, i):
  if v != 2 and int(z) in (3, 9): return 2
  if v != 2 and int((a + 3.2) * 5) % 3 == 0: return i - 1
  return i - (jitter(int(z), int(a * 6)) % 7 == 0)
 lathe(c, cx, by, [(0, 7.6), (12, 7.0)], w, staves)
 fy = by - 12 - 7 * K - 4
 for y, (a, b) in {fy + 4: (10, 18), fy + 5: (11, 17), fy + 6: (9, 19)}.items():
  c.hline(a, b, int(y), m[3]); c.set(a, int(y), m[4]); c.set(b, int(y), m[1])
 fy = int(fy)
 c.rect(6, fy + 1, 22, fy + 3, m[4]); c.hline(6, 22, fy + 3, m[2]); c.vline(22, fy + 1, fy + 3, m[2])
 for y in range(fy - 4, fy + 1):
  c.hline(6, 22, y, m[6] if y == fy else m[5])
 for i, y in enumerate(range(fy - 3, fy + 2)):
  a = 1 + abs(y - (fy - 1)) * 1
  c.hline(a, 5, y, m[5] if y < fy else m[3])
 c.set(1, fy - 1, m[6]); c.set(20, fy - 2, m[0]); c.set(21, fy - 2, m[1])
 c.rim(m)
 return c.image()


def loom(v=0):
 """An upright loom: 2.6 m of frame, wider than a doorway.

 Warp hangs from the top beam through a heddle rod, the shed opens below it,
 and finished cloth rolls onto the beam at waist height.
 """
 c = Canvas(44, 52)
 w = RAMPS[WOOD7[v]]
 r = RAMPS['rope']
 web = ['#3f3a2c', '#6b6350', '#938a६e'.replace('६', '6'), '#b5a985', '#d3c7a2', '#eee3c2']
 stripe = ['#8e4633', '#b4614a']
 indigo = ['#2c3d54', '#46597a']
 left, right = 3, 36
 post = 5
 for x in (left, right):                          # uprights, grain and all
  for y in range(2, 48):
   c.hline(x, x + post - 1, y, w[4])
   c.set(x, y, w[2]); c.set(x + 1, y, w[5]); c.set(x + post - 1, y, w[1])
   if jitter(x, y) % 6 == 0: c.hline(x + 2, x + 3, y, w[3])
  c.rect(x - 3, 47, x + post + 2, 50, w[3])       # splayed feet
  c.hline(x - 3, x + post + 2, 47, w[5]); c.hline(x - 3, x + post + 2, 50, w[0])
  c.hline(x - 2, x + post + 1, 49, w[2])
 beams = [(3, 'top'), (38, 'cloth'), (44, 'brace')]
 for y, kind in beams:
  h = 4 if kind in ('top', 'cloth') else 3
  for i in range(h):
   c.hline(0, 43, y + i, w[5] if i == 0 else (w[4] if i < h - 1 else w[2]))
  streak(c, 0, 43, y + 1, w, 4)
  c.hline(0, 43, y + h, w[1])
 c.rim(w)                                 # frame only: outlining after
 # the warp is threaded rings every thread in black and it reads as a cage.
 for x in (left + 1, right + 1):                  # lashings at the joints
  for y, kind in beams:
   for k in range(-1, 5):
    c.set(x - 1, y + k, r[1] if k % 2 else r[3]); c.set(x + 2, y + k, r[2])
 warp_top, shed, cloth_top = 9, 24, 29
 for i, x in enumerate(range(left + post + 1, right, 2)):
  for y in range(warp_top, shed):                 # warp, taut from the beam
   # Darker than the ground: a pale thread on a pale field disappears, and
   # the gaps cannot be painted because they are background.
   c.set(x, y, web[2] if (x + y) % 4 else web[1])
  lean = 1 if i % 2 else 0                        # the shed: threads part
  for y in range(shed, cloth_top):
   c.set(x + (lean if y > shed + 3 else 0), y, web[3 if lean else 1])
 c.rect(left + post, 20, right - 1, 22, w[3])     # heddle rod across the warp
 c.hline(left + post, right - 1, 20, w[6]); c.hline(left + post, right - 1, 22, w[1])
 for y in range(cloth_top, 38):                   # the woven panel, waist deep
  for x in range(left + post - 1, right + 1):
   c.set(x, y, web[4] if (x + y) % 2 else web[5])
 bands = {29: web[1], 33: stripe[1], 34: stripe[0], 37: web[2]}
 if v == 1:
  bands = {29: web[1], 32: indigo[1], 33: indigo[0], 36: stripe[1], 37: web[2]}
 if v == 2:
  bands = {29: web[1], 31: web[2], 34: stripe[1], 35: stripe[0], 37: web[2]}
 for y, colour in bands.items(): c.hline(left + post - 1, right, y, colour)
 if v == 2:                                       # a shuttle parked on the web
  c.rect(16, 25, 26, 27, w[3]); c.set(15, 26, w[1]); c.set(27, 26, w[1])
  c.hline(17, 25, 25, w[5]); c.hline(18, 24, 26, web[5])
 return c.image()


PAINT = [['#3a1812', '#5e281d', '#86392a', '#a8503a', '#c87256'],
         ['#18263a', '#263c58', '#375679', '#4d7499', '#7598b6'],
         ['#4a4230', '#776a4c', '#a8996e', '#cdbf92', '#e8dcb6']]


def painted_chest(v=0):
 """A chest on four short feet, front panels painted inside a plain wooden
 frame, a stencilled flower in each and a brass lock between them."""
 c = Canvas(19, 15)
 c.PAD = 2
 w = RAMPS['walnut7' if v == 2 else 'oak7']
 p = PAINT[v]
 br = RAMPS['brass7']
 c.hline(1, 17, 0, w[6]); c.rect(0, 1, 18, 2, w[5]); c.hline(0, 18, 3, w[3])
 streak(c, 1, 17, 1, w, 5)
 c.hline(0, 18, 4, w[1])
 c.rect(0, 5, 18, 11, w[4]); c.vline(18, 5, 11, w[2]); c.vline(0, 5, 11, w[5])
 for x0 in (2, 10):
  c.rect(x0, 6, x0 + 6, 10, p[2])
  c.hline(x0, x0 + 6, 6, p[3]); c.vline(x0, 6, 10, p[3]); c.hline(x0, x0 + 6, 10, p[1])
  fx = x0 + 3
  c.set(fx, 7, p[4]); c.set(fx - 1, 8, p[4]); c.set(fx + 1, 8, p[4]); c.set(fx, 9, p[4])
  c.set(fx, 8, br[5])
 c.rect(8, 5, 10, 7, br[3]); c.set(8, 5, br[6]); c.set(9, 7, br[0])
 c.hline(0, 18, 11, w[2]); c.hline(0, 18, 12, w[1])
 for x in (1, 15):
  c.rect(x, 13, x + 2, 14, w[3]); c.set(x, 13, w[5]); c.set(x + 2, 14, w[1])
 c.rim(w)
 return c.image()


def workbench(v=0):
 """A heavy board table: the top seen from above with its overhang, four
 square legs on a low stretcher, a mallet and shavings left on it."""
 c = Canvas(32, 20)
 c.PAD = 2
 w = RAMPS[WOOD7[v]]
 for lx in (2, 27):
  for y in range(8, 19):
   c.set(lx, y, w[5]); c.set(lx + 1, y, w[4]); c.set(lx + 2, y, w[2])
  c.hline(lx, lx + 2, 19, w[1])
 for lx in (5, 24):
  c.vline(lx, 8, 16, w[2]); c.vline(lx + 1, 8, 16, w[1])
 c.hline(4, 27, 15, w[3]); c.hline(4, 27, 16, w[1])
 for y in range(0, 5):
  tone = 6 if y < 1 else 5
  c.hline(0, 31, y, w[tone]); streak(c, 0, 31, y, w, tone)
 c.hline(0, 31, 2, w[4])
 c.hline(0, 31, 5, w[4]); c.hline(0, 31, 6, w[3]); c.hline(0, 31, 7, w[1])
 iron = RAMPS['iron7']
 c.rect(6, 1, 11, 2, w[2]); c.hline(6, 11, 1, w[3])
 c.hline(11, 17, 2, w[1]); c.hline(11, 17, 1, w[4])
 for x, y in ((21, 1), (23, 3), (25, 2), (22, 2)):
  c.set(x, y, RAMPS['ash7'][6])
 c.set(28, 1, iron[5]); c.set(29, 1, iron[3])
 c.rim(w)
 return c.image()


def finished_batch(kind, v):
 from PIL import Image, ImageDraw
 im = Image.new('RGBA', (25, 22))
 d = ImageDraw.Draw(im)
 piles = [(4, 18)] if v == 0 else [(10, 13), (2, 19)] if v == 1 else [(9, 9), (12, 15), (2, 20)]
 for i, (x, y) in enumerate(piles):
  if kind in ('paper', 'cloth'):
   dark, edge, face, light = ('#735c48','#bc9f77','#dac8a2','#fff0cd') if kind=='paper' else ('#35334b','#51465a','#9a6570','#ca9284')
   height = 3 if kind=='paper' else 5
   d.polygon([(x,y-height),(x+3,y-height-3),(x+12,y-height-3),(x+12,y-1),(x+9,y+1),(x,y+1)],fill=dark)
   d.polygon([(x+1,y-height),(x+3,y-height-2),(x+11,y-height-2),(x+9,y-height)],fill=light)
   d.rectangle((x+1,y-height+1,x+9,y),fill=face)
   d.line((x+1,y-1,x+8,y-1),fill=edge)
   if kind=='cloth': d.line((x+5,y-height-2,x+3,y),fill='#e6bc79')
  elif kind=='iron':
   d.rectangle((x,y-4,x+10,y),fill='#6f5034',outline='#42352c')
   for j in range(4):
    a=x+1+2*j
    d.line((a,y-4,a+3,y-8+j%2),fill='#41424b')
    d.line((a+2,y-8+j%2,a+4,y-8+j%2),fill='#ada695')
  else:
   d.ellipse((x,y-6,x+11,y),fill='#9c673e',outline='#503b30')
   d.ellipse((x,y-7,x+11,y-3),fill='#654631',outline='#d3a369')
   d.line((x+2,y-1,x+7,y),fill='#bb8650')
 im.info['anchor']=[12,21]
 return im


def folded_pitch(v=0):
 from PIL import Image, ImageDraw
 im=Image.new('RGBA',(40,23));d=ImageDraw.Draw(im)
 for x in (5,26):
  d.line((x,21,x+5,12,x+9,21),fill='#4b392f',width=3)
  d.line((x+1,20,x+5,13),fill='#a37b50')
 d.rectangle((2,10,37,14),fill='#835b3b',outline='#493a30')
 d.line((3,11,36,11),fill='#c69a67')
 dark,mid,light=[('#41463a','#777755','#a7a47b'),('#453d45','#886261','#be9680'),('#374650','#667b7a','#9ba697')][v]
 d.rounded_rectangle((6,5,32,10),radius=2,fill=mid,outline=dark)
 d.line((8,6,29,6),fill=light)
 for x in (12,26):
  d.line((x,5,x-1,10),fill='#56432e'); d.point((x,5),fill='#deb780')
 d.rectangle((2,15,12,19),fill='#886341',outline='#513f31');d.line((3,16,11,16),fill='#b48b5c')
 im.info['anchor']=[20,21]
 return im
