"""What a yard or a street carries from the factory age on."""
from .core import (Canvas, RAMPS, belly, jitter, revolve, soft_outline, grass, draw_grid, ramp_keys)
from .solid import K, disc, lathe
from .workshop import streak

WOOD7 = ['oak7', 'walnut7', 'ash7']


def municipal_planter(v=0):
 """A low cast-stone trough with geraniums; about 1.6 metres across."""
 c = Canvas(29, 23)
 stone = [['#595f5b', '#7b8076', '#a5a899', '#c6c5ad', '#e2dcc2'],
          ['#5b5550', '#81796b', '#a89d85', '#c8b99c', '#e1cfad'],
          ['#444e53', '#66747b', '#8b9b9d', '#b0bbba', '#d4d8cf']][v]
 c.rect(2, 11, 26, 19, stone[2]); c.hline(3, 25, 20, stone[1])
 c.rect(4, 21, 8, 22, stone[0]); c.rect(21, 21, 24, 22, stone[0])
 c.rect(0, 8, 28, 11, stone[3]); c.hline(0, 28, 8, stone[4])
 c.hline(2, 26, 9, '#454238'); c.hline(2, 26, 12, stone[1])
 for x in range(4, 26, 5):
  c.rect(x, 5, x + 1, 9, '#435c36')
  c.hline(x - 2, x + 3, 6, '#638049'); c.hline(x - 1, x + 2, 5, '#8d9a54')
  c.rect(x - 1, 2 + x % 3, x + 2, 4 + x % 3, '#913f47')
  c.hline(x - 1, x + 1, 2 + x % 3, '#d47772'); c.set(x, 3 + x % 3, '#e7ad81')
 for x in (5, 14, 22): c.set(x, 15, stone[3]); c.set(x + 1, 17, stone[1])
 return c.image()


def works_fence(v=0):
 """One ground-grid cell of wire mesh, 1.4m high; across and into the scene."""
 c = Canvas(16, 26 if v == 0 else 42)
 if v == 0:
  for y in range(4, 24):
   for x in range(16):
    if (x + y) % 7 == 0 or (x - y) % 7 == 0:
     c.set(x, y, '#839087' if (x + y) % 7 == 0 else '#526663')
  for y in (3, 23): c.hline(0, 15, y, '#667b77')
  c.rect(0, 1, 1, 25, '#445751'); c.vline(0, 1, 24, '#a0aaa0')
  c.hline(0, 2, 0, '#b9c0ae'); c.hline(0, 3, 25, '#394942')
 else:
  for y in range(4, 40):
   c.set(8, y, '#5a716b')
   if y % 4 < 2: c.set(9, y, '#91a096')
  c.rect(6, 0, 7, 25, '#425750'); c.vline(6, 0, 24, '#a0aaa0')
  c.rect(6, 16, 7, 41, '#425750'); c.vline(6, 16, 40, '#a0aaa0')
  c.hline(5, 8, 16, '#bdc2b0'); c.hline(5, 9, 41, '#394942')
 return c.image()


DUSTBIN_RAMPS = ['galvanised7', 'blackiron7', 'rustred7']

# The lid is its own grid so it can come off. Its ellipse is the body's at K.
DUSTBIN_LID = [
 "....56666666555....",
 "..564562333254334..",
 ".54456566665443334.",
 "5444455200023323333",
 "5444444433332223333",
 "5444444442222233332",
 "4544444444333333321",
 ".46444444433333331.",
 "..5664444433333320.",
 "...45555544444220..",
 ".....444443333.....",
]

DUSTBIN_BODY = [
 *["." * 19] * 8,
 ".1...............0.",
 ".32.............02.",
 ".3434.........0012.",
 ".44563222111102213.",
 "5255654443333222212",
 "4336654443333233021",
 ".34456555444431112.",
 ".34564333222212212.",
 ".34565444333322212.",
 ".44565444333322213.",
 ".25565444333322221.",
 ".33665444333323302.",
 ".34456555444431112.",
 ".34564333222212212.",
 ".24565444333322211.",
 "..356544433332220..",
 "...4554443333211...",
 ".....433322221.....",
]

# Seen into with the lid off: the far wall lit on the right, rubbish below.
DUSTBIN_MOUTH = [
 ".....666665555.....",
 "...6611234455455...",
 "..611111234443444..",
 ".61111111122333334.",
 ".111FFE11cd1122333.",
 ".51FED11cdd1112222.",
 "..51111bc11111112..",
 "...56111111111333..",
 ".....655544433.....",
]

# A blow's worth: lit lip, dark inner slope, the silhouette bitten in.
DUSTBIN_DENT = [
 "..66665..",
 "x6211125.",
 "x2111345.",
 "x3113562.",
 ".4235562.",
 "..42222..",
]


def _dustbin(v, lid=True, dent=False):
 m = RAMPS[DUSTBIN_RAMPS[v]]
 keys = ramp_keys(m, RAMPS['oak7'], RAMPS['linen7'])
 c = Canvas(31 if not lid else 19, 26)
 draw_grid(DUSTBIN_BODY, keys, c)
 draw_grid(DUSTBIN_LID if lid else DUSTBIN_MOUTH, keys, c, (0, 0 if lid else 3))
 if dent: draw_grid(DUSTBIN_DENT, keys, c, (1, 13))
 if not lid: draw_grid(DUSTBIN_LID, keys, c, (12, 15))
 soft_outline(c, m[0], m[2])
 im = c.image()
 im.info['anchor'] = [10, 27]
 return im


def dustbin(v=0):
 """A galvanised bin: ribbed body, domed lid with a strap handle, a handle
 each side."""
 return _dustbin(v)


def dustbin_open(v=0): return _dustbin(v, lid=False)
def dustbin_dented(v=0): return _dustbin(v, dent=True)
def dustbin_dented_open(v=0): return _dustbin(v, lid=False, dent=True)


# A four-gallon tin with its top cut out and a stick nailed across for a
# handle: how most of them were reused. About 35cm high, drawn above life.
KEROSENE_TIN = [
 "5666666666665",
 "5333333333332",
 "5100000000012",
 "nwwwwwwwwwwwn",
 "uvvvvvvvvvvvu",
 "5100000000012",
 "6666666666664",
 "5444444444432",
 "5455555555532",
 "545ddddddd232",
 "545dgggggd232",
 "545dgDDDgd232",
 "545dgggggd232",
 "545ddddddd232",
 "545efefefe232",
 "5432222222232",
 "5444444444432",
 "5444444444432",
 "3222222222221",
]
KEROSENE_DENT = [
 "x25",
 "x13",
 "x24",
]
KEROSENE_LOOKS = [('pewter7', 'paintblue7', 'rustred7'),
                  ('pewter7', 'brasspot7', 'rustred7'),
                  ('rustred7', 'galvanised7', 'rustred7')]


