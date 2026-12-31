import { ball, cone, part, ring, tube } from "./clay";
import { block, C, dim, Face, v, walling, type Finish, type Works } from "./kit";
import { band, faces, grow, terrace, type Box, type Site } from "./assemble";
import { awning, crown, door3, plate, surround, window3, type Joinery } from "./openings";
import { dome, roof, type RoofStyle } from "./roofs";

/* Street houses of South Asia, 1850 to 1950, after scripts/art/front_bazaar.py, which says what each is. */
const WASH = { lime: "#f3ecdc", cream: "#eedfbb", ochre: "#dda75f", yellow: "#ebc873", pink: "#e4b2a2", blue: "#a8bfd6", green: "#b8cfb2", rose: "#cc886e" };
const WOOD = { teak: "#7d5232", green: "#2f6d4d", blue: "#35628e", brown: "#6b4330", teal: "#2f7272" };
const TILE = ["#b9583a", "#c96a48", "#d98058"], OLDTILE = ["#93503c", "#a7604a", "#b87258"], LATERITE = "#a75d40", STONE = "#cabb9b", OXIDE = "#a8432f", RED = "#b5553c", BUFF = "#dfc492", CLOTH = { indigo: "#3d5a94", madder: "#b8402f", turmeric: "#dda335" }, DARK = "#241c20";
const EDGE = 0.16;
const tiled = (tones: string[], o: Partial<RoofStyle> = {}): RoofStyle => ({ cover: "barrel", tones, pitch: 0.66, over: 0.42, form: "hip", rafters: true, ...o });
type Unit = { a: number; b: number; mid: number; home: boolean };
/** The front in units of a shop or a house door each, as distances along it. */
function units(t: Site, long: number, wide: number): Unit[] {
  const n = Math.max(1, Math.round(long / wide)), du = Math.min(long - 0.7, Math.max(0.7, t.door + long / 2));
  return Array.from({ length: n }, (_, k) => { const a = (long * k) / n, b = (long * (k + 1)) / n, home = du >= a && (du < b || k === n - 1); return { a, b, mid: home ? du : (a + b) / 2, home }; });
}
const which = (t: Site) => Number(t.family.match(/^mod-[a-z]+-(\d)/)?.[1] ?? 0);
const plot = (t: Site, back = 0): Box => ({ x0: EDGE - t.W / 2, x1: t.W / 2 - EDGE, z0: EDGE - t.D / 2, z1: t.D / 2 - EDGE - back });
/** Four walls of one storey. */
function storey(w: Works, b: Box, y: number, h: number, fin: Finish, tone: string) { const f = faces(b, y, y + h); for (const q of Object.values(f)) walling(w, q, fin, tone, { foot: y < 0.5, eave: true }); return f; }
/** Windows round the sides that no street sees. */
function flanks(w: Works, f: ReturnType<typeof faces>, y: number, h: number, j: Joinery) { for (const q of [f.left, f.right, f.back]) for (let i = 0, n = Math.floor((q.long - 0.5) / 1.7); i < n; i++) window3(w, q, ((i + 0.5) / n) * q.long, y + 0.62, 0.62, h * 0.42, "shutter", j, i + q.long * 7); }
const GOODS = ["#d9583a", "#e8b23c", "#5a9a52", "#c98a4e", "#8a4f7a", "#e9dcc0", "#3f7f9a"];
/** A shop open to the street: shelves at the back, a counter, and its boards stacked against a jamb. */
function shop(w: Works, f: Face, u: number, y: number, W: number, H: number, wood: string, k: number, arch?: { trim: string; band?: string }) {
  const put = (g: Parameters<Works["add"]>[0], du = 0, dy = 0) => w.add(f.pin(g, u + du, y + dy)), head = crown(W, "round"), top = arch ? H - W * 0.42 : H;
  if (arch) { put(plate(W, top, head, 0.03, DARK, 0.1)); surround(w, f, u, y, W, top, head, arch.trim, 0.17, 0.07, true, arch.band); } else put(part(block(W, H, 0.05, 0.03), DARK, [0, H / 2, 0], [0, 0, 0], 1, 0.1));
  for (let row = 0; row < 2; row++) { put(part(block(W - 0.14, 0.04, 0.16, 0.1), "#7d5636", [0, 0.74 + row * 0.34, 0.09], [0, 0, 0], 1, 0.2)); for (let i = 0, n = Math.round(W / 0.26); i < n; i++) { const c = GOODS[Math.floor(w.r(k * 31 + i, row + 5) * GOODS.length)], x = -W / 2 + ((i + 0.5) / n) * W, tall = 0.1 + w.r(k * 17 + i, row + 9) * 0.14; if (Math.abs(x) > W / 2 - 0.12) continue; put(i % 3 ? part(block(0.17, tall, 0.13, 0.2), c, [x, 0.76 + row * 0.34 + tall / 2, 0.1], [0, 0, 0], 1, 0.3) : part(tube(0.8, 1, 9), c, [x, 0.76 + row * 0.34 + tall / 2, 0.1], [0, 0, 0], [0.08, tall, 0.08], 0.4)); } }
  put(part(block(W - 0.1, 0.42, 0.34, 0.08), dim(wood, 0.78), [0, 0.21, 0.17], [0, 0, 0], 1, 0.2, "#a87a4c"));
  for (let i = 0, n = Math.round(W / 0.36); i < n; i++) { const x = -W / 2 + 0.16 + ((i + 0.5) / n) * (W - 0.32), c = GOODS[(i * 3 + k) % GOODS.length]; put(part(tube(1, 0.8, 11), "#a5814e", [x, 0.47, 0.2], [0, 0, 0], [0.15, 0.1, 0.12], 0.2)); put(part(ball(9, 6), c, [x, 0.52, 0.2], [0, 0, 0], [0.13, 0.09, 0.1], 0.4)); }
  if (!arch) for (let i = 0; i < 3; i++) put(part(block(0.09, H - 0.04, 0.05, 0.1), wood, [-W / 2 + 0.06 + i * 0.085, H / 2, 0.05 + i * 0.012], [0, 0, 0], 1, 0.24));
  w.glass(f.pin(part(ball(8, 6), "#ffdf9a", [W * 0.24, H - 0.24, 0.12], [0, 0, 0], 0.055, 0.6), u, y), true);
}
const board = (w: Works, f: Face, u: number, y: number, W: number, c: string) => { w.add(f.pin(part(block(W, 0.24, 0.07, 0.16), "#5d3f2a", [0, 0, 0.06], [0, 0, 0], 1, 0.2), u, y), f.pin(part(block(W - 0.09, 0.16, 0.05, 0.12), c, [0, 0, 0.09], [0, 0, 0], 1, 0.3), u, y)); for (let i = 0, n = Math.round((W - 0.3) / 0.13); i < n; i++) if (w.r(i, u * 5) > 0.14) w.add(f.pin(part(block(0.075, 0.075, 0.02, 0.2), "#f6ecd2", [-(W - 0.3) / 2 + ((i + 0.5) / n) * (W - 0.3), 0, 0.12], [0, 0, 0], 1, 0.3), u, y)); };
/** A turned post on a stone foot, a bracket either side of its head. */
function pillar(w: Works, x: number, z: number, y0: number, y1: number, wood: string, foot = STONE) {
  w.box(0.26, 0.16, 0.26, x, y0 + 0.08, z, foot);
  w.rod(v(x, y0 + 0.14, z), v(x, y1 - 0.02, z), 0.085, wood, { end: 0.07, sides: 12, top: dim(wood, 1.3) });
  for (const h of [0.24, 0.3, (y1 - y0) * 0.68]) w.add(part(ring(0.3, 14), dim(wood, 1.15), [x, y0 + h, z], [Math.PI / 2, 0, 0], 0.09, 0.35));
  for (const e of [-1, 1]) w.box(0.26, 0.08, 0.09, x + e * 0.15, y1 - 0.09, z, wood, { rot: [0, 0, e * 0.32] });
}
/** A fascia board cut in points. */
const valance = (w: Works, x0: number, x1: number, y: number, z: number, c: string) => { w.box(x1 - x0, 0.09, 0.05, (x0 + x1) / 2, y, z, c, { top: dim(c, 1.3) }); for (let i = 0, n = Math.round((x1 - x0) / 0.2); i < n; i++) w.add(part(cone(4), c, [x0 + ((i + 0.5) / n) * (x1 - x0), y - 0.09, z], [Math.PI, Math.PI / 4, 0], [0.1, 0.13, 0.035], 0.2)); };
/** A sloping stone eave on brackets, the length of a front. */
function chhajja(w: Works, f: Face, y: number, out: number, c: string) {
  w.add(f.pin(part(block(f.long + 0.24, 0.08, out + 0.1, 0.12), dim(c, 0.86), [0, 0, out / 2], [0.2, 0, 0], 1, 0.15, c), f.long / 2, y));
  for (let i = 0, n = Math.max(2, Math.round(f.long / 0.72)); i <= n; i++) w.add(f.pin(part(block(0.12, 0.22, out * 0.62, 0.3), dim(c, 0.8), [0, -0.17, out * 0.26], [-0.34, 0, 0], 1, 0.15), 0.1 + (i / n) * (f.long - 0.2), y));
}
/** A domed kiosk on four posts, for the corner of a roof. */
export function chhatri(w: Works, x: number, y: number, z: number, r: number, stone: string, cap: string) {
  w.box(r * 2.3, 0.14, r * 2.3, x, y + 0.07, z, stone);
  for (const [i, k] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) w.rod(v(x + i * r * 0.8, y + 0.12, z + k * r * 0.8), v(x + i * r * 0.8, y + 0.12 + r * 1.7, z + k * r * 0.8), 0.07, stone, { sides: 8 });
  const top = y + 0.12 + r * 1.7;
  w.box(r * 2.9, 0.07, r * 2.9, x, top + 0.02, z, dim(stone, 0.86), { top: stone }); w.box(r * 2.1, 0.1, r * 2.1, x, top + 0.1, z, stone);
  dome(w, x, top + 0.13, z, r * 0.98, r * 1.25, { finish: "plaster", tones: [cap, C(cap).lerp(C("#ffffff"), 0.3).getStyle()], line: (q) => (q < 0.3 ? 0.94 + 0.1 * Math.sin((q / 0.3) * Math.PI * 0.6) : 1.03 * Math.sqrt(Math.max(0, 1 - ((q - 0.3) / 0.7) ** 2))) });
  w.rod(v(x, top + r * 1.3, z), v(x, top + r * 1.3 + 0.32, z), 0.03, "#d9b04a", { end: 0.008, sides: 6, gloss: 0.8 }); w.add(part(ball(8, 6), "#e2bb55", [x, top + r * 1.36 + 0.06, z], [0, 0, 0], 0.06, 0.8));
}

