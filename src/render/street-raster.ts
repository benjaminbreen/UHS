import { asphaltPixel, curbRiseAt, platformSection, wharfInset, dustOf, pavingGrade, pavingStonePixel, sandBank, sunAndSand } from "./paving-stones";
import { carriagewayPixel, concreteRoadPixel, gutterPixel, levelCrossing, railPixel } from "./carriageway";
import { besideWalk, dressedUrban, enclosed, kerbCorner, kerbed, paved, pavingMask, riverWalk, roadwayMaterial, walkMask, wornEdge } from "./paving-edge";
import { SHADOW } from "./shadow-style";
import type { TopographyCell, TopographySample } from "../core/topography";
import type { StreetMaterial } from "../content/settlements/streets";
import type { GroundTileData } from "./habitat-raster";
import { cellHash as hash } from "../core/noise";
import { streetDistance, streetUnionDistance, strokeFrame, strokeSection, throughStroke, type StreetStroke } from "../world/v3/street-geometry";
const mod = (n: number, d: number) => ((n % d) + d) % d;
/** World-space value noise at stone scale, so a seam wanders by whole stones. */
const jitter = (wx: number, wy: number) => {
  const fx = wx / 6, fy = wy / 6, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
  const a = hash(ix, iy, 611), b = hash(ix + 1, iy, 611), c = hash(ix, iy + 1, 611), d = hash(ix + 1, iy + 1, 611);
  return (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty) * 0.8 + hash(wx >> 2, wy >> 2, 612) * 0.2;
};
const streetGrade=(cell:TopographyCell,material:StreetMaterial)=>material==="sett" &&
  (cell.wharf || (cell.waterVisual?.quay==="sett" && !cell.lane)) ? "wharf" : pavingGrade(cell.pavement);
type RGB = readonly number[];
type Color = readonly [number, number, number];
const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
/** A hue-shifted value step: light warms toward straw, shade cools toward
 * slate, so an edge reads as lit stone rather than a lighter grey. */
const lit = (c: RGB, v: number): RGB => {
  const k = v * 5;
  return [clamp(c[0] + k + v), clamp(c[1] + k), clamp(c[2] + k - v)];
};
const mix = (a: RGB, b: RGB, t: number): RGB => a.map((v, i) => v + (b[i] - v) * t);
const GRIT: RGB = [150, 136, 106];
const GRIME: RGB = [96, 86, 70];
const TRAFFIC = new Set<StreetMaterial>(["cobble", "sett", "slab", "basalt", "brick", "macadam"]);
/** Each material's dressed edge course: the mean of its own face, so an edge
 * is the same stone cut long, not a pale band laid round everything. */
const COURSE: Record<StreetMaterial, RGB> = {
  slab: [176, 171, 150],
  basalt: [132, 141, 139],
  cobble: [154, 151, 139],
  sett: [146, 153, 155],
  brick: [150, 100, 70],
  asphalt: [150, 152, 148],
  concrete: [186, 180, 164],
  baldosa: [194, 182, 160],
  calcada: [192, 185, 170],
  ashlar: [182, 180, 172],
  terracotta: [182, 148, 118],
  plank: [120, 90, 60],
  macadam: [168, 156, 132],
};
/** Radius of a kerb rounded at a street corner, in native pixels. */
const CURB_R = 14;
const TACTILE: Record<string, RGB> = {
  yellow: [214, 178, 58],
  buff: [190, 158, 116],
  grey: [150, 152, 148],
};
/** Dressed granite, paler and warmer than the setts it retains, so the kerb
 * reads as the one crisp line in the street. */
const KERB: RGB = [214, 204, 182];
// Made streets were kerbed in dressed granite, whatever they were paved in.
const DRESSED_KERB = new Set<StreetMaterial>(["brick", "asphalt", "sett", "concrete", "baldosa", "calcada", "ashlar", "terracotta"]);
const kerbStone = (m: StreetMaterial) => (DRESSED_KERB.has(m) ? KERB : COURSE[m]);

type Side = "n" | "s" | "w" | "e";
/** Where paving simply ends: an outline, a lit lip on the sides that face the
 * light, and on the south side the slab's own thickness. */
function cutEdge(side: Side, d: number, course: RGB, face: RGB): RGB {
  if (side === "s")
    return d === 0 ? lit(course, -5) : d === 1 ? lit(course, -2) : lit(face, 1);
  if (d === 0) return lit(course, -4);
  if (d === 1) return lit(course, side === "e" ? -1 : 3);
  return side === "e" ? face : lit(face, 1);
}

/** The dark line where a kerb stands on the road. */
const KERB_FOOT: RGB = [32, 34, 48];
const NORMAL: Record<Side, readonly [number, number]> = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
/** A raised kerb of long dressed stones (or a timber sill), `d` pixels out
 * from the footway it retains, which lies toward (`nx`, `ny`). Seen from
 * above and a little from the south, as the houses are: a seam against the
 * flags and three pixels of the stone's top everywhere, then as much of its
 * front as faces us (four pixels due south, none at the sides, so a corner
 * turns smoothly), a dark line where it stands on the road, and the shadow
 * it throws to the south and east. */