def kerosene_tin(v=0, dent=False):
 """Tinplate, a faded printed panel, the cut rim folded over."""
 body, label, mark = (RAMPS[r] for r in KEROSENE_LOOKS[v])
 oak = RAMPS['oak7']
 keys = ramp_keys(body, label, mark, w=oak[5], v=oak[3], u=oak[1], n=RAMPS['iron7'][2])
 c = draw_grid(KEROSENE_TIN, keys)
 if dent: draw_grid(KEROSENE_DENT, keys, c, (0, 13))
 soft_outline(c, body[0], body[2])
 return c.image()


def kerosene_tin_dented(v=0): return kerosene_tin(v, dent=True)


def steel_drum(v=0):
 """A two-hundred-litre drum: rolling hoops, a chimed lid with its bungs,
 rust at the foot."""
 m = RAMPS[['paintblue7', 'rustred7', 'galvanised7'][v]]
 rust = RAMPS['rustred7']
 c = Canvas(20, 30)
 cx, by = 10, 28
 def hoops(z, a, i):
  if int(z) in (6, 13): return i + 1
  if int(z) in (7, 14): return i - 2
  return i
 lathe(c, cx, by, [(0, 8.6), (20, 8.6)], m, hoops)
 ty = by - 20 - 8.6 * K
 disc(c, cx, ty, 7.4, 3.5, m[4]); disc(c, cx + .4, ty + .2, 6.8, 3.0, m[5])
 c.set(cx + 3, int(ty) - 1, m[1]); c.set(cx + 4, int(ty) - 1, m[2]); c.set(cx - 4, int(ty) + 1, m[2])
 for x, y in ((3, 25), (16, 24), (4, 27), (15, 27), (6, 28)):
  if c.get(x, y): c.set(x, y, rust[3])
 soft_outline(c, m[0], m[2])
 return c.image()


def wheelbarrow(v=0):
 """A barrow: planked tray, spoked wheel in an iron tyre, two handles."""
 from math import hypot
 c = Canvas(40, 28)
 steel = v == 2
 w = RAMPS['galvanised7'] if steel else RAMPS[WOOD7[v]]
 m = RAMPS['blackiron7']
 tray = {}
 for y in range(3, 14):                           # the tray, flaring upward
  t = (y - 3) / 10
  tray[y] = (round(10 - t * 3), round(31 - t * 4))
 for y, (a, b) in tray.items():
  tone = 5 if y < 6 else 4 if y < 11 else 3
  c.hline(a, b, y, w[tone])
  if not steel: streak(c, a, b, y, w, tone)
  c.set(a, y, w[2]); c.set(b, y, w[2])
 c.hline(10, 31, 3, w[6])                         # the lip of the tray
 c.hline(8, 28, 13, w[1])
 if not steel:
  for y in (7, 10):                               # plank joins across it
   for x in range(9, 30):
    if c.get(x, y): c.set(x, y, w[2])
 for bx in (13, 26):                              # iron straps over the tray
  for y in range(4, 13):
   if c.get(bx, y): c.set(bx, y, m[4] if bx < 20 else m[3])
   if c.get(bx + 1, y): c.set(bx + 1, y, m[1])
 for i, x in enumerate(range(28, 40)):            # the handles, rising to the hand
  y = 12 - (i * 7) // 11
  c.set(x, y, w[5]); c.set(x, y + 1, w[3]); c.set(x, y + 2, w[1])
 c.rect(38, 4, 39, 6, w[4]); c.set(38, 4, w[6])   # the grips
 for lx in (20, 26):                              # the legs it stands on
  for y in range(14, 19):
   c.set(lx, y, w[3]); c.set(lx + 1, y, w[1])
  c.set(lx, 19, m[3]); c.set(lx + 1, 19, m[1])
 for y in range(9, 23):                           # the wheel
  for x in range(1, 17):
   d = hypot((x + .5 - 8.5) / 7.4, (y + .5 - 16) / 6.8)
   if d > 1: continue
   c.set(x, y, w[3] if d > 0.55 else w[2])
   if d > 0.80: c.set(x, y, m[4] if x < 9 else m[2])
 for dx, dy in [(0, -5), (0, 5), (-5, 0), (5, 0), (-4, -3), (4, 3), (-4, 3), (4, -3)]:
  c.set(8 + dx, 16 + dy, w[5] if dx <= 0 else w[2])   # spokes
 for x, y in [(7, 15), (8, 15), (7, 16), (8, 16)]:    # the hub
  c.set(x, y, m[4] if x < 8 else m[2])
 for x in range(10, 22):                          # the frame down to the axle
  c.set(x, 14, w[2]); c.set(x, 15, w[1])
 c.px = {(x, y + 4): col for (x, y), col in c.px.items()}
 for y in range(1, 7):
  a, b = 11 + (y < 3), 30 - (y < 3)
  c.hline(a, b, y, w[5] if y == 1 else w[2] if y < 3 else w[1])
  c.set(a - 1, y, w[4]); c.set(b + 1, y, w[2])
 c.hline(10, 31, 0, w[5])
 soft_outline(c, m[0] if steel else w[0], w[2])
 return c.image()



# A wheeled bin square on, its lid seen from above: about 1.05m, so a head
# taller than the galvanised bin. Wheels at the back show at the foot.
WHEELIE = [
 "..2455555555542..",
 ".122222222222221.",
 "45666666666665543",
 "45555555555554432",
 "45533333333333432",
 "45544444444444432",
 "45566666666666432",
 "45555555555544432",
 "56666666666666654",
 "44444444444433321",
 "12222222222222221",
 ".432222222222210.",
 ".543333333333321.",
 ".541111111111121.",
 ".545555555555521.",
 ".543333333333321.",
 ".543333www333321.",
 ".543333w3w333321.",
 ".543333333333321.",
 ".543333333333321.",
 ".543333333333321.",
 ".543333333333321.",
 "..5433333333321..",
 "..5433333333321..",
 "..5433333333321..",
 ".b5433333333321a.",
 "bc5433333333321ba",
 "be5433333333321ca",
 "bc4322222222210ba",
 ".a1111111111111a.",
]