/** The wet west coast: laterite under limewash, a tiled pent over the shops and a deep tiled roof. */
function canara(w: Works, t: Site) {
  const s = [{ wall: WASH.lime, wood: WOOD.green, tile: TILE }, { wall: WASH.cream, wood: WOOD.brown, tile: TILE, bare: true }, { wall: WASH.blue, wood: WOOD.teak, tile: OLDTILE }][which(t)] ?? { wall: WASH.lime, wood: WOOD.green, tile: TILE };
  const two = t.storeys > 1, b = plot(t, 0.62), H = 2.05, H1 = 1.75, j: Joinery = { frame: dim(s.wood, 0.8), leaf: s.wood, stone: s.wall }, W = b.x1 - b.x0, xm = (b.x0 + b.x1) / 2;
  const g = storey(w, b, 0, H, s.bare ? "ashlar" : "plaster", s.bare ? LATERITE : s.wall);
  flanks(w, g, 0, H, j);
  for (const [k, q] of units(t, W, 2.9).entries()) {
    if (q.home) { door3(w, g.front, q.mid, 0.02, "double", { ...j, frame: s.wood }, { W: 0.95, H: 1.24, step: LATERITE }); for (const e of [q.a + 0.45, q.b - 0.45]) if (Math.abs(e - q.mid) > 0.95) window3(w, g.front, e, 0.62, 0.5, 0.75, "slats", j, k); }
    else { shop(w, g.front, q.mid, 0.12, q.b - q.a - 0.5, 1.36, s.wood, k); w.box(q.b - q.a - 0.3, 0.16, 0.62, b.x0 + q.mid, 0.06, b.z1 + 0.3, LATERITE, { top: dim(LATERITE, 1.25) }); }
    for (const u of [q.a, q.b]) pillar(w, b.x0 + Math.min(W - 0.12, Math.max(0.12, u)), b.z1 + 0.56, 0, 1.52, s.wood, LATERITE);
  }
  if (two) {
    roof(w, { x0: b.x0 - 0.1, x1: b.x1 + 0.1, z0: b.z1 - 0.02, z1: b.z1 + 0.56, y: 1.54 }, tiled(s.tile, { form: "shed", pitch: 0.52, over: 0.24, rafters: false }), { finish: "plaster", tone: s.wall });
    valance(w, b.x0 - 0.1, b.x1 + 0.1, 1.44, b.z1 + 0.78, s.wood);
    const f = storey(w, b, H, H1, "plaster", s.wall);
    flanks(w, f, H, H1, j);
    for (let i = 0, n = Math.max(2, Math.round(W / 1.02)); i < n; i++) window3(w, f.front, ((i + 0.5) / n) * W, H + 0.42, 0.42, 1.0, "shutter", j, i);
  }
  const y = two ? H + H1 : H, top: Box = two ? b : { ...b, z1: b.z1 + 0.5 };
  roof(w, { ...top, y }, tiled(s.tile, { over: 0.46, pitch: 0.58 }), { finish: "plaster", tone: s.wall });
  valance(w, top.x0 - 0.4, top.x1 + 0.4, y - 0.12, top.z1 + 0.44, s.wood);
  if (two && W > 6.4) {
    // A boarded gable, louvred to let the heat out.
    const z = b.z1 + 0.36, h = 1.05, gw = 2.3;
    roof(w, { x0: xm - gw / 2, x1: xm + gw / 2, z0: b.z1 - 1.4, z1: z, y: y + 0.02 }, tiled(s.tile, { form: "front", pitch: h / (gw / 2), over: 0.16, verge: 0.14, rafters: false, barge: s.wood }), { finish: "plaster", tone: s.wall });
    for (let i = 0; i < 5; i++) w.box(gw * (0.72 - i * 0.14), 0.09, 0.05, xm, y + 0.14 + i * 0.15, z + 0.03, s.wood, { rot: [0.4, 0, 0] });
  }
}