function kerbTone(
  nx: number,
  ny: number,
  d: number,
  along: number,
  stone: RGB,
  road: RGB,
  timber: boolean,
): RGB | undefined {
  const span = timber ? 31 : 13;
  const at = mod(along + Math.floor((nx + ny > 0 ? 0.5 : 0) * span), span);
  const joint = at === 0;
  const texture = timber
    ? hash(Math.floor(along / 3), d, 955) > 0.75 ? -1 : 0
    : 0;
  const top = (v: number) =>
    joint ? lit(stone, Math.min(v, 0) - 5) : lit(stone, v + texture);
  // A timber sill is pegged to its posts where each length meets the next.
  if (timber && d === 1 && (at === 3 || at === span - 3)) return lit(stone, -4);
  const front = Math.round(4 * Math.max(0, -ny)), shade = Math.round(5 * Math.max(0, -(nx + ny) * 0.78));
  if (d === 0) return lit(stone, -11);
  if (d < 3) return top(5);
  // The arris catches the light where the kerb's edge turns toward it.
  if (d === 3) return top(nx + ny > 0.1 ? 9 : 6);
  if (d < 4 + front) return lit(stone, joint ? -18 : -11 - (d - 4) * 3);
  if (d === 4 + front) return KERB_FOOT;
  if (d <= 4 + front + shade) {
    const step = d - (4 + front);
    const k = shade <= 1 ? 0.42 : 0.48 - ((step - 1) / (shade - 1)) * 0.26;
    return mix(road, SHADOW, k);
  }
  return undefined;
}
const EDGE_LINE: RGB = [214, 212, 198];
/** No kerb past a street's last corner, where it is already the highway. */
const kerbedHere = (s: StreetStroke, ax: number, ay: number) => {
  if (s.to === undefined) return true;
  if (!s.walk) return false;
  // Its far end is open: the carriageway runs on as the highway.
  const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], len = Math.hypot(dx, dy) || 1;
  const along = ((ax - s.a[0]) * dx + (ay - s.a[1]) * dy) / len, across = Math.abs((ax - s.a[0]) * dy - (ay - s.a[1]) * dx) / len;
  return along - len - 0.5 < across - s.to;
};
/** Unit vector from a point toward the footway: the way a kerb there faces. */
function outward(strokes: StreetStroke[], ax: number, ay: number): [number, number] {
  const gx = streetUnionDistance(strokes, ax + 0.25, ay) - streetUnionDistance(strokes, ax - 0.25, ay),
    gy = streetUnionDistance(strokes, ax, ay + 0.25) - streetUnionDistance(strokes, ax, ay - 0.25);
  const steep = Math.hypot(gx, gy) || 1;
  return [gx / steep, gy / steep];
}
/** A made street's kerb at a pixel `d` from its kerb line (negative on the
 * road): the stone's top on the footway's last four pixels, its front and
 * shadow on the road. Undefined where there is none. */
function kerbAt(strokes: StreetStroke[], closest: StreetStroke, d: number, ax: number, ay: number, wx: number, wy: number, under: RGB, dropped = false): RGB | undefined {
  const road = closest.material ?? "slab";
  if (road === "cobble" || road === "slab" || d >= 4 || d <= -9 || !kerbedHere(closest, ax, ay)) return undefined;
  if (dropped) return d > -1 && d < 3 ? lit(kerbStone(road), -1) : undefined;
  const [nx, ny] = outward(strokes, ax, ay);
  return kerbTone(nx, ny, Math.floor(4 - d), Math.abs(ny) >= Math.abs(nx) ? wx : wy, kerbStone(road), under, false);
}
/** The kerb's top where it falls on ground that is not the street's own. */
export function kerbEdgePixel(strokes: StreetStroke[], wx: number, wy: number): RGB | undefined {
  const ax = (wx + 0.5) / 16, ay = (wy + 0.5) / 16;
  const d = streetUnionDistance(strokes, ax, ay) * 16;
  return d > 0 ? kerbAt(strokes, throughStroke(strokes, ax, ay), d, ax, ay, wx, wy, [0, 0, 0]) : undefined;
}
/** The kerb of a riverside walk `d` pixels inside its edge, or on the ground
 * past it (less than nothing) the kerb's face and shadow. (`nx`, `ny`) points
 * at the ground. As `bedCurbPixel` and the ground's own kerb face draw them
 * along a cell. */
export function walkKerbPixel(d: number, nx: number, ny: number, wx: number, wy: number, under: RGB): RGB | undefined {
  const joint = mod(Math.abs(ny) >= Math.abs(nx) ? wx : wy, 13) === 0;
  if (d >= 4) return undefined;
  if (d >= 3) return lit(KERB, -7);
  if (d >= 1) return lit(KERB, joint ? -4 : d >= 2 ? 4 : nx + ny > 0 ? 7 : 5);
  if (d >= 0) return lit(KERB, -11);
  const out = Math.floor(-d), face = Math.round(3 * Math.max(0, ny)), shade = Math.round(4 * Math.max(0, ny) + 4 * Math.max(0, nx));
  if (out < face) return lit(KERB, (joint ? -19 : -9) - out * 3);
  if (out === face && nx + ny > 0) return KERB_FOOT;
  const past = out - face;
  return past <= Math.max(shade, 1) ? mix(under, SHADOW, shade ? 0.42 - (past / (shade + 1)) * 0.34 : 0.2) : undefined;
}
/** Pixels of kerb and cast shadow `kerbTone` draws on the road, past which sand banks. */
const KERB_REACH: Record<Side, number> = { n: 11, s: 5, w: 8, e: 5 };
const SQUARE_LIP: Record<Side, number[]> = { n: [1], s: [-2, 1], w: [1], e: [-1] };
const PLATFORM_WALL: RGB = [166, 160, 146];
const PLATFORM_FOOT: RGB = [62, 58, 52];
const SAFETY_LINE: RGB = [222, 196, 92];
export { wornEdge };
function cartwayPixel(base: RGB, strokes: NonNullable<TopographyCell["cartWear"]>, wx: number, wy: number): RGB {
  const x=(wx+.5)/16,y=(wy+.5)/16;
  let nearest=Infinity, road=Infinity;
  for (const {a,b,radius} of strokes) {
    const dx=b[0]-a[0], dy=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy || 1)));
    const sq=(x-a[0]-t*dx)**2+(y-a[1]-t*dy)**2;
    nearest=Math.min(nearest,sq);
    if (radius>1.5) road=Math.min(road,sq);
  }
  const dist=Math.sqrt(nearest)*16;
  if (dist>34) return base;
  const edge=Math.sqrt(road)*16, bond=jitter(Math.floor(wx/7)*7,Math.floor(wy/5)*5);
  if (edge < 32+bond*2) {
    const face=pavingStonePixel(wx,wy,"cobble","street");
    const coverage=Math.min(1,(34+bond*2-edge)/8);
    base=mix(base,mix(face,[95,104,103],.44),coverage*(.22+bond*.12));
  }
  const grit=jitter(wx,wy), wash=Math.max(0,Math.min(1,(25+grit*5-dist)/10));
  const polished=Math.max(0,1-Math.abs(dist-10.5-grit*2)/3.1);
  const swept=mix(base,[95,94,95],wash*(.06+grit*.10));
  return mix(swept,[186,178,160],polished*(.06+grit*.20));
}

