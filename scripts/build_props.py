"""Compile the independent review library. Does not touch the playable atlas."""
from pathlib import Path
from PIL import Image, ImageDraw
import json, re, textwrap, sys, tempfile
from art.atlas import pack_atlas
from art.shadows import build_shadows
from art.props import draw_prop
from art.props_b import DRAW_B, LAYERED, STATES, ANIMATED, TOPPLING
from art.props_b.fallen import leaning
from art.prop_audit import audit
from art.props_b.equipment_studies import second_equipment_sprites
from art.props_b.fire import COLD

ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'public/props'; OUT.mkdir(parents=True,exist_ok=True)
catalog=json.loads((ROOT/'src/content/graphics/props.json').read_text())
SHADOW_FROM={'oil-lamp':35,'tannur':22,'brazier':25,'stove':16,'fire-basket':23,'oil-drum':16}
def trim(image):
    """Pack the real silhouette, not the canvas it was drawn on.

    A fixed 48x48 box for every family is what let a sickle end up as wide as a
    well; the pivot moves with the crop so nothing shifts on the ground."""
    box=image.getbbox()
    cut=image.crop(box)
    ax,ay=image.info.get('anchor',[image.width//2,image.height])
    cut.info['anchor']=[ax-box[0],ay-box[1]]
    if 'shadowAnchor' in image.info:
        sx,sy=image.info['shadowAnchor'];cut.info['shadowAnchor']=[sx-box[0],sy-box[1]]
    if 'shadowMinY' in image.info:cut.info['shadowMinY']=image.info['shadowMinY']-box[1]
    return cut

def second_shadow(frame):
    return frame.startswith(("study-propb-statuary-", "study-propb-monument-", "study-propb-batch-", "study-propb-folded-pitch-"))

def _unpack(name):
    atlas=Image.open(OUT/f'{name}.png').convert('RGBA')
    frames=json.loads((OUT/f'{name}.json').read_text())['frames'];images={}
    for key,f in frames.items():
        r=f['frame'];im=atlas.crop((r['x'],r['y'],r['x']+r['w'],r['y']+r['h']))
        p=f.get('pivot',{'x':.5,'y':1});im.info['anchor']=[p['x']*im.width,p['y']*im.height]
        images[key]=im
    return images

if '--vehicles' in sys.argv or '--trains' in sys.argv:
    if '--vehicles' in sys.argv:
        from art.props_b.vehicles import vehicle_sprites, vehicle_shadows, vehicle_catalog
        vehicles=vehicle_sprites()
        pack_atlas(vehicles,OUT,'vehicles',1024)
        pack_atlas(vehicle_shadows(vehicles,json.loads((ROOT/'src/content/graphics/lighting.json').read_text())),OUT,'vehicle-shadows',1024)
        (ROOT/'src/content/graphics/vehicles.generated.json').write_text(json.dumps(vehicle_catalog(),indent=1))
    if '--trains' in sys.argv:
        from art.trains import build as build_trains
        build_trains(OUT,ROOT/'src/content/graphics')
    from art.stamp import write_stamp
    print(f'Incremental prop bake done; art stamp {write_stamp(ROOT)}')
    sys.exit(0)

only_families=None
if '--equipment-only' in sys.argv:
    only_families={'hearth','three-stone-hearth','oven','kiln','bloomery','lever-press'}
elif '--only' in sys.argv:
    i=sys.argv.index('--only')
    only_families={k for arg in sys.argv[i+1:] if not arg.startswith('--') for k in arg.split(',') if k}

if only_families is not None:
    sprites=_unpack('atlas');updates={};over=[]
    for family in catalog['families']:
        key=family['id']
        if key not in only_families:continue
        for v in range(len(family['variants'])):
            if key in DRAW_B:
                drawn=DRAW_B[key](v)
                over+=audit(f'{key}-{v} (B)',drawn,family.get('size'))
                base=f'study-propb-{key}-{v}'
                updates[base]=trim(drawn)
                if key in TOPPLING:
                    for side,direction in [('left',-1),('right',1)]:
                        updates[f'{base}-lean-{side}']=trim(leaning(drawn,direction))
                for layer in LAYERED.get(key,()):
                    updates[f'{base}-{layer}']=trim(DRAW_B[key](v,layer))
                for motion in range(1,ANIMATED.get(key,1)):
                    updates[f'{base}-m{motion}']=trim(DRAW_B[key](v,motion))
                for state,draw in STATES.get(key,{}).items():
                    updates[f'{base}-{state}']=trim(draw(v))
            else:
                for f in range(family.get('frames',1)):
                    im=draw_prop(key,v,f)
                    if not im.info.get('own'):im.info['anchor']=[24,48]
                    im=trim(im)
                    if key in SHADOW_FROM and not im.info.get('own'):im.info['shadowMinY']=SHADOW_FROM[key]
                    base=f'study-prop-{key}-{v}'
                    updates[f'{base}-f{f}' if f else base]=im
    if '--equipment-only' in sys.argv:
        updates.update({k:trim(v) for k,v in second_equipment_sprites().items()})
    sprites.update(updates)
    pack_atlas(sprites,OUT,'atlas',512)
    casting={k:v for k,v in updates.items() if not re.search(r'-[fm]\d$|-hang$',k)}
    for sheet,subset in [('shadows',{k:v for k,v in casting.items() if not second_shadow(k)}),
                        ('shadows-2',{k:v for k,v in casting.items() if second_shadow(k)})]:
        existing=_unpack(sheet)
        misplaced=[k for k in existing if second_shadow(k.split(":",1)[-1])!=(sheet=="shadows-2")]
        if not subset and not misplaced:continue
        for k in misplaced:del existing[k]
        if subset:
            with tempfile.TemporaryDirectory() as temp:
                existing.update(build_shadows(ROOT,subset,{},output=Path(temp),atlas_name=sheet))
        pack_atlas(existing,OUT,sheet,2048)
    (ROOT/'src/render/generated/props-b.json').write_text(json.dumps(sorted(DRAW_B)))
    for source,target in [('atlas','props'),('shadows','prop-shadows')]:
        (ROOT/f'src/render/generated/{target}.json').write_bytes((OUT/f'{source}.json').read_bytes())
    if over:
        print(f'{len(over)} audit notes:')
        for line in over:print(f'  {line}')
    from art.stamp import write_stamp
    print(f'Updated {len(updates)} prop frames ({", ".join(sorted(only_families))}); art stamp {write_stamp(ROOT)}')
    sys.exit(0)

sprites={};over=[]
# A redrawn family has no A study built: the B set is what the world, the
# carried props and the lab all draw, so packing the old one wastes atlas room
# and puts superseded art in front of anyone reviewing.
B_ONLY=set(DRAW_B)
for family in catalog['families']:
    # A family drawn only in the B set has no A study to build.
    for variant in ([] if family['id'] in B_ONLY else range(len(family['variants']))):
        key=f"study-prop-{family['id']}-{variant}"
        for frame in range(family.get('frames',1)):
            image=draw_prop(family['id'],variant,frame)
            # Redrawn fires carry their own canvas and anchor.
            if not image.info.get('own'):image.info['anchor']=[24,48]
            image=trim(image)
            # A flame casts no shadow: only the stones, body or legs under it.
            if family['id'] in SHADOW_FROM and not image.info.get('own'):image.info['shadowMinY']=SHADOW_FROM[family['id']]
            assert image.getbbox(), f'Empty sprite: {key}'
            # Shadows come from the real silhouette, not ellipses painted into art.
            assert all(alpha in (0,255) for alpha in image.getchannel('A').getdata())
            sprites[key if frame==0 else f'{key}-f{frame}']=image
            budget=family.get('size')
            if budget and (image.width>budget[0] or image.height>budget[1]):
                over.append(f"{family['id']}-{variant}: {image.width}x{image.height} over {budget[0]}x{budget[1]}")
        if family['id'] in COLD:
            sprites[f'{key}-out']=trim(draw_prop(family['id'],variant,'out'))
    if family['id'] in DRAW_B:
        for variant in range(len(family['variants'])):
            drawn=DRAW_B[family['id']](variant)
            # Audited before trimming: afterwards every sprite touches its own
            # edges by definition and the clipping check means nothing.
            over+=audit(f"{family['id']}-{variant} (B)",drawn,family.get('size'))
            sprites[f"study-propb-{family['id']}-{variant}"]=trim(drawn)
            if family['id'] in TOPPLING:
                for side, direction in [('left', -1), ('right', 1)]:
                    sprites[f"study-propb-{family['id']}-{variant}-lean-{side}"]=trim(leaning(drawn, direction))
            for layer in LAYERED.get(family['id'],()):
                sprites[f"study-propb-{family['id']}-{variant}-{layer}"]=trim(
                    DRAW_B[family['id']](variant,layer))
            for motion in range(1,ANIMATED.get(family['id'],1)):
                sprites[f"study-propb-{family['id']}-{variant}-m{motion}"]=trim(
                    DRAW_B[family['id']](variant,motion))
            for state,draw in STATES.get(family['id'],{}).items():
                sprites[f"study-propb-{family['id']}-{variant}-{state}"]=trim(draw(variant))
from art.props.states import runtime_sprites
sprites.update({k:trim(v) for k,v in runtime_sprites().items() if 'broken' not in k})
from art.props_b.remains import REMAINS
for material,draw in REMAINS.items():
    for variant in range(3):
        im=draw(variant);im.info['anchor']=[im.width//2,im.height]
        sprites[f'prop-broken-{material}-{variant}']=trim(im)
    # Saves from before thevariants name these three without a suffix.
    if material in ('clay','wood','fiber'):
        im=draw(0);im.info['anchor']=[im.width//2,im.height]
        sprites[f'prop-broken-{material}']=trim(im)
sprites.update({k:trim(v) for k,v in second_equipment_sprites().items()})
pack_atlas(sprites,OUT,'atlas',512)
# Animation frames share the base frame's shadow.
# The hangings cast no shadow of their own; the frame is a state the renderer
# draws on its own, so it keeps a mask.
# The second page has room for statues and workshop batches.
casting={k:v for k,v in sprites.items() if not re.search(r'-[fm]\d$|-hang$',k)}
shadows=build_shadows(ROOT,{k:v for k,v in casting.items() if not second_shadow(k)},{},output=OUT,atlas_name='shadows')
build_shadows(ROOT,{k:v for k,v in casting.items() if second_shadow(k)},{},output=OUT,atlas_name='shadows-2')
generated=ROOT/'src/render/generated'
# Parked cars have their own sheet: a world before the motor age never loads it.
from art.props_b.vehicles import vehicle_sprites, vehicle_shadows, vehicle_catalog
vehicles=vehicle_sprites()
pack_atlas(vehicles,OUT,'vehicles',1024)
pack_atlas(vehicle_shadows(vehicles,json.loads((ROOT/'src/content/graphics/lighting.json').read_text())),OUT,'vehicle-shadows',1024)
(ROOT/'src/content/graphics/vehicles.generated.json').write_text(json.dumps(vehicle_catalog(),indent=1))
# Trains on their own sheet too, with the catalogue the railway makes them up from.
from art.trains import build as build_trains
build_trains(OUT,ROOT/'src/content/graphics')
# The families the game should draw from the B set, for src/content/props.
(ROOT/'src/render/generated/props-b.json').write_text(json.dumps(sorted(DRAW_B)))
for source,target in [('atlas','props'),('shadows','prop-shadows')]:
    (generated/f'{target}.json').write_bytes((OUT/f'{source}.json').read_bytes())

rows=-(-len(catalog['families'])//8)
proof=Image.new('RGB',(1280,52+rows*194+12),'#20272a');d=ImageDraw.Draw(proof)
d.text((24,17),f'UHS / {len(catalog["families"])} SHARED PROP FAMILIES / SHARED WORLD GRID / EVERY SPRITE AT 3x / NO CAST SHADOWS',fill='#e7d5ad')
for index,family in enumerate(catalog['families']):
    x=16+(index%8)*158;y=52+(index//8)*194
    d.rounded_rectangle((x,y,x+148,y+184),radius=5,fill='#d6c8a2')
    key=f"study-prop-{family['id']}-0"
    if key not in sprites:key=f"study-propb-{family['id']}-0"
    sprite=sprites[key].resize((144,144),Image.Resampling.NEAREST)
    proof.paste(sprite,(x+2,y),sprite)
    lines=textwrap.wrap(f'{index+1}. {family["name"]}',23)
    for line_index,line in enumerate(lines):d.text((x+8,y+151+line_index*12),line,fill='#3a3c33')
(ROOT/'artifacts').mkdir(exist_ok=True)
proof.save(ROOT/'artifacts/prop-review-sheet.png')
if over:
    print(f'{len(over)} audit notes:')
    for line in over:print(f'  {line}')
from art.stamp import write_stamp
print(f'Art stamp {write_stamp(ROOT)}')
print(f'Built {len(catalog["families"])} prop families / {len(sprites)} study frames.')