/** Bombay and the mill towns: single rooms on open timber galleries, over shops. */
function chawl(w: Works, t: Site) {
  const s = [{ wall: WASH.ochre, wood: WOOD.green, tile: TILE }, { wall: WASH.cream, wood: WOOD.brown, tile: OLDTILE }, { wall: WASH.green, wood: WOOD.teak, tile: TILE }][which(t)] ?? { wall: WASH.ochre, wood: WOOD.green, tile: TILE };
  const b = plot(t), H = 2.0, H1 = 1.62, deep = 0.66, W = b.x1 - b.x0, j: Joinery = { frame: dim(s.wood, 0.85), leaf: s.wood, stone: s.wall }, end = W > 5.6 ? 1.05 : 0, n = Math.max(2, t.storeys), g = storey(w, b, 0, H, "plaster", s.wall);
  flanks(w, g, 0, H, j); band(w, b, H - 0.05, 0.12, 0.07, dim(s.wall, 1.12).getStyle());
  for (const [k, q] of units(t, W, 2.7).entries()) {
    if (q.home) { w.add(g.front.pin(part(block(1.1, 1.62, 0.05, 0.03), DARK, [0, 0.81, 0], [0, 0, 0], 1, 0.1), q.mid, 0)); for (let i = 0; i < 5; i++) w.add(g.front.pin(part(block(0.96 - i * 0.05, 0.12, 0.16, 0.1), STONE, [0, 0.08 + i * 0.2, 0.12 - i * 0.02], [0, 0, 0], 1, 0.15), q.mid, 0)); for (const e of [-1, 1]) w.add(g.front.pin(part(block(0.12, 1.7, 0.14, 0.14), s.wood, [e * 0.6, 0.85, 0.05], [0, 0, 0], 1, 0.2), q.mid, 0)); w.add(g.front.pin(part(block(1.36, 0.13, 0.16, 0.14), s.wood, [0, 1.7, 0.05], [0, 0, 0], 1, 0.2), q.mid, 0)); }
    else { shop(w, g.front, q.mid, 0.12, q.b - q.a - 0.42, 1.36, s.wood, k); board(w, g.front, q.mid, 1.68, q.b - q.a - 0.6, ["#7a2f2a", "#274a6d", "#2f5d46"][(k + w.seed) % 3]); w.box(q.b - q.a - 0.2, 0.12, 0.3, b.x0 + q.mid, 0.05, b.z1 + 0.12, STONE); }
  }
  let y = H;
  for (let i = 1; i < n; i++, y += H1) {
    const inner: Box = { ...b, z1: b.z1 - deep }, f = storey(w, inner, y, H1, "plaster", dim(s.wall, 0.9).getStyle()), gx0 = b.x0 + end, gx1 = b.x1 - end, gw = gx1 - gx0, z = b.z1 - 0.07;
    flanks(w, f, y, H1, j);
    if (end) for (const [x0, x1] of [[b.x0, gx0], [gx1, b.x1]]) { const e = storey(w, { x0, x1, z0: inner.z1 - 0.1, z1: b.z1 }, y, H1, "plaster", s.wall); window3(w, e.front, (x1 - x0) / 2, y + 0.42, 0.42, 0.86, "shutter", j, i * 3 + x0); }
    for (let k = 0, m = Math.max(1, Math.round(gw / 1.55)); k < m; k++) { const u = gx0 - b.x0 + ((k + 0.3) / m) * gw, open = w.r(k, i + 40) > 0.4; if (open) { w.add(f.front.pin(part(block(0.56, 1.2, 0.04, 0.03), DARK, [0, 0.6, 0.01], [0, 0, 0], 1, 0.1), u, y + 0.06)); w.add(f.front.pin(part(block(0.5, 1.2, 0.05, 0.08), s.wood, [0.5, 0.6, 0.12], [0, 0.9, 0], 1, 0.2), u, y + 0.06)); } else door3(w, f.front, u, y + 0.06, "plank", { ...j, leaf: s.wood }, { W: 0.56, H: 1.2 }); window3(w, f.front, u + (gw / m) * 0.46, y + 0.56, 0.42, 0.56, "casement", j, k + i * 7); }
    // The deck, its rail and posts, and a line of washing on some floors.
    w.box(gw + 0.1, 0.13, deep + 0.12, (gx0 + gx1) / 2, y + 0.02, b.z1 - deep / 2 + 0.02, dim(s.wood, 0.9), { top: dim("#a57b50", 1) });
    for (const h of [0.66, 0.12]) w.box(gw, 0.07, 0.07, (gx0 + gx1) / 2, y + h, z, s.wood, { top: dim(s.wood, 1.35) });
    for (let k = 0, m = Math.round(gw / 0.17); k < m; k++) w.rod(v(gx0 + ((k + 0.5) / m) * gw, y + 0.12, z), v(gx0 + ((k + 0.5) / m) * gw, y + 0.66, z), 0.024, s.wood, { sides: 6 });
    for (let k = 0, m = Math.max(1, Math.round(gw / 1.55)); k <= m; k++) { const x = gx0 + 0.05 + (k / m) * (gw - 0.1); w.box(0.12, H1 - 0.06, 0.12, x, y + H1 / 2, z, s.wood, { top: dim(s.wood, 1.3) }); for (const e of [-1, 1]) if ((k || e > 0) && (k < m || e < 0)) w.box(0.3, 0.07, 0.07, x + e * 0.15, y + H1 - 0.2, z, s.wood, { rot: [0, 0, e * 0.72] }); }
    valance(w, gx0, gx1, y + H1 - 0.06, z + 0.06, s.wood);
    if (w.r(i, 51) > 0.35) for (let k = 0; k < 3; k++) { const x = gx0 + (0.2 + w.r(k, i + 52) * 0.6) * gw, c = [CLOTH.indigo, "#f1e7d2", CLOTH.madder, CLOTH.turmeric][(k + i + w.seed) % 4]; w.cloth(part(block(0.34, 0.42, 0.03, 0.1), c, [x, y + 0.48, z + 0.06], [0, 0, 0], 1, 0.12), (_x, py) => Math.max(0, (y + 0.68 - py) / 0.42) * 0.5); }
  }
  roof(w, { ...b, y }, tiled(s.tile, { over: 0.4, pitch: 0.52 }), { finish: "plaster", tone: s.wall });
}