function wharfDrainPixel(base: RGB, drain: NonNullable<TopographyCell["wharfDrain"]>, wx: number, wy: number): RGB {
  const dx=drain.outlet.x-drain.inlet.x,dy=drain.outlet.y-drain.inlet.y,len=Math.hypot(dx,dy);
  const x=wx+.5-drain.inlet.x*16,y=wy+.5-drain.inlet.y*16;
  const v=(x*dx+y*dy)/len, u=(y*dx-x*dy)/len*Math.sign(dx);
  // A flanged iron cover takes wheel loads at either end. The open run is two sloping courses of gutter stones.
  if (v < -8 || v > len*16+4) return base;
  const end=v<11 || v>len*16-16;
  const d=Math.abs(u);
  if (end && d<6) {
    if (d>4.8 || v < -6.5 || v>len*16+2 || Math.abs(v-10)<1 || Math.abs(v-len*16+16)<1)
      return u<0 ? [145,141,127] : [70,71,67];
    const bar=mod(Math.floor(v),4);
    return bar===0 ? [132,133,122] : bar===1 ? [91,92,85] : [48,53,52];
  }
  if (d>6.4) return base;
  const joint=mod(Math.floor(v)+(u<0 ? 5 : 0),12);
  if (d>5) return mix(base,[167,157,135],.55);
  if (d<1.5) return [82,89,87];
  if (joint===0) return [97,99,93];
  return u<0 ? [127,126,116] : joint===1 ? [159,153,135] : [146,143,128];
}

function wharfPlatformPixel(base: RGB, pad: NonNullable<TopographyCell["wharfPlatform"]>, wx: number, wy: number): RGB {
  const rect=platformSection(pad,wx,wy);
  const x=wx-rect.x*16, y=wy-rect.y*16, w=rect.w*16, h=rect.h*16;
  const side=Math.min(x,w-1-x), end=Math.min(y,h-1-y);
  const inset=wharfInset(x,y,w,h);
  const front=y>h/2 && end<=side, along=end<side ? wx : wy;
  const rise=front ? curbRiseAt(pad,wx) : pad.rise;
  if (inset<0) {
    const d=Math.floor(-inset-1);
    if (front && d<rise) {
      const seam=mod(along+3,24);
      return d===rise-1 ? [77,75,71] : d===0 ? [142,138,126]
        : seam===0 ? [98,98,93] : [123,120,111];
    }
    const g=d-(front ? rise : 0);
    if (g<0 || g>12) return base;
    const key=(end<side ? pad.y : pad.x)+(front ? 17 : 0);
    const grate=pad.finish==="slab" && front && end<side-6 && rise===pad.rise && mod(Math.floor(along/16),7)<3;
    return gutterPixel(mix(base,[109,116,118],.38),g,along,key,"sett",false,grate) ?? base;
  }
  const gate=front && rise<pad.rise;
  if (inset<5 && !gate) {
    const seam=mod(along,24);
    if (inset<1) return front || x>w/2 && side<end ? [147,141,127] : [204,196,171];
    if (inset>3.8) return [119,116,106];
    return seam===0 ? [120,117,107] : seam===1 ? [194,183,159] : [178,170,150];
  }
  let top: RGB=pavingStonePixel(wx,wy,pad.finish,"court");
  if (pad.finish!=="slab") {
    const stain=jitter(wx>>1,wy>>1);
    top=mix(top,[103,102,93],Math.max(0,stain-.42)*.55);
    const scuff=Math.abs(Math.abs(wx-(pad.gateX+.5)*16)-10);
    if (scuff<2 && stain>.43) top=mix(top,[174,165,147],.26);
  }
  if (gate && end<14) {
    const run=Math.min(1,end/14), grip=mod(Math.floor(end),4)===1;
    return mix(base,grip ? [136,129,116] : [168,158,140],.38+.48*run);
  }
  return pad.finish==="brick" ? mix(top,[114,101,90],.36) : top;
}