# Lid thrown back over the handle; the sacks inside.
WHEELIE_MOUTH = [
 ".244444444444442.",
 ".122222222222221.",
 "x566666666666654x",
 "x533333333333323x",
 "x522222222222213x",
 "x51aabbb1wwk1113x",
 "x51abccba1wwkk13x",
 "x51aabba11kkk113x",
 "x666666666666654x",
 "x444444444444432x",
 "x543333333333321x",
 ".543333333333321.",
]
WHEELIE_RAMPS = ['bingreen7', 'blackiron7', 'paintblue7', 'binbrown7']


def _wheelie(v, lid=True, fallen=False):
 m = RAMPS[WHEELIE_RAMPS[v]]
 sack = RAMPS['blackiron7'] if v != 1 else RAMPS['castiron7']
 keys = ramp_keys(m, sack, RAMPS['oak7'], w=RAMPS['linen7'][6], k=RAMPS['linen7'][4])
 if fallen: c = draw_grid(WHEELIE_FALLEN, keys)
 else: c = draw_grid(WHEELIE, keys)
 if not lid and not fallen: draw_grid(WHEELIE_MOUTH, keys, c)
 soft_outline(c, m[0], m[2])
 return c.image()


# On its side, top to the right: the side panel is the top now, a wheel
# turned up at the foot, the lid flopped open and the sacks out of it.
WHEELIE_FALLEN = [
 ".bbb.......................32........",
 "bcecb666666666666666666655521........",
 "1bcb5555555555555555444444421........",
 "15566666666666666666666664421........",
 "15544444444444444444444444421........",
 "16666666666666666666666666621........",
 "14444444444444444444444444421........",
 "15566666666666666666666664421........",
 "15544444444444444444444444421........",
 "155555555555555555554444444..........",
 "155555555556666666666665426..........",
 "166666666664444444444445426..........",
 "144444444443333333315335426..........",
 "133333333333333333315335426..........",
 "133333333333333333315335425..........",
 "133333333333333ww3315335425..........",
 "133333333333333w33315335425..........",
 "133333333333333ww3315335425.45555555.",
 "133333333333333333315335425433233233.",
 "133333333333333333315335425333233233.",
 "bb3333333333333333315335425222222222.",
 "ceb33333333333333331533bcb5.11111111.",
 "bcb2222222222222222222bdccb.wwk.CD.b.",
 "aa111111111111111111111abbakwwk.BCbca",
 ".aa.........................kk.......",
]


def wheelie_bin(v=0):
 """The household's wheeled bin at the kerb: green, black, blue or brown as
 the council sorts its rubbish, with the house number painted on."""
 return _wheelie(v)


def wheelie_bin_open(v=0): return _wheelie(v, lid=False)
def wheelie_bin_fallen(v=0): return _wheelie(v, fallen=True)


# Three forms the street's bin has taken, one grid each.
STREET_BIN = [
 # A cast-iron basket on a post, painted green: the city from the 1880s.
 ["....5666666....",
  "..56111111165..",
  ".5611fe1C1164..",
  "561ffe1CC1e1164",
  ".561eff1C11164.",
  "..56666666654..",
  "....5666654....",
  ".4151514131312.",
  ".4151514131312.",
  "..45151413132..",
  "..56665544332..",
  "..45151413132..",
  "...415141312...",
  "....4444332....",
  ".....33221.....",
  "......42.......",
  "......42.......",
  "......42.......",
  "......42.......",
  "....45444322...",
  ".....211110....",
 ],
 # The Soviet concrete urn on its foot.
 ["....6666666....",
  "..66333333363..",
  ".6611fe1C11163.",
  "661ef1CC1111133",
  ".6111111111113.",
  "..55555544433..",
  "....6666654....",
  ".4566655443321.",
  "..45665544332..",
  "...456544332...",
  "....4554322....",
  ".....43221.....",
  ".....45421.....",
  "....5655432....",
  "....4544321....",
  ".....33221.....",
 ],
 # A steel bin under a hood with its mouth in front: the street since 1960.
 ["......666......",
  "...665555566...",
  "..65555554442..",
  ".6555000004442.",
  ".65501ffe10332.",
  ".65501eee10332.",
  ".6556666666332.",
  ".1644433333320.",
  ".3222222222212.",
  ".3445654332212.",
  ".3445654332212.",
  ".3445654332212.",
  ".3445654332212.",
  ".4445654332213.",
  ".2545654332221.",
  ".3356665443302.",
  ".3434543221112.",
  "..44565433221..",
  "...456543322...",
 ],
]
STREET_BIN_RAMPS = ['bingreen7', 'limestone', 'galvanised7']


def street_bin(v=0):
 """The square's litter bin in the form of its day: iron basket, concrete
 urn or hooded steel."""
 m = RAMPS[STREET_BIN_RAMPS[v]]
 c = draw_grid(STREET_BIN[v], ramp_keys(m, RAMPS['linen7'], RAMPS['oak7']))
 soft_outline(c, m[0], m[2])
 return c.image()


def brick_works_wall(v=0):
 """One ground-grid cell of soot-weathered Victorian brick factory perimeter
 wall with limestone coping and wrought-iron crest spikes."""
 brick = RAMPS['terracotta7']
 rust = RAMPS['rustred7']
 stone = RAMPS['limestone']
 iron = RAMPS['castiron7']
 if v == 0:
  c = Canvas(16, 28)
  # Stone plinth and mortar courses.
  for y in range(23, 27):
   for x in range(16):
    t = 4 if y == 23 else 3 if y == 24 else 2 if y == 25 else 1
    if x in (0, 15) and y >= 24: t = max(0, t - 1)
    c.set(x, y, stone[t])
  for y in range(11, 23):
   row = (y - 11) // 2
   off = (row % 2) * 3
   for x in range(16):
    if (y - 11) % 2 == 1 and (x + off) % 6 == 0:
     c.set(x, y, brick[1])
    elif (y - 11) % 2 == 0:
     c.set(x, y, brick[2] if (x + row * 3) % 5 == 0 else brick[3] if y < 18 else brick[2])
    else:
     t = 4 if (x + row) % 7 == 0 else 3 if y < 19 else 2
     if (x * 5 + y * 3) % 11 == 0: c.set(x, y, rust[2])
     else: c.set(x, y, brick[t])
  # Left brick pier seam so tiled cells read as bayed factory masonry.
  for y in range(10, 27):
   c.set(0, y, brick[1] if y < 23 else stone[1])
   c.set(1, y, brick[4] if y < 23 else stone[4])
  # Limestone coping slab with bright 3/4 top face and cast shadow under lip.
  c.hline(0, 15, 8, stone[5]); c.hline(0, 15, 9, stone[4])
  c.hline(0, 15, 10, stone[2]); c.hline(0, 15, 11, brick[1])
  c.set(0, 8, stone[3]); c.set(1, 8, stone[6])
  # Wrought-iron security crest rail and spear spikes.
  c.hline(0, 15, 4, iron[2]); c.hline(0, 15, 7, iron[1])
  for x in (1, 5, 9, 13):
   c.vline(x, 2, 7, iron[2]); c.set(x, 1, iron[4]); c.set(x, 2, iron[3])
  return c.image()
 c = Canvas(16, 42)
 # Depth-aligned brick wall running north-south down cell center (x=5..10).
 for y in range(2, 41):
  c.set(5, y, brick[1]); c.set(6, y, stone[5] if y % 8 else stone[6])
  c.set(7, y, stone[4]); c.set(8, y, stone[3])
  c.set(9, y, brick[2] if y % 3 else brick[1]); c.set(10, y, brick[1])
 for py in (4, 20, 36):
  c.rect(5, py, 10, py + 2, stone[4])
  c.hline(5, 10, py, stone[6]); c.hline(5, 10, py + 2, stone[2])
 for y in range(1, 39, 4):
  c.set(7, y, iron[3]); c.set(7, y + 1, iron[1])
 c.hline(5, 10, 41, stone[1])
 return c.image()