type Plain = { wall: string; fin?: Finish; trim: string; wood: string; cloth: string[] };
/** A boxed timber balcony on brackets, three arched lights over panels. */
function oriel(w: Works, f: Face, u: number, y: number, s: Plain) {
  const put = (g: Parameters<Works["add"]>[0]) => w.add(f.pin(g, u, y)), W = 1.5, D = 0.42;
  for (const e of [-1, 0, 1]) put(part(block(0.12, 0.3, 0.34, 0.3), dim(s.trim, 0.85), [e * 0.55, -0.16, 0.16], [-0.5, 0, 0], 1, 0.15));
  put(part(block(W, 1.24, D, 0.03), s.wood, [0, 0.62, D / 2], [0, 0, 0], 1, 0.2)); put(part(block(W + 0.1, 0.07, D + 0.08, 0.2), dim(s.wood, 1.3), [0, 0.46, D / 2 + 0.01], [0, 0, 0], 1, 0.25));
  for (const e of [-1, 0, 1]) { w.glass(f.pin(plate(0.36, 0.44, crown(0.36, "round"), 0.02, "#3a2c24", 0.3), u + e * 0.46, y + 0.52, D), w.r(e + 3, u * 9) < 0.7); put(part(block(0.36, 0.3, 0.03, 0.12), dim(s.wood, 0.75), [e * 0.46, 0.24, D + 0.01], [0, 0, 0], 1, 0.2)); }
  put(part(block(W + 0.34, 0.08, D + 0.3, 0.16), dim(s.trim, 0.9), [0, 1.3, D / 2 + 0.06], [0.16, 0, 0], 1, 0.15, s.trim));
}
/** The plains from Lahore to Patna: arched shops on a raised platform, a stone eave and a flat terrace. */
function bazaar(w: Works, t: Site) {
  const s: Plain = [{ wall: WASH.cream, trim: RED, wood: WOOD.green, cloth: [CLOTH.indigo, CLOTH.madder] }, { fin: "brick" as const, wall: "#a95540", trim: WASH.lime, wood: WOOD.blue, cloth: [CLOTH.turmeric, CLOTH.indigo] }, { wall: WASH.rose, trim: WASH.lime, wood: WOOD.teak, cloth: [CLOTH.turmeric, CLOTH.madder] }][which(t)] ?? { wall: WASH.cream, trim: RED, wood: WOOD.green, cloth: [CLOTH.indigo] };
  const fin = s.fin ?? "plaster", b = plot(t, 0.32), H = 2.15, H1 = 1.85, W = b.x1 - b.x0, j: Joinery = { frame: s.wood, leaf: s.wood, stone: s.trim }, g = storey(w, b, 0, H, fin, s.wall), all = units(t, W, 2.9);
  flanks(w, g, 0, H, j);
  for (const [k, q] of all.entries()) {
    const wide = q.b - q.a;
    if (q.home) door3(w, g.front, q.mid, 0.02, "ogee", { ...j, stone: s.trim }, { W: 0.95, H: 1.55, step: s.trim, lamp: true });
    else {
      shop(w, g.front, q.mid, 0.3, Math.min(wide - 0.7, 2.0), 1.6, s.wood, k, { trim: s.trim });
      w.box(wide - 0.24, 0.3, 0.46, b.x0 + (q.a + q.b) / 2, 0.14, b.z1 + 0.22, dim(s.trim, 0.86), { top: s.trim });
      if (w.r(k, 8) < 0.5) awning(w, g.front, q.mid, 1.9, wide - 0.5, 0.95, s.cloth[k % s.cloth.length], "#f1e6cc");
    }
  }
  chhajja(w, g.front, H + 0.02, 0.44, s.trim);
  let y = H;
  for (let i = 1; i < t.storeys; i++, y += H1) {
    const f = storey(w, b, y, H1, fin, s.wall); flanks(w, f, y, H1, j);
    for (const [k, q] of all.entries()) {
      const wide = q.b - q.a, mid = (q.a + q.b) / 2;
      if (i === 1 && wide > 2.3 && (k + w.seed) % 3 === 0) oriel(w, f.front, mid, y + 0.34, s);
      else for (let n = wide > 2.2 ? 2 : 1, e = 0; e < n; e++) { const u = q.a + ((e + 0.5) / n) * wide; window3(w, f.front, u, y + 0.42, 0.62, 1.08, "arch", j, k * 5 + e + i * 13); if (w.r(k * 3 + e, i + 70) < 0.6) for (const o of [-1, 1]) w.add(f.front.pin(part(block(0.3, 0.8, 0.05, 0.1), s.wood, [o * 0.47, 0.46, 0.09], [0, o * -0.5, 0], 1, 0.2), u, y + 0.42)); }
      w.add(f.front.pin(part(block(0.16, H1 - 0.12, 0.09, 0.12), s.trim, [0, H1 / 2, 0.03], [0, 0, 0], 1, 0.15), Math.max(0.08, q.a), y));
    }
    w.add(f.front.pin(part(block(0.16, H1 - 0.12, 0.09, 0.12), s.trim, [0, H1 / 2, 0.03], [0, 0, 0], 1, 0.15), W - 0.08, y));
    band(w, b, y + H1 - 0.05, 0.11, 0.08, s.trim);
  }
  terrace(w, b, y, { edge: "crenel", tone: s.fin ? "#d9c7a2" : dim(s.wall, 1.04).getStyle(), tall: 0.36, clutter: W > 5 ? ["room", "pots", "awning"] : ["hatch", "pots"] }, [fin, s.wall], s.wood);
}

