"""Roman and Persian buildings wired into the game's frames.

`adopt` points every frame of the families below at a spec for the Roman
or Persian builders, with the footprint the new sprite stands on;
`FrontAncientPainter` is what scripts/art/buildings.py asks to draw it.

    house-roman-ob-N[-urban-FORM]     front_roman: casa, insula, shop row, stall, domus, temple
    hall-thermae-*                    front_roman: the baths
    roman-domus-roman-*               front_roman: the domus in Italian, African and Eastern walls
    hall-schola-* (new)               front_roman: a school's columned hall
    religious-roman-temple-* (new)    front_roman: Corinthian, Ionic and Tuscan temples
    religious-greek-temple-* (new)    front_roman: Doric temples
    westasian-courtyard-iranian-*     front_persian: domed, vaulted and courtyard houses
    westasian-courtyard-{levantine,arabian,nile,maghrebi}-*
                                      front_westasia: the same forms in each region's walls
    religious-persian-mosque-*        front_persian: Safavid, Seljuk and mud-brick mosques
    eastasian-{house,courtyard,row,service}-*
                                      front_sinitic: Chinese, Korean and Japanese houses, halls,
                                      compounds, shop rows, storehouses and gates
    hall-hammam-*-3, hall-madrasa-*-3 front_persian: the Iranian look of the bath and the
                                      madrasa (new frames; regional-looks.json routes Iran to them)
    hall-madrasa-*-{0,1,2}            front_sacred_islam: the Ottoman, Mamluk and Maghrebi madrasa
    southasian-{courtyard,service}-{early-north-indian,sultanate,north-indian,rajput,deccan}-*
                                      front_southasia: havelis, granaries, weavers' sheds,
                                      market pavilions and shrines in each era's look
    southasian-{monsoon,service}-{bengali,malabar}-*
                                      front_southasia: Bengal chala and Malabar tiled houses,
                                      the gola granary, the sreekovil
    africa-house-{kongo,kay,sahel}-*  front_africa: Kongo, Haitian and Sahelian houses
    seasia-house-*, andes-house-*, pacific-house-*
                                      front_seasia, front_andes, front_pacific: stilt houses,
                                      Andean houses, the fare
    steppe-*, forager-shelter-*, house-{round,rondavel,pit,dome,tent}*, the lodges, camp-*
                                      front_huts: tents, huts and lodges at their own
                                      footprint, the entrance under the painted door
    house-mudbrick-*                  front_mudbrick: early mud-brick houses, one look per
                                      region, the entrance under the painted door
    meso-{jacal,terrace,service}-*    front_meso: jacales, flat-roofed calli, granaries and
                                      sweat baths, each from its own recipe

Footprints widen by SCALE, as the European houses' do: these are drawn at
the adult's scale, where the old frames were drawn small.
"""
from pathlib import Path
import json
import re
import sys
import zlib

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))

from art import front_roman as rome  # noqa: E402
from art import front_persian as persia  # noqa: E402
from art import front_westasia as wa  # noqa: E402
from art import front_sinitic as sino  # noqa: E402
from art import front_africa, front_seasia, front_andes, front_pacific, front_southasia, front_huts, front_mudbrick, front_meso  # noqa: E402
from art import front_tents, front_orthodox  # noqa: E402,F401  (front_tents registers its hut builders)
from art import front_sacred_islam as islam  # noqa: E402
from art.front_classical import BUILDERS as CLASSICAL_BUILDERS  # noqa: E402
from art.front_materials import lit  # noqa: E402

SCALE = 1.45
WALLS = ['render', 'ochre', 'render', 'ochre']
DADOS = ['pompeian-red', 'oxblood', 'ochre', 'pompeian-red']
SHOPS = [('bakery', 'wine'), ('thermopolium', 'cloth'), ('wine', 'bakery'), ('cloth', 'thermopolium')]