def gatehouse(v=0):
 """Industrial entrance gatehouse / weighbridge booth with 3/4 roof, kiosk
 window, and counterweighted boom barrier arm."""
 c = Canvas(46, 46)
 stone = RAMPS['limestone']
 iron = RAMPS['castiron7']
 metal = RAMPS['galvanised7']
 brick = RAMPS['terracotta7']
 rust = RAMPS['rustred7']
 slate = RAMPS['granite']
 glass = RAMPS['blueglaze7']
 warm = RAMPS['brasspot7']
 teal = RAMPS['greenglaze7']
 bx0, bx1 = 4, 24
 by_wall, by_base = 22, 40

 # --- Main booth walls + generous 3/4 visible roof ---
 if v == 0:
  # Victorian red-brick weighbridge kiosk with steep slate hip roof & tiny flue.
  for y in range(by_wall, by_base + 1):
   for x in range(bx0, bx1 + 1):
    t = 4 if x < bx0 + 3 else 2 if x > bx1 - 3 else 3
    if y % 2 == 0 and (x + (y // 2) * 3) % 5 == 0: t = max(1, t - 1)
    c.set(x, y, brick[t])
  c.hline(bx0, bx1, by_base - 1, stone[3]); c.hline(bx0, bx1, by_base, stone[2])
  # 3/4 hipped slate roof (14px deep visible roof plane).
  for i in range(14):
   y = 9 + i
   inset = max(0, (11 - i) // 2)
   rx0, rx1 = bx0 - 2 + inset, bx1 + 2 - inset
   for x in range(rx0, rx1 + 1):
    t = 5 if i < 3 else 4 if i < 7 else 3 if i < 11 else 2
    if (x + i * 2) % 4 == 0 and i > 1: t = max(1, t - 1)
    if x > (rx0 + rx1) // 2 + 3: t = max(1, t - 1)
    c.set(x, y, slate[t])
  c.hline(bx0 + 3, bx1 - 3, 9, stone[5]); c.hline(bx0 + 3, bx1 - 3, 10, stone[3])
  c.hline(bx0 - 2, bx1 + 2, 22, slate[1]); c.hline(bx0, bx1, 23, brick[1])
  # Small corner brick stove flue on roof.
  c.rect(bx0 + 3, 4, bx0 + 6, 11, brick[3])
  c.vline(bx0 + 3, 4, 11, brick[4]); c.vline(bx0 + 6, 4, 11, brick[1])
  c.hline(bx0 + 2, bx0 + 7, 4, stone[5]); c.hline(bx0 + 3, bx0 + 6, 3, iron[1])
  # Kiosk window with warm brass lamp glow inside.
  c.rect(bx0 + 3, 26, bx1 - 4, 34, stone[4])
  c.rect(bx0 + 4, 27, bx1 - 5, 33, glass[2])
  c.rect(bx0 + 5, 28, bx0 + 11, 32, glass[4])
  c.rect(bx0 + 9, 29, bx0 + 12, 32, warm[5]); c.set(bx0 + 10, 30, warm[6])
  c.vline(bx0 + 10, 27, 33, stone[2]); c.hline(bx0 + 3, bx1 - 4, 35, stone[5])
  # Stepped masonry corner feet (recessed door sill in center).
  c.rect(bx0, 41, bx0 + 5, 42, stone[2]); c.rect(bx1 - 5, 41, bx1, 42, stone[1])
  c.hline(bx0 + 6, bx1 - 6, 41, stone[3])
 elif v == 1:
  # Mid-20th-c Soviet/modern concrete security booth with flat cantilevered roof.
  for y in range(by_wall, by_base + 1):
   for x in range(bx0, bx1 + 1):
    if y >= 34:
     c.set(x, y, teal[4] if x < bx0 + 5 else teal[2] if x > bx1 - 4 else teal[3])
    else:
     t = 5 if x < bx0 + 4 else 3 if x > bx1 - 4 else 4
     c.set(x, y, stone[t])
  c.hline(bx0, bx1, 34, teal[5]); c.hline(bx0, bx1, by_base, slate[2])
  # Cantilevered flat 3/4 concrete roof deck (11px visible top surface).
  for y in range(11, 22):
   for x in range(bx0 - 2, bx1 + 2):
    t = 4 if y < 14 else 3 if y < 19 else 2
    if (x * 3 + y * 5) % 9 == 0: t = min(5, t + 1)
    c.set(x, y, metal[t])
  c.hline(bx0 - 2, bx1 + 2, 11, metal[6]); c.hline(bx0 - 2, bx1 + 2, 12, metal[5])
  c.hline(bx0 - 2, bx1 + 2, 21, stone[5]); c.hline(bx0 - 2, bx1 + 2, 22, stone[2])
  c.hline(bx0, bx1, 23, stone[1])
  # Rooftop exhaust box + antenna stub.
  c.rect(bx0 + 3, 13, bx0 + 8, 17, metal[4]); c.hline(bx0 + 3, bx0 + 8, 13, metal[6])
  c.vline(bx0 + 16, 7, 13, iron[3]); c.set(bx0 + 16, 7, rust[5])
  # Wrap-around security observation window.
  c.rect(bx0 + 2, 25, bx1 - 2, 32, iron[2])
  c.rect(bx0 + 3, 26, bx1 - 3, 31, glass[3])
  c.hline(bx0 + 3, bx0 + 10, 26, glass[5]); c.hline(bx0 + 4, bx0 + 8, 27, glass[6])
  c.rect(bx0 + 6, 29, bx0 + 11, 31, warm[4]); c.vline(bx0 + 12, 26, 31, iron[2])
  # Stepped concrete plinth pads.
  c.rect(bx0, 41, bx0 + 5, 42, slate[3]); c.rect(bx1 - 5, 41, bx1, 42, slate[2])
 else:
  # Corrugated steel guard hut with pitched galvanized roof & yellow bollards.
  for y in range(by_wall, by_base + 1):
   for x in range(bx0, bx1 + 1):
    rib = 1 if x % 2 == 0 else -1
    t = max(1, min(5, (4 if x < bx0 + 6 else 3) + rib // 2))
    c.set(x, y, metal[t])
  for i in range(13):
   y = 10 + i
   rx0, rx1 = bx0 - 2, bx1 + 2
   for x in range(rx0, rx1 + 1):
    t = 5 if i < 3 else 4 if i < 8 else 3
    if x % 3 == 0: t = max(1, t - 1)
    c.set(x, y, slate[t] if i > 6 else metal[t])
  c.hline(bx0 - 2, bx1 + 2, 10, metal[6]); c.hline(bx0 - 2, bx1 + 2, 22, iron[1])
  c.rect(bx0 + 4, 26, bx1 - 4, 33, iron[1])
  c.rect(bx0 + 5, 27, bx1 - 5, 32, glass[4]); c.hline(bx0 + 5, bx0 + 11, 27, glass[6])
  # Yellow safety bumper bollards at front corners.
  for px in (bx0, bx1 - 2):
   c.rect(px, 37, px + 2, 42, warm[4]); c.hline(px, px + 2, 37, warm[6]); c.hline(px, px + 2, 40, iron[1])

 # --- Boom gate mechanism & striped barrier arm extending right ---
 c.rect(bx1 + 2, 28, bx1 + 5, 41, warm[4] if v > 0 else iron[3])
 c.hline(bx1 + 2, bx1 + 5, 28, warm[6] if v > 0 else iron[5])
 c.hline(bx1 + 2, bx1 + 5, 34, iron[1]); c.hline(bx1 + 2, bx1 + 5, 37, iron[1])
 # Horizontal boom arm (crisp red & white hazard stripes).
 for x in range(bx1 + 4, 44):
  red = ((x - bx1) // 3) % 2 == 0
  top_col = '#c83e32' if red else '#e8e4d4'
  bot_col = '#8d261e' if red else '#bdb8a6'
  c.set(x, 30, top_col); c.set(x, 31, bot_col)
 # Fork catch post at far right end of boom.
 c.vline(42, 29, 41, iron[3]); c.vline(43, 29, 41, iron[1])
 c.hline(41, 44, 41, stone[3])
 soft_outline(c, iron[0], iron[2])
 return c.image()


def yard_shed(v=0):
 """Compact 3/4 top-down industrial yard outbuilding: maintenance shed,
 brick electrical substation, or Victorian boiler/weigh annex."""
 c = Canvas(62, 52)
 metal = RAMPS['galvanised7']
 slate = RAMPS['granite']
 brick = RAMPS['terracotta7']
 rust = RAMPS['rustred7']
 stone = RAMPS['limestone']
 iron = RAMPS['castiron7']
 oak = RAMPS['oak7']
 glass = RAMPS['blueglaze7']
 warm = RAMPS['brasspot7']
 x0, x1 = 5, 56

 if v == 0:
  # Corrugated galvanized maintenance & tool shed with large pitched 3/4 roof.
  for y in range(26, 48):
   for x in range(x0, x1 + 1):
    t = 4 if x % 2 == 0 else 3
    if x > x1 - 6: t = max(1, t - 1)
    if y > 43 and (x + y) % 5 == 0: c.set(x, y, rust[3])
    else: c.set(x, y, metal[t])
  # Generous 3/4 pitched corrugated roof (20px deep!).
  for y in range(6, 26):
   t_base = 5 if y < 11 else 4 if y < 18 else 3
   for x in range(x0 - 2, x1 + 3):
    t = t_base - (1 if x % 3 == 0 else 0)
    if (x * 7 + y * 3) % 23 == 0 and y > 13: c.set(x, y, rust[3])
    else: c.set(x, y, metal[max(1, t)])
  c.hline(x0 - 2, x1 + 2, 6, metal[6]); c.hline(x0 - 2, x1 + 2, 7, metal[5])
  c.hline(x0 - 2, x1 + 2, 25, iron[1]); c.hline(x0, x1, 26, iron[2])
  # Rooftop rotary turbine vents.
  for vx in (18, 42):
   c.rect(vx - 2, 10, vx + 2, 14, metal[4]); c.hline(vx - 2, vx + 2, 10, metal[6])
   c.hline(vx - 1, vx + 1, 12, iron[2])
  # Rolling steel workshop bay door + yellow corner bollards.
  c.rect(10, 30, 30, 47, iron[2])
  for y in range(31, 47):
   c.hline(11, 29, y, metal[4] if y % 2 == 0 else metal[2])
  c.rect(9, 41, 10, 48, warm[5]); c.rect(30, 41, 31, 48, warm[4])
  # High louvered workshop window & wall conduit.
  c.rect(36, 30, 50, 37, iron[1])
  for x in range(37, 50):
   for y in range(31, 37):
    c.set(x, y, glass[4] if y < 34 else glass[2])
  for vx in (41, 45): c.vline(vx, 31, 36, iron[2])
  c.hline(36, 50, 38, stone[4])
  # Corner concrete footing pads (leaving bay entrance clean).
  c.rect(x0, 48, x0 + 5, 49, stone[3]); c.rect(x1 - 7, 48, x1, 49, stone[2])
 elif v == 1:
  # Brick electrical substation outbuilding with rooftop ceramic HV bushings.
  for y in range(25, 48):
   for x in range(x0 + 1, x1):
    t = 4 if x < x0 + 6 else 2 if x > x1 - 6 else 3
    if y % 2 == 0 and (x + (y // 2) * 3) % 5 == 0: t = max(1, t - 1)
    c.set(x, y, brick[t])
  c.hline(x0 + 1, x1 - 1, 45, stone[4]); c.hline(x0 + 1, x1 - 1, 46, stone[3]); c.hline(x0 + 1, x1 - 1, 47, stone[2])
  # Heavy hipped concrete/slate 3/4 roof (17px deep!).
  for i in range(17):
   y = 8 + i
   inset = max(0, (12 - i) // 3)
   for x in range(x0 - 1 + inset, x1 + 2 - inset):
    t = 5 if i < 3 else 4 if i < 9 else 3 if i < 14 else 2
    if (x + i * 2) % 6 == 0: t = max(1, t - 1)
    c.set(x, y, slate[t])
  c.hline(x0 + 3, x1 - 3, 8, stone[5]); c.hline(x0 - 1, x1 + 1, 24, stone[4]); c.hline(x0 - 1, x1 + 1, 25, iron[1])
  # 3 ceramic porcelain HV roof insulators + galvanized busbar frame.
  c.hline(16, 45, 5, metal[5]); c.hline(16, 45, 6, iron[2])
  for ix in (19, 30, 41):
   for dy in range(0, 7):
    w = 2 if dy % 2 == 0 else 1
    c.hline(ix - w, ix + w, 6 + dy, stone[6] if dy % 2 == 0 else stone[3])
   c.rect(ix - 2, 13, ix + 2, 15, iron[3])
  # Twin louvered transformer doors + yellow HV diamond warning sign.
  c.rect(17, 29, 44, 46, iron[1])
  for y in range(30, 46):
   c.hline(18, 29, y, metal[3] if y % 2 == 0 else metal[1])
   c.hline(32, 43, y, metal[3] if y % 2 == 0 else metal[1])
  c.vline(30, 29, 46, iron[0]); c.vline(31, 29, 46, iron[4])
  # High-voltage hazard sign on right wall.
  c.rect(48, 33, 52, 37, warm[5]); c.set(50, 35, iron[0]); c.set(49, 34, warm[6])
  c.rect(x0 + 1, 48, x0 + 8, 49, stone[3]); c.rect(x1 - 8, 48, x1 - 1, 49, stone[2])
 else:
  # Victorian brick & timber boiler / coal-weigh annex with skylight & brick flue.
  for y in range(26, 48):
   for x in range(x0, x1):
    t = 4 if x < x0 + 6 else 2 if x > x1 - 6 else 3
    if y % 2 == 0 and (x + (y // 2) * 3) % 5 == 0: t = max(1, t - 1)
    c.set(x, y, brick[t])
  # Dark slate 3/4 roof with glazed monitor skylight along ridge.
  for y in range(8, 26):
   for x in range(x0 - 2, x1 + 2):
    t = 5 if y < 12 else 4 if y < 18 else 3
    if (x + (y // 2) * 2) % 4 == 0: t = max(1, t - 1)
    c.set(x, y, slate[t])
  c.hline(x0 - 2, x1 + 1, 8, stone[5]); c.hline(x0 - 2, x1 + 1, 25, iron[1])
  # Roof skylight monitor.
  c.rect(14, 11, 36, 17, iron[2]); c.rect(15, 12, 35, 16, glass[4])
  for sx in range(19, 35, 4): c.vline(sx, 12, 16, iron[2])
  c.hline(14, 36, 11, stone[5])
  # Stout brick boiler stack on right roof corner.
  c.rect(45, 2, 52, 19, brick[3])
  c.vline(45, 2, 19, brick[4]); c.vline(52, 2, 19, brick[1])
  c.hline(44, 53, 2, stone[5]); c.hline(45, 52, 1, iron[1]); c.hline(44, 53, 5, brick[1])
  # Heavy timber sliding freight door + multipane factory window.
  c.rect(10, 30, 28, 47, oak[2])
  for x in range(11, 28):
   c.vline(x, 31, 46, oak[4] if x % 3 == 0 else oak[3])
  c.hline(9, 29, 29, iron[3]); c.hline(10, 28, 38, iron[2])
  c.rect(34, 30, 49, 41, stone[4]); c.rect(35, 31, 48, 40, glass[3])
  for gx in (39, 44): c.vline(gx, 31, 40, iron[2])
  c.hline(35, 48, 35, iron[2]); c.hline(34, 49, 41, stone[5])
  c.rect(x0, 48, x0 + 7, 49, stone[3]); c.rect(x1 - 8, 48, x1 - 1, 49, stone[2])

 soft_outline(c, iron[0], iron[2])
 return c.image()


def shipping_container(v=0):
 """A 20ft corrugated steel ISO shipping container in 3/4 top-down view:
 cobalt blue, oxide rust-red, or Soviet olive."""
 c = Canvas(54, 36)
 m = RAMPS[['paintblue7', 'terracotta7', 'bingreen7'][v]]
 rust = RAMPS['rustred7']
 iron = RAMPS['castiron7']
 chalk = RAMPS['linen7']
 x0, x1 = 3, 50
 # Deep 3/4 corrugated roof plane (14px deep!).
 for y in range(5, 19):
  for x in range(x0, x1 + 1):
   rib = (x - x0) % 4
   t = 5 if rib == 1 else 4 if rib in (0, 2) else 3
   if y < 8: t = min(6, t + 1)
   if y > 16: t = max(2, t - 1)
   if (x * 5 + y * 7) % 37 == 0: c.set(x, y, rust[3])
   else: c.set(x, y, m[t])
 # Top perimeter header rails & corner twist-lock castings.
 c.hline(x0, x1, 5, m[6]); c.hline(x0, x1, 18, m[5]); c.hline(x0, x1, 19, m[1])
 # Vertical corrugated front wall (13px tall).
 for y in range(20, 33):
  for x in range(x0, x1 + 1):
   rib = (x - x0) % 4
   t = 4 if rib == 1 else 3 if rib in (0, 2) else 2
   if x > x1 - 12: t = max(1, t - 1)
   if y >= 31 and (x + y) % 3 == 0: c.set(x, y, rust[2])
   else: c.set(x, y, m[t])
 # End cargo door panel & vertical steel locking rods on right side.
 c.vline(x1 - 10, 20, 32, m[1])
 for rx in (x1 - 7, x1 - 4):
  c.vline(rx, 20, 32, iron[4]); c.vline(rx + 1, 20, 32, iron[1])
 # Faded white stencil code on upper-left wall.
 for sx in (9, 11, 14, 16, 19):
  c.set(sx, 23, chalk[5]); c.set(sx, 24, chalk[4])
 # Heavy steel corner castings (top & bottom feet — creates crisp 3/4 grounding!).
 for cx0, cx1 in ((x0, x0 + 5), (x1 - 5, x1)):
  c.rect(cx0, 5, cx1, 7, iron[4]); c.hline(cx0, cx1, 5, iron[6])
  c.rect(cx0, 32, cx1, 34, iron[2]); c.hline(cx0, cx1, 32, iron[4])
 c.hline(x0 + 6, x1 - 6, 32, m[1])
 soft_outline(c, m[0], m[2])
 return c.image()


def pipe_stack(v=0):
 """Industrial yard material staging: stacked flanged steel pipes, bundled
 rolled I-beams, or giant timber cable reels."""
 c = Canvas(46, 32)
 steel = RAMPS['galvanised7']
 iron = RAMPS['castiron7']
 rust = RAMPS['rustred7']
 oak = RAMPS['oak7']
 ash = RAMPS['ash7']
 coal = RAMPS['blackiron7']

 if v == 0:
  # Pyramid of 3-2-1 steel pipes resting on two oak timber sleepers.
  for sx in (10, 32):
   c.rect(sx, 25, sx + 4, 30, oak[2]); c.hline(sx, sx + 4, 25, oak[4]); c.hline(sx, sx + 4, 30, oak[1])
  def draw_pipe(x0, x1, cy, r):
   for dy in range(-r, r + 1):
    # Cylindrical top-lit shading across horizontal barrel.
    ny = dy / max(1, r)
    t = 6 if ny < -0.55 else 5 if ny < -0.15 else 4 if ny < 0.25 else 3 if ny < 0.65 else 2
    for x in range(x0, x1 + 1):
     col = rust[t - 1] if (x * 7 + dy * 5) % 29 == 0 else steel[t]
     c.set(x, cy + dy, col)
   # Raised weld collar rings.
   for rx in (x0 + 6, x1 - 9):
    c.vline(rx, cy - r, cy + r, steel[6]); c.vline(rx + 1, cy - r, cy + r, iron[2])
   # Perspective elliptical hollow mouth & flange on right end.
   for dy in range(-r, r + 1):
    for dx in range(-2, 3):
     d = (dx / 2.2) ** 2 + (dy / (r + 0.3)) ** 2
     if d <= 1.0:
      c.set(x1 + dx, cy + dy, iron[0] if d < 0.45 else iron[4] if dx < 0 else iron[2])
  # Back row, middle row, top pipe (painter's order).
  draw_pipe(5, 39, 22, 4); draw_pipe(7, 41, 24, 4)
  draw_pipe(6, 40, 15, 4); draw_pipe(8, 38, 9, 4)
 elif v == 1:
  # Stacked oxide-red primed rolled steel I-beams on timber sleepers.
  for sx in (9, 33):
   c.rect(sx, 25, sx + 4, 30, oak[2]); c.hline(sx, sx + 4, 25, oak[4])
  for tier, (y0, x0, x1) in enumerate(((20, 4, 40), (14, 5, 41), (8, 7, 39))):
   c.hline(x0, x1, y0, rust[5]); c.hline(x0, x1, y0 + 1, rust[4])
   c.hline(x0, x1, y0 + 2, rust[2]); c.hline(x0, x1, y0 + 3, rust[3])
   c.hline(x0, x1, y0 + 4, rust[5]); c.hline(x0, x1, y0 + 5, rust[1])
   # Cut I-beam cross-section on right face.
   for dy in range(6):
    c.set(x1, y0 + dy, iron[4] if dy in (0, 4) else iron[1])
    c.set(x1 - 1, y0 + dy, iron[5] if dy in (0, 4) else iron[2])
  # Steel binding straps around the bundle.
  for bx in (14, 30):
   c.vline(bx, 8, 25, iron[4]); c.vline(bx + 1, 8, 25, iron[1])
 else:
  # Pair of massive industrial wooden cable reels wound with black power cable.
  for cx, cy, rx, ry in ((14, 17, 9, 11), (32, 18, 9, 11)):
   # Rear flange cheek.
   for dy in range(-ry, ry + 1):
    for dx in range(-rx, rx + 1):
     if (dx / rx) ** 2 + (dy / ry) ** 2 <= 1.0:
      c.set(cx + 4 + dx, cy - 2 + dy, oak[2] if dy > 0 else oak[3])
   # Wound black armored cable drum between cheeks.
   for dy in range(-ry + 2, ry - 1):
    t = 5 if dy < -4 else 4 if dy < 1 else 2 if dy < 6 else 1
    for dx in range(-2, 5):
     c.set(cx + dx, cy - 1 + dy, coal[t if (dy % 2 == 0) else max(0, t - 1)])
   # Front wooden flange wheel with radial stave boards & steel hub bolt.
   for dy in range(-ry, ry + 1):
    for dx in range(-rx, rx + 1):
     d = (dx / rx) ** 2 + (dy / ry) ** 2
     if d <= 1.0:
      t = 5 if dy < -4 else 4 if dy < 3 else 3
      if dx % 3 == 0: t = max(2, t - 1)
      if d > 0.78: t = min(6, t + 1) if dy < 0 else max(1, t - 1)
      c.set(cx - 2 + dx, cy + dy, ash[t])
   c.rect(cx - 4, cy - 2, cx, cy + 2, iron[3]); c.set(cx - 2, cy, iron[0])
 soft_outline(c, iron[0], iron[2])
 return c.image()


def bulk_heap(v=0):
 """An organic 3/4 stockpile mound: anthracite coal, iron ore & scrap, or
 pale limestone aggregate."""
 c = Canvas(46, 28)
 ramp = RAMPS[['castiron7', 'rustred7', 'limestone'][v]]
 accent = RAMPS[['paintblue7', 'galvanised7', 'linen7'][v]]
 # Twin-peaked elliptical mound silhouette (naturally rounded at base!).
 for y in range(4, 26):
  for x in range(3, 43):
   d1 = ((x - 19) / 16.5) ** 2 + ((y - 18) / 8.2) ** 2
   d2 = ((x - 30) / 11.5) ** 2 + ((y - 19) / 6.8) ** 2
   # Tapered peak envelope above y=18.
   peak1 = abs(x - 19) / 14.5 + max(0, 18 - y) / 12.5
   peak2 = abs(x - 30) / 10.5 + max(0, 19 - y) / 9.5
   in_base = (d1 <= 1.0 or d2 <= 1.0) and y >= 15
   in_cone = (peak1 <= 1.02 or peak2 <= 1.0) and y < 18
   if not (in_base or in_cone): continue
   # Faceted rock/lump height shading (top-left lit, cool shadow base).
   h = max(0.0, (24 - y) / 18.0)
   side = (22 - x) / 30.0
   n = ((x * 17 + y * 31) ^ (x * 7)) % 11
   val = h * 4.5 + side * 1.4 + (n - 5) * 0.28
   idx = max(1, min(6, int(round(val + 1.2))))
   if v == 0 and n == 10 and y < 18:
    c.set(x, y, accent[4])  # glossy blue-black anthracite facet glint
   elif v == 1 and n == 9 and 9 < y < 22:
    c.set(x, y, accent[4] if x < 24 else accent[2])  # steel scrap glints in ore
   elif v == 2 and idx >= 5:
    c.set(x, y, accent[min(6, idx)])
   else:
    c.set(x, y, ramp[idx])
 # Loose scattered chunks around front apron.
 for lx, ly in ((7, 24), (11, 25), (35, 25), (39, 23), (24, 26)):
  c.set(lx, ly, ramp[3]); c.set(lx + 1, ly, ramp[2])
 soft_outline(c, ramp[0], ramp[2])
 return c.image()


def industrial_dumpster(v=0):
 """A heavy 3/4 top-down steel factory skip / roll-off waste dumpster loaded
 with crates or scrap metal."""
 c = Canvas(40, 30)
 m = RAMPS[['bingreen7', 'rustred7', 'paintblue7'][v]]
 iron = RAMPS['castiron7']
 oak = RAMPS['oak7']
 steel = RAMPS['galvanised7']
 warm = RAMPS['brasspot7']
 # Trapezoidal open skip rim & dark interior well (y=5..13).
 for y in range(5, 14):
  pad = max(0, (12 - y) // 3)
  c.hline(3 + pad, 36 - pad, y, m[1] if y > 6 else m[5])
  c.hline(4 + pad, 35 - pad, y, iron[1] if y > 7 else m[4])
 # Heaped waste inside the mouth (crates, steel pipes, or scrap bags).
 if v == 0:
  c.rect(8, 6, 17, 11, oak[4]); c.hline(8, 17, 6, oak[6]); c.vline(13, 6, 11, oak[2])
  c.rect(20, 7, 29, 11, oak[3]); c.hline(20, 29, 7, oak[5])
 elif v == 1:
  for i in range(6):
   c.set(8 + i * 3, 7 + (i % 3), steel[5]); c.set(9 + i * 3, 8 + (i % 3), steel[3])
   c.set(10 + i * 3, 9 + (i % 2), iron[4])
 else:
  c.rect(8, 7, 19, 11, steel[3]); c.hline(8, 19, 7, steel[5])
  c.rect(22, 8, 31, 11, iron[3]); c.hline(22, 31, 8, iron[5])
 # Front lip & slanted ribbed steel front wall (y=12..26).
 c.hline(3, 36, 12, m[6]); c.hline(3, 36, 13, m[5])
 for y in range(14, 27):
  taper = (y - 14) // 4
  x0, x1 = 3 + taper, 36 - taper
  for x in range(x0, x1 + 1):
   t = 4 if x < 12 else 2 if x > 28 else 3
   if x in (11, 20, 29): t = min(5, t + 1)
   if x in (12, 21, 30): t = max(1, t - 1)
   c.set(x, y, m[t])
 # Side lifting trunnion lugs & yellow safety corner tape.
 c.rect(2, 16, 4, 19, iron[4]); c.rect(35, 16, 37, 19, iron[2])
 c.rect(5, 15, 7, 17, warm[5]); c.rect(32, 15, 34, 17, warm[4])
 # Bottom steel base skids (clean stepped 3/4 grounding!).
 c.rect(7, 27, 13, 28, iron[3]); c.rect(26, 27, 32, 28, iron[2])
 c.hline(14, 25, 26, m[1])
 soft_outline(c, m[0], m[2])
 return c.image()


def floodlight_mast(v=0):
 """A tall industrial yard floodlight tower (galvanized lattice or Victorian
 cast-iron arc-lamp mast) for compound corners."""
 c = Canvas(22, 62)
 metal = RAMPS['galvanised7']
 iron = RAMPS['castiron7']
 stone = RAMPS['limestone']
 glow = RAMPS['creamglaze7']
 warm = RAMPS['brasspot7']
 cx = 11

 if v == 0:
  # Stepped octagonal concrete plinth.
  c.rect(6, 55, 16, 59, stone[3]); c.hline(6, 16, 55, stone[5]); c.hline(7, 15, 60, stone[2])
  c.rect(8, 52, 14, 55, stone[4]); c.hline(8, 14, 52, stone[6])
  # Tapered galvanized lattice tower shaft (y=12..52).
  for y in range(12, 52):
   hw = 2 if y > 36 else 1
   c.set(cx - hw, y, metal[5]); c.set(cx + hw, y, metal[3])
   if y % 5 == 0: c.hline(cx - hw, cx + hw, y, metal[4])
   elif hw == 2:
    bx = cx - 1 + ((y % 4) // 2) * 2
    c.set(bx, y, metal[2])
  # Top steel crossbar & twin angled halogen floodlight housings.
  c.hline(3, 19, 11, metal[5]); c.hline(3, 19, 12, iron[2])
  for lx in (5, 15):
   c.rect(lx - 2, 5, lx + 2, 10, iron[3]); c.hline(lx - 2, lx + 2, 5, metal[6])
   c.rect(lx - 1, 7, lx + 1, 9, glow[6]); c.set(lx, 8, warm[6])
 else:
  # Victorian cast-iron yard arc-lamp mast with twin frosted globes.
  c.rect(7, 54, 15, 59, iron[2]); c.hline(7, 15, 54, iron[4]); c.hline(8, 14, 60, iron[1])
  c.rect(9, 48, 13, 54, iron[3]); c.vline(9, 48, 54, iron[5])
  for y in range(14, 48):
   c.set(cx - 1, y, iron[4]); c.set(cx, y, iron[3]); c.set(cx + 1, y, iron[1])
  for cy in (20, 34, 47): c.hline(cx - 2, cx + 2, cy, iron[5])
  # Twin scrolled bracket arms & frosted glass arc globes under enamel hoods.
  c.hline(4, 18, 13, iron[4]); c.hline(5, 17, 14, iron[2])
  c.set(cx, 10, iron[5]); c.vline(cx, 11, 14, iron[4])
  for lx in (5, 17):
   c.hline(lx - 2, lx + 2, 14, iron[5]); c.hline(lx - 2, lx + 2, 15, iron[2])
   c.rect(lx - 1, 16, lx + 1, 19, glow[5]); c.set(lx, 17, glow[6]); c.set(lx, 18, warm[6])
 soft_outline(c, iron[0], iron[2])
 return c.image()