/** Bengal: a plastered classical front, tall green shutters, an iron balcony, a balustrade. */
function calcutta(w: Works, t: Site) {
  const s = [{ wall: WASH.yellow, trim: WASH.lime, wood: WOOD.green, shops: 0.6 }, { wall: WASH.pink, trim: WASH.cream, wood: WOOD.green, shops: 0.6 }, { wall: WASH.lime, trim: WASH.cream, wood: WOOD.teal, shops: 0.8 }][which(t)] ?? { wall: WASH.yellow, trim: WASH.lime, wood: WOOD.green, shops: 0.6 };
  const b = plot(t, 0.3), H = 2.1, H1 = 2.0, W = b.x1 - b.x0, j: Joinery = { frame: s.trim, leaf: s.wood, stone: s.trim }, g = storey(w, b, 0, H, "plaster", s.wall), all = units(t, W, 2.9), iron = "#262a30";
  flanks(w, g, 0, H, j);
  for (const [k, q] of all.entries()) {
    const wide = q.b - q.a, shops = !q.home && w.r(k, 21) < s.shops;
    if (shops) { shop(w, g.front, q.mid, 0.12, wide - 0.7, 1.4, s.wood, k); board(w, g.front, q.mid, 1.72, wide - 0.8, ["#274a6d", "#7a2f2a", "#2f5d46"][(k + w.seed) % 3]); w.box(wide - 0.4, 0.14, 0.3, b.x0 + q.mid, 0.05, b.z1 + 0.14, STONE); continue; }
    if (q.home) { door3(w, g.front, q.mid, 0.02, "double", { frame: s.trim, leaf: s.wood, stone: s.trim }, { W: 1.0, H: 1.56, step: STONE, lamp: true }); for (const e of [-1, 1]) w.add(g.front.pin(part(block(0.2, 1.86, 0.14, 0.1), s.trim, [e * 0.78, 0.93, 0.05], [0, 0, 0], 1, 0.15), q.mid, 0)); w.add(g.front.pin(part(block(1.96, 0.16, 0.24, 0.12), s.trim, [0, 1.92, 0.08], [0, 0, 0], 1, 0.15), q.mid, 0)); }
    for (const e of [q.a + 0.55, q.b - 0.55]) if (!q.home || Math.abs(e - q.mid) > 1.2) window3(w, g.front, e, 0.62, 0.56, 0.95, "slats", { ...j, frame: s.trim }, k);
    // The ledge along the street wall where neighbours sit.
    for (const [a, z] of q.home ? [[q.a + 0.08, q.mid - 0.95], [q.mid + 0.95, q.b - 0.08]] : [[q.a + 0.08, q.b - 0.08]]) if (z - a > 0.4) w.box(z - a, 0.36, 0.3, b.x0 + (a + z) / 2, 0.17, b.z1 + 0.14, dim(s.wall, 0.86), { top: OXIDE });
  }
  let y = H; band(w, b, y, 0.16, 0.12, s.trim);
  for (let i = 1; i < t.storeys; i++, y += H1) {
    const f = storey(w, b, y, H1, "plaster", s.wall); flanks(w, f, y, H1, j);
    for (const [k, q] of all.entries()) {
      const wide = q.b - q.a, mid = (q.a + q.b) / 2, out = i === 1 && k === all.length >> 1;
      for (let n = wide > 2.2 ? 2 : 1, e = 0; e < n; e++) { const u = q.a + ((e + 0.5) / n) * wide, tall = out ? 1.5 : 1.3, foot = y + (out ? 0.1 : 0.3), ajar = w.r(k * 7 + e, i) > 0.6; w.add(f.front.pin(part(block(0.8, tall + 0.12, 0.08, 0.06), s.trim, [0, tall / 2, 0.02], [0, 0, 0], 1, 0.15), u, foot)); w.glass(f.front.pin(part(block(0.6, tall, 0.03, 0.04), "#2a2a30", [0, tall / 2, 0.06], [0, 0, 0], 1, 0.4), u, foot), w.r(k + e, i + 5) < 0.6); for (const o of [-1, 1]) { w.add(f.front.pin(part(block(0.31, tall * (ajar ? 0.5 : 1), 0.05, 0.06), dim(s.wood, 0.85), [o * 0.16, tall * (ajar ? 0.75 : 0.5), 0.09], [0, 0, 0], 1, 0.22), u, foot)); for (let r = 0, m = Math.round((tall * (ajar ? 0.5 : 1)) / 0.11); r < m; r++) w.add(f.front.pin(part(block(0.25, 0.035, 0.03, 0.2), dim(s.wood, 1.4), [o * 0.16, (ajar ? tall / 2 : 0) + (r + 0.5) * 0.11, 0.125], [0.5, 0, 0], 1, 0.25), u, foot)); } w.add(f.front.pin(part(block(1.02, 0.12, 0.2, 0.14), s.trim, [0, tall + 0.12, 0.08], [0, 0, 0], 1, 0.15), u, foot)); if (!out) w.add(f.front.pin(part(block(0.94, 0.08, 0.16, 0.16), s.trim, [0, -0.04, 0.08], [0, 0, 0], 1, 0.15), u, foot)); }
      w.box(0.24, H1 - 0.1, 0.14, b.x0 + Math.min(W - 0.12, Math.max(0.12, q.a)), y + H1 / 2, b.z1 + 0.03, dim(s.trim, 0.9), { top: s.trim }); if (k === all.length - 1) w.box(0.24, H1 - 0.1, 0.14, b.x1 - 0.12, y + H1 / 2, b.z1 + 0.03, dim(s.trim, 0.9), { top: s.trim });
      if (out) {
        const bw = wide - 0.3, put = (geo: Parameters<Works["add"]>[0]) => w.add(f.front.pin(geo, mid, y));
        put(part(block(bw + 0.1, 0.1, 0.62, 0.14), dim(STONE, 0.9), [0, 0.06, 0.3], [0, 0, 0], 1, 0.15, STONE)); for (const e of [-1, 1]) put(part(block(0.13, 0.36, 0.4, 0.3), STONE, [e * bw * 0.38, -0.16, 0.18], [-0.5, 0, 0], 1, 0.15));
        for (const [h, r] of [[0.74, 0.04], [0.16, 0.025]]) put(part(block(bw, r, 0.05, 0.2), iron, [0, h, 0.57], [0, 0, 0], 1, 0.6)); for (const e of [-1, 1]) put(part(block(0.04, 0.04, 0.56, 0.2), iron, [e * bw * 0.5, 0.74, 0.3], [0, 0, 0], 1, 0.6));
        for (let r = 0, m = Math.round(bw / 0.13); r <= m; r++) put(part(tube(1, 1, 5), iron, [-bw / 2 + (r / m) * bw, 0.44, 0.57], [0, 0, 0], [0.013, 0.6, 0.013], 0.6)); for (let r = 0, m = Math.round(bw / 0.4); r < m; r++) put(part(ring(0.16, 12), iron, [-bw / 2 + ((r + 0.5) / m) * bw, 0.45, 0.585], [0, 0, 0], 0.13, 0.6));
      }
    }
    band(w, b, y + H1 - 0.04, 0.15, 0.13, s.trim);
  }
  terrace(w, b, y, { edge: "balustrade", tone: s.trim, tall: 0.42, clutter: W > 5 ? ["room", "plant"] : ["hatch", "plant"] }, ["plaster", s.wall], s.wood);
}