def roman_spec(form, v, nw, seed):
    """The builder and spec for a Roman frame of `form`, variant v, nw cells wide."""
    W = nw * 16
    shops = SHOPS[v % len(SHOPS)]
    if form in (None, 'cottage', 'hut'):
        heights = [64] if form == 'hut' or v % 2 == 0 else [64, 46]
        return 'casa', dict(W=W, storeys=[WALLS[v % len(WALLS)]], heights=heights, seed=seed, dado=DADOS[v % len(DADOS)])
    # Most street frontage was a low range of shops; the insula is its taller neighbour.
    wall = WALLS[(v + 1) % len(WALLS)]
    low = dict(storeys=[wall], heights=[70], rise=38)
    plain = dict(storeys=[wall, wall], dado=DADOS[(v + 1) % len(DADOS)])
    if form == 'row':
        if v % 2 == 0:
            return 'tabernae', dict(W=W, shops=(shops * 3)[:max(2, min(4, W // 56))], seed=seed, **{**plain, **low})
        return 'insula', dict(W=W, heights=[76, 56], seed=seed, shops=shops * 3, tone='tegula-pale')
    if form == 'tall':
        return 'insula', dict(W=W, heights=[76, 56, 50, 46][:3 + v % 2], seed=seed, shops=shops * 3)
    if form == 'shop':
        return 'tabernae', dict(W=W, shops=shops[:max(1, min(2, W // 80))], seed=seed, **{**plain, **(low if v % 2 else {})})
    if form == 'inn':
        return 'tabernae', dict(W=W, shops=('thermopolium', 'wine', 'cloth')[:max(1, min(3, W // 76))], seed=seed, **plain)
    if form == 'wide':
        return 'domus', dict(W=W, seed=seed, shops=shops * 2)
    if form == 'stall':
        goods = ('loaves:quadratus', 'pots:jug', 'cloth', 'pots:amphora')[v % 4]
        return 'stall', dict(W=W, goods=goods, awning=v)
    if form in ('hall', 'colonnade'):
        cols = max(4, min(8, round((W - 24) / 30) + 1))
        return 'temple', dict(columns=cols - cols % 2)
    return None


def persian_spec(size, v, nw, seed):
    W = nw * 16
    if size == 'small':
        return ('house', dict(W=W, dome=v != 2)) if v != 1 else ('vaulted', dict(W=W))
    if size == 'medium':
        return 'persian', dict(W=W, wing=max(36, W // 5), street=58, front=18, court=70, far=20, face=32,
                               portal=0.36 + 0.1 * (v % 2))
    return 'persian', dict(W=W, wing=round(W * 0.19), portal=0.42 + 0.06 * (v % 2))


WASHES = ['white', 'ochre', 'blue', 'pink']


def vernacular_spec(family, profile, size, v, W, seed):
    """The builder and spec for a regional vernacular frame."""
    if profile == 'kongo':
        return 'kongo', dict(W=W, hip=size != 'small' and v % 2 == 1, seed=seed)
    if profile == 'kay':
        paint = ('blue', 'green')[v % 2]
        return 'kay', dict(W=W, hip=v % 2 == 0, storeys=[f'wash-{WASHES[(v + seed) % 4]}'], joinery=paint,
                           door_paint=paint, gallery=size != 'small', seed=seed)
    if profile == 'sahel':
        if size == 'large':
            return 'sahel-court', dict(W=W, wing=round(W * 0.19))
        return 'sahel', dict(W=W, posts=max(3, W // 40))
    if profile == 'javanese':
        return 'stilt', dict(W=W, saddle=5 + v % 3, seed=seed)
    if profile == 'burmese':
        return 'stilt', dict(W=W, storeys=['teak'], hip=v % 2 == 0, saddle=0, tone='palm', seed=seed)
    if profile == 'andean-highland':
        return 'andes', dict(W=W, seed=seed)
    if profile == 'cusco':
        return 'andes', dict(W=W, storeys=['inca'], heights=[56], seed=seed, wear=0.15)
    if profile in ('khmer', 'thai', 'vietnamese', 'malay', 'filipino'):
        return 'seasia', dict(look=profile, W=W, seed=seed)
    if profile == 'byzantine':
        return 'byzantine', dict(W=W, size=size, seed=seed + v)
    if profile == 'rus':
        return 'izba', dict(W=W, size=size, seed=seed + v, roof='thatch' if size == 'small' and v % 2 else 'shingle')
    if profile in ('swahili', 'hidmo', 'moche'):
        return profile, dict(W=W, seed=seed + v)
    if profile == 'samoan':
        return 'fale', dict(W=W, seed=seed + v)
    if profile == 'maori':
        return 'whare', dict(W=W, seed=seed + v)
    return 'fare', dict(W=W, seed=seed)


def spec_for(name, r):
    base = re.sub(r'-(north|east|west)$', '', name)
    fw, fh = r['footprint']
    nw = max(3, round(fw * SCALE))
    seed = zlib.crc32(base.encode()) % 997
    got = front_huts.spec_for(base, r)
    if got:
        if got[0] == 'drum':
            dfw = {3: 5, 4: 6, 5: 7, 6: 7, 7: 8, 8: 9}.get(fw, max(5, min(9, round(fw * 1.25))))
            got[1]['W'] = dfw * 16 - 4
            return (f'hut-{got[0]}', got[1]), (dfw, fh)
        return (f'hut-{got[0]}', got[1]), (fw, fh)
    m = re.match(r'(africa|seasia|andes|pacific|orthodox)-house-([a-z-]+)-(small|medium|large)-(\d+)$', base)
    if m:
        return vernacular_spec(m.group(1), m.group(2), m.group(3), int(m.group(4)), nw * 16, seed), (nw, fh)
    m = re.match(r'house-roman-ob-(\d+)(?:-urban-([a-z]+))?$', base)
    if m:
        got = roman_spec(m.group(2), int(m.group(1)), nw, seed)
        return got and (got, (nw, fh))
    m = re.match(r'roman-domus-roman-(italian|north-african|eastern)-(medium|large)-(\d+)$', base)
    if m:
        region, v = m.group(1), int(m.group(3))
        wall = {'italian': 'render', 'north-african': 'ochre', 'eastern': 'sandstone'}[region]
        return ('domus', dict(W=nw * 16, storeys=[wall], tone='tegula-pale' if region == 'north-african' else 'tegula',
                              seed=seed, shops=SHOPS[v % len(SHOPS)] * 2)), (nw, fh)
    m = re.match(r'roman-insula-roman-(italian|north-african|eastern)-(medium|large)-(\d+)$', base)
    if m:
        region, size, v = m.group(1), m.group(2), int(m.group(3))
        wall = {'italian': 'render', 'north-african': 'ochre', 'eastern': 'sandstone'}[region]
        heights = [72, 52] if size == 'medium' else [72, 52, 48]
        return ('insula', dict(W=nw * 16, storeys=[wall], heights=heights,
                               tone='tegula-pale' if region == 'north-african' else 'tegula',
                               seed=seed, shops=SHOPS[v % len(SHOPS)] * 3)), (nw, fh)
    m = re.match(r'house-longhouse(?:-gold-(medium|large))?-(\d+)$', base)
    if m:
        size, v = m.group(1) or 'small', int(m.group(2))
        if size == 'small':
            sp = dict(W=nw * 16, seed=v, roof='turf' if v == 1 else 'thatch')
        elif size == 'medium':
            sp = (dict(W=nw * 16, seed=2, roof='shingle', carved=True, shields=True)
                  if v == 0 else dict(W=nw * 16, seed=3, roof='thatch', porch=True, dragon=True))
        else:
            sp = dict(W=nw * 16, seed=4, roof='shingle', grand=True, porch=True, carved=True, shields=True, dragon=True)
        return ('hut-norse-longhouse', sp), (nw, fh)
    m = re.match(r'house-aegean(?:-expanded-(medium|large))?-(\d+)$', base)
    if m:
        size, v = m.group(1) or 'small', int(m.group(2))
        return ('wa-aegean', dict(W=nw * 16, size=size, v=v)), (nw, fh)
    m = re.match(r'europe-service-gold-small-(\d+)$', base)
    if m:
        return ('eu-service', dict(v=int(m.group(1)), W=nw * 16)), (nw, fh)
    m = re.match(r'neolithic-service-gold-small-(\d+)$', base)
    if m:
        return ('hut-neolithic-service', dict(W=nw * 16, v=int(m.group(1)))), (nw, fh)
    m = re.match(r'hall-thermae-(small|medium|large)-\d+$', base)
    if m:
        return ('thermae', dict(W=nw * 16)), (nw, fh)
    m = re.match(r'hall-madrasa-(small|medium|large)-([012])$', base)
    if m:
        nw = max(8, round(fw * 1.3))
        return islam.madrasa_spec(int(m.group(2)), nw, fh), (nw, fh)
    m = re.match(r'religious-persian-mosque-(small|medium|large)-(\d+)$', base)
    if m:
        nw = max(12, round(fw * 1.2))
        return ('mosque', dict(W=nw * 16, look=MOSQUES[int(m.group(2)) % 3],
                               court=max(80, fh * 8))), (nw, fh)
    got = front_southasia.spec_for(base, nw)
    if got:
        return got, (nw, fh)
    m = re.match(r'westasian-house-(levantine|arabian|nile|maghrebi|iranian)-small-(\d+)$', base)
    if m:
        return ('wa-rural', dict(region=m.group(1), W=nw * 16, v=int(m.group(2)))), (nw, fh)
    m = re.match(r'westasian-courtyard-iranian-(small|medium|large)-(\d+)$', base)
    if m:
        return persian_spec(m.group(1), int(m.group(2)), nw, seed), (nw, fh)
    m = re.match(r'westasian-courtyard-(levantine|arabian|nile|maghrebi)-(small|medium|large)-(\d+)$', base)
    if m:
        region, size, v = m.group(1), m.group(2), int(m.group(3))
        W = nw * 16
        if size == 'small':
            look = ([dict(dome=True), dict(dome=False, door=0.5, windows=[(0.17, 14, 14), (0.75, 14, 14)]),
                     dict(vaults=2, street=58)][v % 3] if region == 'levantine' else dict(dome=False))
            return ('wa-small', dict(region=region, W=W, **look)), (nw, fh)
        if size == 'medium':
            return ('wa-court', dict(region=region, W=W, wing=max(36, W // 5), street=58, front=18, court=70,
                                     far=20, face=34, portal=0.36 + 0.1 * (v % 2))), (nw, fh)
        return ('wa-court', dict(region=region, W=W, wing=round(W * 0.19), portal=0.42 + 0.06 * (v % 2))), (nw, fh)
    if re.match(r'(religious-(chinese|japanese)-temple|hall-sento|theatre-(kabuki-theatre|noh-stage))-', base):
        # temples, baths and theatres were already drawn at size
        nw = fw
    elif base.startswith('eastasian-courtyard'):
        # a compound is wide already; at the houses' scale it would fill a block
        nw = max(3, round(fw * 1.2))
    elif base in ('eastasian-house-early-chinese-small-0', 'eastasian-house-early-chinese-small-1'):
        nw = 6
    got = sino.spec_for(base, r, nw, fh)
    return got and (got, (nw, fh))


TEMPLE_LOOKS = {'roman-temple': ('corinthian', 'ionic', 'tuscan'), 'greek-temple': ('doric', 'doric', 'ionic')}
TEMPLE_COLUMNS = {'small': 4, 'medium': 6, 'large': 8}


def temple_width(kind, n):
    k = rome.TEMPLES[kind]
    return (n - 1) * k['span'] + k['d'] + 36


def new_recipes(recipes):
    """Frames the game has no family for yet: the schola, cloned from the
    union hall, and the Roman and Greek temples, cloned from a precinct."""
    for scale in ('small', 'medium', 'large'):
        src = recipes.get(f'hall-union-hall-{scale}-0')
        if src:
            n = {'small': 4, 'medium': 4, 'large': 6}[scale]
            fw = -(-temple_width('ionic', n) // 16)
            recipes[f'hall-schola-{scale}-0'] = {
                **src, 'label': {'small': 'Schola', 'medium': 'Schola', 'large': 'Schola'}[scale],
                'description': 'A school under a columned porch: the master\'s chair, benches, and boys at their wax tablets.',
                'family': 'schola', 'footprint': [fw, src['footprint'][1]],
                'frontAncient': ('temple', dict(kind='ionic', columns=n, podium=10, col_h=56, depth=52))}
        tmpl = recipes.get(f'religious-mesopotamian-temple-{scale}-0')
        for recipe, looks in TEMPLE_LOOKS.items():
            for look, kind in enumerate(looks):
                n = TEMPLE_COLUMNS[scale] - (2 if kind == 'tuscan' and scale != 'small' else 0)
                fw = -(-temple_width(kind, n) // 16)
                fh = {'small': 8, 'medium': 10, 'large': 12}[scale]
                spec = dict(kind=kind, columns=n, depth=60 + fh * 2)
                recipes[f'religious-{recipe}-{scale}-{look}'] = {
                    **{k: v for k, v in tmpl.items() if k not in ('sacredVoxel', 'style', 'shadowFrame')},
                    'label': {'small': 'Temple', 'medium': 'Temple', 'large': 'Great temple'}[scale],
                    'description': 'A temple on its podium: the god\'s image inside, the altar before the steps.',
                    'wall': 'lime-plaster', 'roof': 'gable', 'roofMaterial': 'tile', 'height': 140,
                    'footprint': [fw, fh], 'entrance': [fw // 2, fh],
                    'religious': True, 'family': recipe, 'recipe': recipe,
                    'frontAncient': ('temple', spec), 'front': True}


PERSIAN_LOOK = 3
MOSQUES = ('safavid', 'seljuk', 'vernacular')


def persian_civic(recipes):
    """The Iranian look of the bath and the madrasa, as frames of their own
    beside the shared ones the Ottoman, Arab and Maghrebi towns build."""
    for fam, kind in (('hall-hammam', 'hammam'), ('hall-madrasa', 'madrasa')):
        for scale in ('small', 'medium', 'large'):
            src = recipes.get(f'{fam}-{scale}-0')
            if not src:
                continue
            fw, fh = src['footprint']
            nw = max(8, round(fw * 1.3))
            spec = dict(W=nw * 16)
            if kind == 'madrasa':
                spec.update(wing=max(36, nw * 16 // 6), court=max(70, fh * 10))
            recipes[f'{fam}-{scale}-{PERSIAN_LOOK}'] = {
                **{k: v for k, v in src.items() if k != 'shadowFrame'},
                'footprint': [nw, fh], 'entrance': [nw // 2, fh], 'frontAncient': (kind, spec), 'front': True}


def adopt(recipes):
    """Point the Roman and Persian frames at these builders, and add the
    frames they need that the game had no family for."""
    new_recipes(recipes)
    persian_civic(recipes)
    from art.front_classical import game_recipes
    game_recipes(recipes)
    front_mudbrick.game_recipes(recipes)
    front_meso.game_recipes(recipes)
    from art import front_sacred
    front_sacred.game_recipes(recipes)
    n = 0
    for name, r in recipes.items():
        if r.get('frontAncient'):
            continue
        got = spec_for(name, r)
        if not got:
            continue
        spec, (fw, fh) = got
        r['frontAncient'] = spec
        r['front'] = True
        # The court is painted with its own shade; the runtime court light is
        # for the old sprites, whose void this would misplace.
        r.pop('roofVoid', None)
        # A voxel temple's shadows and lights belong to the old sprite.
        r.pop('sacredVoxel', None)
        r.pop('shadowFrame', None)
        r['footprint'] = [fw, fh]
        r['entrance'] = [fw // 2, fh]
        if spec[0] == 'sino-hall' and spec[1].get('door') == 'mat':
            r.update(wall='mud-plaster', roofMaterial='thatch', attachments=[])
        if (spec[0] == 'izba' or spec[0] == 'wa-small' and spec[1]['region'] == 'levantine'
                or spec[0] == 'sino-hall' and spec[1].get('door') == 'mat'):
            info = {}
            BUILDERS[spec[0]](spec[1], info)
            left = info['x0'] + info['W'] / 2 - fw * 8
            r['entrance'] = [max(0, min(fw - 1, int((info['door_x'] - left) // 16))), fh]
        if spec[0].startswith('hut-'):
            r['entrance'] = [front_huts.door_cell(spec[0][4:], spec[1], fw), fh]
        n += 1
    return n


BUILDERS = {
    **CLASSICAL_BUILDERS,
    'casa': lambda s, i: _house(rome.Casa, s, i),
    'insula': lambda s, i: _house(rome.Insula, s, i),
    'tabernae': lambda s, i: _house(rome.Tabernae, s, i),
    'domus': lambda s, i: rome.domus(s, i),
    'thermae': lambda s, i: rome.thermae(s, i),
    'stall': lambda s, i: rome.stall(s, i),
    'temple': lambda s, i: rome.temple(s, i),
    'house': lambda s, i: persia.house(s, i),
    'vaulted': lambda s, i: persia.vaulted(s, i),
    'persian': lambda s, i: persia.persian(s, i),
    'mosque': lambda s, i: persia.mosque(s, i),
    'wa-court': lambda s, i: wa.courtyard(s['region'], {k: v for k, v in s.items() if k != 'region'}, i),
    'wa-small': lambda s, i: wa.small(s['region'], {k: v for k, v in s.items() if k != 'region'}, i),
    'wa-rural': lambda s, i: wa.rural(s['region'], {k: v for k, v in s.items() if k != 'region'}, i),
    'wa-aegean': lambda s, i: wa.aegean(s, i),
    'eu-service': lambda s, i: __import__('art.front_worksites', fromlist=['europe_service']).europe_service(s['v'], s['W'], i),
    'madrasa': lambda s, i: persia.madrasa(s, i),
    'hammam': lambda s, i: persia.hammam(s, i),
    'islamic-madrasa': islam.BUILDERS['islamic-madrasa'],
    **sino.BUILDERS,
    **front_africa.BUILDERS,
    **front_southasia.BUILDERS,
    **{f'hut-{k}': v for k, v in front_huts.BUILDERS.items()},
    **front_mudbrick.BUILDERS,
    **front_meso.BUILDERS,
    **front_seasia.BUILDERS,
    **front_andes.BUILDERS,
    **front_pacific.BUILDERS,
    'sacred': lambda s, i: __import__('art.front_sacred', fromlist=['builder']).builder(s, i),
    **front_orthodox.BUILDERS,
}


def _house(cls, spec, info):
    b = cls(spec)
    im = b.build()
    info.update(x0=b.x0, W=b.W, base=b.base, door_x=b.door_x, door_h=getattr(b, 'door_h', 44))
    return im


_PAINTED = {}


class FrontAncientPainter:
    """What scripts/art/buildings.py needs from a painter. A frame's turned
    copies share its spec, so each spec is painted once."""

    def __init__(self, r, material=None):
        key = json.dumps(r['frontAncient'], sort_keys=True, default=str)
        if key in _PAINTED:
            self.__dict__.update(_PAINTED[key])
            return
        kind, spec = r['frontAncient']
        info = {}
        im = BUILDERS[kind](spec, info)
        self.image = im
        self.w, self.h = im.size
        self.anchor_x = info['x0'] + info['W'] // 2
        self.door_x = info['door_x']
        self.door_size = (info.get('door_width', 22), info['door_h'])
        self.door_ground = info.get('door_base', info['base']) + 1
        self.no_door = info.get('doorless', False)
        self.smoke = info.get('smoke')
        self.overlays = info.get('overlays')
        self.door_leaf = info.get('leaf', True)
        night = info.get('night')
        self.night = night if night is not None and night.getbbox() else lit(im)
        self.bottom = info['base'] + 1
        _PAINTED[key] = dict(self.__dict__)

    @staticmethod
    def painted_by(r):
        return BUILDERS[r['frontAncient'][0]]

    def render(self):
        return self.image
