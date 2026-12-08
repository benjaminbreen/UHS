"""Original, palette-limited pixel recipes. No downloaded pixels are used.
Run with Pillow 10+. Integer coordinates and seeded decoration keep builds repeatable.
Sprites may span cells; collision footprints belong to world data, not opaque pixels.
"""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import json, random, math, re, sys
ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'public/packs'; OUT.mkdir(exist_ok=True,parents=True)
S={}
P={'ink':'#343c35','grass':'#778b43','grassL':'#8d9b4d','grassD':'#6c813d','sand':'#b9ae77','dirt':'#b9a072','dirtL':'#c5ad7a','water':'#20616d','waterL':'#418c94','stone':'#bab49a','stoneD':'#9a9b86','stoneL':'#cfccb4','roof':'#b55235','roofL':'#dd7948','roofD':'#6d382d','plaster':'#d6c69c','plasterL':'#e6d7ae','plasterD':'#b4a07d','wood':'#816342','woodL':'#b29361','leaf':'#5b7d45','leafL':'#839950','leafD':'#3e633e'}
def new(w,h):
 im=Image.new('RGBA',(w,h)); return im,ImageDraw.Draw(im)
def add(n,im): S[n]=im
for theme,base,hi,lo in [('grass',P['grass'],P['grassL'],P['grassD']),('dry','#a8ad70','#b6b87c','#949b62'),('dirt',P['dirt'],P['dirtL'],'#ab926a'),('sand','#c5b47e','#d1c08a','#b8a976'),('water',P['water'],P['waterL'],'#235965'),('field','#8b7753','#a08b5c','#78694b'),('floor','#b89a6b','#c7ac7c','#a08660')]:
 for v in range(4):
  im,d=new(16,16);d.rectangle((0,0,15,15),fill=base);r=random.Random(v+len(theme)*57)
  for j in range(5 if theme!='water' else (2 if v==0 else 0)):
   x,y=r.randrange(1,14),r.randrange(1,15);d.line((x,y,x+(r.randrange(1,4) if theme=='water' else 1),y),fill=hi if j%2 else lo)
  if theme=='grass':
   for x,y in [(2+v,3),(10,9+v)]: d.point((x,y),fill=lo);d.line((x+1,y-1,x+1,y),fill=hi)
  if theme=='field':
   for y in [3,11]:
    d.line((0,y,15,y),fill=lo);d.line((0,y+1,15,y+1),fill=hi)
    for x in range(2,16,5):
     d.line((x,y+1,x,y-3),fill='#a7a05b');d.line((x-1,y-2,x+1,y-2),fill='#d4b96f')
  add(f'{theme}{v}',im)
# Broken limestone flagstones: quiet broad faces, irregular joints and chipped corners.
for v in range(4):
 im,d=new(16,16);d.rectangle((0,0,15,15),fill='#969582');r=random.Random(381+v)
 for row in range(2):
  y=row*8;offset=[0,4,1,5][(row+v)%4]
  for col in range(-1,3):
   x=col*9+offset;c=['#bab6a0','#b4b09b','#aaa995','#bfb9a2'][r.randrange(4)]
   d.polygon([(x+1,y),(x+7,y),(x+8,y+1),(x+8,y+6),(x+6,y+7),(x+1,y+7),(x,y+5),(x,y+1)],fill=c)
   d.line((x+2,y+1,x+5,y+1),fill='#cbc4ad');d.line((x+2,y+7,x+5,y+7),fill='#a2a08d')
   if r.random()<.5:d.point((x+3,y+4),fill='#aaa995')
 add(f'paving{v}',im)
