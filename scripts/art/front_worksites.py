"""Working buildings, sharing the front-on kit's materials and adult scale."""
from pathlib import Path
import json
import math
import sys
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))
from art.front_materials import C, RAMPS, ramp, lit
from art.front_eave import EaveHouse
from art.front_civic import CivicHall
from art.front_kit import consolidate, finish, cast
from art.front_house import bevel
from art import front_persian as persia
from art import front_sinitic as sino
from art.front_review import sheet

OAK, STONE = RAMPS['oak'], RAMPS['granite']
IRON = ramp(270, .025, lift=-.12)
DOOR_GREEN = ramp(152, .085, lift=-.12)
HULL = {'dhow': ramp(40, .08, lift=-.14), 'junk': ramp(32, .06, lift=-.1)}


def wheel(im, cx, cy, radius=28):
    d = ImageDraw.Draw(im)
    for rr, col in ((radius + 2, OAK[6]), (radius, OAK[2]), (radius - 4, OAK[5])):
        d.ellipse((cx-rr, cy-rr, cx+rr, cy+rr), outline=col, width=2)
    for k in range(12):
        a = k * math.tau / 12
        x, y = round(cx + math.cos(a)*radius), round(cy + math.sin(a)*radius)
        ix, iy = round(cx + math.cos(a)*6), round(cy + math.sin(a)*6)
        d.line((ix, iy, x, y), fill=OAK[5], width=4)
        d.line((ix-1, iy-1, x-1, y-1), fill=OAK[2], width=1)
        dx, dy = round(-math.sin(a)*5), round(math.cos(a)*5)
        d.line((x-dx, y-dy, x+dx, y+dy), fill=OAK[1 if k>6 else 3], width=6)
        d.line((x-dx+2, y-dy+2, x+dx+2, y+dy+2), fill=OAK[6], width=2)
    d.rectangle((cx+5,cy-3,cx+14,cy+3),fill=IRON[4])
    d.ellipse((cx-5,cy-5,cx+5,cy+5), fill=IRON[4], outline=IRON[1], width=2)


def millstones(c, cx, base):
    d = ImageDraw.Draw(c.im)
    r = RAMPS['granite']
    d.ellipse((cx-16,base-9,cx+16,base+1), fill=r[5], outline=r[3])
    d.polygon([(cx-12,base-10),(cx-8,base-27),(cx-11,base-44),(cx+11,base-44),
               (cx+8,base-27),(cx+12,base-10)], fill=r[3])
    d.ellipse((cx-11,base-48,cx+11,base-40), fill=r[1], outline=r[4], width=2)
    d.ellipse((cx-6,base-46,cx+6,base-42), fill=r[6])
    c.rect(cx-22, base-31, 44, 4, OAK[4])
    c.rect(cx-22, base-31, 44, 1, OAK[1])


def adit(style, info):
    W, base = 176, 148
    c = C(W+28, base+5)
    earth = ramp(62 if style == 'andean-adit' else 85, .045, lift=-.1)
    ImageDraw.Draw(c.im).polygon([(8,base),(8,74),(28,52),(47,48),(65,36),(90,40),(113,31),(142,44),(188,76),(188,base)], earth[4])
    ImageDraw.Draw(c.im).polygon([(8,74),(28,52),(47,48),(65,36),(90,40),(113,31),(142,44),(188,76),(165,70),(132,54),(99,56),(60,53),(28,67)], earth[2])
    texture = C(W+28,base+5)
    from art.front_materials import rubble
    rubble(texture,0,25,W+28,base-25,earth)
    for y in range(32,base):
        for x in range(W+28):
            if c.g(x,y)[3]:
                q = texture.g(x,y)
                c.p(x,y,q if y>62 else earth[2 if y<46 else 3])
    wall = RAMPS['plaster-ochre'] if style == 'andean-adit' else STONE
    from art.front_materials import rubble, kahgel
    if style == 'andean-adit': kahgel(c, 42, 76, 112, 72, wall)
    else: rubble(c, 42, 76, 112, 72, wall)
    d = ImageDraw.Draw(c.im)
    d.rounded_rectangle((67,83,128,base), radius=25, fill=wall[1])
    d.rectangle((67,110,128,base), fill=wall[1])
    d.rounded_rectangle((75,92,120,base+2), radius=20, fill=IRON[7])
    d.rectangle((75,113,120,base+2), fill=IRON[7])
    for x in (75,114): bevel(c,x,109,6,39,OAK,4)
    bevel(c,73,105,49,7,OAK,4)
    c.rect(82,base-4,30,2,IRON[3])
    c.rect(86,122,3,22,IRON[4]); c.rect(107,122,3,22,IRON[4])
    for y in (130,137,144): c.rect(83,y,31,2,OAK[4])
    for x,y,w in ((23,135,16),(146,138,20),(157,124,13)):
        ImageDraw.Draw(c.im).polygon([(x,y),(x+4,y-6),(x+w-4,y-8),(x+w,y)], STONE[3])
        ImageDraw.Draw(c.im).line((x+4,y-6,x+w-4,y-8),fill=STONE[1])
    for x,y,w in ((18,127,15),(153,107,19),(29,117,13)):
        bevel(c,x,y,w,8,STONE,4)
    info.update(x0=14,W=W,base=base,door_x=98,door_h=50,door_width=44)
    consolidate(c, rare=6)
    return c.im