/** The Tamil and Telugu country: a raised verandah on turned pillars, under sloping tile. */
function thinnai(w: Works, t: Site) {
  const s = [{ wall: WASH.lime, wood: WOOD.brown, tile: OLDTILE, stripe: true, shops: 0.4 }, { wall: WASH.blue, wood: WOOD.teak, tile: TILE, shops: 0.5 }, { wall: WASH.yellow, wood: WOOD.green, tile: TILE, shops: 0.5 }][which(t)] ?? { wall: WASH.lime, wood: WOOD.brown, tile: OLDTILE, shops: 0.4 };
  const deep = Math.min(1.05, t.D * 0.32), b = plot(t, deep), H = 2.1, y0 = 0.42, W = b.x1 - b.x0, j: Joinery = { frame: dim(s.wood, 0.85), leaf: s.wood, stone: s.wall }, g = storey(w, b, 0, H, "plaster", s.wall), all = units(t, W, 3.4), zf = b.z1 + deep, du = all.find((q) => q.home)!.mid;
  flanks(w, g, 0, H, j);
  for (const [k, q] of all.entries()) {
    if (q.home || w.r(k, 21) > s.shops) { door3(w, g.front, q.mid, q.home ? 0.12 : y0, "double", { ...j, frame: s.wood }, { W: 0.9, H: q.home ? 1.5 : 1.25 }); for (const e of [q.a + 0.6, q.b - 0.6]) if (Math.abs(e - q.mid) > 0.85) window3(w, g.front, e, y0 + 0.42, 0.52, 0.66, "slats", j, k); }
    else { shop(w, g.front, q.mid, y0, q.b - q.a - 0.9, 1.22, s.wood, k); }
  }
  // The seat either side of the step, its top polished red.
  for (const [a, z] of [[0, du - 0.62], [du + 0.62, W]]) if (z - a > 0.35) {
    w.box(z - a, y0, deep, b.x0 + (a + z) / 2, y0 / 2, b.z1 + deep / 2, s.wall, { round: 0.05 }); w.box(z - a + 0.06, 0.07, deep + 0.08, b.x0 + (a + z) / 2, y0 + 0.02, b.z1 + deep / 2 + 0.02, OXIDE, { top: dim(OXIDE, 1.25), gloss: 0.5 });
    if ("stripe" in s && s.stripe) for (let u = a + 0.12; u < z - 0.1; u += 0.5) w.box(0.24, y0 - 0.05, 0.03, b.x0 + u + 0.12, y0 / 2 - 0.01, zf + 0.01, OXIDE);
  }
  for (let i = 0; i < 2; i++) w.box(1.18 - i * 0.1, 0.12, 0.34, b.x0 + du, 0.05 + i * 0.12, zf - 0.12 - i * 0.34, STONE);
  const posts = Math.max(2, Math.round(W / 1.7));
  for (let i = 0; i <= posts; i++) { const x = b.x0 + 0.16 + (i / posts) * (W - 0.32), step = Math.abs(x - b.x0 - du) < 0.6; pillar(w, step ? b.x0 + du + Math.sign(x - b.x0 - du || 1) * 0.72 : x, zf - 0.14, y0, H - 0.34, s.wood); }
  w.box(W + 0.1, 0.13, 0.14, 0, H - 0.3, zf - 0.14, s.wood, { top: dim(s.wood, 1.3) });
  roof(w, { x0: b.x0 - 0.06, x1: b.x1 + 0.06, z0: b.z1 - 0.02, z1: zf - 0.08, y: H - 0.24 }, tiled(s.tile, { form: "shed", pitch: 0.42, over: 0.3, rafters: true }), { finish: "plaster", tone: s.wall });
  if (t.storeys < 2) { roof(w, { ...b, y: H + 0.24 }, tiled(s.tile, { over: 0.2, pitch: 0.56, rafters: false }), { finish: "plaster", tone: s.wall }); const q = faces(b, H - 0.02, H + 0.26); for (const f of Object.values(q)) walling(w, f, "plaster", s.wall, { foot: false }); return; }
  let y = H; const up: Box = { ...b, z1: b.z1 - 0.06 };
  for (let i = 1; i < t.storeys; i++, y += 1.75) { const f = storey(w, up, y, 1.75, "plaster", s.wall); flanks(w, f, y, 1.75, j); for (let k = 0, n = Math.max(2, Math.round(W / 1.9)); k < n; k++) window3(w, f.front, ((k + 0.5) / n) * W, y + 0.56, 0.5, 0.86, "shutter", j, k); }
  terrace(w, up, y, { edge: "plain", tone: s.wall, tall: 0.32, clutter: ["hatch", "pots", "plant"] }, ["plaster", s.wall], s.wood);
}