im,d=new(16,16);d.rectangle((0,0,15,15),fill=P['wood']);
for x in [0,5,10,15]: d.line((x,0,x,15),fill=P['woodL'])
d.line((0,3,15,3),fill='#665640');d.line((0,12,15,12),fill='#665640');add('bridge',im)
from art.shrubs import ramp as tone_ramp
from art.fungi import _log
from art.succulents import _put
def _draw_gate(im, style, opened):
 # Exact 5-step ramps from src/content/settlements/boundaries.ts: outline, shadow, body, light, highlight.
 ramps={
  'timber':('#2a1d14','#57412c','#7a5d3f','#9c7c56','#b7976c'),
  'picket':('#3a3a3c','#9a9a92','#c9c8bd','#e6e4d8','#f7f6ee'),
  'bamboo':('#2f2a14','#6d6530','#978c45','#bdb15e','#d8cd80'),
  'wattle':('#2e2215','#5a4428','#7e6238','#a2854f','#bca068'),
 }
 r=ramps[style]
 iron='#363b44'; cord='#3d2f1e'
 top=8 if style=='wattle' else (7 if style=='picket' else 6)
 # Two flanking gate posts with lit left face, shaded right face, and dark rim.
 for px in (1,12):
  for y in range(top+1,22):
   _put(im,px,y,r[0]); _put(im,px+1,y,r[3]); _put(im,px+2,y,r[2]); _put(im,px+3,y,r[0])
  _put(im,px+1,top,r[4]); _put(im,px+2,top,r[3])
  _put(im,px,top,r[0]); _put(im,px+3,top,r[0])
  _put(im,px+1,top-1,r[0]); _put(im,px+2,top-1,r[0])
  if style=='picket':
   _put(im,px+1,top-1,r[4]); _put(im,px+2,top-1,r[3]); _put(im,px+1,top-2,r[0]); _put(im,px+2,top-2,r[0])
  elif style=='bamboo':
   for ny in (11,17):
    _put(im,px+1,ny,r[1]); _put(im,px+2,ny,r[1])
    _put(im,px+1,ny-1,r[4])
 # Gate leaf: closed spans x=4..11; open swings inward-up from left post (x=4..8).
 if not opened:
  if style=='picket':
   for ry in (11,18):
    for x in range(4,12): _put(im,x,ry,r[3]); _put(im,x,ry+1,r[1])
   for sx in (5,8,10):
    _put(im,sx,9,r[0]); _put(im,sx,10,r[4])
    for y in range(10,20): _put(im,sx,y,r[4] if y<14 else r[3]); _put(im,sx+1,y,r[2] if sx<10 else r[1])
    _put(im,sx,20,r[0]); _put(im,sx+1,20,r[0])
   _put(im,11,14,iron); _put(im,4,12,iron); _put(im,4,18,iron)
  elif style=='bamboo':
   for ry in (10,18):
    for x in range(4,12): _put(im,x,ry,r[4]); _put(im,x,ry+1,r[1])
   for sx in (5,7,9,11):
    for y in range(9,20): _put(im,sx,y,r[3] if (sx+y)%3 else r[4]); _put(im,sx,14,r[1])
   for cx in (5,10):
    for ry in (10,18): _put(im,cx,ry,cord); _put(im,cx+1,ry+1,cord)
  elif style=='wattle':
   for y in range(11,20):
    for x in range(4,12):
     weave=(x+y)%4
     _put(im,x,y,r[3] if weave==0 else r[2] if weave<3 else r[1])
   for x in range(4,12): _put(im,x,10,r[0]); _put(im,x,20,r[0])
   for sx in (6,9):
    for y in range(10,20): _put(im,sx,y,r[1])
  else:
   for ry in (9,14,19):
    for x in range(4,12): _put(im,x,ry,r[4]); _put(im,x,ry+1,r[1])
   for k in range(8): _put(im,4+k,19-k*10//8,r[3]); _put(im,4+k,18-k*10//8,r[2])
   _put(im,4,10,iron); _put(im,4,19,iron); _put(im,11,14,iron)
 else:
  # Open leaf swung inward-up from left hinge post (x=4..8, lifting 1px per column).
  for dx in range(5):
   x=4+dx; lift=dx
   if style=='picket':
    for ry in (11,18): _put(im,x,ry-lift,r[3]); _put(im,x,ry+1-lift,r[1])
    if dx in (1,3):
     _put(im,x,9-lift,r[0])
     for y in range(10,20): _put(im,x,y-lift,r[4] if y<15 else r[3])
     _put(im,x,20-lift,r[0])
   elif style=='bamboo':
    for ry in (10,18): _put(im,x,ry-lift,r[4]); _put(im,x,ry+1-lift,r[1])
    if dx in (1,3):
     for y in range(9,20): _put(im,x,y-lift,r[3] if y!=14 else r[1])
     _put(im,x,10-lift,cord); _put(im,x,18-lift,cord)
   elif style=='wattle':
    _put(im,x,10-lift,r[0]); _put(im,x,20-lift,r[0])
    for y in range(11,20): _put(im,x,y-lift,r[3] if (x+y)%3==0 else r[2] if (x+y)%3==1 else r[1])
   else:
    for ry in (9,14,19): _put(im,x,ry-lift,r[4]); _put(im,x,ry+1-lift,r[1])
    if dx in (1,3):
     for y in range(10,19): _put(im,x,y-lift,r[2])
  # Free stile at outer end of open leaf
  for y in range((10 if style=='wattle' else 9)-4, 20-4):
   _put(im,8,y,r[1] if style!='picket' else r[3])
  _put(im,8,(10 if style=='wattle' else 9)-5,r[0])
  _put(im,4,10,iron if style!='bamboo' else cord)
  _put(im,4,18,iron if style!='bamboo' else cord)
 return im
# The first recipes below drew these as flat boxes, and nothing later in the
# build (art_world.paint_world) replaces them.
def redrawn(name,im):
 if name=='log':_log(im,tone_ramp('#7a5a3c'),2,12,17,3.5,random.Random(name))
 else:
  opened=name.endswith('-open')
  base=name[:-5] if opened else name
  style=base.split('-',1)[1] if '-' in base else 'timber'
  _draw_gate(im,style,opened)
 return im
GATE_NAMES=['gate','gate-open','gate-picket','gate-picket-open','gate-bamboo','gate-bamboo-open','gate-wattle','gate-wattle-open']
for name in ['bush','reeds','rock','flowers','wheat','flax','log','basket','amphora','jug','well','fire','bench','fence','ladder','door','door-open','mat','bed','oven','crate','fish','tool','bread','grain','coin','obsidian','wool',*GATE_NAMES]:
 w,h=(32,32) if name in ['well','oven'] else (16,24)
 im,d=new(w,h);d.ellipse((2,h-7,w-2,h-2),fill=(39,44,32,65))
 if name in ['amphora','jug']:
  d.ellipse((3,7,13,21),fill='#774d35');d.ellipse((4,6,12,19),fill='#be8650');d.rectangle((6,3,10,9),fill='#c89c60');d.line((6,3,10,3),fill='#695038');d.line((5,10,5,16),fill='#e0b978');
  if name=='amphora':d.arc((1,6,7,14),60,280,fill='#b08150',width=2);d.arc((9,6,15,14),260,120,fill='#b08150',width=2)
 elif name in ['basket','crate']:
  d.rectangle((3,10,13,20),fill='#8b6941');d.rectangle((4,11,12,18),fill='#bb9258')
  for y in [12,15,18]:d.line((3,y,13,y),fill='#7b603d')
  if name=='basket':d.ellipse((3,7,13,12),fill='#c0a271');d.ellipse((5,8,11,10),fill='#665439')
  else:d.line((4,11,12,18),fill='#d0af72',width=2)
 elif name in ['bush','flowers','flax']:
  for x,y in [(5,17),(10,15),(8,11)]:d.ellipse((x-4,y-4,x+4,y+4),fill='#47643c');d.ellipse((x-3,y-4,x+3,y),fill='#879b51')
  if name!='bush':
   for x,y in [(4,13),(9,9),(11,16)]:d.rectangle((x,y,x+1,y+1),fill='#d9bb79' if name=='flowers' else '#8ca6b7')
 elif name in ['reeds','wheat']:
  for x,y in [(3,9),(7,5),(11,8),(14,11)]:d.line((x,21,x,y),fill='#718048');d.line((x,y,x,y+5),fill='#bea361' if name=='wheat' else '#8f7949',width=2)
 elif name=='rock':
  d.polygon([(2,18),(3,12),(7,8),(12,10),(15,17),(11,21),(4,21)],fill='#636d60');d.polygon([(3,16),(4,12),(8,9),(12,11),(10,16)],fill='#a5ab91');d.line((10,16,12,20),fill='#87907d')
 elif name in ['fence','gate','gate-open','ladder']:
  for x in [2,13]:d.rectangle((x,5,x+1,22),fill='#665337');d.line((x,6,x,20),fill='#aa8c59')
  ys=[7,11,15,19] if name=='ladder' else [10,17]
  for y in ys:d.rectangle((3,y,13 if name!='gate-open' else 5,y+1),fill='#ac8e5b')
 elif name in ['door','door-open']:
  d.rectangle((3,4,13,23),fill='#554c3b')
  if name=='door':
   d.rectangle((4,5,12,22),fill='#876a44');d.line((8,6,8,22),fill='#a88a57');d.rectangle((10,14,11,15),fill='#d2b579')
 elif name in ['well','oven']:
  d.ellipse((4,12,28,29),fill='#777766');d.rectangle((4,14,28,23),fill='#a2a087');d.ellipse((4,8,28,21),fill='#d2c7a3');d.ellipse((8,11,24,18),fill='#595e52');d.ellipse((10,13,22,17),fill='#487d7e')
  if name=='oven':d.ellipse((5,4,27,25),fill='#b99b71');d.ellipse((11,15,21,25),fill='#564d3b')
  for x in [7,15,23]:d.line((x,20,x,25),fill='#777968')
 elif name=='fire':
  d.ellipse((1,16,15,23),fill='#777b68');d.ellipse((3,17,13,21),fill='#514d3e');d.polygon([(4,19),(3,15),(7,10),(8,5),(11,12),(12,17),(10,21)],fill='#c57740');d.polygon([(6,19),(7,13),(9,10),(10,18),(8,20)],fill='#ebc565')
 elif name in ['mat','bed','bench']:
  d.rectangle((1,12,14,20),fill='#766040');d.rectangle((2,12,13,17),fill='#ae9162')
  if name in ['bed','mat']:d.rectangle((3,12,12,19),fill='#b89469');d.rectangle((3,12,6,18),fill='#d2c397')
 elif name=='tool':
  d.polygon([(3,19),(11,7),(13,3),(14,9),(7,19)],fill='#727e73');d.line((6,15,13,5),fill='#c4c9ab',width=2);d.line((3,21,7,16),fill='#916d46',width=3);d.line((4,15,8,19),fill='#b29a65')
 elif name=='bread':
  d.ellipse((2,10,14,21),fill='#906d40');d.ellipse((2,8,14,19),fill='#c69d5f');d.arc((3,9,13,18),190,290,fill='#e2bd79');
  for x in [5,8,11]:d.line((x,10,x-2,14),fill='#976d3e')
 elif name=='coin':
  d.ellipse((3,10,13,20),fill='#94753d');d.ellipse((3,8,13,18),fill='#d1ae59');d.arc((4,9,12,17),190,320,fill='#efce7d');d.line((8,11,8,15),fill='#947440');d.line((6,13,10,13),fill='#ae8c49')
 elif name=='grain':
  d.polygon([(4,9),(12,9),(14,18),(12,21),(3,21),(2,17)],fill='#a2854d');d.polygon([(5,10),(10,10),(12,18),(5,19)],fill='#c4a569');d.ellipse((4,7,12,11),fill='#dcc281');d.line((5,9,11,9),fill='#856b3e')
 elif name=='fish':
  d.polygon([(2,11),(5,14),(2,18)],fill='#668b84');d.ellipse((5,10,14,18),fill='#83a19a');d.line((7,11,12,11),fill='#bed0b7');d.point((12,13),fill='#334b45');d.line((10,17,8,20),fill='#58796e')
 elif name=='obsidian':
  d.polygon([(2,18),(6,8),(11,5),(13,17),(9,21)],fill='#3e4649');d.polygon([(6,10),(11,6),(8,17),(3,18)],fill='#71817b');d.line((11,7,10,15),fill='#9daa96')
 elif name=='wool':
  for x,y in [(5,14),(10,13),(9,18),(4,18)]:d.ellipse((x-3,y-3,x+3,y+3),fill='#dbd4b2');d.arc((4,12,11,19),30,300,fill='#aaa888')
 if name in ('log',*GATE_NAMES):
  im,d=new(w,h);d.ellipse((2,h-7,w-2,h-2),fill=(39,44,32,65));redrawn(name,im)
 add(name,im)
for name in ['sheep','goat','lizard','chicken']:
 for frame in range(2):
  im,d=new(24,20);d.ellipse((3,16,22,19),fill=(29,39,28,60))
  if name=='lizard':
   d.line((4,14,12,11,19,12),fill='#708b48',width=2);d.line((9,12,8,16),fill='#556c3d');d.line((13,12,15,15),fill='#556c3d');d.point((19,11),fill='#343d33')
  elif name=='chicken':
   d.ellipse((7,7,16,14),fill='#ded8b6');d.rectangle((15,5,18,10),fill='#d5cba7');d.point((18,7),fill='#373f35');d.rectangle((15,4,17,5),fill='#ad624a');d.line((10,14,10+frame,17),fill='#a78b52')
  else:
   for x in [6,15]:d.line((x,13,x+frame,17),fill='#6b5e45',width=2)
   d.ellipse((3,5,18,14),fill='#89866c');d.ellipse((3,4,18,12),fill='#d8d1ad' if name=='sheep' else '#bba57a');d.rectangle((16,4,21,10),fill='#615b47');d.line((17,3,18,1),fill='#b9aa7a');d.point((20,5),fill='#ddd8b8')
   if name=='sheep':
    for x,y in [(6,5),(10,4),(14,6),(9,9)]:d.line((x,y,x+2,y),fill='#eeead0')
  add(f'{name}{frame}',im)
# A complete small civic facade, using the same wall/roof colors.
im,d=new(112,88);d.rectangle((5,72,106,83),fill='#9d9d87');d.rectangle((9,70,102,76),fill='#d3c9a5');d.rectangle((14,33,97,70),fill='#b7a783');d.polygon([(5,33),(55,7),(106,33)],fill='#9b674a');d.polygon([(10,31),(55,11),(101,31)],fill='#d3bf92');d.line((11,33,101,33),fill='#e2d2a7',width=3)
for x in [17,37,69,89]:d.rectangle((x,37,x+5,69),fill='#d6c9a6');d.line((x+5,38,x+5,69),fill='#a99978');d.rectangle((x-2,35,x+7,38),fill='#e0d3ae');d.rectangle((x-2,68,x+7,71),fill='#e0d3ae')
d.rectangle((49,45,63,71),fill='#5d5b48');add('hall',im)
# Stone river retaining walls live on the water side, preserving walkable bank tiles.
for side in ['east','west','north','south']:
 im,d=new(16,16)
 if side in ['east','west']:
  x=10 if side=='east' else 0
  d.rectangle((x,0,x+5,15),fill='#555b51')
  for y in [0,8]:
   d.rectangle((x+1,y,x+5,y+6),fill='#9c9c89');d.line((x+2,y,x+5,y),fill='#d8ceb0');d.line((x+5,y+1,x+5,y+6),fill='#bab5a0')
  d.line((x,0,x,15),fill='#344a46')
 else:
  y=0 if side=='north' else 9
  d.rectangle((0,y,15,y+6),fill='#586359')
  for x in [0,8]:
   d.rectangle((x,y,x+6,y+5),fill='#9d9e8c');d.line((x,y,x+6,y),fill='#e0d5b5');d.line((x,y+5,x+6,y+5),fill='#777b6c')
 add(f'quay-{side}',im)
# A repeatable three-cell stone arch projects over water beneath the walking deck.
im,d=new(48,32)
d.rectangle((0,0,47,25),fill='#757d73')
for row in range(4):
 for col in range(-1,7):
  x=col*9+(row%2)*4;y=row*6
  d.rectangle((x,y,x+7,y+4),fill='#aaa997' if (row+col)%3 else '#bdb69e')
  d.line((x,y,x+6,y),fill='#ccc6ad')
d.ellipse((9,7,39,39),fill=(0,0,0,0));d.rectangle((9,22,39,31),fill=(0,0,0,0))
d.arc((6,5,41,42),180,360,fill='#656e63',width=3)
d.arc((7,5,40,40),185,355,fill='#c1beaa',width=3)
for x,y in [(11,12),(16,8),(22,6),(29,7),(35,10)]:d.line((x,y,x+1,y+3),fill='#818575')
d.rectangle((0,0,47,3),fill='#d5cdb1');d.line((0,4,47,4),fill='#616b60')
add('bridge-arch',im)
from art.atlas import pack_atlas, timed, report_times, save_png, write_text
ONLY_SHEETS = set(sys.argv[sys.argv.index('--sheets') + 1].split(',')) if '--sheets' in sys.argv else None
def _want(sheet): return ONLY_SHEETS is None or sheet in ONLY_SHEETS
if _want('atlas') or _want('terrain'):
    from art_world import paint_world
    with timed('world'):paint_world(S)
from art.buildings import build_buildings
from art.shadows import build_shadows
with timed('buildings (incl. paint)'):buildings = build_buildings(ROOT, S, sys.argv[sys.argv.index('--only')+1].split(',') if '--only' in sys.argv else ())
if ONLY_SHEETS is None or ONLY_SHEETS & {'atlas', 'lighting-shadows', 'modern-buildings', 'buildings', 'worksites', 'civic', 'sacred-buildings', 'regional-buildings', 'camp-buildings', 'modern-shadows', 'building-shadows', 'worksite-shadows', 'landmark-shadows'}:
    with timed('lighting masks'):build_shadows(ROOT, S, buildings, only_sheets=ONLY_SHEETS)
if _want('atlas'):
    from art.fields import build_fields
    with timed('fields'):S.update(build_fields())
# Voxel buildings cast their own shadows, from their geometry, on a page of their own.
from art.voxel_kit import SHADOWS
# Temples and mosques are drawn from the civic page and are the largest casts
# of all; their shadows take a page that only the towns that have them load.
civic_shadows={k:SHADOWS.pop(k) for k in list(SHADOWS) if re.match(r'[a-z-]+:religious-[a-z]+-(temple|mosque)-',k)}
with timed('pack'):
    if _want('street-shadows'): pack_atlas(SHADOWS, OUT, 'street-shadows', 2048)
    if _want('civic-shadows'): pack_atlas(civic_shadows, OUT, 'civic-shadows', 2048)
# Buildings pack separately. They are the largest sprites in the game and the
# one family still growing; sharing a page with everything else is what put
# the main atlas against its 4096px ceiling. The renderer already routes by
# frame prefix, so another named atlas costs one branch there.
ALL=dict(S)
# Three pages rather than one. Houses and urban fabric are many and small;
# the landmark families are few and very large, and a single page cannot hold
# both. The renderer routes by frame, so a page costs one branch there.
def _landmark(name):
    m=buildings.get(name) or {}
    return bool(m.get('religious') or m.get('theatre') or m.get('hall'))
# Precinct pieces are the largest of all: a stand can be 46 cells long.
precinct_frames={k:S.pop(k) for k in list(buildings) if k in S and k.startswith('precinct-')}
# Churches, temples and mosques take a page of their own: with the halls and
# theatres they had filled the civic page.
def _with_glow(sel):
    """A building's lit-room frame travels on its building's sheet."""
    for k in list(sel):
        b=buildings.get(k) or {}
        for lit in ('-glow','-lamps'):
            if k+lit in S and not b.get('obliqueModern'): sel[k+lit]=S.pop(k+lit)
    return sel
sacred_frames=_with_glow({k:S.pop(k) for k in list(buildings) if k in S and (buildings.get(k) or {}).get('religious')})
civic_frames=_with_glow({k:S.pop(k) for k in list(buildings) if k in S and _landmark(k)})
# Tents, shelters, lodges and the front-on vernacular houses take a page of
# their own: the regional page was full with the courtyard compounds alone.
CAMP_FAMILIES=('steppe-','forager-','northwest-house','amazon-maloca','enkang-house','iroquoian-longhouse','ainu-chise',
               'africa-house','seasia-house','andes-house','pacific-house','hut-house','pastoral-tent','black-tent','orthodox-house')
camp_frames=_with_glow({k:S.pop(k) for k in list(buildings)
             if k in S and (buildings[k].get('campStyle') or
                            (buildings[k].get('regionalHouse') or '').startswith(CAMP_FAMILIES))})
regional_frames=_with_glow({k:S.pop(k) for k in list(buildings)
                 if k in S and buildings[k].get('regionalHouse')})
# The modern gold masters and the front-on modern family, with their lit-room
# frames: towers too tall to share the house page.
modern_frames={k:S.pop(k) for k in list(S)
               if k.startswith('mod-') or (buildings.get(k) or buildings.get(k[:-5]) or {}).get('obliqueModern')}
# The street kit built in voxels, with its lit rooms and lamps; its snow and
# wet layers load only when the weather asks for them.
def _voxel(k):
    base=k.split('~')[0] if '~' in k else next((k[:-len(x)] for x in ('-glow','-lamps','-snow','-wet') if k.endswith(x)),k)
    return (buildings.get(base) or {}).get('voxel')
weather_frames={k:S.pop(k) for k in list(S) if _voxel(k) and k.endswith(('-snow','-wet'))}
street_frames={k:S.pop(k) for k in list(S) if _voxel(k)}
worksite_frames=_with_glow({k:S.pop(k) for k in list(buildings) if k in S and k.startswith('worksite-')})
building_frames=_with_glow({k:S.pop(k) for k in list(buildings) if k in S})
with timed('pack'):
    atlas=pack_atlas(S,OUT,'atlas') if _want('atlas') else None
    buildings_atlas=pack_atlas(building_frames,OUT,'buildings',paged=True) if _want('buildings') else None
    if _want('worksites'): pack_atlas(worksite_frames,OUT,'worksites',paged=True)
if _want('harbor'):
    from art.boats import build as build_boats
    with timed('boats'):build_boats()
with timed('pack'):
    regional_atlas=pack_atlas(regional_frames,OUT,'regional-buildings',paged=True) if _want('regional-buildings') else None
    camp_atlas=pack_atlas(camp_frames,OUT,'camp-buildings',paged=True) if _want('camp-buildings') else None
    modern_atlas=pack_atlas(modern_frames,OUT,'modern-buildings',paged=True) if _want('modern-buildings') else None
    street_atlas=pack_atlas(street_frames,OUT,'street-buildings',paged=True) if _want('street-buildings') else None
    if _want('street-weather'): pack_atlas(weather_frames,OUT,'street-weather',paged=True)
    civic_atlas=pack_atlas(civic_frames,OUT,'civic',paged=True) if _want('civic') else None
    sacred_atlas=pack_atlas(sacred_frames,OUT,'sacred-buildings',paged=True) if _want('sacred-buildings') else None
    precinct_atlas=pack_atlas(precinct_frames,OUT,'precincts',paged=True) if _want('precincts') else None
if ONLY_SHEETS is None:
    print(f'Buildings atlas {buildings_atlas.size} ({len(building_frames)} frames); '
          f'regional atlas {regional_atlas.size} ({len(regional_frames)} frames); '
          f'camp atlas {camp_atlas.size} ({len(camp_frames)} frames); '
          f'modern atlas {modern_atlas.size} ({len(modern_frames)} frames); '
          f'street atlas {street_atlas.size} ({len(street_frames)} frames); '
          f'civic atlas {civic_atlas.size} ({len(civic_frames)} frames); '
          f'sacred atlas {sacred_atlas.size} ({len(sacred_frames)} frames); '
          f'precinct atlas {precinct_atlas.size} ({len(precinct_frames)} frames).')
    # Reviewable original-asset proof at exactly 3x nearest-neighbor scaling.
    proof=Image.new('RGB',(1120,900),'#202127');d=ImageDraw.Draw(proof)
    d.text((30,20),'UHS / ORIGINAL PIXEL LANGUAGE / 16px terrain / multi-cell silhouettes / graphics polish',fill='#d8c9a5')
    for n,x,y in [('house-roman-0',20,55),('house-roman-2',285,55),('house-mud-0',565,95),('house-mud-1',820,95),('hall',20,440),('olive',390,490),('cypress',550,490),('hackberry',690,490),('amphora',380,775),('basket',450,775),('sheep0',520,775),('human-0-0-2-0',630,775),('human-1-3-2-0',715,775)]:
     im=ALL[n].resize((ALL[n].width*3,ALL[n].height*3),Image.Resampling.NEAREST);proof.paste(im,(x,y),im);d.text((x,y+im.height+6),{'human-0-0-2-0':'traveler','human-1-3-2-0':'farmer'}.get(n,n),fill='#b9b5aa')
    (ROOT/'artifacts').mkdir(exist_ok=True);proof.save(ROOT/'artifacts/art-proof.png')
from art.page_sheets import BUILD_ART_SHEETS, page, write_tones
with timed('pages'):
    for n in BUILD_ART_SHEETS:
        if ONLY_SHEETS is None or n in ONLY_SHEETS or n.endswith('-shadows'):
            page(n)
with timed('tones'):write_tones()
from art.stamp import write_stamp
print(f'Art stamp {write_stamp(ROOT)}')
if atlas is not None:
    print(f'Built {len(S)} original frames; atlas {atlas.size}.')
if _want('terrain'):
    with timed('terrain'):
     names=[n for n,im in S.items() if im.size==(16,16) and not n.startswith(('edge-','bank-','ripple-','quay-','shadow-'))]
     tiles=Image.new('RGBA',(16*len(names),16))
     for i,n in enumerate(names):tiles.paste(S[n],(16*i,0))
     save_png(tiles,OUT/'terrain.png');write_text(OUT/'terrain.json',json.dumps({n:i for i,n in enumerate(names)}))

# Vite imports source manifests; Phaser fetches public copies. Both are generated here.
generated=ROOT/'src/render/generated';generated.mkdir(exist_ok=True,parents=True)
for name in ['atlas.json','worksites.json','buildings.json','regional-buildings.json','camp-buildings.json','modern-buildings.json','street-buildings.json','street-weather.json','civic.json','sacred-buildings.json','precincts.json','terrain.json']:
    if _want(name[:-5]): write_text(generated/name,(OUT/name).read_text())
report_times()