def courtyard(style, info):
    if style == 'japanese-infirmary':
        house = dict(tone='tile',posts='dark',wall='white',lattice='grid',curve=0,ridge='oni',
                     bays=5,door_h=44)
        return sino.courtyard(dict(W=256,wing=42,court=62,floor='gravel',trees=0,vats=0,
                                   front=house,main={**house,'bays':7}), info)
    if style == 'bimaristan':
        spec = dict(W=256,wing=42,street=62,front=20,court=76,far=28,face=44,portal=.5)
        def roof(c,g):
            for x in (g['L']+9,g['R']-31):
                c.rect(x,g['B']-6,22,5,persia.WALL[1])
        def door(c,cx,base,g):
            persia.portal(c,cx,base,84,w=60,rw=38)
            persia.op.door_studded(c,cx-11,base-44,22,44,wood=persia.WOOD,studs=STONE)
        def face(c,L,R,top,h):
            persia.wall(c,L,top,R-L,h)
            for cx in (L+24,(L+R)//2,R-24):
                persia.vault(c,cx,top+h-20,28,top+h)
                persia.tile_frame(c,cx,top+h-20,28,top+h)
            persia.so.box(c,L,top+h+4,R-L,3,8,persia.TOP)
        im = persia.compound(spec,info,roof=roof,door=door,face=face,trees=False)
        info['door_h'] = 44
        return im
    # A patio is made of roofed ranges, not a solid roof painted with a hole.
    back = CivicHall(dict(W=256,storeys=['rubble' if style=='sri-lankan-infirmary' else 'ochre'],heights=[60],roof='pantile',arcade=True,
                          stacks=False,seed=61,wear=.3))
    bim = back.build()
    front = EaveHouse(dict(W=256,storeys=['rubble' if style=='sri-lankan-infirmary' else 'whitewash'],heights=[56],roof='pantile',
                           stacks=False,door='arched',seed=64,wear=.25))
    fim = front.build()
    offset = 95
    c = C(max(bim.width,fim.width),fim.height+offset)
    c.im.alpha_composite(bim,(0,0)); c.px=c.im.load()
    from art.front_materials import ashlar
    ashlar(c,front.x0,back.base,256,offset, RAMPS['sandstone'],8,16)
    for x in (front.x0,front.x0+218):
        c.rect(x,back.base-22,38,offset+24,RAMPS['plaster-ochre'][2])
        c.rect(x,back.base-24,38,4,RAMPS['terracotta'][3])
    c.im.alpha_composite(fim,(0,offset)); c.px=c.im.load()
    info.update(x0=front.x0,W=256,base=front.base+offset,door_x=front.door_x,door_h=front.door_h)
    consolidate(c,rare=6)
    return c.im


class ModernWard(EaveHouse):
    def roof(self):
        c, x, y, W = self.c, self.x0-5, self.eave, self.W+10
        r = RAMPS['limestone']
        self.top = y-34
        for k in range(4): c.rect(x, y-34+k*7, W, 7, r[1+k//2])
        c.rect(x,y-7,W,7,r[4]); c.rect(x,y-8,W,2,r[0])
        c.rect(x+2,y-33,W-4,3,r[0]); c.rect(x+3,y-30,W-6,2,r[3])
        bevel(c,x+W-46,y-39,24,9,r,3)
        for xx in range(x+W-42,x+W-24,4): c.rect(xx,y-37,2,4,IRON[4])
        self.roof_px = {(xx,yy) for yy in range(y-34,y) for xx in range(x,x+W)}
        self.over = 5


def windmill(info):
    b = EaveHouse(dict(W=88,storeys=['boards'],heights=[62],roof='shingle',
                       stacks=False,windows=('timber','leaded'),seed=21,wear=.35))
    im = b.build()
    c = C(im.width+100,im.height+110)
    c.im.alpha_composite(im,(50,46)); c.px=c.im.load()
    post = b.x0+94
    ground = b.base+110
    bevel(c,post-8,b.base+43,16,67,OAK,4)
    d = ImageDraw.Draw(c.im)
    for side in (-1,1):
        d.line((post,ground-50,post+side*45,ground-4),fill=OAK[5],width=8)
        d.line((post-1,ground-50,post+side*45-1,ground-5),fill=OAK[2],width=2)
    bevel(c,post-49,ground-6,98,6,OAK,4)
    dx = b.door_x+50
    d.line((dx-10,b.base+47,dx+35,ground),fill=OAK[4],width=4)
    d.line((dx+10,b.base+47,dx+55,ground),fill=OAK[4],width=4)
    for k in range(9):
        y = b.base+50+k*7; x = dx-8+k*5
        d.line((x,y,x+18,y),fill=OAK[1],width=3)
    cx,cy = post,b.base+7
    d = ImageDraw.Draw(c.im)
    for k in range(4):
        a = math.pi/4+k*math.pi/2
        ux,uy = math.cos(a),math.sin(a)
        nx,ny = -uy,ux
        pts = [(round(cx+ux*t+nx*n),round(cy+uy*t+ny*n)) for t,n in ((18,-5),(96,-5),(96,10),(18,10))]
        d.polygon(pts,fill=RAMPS['limestone'][1])
        d.line((cx,cy,round(cx+ux*100),round(cy+uy*100)),fill=OAK[4],width=4)
        for t in range(22,98,9):
            d.line((round(cx+ux*t-nx*5),round(cy+uy*t-ny*5),round(cx+ux*t+nx*10),round(cy+uy*t+ny*10)),fill=OAK[3],width=1)
    d.ellipse((cx-7,cy-7,cx+7,cy+7),fill=OAK[4],outline=OAK[1],width=2)
    info.update(x0=b.x0+50,W=b.W,base=ground,door_x=dx+45,door_h=b.door_h,doorless=True)
    consolidate(c,rare=6)
    return c.im


def curved_masonry(r, radius, course=8, block=16):
    from art.front_materials import h2
    mortar = RAMPS['mortar']
    def surface(x, y, z, q):
        u = math.atan2(x, -y)*radius
        row = math.floor(z/course)
        col = math.floor((u+(row%2)*block/2)/block)
        edge = (u+(row%2)*block/2)%block
        dz = z%course
        if dz < .65 or edge < .7: return mortar[min(6,q)]
        variation = -1 if h2(col,row,72)<.18 else 1 if h2(col,row,72)>.84 else 0
        bevel = -1 if dz>course-1.4 else 1 if dz<1.5 or edge>block-1.2 else 0
        return r[max(1,min(7,q+variation+bevel))]
    return surface


def earthen_surface(r):
    from art.front_materials import h2
    def surface(x,y,z,q):
        patch=h2(math.floor(x/7),math.floor(z/6),47)
        q=max(1,min(7,q+(1 if patch<.13 else -1 if patch>.92 else 0)))
        if z>68:q=min(7,q+1)
        return r[q]
    return surface


def kiln(c, cx, by, kind='lime'):
    from art import front_solid as so
    from art.front_materials import h2
    lime = kind == 'lime'
    r = RAMPS['limestone'] if lime else RAMPS['kahgel'] if kind=='earthen' else RAMPS['roman-brick']
    R, H = (48,84) if lime else (47,83)
    profile = [(0,R+2),(5,R+2),(9,R),(H-8,R-3),(H,R-5)] if lime else [
        (0,R),(8,R),(36,R),(50,R-3),(65,R-11),(78,R-25),(83,13)]
    so.lathe(c,cx,by,profile,r,hollow=(30,H-28) if lime else (8,H-16),
             surface=earthen_surface(r) if kind=='earthen' else curved_masonry(r,R,8,17),inside=IRON)
    if lime:
        so.lathe(c,cx,by,[(H-5,44),(H-2,48),(H+2,48),(H+3,43)],RAMPS['sandstone'],hollow=(30,H-22),inside=IRON)
    else:
        so.lathe(c,cx,by,[(H-2,14),(H+10,14),(H+11,15)],r,hollow=(8,H-12),inside=IRON,
                 surface=curved_masonry(r,14,5,10))
    # A radial arch lives on the front of the cylinder; its foot follows the curved wall.
    d = ImageDraw.Draw(c.im)
    spring, Rmouth = by-7, 15 if lime else 13
    for yy in range(by-43,by+21):
        for xx in range(cx-24,cx+25):
            dx=xx-cx
            edge_y=by+round(.5*math.sqrt(max(0,R*R-dx*dx)))
            dy=yy-spring
            outer=abs(dx)<=Rmouth+7 and yy<=edge_y and (dy>=0 or dx*dx+dy*dy<=(Rmouth+7)**2)
            inner=abs(dx)<Rmouth and yy<=edge_y-2 and (dy>=0 or dx*dx+dy*dy<Rmouth**2)
            if outer:
                if inner:
                    q=5 if xx<cx-Rmouth+4 else 6 if yy<spring-Rmouth+5 else 7
                    c.p(xx,yy,IRON[q])
                else:
                    angle=math.atan2(spring-yy,dx)
                    joint=dy<0 and abs((angle/math.pi*9)%1)<.12
                    c.p(xx,yy,r[5 if joint else 1 if dx<0 else 3])
    # Soot stays on the firemouth, with clean mortar and coping elsewhere.
    for yy in range(spring-20,spring+4):
        span=4+round((yy-(spring-20))*.6)
        for xx in range(cx-span,cx+span):
            q=c.g(xx,yy)
            if q[3] and q not in IRON and h2(xx//3,yy//3,31)<.55:
                c.p(xx,yy,r[5 if xx<cx else 6])
    so.box(c,cx-18,by+24,36,2,8,RAMPS['sandstone'])


def fulling_court(c,L,R,top,bottom):
    from art import front_solid as so, front_props as props
    from art.front_materials import h2
    from art.front_roman import SIGNINUM, shade_rect
    r=RAMPS['travertine']
    water=ramp(195,.035,lift=-.14)
    for yy in range(top,bottom):
        for xx in range(L,R):
            joint=yy%9==0 and (xx-L)%21<9
            c.p(xx,yy,SIGNINUM[4 if joint else 3])
    # Three communicating rinse tanks at the rear, with a working aisle in front.
    tank=(R-L-20)//3
    for i in range(3):
        x=L+5+i*(tank+4)
        so.box(c,x,top+37,tank,10,48,r)
        so.recess(c,x+5,top+24,tank-10,31,7,r,r,water)
        bevel(c,x,top+25,tank,4,r,3)
        c.rect(x+2,top+25,tank-4,1,r[1])
        for px in (x,x+tank-5): bevel(c,px,top+4,5,23,r,3)
        c.rect(x+tank-7,top+12,4,3,r[5])
    # Treading stalls are individual recesses, not drawers stacked on a facade.
    for i in range(3):
        y=top+54+i*17
        so.box(c,L+5,y,31,5,28,r)
        so.recess(c,L+9,y-5,23,18,4,r,SIGNINUM,water)
    # Screwless wedge press: two uprights, framed top, cloth pack on the bed.
    x=R-53; y=bottom-8
    so.box(c,x,y,45,9,28,OAK)
    for px in (x,x+38):
        bevel(c,px,y-51,7,51,OAK,4)
        c.rect(px+1,y-15,5,3,IRON[4])
    bevel(c,x-3,y-56,51,8,OAK,4)
    so.box(c,x+9,y-12,27,10,22,RAMPS['linen'] if 'linen' in RAMPS else r)
    bevel(c,x+7,y-30,31,8,OAK,4)
    for i in range(3):
        c.rect(x+9+i*6,y-38+i*2,6,10-i*2,OAK[2+i])
    # Narrow drain cut in the waterproof floor; no ornamental household pool.
    for yy in range(top+37,bottom-3):
        c.rect(L+43,yy,3,1,SIGNINUM[6])
        c.p(L+46,yy,SIGNINUM[2])
    shade_rect(c,L,top,R-L,4,.28)


class ProductionShed(EaveHouse):
    def openings(self):
        from art import front_openings as op, front_goods as goods
        from art.front_house import brace
        c,x,b = self.c,self.x0,self.base
        self.door_x=x+30;self.door_h=44;self.sills=[]
        bevel(c,x+12,b-50,36,6,OAK,4)
        op.door_plank(c,x+19,b-44,22,44)
        op.cast(c,x+17,b-44,28,2,.5)
        bx=x+67;bw=self.W-80
        op.shopfront_open(c,bx,b-49,bw,45)
        stock={'lime':'sacks','cloth':None,'leather':None,'brick':None}.get(self.s.get('production'),'pots:jug')
        goods.bay(c,bx,b-49,bw,45,dict(back='shelves',shelf=stock))
        if self.s.get('production')=='brick':
            from art import front_solid as so
            for yy in (b-16,b-31):
                for xx in range(bx+5,bx+bw-10,14):
                    so.box(c,xx,yy,11,5,7,ramp(65,.055,lift=-.12))
        if self.s.get('production') in ('cloth','leather'):
            from art import front_solid as so
            leather=self.s['production']=='leather'
            r=ramp(55,.065,lift=-.12) if leather else RAMPS['limestone']
            for row,yy in enumerate((b-16,b-31)):
                for k in range(3):
                    xx=bx+5+k*24
                    so.box(c,xx,yy,19-k%2,6,10,r)
                    c.rect(xx+2,yy-3,15,1,r[4])
                    if leather:c.rect(xx+15,yy-2,5,3,r[3])
        bevel(c,bx-4,b-53,bw+8,6,OAK,4)
        for px in (bx-4,bx+bw): bevel(c,px,b-49,4,49,OAK,4)
        brace(c,bx,b-34,bx+12,b-47,OAK,4)
        brace(c,bx+bw-12,b-47,bx+bw,b-34,OAK,4)


from art.front_roman import DomusFront, AtriumRange
class FulleryFront(DomusFront):
    def openings(self):
        from art import front_openings as op, front_goods as goods
        from art import front_solid as so
        c,x,b,W=self.c,self.x0,self.base,self.W
        cx=x+W//2;self.door_x=cx;self.door_h=48;self.sills=[]
        bevel(c,cx-19,b-54,38,7,OAK,4)
        op.door_plank(c,cx-12,b-48,24,48)
        for px in (cx-18,cx+14): bevel(c,px,b-48,4,48,OAK,4)
        cloth=RAMPS['limestone']
        for bx in (x+16,x+W-104):
            op.shopfront_open(c,bx,b-52,88,47)
            for yy in (b-20,b-38):
                goods.shelf(c,bx+4,b-3,80,b-3-yy,r=OAK,d=10)
                for i in range(6):
                    so.lathe(c,bx+11+i*12,yy,[(0,4),(8,4),(9,3)],cloth,z0=0)
            bevel(c,bx-3,b-57,94,6,OAK,4)
            for px in (bx-3,bx+88): bevel(c,px,b-51,4,51,OAK,4)


class FulleryRange(AtriumRange):
    def openings(self):
        from art import front_openings as op
        from art import front_solid as so
        c,x,b,W=self.c,self.x0,self.base,self.W
        self.door_x=x+W//2;self.door_h=44;self.sills=[]
        for cx in (x+24,x+W//2,x+W-24):
            op.shopfront_open(c,cx-15,b-44,30,42)
            bevel(c,cx-19,b-48,38,5,OAK,4)
            for px in (cx-19,cx+15): bevel(c,px,b-43,4,43,OAK,4)
            so.box(c,cx-17,b+2,34,3,7,RAMPS['travertine'])
        c.rect(x,b+4,W,2,RAMPS['travertine'][5])


def roman_fullery(info):
    from art.front_roman import domus
    return domus(dict(W=304,wing=48,floor=100,back=24,matte=True,shops=('cloth','cloth','cloth','cloth'),
                      notice=(),court_fn=fulling_court),info,front=FulleryFront,rear=FulleryRange)


def kiln_workshop(style,info):
    from art.front_materials import ashlar
    from art import front_solid as so, front_props as props
    b = ProductionShed(dict(W=166,storeys=['rubble'],heights=[66],roof='slate',rise=42,tone='stone-slate',
                       windows=('timber','casement'),door='plank',stacks=False,wear=.5,seed=109,lean_to=False,production='lime' if style=='lime-kiln' else 'pottery'))
    im=b.build()
    c=C(342,im.height+40)
    c.im.alpha_composite(im,(0,6));c.px=c.im.load()
    base=b.base+6
    # A covered work bay, braced to the masonry wall, links the shed to the kiln.
    from art.front_house import brace
    for x in (187,225): bevel(c,x,base-50,5,50,OAK,4)
    bevel(c,181,base-54,54,6,OAK,4)
    brace(c,191,base-33,208,base-50,OAK,4)
    brace(c,211,base-50,226,base-33,OAK,4)
    from art.front_materials import shingles
    shingles(c,180,base-75,57,22,RAMPS['shingle'],tw=8,th=6)
    bevel(c,179,base-55,59,4,OAK,4)
    c.rect(180,base-76,57,2,RAMPS['shingle'][1])
    kiln(c,277,base-12,'lime' if style=='lime-kiln' else 'pottery')
    so.box(c,186,base-1,40,15,15,OAK)
    if style=='pottery-kiln':
        for x in (192,204,216): props.pot(c,x,base-21,'jug',scale=.7)
    else:
        for x in (194,209):
            so.lathe(c,x,base-18,[(0,5),(3,7),(7,4)],RAMPS['limestone'])
    info.update(x0=b.x0,W=312,base=base,door_x=b.door_x,door_h=b.door_h)
    consolidate(c,rare=6)
    return c.im


def vat(c,cx,by,R=18,kind='dye'):
    from art import front_solid as so
    from art.front_fishing import _ground_shadow_ellipse
    _ground_shadow_ellipse(c,cx,by+1,R+2,max(3.5,R*0.28),72)
    r=RAMPS['oak']
    water=ramp(245,.065,lift=-.18) if kind=='dye' else ramp(175,.025,lift=-.17)
    def staves(x,y,z,q):
        return (IRON if 4<=z<6 or 19<=z<21 else r)[q]
    so.lathe(c,cx,by,[(0,R-3),(3,R-1),(21,R),(24,R+1),(26,R+1)],r,
             hollow=(R-3,5),fill=(15,water),inside=IRON,ribs=14,surface=staves)


def cloth_rack(c,x,by,w=86,kind='cloth'):
    from art.front_house import brace
    from art.front_fishing import _ground_shadow_ellipse
    _ground_shadow_ellipse(c,x+w//2,by+1,w//2+2,4.2,54)
    for px in (x,x+w-5):
        _ground_shadow_ellipse(c,px+2,by+1,5,2.2,82)
        bevel(c,px,by-55,5,55,OAK,4)
    bevel(c,x-3,by-57,w+6,5,OAK,4)
    brace(c,x+4,by-36,x+19,by-53,OAK,3)
    brace(c,x+w-22,by-53,x+w-7,by-36,OAK,3)
    r=RAMPS['limestone'] if kind=='cloth' else RAMPS['thatch']
    d=ImageDraw.Draw(c.im)
    for k in range(2):
        xx=x+17+k*32
        if kind=='cloth':
            for i in range(25):
                pleat=math.sin(i*0.65+k*1.3)
                col=r[1 if pleat>.45 else 4 if pleat<-.45 else 2]
                c.rect(xx+i,by-53,1,32+round(pleat*1.2),col)
            c.rect(xx,by-54,25,2,r[0])
            c.rect(xx,by-22,25,2,r[4])
        else:
            pts=[(xx+3,by-53),(xx+12,by-51),(xx+22,by-54),(xx+23,by-45),
                 (xx+29,by-40),(xx+25,by-34),(xx+21,by-35),(xx+23,by-20),
                 (xx+17,by-16),(xx+12,by-21),(xx+5,by-17),(xx+3,by-30),
                 (xx-3,by-33),(xx-4,by-40),(xx+2,by-44)]
            d.polygon(pts,fill=r[3],outline=r[5])
            d.line([(xx+7,by-48),(xx+6,by-27),(xx+11,by-24)],fill=r[1],width=2)
            for px,py in pts[::3]: c.rect(px,py-3,1,4,OAK[4])


class BoatShed(EaveHouse):
    def openings(self):
        from art import front_openings as op, front_solid as so
        from art.front_house import brace
        c,x,b=self.c,self.x0,self.base
        self.door_x=x+29;self.door_h=44;self.sills=[]
        op.door_plank(c,x+18,b-44,22,44)
        bevel(c,x+12,b-50,34,6,OAK,4)
        bx=x+61;bw=self.W-73
        op.shopfront_open(c,bx,b-52,bw,50)
        c.rect(bx+2,b-49,bw-4,46,OAK[6])
        for yy in (b-38,b-26):
            bevel(c,bx+5,yy,bw-10,3,OAK,4)
            for k in range(3):
                bevel(c,bx+8,yy-7+k*2,bw-17-k*7,2,RAMPS['pine'],3)
        for xx in (bx+9,bx+bw-16):bevel(c,xx,b-20,4,20,OAK,4)
        so.box(c,bx+5,b-19,bw-10,5,13,RAMPS['pine'])
        bevel(c,bx-4,b-57,bw+8,6,OAK,4)
        for xx in (bx-4,bx+bw):bevel(c,xx,b-51,4,51,OAK,4)
        brace(c,bx,b-33,bx+14,b-49,OAK,3)
        brace(c,bx+bw-14,b-49,bx+bw,b-33,OAK,3)


def boatyard(info):
    from art import front_solid as so
    from art.front_house import brace
    b=BoatShed(dict(W=172,storeys=['boards'],heights=[66],roof='shingle',rise=39,
                   tone='shingle-silver',stacks=False,wear=.45,seed=163))
    im=b.build();c=C(264,im.height+9)
    c.im.alpha_composite(im);c.px=c.im.load()
    x=b.x0+184;by=b.base
    for px in (x,x+50):bevel(c,px,by-49,5,49,OAK,4)
    bevel(c,x-4,by-52,63,5,OAK,4)
    brace(c,x+5,by-30,x+20,by-48,OAK,3)
    brace(c,x+35,by-48,x+50,by-30,OAK,3)
    for yy in (by-31,by-13):
        bevel(c,x-4,yy,63,4,OAK,4)
        for k in range(3):so.box(c,x-2+k*3,yy-2-k*3,53-k*3,3,7,RAMPS['pine'])
    from art.front_materials import shingles
    from art.front_eave import TONES
    shingles(c,x-5,by-71,65,20,TONES['shingle-silver'],tw=8,th=6)
    bevel(c,x-6,by-52,67,4,OAK,4)
    info.update(x0=b.x0,W=244,base=b.base,door_x=b.door_x,door_h=b.door_h)
    consolidate(c,rare=6)
    return c.im


def clinker_hull(direction,info,fishing=False,form="clinker"):
    from art import front_solid as so
    along_y=direction in ('north','south')
    c=C((104 if along_y else 176) if fishing else (112 if along_y else 216),
        (160 if along_y else 88) if fishing else (180 if along_y else 100))
    cx,by=c.w//2,c.h-(48 if fishing else 50) if along_y else c.h-23
    # All hull faces, internal frames and stocks share one depth buffer.
    depth={}
    water_clip=False
    def world(p):
        x,y,z=p
        if fishing:x,y,z=x*.72,y*.72,(z-6)*.72
        return (y,x,z) if direction=='north' else (-y,-x,z) if direction=='south' else (-x,-y,z) if direction=='west' else (x,y,z)
    def tri(points,r,bias=0):
        a,b,d=[world(p) for p in points]
        u=[b[i]-a[i] for i in range(3)];v=[d[i]-a[i] for i in range(3)]
        n=(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])
        norm=math.sqrt(sum(q*q for q in n))
        if not norm:return
        q=max(0,min(7,so.tone(tuple(v/norm for v in n))+bias))
        col=r[q]
        ps=[(cx+p[0],by-p[2]-so.K*p[1],p[1]) for p in (a,b,d)]
        (ax,ay,az),(bx,byy,bz),(dx,dy,dz)=ps
        den=(byy-dy)*(ax-dx)+(dx-bx)*(ay-dy)
        if abs(den)<1e-6:return
        for sy in range(max(0,math.floor(min(p[1] for p in ps))),min(c.h,math.ceil(max(p[1] for p in ps))+1)):
            for sx in range(max(0,math.floor(min(p[0] for p in ps))),min(c.w,math.ceil(max(p[0] for p in ps))+1)):
                aa=((byy-dy)*(sx+.5-dx)+(dx-bx)*(sy+.5-dy))/den
                bb=((dy-ay)*(sx+.5-dx)+(ax-dx)*(sy+.5-dy))/den
                cc=1-aa-bb
                if min(aa,bb,cc)<-1e-6:continue
                if fishing and water_clip and aa*a[2]+bb*b[2]+cc*d[2]<0:continue
                z=aa*az+bb*bz+cc*dz
                if z<=depth.get((sx,sy),math.inf)+.001:
                    c.p(sx,sy,col);depth[sx,sy]=z
    def quad(a,b,d,e,r,bias=0):
        tri((a,b,d),r,bias);tri((a,d,e),r,bias)
    def box(x,y,z,w,d,h,r):
        quad((x,y,z+h),(x+w,y,z+h),(x+w,y+d,z+h),(x,y+d,z+h),r)
        quad((x,y,z),(x+w,y,z),(x+w,y,z+h),(x,y,z+h),r)
        quad((x+w,y+d,z),(x,y+d,z),(x,y+d,z+h),(x+w,y+d,z+h),r)
        quad((x,y+d,z),(x,y,z),(x,y,z+h),(x,y+d,z+h),r)
        quad((x+w,y,z),(x+w,y+d,z),(x+w,y+d,z+h),(x+w,y,z+h),r)
    if form=='reed':
        reed=RAMPS['thatch'] if 'thatch' in RAMPS else RAMPS['pine']
        rope=RAMPS['cedar']
        def bundle(t,a,j):
            taper=math.sin(math.pi*t)**.55
            return ((t-.5)*174, j*8*taper+4.5*taper*math.cos(a),
                    14+29*abs(2*t-1)**3+6*taper*math.sin(a))
        for j in range(-2,3):
            for k in range(40):
                for m in range(12):
                    a=m*math.tau/12;b=(m+1)*math.tau/12
                    quad(bundle(k/40,a,j),bundle((k+1)/40,a,j),
                         bundle((k+1)/40,b,j),bundle(k/40,b,j),reed, j%2)
        for t in (.12,.29,.5,.71,.88):
            for j in range(-2,3):
                for m in range(12):
                    a=m*math.tau/12;b=(m+1)*math.tau/12
                    quad(bundle(t-.009,a,j),bundle(t+.009,a,j),
                         bundle(t+.009,b,j),bundle(t-.009,b,j),rope)
        for x in range(-33,34,5):box(x,-12,21,4,24,1.5,reed)
        box(-52,-14,25,103,2,2,OAK)
        box(-65,-16,25,16,6,1.5,RAMPS['pine'])
        consolidate(c,rare=6)
        c.im.info['anchor']=[cx,by]
        info.update(x0=0,W=c.w,base=by,door_x=cx,door_h=44,doorless=True)
        return c.im
    def section(t,angle,inside=False):
        if form=='plank':
            taper=math.sin(math.pi*(.09+.91*t))**.65
            breadth=27*taper-(2 if inside else 0)
            k=abs(angle)/(math.pi/2)
            y=breadth*(1.3*k if k<.5 else .65+.7*(k-.5))
            return ((t-.5)*174,math.copysign(y,angle),
                    7*abs(2*t-1)**3+23*max(0,2*k-1)+(2 if inside else 0))
        if form=='junk':
            # Flat-floored, hard-chined, square at both ends, the stern rising.
            breadth=27*(.5+.5*math.sin(math.pi*t)**.5)-(2 if inside else 0)
            k=abs(angle)/(math.pi/2)
            y=breadth*(1.3*k if k<.5 else .65+.7*(k-.5))
            return ((t-.5)*174,math.copysign(y,angle),
                    5*abs(2*t-1)**2+16*max(0,t-.6)/.4+24*max(0,2*k-1)+(2 if inside else 0))
        s=math.sin(math.pi*t)
        if form=='dhow':
            breadth=28*s**.55
            rise=22+6*abs(2*t-1)**2+10*max(0,(t-.72)/.28)**2
            return ((t-.5)*174,(breadth-(2 if inside else 0))*math.sin(angle),
                    8+12*abs(2*t-1)**3+rise*(1-math.cos(angle))+(2*math.cos(angle) if inside else 0))
        breadth=27*s**.65
        rocker=(0 if fishing else 8)+12*abs(2*t-1)**3
        rise=24+8*abs(2*t-1)**2
        return ((t-.5)*174,(breadth-(2 if inside else 0))*math.sin(angle),
                rocker+rise*(1-math.cos(angle))+(2*math.cos(angle) if inside else 0))
    for x in (() if fishing else (-53,0,53)):
        box(x-4,-35,0,8,70,5,OAK)
        box(x-6,-4,5,12,8,4,OAK)
        for y in (-21,16):box(x-3,y,5,6,5,10,OAK)
        for side in (-1,1):
            box(x-14,side*33-4,0,28,8,3,OAK)
            for sign in (-1,1):
                quad((x+sign*13,side*33,3),(x+sign*10,side*33,3),
                     (x,side*23,14),(x+sign*3,side*23,14),OAK)
    for side in (-1,1):
        strakes=3 if form in ('plank','junk') else 6
        for plank in range(strakes):
            a0=side*plank*math.pi/(2*strakes);a1=side*(plank+1)*math.pi/(2*strakes)
            for k in range(36):
                t0=k/36;t1=(k+1)/36
                outer=[section(t0,a0),section(t1,a0),section(t1,a1),section(t0,a1)]
                inner=[section(t0,a0,True),section(t0,a1,True),section(t1,a1,True),section(t1,a0,True)]
                if side>0:outer.reverse();inner.reverse()
                water_clip=True
                quad(*outer,RAMPS["cedar"] if form=="plank" else HULL.get(form,OAK),plank%2)
                water_clip=False
                quad(*inner,OAK if form=='plank' else RAMPS['cedar'],1 if plank==0 else 0)
                # A narrow raised lap follows the curve of each overlapping strake.
                edge=[section(t0,a1-side*.055),section(t1,a1-side*.055),section(t1,a1),section(t0,a1)]
                if side>0:edge.reverse()
                water_clip=True
                if form=="clinker":quad(*edge,OAK)
                else:quad(*edge,OAK,2)
                water_clip=False
                if plank==strakes-1:
                    quad(section(t0,a1),section(t1,a1),section(t1,a1,True),section(t0,a1,True),RAMPS['pine'])
    if form=='junk':
        for t in (0,1):
            pts=[section(t,-math.pi/2),section(t,0),section(t,math.pi/2)]
            top=pts[0][2]+3
            quad(pts[0],pts[1],pts[2],(pts[2][0],pts[2][1],top),HULL['junk'])
            quad(pts[0],pts[2],(pts[2][0],pts[2][1],top),(pts[0][0],pts[0][1],top),HULL['junk'])
        for x in range(-70,70,10):box(x,-14,8,7,28,2,OAK)
    if form=='plank':
        water_clip=True
        for side in (-1,1):
            for strake in range(3):
                a=side*(strake+.5)*math.pi/6
                for t0,t1 in ((.15,.29),(.4,.56),(.68,.8)):
                    quad(section(t0,a),section(t1,a),section(t1,a+.018),section(t0,a+.018),OAK,1)
        water_clip=False
        pts=[section(0,-math.pi/2),section(0,0),section(0,math.pi/2)]
        quad(pts[0],pts[1],pts[2],(pts[2][0],pts[2][1],24),OAK)
        quad(pts[0],pts[2],(pts[2][0],pts[2][1],24),(pts[0][0],pts[0][1],24),OAK)
        for x in range(-62,62,8):box(x,-12,9,7,24,2,OAK)
    for t in (.14,.26,.38,.5,.62,.74,.86):
        for k in range(24):
            a0=-1.44+k*2.88/24;a1=a0+2.88/24
            pts=[]
            for dt,a in ((-.014,a0),(-.014,a1),(.014,a1),(.014,a0)):
                x,y,z=section(t+dt,a,True)
                pts.append((x,y-math.sin(a)*1.5,z+1.5))
            quad(*pts,RAMPS['pine'])
            quad(pts[3],pts[2],(pts[2][0],pts[2][1],pts[2][2]-2),
                 (pts[3][0],pts[3][1],pts[3][2]-2),OAK)
    for k in range(32):
        t0=.04+k*.92/32;t1=.04+(k+1)*.92/32
        x0,_,z0=section(t0,0,True);x1,_,z1=section(t1,0,True)
        quad((x0,-3,z0+2),(x1,-3,z1+2),(x1,3,z1+2),(x0,3,z0+2),OAK)
    for t in (.008,.992):
        x,_,z=section(t,math.pi/2)
        box(x-2,-2,z-4,4,4,9,OAK)
    if fishing:
        for t in (.24,.5,.76):
            x,_,z=section(t,0)
            b=27*math.sin(math.pi*t)**.65-3
            box(x-3,-b,21,6,b*2,3,RAMPS['pine'])
        if form=='plank':
            box(-111,-17,26,115,2.5,2,OAK)
            box(-124,-20,26,16,8,2,RAMPS['pine'])
            box(-77,-20,24,4,7,7,OAK)
        else:
            box(-47,-13,25,92,2.5,2,OAK)
            box(-58,-15,25,14,6,1.5,RAMPS['pine'])
        a=world((-84,0,34));b=world((-118,0,9))
        d=ImageDraw.Draw(c.im)
        d.line((round(cx+a[0]),round(by-a[2]-so.K*a[1]),round(cx+b[0]),round(by-b[2]-so.K*b[1])),fill=OAK[3],width=1)
    consolidate(c,rare=6)
    c.im.info['anchor']=[cx,by]
    info.update(x0=0,W=c.w,base=by,door_x=cx,door_h=44,doorless=True)
    return c.im


def fishing_building(style,info):
    home=style=='fishing-cottage'
    b=EaveHouse(dict(W=120 if home else 86,storeys=['boards'],heights=[62 if home else 55],
        roof='shingle',rise=37 if home else 31,tone='shingle-silver',stacks='one' if home else False,
        windows=('timber','leaded' if home else 'open'),door='plank',wear=.5,seed=173 if home else 179))
    im=b.build()
    if not home:
        d=ImageDraw.Draw(im);wx=b.cols[-1];wy=b.base-18
        for rr in (7,4):d.ellipse((wx-rr,wy-rr,wx+rr,wy+rr//2),outline=OAK[3],width=2)
        bevel(b.c,wx-14,b.base-12,28,4,OAK,4)
    info.update(x0=b.x0,W=b.W,base=b.base,door_x=b.door_x,door_h=b.door_h)
    return im


def shore_building(style,info):
    if style.startswith('plank-fishing-'):
        home=style.endswith('house')
        im=sino.hall(dict(W=144 if home else 100,bays=3,wall_h=58 if home else 52,
            roof='thatch',tone='dark',form='hip' if home else 'gable',front='timber',
            posts='timber',wall='earth',sill='wood',lattice='bars',door='plain',
            ridge='plain',curve=0,plinth=5,rise=42 if home else 34,pent=False,seed=219,wear=.5),info)
        if home:return im
        # The projecting roof shelters two open bays flanking the store door.
        d=ImageDraw.Draw(im);wood=RAMPS['pine'];cord=RAMPS['thatch']
        sill=info['base']-9
        for x in (info['x0']+4,info['x0']+71):
            d.rectangle((x,sill-40,x+24,sill),fill=OAK[6])
            for i in (3,9,14,21):d.line((x+i,sill-37,x+i,sill-2),fill=OAK[5])
            d.rectangle((x,sill-40,x+24,sill-35),fill=OAK[7])
            d.line((x,sill,x+24,sill),fill=wood[2])
        x=info['x0']+4
        for i in range(3):
            y=sill-31+i*2
            d.ellipse((x+3+i,y,x+16+i,y+16),outline=cord[5],width=2)
            d.arc((x+3+i,y,x+16+i,y+16),130,305,fill=cord[2])
        d.rectangle((x+10,sill-33,x+12,sill-28),fill=wood[2])
        d.ellipse((x+2,sill-11,x+22,sill-3),fill=wood[4],outline=OAK[6])
        d.rectangle((x+3,sill-8,x+21,sill-2),fill=wood[4])
        d.ellipse((x+2,sill-12,x+22,sill-6),fill=OAK[6],outline=wood[2])
        d.line((x+3,sill-4,x+21,sill-4),fill=cord[2])
        x=info['x0']+71
        for i in (0,5,11):
            d.line((x+i+3,sill-1,x+i+10,sill-34+i//4),fill=wood[2],width=2)
            d.polygon([(x+i+6,sill-18),(x+i+9,sill-20),(x+i+8,sill-9),(x+i+3,sill-1),(x+i+2,sill-4)],fill=wood[3])
        return im
    from art.front_materials import kahgel
    from art import front_solid as so
    home=style=='earth-fishing-house'
    W=136 if home else 100;L=14;B=117 if home else 105
    c=C(W+28,B+6);d=ImageDraw.Draw(c.im)
    earth=RAMPS['plaster-ochre'];reed=RAMPS['thatch'] if 'thatch' in RAMPS else RAMPS['pine']
    if home:
        kahgel(c,L,B-65,W,65,earth)
        c.rect(L,B-64,3,63,earth[1]);c.rect(L+W-4,B-62,4,62,earth[4])
        so.box(c,L-2,B-65,W+4,5,30,earth)
        c.rect(L+5,B-83,W-10,15,earth[3])
        c.rect(L+7,B-81,W-14,4,earth[2])
        c.rect(L+8,B-77,W-16,8,earth[3])
        c.rect(L+4,B-85,W-8,4,earth[1])
        so.box(c,L-3,B-65,W+6,8,5,earth)
        for x in (L+20,L+W-29):
            c.rect(x,B-51,13,10,earth[5]);c.rect(x+2,B-49,9,6,OAK[6])
            c.rect(x-1,B-41,15,2,earth[1])
        dx=L+W//2
        c.rect(dx-15,B-48,30,48,earth[5])
        for x in range(dx-11,dx+11,4):
            c.rect(x,B-44,4,44,OAK[4]);c.rect(x,B-44,1,43,OAK[2])
        for y in (B-35,B-10):bevel(c,dx-11,y,22,3,OAK,3)
        bevel(c,dx-15,B-48,30,4,OAK,3)
        for x in (dx-15,dx+12):bevel(c,x,B-44,3,44,OAK,4)
        c.rect(dx+4,B-22,5,2,OAK[1]);c.rect(dx+7,B-24,2,6,OAK[5])
        so.box(c,dx-17,B+1,34,2,6,earth)
    else:
        for x in range(L+2,L+W-1,4):
            c.rect(x,B-49,3,49,reed[3 if x%8 else 4])
            c.rect(x,B-49,1,48,reed[1])
        for y in (B-43,B-22,B-5):bevel(c,L,y,W,3,OAK,4)
        for x in (L,L+W-5):bevel(c,x,B-56,5,56,OAK,4)
        so.box(c,L-5,B-54,W+10,4,30,reed)
        for x in range(L-3,L+W+3,4):
            c.rect(x,B-82,1,26,reed[2]);c.rect(x+1,B-80,1,24,reed[4])
        for y in (B-79,B-67,B-56):c.rect(L-4,y,W+8,2,OAK[4])
        dx=L+W//2
        c.rect(dx-15,B-46,30,46,OAK[6])
        for x in (dx-18,dx+15):bevel(c,x,B-49,3,49,OAK,4)
        bevel(c,dx-18,B-49,36,4,OAK,3)
        # Rolled mat over an open working entrance.
        for y,q in enumerate((3,1,2,3,4,5)):
            c.rect(dx-17,B-48+y,34,1,reed[q])
        d.ellipse((dx-20,B-48,dx-14,B-43),fill=reed[3],outline=reed[5])
    info.update(x0=L,W=W,base=B,door_x=dx,door_h=44)
    consolidate(c,rare=6)
    return c.im


THATCH_WARM = ramp(66, 0.13, lift=0.02)
TILE_PATCH = ramp(50, 0.085, lift=-0.01)
SHINGLE_RICH = ramp(22, 0.135, lift=-0.10)
CLAY_RICH = ramp(25, 0.12, lift=-0.04)
WOOD_WARM = ramp(46, 0.105, lift=-0.05)


def _outbuilding_roof(c, x, y, w, d, kind, roof, ridge=None, curved=False):
    """Trapezoidal pitched front-on outbuilding roof with rounded ridge roll,
    sculpted eave lip, and calm Stardew-style course texture."""
    from art import front_materials as m
    tr = (SHINGLE_RICH if kind == 'timber'
          else CLAY_RICH if kind == 'brick'
          else THATCH_WARM if kind == 'wattle'
          else roof)
    rcol = ridge if (ridge is not None and ridge is not roof) else tr
    taper = (4 if kind == 'bamboo' else 3) if curved else max(5, round(d * 0.22))
    layer = C(c.w, c.h)
    if kind == 'brick':
        # Calm, cohesive staggered terracotta-rose clay tiles.
        tw, th = 9, 6
        rows = max(3, (d + th - 1) // th)
        for row in range(rows):
            ry0 = y + row * th
            off = (tw // 2) if (row % 2) else 0
            slope_q = 2 if row < rows // 2 else 3
            for col in range(-1, w // tw + 2):
                sx = x + col * tw - off
                h = ((row * 29 + col * 19) * 2654435761) & 255
                shift = -1 if h < 28 else (1 if h > 225 else 0)
                for dy in range(th):
                    yy = ry0 + dy
                    if yy < y or yy >= y + d:
                        continue
                    for dx in range(tw):
                        xx = sx + dx
                        if xx < x or xx >= x + w:
                            continue
                        if dy == th - 1:
                            q = 5
                        elif dx == tw - 1:
                            q = 4
                        elif dy == 0:
                            q = max(1, slope_q - 1 + shift)
                        else:
                            q = slope_q + shift
                        layer.p(xx, yy, tr[max(0, min(6, q))])
        # Two quiet weathered ochre replacement tiles.
        for px, py in ((x + taper + 8, y + 6), (x + w - taper - 15, y + d - 12)):
            if px + 8 < x + w - taper and py + 5 < y + d - 2:
                layer.rect(px, py, 8, 5, TILE_PATCH[2])
                layer.rect(px, py, 8, 1, TILE_PATCH[1])
                layer.rect(px, py + 4, 8, 1, tr[5])
    elif kind == 'timber':
        # Deep mahogany-terracotta rounded scalloped shingles (no harsh striping).
        tw, th = 11, 8
        rows = max(3, (d + th - 1) // th)
        for row in range(rows):
            ry0 = y + row * th
            off = (tw // 2) if (row % 2) else 0
            slope_q = 2 if row < 2 else 3
            for col in range(-1, w // tw + 2):
                sx = x + col * tw - off
                h = ((row * 31 + col * 17) * 2654435761) & 255
                shift = -1 if h < 38 else (1 if h > 215 else 0)
                for dy in range(th):
                    yy = ry0 + dy
                    if yy < y or yy >= y + d:
                        continue
                    # Rounded scallop bottom on last 2 rows of each shingle.
                    cut = 2 if dy == th - 1 else (1 if dy == th - 2 else 0)
                    for dx in range(cut, tw - cut):
                        xx = sx + dx
                        if xx < x or xx >= x + w:
                            continue
                        if dy == th - 1:
                            q = 5
                        elif dy == th - 2 and (dx == cut or dx == tw - cut - 1):
                            q = 5
                        elif dx == cut and dy < th - 2:
                            q = max(1, slope_q - 1 + shift)
                        elif dx == tw - cut - 1:
                            q = min(5, slope_q + 2 + shift)
                        elif dy <= 1:
                            q = max(1, slope_q - 1 + shift)
                        elif dy >= th - 3:
                            q = min(5, slope_q + 1 + shift)
                        else:
                            q = slope_q + shift
                        layer.p(xx, yy, tr[max(0, min(6, q))])
                    # Soft dark overlap shadow tucked under each scallop.
                    if dy == th - 1 and ry0 + th < y + d:
                        for dx in range(1, tw - 1):
                            xx = sx + dx
                            if x <= xx < x + w:
                                layer.p(xx, ry0 + th, tr[6])
        # One small golden-straw patched corner at lower-right eave.
        px, py = x + w - 16, y + d - 7
        if px > x + taper:
            layer.rect(px, py, 6, 4, THATCH_WARM[2])
            layer.rect(px + 1, py, 4, 1, THATCH_WARM[0])
            layer.rect(px, py + 4, 6, 1, tr[6])
    elif kind == 'stone':
        m.slate(layer, x, y, w, d, tr)
    elif kind == 'med':
        m.pantiles(layer, x, y, w, d, tr, col=7, course=9)
    elif kind == 'east':
        m.kawara(layer, x, y, w, d, tr, col=7, course=8)
    else:
        # Soft, broad-clump layered golden-wheat thatch (or palm for bamboo).
        tiers = 3
        th = max(8, d // tiers)
        for yy in range(y, y + d):
            tier = min(tiers - 1, (yy - y) // th)
            ty = (yy - y) - tier * th
            for xx in range(x, x + w):
                bundle = (xx + tier * 2) // 4
                bx = (xx + tier * 2) % 4
                h = ((bundle * 53 + tier * 37) * 2654435761) & 255
                jagged = (h % 3) - 1
                # Smooth undulating shadow band beneath each overlapping tier.
                if tier > 0 and ty == 0:
                    q = 5
                elif tier > 0 and ty == 1 and jagged <= 0:
                    q = 4
                elif tier < tiers - 1 and ty >= th - 1 + min(0, jagged):
                    q = 4
                else:
                    # Soft vertical bundle rounding: lit crown, gentle groove at bx==3.
                    base_q = 1 if ty < 3 else (2 if ty < th - 2 else 3)
                    if bx == 3:
                        q = base_q + 1
                    elif bx == 0 and (h & 3) == 0:
                        q = max(0, base_q - 1)
                    else:
                        q = base_q + (1 if h > 210 else 0)
                layer.p(xx, yy, tr[max(0, min(6, q))])

    for yy in range(y, y + d):
        t = (yy - y) / max(1, d - 1)
        inset = round((1 - t) * taper)
        xl, xr = x + inset, x + w - inset - 1
        for xx in range(xl, xr + 1):
            if curved:
                u = abs((xx - (x + (w - 1) / 2)) / max(1, w / 2))
                drop = round(2.2 * u * u) if kind == 'bamboo' else round(1.6 * (1 - u * u))
                if kind == 'bamboo' and yy < y + drop:
                    continue
                if kind == 'east' and yy < y + round(1.4 * u * u):
                    continue
            px = layer.g(xx, yy)
            if not px[3]:
                continue
            # Slanted verge rim + thick sculpted eave lip.
            if yy == y + d - 1:
                px = tr[6]
            elif yy == y + d - 2 and kind not in ('wattle', 'bamboo'):
                px = tr[4]
            elif yy == y + d - 3 and kind not in ('wattle', 'bamboo'):
                px = tr[2]
            elif xx == xl:
                px = tr[5]
            elif xx == xl + 1:
                px = tr[1]
            elif xx == xr:
                px = tr[6]
            elif xx == xr - 1:
                px = tr[5]
            c.p(xx, yy, px)

    # Shaggy serrated straw overhang for thatch and palm.
    if kind in ('wattle', 'bamboo'):
        for xx in range(x, x + w):
            h = ((xx * 37) * 2654435761) & 255
            sag = 1 + (1 if h % 3 == 0 else 0)
            if kind == 'bamboo':
                u = abs((xx - (x + (w - 1) / 2)) / max(1, w / 2))
                sag += round(1.8 * u * u)
            c.rect(xx, y + d, 1, sag, tr[3 if (xx & 1) else 4])
            c.p(xx, y + d + sag - 1, tr[6])

    # Chunky rounded ridge roll / timber ridge log spanning the tapered top.
    ry = y - 4
    rx0, rw = x + taper, w - taper * 2
    if kind == 'east':
        c.rect(rx0 + 1, ry + 1, rw - 2, 4, rcol[2])
        c.rect(rx0 + 1, ry + 1, rw - 2, 1, rcol[0])
        c.rect(rx0 + 1, ry + 4, rw - 2, 1, rcol[5])
        for ex in (rx0, rx0 + rw - 3):
            c.rect(ex, ry, 3, 2, rcol[1])
            c.p(ex + 1, ry, rcol[0])
        for ex in range(x + 2, x + w - 2, 7):
            c.rect(ex, y + d - 2, 3, 2, rcol[1])
            c.p(ex + 1, y + d - 2, rcol[0])
    elif kind == 'bamboo':
        for xx in range(rx0, rx0 + rw):
            u = abs((xx - (x + (w - 1) / 2)) / max(1, w / 2))
            dy = round(1.8 * u * u)
            c.rect(xx, ry + 1 + dy, 1, 4, WOOD_WARM[3])
            c.p(xx, ry + 1 + dy, WOOD_WARM[1])
            c.p(xx, ry + 4 + dy, OAK[5])
            if xx % 8 == 0:
                c.rect(xx, ry + dy, 2, 5, OAK[6])
    elif kind == 'wattle':
        # Chunky rounded wooden ridge log with dark lashing straps.
        pole = WOOD_WARM
        c.rect(rx0 - 1, ry, rw + 2, 5, pole[3])
        c.rect(rx0 - 1, ry, rw + 2, 1, pole[1])
        c.rect(rx0 - 1, ry + 1, rw + 2, 1, pole[2])
        c.rect(rx0 - 1, ry + 4, rw + 2, 1, OAK[5])
        c.rect(rx0, y + 1, rw, 1, tr[5])
        for xx in range(rx0 + 4, rx0 + rw - 3, 9):
            c.rect(xx, ry - 1, 2, 6, OAK[6])
            c.p(xx, ry, OAK[4])
    else:
        c.rect(rx0, ry, rw, 5, rcol[3])
        c.rect(rx0, ry, rw, 1, rcol[1])
        c.rect(rx0, ry + 1, rw, 1, rcol[2])
        c.rect(rx0, ry + 4, rw, 1, rcol[5])
        c.rect(rx0, y + 1, rw, 1, tr[6])
        if kind in ('brick', 'med', 'timber'):
            for xx in range(rx0 + 7, rx0 + rw - 5, 9):
                c.rect(xx, ry + 1, 1, 4, rcol[5])
                c.p(xx + 1, ry, rcol[0])


def _louver_window(c, x, y, w, h, frame_r):
    """Bevelled wooden louvered vent shutter with crisp horizontal slats and AO."""
    # Subtle drop shadow beneath window frame.
    c.rect(x - 1, y + h + 1, w + 2, 1, frame_r[6])
    c.rect(x - 1, y - 1, w + 2, h + 2, frame_r[5])
    c.rect(x - 1, y - 1, w + 2, 1, WOOD_WARM[1])
    c.rect(x - 1, y - 1, 1, h + 2, WOOD_WARM[2])
    c.rect(x, y, w, h, frame_r[7])
    for sy in range(y + 1, y + h - 1, 3):
        c.rect(x + 1, sy, w - 2, 2, WOOD_WARM[4])
        c.rect(x + 1, sy, w - 2, 1, WOOD_WARM[2])
    c.rect(x - 1, y + h, w + 2, 1, frame_r[5])


def _hay_mound(c, cx, y, w):
    """Organic sunlit golden straw tuft sitting on a shaded loft shelf."""
    r = THATCH_WARM
    hw = w // 2
    for dy, l_in, r_in, q in ((0, 0, 0, 3), (-1, 0, 1, 2), (-2, 1, 1, 2), (-3, 2, 2, 1), (-4, 3, 4, 1)):
        x0, x1 = cx - hw + l_in, cx + hw - r_in
        if x1 > x0:
            c.rect(x0, y + dy, x1 - x0, 1, r[q])
    # Individual straw wisps and shadowed crevices so it reads as loose hay.
    for dx in (-4, -2, 0, 2, 4):
        c.p(cx + dx, y - 3 - (abs(dx) == 2), r[0])
        c.p(cx + dx + 1, y - 1, r[4])
    c.p(cx - 5, y - 2, r[1])
    c.p(cx + 4, y - 2, r[2])
    c.p(cx - 1, y - 5, r[0])
    c.p(cx + 1, y - 5, r[1])


def _pop_ramp(c, cx, B, post_r):
    """Framed hen pop-hole with a warm shaded cleated wooden ramp to the ground."""
    # Outer timber frame with bevel highlight + subtle contact shadow.
    c.rect(cx - 6, B - 16, 12, 11, WOOD_WARM[4])
    c.rect(cx - 6, B - 16, 12, 1, WOOD_WARM[1])
    c.rect(cx - 6, B - 16, 1, 11, WOOD_WARM[2])
    c.rect(cx + 5, B - 16, 1, 11, post_r[5])
    c.rect(cx - 4, B - 14, 8, 9, post_r[7])
    # Warm shaded wooden ramp with crisp cleats and deep shadows beneath each cleat.
    rw = 12
    for k in range(8):
        yy = B - 6 + k
        cleat = (k % 3 == 0)
        if cleat:
            c.rect(cx - rw // 2, yy, rw, 1, WOOD_WARM[2])
            c.rect(cx - rw // 2 + 1, yy, rw - 2, 1, WOOD_WARM[1])
            if k + 1 < 8:
                c.rect(cx - rw // 2, yy + 1, rw, 1, OAK[6])
        else:
            c.rect(cx - rw // 2, yy, rw, 1, WOOD_WARM[4] if (k % 3 == 2) else WOOD_WARM[3])
        c.p(cx - rw // 2, yy, OAK[5])
        c.p(cx + rw // 2 - 1, yy, OAK[6])
    c.rect(cx - rw // 2, B + 2, rw, 1, OAK[6])


def _flat_adobe_roof(c, L, y, W, roof, post):
    """Sculpted flat mud-brick roof with recessed deck, battered parapet and cedar vigas."""
    c.rect(L - 2, y - 15, W + 4, 15, roof[3])
    # Recessed sky-facing mud deck.
    c.rect(L + 1, y - 13, W - 2, 10, roof[2])
    c.rect(L + 1, y - 13, W - 2, 2, roof[4])
    c.rect(L + 1, y - 13, 2, 10, roof[4])
    # Parapet coping rim.
    c.rect(L - 2, y - 16, W + 4, 2, roof[1])
    c.rect(L - 2, y - 16, W + 4, 1, roof[0])
    c.rect(L - 2, y - 3, W + 4, 3, roof[2])
    c.rect(L - 2, y - 1, W + 4, 1, roof[5])
    # Projecting cedar viga roof beams with cast shadows beneath.
    for vx in range(L + 5, L + W - 5, 10):
        c.rect(vx, y + 1, 3, 3, post[5])
        c.rect(vx, y + 1, 3, 1, post[2])
        c.rect(vx + 1, y + 4, 3, 2, roof[6])


def _outbuilding_plinth(c, L, B, W, kind, wall):
    """Grounded wall-foot plinth or sill course matched to each architectural tradition."""
    if kind == 'brick':
        p = RAMPS['brick-dark']
        c.rect(L, B - 6, W, 6, p[4])
        c.rect(L, B - 6, W, 1, p[2])
        for xx in range(L + 2, L + W - 2, 6):
            c.rect(xx, B - 4, 4, 2, p[3])
        c.rect(L, B - 2, W, 2, p[6])
    elif kind == 'timber':
        p = STONE
        c.rect(L, B - 5, W, 5, p[4])
        c.rect(L, B - 5, W, 1, p[2])
        for xx in range(L + 1, L + W - 3, 7):
            c.rect(xx, B - 4, 5, 3, p[3])
            c.p(xx, B - 4, p[2])
        c.rect(L, B - 1, W, 1, p[6])
    elif kind == 'east':
        p = STONE
        c.rect(L, B - 4, W, 4, OAK[6])
        for xx in (L, L + W // 2 - 3, L + W - 6):
            c.rect(xx, B - 5, 6, 5, p[3])
            c.rect(xx, B - 5, 6, 1, p[1])
            c.rect(xx, B - 1, 6, 1, p[5])
    elif kind == 'bamboo':
        p = RAMPS['kahgel']
        c.rect(L - 1, B - 6, W + 2, 6, p[4])
        c.rect(L - 1, B - 6, W + 2, 1, p[2])
        c.rect(L - 1, B - 2, W + 2, 2, p[5])
    elif kind == 'wattle':
        p = STONE
        c.rect(L, B - 4, W, 4, p[4])
        c.rect(L, B - 4, W, 1, p[2])
        c.rect(L, B - 1, W, 1, p[6])
    elif kind == 'med':
        p = RAMPS['limestone']
        c.rect(L, B - 5, W, 5, p[4])
        for xx in range(L + 2, L + W - 4, 8):
            c.rect(xx, B - 4, 5, 2, p[3])
        c.rect(L, B - 2, W, 2, p[5])
    else:
        c.rect(L, B - 3, W, 3, wall[5])


def henhouse(style, info):
    """A walk-in henhouse: keeper's door, screened vent, pop-hole and cleated ramp.
    Matched to regional/era traditions: timber, brick, wattle, adobe, bamboo, east."""
    from art import front_materials as m
    kind = style.rsplit('-', 1)[1]
    W, L, B, H = 48, 8, 90, 38
    c = C(W + 16, B + 8)
    pal = {
        'timber': (WOOD_WARM, SHINGLE_RICH, OAK, OAK),
        'brick':  (RAMPS['brick'], CLAY_RICH, OAK, DOOR_GREEN),
        'wattle': (RAMPS['render'], THATCH_WARM, OAK, OAK),
        'adobe':  (RAMPS['adobe'], RAMPS['adobe'], RAMPS['cedar'], RAMPS['cedar']),
        'bamboo': (RAMPS['kahgel'], RAMPS['palm'], RAMPS['cedar'], RAMPS['pine']),
        'east':   (RAMPS['cedar'], RAMPS['kawara'], OAK, RAMPS['cedar']),
    }[kind]
    wall, roof, post, door_r = pal

    # Wall body
    if kind == 'brick':
        m.brick(c, L, B - H, W, H, wall)
    elif kind == 'timber':
        m.boards(c, L, B - H, W, H, wall, board=6)
    elif kind == 'wattle':
        m.render(c, L, B - H, W, H, wall)
    elif kind == 'adobe':
        m.adobe(c, L, B - H, W, H, wall)
    elif kind == 'bamboo':
        m.kahgel(c, L, B - H, W, H, wall)
        # Woven bamboo-mat horizontal & vertical strips.
        for yy in range(B - H + 4, B - 6, 4):
            c.rect(L + 2, yy, W - 4, 1, RAMPS['pine'][4])
        for xx in range(L + 4, L + W - 2, 6):
            c.rect(xx, B - H + 2, 1, H - 8, RAMPS['pine'][5])
    elif kind == 'east':
        m.boards(c, L, B - H + 11, W, H - 11, wall, board=5)
        m.whitewash(c, L, B - H, W, 11, RAMPS['whitewash'])
        c.rect(L, B - H + 11, W, 2, OAK[5])

    # Subtle sunlit left edge, shaded right edge.
    c.rect(L, B - H, 2, H, wall[1] if kind != 'east' else OAK[4])
    c.rect(L + W - 2, B - H, 2, H, wall[5])

    # Structural corner posts / timber framing.
    if kind in ('wattle', 'bamboo', 'east', 'timber'):
        pc = RAMPS['pine'] if kind == 'bamboo' else post
        for px in (L, L + W - 3):
            c.rect(px, B - H, 3, H, pc[4])
            c.rect(px, B - H, 1, H, pc[2])
        if kind == 'wattle':
            c.rect(L + 25, B - H, 3, H, pc[4])
            c.rect(L + 25, B - H, 1, H, pc[2])
            c.rect(L, B - H + 2, W, 2, pc[4])
        elif kind == 'bamboo':
            c.rect(L + 25, B - H, 2, H, pc[5])
            c.rect(L + 25, B - H, 1, H, pc[3])

    _outbuilding_plinth(c, L, B, W, kind, wall)

    # Roof + soft cast shadow onto upper wall.
    if kind == 'adobe':
        _flat_adobe_roof(c, L, B - H, W, roof, post)
        cast(c, L, B - H, W, 3, k0=0.72)
    else:
        d = 29
        ov = 6
        ridge = RAMPS['whitewash'] if kind == 'east' else roof
        _outbuilding_roof(c, L - ov, B - H - d, W + ov * 2, d, kind, roof, ridge=ridge, curved=kind in ('bamboo', 'east'))
        cast(c, L, B - H, W, 6, k0=0.56)

    # Keeper's door (left bay)
    dx = L + 14
    dr = door_r
    dw, dh = 18, 34
    # Deep door recess + frame
    if kind == 'brick':
        # Segmented brick arch header over painted garden-shed door.
        c.rect(dx - 11, B - dh - 4, 22, 4, RAMPS['brick-dark'][3])
        c.rect(dx - 10, B - dh - 4, 20, 1, RAMPS['brick'][1])
        bevel(c, dx - 11, B - dh, 3, dh, OAK, 3)
        bevel(c, dx + 8, B - dh, 3, dh, OAK, 3)
        c.rect(dx - 8, B - dh, 16, dh, dr[3])
        for xx in range(dx - 8, dx + 8, 4):
            c.rect(xx, B - dh + 1, 1, dh - 2, dr[2])
            c.rect(xx + 3, B - dh + 1, 1, dh - 2, dr[4])
        for yy in (B - 26, B - 8):
            c.rect(dx - 8, yy, 16, 2, dr[4])
            c.rect(dx - 8, yy, 16, 1, dr[1])
        c.rect(dx - 9, B - 2, 18, 2, STONE[2])
    else:
        c.rect(dx - 9, B - dh, dw, dh, post[6])
        for xx in range(dx - 8, dx + 8, 4):
            c.rect(xx, B - dh + 2, 3, dh - 3, dr[3])
            c.rect(xx, B - dh + 2, 1, dh - 3, dr[2])
        for yy in (B - 25, B - 8):
            c.rect(dx - 8, yy, 16, 2, dr[5])
            c.rect(dx - 8, yy, 16, 1, dr[2])
        for xx in (dx - 11, dx + 8):
            bevel(c, xx, B - dh, 3, dh, post, 3)
        bevel(c, dx - 11, B - dh - 3, 22, 3, post, 3)
        c.rect(dx - 9, B - 1, 18, 1, STONE[3] if kind != 'adobe' else wall[5])
    # Wrought-iron strap hinges & latch
    for yy in (B - 26, B - 9):
        c.rect(dx - 8, yy, 5, 2, IRON[4])
        c.p(dx - 7, yy, IRON[1])
    c.rect(dx + 4, B - 17, 2, 3, IRON[3])
    c.p(dx + 4, B - 17, IRON[1])

    # Screened / louvered vent window (upper right)
    vx, vy = L + 30, B - 31
    _louver_window(c, vx, vy, 13, 10, post)

    # Hen pop-hole + straight-forward cleated wooden ramp (lower right)
    _pop_ramp(c, L + 36, B, post)

    # Tiny straw wisps peeking out under keeper's door threshold.
    for sx in (dx - 6, dx - 2, dx + 3):
        c.rect(sx, B - 1, 2, 1, THATCH_WARM[1])

    finish(c)
    info.update(x0=L, W=W, base=B, door_x=dx, door_h=34, door_width=18)
    consolidate(c, rare=6)
    return c.im


def byre(style, info):
    """A livestock byre/cowshed: wide Dutch half-door with open top leaf showing
    the shaded stalls and straw, hay-loft hatch above, vents and regional roof.
    Forms: timber, brick, wattle, stone, med, adobe, bamboo, east."""
    from art import front_materials as m
    kind = style.rsplit('-', 1)[1]
    W, L, B, H = 64, 8, 104, 44
    c = C(W + 16, B + 8)
    pal = {
        'timber': (WOOD_WARM, SHINGLE_RICH, OAK, OAK),
        'brick':  (RAMPS['brick'], CLAY_RICH, OAK, DOOR_GREEN),
        'wattle': (RAMPS['render'], THATCH_WARM, OAK, OAK),
        'stone':  (RAMPS['granite'], RAMPS['slate'], OAK, OAK),
        'med':    (RAMPS['plaster-ochre'], RAMPS['terracotta'], OAK, RAMPS['cedar']),
        'adobe':  (RAMPS['adobe'], RAMPS['adobe'], RAMPS['cedar'], RAMPS['cedar']),
        'bamboo': (RAMPS['kahgel'], RAMPS['palm'], RAMPS['cedar'], RAMPS['pine']),
        'east':   (RAMPS['cedar'], RAMPS['kawara'], OAK, RAMPS['cedar']),
    }[kind]
    wall, roof, post, door_r = pal

    # Wall masonry / cladding
    if kind == 'brick':
        m.brick(c, L, B - H, W, H, wall)
        # Subtle corner brick pilasters
        for px in (L, L + W - 4):
            c.rect(px, B - H, 4, H, wall[3])
            c.rect(px, B - H, 1, H, wall[1])
            c.rect(px + 3, B - H, 1, H, wall[5])
    elif kind == 'timber':
        m.boards(c, L, B - H, W, H, wall, board=6)
    elif kind == 'wattle':
        m.render(c, L, B - H, W, H, wall)
    elif kind == 'stone':
        m.rubble(c, L, B - H, W, H, wall)
        # Alternating limestone corner quoins
        q = RAMPS['limestone']
        for i, yy in enumerate(range(B - H + 2, B - 6, 7)):
            qw = 6 if i % 2 == 0 else 4
            c.rect(L, yy, qw, 6, q[2])
            c.rect(L, yy, qw, 1, q[0])
            c.rect(L + W - qw, yy, qw, 6, q[3])
            c.rect(L + W - qw, yy, qw, 1, q[1])
    elif kind == 'med':
        m.render(c, L, B - H, W, H, wall)
        # Subtle warm stone patch showing near the lower right corner
        for sx, sy, sw, sh in ((L + 44, B - 11, 5, 3), (L + 50, B - 9, 4, 3), (L + 47, B - 7, 6, 2)):
            c.rect(sx, sy, sw, sh, RAMPS['limestone'][3])
            c.rect(sx, sy, sw, 1, RAMPS['limestone'][1])
    elif kind == 'adobe':
        m.adobe(c, L, B - H, W, H, wall)
    elif kind == 'bamboo':
        m.kahgel(c, L, B - H, W, H, wall)
        for yy in range(B - H + 4, B - 7, 4):
            c.rect(L + 2, yy, W - 4, 1, RAMPS['pine'][4])
        for xx in range(L + 4, L + W - 2, 7):
            c.rect(xx, B - H + 2, 1, H - 9, RAMPS['pine'][5])
    elif kind == 'east':
        m.boards(c, L, B - H + 12, W, H - 12, wall, board=5)
        m.whitewash(c, L, B - H, W, 12, RAMPS['whitewash'])
        c.rect(L, B - H + 12, W, 2, OAK[5])

    # Lit left rim, shaded right rim
    if kind not in ('brick', 'stone'):
        c.rect(L, B - H, 2, H, wall[1] if kind != 'east' else OAK[4])
        c.rect(L + W - 2, B - H, 2, H, wall[5])

    # Exposed timber framing / corner posts
    if kind in ('wattle', 'timber', 'bamboo', 'east'):
        pc = RAMPS['pine'] if kind == 'bamboo' else post
        for px in (L, L + W - 3):
            c.rect(px, B - H, 3, H, pc[4])
            c.rect(px, B - H, 1, H, pc[2])
        if kind == 'wattle':
            for px in (L + 38,):
                c.rect(px, B - H, 3, H, pc[4])
                c.rect(px, B - H, 1, H, pc[2])
            c.rect(L, B - H + 2, W, 2, pc[4])
            # Diagonal timber braces at upper corners
            for k in range(6):
                c.rect(L + 3 + k, B - H + 9 - k, 2, 2, pc[4])
                c.rect(L + W - 5 - k, B - H + 9 - k, 2, 2, pc[4])
        elif kind == 'bamboo':
            c.rect(L + 39, B - H, 2, H, pc[5])
            c.rect(L + 39, B - H, 1, H, pc[3])

    _outbuilding_plinth(c, L, B, W, kind, wall)

    # Roof + cast shadow
    if kind == 'adobe':
        _flat_adobe_roof(c, L, B - H, W, roof, post)
        cast(c, L, B - H, W, 3, k0=0.72)
    else:
        d = 35
        ov = 7
        ridge = RAMPS['whitewash'] if kind == 'east' else roof
        _outbuilding_roof(c, L - ov, B - H - d, W + ov * 2, d, kind, roof, ridge=ridge, curved=kind in ('bamboo', 'east'))
        cast(c, L, B - H, W, 6, k0=0.56)

    # Wide Dutch half-door (left-center bay, dx = L + 22)
    dx = L + 22
    dh = 40
    # Dark shaded stall interior: timber shelf & warm sunlit hay mound
    c.rect(dx - 13, B - dh, 26, dh, post[7])
    c.rect(dx - 12, B - 26, 24, 2, OAK[5])
    c.rect(dx - 12, B - 26, 24, 1, OAK[3])
    _hay_mound(c, dx - 3, B - 27, 14)

    # Lower half-door leaf (shut) with planks, battens, iron strap hinges
    dr = door_r
    if kind == 'bamboo':
        # Slatted bamboo half-gate
        c.rect(dx - 12, B - 20, 24, 2, dr[2])
        c.rect(dx - 12, B - 7, 24, 2, dr[4])
        for xx in range(dx - 11, dx + 12, 4):
            c.rect(xx, B - 20, 2, 19, dr[3])
            c.rect(xx, B - 20, 1, 19, dr[1])
    elif kind == 'east':
        # Horizontal-slat timber stall door
        c.rect(dx - 12, B - 21, 24, 20, dr[4])
        for yy in range(B - 19, B - 2, 3):
            c.rect(dx - 11, yy, 22, 2, dr[3])
            c.rect(dx - 11, yy, 22, 1, dr[2])
        c.rect(dx - 12, B - 21, 2, 20, OAK[5])
        c.rect(dx + 10, B - 21, 2, 20, OAK[5])
    else:
        for xx in range(dx - 12, dx + 12, 4):
            c.rect(xx, B - 20, 4, 19, dr[3])
            c.rect(xx, B - 20, 1, 19, dr[2] if kind != 'brick' else dr[1])
            c.rect(xx + 3, B - 20, 1, 19, dr[4])
        c.rect(dx - 12, B - 21, 24, 2, dr[1])
        c.rect(dx - 12, B - 19, 24, 1, dr[5])
        c.rect(dx - 12, B - 7, 24, 2, dr[4])
        # Diagonal brace across lower leaf
        for k in range(11):
            c.p(dx - 10 + k * 2, B - 18 + k, dr[4])
            c.p(dx - 9 + k * 2, B - 18 + k, dr[2])
    # Door frame / arch header
    if kind == 'brick':
        c.rect(dx - 15, B - dh - 4, 30, 4, RAMPS['brick-dark'][3])
        c.rect(dx - 14, B - dh - 4, 28, 1, RAMPS['brick'][1])
        for xx in (dx - 15, dx + 12):
            bevel(c, xx, B - dh, 3, dh, OAK, 3)
        c.rect(dx - 13, B - 2, 26, 2, STONE[2])
    elif kind == 'med':
        c.rect(dx - 15, B - dh - 3, 30, 4, RAMPS['limestone'][2])
        c.rect(dx - 14, B - dh - 3, 28, 1, RAMPS['limestone'][0])
        for xx in (dx - 15, dx + 12):
            bevel(c, xx, B - dh, 3, dh, RAMPS['limestone'], 3)
    else:
        for xx in (dx - 15, dx + 12):
            bevel(c, xx, B - dh, 3, dh, post, 3)
        bevel(c, dx - 15, B - dh - 3, 30, 3, post, 3)
        c.rect(dx - 13, B - 2, 26, 2, STONE[3] if kind not in ('adobe', 'bamboo') else wall[5])

    # Iron hinges + latch on lower leaf
    if kind != 'bamboo':
        for yy in (B - 18, B - 7):
            c.rect(dx - 12, yy, 6, 2, IRON[4])
            c.p(dx - 11, yy, IRON[1])
        c.rect(dx + 8, B - 14, 2, 3, IRON[3])
        c.p(dx + 8, B - 14, IRON[1])

    # Louvered wooden loft vent (upper right)
    hx = L + 51
    _louver_window(c, hx - 7, B - 36, 15, 11, post)

    # Lower right: framed stall pop-door / cleated ramp (or regional lattice)
    if kind == 'east':
        c.rect(L + 44, B - 18, 14, 8, OAK[7])
        for xx in range(L + 46, L + 58, 3):
            c.rect(xx, B - 18, 1, 8, OAK[3])
        c.rect(L + 43, B - 19, 16, 1, OAK[2])
        c.rect(L + 43, B - 10, 16, 1, OAK[5])
    elif kind == 'adobe':
        for vx in (L + 45, L + 51, L + 57):
            c.rect(vx, B - 16, 2, 5, post[7])
            c.p(vx, B - 17, post[7])
    else:
        _pop_ramp(c, hx, B, post)

    # Straw wisps peeking under the Dutch door threshold.
    for sx in (dx - 8, dx - 3, dx + 4):
        c.rect(sx, B - 1, 2, 1, THATCH_WARM[1])

    finish(c)
    info.update(x0=L, W=W, base=B, door_x=dx, door_h=40, door_width=24)
    consolidate(c, rare=6)
    return c.im


# --------------------------------------------------------------- regional shelters & granaries

_INT_DEEP = (42, 30, 22, 255)
_INT_MID = (58, 43, 31, 255)
_INT_FLOOR = (78, 59, 41, 255)
_INT_FLOOR_LIT = (104, 81, 56, 255)
# Curated honey-straw & wattle ramps harmonized with front_huts.py drum huts (light -> dark).
_SHELTER_THATCH = [
    (244, 220, 152, 255), (230, 196, 110, 255), (207, 164, 74, 255),
    (169, 128, 52, 255), (133, 97, 37, 255), (99, 72, 29, 255), (67, 49, 21, 255),
]
_SHELTER_THATCH_ALT = [
    (234, 208, 146, 255), (214, 180, 108, 255), (186, 148, 76, 255),
    (150, 115, 55, 255), (118, 88, 40, 255), (87, 64, 29, 255), (60, 44, 21, 255),
]
_WATTLE_WARM = [
    (208, 182, 140, 255), (184, 152, 108, 255), (155, 123, 80, 255),
    (125, 96, 60, 255), (96, 72, 43, 255), (70, 51, 30, 255), (48, 35, 21, 255),
]
_SHELTER_BARK = [
    (180, 148, 126, 255), (156, 124, 102, 255), (130, 99, 79, 255),
    (104, 77, 60, 255), (80, 58, 45, 255), (58, 42, 33, 255), (40, 29, 23, 255),
]
_FIELDSTONE_WARM = ramp(48, 0.055, lift=-0.04)
_CLAY_WARM = ramp(40, 0.11, lift=-0.01)


def _h2(x, y, s=0):
    n = ((x * 374761393 + y * 668265263 + s * 1442695041) & 0xFFFFFFFF)
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65535.0


def _round_post(c, x, y, w, h, pal):
    """Heavy cylindrical barked timber post: lit left rim, warm core, shaded right."""
    for yy in range(y, y + h):
        for dx in range(w):
            if dx == 0:
                q = 1 if (yy + x) % 7 else 2
            elif dx == w - 1:
                q = 5
            elif dx == w - 2 and w >= 4:
                q = 4
            else:
                q = 3 if ((yy * 5 + dx * 3 + x) % 13) else 4
            c.p(x + dx, yy, pal[q])
    c.rect(x, y, w, min(3, h), pal[5])
    c.rect(x, y, w, 1, pal[6])


def _wattle_screen(c, x0, y0, w, h, pal, seed=0, dim=0):
    """Woven hazel-wattle hurdle: alternating horizontal rods over upright stakes."""
    for yy in range(y0, y0 + h):
        ry = yy - y0
        band = ry // 3
        sub = ry % 3
        # Uppermost courses softly shaded under roof overhang.
        top_dim = 1 if ry < 6 else 0
        for xx in range(x0, x0 + w):
            rx = xx - x0
            weave = ((rx // 4) + band) & 1
            if sub == 2:
                q = min(6, 5 + dim + top_dim)
            elif sub == 0:
                q = min(6, (1 if weave else 2) + dim + top_dim)
            else:
                q = min(6, (3 if weave else 4) + dim + top_dim)
            c.p(xx, yy, pal[q])
    for sx in range(x0 + 3, x0 + w - 2, 8):
        c.rect(sx, y0 - 1, 2, h + 1, pal[min(6, 4 + dim)])
        c.rect(sx, y0 - 1, 1, h, pal[min(6, 2 + dim)])
        c.p(sx, y0 - 1, pal[min(6, 1 + dim)])


def _shaggy_thatch_roof(c, x0, y0, w, d, pal, seed=0, taper=5, saddle=0, ridge_poles=True):
    """Thick layered golden-wheat / palm thatch pitched roof with organic scalloped bundle laps,
    feathery shaggy overhang eaves, and optional lashed ridge beam + crossed wind-spars."""
    tiers = 4 if d >= 24 else 3
    th = d / tiers
    # Per-column organic wobble so tier laps ripple like combed straw, never ruled lines.
    wob = [round((_h2(xx // 3, 3, seed + 5) - 0.5) * 2.4) for xx in range(w + 8)]
    for row in range(d):
        yy = y0 + row
        t = row / max(1, d - 1)
        if saddle:
            # Sweeping concave saddle-ridge silhouette: ridge flares wider & arches up at ends.
            inset = round((1 - t) * taper - (1 - t) * (1 - t) * saddle)
        else:
            inset = round((1 - t) * taper)
        L = x0 + inset
        R = x0 + w - inset
        for xx in range(L, R):
            u = (xx - L) / max(1, R - L - 1)
            # Concave ridge dip for sweeping saddle roofs (higher at ends, gentle dip in middle).
            if saddle:
                cu = (xx - (x0 + (w - 1) / 2)) / max(1, w / 2)
                dip = round(3.8 * (1 - cu * cu))
                if row < dip:
                    continue
            wx = wob[max(0, min(len(wob) - 1, xx - x0))]
            eff = max(0.0, row + wx * 0.65)
            tier = min(tiers - 1, int(eff // th))
            ty = eff - tier * th
            bundle = (xx + tier * 2) // 3
            bx = (xx + tier * 2) % 3
            h = _h2(bundle, tier, seed + 17)
            side_shift = -1 if u < 0.20 else (1 if u > 0.78 else 0)
            if tier > 0 and ty < 1.1:
                q = 5
            elif tier > 0 and ty < 2.2 and h < 0.62:
                q = 4
            elif tier < tiers - 1 and ty >= th - 1.1 and h < 0.55:
                q = 4
            else:
                base_q = 1 if ty < 2.2 else (2 if ty < th - 2.2 else 3)
                groove = 1 if bx == 2 else (-1 if bx == 0 and h > 0.50 else 0)
                q = base_q + groove + side_shift
            if xx >= R - 2:
                q = max(q, 5)
            elif xx <= L + 1:
                q = min(q, 2)
            c.p(xx, yy, pal[max(0, min(6, q))])
    # Feathery irregular overhanging straw eaves + dark shadowed underside wisps.
    eave_y = y0 + d
    for xx in range(x0, x0 + w):
        h = _h2(xx // 2, 9, seed + 41)
        hang = 1 if h < 0.25 else (2 if h < 0.62 else (3 if h < 0.88 else 4))
        for k in range(hang):
            col = pal[1 if (k == 0 and (xx & 1)) else (2 if k == 0 else (3 if k == 1 else 5))]
            c.p(xx, eave_y + k, col)
    rL = x0 + (taper - saddle)
    rR = x0 + w - (taper - saddle)
    if ridge_poles:
        # Bundled golden ridge-crest roll + horizontal lashed timber ridge-beam & crossed wind-spars.
        c.rect(rL + 1, y0 - 2, max(4, rR - rL - 2), 3, pal[2])
        c.rect(rL + 2, y0 - 2, max(2, rR - rL - 4), 1, pal[0])
        c.rect(rL + 1, y0 + 1, max(4, rR - rL - 2), 1, pal[5])
        c.rect(rL - 2, y0 - 1, max(6, rR - rL + 4), 2, _WATTLE_WARM[3])
        c.rect(rL - 2, y0 - 1, max(6, rR - rL + 4), 1, _WATTLE_WARM[1])
        for lx in range(rL + 4, rR - 4, 8):
            c.rect(lx, y0 - 2, 2, 4, _WATTLE_WARM[6])
            c.p(lx, y0 - 2, _WATTLE_WARM[2])
        for ex in (rL + 4, rR - 5):
            for k in range(5):
                c.p(ex - 2 + k, y0 - 4 + k, _WATTLE_WARM[1 if k < 2 else 4])
                c.p(ex + 2 - k, y0 - 4 + k, _WATTLE_WARM[2 if k < 2 else 5])
    elif saddle:
        # Sweeping concave ridge-beam following the curved saddle silhouette + twin horn finials.
        for xx in range(rL, rR):
            cu = (xx - (x0 + (w - 1) / 2)) / max(1, w / 2)
            dip = round(3.8 * (1 - cu * cu))
            ry = y0 + dip
            c.p(xx, ry - 1, _WATTLE_WARM[1])
            c.p(xx, ry, _WATTLE_WARM[3])
            c.p(xx, ry + 1, _WATTLE_WARM[6])
        for side, fx in ((-1, rL), (1, rR - 1)):
            for k in range(4):
                c.p(fx + side * k, y0 - 1 - k, _WATTLE_WARM[1 if k > 1 else 3])
                c.p(fx + side * k, y0 - k, _WATTLE_WARM[5])
    else:
        c.rect(rL, y0 - 1, max(4, rR - rL), 2, pal[1])
        c.rect(rL, y0 + 1, max(4, rR - rL), 1, pal[5])


def _woven_basket(c, cx, base_y, r=6, h=10):
    """Plump coiled golden-straw woven basket with shaded elliptical mouth."""
    pal = _SHELTER_THATCH
    c.rect(cx - r + 1, base_y, r * 2 - 2, 1, pal[6])
    for dy in range(h):
        yy = base_y - 1 - dy
        t = dy / max(1, h - 1)
        half = round(r * (0.82 + 0.18 * math.sin(t * math.pi * 0.85)))
        coil = dy % 2
        for dx in range(-half, half + 1):
            u = dx / max(1, half)
            q = 1 if u < -0.35 else (2 if u < 0.2 else (4 if u < 0.7 else 5))
            if coil == 1:
                q = min(6, q + 1)
            if (dx + dy * 2) % 3 == 0 and coil == 0:
                q = max(0, q - 1)
            c.p(cx + dx, yy, pal[q])
    top_y = base_y - h
    for dx in range(-r, r + 1):
        c.p(cx + dx, top_y, pal[0 if dx < 1 else 2])
        if abs(dx) <= r - 2:
            c.p(cx + dx, top_y + 1, pal[6 if abs(dx) < r - 3 else 4])


def _clay_jar(c, cx, base_y, r=4, h=10, band=False):
    """Turned terracotta storage jar with sunlit upper-left shoulder and optional painted band."""
    pal = CLAY_RICH
    for dy in range(h):
        yy = base_y - 1 - dy
        t = dy / max(1, h - 1)
        if t > 0.82:
            half = max(2, r - 2)
        else:
            half = max(2, round(r * (0.62 + 0.44 * math.sin(t * math.pi * 1.1))))
        for dx in range(-half, half + 1):
            u = dx / max(1, half)
            if band and 0.50 < t < 0.66:
                q = 6 if (dx + dy) % 2 else 0
            else:
                q = 0 if (u < -0.25 and 0.45 < t < 0.78) else (1 if u < -0.15 else (3 if u < 0.45 else 5))
            c.p(cx + dx, yy, pal[q])
    c.rect(cx - 2, base_y - h - 1, 5, 1, pal[1])
    c.rect(cx - 1, base_y - h, 3, 1, pal[6])


def _tied_hay_sheaf(c, cx, base_y, h=22, w=11):
    """Tall golden barley/hay sheaf tied at the waist with cord, resting on loose straw."""
    pal = _SHELTER_THATCH
    for sx in range(cx - w - 3, cx + w + 4):
        if _h2(sx, base_y, 77) > 0.28:
            c.p(sx, base_y - 1, pal[2 if sx < cx else 4])
            c.p(sx, base_y, pal[4 if sx < cx else 6])
    for dy in range(h):
        yy = base_y - 1 - dy
        t = dy / max(1, h - 1)
        if t < 0.58:
            half = round(w * (1.0 - 0.55 * (t / 0.58)))
        else:
            u2 = (t - 0.58) / 0.42
            half = round(w * (0.45 + 0.34 * math.sin(u2 * math.pi * 0.85)))
        for dx in range(-half, half + 1):
            u = dx / max(1, half)
            strand = (dx + (dy // 3)) % 2
            q = 0 if (u < -0.25 and t > 0.65) else (1 if u < -0.2 else (2 if u < 0.28 else (4 if u < 0.72 else 5)))
            if strand and q < 5:
                q += 1
            c.p(cx + dx, yy, pal[max(0, min(6, q))])
    # Sunlit grain-head wisps peeking above crown
    for dx in (-4, -1, 2, 4):
        c.p(cx + dx, base_y - h - 1, pal[0 if dx < 1 else 2])
    wy = base_y - 1 - round(h * 0.58)
    bw = round(w * 0.48)
    c.rect(cx - bw, wy, bw * 2 + 1, 2, _WATTLE_WARM[5])
    c.rect(cx - bw + 1, wy, bw, 1, _WATTLE_WARM[2])


def _quern_mill(c, cx, base_y):
    """Carved stone rotary quern / hand-mill on a low timber stand with wooden handle peg."""
    st = _FIELDSTONE_WARM
    c.rect(cx - 10, base_y - 4, 20, 4, _WATTLE_WARM[5])
    c.rect(cx - 9, base_y - 4, 18, 2, _WATTLE_WARM[3])
    c.rect(cx - 9, base_y - 4, 10, 1, _WATTLE_WARM[1])
    for dy in range(6):
        yy = base_y - 4 - dy
        for dx in range(-10, 11):
            u = dx / 10.0
            q = 1 if u < -0.35 else (2 if u < 0.25 else (4 if u < 0.72 else 5))
            c.p(cx + dx, yy, st[q])
    # Crisp shadow seam between lower bed-stone & upper runner stone
    c.rect(cx - 9, base_y - 9, 19, 1, st[6])
    for dy in range(5):
        yy = base_y - 10 - dy
        for dx in range(-9, 10):
            u = dx / 9.0
            q = 1 if u < -0.3 else (2 if u < 0.3 else (4 if u < 0.75 else 5))
            c.p(cx + dx, yy, st[q])
    for dy in range(-3, 4):
        for dx in range(-9, 10):
            if (dx / 9.0) ** 2 + (dy / 3.2) ** 2 <= 1.0:
                q = 0 if (dx < 0 and dy < 0) else (1 if dy <= 0 else 2)
                c.p(cx + dx, base_y - 15 + dy, st[q])
    for dx in (-2, -1, 0, 1, 2):
        c.p(cx + dx, base_y - 15, st[6] if abs(dx) <= 1 else st[0])
    c.p(cx, base_y - 16, st[5])
    c.rect(cx + 4, base_y - 23, 2, 8, _WATTLE_WARM[4])
    c.rect(cx + 4, base_y - 23, 1, 7, _WATTLE_WARM[1])
    c.p(cx + 4, base_y - 24, _WATTLE_WARM[0])


def shelter(style, info):
    """Open-sided regional post-and-beam work/fodder shelter (front-on Stardew style).
    Forms: thatch (fodder/hay bay), work (quernstone & grain baskets), palm (tropical),
    ramada (arid pole-and-brush), bark (woodland elm-bark drying arbor)."""
    from art.front_huts import _finish_warm
    kind = style.rsplit('-', 1)[1]
    W, L, B, H = (60, 10, 92, 38) if kind == 'bark' else (64, 8, 92, 38)
    c = C(W + 16, B + 8)
    post = _SHELTER_BARK if kind == 'bark' else (RAMPS['cedar'] if kind == 'ramada' else (RAMPS['pine'] if kind == 'palm' else _WATTLE_WARM))
    wattle_pal = _WATTLE_WARM if kind != 'palm' else RAMPS['pine']

    # Deep warm-umber open bay & sunlit trodden earth floor
    bay_y = B - H + 3
    c.rect(L + 2, bay_y, W - 4, H - 3, _INT_DEEP)
    c.rect(L + 3, B - 24, W - 6, 18, _INT_MID)
    c.rect(L + 2, B - 6, W - 4, 6, _INT_FLOOR)
    c.rect(L + 5, B - 4, W - 10, 3, _INT_FLOOR_LIT)

    # Rear & inner side screens by regional construction tradition
    if kind in ('thatch', 'work'):
        _wattle_screen(c, L + 5, B - 28, W - 10, 22, wattle_pal, seed=11 if kind == 'thatch' else 29, dim=0)
        _wattle_screen(c, L + 3, B - 22, 6, 19, wattle_pal, seed=3, dim=0)
        _wattle_screen(c, L + W - 9, B - 22, 6, 19, wattle_pal, seed=7, dim=1)
    elif kind == 'palm':
        # Woven split-bamboo matting back wall with horizontal lash-poles
        bp = RAMPS['pine']
        for yy in range(B - 26, B - 6):
            for xx in range(L + 6, L + W - 6):
                weave = ((xx // 3) + (yy // 2)) & 1
                q = 4 if (yy < B - 20) else (2 if weave else 3)
                c.p(xx, yy, bp[q])
        for yy in (B - 25, B - 16, B - 8):
            c.rect(L + 5, yy, W - 10, 2, bp[4])
            c.rect(L + 5, yy, W - 10, 1, bp[1])
    elif kind == 'ramada':
        # Low warm sunlit adobe rear wind-wall (open breeze above waist height)
        ad = RAMPS['adobe']
        c.rect(L + 4, B - 17, W - 8, 13, ad[3])
        c.rect(L + 4, B - 17, W - 8, 2, ad[1])
        c.rect(L + 4, B - 17, W - 8, 1, ad[0])
        c.rect(L + 4, B - 15, W - 8, 1, ad[4])
        c.rect(L + 4, B - 6, W - 8, 2, ad[5])
    elif kind == 'bark':
        bk = _SHELTER_BARK
        for yy in range(B - 26, B - 6, 6):
            c.rect(L + 5, yy, W - 10, 5, bk[4])
            c.rect(L + 5, yy, W - 10, 1, bk[2])
            c.rect(L + 5, yy + 5, W - 10, 1, bk[6])

    for rx in (L + 7, L + W - 10):
        c.rect(rx, bay_y, 3, H - 5, post[6])
        c.rect(rx, bay_y, 1, H - 5, post[4])

    # Interior storytelling contents (readable at 1x!)
    if kind == 'thatch':
        _tied_hay_sheaf(c, L + 22, B - 2, h=22, w=11)
        # Rustic timber fodder manger with stuffed golden hay + terracotta pot
        c.rect(L + 37, B - 14, 17, 2, _WATTLE_WARM[2])
        c.rect(L + 37, B - 12, 17, 8, _WATTLE_WARM[5])
        for xx in range(L + 38, L + 53, 3):
            c.rect(xx, B - 13, 2, 7, _SHELTER_THATCH[1 if xx % 2 else 3])
        c.rect(L + 37, B - 6, 17, 2, _WATTLE_WARM[3])
        _clay_jar(c, L + 54, B - 1, r=3, h=8)
    elif kind == 'work':
        _clay_jar(c, L + 14, B - 2, r=4, h=9)
        _quern_mill(c, L + 31, B - 2)
        _woven_basket(c, L + 49, B - 1, r=6, h=10)
    elif kind == 'palm':
        # Woven floor mat + two terracotta water jars + basket + hanging curved plantain bunch
        c.rect(L + 11, B - 5, 24, 4, _SHELTER_THATCH_ALT[3])
        c.rect(L + 12, B - 5, 22, 1, _SHELTER_THATCH_ALT[1])
        _clay_jar(c, L + 18, B - 2, r=4, h=10)
        _clay_jar(c, L + 27, B - 3, r=3, h=8)
        _woven_basket(c, L + 46, B - 2, r=6, h=10)
        # Recognizable hanging green-gold banana/plantain cluster from hooked stem
        c.rect(L + 47, bay_y + 1, 2, 4, post[5])
        pl = RAMPS['palm']
        for bi, (bx, by, bh) in enumerate(((43, 5, 8), (46, 4, 9), (49, 5, 8), (52, 6, 6))):
            c.rect(L + bx, bay_y + by, 2, bh, pl[2 if bi < 2 else 3])
            c.p(L + bx, bay_y + by, pl[0])
            c.p(L + bx + 1, bay_y + by + bh - 1, pl[5])
    elif kind == 'ramada':
        # Carved basalt saddle metate with cylindrical mano + painted ollas + woven basket
        st = _FIELDSTONE_WARM
        c.rect(L + 12, B - 8, 13, 6, st[4])
        c.rect(L + 13, B - 8, 11, 2, st[1])
        c.rect(L + 15, B - 10, 7, 2, st[0])
        _clay_jar(c, L + 33, B - 2, r=5, h=11, band=True)
        _clay_jar(c, L + 43, B - 3, r=4, h=9, band=True)
        _woven_basket(c, L + 52, B - 1, r=5, h=7)
    elif kind == 'bark':
        # Tapered braided golden & flint-corn ears hanging from peeled rafters + splint baskets
        for i, mx in enumerate((L + 14, L + 22, L + 30, L + 38, L + 46)):
            c.rect(mx, bay_y + 1, 1, 3, _SHELTER_THATCH_ALT[3])
            # Pale peeled-back husk flare + tapered cob
            c.rect(mx - 2, bay_y + 4, 5, 2, _SHELTER_THATCH[0])
            cob = CLAY_RICH if i == 2 else _SHELTER_THATCH
            c.rect(mx - 1, bay_y + 6, 3, 6, cob[1 if i % 2 else 2])
            c.p(mx - 1, bay_y + 6, cob[0])
            c.p(mx, bay_y + 12, cob[4])
        _woven_basket(c, L + 19, B - 2, r=6, h=11)
        _woven_basket(c, L + 41, B - 2, r=5, h=9)

    # Front structural corner posts + anchored diagonal knee braces + notched eaves beam
    for px in (L + 1, L + W - 5):
        _round_post(c, px, B - H, 4, H, post)
    if kind in ('thatch', 'work'):
        for k in range(6):
            c.rect(L + 4 + k, B - H + 8 - k, 2, 2, post[4])
            c.p(L + 4 + k, B - H + 8 - k, post[1])
            c.rect(L + W - 6 - k, B - H + 8 - k, 2, 2, post[5])
            c.p(L + W - 6 - k, B - H + 8 - k, post[3])
    c.rect(L - 1, B - H - 1, W + 2, 4, post[4])
    c.rect(L - 1, B - H - 1, W + 2, 1, post[1])
    c.rect(L - 1, B - H + 2, W + 2, 1, post[6])
    if kind == 'palm':
        for lx in (L + 1, L + W - 5):
            c.rect(lx, B - H - 1, 4, 4, _SHELTER_THATCH[2])
            c.rect(lx + 1, B - H, 2, 2, _SHELTER_THATCH[5])

    # Warm shaded interior under eaves (k0=0.64 keeps warm umber above pure-black threshold)
    cast(c, L + 3, B - H + 3, W - 6, 6, k0=0.64)

    if kind == 'ramada':
        # Sculptural thin flat-pitched brush & pole ramada deck with clear projecting cedar vigas
        d = 14
        ry = B - H - d
        # Sunlit cedar viga beams protruding cleanly along eaves
        for vx in range(L + 1, L + W, 7):
            c.rect(vx, B - H - 1, 3, 4, post[3])
            c.p(vx, B - H - 1, post[0])
            c.p(vx + 2, B - H + 2, post[6])
        # Horizontal bundled ocotillo/reed layers (broad calm strata, not noisy speckles)
        for row in range(d):
            yy = ry + row
            t = row / max(1, d - 1)
            inset = 2 if row == 0 else (1 if row == 1 else 0)
            L0, R0 = L - 5 + inset, L + W + 5 - inset
            for xx in range(L0, R0):
                u = (xx - L0) / max(1, R0 - L0 - 1)
                band = (row // 3)
                sub = row % 3
                h = _h2((xx + band * 3) // 4, band, 91)
                if row == 0:
                    q = 0 if u < 0.65 else 1
                elif row >= d - 2:
                    q = 5 if row == d - 1 else 4
                elif sub == 2:
                    q = 4
                else:
                    q = (1 if t < 0.35 else 2) + (1 if h > 0.6 else 0) + (1 if u > 0.8 else 0)
                c.p(xx, yy, _SHELTER_THATCH_ALT[max(0, min(6, q))])
        # Shaggy irregular overhanging twigs along bottom eave
        for xx in range(L - 5, L + W + 5):
            h = _h2(xx, 5, 93)
            if h > 0.45:
                c.p(xx, B - H, _SHELTER_THATCH_ALT[3 if h > 0.72 else 5])
            if h > 0.76:
                c.p(xx, B - H + 1, _SHELTER_THATCH_ALT[5])
    elif kind == 'bark':
        # Curved arched barrel-vaulted elm-bark roof with rounded gable shoulders & weight poles
        d = 23
        ry = B - H - d
        bk = _SHELTER_BARK
        for row in range(d):
            yy = ry + row
            t = row / max(1, d - 1)
            # True convex barrel arch silhouette tapering gracefully over the top!
            arch = math.sqrt(max(0.0, 1.0 - (1.0 - t) ** 2.2))
            inset = round((1.0 - arch) * 11)
            L0, R0 = L - 5 + inset, L + W + 5 - inset
            for xx in range(L0, R0):
                u = (xx - L0) / max(1, R0 - L0 - 1)
                sx = (xx - L0) % 9
                band_q = 0 if t < 0.16 else (1 if t < 0.38 else (2 if t < 0.68 else (3 if t < 0.88 else 5)))
                if sx == 0:
                    q = max(0, band_q - 1)
                elif sx == 8:
                    q = min(6, band_q + 2)
                else:
                    q = band_q + (1 if u > 0.76 else 0)
                c.p(xx, yy, bk[max(0, min(6, q))])
        for py, p_in in ((ry + 5, 4), (ry + 12, 1), (ry + 19, 0)):
            c.rect(L - 4 + p_in, py, W + 8 - p_in * 2, 2, _WATTLE_WARM[3])
            c.rect(L - 4 + p_in, py, W + 8 - p_in * 2, 1, _WATTLE_WARM[1])
            c.rect(L - 4 + p_in, py + 2, W + 8 - p_in * 2, 1, bk[6])
    elif kind == 'palm':
        _shaggy_thatch_roof(c, L - 8, B - H - 25, W + 16, 25, RAMPS['palm'], seed=51, taper=5, saddle=3, ridge_poles=False)
    else:
        tpal = _SHELTER_THATCH if kind == 'thatch' else _SHELTER_THATCH_ALT
        _shaggy_thatch_roof(c, L - 8, B - H - 27, W + 16, 27, tpal, seed=19 if kind == 'thatch' else 43, taper=5, ridge_poles=True)

    _finish_warm(c)
    info.update(x0=L, W=W, base=B, door_x=L + W // 2, door_h=34, door_width=24, door_leaf=False)
    consolidate(c, rare=8)
    return c.im


def granary(style, info):
    """Era & region-authentic raised granary / harvest storehouse (front-on Stardew style).
    Forms: staddle (medieval European staddle-stone timber), clay (African raised gotera/banco),
    stilt (SE/East Asian & Mesoamerican rat-guard stilt barn), qullqa (Andean battered drystone),
    kura (East Asian whitewashed plaster & tiled storehouse)."""
    from art import front_materials as m
    from art.front_huts import _finish_warm
    kind = style.rsplit('-', 1)[1]

    if kind == 'qullqa':
        W, L, B, H = 60, 10, 96, 40
    elif kind == 'clay':
        W, L, B, H = 56, 10, 96, 38
    else:
        W, L, B, H = 52, 10, 96, 40
    c = C(W + 24, B + 8)
    dx = L + W // 2

    if kind == 'staddle':
        # 3 mushroom-shaped limestone staddle stones with genuine open air between outer stems!
        st = RAMPS['limestone']
        floor_y = B - 13
        # Subtle recessed shadow beam only right underneath the floor joists (air visible below!)
        c.rect(L + 8, floor_y + 1, W - 16, 4, _INT_DEEP)
        for sx in (L + 8, L + W // 2, L + W - 9):
            c.rect(sx - 4, B - 3, 9, 3, st[4])
            c.rect(sx - 3, B - 3, 7, 1, st[2])
            c.rect(sx - 2, B - 9, 5, 6, st[3])
            c.rect(sx - 2, B - 9, 2, 6, st[1])
            c.rect(sx - 5, floor_y + 1, 11, 3, st[2])
            c.rect(sx - 4, floor_y + 1, 8, 1, st[0])
            c.rect(sx - 5, floor_y + 4, 11, 1, st[5])
        chest_h = 27
        chest_y = floor_y - chest_h
        m.boards(c, L, chest_y, W, chest_h, WOOD_WARM, board=5)
        c.rect(L - 1, floor_y - 2, W + 2, 3, OAK[4])
        c.rect(L - 1, floor_y - 2, W + 2, 1, OAK[1])
        for px in (L, L + W - 3):
            c.rect(px, chest_y, 3, chest_h, OAK[4])
            c.rect(px, chest_y, 1, chest_h, OAK[2])
        ddx = L + 22
        bevel(c, ddx - 8, chest_y + 4, 16, chest_h - 6, OAK, 3)
        c.rect(ddx - 6, chest_y + 6, 12, chest_h - 8, WOOD_WARM[4])
        for xx in range(ddx - 5, ddx + 6, 3):
            c.rect(xx, chest_y + 6, 2, chest_h - 8, WOOD_WARM[3])
            c.rect(xx, chest_y + 6, 1, chest_h - 8, WOOD_WARM[2])
        for hy in (chest_y + 9, chest_y + 19):
            c.rect(ddx - 6, hy, 5, 2, IRON[4])
            c.p(ddx - 5, hy, IRON[1])
        c.rect(ddx + 3, chest_y + 14, 2, 3, IRON[3])
        c.p(ddx + 3, chest_y + 14, IRON[1])
        for rung in range(4):
            ry = B - 2 - rung * 3
            lx = ddx - 4 + rung
            c.rect(lx, ry, 9, 1, OAK[2])
            c.rect(lx, ry + 1, 9, 1, OAK[5])
        for side_off in (0, 8):
            for k in range(13):
                c.p(ddx - 4 + side_off + k // 4, B - k, OAK[3 if side_off == 0 else 5])
        _louver_window(c, L + W - 16, chest_y + 7, 11, 9, OAK)
        _outbuilding_roof(c, L - 6, chest_y - 24, W + 12, 24, 'timber', SHINGLE_RICH)
        cast(c, L, chest_y, W, 4, k0=0.58)
        dx = ddx

    elif kind == 'clay':
        # Sub-Saharan African raised earthen cylinder granary (Ethiopian gotera / banco)
        cx = L + W // 2
        R = 20
        foot_y = B - 11
        for sx in (cx - 14, cx - 5, cx + 5, cx + 14):
            c.rect(sx - 1, foot_y, 3, 11, _WATTLE_WARM[5 if sx > cx else 4])
            c.rect(sx - 1, foot_y, 1, 11, _WATTLE_WARM[2 if sx < cx else 3])
        c.rect(cx - 16, foot_y - 1, 32, 3, _WATTLE_WARM[4])
        c.rect(cx - 16, foot_y - 1, 32, 1, _WATTLE_WARM[1])
        body_h = 27
        for z in range(body_h):
            t = z / max(1, body_h - 1)
            rr = R * (0.90 + 0.12 * math.sin(t * math.pi * 0.85))
            for xx in range(int(cx - rr) - 1, int(cx + rr) + 2):
                dx0 = xx + 0.5 - cx
                if abs(dx0) > rr:
                    continue
                u = dx0 / max(1.0, rr)
                sy = round(foot_y - z + 0.22 * math.sqrt(max(0.0, rr * rr - dx0 * dx0)))
                q = 1 if u < -0.35 else (2 if u < 0.08 else (3 if u < 0.45 else (4 if u < 0.78 else 5)))
                if z < 3:
                    q = min(6, q + 1)
                elif _h2(xx // 3, z // 3, 73) > 0.78:
                    q = max(0, q - 1)
                c.p(xx, sy, _CLAY_WARM[q])
        # Raised timber-framed grain hatch + leaning notched wooden ladder
        hy = foot_y - 17
        c.rect(cx - 5, hy, 11, 10, _WATTLE_WARM[5])
        c.rect(cx - 4, hy + 1, 9, 8, _WATTLE_WARM[3])
        c.rect(cx - 4, hy + 1, 9, 1, _WATTLE_WARM[1])
        c.rect(cx - 3, hy + 2, 7, 6, _INT_MID)
        c.rect(cx - 3, hy + 3, 7, 4, _WATTLE_WARM[4])
        c.p(cx + 1, hy + 5, _WATTLE_WARM[1])
        # Short leaning notched pole ladder up to hatch sill
        for k in range(15):
            lx = cx - 8 + k // 3
            ly = B - k
            c.rect(lx, ly, 4, 1, _WATTLE_WARM[2 if k % 3 else 5])
            c.p(lx, ly, _WATTLE_WARM[0])
        # Deep overhanging bundled golden-grass conical thatch cap
        roof_base = foot_y - body_h + 4
        cone_h = 29
        RR = 27
        tpal = _SHELTER_THATCH
        for z in range(cone_h + 1):
            t = z / max(1, cone_h)
            rr = RR * ((1 - t) ** 0.86)
            if rr < 0.8:
                continue
            for xx in range(int(cx - rr) - 1, int(cx + rr) + 2):
                dx0 = xx + 0.5 - cx
                if abs(dx0) > rr:
                    continue
                u = dx0 / max(1.0, rr)
                sy = round(roof_base - z + 0.24 * math.sqrt(max(0.0, rr * rr - dx0 * dx0)))
                phi = math.asin(max(-1.0, min(1.0, u)))
                rib = int((phi + 1.6) * 11) % 3 == 0
                wob = (_h2(int((phi + 2) * 8), 2, 88) - 0.5) * 0.14
                tf = ((t + wob) * 3.5)
                tier = int(tf)
                tier_f = tf % 1
                base_q = 1 if u < -0.32 else (2 if u < 0.10 else (3 if u < 0.48 else (4 if u < 0.78 else 5)))
                if tier_f < 0.16 and tier > 0:
                    q = min(6, base_q + 2)
                else:
                    q = base_q + (1 if rib else 0)
                c.p(xx, sy, tpal[max(0, min(6, q))])
        apex = roof_base - cone_h
        c.rect(cx - 3, apex - 4, 7, 4, tpal[2])
        c.rect(cx - 2, apex - 4, 3, 3, tpal[0])
        c.rect(cx - 3, apex - 1, 7, 1, _WATTLE_WARM[5])
        dx = cx

    elif kind == 'stilt':
        # Raised stilt rice/millet barn (lumbung / takakura) with rat-guard discs & true sweeping saddle roof
        floor_y = B - 16
        for sx in (L + 7, L + 16, L + W - 18, L + W - 9):
            _round_post(c, sx, floor_y + 1, 3, 15, _WATTLE_WARM)
            # Sculpted round wooden rat-guard disc right below floor joists
            c.rect(sx - 4, floor_y + 3, 11, 2, WOOD_WARM[3])
            c.rect(sx - 3, floor_y + 2, 9, 1, WOOD_WARM[1])
            c.rect(sx - 3, floor_y + 5, 9, 1, _WATTLE_WARM[6])
        c.rect(L + 3, floor_y - 2, W - 6, 3, _WATTLE_WARM[4])
        c.rect(L + 3, floor_y - 2, W - 6, 1, _WATTLE_WARM[1])
        c.rect(L + 4, floor_y + 1, W - 8, 1, _WATTLE_WARM[6])
        bin_h = 22
        bin_y = floor_y - bin_h
        for row in range(bin_h):
            yy = bin_y + row
            inset = round((row / max(1, bin_h - 1)) * 4)
            L0, R0 = L + 1 + inset, L + W - 1 - inset
            for xx in range(L0, R0):
                weave = ((xx // 3) + (row // 2)) & 1
                q = 2 if (xx < L0 + 6 and weave) else (3 if weave else 4)
                if xx >= R0 - 3:
                    q = 5
                c.p(xx, yy, RAMPS['pine'][q])
        c.rect(L + 4, bin_y, 2, bin_h, _WATTLE_WARM[4])
        c.rect(L + W - 6, bin_y, 2, bin_h, _WATTLE_WARM[5])
        bevel(c, dx - 6, bin_y + 5, 12, 13, OAK, 3)
        c.rect(dx - 4, bin_y + 7, 8, 9, WOOD_WARM[4])
        c.rect(dx - 3, bin_y + 7, 3, 9, WOOD_WARM[2])
        for k in range(18):
            lx = dx - 2 + (k // 4)
            ly = B - k
            c.rect(lx, ly, 4, 1, _WATTLE_WARM[3 if k % 3 else 5])
            c.p(lx, ly, _WATTLE_WARM[1])
        _shaggy_thatch_roof(c, L - 7, bin_y - 25, W + 14, 25, _SHELTER_THATCH_ALT, seed=71, taper=6, saddle=5, ridge_poles=False)
        cast(c, L + 2, bin_y, W - 4, 4, k0=0.60)

    elif kind == 'qullqa':
        # Inca / Andean battered warm drystone qullqa storehouse with trapezoidal doorway & ichu thatch
        st = _FIELDSTONE_WARM
        wall_y = B - H
        for row in range(H):
            yy = wall_y + row
            t = 1.0 - row / max(1, H - 1)
            inset = round(t * 4)
            L0, R0 = L + inset, L + W - inset
            course = row // 5
            cy = row % 5
            for xx in range(L0, R0):
                off = (course * 5) % 9
                blk = (xx + off) // 9
                bx = (xx + off) % 9
                h = _h2(blk, course, 103)
                tone = 2 if h > 0.65 else (3 if h > 0.25 else 4)
                if xx < L0 + 5:
                    tone = max(1, tone - 1)
                elif xx > R0 - 5:
                    tone = min(5, tone + 1)
                if cy == 4 or (bx == 8 and (course + blk) % 2):
                    q = min(6, tone + 2)
                elif cy == 0:
                    q = max(0, tone - 1)
                else:
                    q = tone
                c.p(xx, yy, st[q])
        dh = 28
        for row in range(dh):
            yy = B - dh + row
            t = row / max(1, dh - 1)
            half = round(6 + t * 2.5)
            c.rect(dx - half, yy, half * 2, 1, _INT_DEEP)
            c.rect(dx - half - 2, yy, 2, 1, st[1])
            c.rect(dx + half, yy, 2, 1, st[4])
        c.rect(dx - 10, B - dh - 4, 20, 4, st[2])
        c.rect(dx - 10, B - dh - 4, 20, 1, st[0])
        c.rect(dx - 10, B - dh, 20, 1, st[6])
        c.rect(dx - 5, B - 9, 5, 8, _SHELTER_THATCH_ALT[3])
        c.rect(dx - 5, B - 9, 4, 2, _SHELTER_THATCH_ALT[1])
        c.rect(dx + 1, B - 7, 5, 6, _SHELTER_THATCH_ALT[4])
        c.rect(dx + 1, B - 7, 4, 2, _SHELTER_THATCH_ALT[2])
        for vx in (L + 11, L + W - 15):
            c.rect(vx, wall_y + 10, 4, 8, _INT_DEEP)
            c.rect(vx - 1, wall_y + 9, 6, 1, st[1])
            c.rect(vx - 1, wall_y + 18, 6, 1, st[5])
        # Stone roof-lashing tie-pegs just under the eaves
        for px in (L + 6, L + W - 8):
            c.rect(px, wall_y + 4, 3, 2, st[1])
            c.rect(px, wall_y + 6, 3, 1, st[6])
        _shaggy_thatch_roof(c, L - 3, wall_y - 24, W + 6, 25, _SHELTER_THATCH, seed=107, taper=5, ridge_poles=True)
        cast(c, L + 3, wall_y, W - 6, 5, k0=0.60)

    elif kind == 'kura':
        # East Asian whitewashed plaster & dark cedar storehouse (kura / cang)
        wall_y = B - H
        st = RAMPS['granite']
        c.rect(L - 1, B - 5, W + 2, 5, st[4])
        c.rect(L - 1, B - 5, W + 2, 1, st[1])
        for sx in range(L + 8, L + W - 4, 10):
            c.rect(sx, B - 5, 1, 5, st[6])
        m.whitewash(c, L, wall_y, W, H - 17, RAMPS['whitewash'])
        m.boards(c, L, B - 17, W, 12, RAMPS['cedar'], board=4)
        c.rect(L, B - 18, W, 2, OAK[5])
        c.rect(L, B - 18, W, 1, OAK[2])
        dh = 28
        c.rect(dx - 11, B - dh - 3, 22, dh + 1, RAMPS['whitewash'][3])
        c.rect(dx - 11, B - dh - 3, 22, 2, RAMPS['whitewash'][1])
        c.rect(dx - 9, B - dh - 1, 18, dh - 1, OAK[5])
        c.rect(dx - 8, B - dh, 7, dh - 2, OAK[4])
        c.rect(dx + 1, B - dh, 7, dh - 2, OAK[4])
        c.rect(dx - 8, B - dh, 2, dh - 2, OAK[3])
        c.rect(dx, B - dh, 1, dh - 2, IRON[7])
        for by in (B - dh + 5, B - 11):
            c.rect(dx - 8, by, 16, 2, IRON[5])
            c.rect(dx - 8, by, 16, 1, IRON[2])
        c.rect(dx - 2, B - 16, 5, 4, IRON[3])
        # Low dressed granite threshold step beneath double door
        c.rect(dx - 10, B - 2, 20, 2, st[2])
        c.rect(dx - 10, B - 2, 20, 1, st[0])
        c.rect(L + W - 14, wall_y + 6, 9, 7, OAK[6])
        c.rect(L + W - 15, wall_y + 5, 11, 1, RAMPS['whitewash'][1])
        for bx in (L + W - 12, L + W - 9):
            c.rect(bx, wall_y + 6, 1, 7, RAMPS['whitewash'][3])
        # Crisp dark timber eave beam under curved kawara roof
        c.rect(L - 2, wall_y - 1, W + 4, 2, OAK[6])
        _outbuilding_roof(c, L - 6, wall_y - 25, W + 12, 25, 'east', RAMPS['kawara'], ridge=RAMPS['whitewash'], curved=True)
        cast(c, L, wall_y, W, 5, k0=0.58)

    _finish_warm(c) if kind in ('clay', 'stilt', 'qullqa') else finish(c)
    info.update(x0=L, W=W, base=B, door_x=dx, door_h=30, door_width=18, door_leaf=kind in ('staddle', 'kura'))
    consolidate(c, rare=6)
    return c.im


def europe_service(v, W=104, info=None):
    """European neighbourhood service buildings (storehouse with projecting hoist
    lucarne, half-timbered craft workshop with pent awning & chimney pots,
    arched timber market pavilion, and stone-and-timber guild hall with stained
    glass & bell spirelet) drawn with Stardew / Haunted Chocolatier craft."""
    from art import front_materials as m
    W = max(92, W)
    L = 12
    wall_h = 54 if v == 3 else 48
    d = 36 if v == 3 else 32
    crown_h = 26 if v == 3 else (14 if v == 1 else 8)
    B = wall_h + d + crown_h + 12
    c = C(W + L * 2, B + 8)
    stone = RAMPS['granite']
    lime = RAMPS['limestone']
    slate = RAMPS['slate']
    warm_glow = ramp(76, 0.14, lift=0.06)
    glass_blue = ramp(222, 0.12, lift=-0.04)
    cloth_red = ramp(20, 0.14, lift=-0.08)
    cx = L + W // 2

    if v == 0:
        # Timber storehouse: stone footing, diagonal X-braced timber walls,
        # double iron-bound warehouse doors, and a projecting gabled hoist lucarne!
        m.boards(c, L, B - wall_h, W, wall_h, WOOD_WARM, board=6)
        _outbuilding_plinth(c, L, B, W, 'timber', WOOD_WARM)
        # Corner posts + upper wall plate + diagonal timber corner braces.
        for px in (L, L + W - 4):
            c.rect(px, B - wall_h, 4, wall_h, OAK[5]); c.rect(px, B - wall_h, 1, wall_h, OAK[2])
        c.rect(L, B - wall_h, W, 3, OAK[5]); c.rect(L, B - wall_h, W, 1, OAK[2])
        for k in range(10):
            c.rect(L + 4 + k, B - wall_h + 12 - k, 2, 2, OAK[4])
            c.rect(L + W - 6 - k, B - wall_h + 12 - k, 2, 2, OAK[4])
        _outbuilding_roof(c, L - 7, B - wall_h - d, W + 14, d, 'timber', SHINGLE_RICH)
        cast(c, L, B - wall_h, W, 6, k0=0.55)
        # Projecting gabled hoist lucarne (dormer) emerging from the roof with pulley!
        lw, lh = 26, 22
        lx0, ly0 = cx - lw // 2, B - wall_h - lh + 2
        c.rect(lx0, ly0, lw, lh, WOOD_WARM[3])
        c.rect(lx0, ly0, 2, lh, OAK[4]); c.rect(lx0 + lw - 2, ly0, 2, lh, OAK[5])
        # Dark arched loft hatch inside lucarne.
        c.rect(cx - 7, ly0 + 5, 14, 15, OAK[7])
        c.rect(cx - 6, ly0 + 6, 12, 13, (42, 30, 34, 255))
        # Gabled lucarne roof + projecting oak hoist beam + iron pulley & rope!
        for dy in range(12):
            sp = max(2, round((dy + 2) * (lw // 2 + 4) / 12))
            c.rect(cx - sp, ly0 - 11 + dy, sp * 2, 1, SHINGLE_RICH[2 if dy < 5 else 3])
            c.p(cx - sp, ly0 - 11 + dy, SHINGLE_RICH[1]); c.p(cx + sp - 1, ly0 - 11 + dy, SHINGLE_RICH[6])
        c.rect(cx - 2, ly0 - 4, 4, 8, OAK[4]); c.rect(cx - 2, ly0 - 4, 4, 1, OAK[1])
        c.rect(cx - 1, ly0 + 4, 2, 4, IRON[3]); c.p(cx, ly0 + 5, IRON[1])
        c.rect(cx, ly0 + 8, 1, 10, THATCH_WARM[2])  # hanging hoist rope
        # Wide double iron-bound warehouse doors on a worn stone step.
        dw, dh = 30, 38
        bevel(c, cx - dw // 2 - 3, B - dh - 3, dw + 6, dh + 3, OAK, 3)
        for xx in range(cx - dw // 2, cx + dw // 2, 4):
            c.rect(xx, B - dh, 4, dh - 1, OAK[3]); c.rect(xx, B - dh, 1, dh - 1, OAK[2])
        c.rect(cx - 1, B - dh, 2, dh - 1, OAK[6])
        for yy in (B - 30, B - 10):
            c.rect(cx - dw // 2, yy, 8, 2, IRON[4]); c.p(cx - dw // 2 + 1, yy, IRON[1])
            c.rect(cx + dw // 2 - 8, yy, 8, 2, IRON[4]); c.p(cx + dw // 2 - 2, yy, IRON[1])
        c.rect(cx - dw // 2 - 4, B - 2, dw + 8, 3, stone[2]); c.rect(cx - dw // 2 - 4, B, dw + 8, 1, stone[5])
        # Flanking louvered vents.
        for vx in (L + 8, L + W - 20):
            _louver_window(c, vx, B - 30, 12, 11, OAK)
        door_x, door_h = cx, dh

    elif v == 1:
        # Half-timbered craft workshop: warm cream plaster + brick plinth + diagonal
        # oak framing, tiled pent-roof awning over a warm-lit open workbench bay,
        # and a corbelled brick chimney with twin clay chimney pots!
        m.render(c, L, B - wall_h, W, wall_h, RAMPS['render'])
        _outbuilding_plinth(c, L, B, W, 'brick', RAMPS['brick'])
        # Rich half-timbering: vertical posts, mid-rail, diagonal corner braces.
        for px in (L, L + 34, L + W - 4):
            c.rect(px, B - wall_h, 4, wall_h, OAK[5]); c.rect(px, B - wall_h, 1, wall_h, OAK[2])
        c.rect(L, B - wall_h + 1, W, 3, OAK[5]); c.rect(L, B - 22, 34, 2, OAK[4])
        for k in range(8):
            c.rect(L + 4 + k, B - wall_h + 10 - k, 2, 2, OAK[4])
            c.rect(L + W - 6 - k, B - wall_h + 10 - k, 2, 2, OAK[4])
        _outbuilding_roof(c, L - 7, B - wall_h - d, W + 14, d, 'brick', CLAY_RICH)
        # Corbelled brick chimney stack + twin terracotta chimney pots!
        chx, chy = L + W - 20, B - wall_h - d - 12
        c.rect(chx, chy, 12, 18, RAMPS['brick'][3]); c.rect(chx, chy, 2, 18, RAMPS['brick'][1])
        c.rect(chx + 10, chy, 2, 18, RAMPS['brick'][5])
        c.rect(chx - 1, chy - 2, 14, 3, RAMPS['brick-dark'][3]); c.rect(chx - 1, chy - 2, 14, 1, RAMPS['brick'][1])
        for potx in (chx + 2, chx + 7):
            c.rect(potx, chy - 6, 3, 4, CLAY_RICH[3]); c.rect(potx, chy - 6, 1, 4, CLAY_RICH[1])
            c.rect(potx - 1, chy - 7, 5, 1, CLAY_RICH[2])
        cast(c, L, B - wall_h, W, 6, k0=0.55)
        # Painted green Dutch workshop door on the left bay.
        dx, dh = L + 18, 38
        bevel(c, dx - 11, B - dh - 3, 22, dh + 3, OAK, 3)
        for xx in range(dx - 9, dx + 9, 4):
            c.rect(xx, B - dh, 4, dh - 1, DOOR_GREEN[3]); c.rect(xx, B - dh, 1, dh - 1, DOOR_GREEN[1])
        c.rect(dx - 9, B - 20, 18, 2, DOOR_GREEN[5])
        for yy in (B - 30, B - 10):
            c.rect(dx - 9, yy, 6, 2, IRON[4]); c.p(dx - 8, yy, IRON[1])
        # Open craft work-bay with warm hearth/lamp glow, workbench & hanging tools + pent awning!
        wx, wy, ww, wh = L + 40, B - 33, W - 48, 22
        c.rect(wx - 2, wy - 2, ww + 4, wh + 4, OAK[5])
        c.rect(wx, wy, ww, wh, (48, 34, 38, 255))
        # Warm glowing lamp/forge bounce inside workshop + timber workbench + hanging tools.
        c.rect(wx + 4, wy + 3, ww - 8, 9, (92, 62, 48, 255))
        c.rect(wx + ww // 2 - 4, wy + 4, 8, 5, warm_glow[1])
        for tx in range(wx + 5, wx + ww - 5, 7):
            c.rect(tx, wy + 3, 2, 7, IRON[2])  # hanging tools on rack
        c.rect(wx + 2, wy + wh - 6, ww - 4, 4, WOOD_WARM[2]); c.rect(wx + 2, wy + wh - 6, ww - 4, 1, WOOD_WARM[0])
        c.rect(wx - 3, wy + wh + 1, ww + 6, 3, OAK[2])
        # Small striped cloth / tiled pent awning over the workshop counter!
        for dy in range(6):
            for xx in range(wx - 3, wx + ww + 3):
                stripe = ((xx - wx) // 4) % 2 == 0
                col = cloth_red[2 if dy < 3 else 4] if stripe else RAMPS['render'][1 if dy < 3 else 3]
                c.p(xx, wy - 7 + dy, col)
        c.rect(wx - 3, wy - 1, ww + 6, 1, OAK[6])
        door_x, door_h = dx, dh

    elif v == 2:
        # Medieval Butter Cross / Open Timber Market Hall: stepped stone plinth,
        # curved oak timber arches between stout chamfered posts, warm sunlit
        # ceiling rafters, trestle market tables, and slate roof with carved finial!
        # Stepped stone market plinth (2 clean steps).
        c.rect(L - 2, B - 3, W + 4, 3, stone[4]); c.rect(L - 2, B - 3, W + 4, 1, stone[1])
        c.rect(L + 1, B - 6, W - 2, 3, stone[3]); c.rect(L + 1, B - 6, W - 2, 1, stone[0])
        # Deep shaded interior + warm wooden ceiling rafters visible overhead.
        c.rect(L + 4, B - wall_h, W - 8, wall_h - 6, (54, 42, 48, 255))
        for rx in range(L + 8, L + W - 8, 8):
            c.rect(rx, B - wall_h + 2, 2, 7, OAK[4])
        # Warm oak market trestle stalls (two clean bays).
        for sx in (L + 12, cx + 4):
            sw = W // 2 - 16
            c.rect(sx, B - 17, sw, 3, WOOD_WARM[2]); c.rect(sx, B - 17, sw, 1, WOOD_WARM[0])
            c.rect(sx + 1, B - 14, sw - 2, 2, OAK[5])
            c.rect(sx + 2, B - 12, 3, 6, OAK[4]); c.rect(sx + sw - 5, B - 12, 3, 6, OAK[4])
        # 4 chamfered oak posts on stone bases + curved timber arch spandrels!
        posts = (L + 4, L + W // 3, L + 2 * W // 3, L + W - 8)
        for idx, px in enumerate(posts):
            c.rect(px - 1, B - 10, 6, 4, stone[2])
            c.rect(px, B - wall_h, 4, wall_h - 10, OAK[4]); c.rect(px, B - wall_h, 1, wall_h - 10, OAK[1])
            if idx < len(posts) - 1:
                nx = posts[idx + 1]
                span = nx - (px + 4)
                # Curved timber arch between posts!
                for dx in range(span):
                    u = abs((dx - span / 2) / max(1, span / 2))
                    ah = round(9 * u * u) + 2
                    c.rect(px + 4 + dx, B - wall_h, 1, ah, OAK[4])
                    c.p(px + 4 + dx, B - wall_h + ah, OAK[2])
        _outbuilding_roof(c, L - 7, B - wall_h - d, W + 14, d, 'stone', slate)
        # Carved wooden ridge finials at both ends of the market hall roof.
        taper = max(5, round(d * 0.22))
        for fx in (L - 7 + taper + 1, L + W + 7 - taper - 2):
            c.rect(fx, B - wall_h - d - 8, 2, 5, OAK[3]); c.p(fx, B - wall_h - d - 9, THATCH_WARM[1])
        cast(c, L, B - wall_h, W, 6, k0=0.55)
        door_x, door_h = cx, 38

    else:
        # Stone Guild / Parish Hall: dressed limestone ashlar, corner buttresses,
        # deeply recessed pointed Gothic portal with carved timber hood, stained-glass
        # lancet windows, slate roof, and a charming timber bell-spirelet with weathervane!
        m.ashlar(c, L, B - wall_h, W, wall_h, lime, 8, 16)
        _outbuilding_plinth(c, L, B, W, 'med', lime)
        # Stepped corner stone buttresses.
        for bx in (L - 2, L + W - 4):
            c.rect(bx, B - wall_h + 10, 6, wall_h - 10, lime[3])
            c.rect(bx, B - wall_h + 10, 2, wall_h - 10, lime[1])
            c.rect(bx, B - wall_h + 8, 6, 3, lime[0])
            c.rect(bx - 1 if bx < cx else bx, B - 16, 7, 16, lime[3])
            c.rect(bx - 1 if bx < cx else bx, B - 16, 7, 2, lime[0])
        _outbuilding_roof(c, L - 7, B - wall_h - d, W + 14, d, 'stone', slate)
        cast(c, L, B - wall_h, W, 6, k0=0.55)
        # Charming timber bell-turret + steep pointed spirelet + gilt weathervane!
        by = B - wall_h - d - 3
        c.rect(cx - 9, by - 13, 18, 13, OAK[4]); c.rect(cx - 9, by - 13, 2, 13, OAK[2])
        c.rect(cx - 6, by - 10, 12, 8, (36, 26, 34, 255))
        # Bronze bell hanging inside the belfry.
        c.rect(cx - 3, by - 8, 6, 4, THATCH_WARM[2]); c.rect(cx - 2, by - 9, 4, 2, THATCH_WARM[0])
        # Pointed slate spirelet.
        for dy in range(13):
            sp = max(1, round((13 - dy) * 11 / 13))
            c.rect(cx - sp, by - 13 - dy, sp * 2, 1, slate[2 if dy > 6 else 3])
            c.p(cx - sp, by - 13 - dy, slate[1])
        # Gilt finial & weathervane.
        c.rect(cx, by - 29, 1, 5, THATCH_WARM[0]); c.rect(cx - 2, by - 28, 5, 1, THATCH_WARM[1])
        # Pointed arched oak guild portal with carved stone hood & worn steps.
        dh = 40
        for dy in range(dh):
            hw = 10 if dy > 9 else max(3, round(3 + dy * 7 / 9))
            c.rect(cx - hw - 2, B - dh + dy, (hw + 2) * 2, 1, lime[4])
            c.p(cx - hw - 2, B - dh + dy, lime[0])
            c.rect(cx - hw, B - dh + dy, hw * 2, 1, OAK[3 if (dy % 2 == 0) else 4])
        for xx in range(cx - 8, cx + 9, 4):
            c.rect(xx, B - dh + 10, 1, dh - 12, OAK[2])
        c.rect(cx - 12, B - 2, 24, 3, stone[2])
        # Flanking pointed stained-glass lancet windows (warm amber & sapphire leaded glass!).
        for wx in (L + 18, L + W - 18):
            wy, wh = B - 38, 24
            for dy in range(wh):
                hw = 6 if dy > 6 else max(2, round(2 + dy * 4 / 6))
                c.rect(wx - hw - 1, wy + dy, (hw + 1) * 2, 1, lime[4])
                col = (warm_glow[1] if (dy % 5 == 2) else glass_blue[2 if dy < 10 else 3])
                c.rect(wx - hw, wy + dy, hw * 2, 1, col)
            c.rect(wx, wy + 4, 1, wh - 5, lime[2]); c.rect(wx - 6, wy + 12, 12, 1, lime[2])
            c.rect(wx - 8, wy + wh, 16, 2, lime[1])
        door_x, door_h = cx, dh

    finish(c)
    if info is not None:
        info.update(x0=L, W=W, base=B, door_x=door_x, door_h=door_h)
    consolidate(c, rare=6)
    return c.im


def launching_way(direction,info):
    from art import front_solid as so
    c=C(64,48);r=ramp(65,.045,lift=-.13)
    if direction=='north':
        so.box(c,7,25,50,3,7,r)
        for x in (10,50):so.box(c,x,40,4,3,64,r)
    else:
        so.box(c,28,40,5,3,64,r)
        for y in (12,36):so.box(c,16,y,32,3,6,r)
    consolidate(c,rare=6)
    c.im.info['anchor']=[32,22]
    info.update(x0=0,W=64,base=22,door_x=32,door_h=44,doorless=True)
    return c.im


def working_yard(style,info):
    from art import front_solid as so
    from art.front_materials import brick,h2
    japanese=style=='japanese-dyehouse'
    tanning=style=='tannery'
    dye=style in ('dyehouse','japanese-dyehouse')
    if japanese:
        im=sino.hall(dict(W=174,bays=3,tone='tile',posts='dark',wall='white',lattice='bars',curve=0,ridge='plain'),info)
        x0,base,dx,dh=info['x0'],info['base'],info['door_x'],info['door_h']
    else:
        b=ProductionShed(dict(W=174,storeys=['whitewash' if dye else 'ochre'],heights=[70],frame=True,
             roof='plain' if dye else 'shingle',rise=42,tone='tile-brown' if dye else 'shingle-silver',
             stacks='ends' if dye else False,production='leather' if tanning else 'cloth',wear=.5,seed=124))
        im=b.build();x0,base,dx,dh=b.x0,b.base,b.door_x,b.door_h
    c=C(352,im.height+91)
    yard_x=x0+183; bottom=base+61
    ground=ramp(80,.025,lift=-.13)
    left=yard_x-5; top=base-27
    c.rect(left,top,139,90,ground[3])
    yy=top; row=0
    while yy<bottom+2:
        depth=3+int(h2(row,37)*3)
        xx=left-18*(row%2); col=0
        while xx<left+139:
            width=28+int(h2(row,col)*19)
            x=max(left,xx); end=min(left+139,xx+width-1)
            c.rect(x,yy,max(0,end-x),min(depth-1,bottom+2-yy),ground[2+int(h2(col,row)*2)])
            xx+=width; col+=1
        yy+=depth; row+=1
    # Draw the recessed channel before anything standing on the paving.
    c.rect(yard_x+64,base+7,7,bottom-base-5,ground[3])
    c.rect(yard_x+65,base+7,4,bottom-base-5,ground[5])
    c.rect(yard_x+69,base+7,1,bottom-base-5,ground[1])
    for yy in range(base+11,bottom,11):
        c.rect(yard_x+64,yy,1,2,ground[4])
        c.rect(yard_x+69,yy,2,1,ground[4])
    c.im.alpha_composite(im,(0,0));c.px=c.im.load()
    cloth_rack(c,yard_x+20,base+3,104,'hide' if tanning else 'cloth')
    if tanning:
        liquid=ramp(70,.035,lift=-.22)
        for row in range(2):
            for col in range(2):
                x=yard_x+4+col*60; by=base+29+row*30
                so.box(c,x,by,54,3,49,STONE)
                so.recess(c,x+5,by-5,44,35,7,STONE,STONE,liquid)
                c.rect(x,by-2,54,2,STONE[2])
        so.box(c,yard_x-40,base+43,32,17,17,OAK)
        # The fleshing beam leans toward the worker; its pale working face is rounded.
        d=ImageDraw.Draw(c.im)
        d.polygon([(yard_x-37,base+36),(yard_x-26,base+11),(yard_x-17,base+13),(yard_x-27,base+38)],fill=OAK[2],outline=OAK[5])
        d.line((yard_x-34,base+34,yard_x-25,base+14),fill=OAK[1],width=2)
    elif dye:
        vat(c,yard_x+38,base+30,22,'dye')
        vat(c,yard_x+99,base+54,23,'dye')
        # A heatable copper kettle has a low brick hearth, separate from the rinse vats.
        so.box(c,yard_x-36,base+48,42,20,30,lambda c,x,y,w,h:brick(c,x,y,w,h))
        copper=ramp(48,.085,lift=-.08)
        so.lathe(c,yard_x-15,base+23,[(0,14),(5,18),(14,19),(17,20)],copper,
                 hollow=(16,3),fill=(9,ramp(245,.065,lift=-.18)),inside=copper)
        c.rect(yard_x-24,base+38,17,10,IRON[7])
    else:
        vat(c,yard_x+36,base+29,23,'rinse')
        vat(c,yard_x+99,base+52,23,'rinse')
        r=RAMPS['limestone']
        so.box(c,yard_x-44,base+53,43,10,51,r)
        so.recess(c,yard_x-39,base+40,33,32,6,r,r,ramp(175,.025,lift=-.17))
        bevel(c,yard_x-44,base+42,43,3,r,3)
    info.update(x0=x0,W=322,base=base,door_x=dx,door_h=dh)
    consolidate(c,rare=6)
    return c.im


def brickyard(info):
    from art.front_materials import brick, h2
    from art import front_solid as so
    from art.front_house import brace
    b=ProductionShed(dict(W=172,storeys=['boards'],heights=[68],roof='shingle',rise=40,
          tone='shingle-silver',stacks=False,wear=.5,seed=141,production='brick'))
    im=b.build();c=C(354,im.height+51)
    c.im.alpha_composite(im,(0,0));c.px=c.im.load()
    clay=RAMPS['roman-brick'];x=b.x0+186;by=b.base+20
    # A clamp is a mass of stacked green bricks with fuel channels, not a chimney.
    for k in range(6):
        so.box(c,x+k*4,by-k*10,128-k*8,11,70-k*6,
               lambda c,x,y,w,h:brick(c,x,y,w,h,clay),lambda c,x,y,w,h:brick(c,x,y,w,h,clay))
    for xx in (x+13,x+48,x+83):
        c.rect(xx,by-16,13,16,IRON[7]);bevel(c,xx-2,by-19,17,3,clay,4)
    # Moulded bricks dry in rows on the open ground below the firing clamp.
    green=ramp(65,.055,lift=-.12)
    for row in range(3):
        for col in range(7):
            so.box(c,x+5+col*17,by+10+row*7,13,3,7,green)
    info.update(x0=b.x0,W=326,base=b.base,door_x=b.door_x,door_h=b.door_h)
    consolidate(c,rare=6)
    return c.im


def regional_pottery(style,info):
    from art import front_solid as so
    from art.front_props import pot
    if style=='japanese-pottery':
        im=sino.hall(dict(W=174,bays=3,tone='tile',posts='timber',wall='white',lattice='bars',curve=0,ridge='plain'),info)
        x0,base,dx,dh=info['x0'],info['base'],info['door_x'],info['door_h']
    else:
        b=ProductionShed(dict(W=174,storeys=['ochre'],heights=[68],roof='pantile',rise=38,tone='pantile-pale',
                            stacks=False,wear=.45,seed=164))
        im=b.build();x0,base,dx,dh=b.x0,b.base,b.door_x,b.door_h
    c=C(354,im.height+35);c.im.alpha_composite(im,(0,0));c.px=c.im.load()
    kiln(c,280,base-10,'earthen' if style=='japanese-pottery' else 'pottery')
    for yy in (base-32,base-13):
        so.box(c,x0+181,yy,35,3,14,OAK)
        for xx in (x0+187,x0+200,x0+211):pot(c,xx,yy-4,'jug',scale=.65)
    for xx in (x0+181,x0+212):bevel(c,xx,base-49,4,49,OAK,4)
    info.update(x0=x0,W=326,base=base,door_x=dx,door_h=dh)
    consolidate(c,rare=6)
    return c.im


def processing(style, info):
    if style=='roman-fullery': return roman_fullery(info)
    if style in ('lime-kiln','pottery-kiln'): return kiln_workshop(style,info)
    if style=='brick-clamp': return brickyard(info)
    if style in ('japanese-pottery','colonial-pottery'): return regional_pottery(style,info)
    return working_yard(style,info)


def draw(style, info):
    if style == 'wharf-store':return dispatch_office(info)
    if style == 'transit-shed':return transit_shed(info)
    if style == 'ferry-terminal':return ferry_house(info)
    if style in ('plank-fishing-house','plank-fishing-store','earth-fishing-house','reed-gear-shelter'):return shore_building(style,info)
    from art.front_fishing import draw_fishing_worksite, parse_fishing_style
    if parse_fishing_style(style):return draw_fishing_worksite(style,info)
    from art.front_crafts import draw_craft_worksite, parse_craft_style
    if parse_craft_style(style):return draw_craft_worksite(style,info)
    if style.startswith(('plank-skiff-','reed-skiff-')):return clinker_hull(style.rsplit('-',1)[1],info,True,'plank' if style.startswith('plank-') else 'reed')
    if style.startswith('henhouse-'):return henhouse(style,info)
    if style.startswith('byre-'):return byre(style,info)
    if style.startswith('shelter-'):return shelter(style,info)
    if style.startswith('granary-'):return granary(style,info)
    if style.startswith('stable-'):
        from art.front_stables import draw_stable
        return draw_stable(style, info)
    if style in ('fishing-cottage','fishing-gear'):return fishing_building(style,info)
    if style.startswith('fishing-boat-'):return clinker_hull(style.rsplit('-',1)[1],info,True)
    if style.startswith('launching-way-'):return launching_way(style.rsplit('-',1)[1],info)
    if style=='clinker-boatyard':return boatyard(info)
    if style.startswith('clinker-hull-'):return clinker_hull(style.rsplit('-',1)[1],info)
    if style.startswith(('dhow-hull-','junk-hull-')):return clinker_hull(style.rsplit('-',1)[1],info,False,style.split('-')[0])
    from art import front_worksites_world as world
    if style in world.STYLES:return world.draw(style,info)
    if style in ('pottery-kiln','brick-clamp','lime-kiln','dyehouse','japanese-dyehouse','roman-fullery','fullery','tannery','japanese-pottery','colonial-pottery'): return processing(style,info)
    if style == 'windmill': return windmill(info)
    if style in ('stone-adit','andean-adit'): return adit(style,info)
    if style in ('bimaristan','colonial-hospital','japanese-infirmary','sri-lankan-infirmary'): return courtyard(style,info)
    if style in ('east-asian-mill','east-asian-store'):
        im = sino.hall(dict(W=160 if style.endswith('mill') else 128,bays=5 if style.endswith('mill') else 3,
                            tone='tile',posts='timber',wall='white',lattice='bars',curve=1,ridge='plain'),info)
        if style.endswith('mill'):
            expanded = Image.new('RGBA',(im.width+52,im.height))
            expanded.alpha_composite(im,(0,0)); im = expanded
            wheel(im,info['x0']+info['W']+22,info['base']-27,26)
            info['W'] += 64
        return im
    specs = {
        'modern-ward': dict(W=288,storeys=['whitewash'],heights=[72],roof='slate',windows=('timber','casement'),stacks=False,wear=.15),
        'european-mill': dict(W=160,storeys=['rubble','render'],heights=[58,46],roof='shingle',frame=True,stacks=False,dormers=1,door='plank'),
        'west-asian-mill': dict(W=160,storeys=['sandstone'],heights=[62],roof='pantile',tone='pantile-pale',stacks=False),
        'roman-mill': dict(W=192,storeys=['stucco-ochre'],heights=[64],roof='imbrex',stacks=False,arcade=True),
        'roman-store': dict(W=128,storeys=['stucco'],heights=[56],roof='imbrex',stacks=False),
        'timber-store': dict(W=112,storeys=['boards'],heights=[52],roof='shingle',stacks=False),
        'masonry-store': dict(W=128,storeys=['sandstone'],heights=[54],roof='pantile',stacks=False),
        'adobe-store': dict(W=128,storeys=['ochre'],heights=[54],roof='pantile',stacks=False),
        'brick-store': dict(W=144,storeys=['brick'],heights=[56],roof='slate',stacks='ends'),
        'boiler-house': dict(W=144,storeys=['rubble'],heights=[54],roof='slate',stacks=False),
        'engine-mine': dict(W=112,storeys=['rubble','rubble','rubble'],heights=[58,46,44],roof='slate',stacks=False,quoins=True),
        'infirmary': dict(W=256,storeys=['sandstone'],heights=[66],roof='plain',windows=('timber','leaded'),stacks='ends',door='arched',dormers=2),
        'pavilion-hospital': dict(W=288,storeys=['brick'],heights=[70],roof='slate',windows=('timber','sash'),stacks='ends',door='panel',string=True,quoins=True,dormers=3),
    }
    s = dict(seed=81,wear=.3)
    s.update(specs[style])
    b = (ModernWard if style=='modern-ward' else CivicHall if s.get('arcade') else EaveHouse)(s)
    im = b.build()
    wheel_width = 0
    if style in ('european-mill','west-asian-mill'):
        expanded = C(b.c.w+52,b.c.h)
        expanded.im.alpha_composite(im,(0,0)); expanded.px=expanded.im.load()
        b.c = expanded; im = expanded.im
        wheel(im,b.x0+b.W+23,b.base-29,28)
        wheel_width = 64
    if style == 'roman-mill':
        millstones(b.c,b.x0+42,b.base-1); millstones(b.c,b.x0+148,b.base-1)
    if style in ('engine-mine','boiler-house'):
        from art.front_materials import brick
        x = b.x0+b.W+9
        brick(b.c,x,b.base-137,15,137)
        b.c.rect(x-2,b.base-139,19,4,RAMPS['clay-tile'][2])
        b.c.rect(x+3,b.base-141,10,2,IRON[6])
    if style == 'engine-mine':
        bevel(b.c,b.x0+38,b.base-139,36,18,OAK,5)
        b.c.rect(b.x0+44,b.base-137,24,13,IRON[6])
        b.c.rect(b.x0+31,b.base-146,73,6,IRON[4])
        b.c.rect(b.x0+46,b.base-136,24,32,IRON[6])
        bevel(b.c,b.x0+42,b.base-138,5,36,RAMPS['limestone'],3)
        bevel(b.c,b.x0+70,b.base-138,5,36,RAMPS['limestone'],3)
    consolidate(b.c,rare=6)
    info.update(x0=b.x0,W=b.W+wheel_width,base=b.base,door_x=b.door_x,door_h=b.door_h)
    return im


def worksite_recipes(root, source):
    from art.front_fishing import FISHING_BASES, VARIANTS
    from art.front_crafts import CRAFT_BASES, CRAFT_VARIANTS
    specs = json.loads((root/'src/content/graphics/worksites.json').read_text())
    out = {}
    for name, s in specs.items():
        base_entry = dict(label=s['label'],footprint=s['footprint'],entrance=[s['footprint'][0]//2,s['footprint'][1]],
                          height=s.get('height',110),wall=s.get('wall','lime-plaster'),roof=s.get('roof','gable'),roofMaterial=s.get('roofMaterial','tile'),attachments=[],
                          opening='door',description=s['description'],frontWorksite=s['style'])
        out[name] = base_entry
        if s['style'] in FISHING_BASES:
            for v in range(1, VARIANTS):
                out[f'{name}-{v}'] = {**base_entry, 'frontWorksite': f"{s['style']}-{v}"}
        elif s['style'] in CRAFT_BASES:
            for v in range(1, CRAFT_VARIANTS):
                out[f'{name}-{v}'] = {**base_entry, 'frontWorksite': f"{s['style']}-{v}"}
    return out


_PAINTED = {}
class FrontWorksitePainter:
    def __init__(self,r,material=None):
        style = r['frontWorksite']
        if style in _PAINTED:
            self.__dict__.update(_PAINTED[style]); return
        info = {}
        self.image = draw(style,info)
        self.night = lit(self.image)
        self.w,self.h = self.image.size
        self.anchor_x = info['x0']+info['W']//2
        self.door_x = info['door_x']
        self.door_size = (info.get('door_width',22),info['door_h'])
        self.no_door = info.get('doorless',False)
        self.door_leaf = info.get('door_leaf',True)
        self.door_ground = info['base']+1
        self.bottom = self.door_ground
        _PAINTED[style] = dict(self.__dict__)
    def render(self): return self.image


def harbor_crane(facing, pose=0):
    im=Image.new('RGBA',(185,143));d=ImageDraw.Draw(im)
    foot=(92,124)
    theta=math.radians(125*(1-pose/24))
    dx,dy=math.cos(theta)*74,math.sin(theta)*38
    def p(x,y):return (round(foot[0]+facing*x),round(foot[1]+y))
    def plate(points,fill,edge=None):
        d.polygon([p(x,y) for x,y in points],fill=fill,outline=edge)
    def bar(a,b,w=3,lit='#b18f5d'):
        x,y=p(*a);u,v=p(*b)
        d.line((x,y,u,v),fill='#303b41',width=w)
        d.line((x-1,y-1,u-1,v-1),fill=lit,width=max(1,w-2))
    def drum(x,y,r,fill):
        a,b=p(x,y);d.ellipse((a-r,b-r,a+r,b+r),fill=fill,outline='#333b3e')
        d.arc((a-r+1,b-r+1,a+r-1,b+r-1),175,295,fill='#d1af76')
        d.point((a,b),fill='#d2bd90')
    # Bolted granite plinth, fixed gantry, and a rotating bed with its machine house.
    plate([(-25,-5),(-18,-13),(19,-13),(27,-5),(27,2),(-25,2)],'#635d57','#443e3c')
    plate([(-25,-5),(-18,-13),(19,-13),(27,-5)],'#a39a82','#6b6559')
    for x in (-19,16):
        bar((x,-7),(x*.65,-35),6);bar((x+2,-8),(x+6,-32),3,'#796b54')
    bar((-18,-8),(11,-33),3);bar((19,-8),(-12,-33),3)
    plate([(-23,-36),(-17,-42),(17,-42),(23,-36),(23,-32),(-23,-32)],'#505755','#303a3c')
    bar((-21,-36),(22,-36),3,'#bd9e72')
    for y in range(-31,-7,4):bar((-19,y),(-14,y),1,'#a29677')
    bar((-20,-31),(-20,-6),2);bar((-14,-31),(-14,-6),2)
    plate([(-20,-39),(-20,-59),(-16,-63),(6,-63),(10,-58),(10,-39)],'#a16840','#3c4241')
    plate([(-21,-57),(-16,-65),(6,-65),(12,-57)],'#809088','#394c4e')
    bar((-20,-57),(11,-57),2,'#c7bea0')
    for x in (-16,-9,-2):
        plate([(x,-54),(x+5,-54),(x+5,-47),(x,-47)],'#344e53')
        bar((x+1,-53),(x+4,-53),1,'#a4c4ba')
    for x in range(-16,8,4):bar((x,-45),(x,-41),1,'#7c513c')
    for leg in (-15,14):bar((leg,-39),(0,-75),4,'#987d57')
    drum(0,-73,4,'#947249')
    tip=(dx,dy-103)
    heel=(7,-48);back=(-1,-62)
    bar((-13,-47),(0,-74),2)
    bar((0,-74),tip,2,'#83795f')
    for j in range(6):
        t=j/6;u=(j+1)/6
        a=(heel[0]+(dx-heel[0])*t,heel[1]+(tip[1]-heel[1])*t)
        b=(back[0]+(dx-back[0])*t,back[1]+(tip[1]-back[1])*t)
        n=(back[0]+(dx-back[0])*u,back[1]+(tip[1]-back[1])*u)
        bar(a,b,2,'#a38454');bar(a,n,2,'#b38c56')
    bar(heel,tip,4,'#9a774c');bar(back,tip,3,'#dfb579')
    drum(*heel,4,'#787c68');drum(*tip,4,'#a67c46')
    # The frame pivot is the sheave socket; the crane stands at (92,124).
    im.info['anchor']=list(p(*tip));im.info['trim']=True
    return im


def ferry_house(info):
    from art.front_materials import brick, slate
    from art.front_openings import sash
    W, base = 160,117
    c=C(W+16,base+4)
    d=ImageDraw.Draw(c.im)
    masonry=ramp(42,.076,lift=-.06)
    sill=RAMPS['limestone']
    x, wall = 8,46
    brick(c,x,wall,W,base-wall,masonry,bond='flemish')
    slate(c,x-3,13,W+6,wall-11)
    for dx in range(31):
        d.line((x-4+dx,12,x-4+dx,wall-2-dx),fill=(0,0,0,0))
        d.line((x+W+3-dx,12,x+W+3-dx,wall-2-dx),fill=(0,0,0,0))
    for yy in range(14,wall):
        front=(yy-13)/(wall-13)
        for xx in range(x-3,x+W+3):
            col=c.g(xx,yy)
            if col[3] and (xx < x+37-round(18*front) or xx > x+W-37+round(18*front)):
                step=8 if xx<x+W//2 else -20
                c.p(xx,yy,tuple(max(0,min(255,k+step)) for k in col[:3])+(255,))
    for a,b in ((37,18),(W-37,W-18)):
        d.line((x+a,14,x+b,wall-1),fill='#a8a5a1',width=2)
    d.line((x+28,13,x+W-28,13),fill='#b3a38d',width=3)
    for i in (30,W-33):
        brick(c,x+i,4,9,15,masonry);c.rect(x+i-2,3,13,3,sill[4])
    for dy,col in [(0,sill[5]),(2,sill[2]),(4,masonry[5])]:c.rect(x-3,wall+dy,W+6,2,col)
    for off in range(0,W+1,40):
        brick(c,x+min(off,W-6),wall+7,6,base-wall-8,masonry)
        c.rect(x+min(off,W-6),wall+7,1,base-wall-9,masonry[1])
    cx=x+W//2
    for mid in (x+26,cx,x+W-26):
        yy=base-42
        d.ellipse((mid-18,yy-14,mid+18,yy+16),fill=sill[2],outline=masonry[5],width=2)
        d.ellipse((mid-14,yy-10,mid+14,yy+15),fill='#425952',outline=sill[5])
        d.line((mid-13,yy+1,mid+13,yy+1),fill='#c3ac85',width=2)
        for k in (-8,0,8):d.line((mid,yy+1,mid+k,yy-7),fill='#a08e72')
        if mid==cx:bevel(c,mid-14,yy+4,29,40,OAK,4)
        else:sash(c,mid-13,yy+4,27,34,paint='green')
        for side in (-1,1):bevel(c,mid+side*17-1,yy+2,3,42,sill,3)
    bevel(c,cx-27,base-52,55,5,OAK,3);dw=25
    for xx in (cx-12,cx+1):
        d.rectangle((xx,base-37,xx+10,base-4),fill='#4c4940',outline='#40372e')
        d.rectangle((xx+2,base-35,xx+8,base-19),fill='#63796f')
        d.line((xx+3,base-34,xx+7,base-30),fill='#a3ada0')
        d.rectangle((xx+2,base-14,xx+8,base-7),outline='#907458')
    d.ellipse((cx-7,wall-12,cx+7,wall+2),fill='#4b4a41',outline='#baa582')
    d.ellipse((cx-5,wall-10,cx+5,wall),fill='#ecdfb7')
    d.line((cx,wall-9,cx,wall-5,cx+3,wall-4),fill='#514c3e')
    for dx in (x+7,x+W-10):
        d.line((dx,base-7,dx,wall+8),fill='#555748',width=2)
        d.rectangle((dx-3,wall+12,dx+3,wall+21),fill='#d7b374',outline='#504b3e')
    for i in range(3):
        d.line((cx-18-i,base-2+i,cx+18+i,base-2+i),fill=('#b89e7c','#72685c','#a99a7d')[i])
    poly=[(cx-21,base-54),(cx+21,base-54),(cx+27,base-46),(cx-27,base-46)]
    d.polygon(poly,fill='#77958a',outline='#445b56')
    for k in range(-17,20,7):d.line((cx+k,base-53,cx+k+round(k/8),base-47),fill='#acc1a7')
    d.rectangle((cx-27,base-46,cx+27,base-43),fill='#50645b')
    for k in (-22,22):d.line((cx+k,base-43,cx+k,base-37,cx+k+(4 if k<0 else -4),base-43),fill='#615747',width=2)
    d.rectangle((cx+22,base-33,cx+34,base-14),fill='#b39b70',outline='#4f5045')
    d.rectangle((cx+24,base-30,cx+32,base-16),fill='#decfaf')
    for yy in range(base-28,base-17,3):d.line((cx+25,yy,cx+30,yy),fill='#9d927c')
    info.update(x0=x,W=W,base=base,door_x=cx,door_width=dw,door_h=40)
    return c.im


def freight_case(c,x,y,w,h):
    d=ImageDraw.Draw(c.im)
    c.rect(x,y,w,h,OAK[4])
    d.polygon([(x,y),(x+3,y-3),(x+w+2,y-3),(x+w-1,y)],fill=OAK[2])
    d.line((x+2,y+h-2,x+w-3,y+1),fill=OAK[1])
    c.rect(x,y,2,h,OAK[3]);c.rect(x+w-2,y,2,h,OAK[3])


def freight_shutter(c,x,y,w,h,paint):
    c.rect(x,y,w,h,paint[4])
    for yy in range(y+2,y+h-1,4):
        c.rect(x,yy,w,1,paint[5]);c.rect(x+1,yy+1,w-2,1,paint[3])
    c.rect(x+1,y+h-4,w-2,2,paint[2])


def dispatch_office(info):
    from art.front_materials import brick
    from art.front_modern import Block, skylight, vent
    from art.front_openings import cast, reveal, sash
    from art.front_victorian import ledge
    b=Block(dict(floors=1,h0=58,para=6,roof_depth=41),'shop',11,1930)
    c,x,y,w,base=b.c,b.x0,b.top,b.W,b.base
    d=ImageDraw.Draw(c.im)
    wall=ramp(34,.104,lift=-.08);grout=ramp(48,.058,lift=-.15)
    trim=ramp(65,.065,lift=-.05);paint=ramp(161,.053,lift=-.17)
    brick(c,x,y,w,base-y,wall,mortar=grout)
    membrane=ramp(72,.018,lift=-.22)
    b.deck(membrane=membrane,coping=trim,furnish=False)
    for u,v in ((24,15),(w-53,20)):
        xx,yy=x+u,y-v
        c.rect(xx+1,yy-6,23,7,membrane[4])
        for a in range(xx+3,xx+21,4):
            c.rect(a,yy-5,2,4,membrane[2])
        skylight(c,xx,yy-6,24,10)
        d.polygon([(xx+2,yy-18),(xx+20,yy-18),(xx+24,yy-15),(xx-1,yy-15)],fill=trim[3],outline=membrane[4])
        cast(c,xx+3,yy+1,22,3,.70)
    vent(c,x+w-23,y-13,7);b.coping(trim)
    ledge(c,x-1,y+5,w+2,trim,3)
    for u in (2,55,115,169):
        brick(c,x+u,y+10,5,base-y-11,wall,mortar=grout)
        c.rect(x+u,y+10,1,base-y-12,wall[2]);cast(c,x+u+5,y+10,2,base-y-10,.68)
    doors=[(x+11,38),(x+65,44)]
    for n,(a,dw) in enumerate(doors):
        top=base-43
        c.rect(a-2,top-2,dw+4,45,wall[5])
        c.rect(a,top,dw,42,OAK[7])
        if n:
            c.rect(a+3,top+5,dw-6,35,OAK[6])
            for u,v,ww,hh in ((21,12,16,11),(24,22,12,8),(8,9,13,8)):
                freight_case(c,a+u,base-v,ww,hh)
        else:
            freight_shutter(c,a+2,top+2,dw-4,39,paint)
        reveal(c,a,top,dw,42,3);ledge(c,a-3,top-3,dw+6,trim,3)
        c.rect(a+2,base-2,dw-3,2,OAK[2])
    sash(c,x+126,base-42,23,25,paint='green')
    ledge(c,x+124,base-16,27,trim,2)
    c.rect(x+153,base-41,12,40,paint[5]); c.rect(x+155,base-37,8,14,paint[3])
    d.line((x+155,base-35,x+160,base-36),fill=trim[2]);c.rect(x+161,base-20,2,2,trim[1])
    for a in (x+55,x+116):
        c.rect(a,y+15,1,11,OAK[6])
        d.polygon([(a-4,y+22),(a+5,y+22),(a+2,y+18),(a-1,y+18)],fill=paint[4])
        c.rect(a-1,y+23,3,3,trim[0])
    c.rect(x,base,w,3,trim[4]);c.rect(x,base,w,1,trim[2])
    consolidate(c,rare=3)
    info.update(x0=x,W=w,base=base,door_x=x+87,door_width=40,door_h=42,door_leaf=False)
    return c.im


def transit_shed(info):
    from art.front_materials import brick, mix
    from art.front_openings import cast, reveal
    from art.front_victorian import ledge
    c=C(260,192)
    d=ImageDraw.Draw(c.im)
    wall=ramp(38,.118,lift=-.055)
    wall=[mix(tone,wall[4],.23) for tone in wall]
    grout=ramp(46,.069,lift=-.17)
    sandstone=ramp(65,.083,lift=-.035)
    steel=ramp(243,.031,lift=-.09)
    glass=ramp(226,.045,lift=-.015)
    paint=ramp(161,.055,lift=-.17)
    brick(c,9,76,241,102,wall,mortar=grout)
    c.rect(8,37,244,55,steel[5])
    c.rect(8,37,244,3,wall[3]); c.rect(10,40,240,2,steel[6])
    c.rect(8,40,3,50,sandstone[3]); c.rect(247,40,5,51,wall[4])
    c.rect(249,40,2,51,sandstone[3])
    for i in range(4):
        x=13+58*i
        def roof(u,v):
            return (round(x+u*41+v*3),round(51-u*24+v*39))
        def pane(a,b,e,f,tone):
            d.polygon([roof(a,b),roof(e,b),roof(e,f),roof(a,f)],fill=tone)
        def seam(a,b,e,f,tone,width=1):
            d.line([roof(a,b),roof(e,f)],fill=tone,width=width)
        d.polygon([roof(1,0),(x+58,51),(x+61,90),roof(1,1)],fill=steel[5],outline=steel[6])
        for j in (.19,.43,.68,.92):
            d.line([roof(1,j),(x+58+round(3*j),51+round(39*j))],fill=steel[4])
        pane(0,0,1,1,steel[4])
        for u in (.065,.34,.63,.93):seam(u,.02,u,.99,steel[3])
        for v in (.27,.73):seam(0,v,.98,v,steel[5])
        pane(.20,.10,.82,.89,steel[6])
        pane(.22,.12,.80,.86,sandstone[4])
        for row in range(3):
            v=.14+row*.235
            pane(.25,v,.77,v+.19,glass[(3,2,3)[(row+i)%3]])
            d.polygon([roof(.26,v+.16),roof(.55,v+.025),roof(.69,v+.025),roof(.39,v+.16)],fill=glass[1])
            seam(.25,v+.185,.78,v+.185,steel[6],2)
            seam(.24,v+.215,.79,v+.215,sandstone[2])
        seam(.22,.11,.22,.87,steel[2])
        seam(.22,.11,.80,.11,steel[2])
        if i==2:
            pane(.25,.14,.77,.34,steel[6])
            d.polygon([roof(.25,.14),roof(.77,.14),roof(.74,.24),roof(.22,.24)],fill=glass[2],outline=steel[4])
            seam(.22,.24,.74,.24,steel[1])
        seam(0,0,1,0,steel[2],2)
        seam(1,0,1,1,steel[2],2)
        # The brick cross wall closes the tooth below the front edge of the roof.
        tip=roof(1,1)
        d.polygon([roof(0,1),tip,(x+61,90)],fill=wall[5])
        for yy in range(tip[1]+3,90):
            left=round(tip[0]-(yy-tip[1])*41/24)+2
            right=round(tip[0]+(yy-tip[1])*17/24)-2
            if left>=right:continue
            d.line((left,yy,right,yy),fill=grout[4] if yy%4==0 else wall[4])
            if yy%4:
                for xx in range(left,right):
                    if (xx+(yy//4%2)*4)%9==0:d.point((xx,yy),fill=grout[4])
        d.line([roof(0,1),tip,(x+61,90)],fill=steel[6],width=3)
        seam(.01,1,1,1,steel[2])
        c.rect(tip[0]-1,tip[1]+8,3,5,wall[6])
    ledge(c,6,91,248,sandstone,4)
    cast(c,10,95,238,6,.62)
    for x in (10,68,146,230):
        cast(c,x+5,100,5,73,.66)
        brick(c,x,96,6,79,wall,mortar=grout)
        c.rect(x,97,1,79,wall[2])
        ledge(c,x-1,98,9,sandstone,2)
    def sash(x,y,w,h,lit):
        c.rect(x-2,y-2,w+4,h+3,wall[5])
        c.rect(x,y,w,h,steel[6])
        for col in range(3):
            for row in range(3):
                a=x+2+col*5; b=y+2+row*6
                c.rect(a,b,4,5,glass[(3,5,4,5,3,4)[(col+row+lit)%6]])
                if (col+row+lit)%4==0:c.rect(a,b,2,1,glass[1])
        reveal(c,x,y,w,h,2)
        c.rect(x-2,y-3,w+4,2,sandstone[2])
        ledge(c,x-2,y+h,w+4,sandstone,2)
    for i,x in enumerate((21,43,82,106,158,181,205)):
        sash(x,106,17,20,i)
    for x,w in ((21,41),(84,58),(159,41),(208,16)):
        c.rect(x-2,132,w+4,44,wall[5])
        c.rect(x,134,w,42,steel[7])
        if x==84:
            c.rect(89,143,48,28,(57,47,46,255))
            c.rect(89,143,7,24,(68,50,44,255))
            for yy in (150,156,162):
                d.line((89,yy,95,yy-3),fill=(79,59,47,255))
            c.rect(99,144,32,2,(46,40,40,255))
            c.rect(89,166,48,6,(80,59,48,255))
            for xx,yy,ww,hh in ((118,158,17,12),(109,163,14,8),(121,149,11,7)):
                freight_case(c,xx,yy,ww,hh)
        else:
            freight_shutter(c,x+2,137,w-4,37,paint)
            if x==208:c.rect(x+4,143,7,11,glass[4])
        reveal(c,x,133,w,42,3)
        ledge(c,x-3,131,w+6,sandstone,3)
    for x in (21,159):
        c.rect(x+4,138,32,2,paint[5]); c.rect(x+4,141,32,1,paint[2])
        for yy in (151,165):
            for dx in (5,32):
                c.rect(x+dx,yy,4,2,steel[5]);c.p(x+dx+1,yy,steel[2])
    for x,y in ((16,127),(75,126),(148,126),(233,127)):
        c.rect(x,y,4,2,steel[4]);c.rect(x+1,y-1,2,4,steel[4])
    for xx in (90,96):
        d.line((xx,171,xx+3,155),fill=OAK[3],width=2)
    d.line((91,165,97,165),fill=OAK[2],width=2)
    d.ellipse((87,169,92,174),fill=steel[6],outline=steel[3])
    c.rect(117,165,4,3,sandstone[1]);c.rect(118,166,2,1,OAK[5])
    c.rect(142,145,3,23,wall[5]);c.rect(142,145,1,22,sandstone[3])
    c.rect(224,146,5,8,steel[5]);c.rect(225,147,3,3,sandstone[1])
    # A short iron hood leaves the other loading doors and their lintels exposed.
    d.polygon([(78,136),(84,128),(141,128),(148,136)],fill=paint[2],outline=paint[5])
    for x in range(86,141,9):d.line((x,129,x-2,134),fill=paint[1])
    c.rect(78,136,71,3,paint[5]); cast(c,80,139,68,4,.58)
    for x in (78,144):
        d.polygon([(x,139),(x+5,139),(x,148)],fill=steel[5])
    for x in (17,152):
        d.line((x,140,x,135,x+5,135,x+5,139),fill=steel[5],width=2)
        d.polygon([(x+2,141),(x+9,141),(x+7,138),(x+4,138)],fill=paint[4])
        c.rect(x+4,142,3,4,sandstone[0]);c.rect(x+5,146,2,1,steel[5])
    d.polygon([(6,178),(11,172),(245,172),(253,178)],fill=sandstone[3],outline=sandstone[5])
    for x in range(13,246,24):d.line((x,173,x-2,177),fill=sandstone[4])
    c.rect(6,179,248,6,OAK[4]);c.rect(6,178,248,2,sandstone[1])
    for x in range(10,250,31):
        c.rect(x,180,6,8,OAK[6]);c.rect(x,180,2,6,OAK[3]);c.p(x+3,181,steel[2])
    for x in (8,247):
        d.line((x,97,x,163,x+2,167),fill=steel[5],width=3)
        d.line((x-1,98,x-1,162),fill=steel[2])
    consolidate(c,rare=3)
    info.update(x0=9,W=240,base=183,door_x=113,door_width=38,door_h=41,door_leaf=False)
    return c.im


def bake_worksites(root):
    """Repack only the worksites atlas and update worksite entries in models.json."""
    from art.atlas import pack_atlas
    from art.page_sheets import page
    from art.stamp import write_stamp
    recipes = worksite_recipes(root, {})
    frames = {}
    models_path = root / 'public/packs/models.json'
    models = json.loads(models_path.read_text())
    # Only worksite-* frames live in this pack; build_art.py packs the rest (yard stables) with the buildings.
    for name, r in recipes.items():
        if not name.startswith('worksite-'):
            continue
        artist = FrontWorksitePainter(r)
        im = artist.render()
        frames[name] = im
        if artist.night is not None:
            frames[f'{name}-glow'] = artist.night
        w, h = im.size
        bbox = im.getbbox() or (0, 0, w, h)
        base_name = name.rsplit('-', 1)[0] if name.rsplit('-', 1)[-1].isdigit() and name.rsplit('-', 1)[0] in models else name
        prev = models.get(name) or models.get(base_name) or {}
        model = {
            **prev,
            'frame': name,
            'label': r['label'],
            'footprint': r['footprint'],
            'entrance': r['entrance'],
            'anchor': [artist.anchor_x, h - 3],
            'bounds': [0, 0, w, h],
            'height': r['height'],
            'visible': list(bbox),
            'occlusion': [4, 7, max(4, w - 7), max(7, h - 7)],
            'shadow': {'kind': 'building', 'height': r['height'], 'contactWidth': max(16, w - 12)},
            'wall': r['wall'],
            'roof': r['roof'],
            'roofMaterial': r['roofMaterial'],
            'attachments': r['attachments'],
            'opening': r['opening'],
            'description': r['description'],
        }
        if artist.night is not None:
            model['glow'] = f'{name}-glow'
            model.pop('unglazed', None)
        else:
            model['unglazed'] = True
            model.pop('glow', None)
        if not artist.no_door:
            dw, dh = artist.door_size
            model['door'] = [artist.door_x - dw // 2, artist.door_ground - dh, dw, dh]
        else:
            model.pop('door', None)
        models[name] = model
    out = root / 'public/packs'
    pack_atlas(frames, out, 'worksites', paged=True)
    page('worksites')
    (root / 'src/render/generated/worksites.json').write_bytes((out / 'worksites.json').read_bytes())
    raw_models = json.dumps(models, separators=(',', ':'))
    models_path.write_text(raw_models)
    (root / 'src/content/graphics/models.generated.json').write_text(raw_models)
    print(f'Baked {len(frames)} worksite frames; stamp {write_stamp(root)}')


if __name__ == '__main__':
    if '--bake' in sys.argv:
        bake_worksites(ROOT)
    else:
        recipes = worksite_recipes(ROOT,{})
        sheet([(r['label'],FrontWorksitePainter(r).render()) for r in recipes.values()],
              sys.argv[1] if len(sys.argv)>1 else 'artifacts/worksites-art.png',columns=3)