/** Banks, halls and offices of the Raj: banded arches, a deep stone eave, domed kiosks at the corners. */
function saracenic(w: Works, t: Site) {
  const s = [{ fin: "ashlar" as const, wall: "#b4604a", band: RED, trim: BUFF }, { fin: "brick" as const, wall: "#a9543f", band: "#a9543f", trim: WASH.lime }, { fin: "ashlar" as const, wall: BUFF, band: RED, trim: "#ead7ac" }][which(t)] ?? { fin: "ashlar" as const, wall: "#b4604a", band: RED, trim: BUFF };
  const b = plot(t, 0.3), H = 2.45, H1 = 2.05, W = b.x1 - b.x0, bays = Math.max(3, Math.round(W / 2)) | 1, du = Math.min(W - 0.9, Math.max(0.9, t.door + W / 2));
  let y = 0;
  for (let i = 0; i < t.storeys; i++) {
    const h = i ? H1 : H, f = storey(w, b, y, h, s.fin, s.wall), aw = Math.min(1.3, W / bays - 0.55);
    for (const q of [f.front, f.back, f.left, f.right]) for (let k = 0, n = q === f.front ? bays : Math.max(1, Math.round(q.long / 2.1)); k < n; k++) {
      let u = ((k + 0.5) / n) * q.long; const door = q === f.front && i === 0 && Math.abs(u - du) < q.long / n / 2 + 1e-3; if (door) u = du;
      const foot = y + (i ? 0.34 : door ? 0.04 : 0.3), tall = i ? 0.82 : door ? 1.26 : 1.0, head = crown(aw, i ? "ogee" : "point");
      w.add(q.pin(plate(aw, tall, head, 0.03, DARK, 0.1), u, foot)); surround(w, q, u, foot, aw, tall, head, s.trim, 0.19, 0.07, true, s.band);
      if (door) door3(w, q, u, 0.04, "double", { frame: WOOD.teak, leaf: WOOD.teak, stone: s.trim }, { W: aw * 0.78, H: 1.3, step: STONE, lamp: true });
      else { w.glass(q.pin(part(block(aw * 0.84, tall * 0.92, 0.03, 0.03), "#2c4258", [0, tall * 0.5, 0.035], [0, 0, 0], 1, 0.7), u, foot), w.r(k, i + 60) < 0.55); for (const x of [-0.25, 0, 0.25]) w.add(q.pin(part(block(0.045, tall * 0.94, 0.05, 0.2), WOOD.teak, [x * aw * 1.6, tall * 0.5, 0.05], [0, 0, 0], 1, 0.2), u, foot)); if (i) { w.add(q.pin(part(block(aw + 0.1, 0.36, 0.08, 0.08), s.trim, [0, 0.18, 0.08], [0, 0, 0], 1, 0.15), u, foot)); for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) w.add(q.pin(part(ball(6, 5), DARK, [(r - 1.5) * aw * 0.22, 0.1 + c * 0.16, 0.125], [0, 0, 0], [0.05, 0.05, 0.012], 0.1), u, foot)); } }
    }
    y += h; if (i < t.storeys - 1) { band(w, b, y, 0.16, 0.09, s.trim); band(w, b, y - 0.2, 0.09, 0.04, s.band); }
  }
  const f = faces(b, y - 0.4, y); for (const q of Object.values(f)) chhajja(w, q, y - 0.02, 0.5, s.trim);
  terrace(w, b, y, { edge: "crenel", tone: s.trim, tall: 0.42 }, [s.fin, s.wall], WOOD.teak);
  for (const [x, z] of [[b.x0, b.z1], [b.x1, b.z1], [b.x0, b.z0], [b.x1, b.z0]] as const) { w.add(part(tube(1, 1.06, 12), dim(s.trim, 0.88), [x, y / 2 + 0.2, z], [0, 0, 0], [0.24, y + 0.4, 0.24], 0.15, s.trim)); for (let h = 0.7; h < y; h += 0.8) w.add(part(ring(0.2, 14), s.band, [x, h, z], [Math.PI / 2, 0, 0], 0.235, 0.2)); }
  const r = W > 6 ? 0.52 : 0.4, i = grow(b, -r - 0.14);
  for (const x of [i.x0, i.x1]) for (const z of [i.z1, ...(b.z1 - b.z0 > 3.4 ? [i.z0] : [])]) chhatri(w, x, y + 0.34, z, r, s.trim, WASH.lime);
  if (W > 9) chhatri(w, b.x0 + du, y + 0.44, i.z1, 0.74, s.trim, WASH.lime);
}

export const BAZAARS: [RegExp, (w: Works, t: Site) => void][] = [[/^mod-canara/, canara], [/^mod-chawl/, chawl], [/^mod-bazaar/, bazaar], [/^mod-calcutta/, calcutta], [/^mod-thinnai/, thinnai], [/^mod-saracenic/, saracenic]];