/** Shared native-pixel paving materials. Place/date selection happens in content. */
export function rasterStreetTile(
  sample: TopographySample,
  x: number,
  y: number,
  ox: number,
  oy: number,
): GroundTileData {
  const c = sample(x, y)!,
    kerb = kerbed(sample, x, y),
    material =
      (c.pavement === "footway" && !kerb
        ? roadwayMaterial(sample, x, y)
        : undefined) ??
      c.streetMaterial ??
      "slab",
    grade = streetGrade(c,material),
    dust = dustOf(c.biome),
    pixels = new Uint8ClampedArray(1024);
  const dais = c.pavement === "dais";
  const at = (dx: number, dy: number) => sample(x + dx, y + dy);
  const edge = (dx: number, dy: number) => !paved(at(dx, dy));
  // A dais edge is a step down to ordinary paving; the platform itself is
  // continuous across its cells.
  const step = (dx: number, dy: number) =>
    dais && at(dx, dy)?.pavement !== "dais";
  // A kerb stone sits on the roadway where it meets a raised footway or a
  // planted verge; a footway meeting a verge gets one too.
  const kerbTo = (dx: number, dy: number) => {
    const n = at(dx, dy);
    return (
      !dais &&
      !!n &&
      n.pavement !== "dais" &&
      n.height === c.height &&
      // A paved verge is the footway's own tree strip: kerbed to the road only.
      ((n.pavement === "verge" && !!c.lane) ||
        // A carriageway is kerbed where it meets a square, as at a footway.
        (!!c.lane && !c.pavement && n.pavement === "square") ||
        ((!!c.lane || !c.pavement || c.pavement === "lane" || c.pavement === "square") && kerbed(sample, x + dx, y + dy)))
    );
  };
  // Dressed footways and plazas frame neighbouring urban grass/planting beds with a 3D stone curb rim.
  const bedCurbCell =
    !dais &&
    !c.lane &&
    (DRESSED_KERB.has(material) || (!!c.streetGeometry && !c.streetGeometry.edge)) &&
    (kerb || c.pavement === "footway" || c.pavement === "square" || c.pavement === "court" || c.pavement === "verge");
  // A riverside walk is kerbed along its own line, not at these cells' sides.
  const walk = riverWalk(c);
  const lined = (dx: number, dy: number) => walk && besideWalk(at(dx, dy));
  const bedCurbAt = (dx: number, dy: number) => {
    if (!bedCurbCell || lined(dx, dy)) return false;
    const n = at(dx, dy);
    return !!n && !paved(n) && n.surface !== "water" && n.height === c.height && !enclosed(sample, x + dx, y + dy);
  };
  const bedN = bedCurbAt(0, -1), bedS = bedCurbAt(0, 1), bedW = bedCurbAt(-1, 0), bedE = bedCurbAt(1, 0);
  // Where the walk's paving reaches across to this street, no kerb stands between them.
  const met = (on: boolean, dx: number, dy: number) => (on && !walk ? walkMask(sample, x + dx, y + dy, ox, oy)?.at : undefined);
  const metN = met(bedN, 0, -1), metS = met(bedS, 0, 1), metW = met(bedW, -1, 0), metE = met(bedE, 1, 0);
  const bedDiag = bedCurbCell
    ? ([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).filter(([dx, dy]) => !bedCurbAt(dx, 0) && !bedCurbAt(0, dy) && bedCurbAt(dx, dy))
    : [];
  const bedCurbPixel = (px: number, py: number, wx: number, wy: number): RGB | undefined => {
    if (!(bedN || bedS || bedW || bedE || bedDiag.length)) return undefined;
    let bd = 99, bAlong = wx, bOutwardLight = false;
    if (bedN && py < bd && !(metN && metN(px, 15) >= 0)) { bd = py; bAlong = wx; bOutwardLight = false; }
    if (bedS && 15 - py < bd && !(metS && metS(px, 0) >= 0)) { bd = 15 - py; bAlong = wx; bOutwardLight = true; }
    if (bedW && px < bd && !(metW && metW(15, py) >= 0)) { bd = px; bAlong = wy; bOutwardLight = false; }
    if (bedE && 15 - px < bd && !(metE && metE(0, py) >= 0)) { bd = 15 - px; bAlong = wy; bOutwardLight = true; }
    for (const [dx, dy] of bedDiag) {
      const r = Math.hypot(dx < 0 ? px + 0.5 : 15.5 - px, dy < 0 ? py + 0.5 : 15.5 - py);
      if (r < bd) { bd = Math.floor(r); bAlong = wx + wy; bOutwardLight = dx + dy > 0; }
    }
    if (bd >= 4) return undefined;
    const joint = mod(bAlong, 13) === 0;
    if (bd === 0) return lit(KERB, -11);
    if (bd === 1) return lit(KERB, joint ? -4 : bOutwardLight ? 7 : 5);
    if (bd === 2) return lit(KERB, joint ? -4 : 4);
    return lit(KERB, -7);
  };
  const kerbN = kerbTo(0, -1),
    kerbS = kerbTo(0, 1),
    kerbW = kerbTo(-1, 0),
    kerbE = kerbTo(1, 0);
  // Rounded outer stone kerb caps around planted median islands and square corners;
  // skip corners already rounded inside an adjacent footway cell.
  const kerbDiag = !dais
    ? (
        [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ] as const
      ).filter(([dx, dy]) => {
        if (kerbTo(dx, 0) || kerbTo(0, dy) || !kerbTo(dx, dy)) return false;
        const bc = kerbCorner(sample, x + dx, y + dy);
        return !(bc && bc[0] === -dx && bc[1] === -dy);
      })
    : [];
  // A raised footway keeps a cut kerb; every other street edge wears into the
  // ground beside it, along the mask's contour rather than the cell's.
  const mask = dressedUrban(sample, x, y) || dais || walk ? undefined : pavingMask(sample, x, y, ox, oy);
  const worn = (dx: number, dy: number) => !kerb && wornEdge(at(dx, dy));
  const cut = (dx: number, dy: number) =>
    edge(dx, dy) && !(mask && worn(dx, dy)) && !lined(dx, dy);
  const north = cut(0, -1) && !kerbN && !bedN,
    south = cut(0, 1) && !kerbS && !bedS,
    west = cut(-1, 0) && !kerbW && !bedW,
    east = cut(1, 0) && !kerbE && !bedE;
  const stepN = step(0, -1),
    stepS = step(0, 1),
    stepW = step(-1, 0),
    stepE = step(1, 0);
  // A footway corner at a junction is rounded; the straight kerbs of the road
  // cells beside it stop where its arc takes over.
  const bend = c.pavement === "footway" ? kerbCorner(sample, x, y) : undefined;
  const bends = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ].map(([dx, dy]) => {
    const b = kerbCorner(sample, x + dx, y + dy);
    return b && (dx ? b[0] === -dx : b[1] === -dy) ? b : undefined;
  });
  const rounded = (dx: number, dy: number, px: number, py: number) => {
    const b = bends[dy < 0 ? 0 : dy > 0 ? 1 : dx < 0 ? 2 : 3];
    if (!b) return false;
    return dx
      ? b[1] < 0 ? py < CURB_R : py > 15 - CURB_R
      : b[0] < 0 ? px < CURB_R : px > 15 - CURB_R;
  };
  // A square stands a step above the carriageway: a lit arris, and on its
  // south face the riser in shadow.
  const lip = c.pavement === "square"
    ? ([[0, -1, "n"], [0, 1, "s"], [-1, 0, "w"], [1, 0, "e"]] as const).filter(([dx, dy]) => {
        const n = at(dx, dy);
        return !!n?.lane && !n.pavement && n.height === c.height;
      })
    : [];
  const beside =
    c.pavement === "footway" ? roadwayMaterial(sample, x, y) ?? "asphalt" : undefined;
  // Tactile paving on the kerb where a marked crossing lands.
  const tactile = c.pavement === "footway"
    ? ([
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0],
      ] as const).flatMap(([dx, dy]) => {
        const l = at(dx, dy)?.lane;
        return l &&
          l.crossing !== false &&
          l.marks.tactile !== "none" &&
          Math.abs(l.toJunction ?? 9) <= 2 &&
          (l.axis === "x") === (dy !== 0)
          ? [{ dx, dy, colour: l.marks.tactile }]
          : [];
      })
    : [];
  const lane =
    !c.pavement &&
    (material === "asphalt" ||
      material === "concrete" ||
      material === "sett" ||
      material === "brick")
      ? c.lane
      : undefined;
  const shadowed = !dais && at(0, -1)?.pavement === "dais",
    shadowedE = !dais && at(-1, 0)?.pavement === "dais";
  const track = c.track;
  // A platform's edge is the side that drops to the rails.
  const sides = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ] as const;
  const drop =
    c.pavement === "platform"
      ? sides.find(([dx, dy]) => at(dx, dy)?.track)
      : undefined;
  // Beside the rails, the platform's north face shows as a wall.
  const face = track && at(0, -1)?.pavement === "platform";
  const lee = track
    ? sides.find(([dx, dy]) => dy >= 0 && at(dx, dy)?.pavement === "platform")
    : undefined;
  const trafficked = !!c.lane && !c.pavement && (c.lane.marks?.centre ?? "none") === "none" && TRAFFIC.has(material);
  const key = `${material}/${grade}`;
  const meets = dais || kerb || lane || track || c.pavement === "platform" ? [] : sides.flatMap(([dx, dy]) => {
    const n = at(dx, dy);
    if (n?.feature !== "paving" || n.height !== c.height || n.track || n.pavement === "dais" || n.pavement === "platform") return [];
    if (c.pavement === "court" && n.pavement === "court" && (material === "basalt" || n.streetMaterial === "basalt")) return [];
    if (kerbed(sample, x + dx, y + dy) || lip.some(([lx, ly]) => lx === dx && ly === dy)) return [];
    const m = (n.pavement === "footway" ? roadwayMaterial(sample, x + dx, y + dy) : undefined) ?? n.streetMaterial ?? "slab";
    const g = streetGrade(n,m), other = `${m}/${g}`;
    return other === key ? [] : [{ dx, dy, material: m, grade: g, first: key < other }];
  });
  // A square is framed: a course of long kerb stones wherever it meets a
  // street or a footway, so it reads as a place and not as more pavement.
  const rim = c.pavement === "square" && !track
    ? sides.filter(([dx, dy]) => {
        const n = at(dx, dy);
        if (n?.feature !== "paving" || n.height !== c.height || n.pavement === "square" || n.pavement === "dais") return false;
        if (n.pavement && n.pavement !== "footway" && n.pavement !== "verge") return false;
        if (DRESSED_KERB.has(material)) return true;
        for (let k = 1; k <= 5; k++) {
          const o = at(dx * k, dy * k);
          if (o?.feature === "paving" && !o.pavement) return !!o.streetMaterial && DRESSED_KERB.has(o.streetMaterial);
        }
        return false;
      })
    : [];
  const yardCurbs = c.wharf && !track ? sides.filter(([dx,dy]) => {
    const other=at(dx,dy);
    return other && !other.wharf && other.surface!=="water" && !other.waterVisual?.quay && !other.track && !other.rail;
  }) : [];
  for (let py = 0; py < 16; py++)
    for (let px = 0; px < 16; px++) {
      const wx = (x + ox) * 16 + px,
        wy = (y + oy) * 16 + py;
      if (track && c.pavement === "rail") {
        const alongX = track.axis === "x";
        pixels.set(
          [...(c.wharf ? levelCrossing(pavingStonePixel(wx,wy,"sett","wharf"),track.at*16+(alongX ? py : px),alongX ? wx : wy,"wharf") : railPixel(track.at * 16 + (alongX ? py : px), alongX ? wx : wy, wx, wy)), 255],
          (py * 16 + px) * 4,
        );
        const wall = face && py < 5;
        const d = lee ? (lee[0] < 0 ? px : lee[0] > 0 ? 15 - px : 15 - py) : 99;
        if (wall || d < 2)
          pixels.set(
            [
              ...(wall
                ? py === 4
                  ? PLATFORM_FOOT
                  : lit(PLATFORM_WALL, mod(wx, 12) === 0 ? -3 : py === 0 ? 1 : 0)
                : lit(railPixel(track.at * 16 + (alongX ? py : px), alongX ? wx : wy, wx, wy), d ? -2 : -4)),
              255,
            ],
            (py * 16 + px) * 4,
          );
        continue;
      }
      if (c.loadingBay && !track) {
        const bay = c.loadingBay, bx = wx - bay.x * 16, by = wy - bay.y * 16;
        const edge = bx < 2 || bx >= bay.w * 16 - 2 || by < 2;
        const colour = edge && hash(wx, wy, 793) > 0.07
          ? [228, 202, 98] : pavingStonePixel(wx, wy, "concrete", "broad");
        pixels.set([...colour, 255], (py * 16 + px) * 4);
        continue;
      }
      if (c.streetGeometry && !c.streetGeometry.edge && !track) {
        const { strokes } = c.streetGeometry;
        const ax = (wx + 0.5) / 16, ay = (wy + 0.5) / 16;
        const closest = throughStroke(strokes, ax, ay);
        const d = streetUnionDistance(strokes, ax, ay) * 16;
        // Past every street's own footway the ground shows.
        // (the rounded corner's footway included: it lies outside both streets' own).
        if (d > 0 && d / 16 > strokeSection(closest, ax, ay).walk &&
          !strokes.some((o) => streetDistance(o, ax, ay) <= strokeSection(o, ax, ay).walk)) {
          // A paved cell's own stone, where the walk's curve leaves a corner of it.
          // Not beside a narrowing street: its footway is cut on the slant and the ground shows.
          if (c.pavement && c.streetMaterial && closest.to === undefined)
            pixels.set([...pavingStonePixel(wx, wy, c.streetMaterial, pavingGrade(c.pavement)), 255], (py * 16 + px) * 4);
          continue;
        }
        const road = closest.material ?? material, walk = closest.footway ?? "concrete";
        let colour: RGB = pavingStonePixel(wx, wy, d < 0 ? road : walk, "street");
        // Hooves and iron tyres keep a kerbed carriageway darker than its footway.
        if (d < 0 && (road === "sett" || road === "brick")) colour = lit(colour, road === "sett" ? -12 : -8);
        const made = road === "asphalt" || road === "concrete" || road === "sett" || road === "brick";
        // Paint belongs on a made road, never on flags or cobbles.
        if (d < 0 && made) {
          const smooth = road === "asphalt" || road === "concrete";
          const none = { low: false, high: false };
          if (c.lane)
            colour = carriagewayPixel(colour, c.lane, c.lane.at * 16 + (c.lane.axis === "x" ? py : px),
              c.lane.axis === "x" ? wx : wy, c.lane.axis === "x" ? wy : wx, none, smooth);
          else if (closest.marks) {
            // Off the grid a street carries the same section in its own frame.
            const f = strokeFrame(closest, ax, ay), half = Math.round(strokeSection(closest, ax, ay).radius * 16);
            const crossed = strokes.some((o) => o !== closest && streetDistance(o, ax, ay) < 0 &&
              Math.abs((o.b[0] - o.a[0]) * (closest.b[1] - closest.a[1]) - (o.b[1] - o.a[1]) * (closest.b[0] - closest.a[0])) > 0.01);
            colour = carriagewayPixel(colour,
              { axis: f.xlike ? "x" : "y", at: 0, span: half / 8, junction: crossed,
                marks: closest.to === undefined ? closest.marks : { ...closest.marks, parking: false, lanes: false } },
              Math.floor(f.across * 16) + half, Math.floor(f.along * 16), Math.round((f.along - f.across) * 16), none, smooth);
            // Past the last kerb the road carries the highway's white edge line.
            const inset = half - Math.abs(f.across * 16);
            if (closest.to !== undefined && !closest.walk && inset >= 4 && inset < 6) colour = EDGE_LINE;
          }
          // The channel follows the kerb round its corners: measured from the
          // kerb line itself, not from the lane's straight edge.
          const marks = c.lane?.marks ?? closest.marks;
          if (marks && marks.gutter !== "none" && kerbedHere(closest, ax, ay) && strokeSection(closest, ax, ay).radius * 32 >= 28) {
            const [nx, ny] = outward(strokes, ax, ay), flat = Math.abs(ny) >= Math.abs(nx);
            const foot = Math.round(3 * Math.max(0, -ny)) + 1;
            const g = gutterPixel(colour, Math.floor(-d), flat ? wx : wy, Math.round((flat ? wy : wx) - d * (flat ? ny : nx)),
              marks.gutter, smooth, !!c.lane && !c.lane.junction && Math.abs(c.lane.toJunction ?? 9) > 3 && Math.min(Math.abs(nx), Math.abs(ny)) < 0.05, foot);
            if (g) colour = g;
          }
        }
        const kerb = kerbAt(strokes, closest, d, ax, ay, wx, wy, colour, !!c.lane?.crossing && Math.abs(c.lane.toJunction ?? 9) <= 2);
        if (kerb) colour = kerb;
        else if ((road === "cobble" || road === "slab") && road !== walk && d >= -4 && d < 0) {
          // Cobbles stop at a row of long edge stones and a joint, not a cut.
          const along = closest.a[1] === closest.b[1] ? wx : wy;
          colour = d >= -1 ? lit(COURSE[road], -3) : mod(along, 7) === 0 ? lit(COURSE[road], -2) : lit(COURSE[road], d >= -2 ? 2 : 0);
        }
        // Where the footway ends against open ground it gets a dressed bed curb (if made) or a cut edge.
        if (d >= 0) {
          const bed = DRESSED_KERB.has(walk) ? bedCurbPixel(px, py, wx, wy) : undefined;
          if (bed) colour = bed;
          else {
            const out = Math.min(north ? py : 99, south ? 15 - py : 99, west ? px : 99, east ? 15 - px : 99);
            if (out < 3)
              colour = cutEdge(out === (north ? py : 99) ? "n" : out === (south ? 15 - py : 99) ? "s" : out === (west ? px : 99) ? "w" : "e",
                out, COURSE[walk], colour);
          }
        }
        if (dust) colour = sunAndSand(colour as Color, dust, wx, wy, road === "asphalt" && d < -2);
        pixels.set([...colour, 255], (py * 16 + px) * 4);
        continue;
      }
      /** Pixels out from the kerb or edge, along the street, and a key constant along it. */
      let bank: [number, number, number] | undefined;
      const straight = Math.min(
        north ? py : 99,
        south ? 15 - py : 99,
        west ? px : 99,
        east ? 15 - px : 99,
      );
      const inside = mask ? mask(px, py) : 99;
      // Outside the contour the ground shows through.
      if (inside < 0) continue;
      const border = Math.min(straight, Math.floor(inside));
      let tone: readonly number[];
      const nearest =
        inside < straight
          ? true
          : border === (north ? py : 99)
          ? worn(0, -1)
          : border === (south ? 15 - py : 99)
            ? worn(0, 1)
            : border === (west ? px : 99)
              ? worn(-1, 0)
              : worn(1, 0);
      tone = pavingStonePixel(
        wx, wy, material, grade, c.waterVisual?.quay === "plank" || ((north || south) && !(west || east)),
      );
      if (lane) {
        const alongX = lane.axis === "x";
        tone = carriagewayPixel(
          material === "concrete"
            ? concreteRoadPixel(lane, lane.at * 16 + (alongX ? py : px), alongX ? wx : wy, alongX ? wy : wx)
            : tone,
          lane,
          lane.at * 16 + (alongX ? py : px),
          alongX ? wx : wy,
          alongX ? wy : wx,
          {
            low: lane.at === 0 && (alongX ? kerbN && !rounded(0, -1, px, py) : kerbW && !rounded(-1, 0, px, py)),
            high: lane.at === lane.span - 1 && (alongX ? kerbS && !rounded(0, 1, px, py) : kerbE && !rounded(1, 0, px, py)),
          },
          material === "asphalt" || material === "concrete",
        );
      }
      // Horse traffic wears the crown of a stone street dark, with a pair of
      // wheel ruts; a motor road's paint and binder carry their own wear.
      if (trafficked) {
        const l = c.lane!, alongX = l.axis === "x";
        const width = l.span * 16, u = (l.at * 16 + (alongX ? py : px) + 0.5) / width;
        const along = alongX ? wx : wy;
        const fleck = jitter(alongX ? along / 3 : wx * 2, alongX ? wy * 2 : along / 3);
        let k = l.junction ? 0.1 : 0.22 * (1 - Math.abs(2 * u - 1));
        if (!l.junction && width >= 32)
          for (const r of [0.32, 0.68]) {
            const off = (u - r) * width;
            k += 0.3 * Math.exp(-off * off / 3) * (fleck > 0.35 ? 1 : 0.3);
          }
        tone = mix(tone, GRIME, k * (0.6 + fleck * 0.8));
      }
      if (c.cartWear) tone=cartwayPixel(tone,c.cartWear,wx,wy);
      const course = COURSE[material];
      if (border < 3 && !nearest)
        tone = cutEdge(
          border === (north ? py : 99)
            ? "n"
            : border === (south ? 15 - py : 99)
              ? "s"
              : border === (west ? px : 99)
                ? "w"
                : "e",
          border,
          course,
          tone,
        );
      // Where two pavings meet they interlock along a wandering line, stone
      // into stone, instead of each stopping at the cell's straight edge.
      for (const m of meets) {
        if (rim.length) break;
        const d = (m.dx ? (m.dx < 0 ? px : 15 - px) : m.dy < 0 ? py : 15 - py) + 0.5;
        // Asphalt and concrete are poured to a straight edge.
        const poured = [material, m.material].some((v) => v === "asphalt" || v === "concrete");
        const jag = poured ? 0 : (jitter(wx, wy) - 0.5) * 9;
        if (d < (m.first ? jag : -jag)) {
          tone = pavingStonePixel(wx, wy, m.material, m.grade, (north || south) && !(west || east));
          break;
        }
      }
      for (const [dx, dy] of rim) {
        const d = dx ? (dx < 0 ? px : 15 - px) : dy < 0 ? py : 15 - py;
        if (d > 5) continue;
        // Raised dressed-stone square border: crisp outer joint, sunlit coping top, subtle inner bevel.
        const joint = mod(dx ? wy : wx, 14) === 0;
        if (d === 0) tone = lit(KERB, -10);
        else if (d === 1) tone = lit(KERB, joint ? -4 : dy > 0 || dx > 0 ? 1 : 6);
        else if (d < 4) tone = lit(KERB, joint ? -4 : 4);
        else if (d === 4) tone = lit(KERB, -3);
        else tone = lit(course, -6);
      }
      const bed = bedCurbPixel(px, py, wx, wy);
      if (bed) tone = bed;
      const kerbSide = (
        [
          [kerbN && !rounded(0, -1, px, py), "n", py, wx],
          [kerbS && !rounded(0, 1, px, py), "s", 15 - py, wx],
          [kerbW && !rounded(-1, 0, px, py), "w", px, wy],
          [kerbE && !rounded(1, 0, px, py), "e", 15 - px, wy],
        ] as const
      )
        .filter(([on]) => on)
        .sort((a, b) => a[2] - b[2])[0];
      if (kerbSide) {
        const crossing = lane && lane.crossing && Math.abs(lane.toJunction ?? 9) <= 2 &&
          (lane.axis === "x" ? kerbSide[1] === "n" || kerbSide[1] === "s" : kerbSide[1] === "w" || kerbSide[1] === "e");
        const edged = crossing
          ? kerbSide[2] < 2 ? lit(kerbStone(material), -1) : undefined
          : kerbTone(
          ...NORMAL[kerbSide[1]],
          kerbSide[2],
          kerbSide[3],
          material === "plank" ? COURSE.plank : kerbStone(material),
          tone,
          material === "plank",
        );
        if (edged) tone = edged;
        else if (dust && !crossing) {
          const side = kerbSide[1];
          bank = [kerbSide[2] - KERB_REACH[side], kerbSide[3], side === "n" || side === "s" ? y * 4 + (side === "n" ? 0 : 1) : x * 4 + 2];
        }
      } else if (kerbDiag.length) {
        const stone = material === "plank" ? COURSE.plank : kerbStone(material);
        for (const [dx, dy] of kerbDiag) {
          const ox_ = dx < 0 ? px + 0.5 : 15.5 - px;
          const oy_ = dy < 0 ? py + 0.5 : 15.5 - py;
          const r = Math.hypot(ox_, oy_);
          if (r < 15) {
            const nx = (dx * ox_) / r, ny = (dy * oy_) / r;
            const edged = kerbTone(nx, ny, Math.floor(r), wx + wy, stone, tone, material === "plank");
            if (edged) {
              tone = edged;
              break;
            }
          }
        }
      }
      for (const [dx, dy, side] of lip) {
        const d = dx ? (dx < 0 ? px : 15 - px) : dy < 0 ? py : 15 - py;
        const v = SQUARE_LIP[side][d];
        if (v !== undefined) tone = lit(tone, v);
      }
      for (const [dx,dy] of yardCurbs) {
        const d=dx ? (dx<0 ? px : 15-px) : (dy<0 ? py : 15-py);
        const along=dx ? wy : wx;
        if (d<7) {
          const seam=mod(along,21)===0;
          tone=d===0 ? [90,83,77] : d===1 ? [112,102,91] : seam ? [122,115,101]
            : d===2 ? [197,182,155] : d<5 ? [169,157,137] : d===5 ? [130,122,110] : [109,102,94];
        }
      }
      for (const t of tactile) {
        const d = t.dx ? (t.dx < 0 ? px : 15 - px) : t.dy < 0 ? py : 15 - py;
        if (d > 4) continue;
        const face = TACTILE[t.colour];
        tone =
          mod(wx, 3) === 1 && mod(wy, 3) === 1
            ? lit(face, 3)
            : mod(wx, 3) === 2 && mod(wy, 3) === 2
              ? lit(face, -2)
              : face;
      }
      if (bend) {
        const [sx, sy] = bend;
        const cx = sx < 0 ? CURB_R : 15 - CURB_R,
          cy = sy < 0 ? CURB_R : 15 - CURB_R;
        if ((sx < 0 ? px < cx : px > cx) && (sy < 0 ? py < cy : py > cy)) {
          const dx = px - cx,
            dy = py - cy,
            d = Math.hypot(dx, dy);
          const stone = kerbStone(beside!);
          if (d > CURB_R - 4) {
            // Road beyond the arc, and the kerb turning the corner over it.
            if (d > CURB_R - 0.5)
              tone = beside === "asphalt" ? asphaltPixel(wx, wy) : pavingStonePixel(wx, wy, beside!, "street");
            tone = kerbTone(-dx / d, -dy / d, Math.floor(d - (CURB_R - 4)), Math.abs(dy) >= Math.abs(dx) ? wx : wy, stone, tone, false) ?? tone;
          }
        }
      }
      // A worn edge: the outermost stones are broken and sunk, and grit from
      // the ground beside creeps over the last pixel or two.
      if (border < 2 && nearest) {
        const grit = hash(Math.floor(wx / 2), Math.floor(wy / 2), 523);
        // Sunk and broken stones, with the ground's grit washed over them.
        if (border === 0 && grit < 0.55) tone = lit(mix(tone, GRIT, 0.7), -1);
        else if (grit < 0.22) tone = mix(tone, GRIT, 0.5);
        else if (border === 0) tone = lit(tone, -1);
      }
      if (dais) {
        // A cut-stone platform with an outlined edge. Each open side carries
        // a six-pixel kerb: outline, lit rim, kerb face with joints, groove.
        // Corners take a solid cap. The south side shows its wall: kerb, a
        // lit front edge, then the riser, which continues into the cell
        // below with a lower step and the platform's cast shadow.
        const K = {
          ol: lit(course, -4),
          lit: lit(course, 3),
          kerb: lit(course, 1),
          cap: lit(course, 0),
          capLit: lit(course, 2),
          joint: lit(course, -2),
          groove: lit(course, -3),
          riser: lit(course, -1),
          riserJoint: lit(course, -3),
          side: lit(course, -1),
        };
        const bx = stepW ? px : stepE ? 15 - px : 99,
          by = stepN ? py : 99,
          r = stepS ? 15 - py : 99;
        const b = Math.min(bx, by);
        const vertical = bx < 99 && bx <= by && bx < 7;
        const along = vertical ? wy : wx;
        const joint = mod(along, 10) < 2;
        const cap = bx < 7 && (by < 7 || r < 10);
        // Corner caps are square blocks: outlined all round, lit top-left.
        const capRing = cap && (bx === 6 || by === 6 || r === 9);
        const capLit = cap && (bx === 1 || by === 1 || r === 8);
        if (r < 10) {
          tone =
            r === 9
              ? K.groove
              : r === 8
                ? K.lit
                : r >= 5
                  ? cap
                    ? K.cap
                    : joint
                      ? K.joint
                      : K.kerb
                  : r === 4
                    ? K.lit
                    : mod(wx + 4, 8) < 2 && !cap
                      ? K.riserJoint
                      : r === 0
                        ? [124, 118, 100]
                        : K.riser;
          if (cap && r >= 5)
            tone = capRing ? K.ol : capLit && stepW ? K.capLit : K.cap;
          if (bx === 0) tone = K.ol;
        } else if (b < 7) {
          if (b === 0) tone = K.ol;
          else if (b === 1) tone = vertical && stepE ? K.side : K.lit;
          else if (b === 6) tone = K.groove;
          else tone = joint ? K.joint : K.kerb;
          if (cap)
            tone =
              b === 0
                ? K.ol
                : capRing
                  ? K.ol
                  : capLit && !(vertical && stepE)
                    ? K.capLit
                    : K.cap;
        }
      } else if (shadowed || shadowedE) {
        // Below the wall: the riser's lower course and foot, a lower step
        // with its own edge, then cast shadow across the slabs. The east
        // side only casts.
        if (shadowed && py < 2)
          tone = lit(course, mod(wx + 4, 8) < 2 ? -3 : -1);
        else if (shadowed && py === 2) tone = lit(course, -4);
        else if (shadowed && py < 5) tone = lit(course, py === 3 ? 3 : 1);
        else if (shadowed && py === 5) tone = lit(course, -3);
        else {
          const d = Math.min(shadowed ? py - 6 : 9, shadowedE ? px : 9);
          if (d < 3) tone = lit(tone, [-3, -2, -1][d]);
        }
      }
      // Chamfer exposed outer corners in native pixels. Connected road cells
      // retain full coverage, so intersections never acquire internal curbs.
      const corner = Math.min(
        north && west ? px + py : 99,
        north && east ? 15 - px + py : 99,
        south && west ? px + 15 - py : 99,
        south && east ? 30 - px - py : 99,
      );
      if (corner < 3) tone = corner === 0 ? lit(course, -3) : lit(course, corner === 1 ? 2 : 0);
      if (drop) {
        const [dx, dy] = drop;
        const d = dx ? (dx < 0 ? px : 15 - px) : dy < 0 ? py : 15 - py;
        const along = dx ? wy : wx;
        // Coping stone over the edge, then the painted line to stand behind.
        if (d === 0) tone = lit(course, -4);
        else if (d < 3) tone = lit(PLATFORM_WALL, d === 1 ? 3 : 1);
        else if (d === 3) tone = lit(course, -2);
        else if ((d === 5 || d === 6) && mod(along, 8) < 6) tone = SAFETY_LINE;
      }
      if (track)
        tone = levelCrossing(
          tone,
          track.at * 16 + (track.axis === "x" ? py : px),
          track.axis === "x" ? wx : wy,
          !!lane && lane.axis !== track.axis,
        );
      if (dust) {
        // Sand banks against the kerbs and creeps in over a worn edge.
        if (!bank && border < 6 && nearest && !dais) {
          const across = border === (north ? py : 99) || border === (south ? 15 - py : 99);
          bank = [border - 1, across ? wx : wy, across ? y * 4 + 3 : x * 4 + 3];
        }
        tone = sunAndSand(tone as Color, dust, wx, wy, material === "asphalt");
        if (bank) tone = sandBank(tone as Color, dust, bank[0], bank[1], bank[2]);
      }
      if (c.wharfPlatform) tone=wharfPlatformPixel(tone,c.wharfPlatform,wx,wy);
      if (c.wharfDrain) tone=wharfDrainPixel(tone,c.wharfDrain,wx,wy);
      const i = (py * 16 + px) * 4;
      pixels.set([...tone, 255], i);
    }
  return { x, y, pixels };
}
