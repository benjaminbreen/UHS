import * as THREE from "three";
import { faces, mass, raise, terrace, type Box, type Site, type Style } from "./assemble";
import { ball, cone, part, ring, tube, turned } from "./clay";
import { block, C, dim, Face, v, walling, type Works } from "./kit";
import { court, hall, MONUMENTS } from "./monuments";
import { awning, chimney, door3, window3 } from "./openings";
import { fanlight } from "./halls";
import { dome, roof, type RoofStyle } from "./roofs";
import { REED, SHINGLE, STRAW, styleFor, TERRACOTTA } from "./traditions";

type Build = (w: Works, t: Site) => void;
/** Whose way of building a workplace follows, from the region its name carries. */
const KIN: [RegExp, string][] = [
  [/sankore|sahel/, "africa-house-sahel"], [/westafrica|african/, "house-round"], [/swahili|dhow/, "africa-house-swahili"], [/meso|calmecac/, "meso-terrace-nahua"], [/ande|qullqa/, "andes-house-cusco"], [/japan|kura/, "eastasian-house-japanese"], [/sinitic|eastasian|academy|asian-arcade|junk|silk|east-(closed|open)|filature/, "eastasian-house-south-chinese"],
  [/south-asian|india|vihara|mughal|sri-lankan/, "southasian-house-north-indian"], [/seasia|bamboo|palm|stilt/, "seasia-house-malay"], [/pacific/, "pacific-house-polynesian"], [/colonial|mercado|sugar/, "casa-mexico"], [/roman|classical|alexandrian|macellum|fattoria|mediterranean|-med\b|arcade/, "casa-toscana"], [/adobe|ramada/, "house-mud"], [/eduba|karnak|egypt/, "westasian-house-nile"],
  [/persian|bimaristan|westasia/, "westasian-house-iranian"], [/fez/, "westasian-house-maghrebi"], [/ottoman|divan/, "euro-ottoman"], [/madrasa|bazaar|levant|west-asian|noria/, "westasian-house-levantine"], [/modern|ward|hospital|transit|ferry|wharf|brick-store|sawtooth|engine|boiler|victorian|capitol|beaux|glasshouse|bins|hydro|masonry|mews|university|guild|school/, "house-early-brick"], [/abbey|stone|lime-kiln|forge|glassworks|infirmary|foundry/, "house-early-stone"], [/./, "house-early-timber"],
];
export const kin = (family: string) => (KIN.find(([q]) => q.test(family)) as [RegExp, string])[1];
function localTrade(t: Site) {
  const { family: f, lat, lon } = t;
  if (/eastasian-store|sinitic|rice-kura|-east(?:-closed|-open)?$/.test(f)) {
    if (lon !== undefined && lon >= 130 && (lat ?? 35) > 27) return "eastasian-house-japanese";
    if (lon !== undefined && lon >= 125 && (lat ?? 35) > 34) return "eastasian-house-korean";
    return (lat ?? 30) >= 33 ? "eastasian-house-north-chinese" : "eastasian-house-south-chinese";
  }
  if (/masonry-store|forge-europe/.test(f) && lon !== undefined && lat !== undefined) {
    if (lon > 24 && lon < 36 && lat > 21 && lat < 32) return "westasian-house-nile";
    if ((t.year ?? 1800) < 550 && lat < 46) return "casa-toscana";
  }
  return kin(f);
}
const like = (w: Works, t: Site, more: Partial<Style> = {}): Style => ({ ...styleFor({ ...t, family: localTrade(t) }, w), wings: false, dormers: undefined, veranda: undefined, stilts: undefined, ...more });
const barrelOf = (w: Works, x: number, z: number, c = "#8a5f3e", s = 1, fill?: string) => { w.add(part(tube(0.9, 0.9, 14), c, [x, 0.38 * s, z], [0, 0, 0], [0.3 * s, 0.76 * s, 0.3 * s], 0.2, dim(c, 1.25)), part(ball(14, 8), c, [x, 0.38 * s, z], [0, 0, 0], [0.32 * s, 0.34 * s, 0.32 * s], 0.2)); for (const y of [0.16, 0.6]) w.add(part(ring(0.06, 16), "#3a3432", [x, y * s, z], [Math.PI / 2, 0, 0], 0.3 * s, 0.4)); if (fill) w.add(part(tube(1, 1, 14), fill, [x, 0.77 * s, z], [0, 0, 0], [0.25 * s, 0.04, 0.25 * s], 0.8)); };
const vat = (w: Works, x: number, z: number, R: number, stone: string, fill: string) => { w.add(part(tube(1, 1.06, 20), dim(stone, 0.8), [x, 0.2, z], [0, 0, 0], [R, 0.42, R], 0.12, stone), part(ring(0.12, 22), stone, [x, 0.42, z], [Math.PI / 2, 0, 0], R * 0.94, 0.15), part(tube(1, 1, 20), fill, [x, 0.4, z], [0, 0, 0], [R * 0.84, 0.05, R * 0.84], 0.9)); };
const shed = (w: Works, b: Box, h: number, r: RoofStyle, wood = "#7a5638") => { for (const x of [b.x0 + 0.1, (b.x0 + b.x1) / 2, b.x1 - 0.1]) for (const z of [b.z0 + 0.1, b.z1 - 0.1]) w.rod(v(x, 0, z), v(x, h, z), 0.085, dim(wood, 0.92), { top: wood }); for (const z of [b.z0 + 0.1, b.z1 - 0.1]) w.beam(v(b.x0, h, z), v(b.x1, h, z), 0.13, 0.15, wood, v(0, 1, 0)); roof(w, { ...b, y: h + 0.05 }, r); };
const fence = (w: Works, t: Site, c = "#8a6242") => { const X = t.W / 2 - 0.15, Z = t.D / 2 - 0.15, post = (x: number, z: number) => w.rod(v(x, 0, z), v(x, 0.78, z), 0.055, c, { sides: 6 }), n = Math.round(t.W / 1.3); for (let i = 0; i <= n; i++) { const x = -X + (i / n) * X * 2; post(x, -Z); if (Math.abs(x - t.door) > 1.3) post(x, Z); } for (const y of [0.34, 0.64]) { w.rod(v(-X, y, -Z), v(X, y, -Z), 0.03, c, { sides: 5 }); w.rod(v(-X, y, Z), v(t.door - 1.3, y, Z), 0.03, c, { sides: 5 }); w.rod(v(t.door + 1.3, y, Z), v(X, y, Z), 0.03, c, { sides: 5 }); } };
/** A yard with the house or shed its trade needs, and the thing it is for. */
function yard(w: Works, t: Site, what: (b: { x0: number; x1: number; z0: number; z1: number }) => void, ground = "#c49a68") {
  const s = like(w, t), W = t.W, D = t.D; w.box(W - 0.2, 0.06, D - 0.2, 0, 0, 0, dim(ground, 0.9), { top: ground, round: 0.02 });
  const bw = Math.min(8.4, W * 0.42), bd = Math.min(4.4, D * 0.42), b = { x0: -W / 2 + 0.5, x1: -W / 2 + 0.5 + bw, z0: -D / 2 + 0.45, z1: -D / 2 + 0.45 + bd }; mass(w, s, b, { storeys: 1, door: (b.x0 + b.x1) / 2 }); fence(w, t);
  if (t.D > 8 && !/^worksite-forge-/.test(t.family)) shed(w, { x0: b.x1 + 1.2, x1: Math.min(W / 2 - 0.5, b.x1 + 5.4), z0: -D / 2 + 0.6, z1: -D / 2 + 3.2 }, 1.95, { ...("edge" in s.roof ? { cover: "thatch" as const, tones: REED, pitch: 0.62, over: 0.3, thick: 0.2 } : { ...s.roof, form: "gable" as const, pitch: Math.min(0.7, s.roof.pitch), over: 0.3 }) });
  what({ x0: -W / 2 + 0.6, x1: W / 2 - 0.6, z0: b.z1 + 0.7, z1: D / 2 - 0.7 });
}
const kiln = (w: Works, x: number, z: number, R: number, c: string, tall = 1.25) => { dome(w, x, 0, z, R, R * tall, { finish: "brick", tones: [c, dim(c, 1.12).getStyle(), dim(c, 0.9).getStyle()], line: (q) => (1 - q ** 2.4) ** 0.62 * 0.9 + 0.1, rows: 12 }); w.rod(v(x, R * tall - 0.1, z), v(x, R * tall + 0.7, z), R * 0.2, c, { end: R * 0.16, sides: 12 }); w.add(part(ball(14, 9), "#1c1a22", [x, 0.34, z + R * 0.9], [0, 0, 0], [0.4, 0.5, 0.16]), part(ball(9, 7), "#ff8a2e", [x, 0.2, z + R * 0.97], [0, 0, 0], [0.24, 0.2, 0.1], 0.3)); for (let i = 0; i < 7; i++) w.add(part(tube(0.8, 0.8, 9), "#8a6242", [x + R + 0.3 + (i % 3) * 0.22, 0.11 + Math.floor(i / 3) * 0.2, z + 0.4], [Math.PI / 2, 0, 0], [0.11, 0.9, 0.11], 0.1, "#b58a5c")); };
/** Potters' drying beds. Flared lip, a hollow mouth and alternating storage and serving forms. */
function pots(w: Works, x: number, z: number, n: number, cs = ["#ab5330", "#c98452", "#93412a"]) {
  const jars = [
    turned([[0.095, 0], [0.17, 0.17], [0.16, 0.32], [0.078, 0.4], [0.09, 0.47], [0.065, 0.47], [0.067, 0.4], [0, 0.27]], 10),
    turned([[0.09, 0], [0.17, 0.13], [0.19, 0.24], [0.16, 0.24], [0.142, 0.14], [0, 0.035]], 10),
  ];
  for (let i = 0; i < n; i++) {
    const body = w.pick(cs, i + 22), px = x + (i % 4) * 0.44, pz = z + Math.floor(i / 4) * 0.44;
    w.add(part(jars[(i + 1) % 3 ? 0 : 1], dim(body, 0.68), [px, 0.03, pz], [0, 0, 0], 0.84 + w.r(110, i) * 0.28, 0.32, dim(body, 1.25)));
  }
}
/** A round highland store. Stone drum, raised hatch, projecting sill, and a tuft
 * of grass tied over the meeting of the roof poles. */
function qullqa(w: Works, x: number, z: number, radius: number, k: number) {
  const h = 0.8 + radius * (0.72 + 0.14 * w.r(k, 230)), cap = radius * (1.11 + w.r(k, 231) * 0.22);
  const rock = w.pick(["#b0977f", "#b0a290", "#a4958d", "#baaa96"], k + 33);
  w.sheet("rubble").net(20, 3, (i, j) => {
    const a = -Math.PI * i / 10, r = radius * (1.03 - j * 0.02);
    return { p: v(x + r * Math.cos(a), h * j / 3, z + r * Math.sin(a)), uv: [i * r * 0.31, h * j / 3], c: dim(rock, [0.59, 1.04, 1, 0.64][j]) };
  });
  dome(w, x, h, z, radius + 0.12, cap, { finish: "thatch", tones: w.r(k, 232) > 0.5 ? STRAW : REED, line: (q) => 1 - q * 0.95, courses: radius > 1 ? 3 : 2, lip: 0.12 });
  w.add(part(tube(0.12, 0.08, 8), "#826039", [x, h + cap + 0.035, z], [0, 0, 0], [1, 0.2, 1], 0.1, "#e6ba6e"));
  const front = z + radius, width = Math.min(0.66, radius * 0.58);
  w.box(width, 0.55, 0.09, x, h * 0.54, front, "#2f201c");
  for (const sign of [-1, 1]) {
    w.box(0.13, 0.58, 0.16, x + sign * width / 2, h * 0.54, front + 0.01, rock, { rot: [0, 0, sign * 0.105] });
    w.box(width + 0.31, 0.11, 0.18, x, h * 0.54 + sign * 0.31, front + 0.02, dim(rock, 0.8), { top: dim(rock, 1.21) });
  }
}
/** The thread rises out of the basin to a hand-turned reel. */
function silkReel(w: Works, x: number, z: number) {
  const wood = "#814429", light = "#c4874b", silk = "#f4de94";
  w.box(1.95, 0.13, 0.71, x, 0.19, z, wood, { top: light });
  for (const e of [-1, 1]) {
    w.box(0.14, 1.52, 0.21, x + e * 0.72, 0.8, z, wood, { top: light });
    w.box(0.2, 0.16, 0.88, x + e * 0.72, 0.1, z, wood);
    for (let i = 0; i < 3; i++) w.box(0.065, 1.03, 0.075, x + e * 0.56, 1.17, z, light, { rot: [i * Math.PI / 3, 0, 0] });
  }
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    w.box(1.18, 0.08, 0.08, x, 1.17 + 0.49 * Math.cos(angle), z + 0.49 * Math.sin(angle), wood);
  }
  for (const dx of [-0.33, 0, 0.33]) {
    w.add(part(tube(0.53, 0.53, 6), "#caa25e", [x + dx, 1.17, z], [0, 0, Math.PI / 2], [1, 0.24, 1], 0.55, silk));
    w.rod(v(x + dx, 1.17, z + 0.48), v(x + dx * 0.55, 0.47, z + 0.67), 0.011, silk, { sides: 4 });
  }
  w.rod(v(x - 0.93, 1.17, z), v(x + 0.99, 1.17, z), 0.063, wood);
  w.box(0.08, 0.32, 0.08, x + 0.97, 1.03, z, wood);
  w.box(0.29, 0.07, 0.07, x + 1.07, 0.89, z, light);
  // Low, wide vessel set on a clay firebox.
  w.add(part(tube(0.4, 0.46, 12), "#8b5340", [x, 0.16, z + 0.66], [0, 0, 0], [1, 0.28, 1]));
  w.add(part(tube(0.48, 0.37, 12), "#584749", [x, 0.39, z + 0.66], [0, 0, 0], [1, 0.23, 1], 0.51, "#987450"));
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4, r = 0.052 * i;
    w.add(part(ball(7, 5), "#d6b677", [x + Math.cos(a) * r, 0.52, z + 0.66 + Math.sin(a) * r], [0, a, 0], [0.091, 0.054, 0.054], 0.14, "#fff6d6"));
  }
}

/** Goods on the loading apron use the same batch as the building's joinery. */
function goods(w: Works, x: number, z: number, label: string, width: number) {
  if (/silk|sericulture|cocoon/i.test(label)) { silkReel(w, x, z - 0.32); return; }
  const timber = /timber|board|mast|charcoal|iron|smith/i.test(label);
  if (timber || /stone|mortar/i.test(label)) {
    const tone = timber ? "#976039" : "#b09f89";
    for (let i = 0; i < 6; i++) {
      const row = i < 3 ? 0 : i < 5 ? 1 : 2;
      w.box(width * (0.84 + 0.16 * w.r(19, i)), 0.18, 0.24, x, 0.12 + row * 0.19, z + [-1, 0, 1, -0.5, 0.5, 0][i] * 0.26, dim(tone, 0.77 + w.r(49, i) * 0.5), { top: dim(tone, 1.35) });
    }
    return;
  }
  if (/clay|wine|pottery/i.test(label)) { pots(w, x - 0.65, z - 0.21, 8); return; }
  if (/yarn|cotton|dye|weav|silk|laundry|cloth|linen|paper|wool|indigo|rag loft/i.test(label)) {
    const colors = /paper|linen|laundry/i.test(label) ? ["#d4ae76", "#f1ead6", "#dfccb1"] : /indigo/i.test(label) ? ["#253366", "#556f9d", "#dfbf86"] : ["#a62f28", "#df9e3d", "#1f535f", "#f2d9ac"];
    const span = Math.min(2.45, width);
    for (const end of [-1, 1]) w.rod(v(x + end * span / 2, 0, z), v(x + end * span / 2, 1.73, z), 0.053, "#795134", { sides: 6 });
    w.box(span + 0.2, 0.08, 0.09, x, 1.61, z, "#a3764b");
    for (let i = 0; i < 3; i++) {
      const px = x + (i - 1) * span / 3, bottom = 0.32 + w.r(88, i) * 0.31, c = colors[i];
      w.box(span * 0.275, 1.67 - bottom, 0.11, px, (bottom + 1.67) / 2, z, dim(c, 0.76), { top: c });
      w.box(span * 0.277, 0.095, 0.12, px, bottom + 0.15, z, colors[(i + 1) % colors.length]);
    }
    return;
  }
  const c = /salt/i.test(label) ? "#ece5d2" : w.pick(["#d2a365", "#dcbc82", "#bc804b"], 141);
  for (let i = 0; i < 3; i++) {
    const px = x + (i === 2 ? 0 : i - 0.5) * 0.56, y = i === 2 ? 0.69 : 0.27;
    w.box(0.56, 0.48, 0.67, px, y, z, dim(c, 0.8), { top: dim(c, 1.16), round: 0.36 });
    for (const e of [-1, 1]) w.box(0.048, 0.49, 0.68, px + e * 0.105, y, z, "#835332", { round: 0.35 });
  }
}

/** Leave a loading apron beside the real door. A single town can use the
 * same shell for several trades, so dress its working side from the site. */
const warehouse: Build = (w, t) => {
  const f = t.family, east = /eastasian|kura/.test(f), andes = /store-andes/.test(f);
  const loft = /timber-store|brick-store|masonry-store|wharf-store/.test(f) && (t.year ?? 1700) >= 1400;
  const half = t.W / 2 - 0.38, apron = t.D >= 4 ? (/silk|cocoon/i.test(t.label) ? 1.94 : 1.27) : 0.78, z = t.D / 2 - apron;
  const b = { x0: -half, x1: half, z0: -t.D / 2 + 0.35, z1: z };
  const door = THREE.MathUtils.clamp(t.door, -half + 1.02, half - 1.02);
  const e = door > 0 ? -1 : 1, bay = half - e * door - 1.12, mid = e * (half - bay / 2);
  const high = loft && (t.storeys > 1 || w.r(95) > 0.46), h = 2.55 + 0.43 * w.r(122);
  const s = like(w, t, {
    door: andes ? "trapezoid" : east || loft ? "double" : "plank", doorW: andes ? 1.16 : 1.48, doorH: 1.84,
    storey: h, loft: 1.87, low: undefined, win: "none", homely: false, shop: undefined, frame: undefined,
    jetty: undefined, stack: undefined, lamp: false, box: undefined, porch: undefined, cloth: undefined,
  });
  if (andes) {
    s.tone = w.pick(["#ab9a83", "#baa387", "#aa9790"], 128);
    s.joint = { frame: s.wood, stone: "#95867a" };
    if (!("edge" in s.roof)) s.roof = { ...s.roof, tones: w.r(22) < 0.53 ? STRAW : REED, pitch: 0.96 + w.r(91) * 0.29 };
  }
  if (east && !("edge" in s.roof)) s.roof = { ...s.roof, ornament: undefined, flick: Math.min(0.18, s.roof.flick ?? 0) };
  if (loft && /timber/.test(f)) { s.lower = ["boards", w.pick(["#84512e", "#996b48", "#6d5040"], 25)]; s.upper = ["planks", "#946645"]; }
  const top = mass(w, s, b, { storeys: high ? 2 : 1, door });
  const face = faces(b, 0, top.y).front;
  // Short barred openings high on a store, and a deep hood over its entrance.
  for (const side of [-1, 1]) {
    const run = half - side * door - 1.08;
    if (run < 1.12) continue;
    const count = run > 3.08 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const x = side * (half - run * ((i + 0.5) / count));
      window3(w, face, x + half, top.y - 1.06, andes ? 0.5 : 0.83, 0.48, andes ? "trapezoid" : "slats", s.joint, i + side * 10);
    }
  }
  if (high) {
    door3(w, face, door + half, h, "double", s.joint, { W: 1.28, H: 1.33 });
    w.box(0.14, 0.17, 1.29, door, top.y - 0.29, z + 0.5, s.wood);
    w.beam(v(door, top.y - 0.21, z + 0.24), v(door, top.y - 0.52, z + 0.88), 0.1, 0.09, s.wood, v(1, 0, 0));
    w.rod(v(door - 0.065, top.y - 0.47, z + 1.02), v(door + 0.065, top.y - 0.47, z + 1.02), 0.127, "#432e21");
    w.rod(v(door, top.y - 0.47, z + 1.1), v(door, 1.94, z + 1.1), 0.025, "#ba8650", { sides: 5 });
    w.add(part(ring(0.22, 10), "#443735", [door, 1.84, z + 1.1], [0, 0, 0], 0.11));
  } else if ((east || loft) && !("edge" in s.roof)) {
    const width = Math.min(1.18, half - Math.abs(door) + 0.13);
    roof(w, { x0: door - width, x1: door + width, z0: z - 0.02, z1: z + 0.73, y: 2.14 },
      { cover: s.roof.cover, tones: s.roof.tones, pitch: 0.39, over: 0.11, form: "shed", wood: s.wood });
    for (const side of [-1, 1]) {
      const x = door + side * (width - 0.14);
      w.beam(v(x, 1.65, z), v(x, 2.08, z + 0.6), 0.105, 0.1, s.wood, v(1, 0, 0));
      w.box(0.13, 0.14, 0.88, x, 2.06, z + 0.39, s.wood);
    }
  }
  if (bay > 1.8) goods(w, mid, z + apron * 0.59, t.label, bay - 0.22);
};

/** Two working rows with a clear passage. The round stores are grouped by
 * terrace, as at Huánuco Pampa, with a rectangular store at the rear. */
function terraceStores(w: Works, t: Site) {
  const step = (t.W - 1.4) / 4, r = Math.min(1.46, step * 0.36, t.D * 0.135);
  const back = -t.D * 0.27, front = t.D * 0.16;
  const b = { x0: -t.W / 2 + 0.94, x1: -0.42, z0: back - r, z1: back + r };
  mass(w, like(w, t, { storey: 2.1, door: "trapezoid", doorH: 1.54, win: "trapezoid", winW: 0.45, winH: 0.55, gap: 2.3 }), b, { door: (b.x0 + b.x1) / 2, storeys: 1 });
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * step;
    if (i > 1) qullqa(w, x, back, r, i);
    if (Math.abs(x - t.door) > r + 0.5) qullqa(w, x, front, r, i + 4);
    else goods(w, x + (x < 0 ? 1 : -1) * 0.92, front, "grain", 1.4);
  }
  pots(w, step / 2 - 0.58, back + r + 0.39, 4);
}

/** A rack across a working bay. The nave stays open to the street. */
function ironBench(w: Works, x: number, z: number) {
  const wood = "#73442b";
  for (const e of [-1, 1]) {
    w.box(0.19, 0.79, 0.8, x + e * 1.38, 0.4, z, wood);
    w.box(0.13, 1.97, 0.16, x + e * 1.38, 1.01, z - 0.4, wood);
  }
  w.box(3.61, 0.16, 1, x, 0.86, z, wood, { top: "#b78354" });
  w.box(3.22, 0.12, 0.16, x, 1.86, z - 0.4, wood, { top: "#b78354" });
  for (let i = 0; i < 5; i++) {
    const px = x - 1.04 + i * 0.51, y = 1.09 + 0.25 * w.r(219, i);
    w.rod(v(px, 1.93, z - 0.31), v(px - 0.11, y, z - 0.27), 0.045, i % 2 ? "#473f43" : "#b27841", { sides: 6 });
    w.box(i % 2 ? 0.15 : 0.4, 0.17, 0.14, px - 0.1, y, z - 0.26, "#393441", { top: "#817d78", gloss: 0.58 });
    w.box(1.2, 0.084, 0.089, x + (i % 2 ? 0.8 : -0.81), 0.98, z + 0.12 * (i - 1), "#48505e", { top: "#919498", gloss: 0.6 });
  }
}

const smithy: Build = (w, t) => yard(w, t, (b) => {
  const east = /sinitic/.test(t.family), shaft = /india|westafrica/.test(t.family);
  const x = b.x1 - 3.7, z = (b.z0 + b.z1) / 2 - 0.56, stone = "#8e7161", iron = "#443e3e";
  // Stockyard and covered tool bench behind the hearth, stone hardstanding
  // under the hot work, and a separate bin for the charcoal.
  const right = b.x1 - 0.4, left = x - 3.7, rear = -t.D / 2 + 0.82;
  const s = like(w, t);
  const cover: RoofStyle = "edge" in s.roof
    ? { cover: "thatch", tones: REED, over: 0.26, pitch: 0.59, thick: 0.17 }
    : { ...s.roof, form: "gable", over: 0.3, verge: 0.22, pitch: 0.55 };
  shed(w, { x0: left, x1: right, z0: rear, z1: rear + 3.15 }, 2.28, cover, s.wood);
  ironBench(w, left + 2.03, rear + 2.14);
  for (let j = 0; j < 4; j++) {
    const width = 0.92 + w.r(76, j) * 0.41;
    for (let k = 0; k < 4 - j; k++) w.box(width, 0.24, 0.42, right - 1.22, 0.15 + j * 0.24, rear + 0.61 + 0.43 * k, "#6f6867", { top: "#a4998d" });
  }
  w.box(6.55, 0.074, 3.8, x - 0.28, 0.04, z + 0.52, "#817264", { top: "#95816e" });
  for (let i = 0; i < 5; i++) {
    const radius = 0.46 + w.r(16, i) * 0.31;
    w.add(part(ball(9, 5), "#413839", [0.45 + (i % 3) * 1.13, 0.08, rear + 0.9 + (i > 2 ? 1 : 0)], [0, 0, 0], [radius, 0.62 + w.r(17, i) * 0.41, radius], 0.08, "#746057"));
  }
  for (let j = 0; j < 3; j++) {
    w.box(4.12, 0.17, 0.13, 1.5, 0.16 + j * 0.18, rear + 2.61, "#845329", { top: "#ad784d" });
    for (const end of [-0.5, 3.5]) w.box(0.12, 0.17, 2.5, end, 0.16 + j * 0.18, rear + 1.32, "#895d36");
  }
  ironBench(w, b.x0 + 6.4, z + 1.52);
  // Cutting stock and a low grinding wheel on a trestle.
  const wx = 0.31, wz = z - 0.44;
  for (const end of [-1, 1]) {
    w.box(0.16, 0.86, 0.26, wx + end * 0.28, 0.47, wz, "#775231");
    w.box(0.22, 0.14, 1.36, wx + end * 0.28, 0.13, wz, "#8d613f");
  }
  w.add(part(tube(0.61, 0.61, 18), "#736b60", [wx, 0.77, wz], [0, 0, Math.PI / 2], [1, 0.3, 1], 0.15, "#c1ae95"));
  w.rod(v(wx - 0.61, 0.77, wz), v(wx + 0.46, 0.77, wz), 0.069, iron);
  w.box(0.09, 0.38, 0.09, wx - 0.6, 0.91, wz, iron);
  goods(w, b.x0 + 2.4, z, "timber", 2.6);
  goods(w, b.x0 + 2, z + 1.13, "timber", 2);
  vat(w, x + 2.12, z + 0.54, 0.76, stone, "#5b848e");
  w.box(1.53, 0.58, 1.23, x, 0.32, z, "#67554c", { top: stone });
  w.box(1.62, 0.14, 1.31, x, 0.62, z, "#a08569", { top: "#62504b" });
  if (shaft) {
    dome(w, x, 0.64, z, 0.75, /india/.test(t.family) ? 1.36 : 2.08,
      { finish: "mud", tones: ["#aa6248", "#d88f5c"], rows: 6, line: (q) => 1 - q * 0.5 });
    w.box(0.58, 0.48, 0.28, x, 0.88, z + 0.61, "#442720");
    for (const e of [-1, 1]) w.rod(v(x + e * 1.04, 0.26, z + 0.52), v(x + e * 0.51, 0.81, z + 0.21), 0.105, "#bb845c");
  } else if (east) {
    w.box(1.59, 0.68, 0.72, x - 1.89, 0.37, z, "#8a502d", { top: "#bf824c" });
    for (const dx of [-2.53, -1.24]) w.box(0.083, 0.71, 0.76, x + dx, 0.37, z, "#513d2e");
    w.rod(v(x - 3.48, 0.43, z), v(x - 2.59, 0.43, z), 0.053, "#704834");
    w.box(0.082, 0.085, 0.5, x - 3.44, 0.43, z, "#795031");
    w.rod(v(x - 1.1, 0.3, z), v(x - 0.63, 0.72, z), 0.095, iron);
  } else {
    w.box(1.55, 1.34, 0.42, x, 1.25, z - 0.52, "#916451");
    for (let i = 0; i < 5; i++) w.box(1.68 - i * 0.25, 0.21, 1.35 - i * 0.18, x, 1.93 + i * 0.2, z - i * 0.07, dim(stone, 0.7 + i * 0.1));
    w.box(0.6, 1.2, 0.59, x, 3.4, z - 0.29, stone);
    w.box(0.81, 0.2, 0.78, x, 4.03, z - 0.29, "#a96345", { top: "#cf9777" });
  }
  for (let i = 0; i < 10; i++) {
    const dx = (i % 5 - 2) * 0.19, dz = (i < 5 ? 0 : 0.23) + (shaft ? 0.66 : 0.06);
    w.add(part(ball(7, 5), "#4d3533", [x + dx, 0.73, z + dz], [0, 0, 0], [0.14, 0.12, 0.13], 0.18, Math.abs(dx) < 0.3 ? "#ff8f26" : "#302b31"));
  }
  const ax = x - 1.09, az = z + 1.88;
  w.add(part(tube(0.33, 0.4, 10), "#77472e", [ax, 0.31, az], [0, 0, 0], [1, 0.58, 1], 0.09, "#b87c4d"));
  w.box(0.43, 0.29, 0.34, ax, 0.73, az, iron);
  w.box(0.76, 0.17, 0.4, ax, 0.94, az, iron, { top: "#837b77", gloss: 0.65 });
}, "#aa896d");

const pans: Build = (w, t) => yard(w, t, (b) => {
  const stepped = /andes/.test(t.family), rows = stepped ? 3 : 2, depth = (b.z1 - b.z0) / rows;
  const brine = stepped ? ["#ecd9c4", "#c89973", "#efd4ad", "#dbc8b4", "#98b2ac"] : ["#86b9c3", "#dfdac8", "#cce0d8"];
  for (let j = 0; j < rows; j++) {
    const h = stepped ? 0.24 + 0.23 * (rows - 1 - j) : 0.19;
    const count = Math.max(3, Math.round((b.x1 - b.x0) / 3.51) + (j % 2));
    const z = b.z0 + depth * (j + 0.5);
    let left = b.x0;
    for (let i = 0; i < count; i++) {
      const right = i === count - 1 ? b.x1 : b.x0 + ((i + 0.75 + w.r(i, 19 + j) * 0.52) / count) * (b.x1 - b.x0);
      const x = (left + right) / 2, width = right - left;
      const level = w.r(i, j + 85);
      w.box(width, h, depth, x, h / 2, z, "#9e7154", { top: "#cfa679" });
      w.box(width - 0.23, 0.051, depth - 0.23, x, h + 0.008, z, w.pick(brine, 224 + i + j * 31), { gloss: 0.78 });
      if (level > 0.57) {
        const r = 0.26 + 0.34 * level;
        w.add(part(cone(10), "#d7c7ac", [x + width * 0.21, h + r * 0.42, z + 0.21], [0, 0, 0], [r, r * 0.89, r], 0.16, "#fff9ed"));
      }
      left = right;
    }
  }
  goods(w, b.x1 - 3.26, -t.D / 2 + 2.6, "salt", 1.8);
  goods(w, b.x1 - 1.7, -t.D / 2 + 2.48, "salt", 1.8);
}, "#b98564");

function riceYard(w: Works, t: Site, b: Box) {
  const s = like(w, t, { door: "double", doorW: 1.76, wall: "plaster", tone: "#f6ebcf", lower: undefined, win: "slats", low: undefined, frame: undefined, winH: 0.63, gap: 2.45, storey: 2.93, lamp: false });
  const tile: RoofStyle = { cover: "east", tones: ["#4c505b", "#666978", "#868693"], pitch: 0.64, over: 0.43, sag: 0.1, flick: 0.17, rafters: true, wood: s.wood };
  mass(w, s, b, { storeys: 1, roof: tile, door: (b.x0 + b.x1) / 2 });
  const x0 = b.x1 + 1.28, x1 = t.W / 2 - 0.7;
  shed(w, { x0, x1, z0: b.z0, z1: b.z1 - 0.16 }, 2.14, tile, s.wood);
  for (let i = 0; i < 4; i++) {
    const x = x0 + 1.03 + i * 1.38;
    goods(w, x, b.z1 - 0.87 - w.r(209, i) * 0.5, "rice", 1.4);
  }
  for (let i = 0; i < 3; i++) {
    const x = x0 + 0.24 + i * 2;
    w.box(1.82, 0.071, 2.56, x, 0.066, 2.16, "#a6804b", { top: "#cdaf70" });
    for (const e of [-1, 1]) w.box(0.09, 0.076, 2.5, x + e * 0.82, 0.069, 2.16, "#8c623b");
    w.add(part(ball(11, 5), "#bb864b", [x, 0.1, 2.08], [0, 0, 0], [0.74, 0.11 + w.r(33, i) * 0.26, 1.06], 0.1, "#f0d392"));
  }
  for (let i = 0; i < 3; i++) barrelOf(w, b.x0 + 0.78 + i * 0.76, b.z1 + 0.69);
}

const firing: Build = (w, t) => yard(w, t, (b) => {
  const z = (b.z0 + b.z1) / 2;
  for (const x of [b.x1 - 2.2, b.x1 - 6.2]) {
    w.add(part(tube(1, 1.1, 15), "#53372c", [x, 0.056, z], [0, 0, 0], [1.5, 0.064, 1.38], 0.12, "#684839"));
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      w.add(part(ball(7, 5), "#714f40", [x + 1.4 * Math.sin(a), 0.14, z + 1.28 * Math.cos(a)], [0, a, 0], [0.34, 0.14 + w.r(18, i) * 0.11, 0.23], 0.1, "#ac8a6a"));
    }
    pots(w, x - 0.66, z - 0.45, 12);
    for (let i = 0; i < 6; i++) {
      const dx = i < 3 ? -1 : 1, dz = (i % 3 - 1) * 0.54;
      w.rod(v(x + dx * 1.21, 0.1, z + dz), v(x + dx * 0.51, 0.67, z + dz - 0.12), 0.076, "#694232", { sides: 6 });
    }
  }
  shed(w, { x0: b.x0 + 0.4, x1: b.x0 + 5.5, z0: z - 1.2, z1: z + 1.2 }, 1.78, { cover: "thatch", tones: STRAW, over: 0.28, pitch: 0.8, thick: 0.21 });
  pots(w, b.x0 + 0.84, z - 0.52, 16, ["#d7b78c", "#ad7c5a"]);
  pots(w, b.x0 + 3.51, z - 0.52, 16);
}, "#b88a60");
const lines = (w: Works, x0: number, x1: number, z: number, cs: string[]) => { for (const x of [x0, x1]) w.rod(v(x, 0, z), v(x, 1.75, z), 0.05, "#7a5638"); w.rod(v(x0, 1.68, z), v(x1, 1.68, z), 0.025, "#7a5638", { sides: 5 }); const n = Math.round((x1 - x0) / 0.62); for (let i = 0; i < n; i++) { const g = new THREE.PlaneGeometry(0.52, 1.15, 3, 6); g.deleteAttribute("uv"); w.cloth(part(g, dim(cs[i % cs.length], 0.84), [x0 + ((i + 0.5) / n) * (x1 - x0), 1.08, z], [0, 0, 0], 1, 0.12, cs[i % cs.length]), (_x, y) => ((1.66 - y) / 1.15) * 1.6); } };
/** A boat on the stocks: strakes over ribs, the nearer the keel the narrower. */
function hull(w: Works, t: Site, lift: number, c: string, mast: boolean) {
  const L = Math.max(t.W, t.D) - 0.8, along = t.W > t.D, B = Math.min(t.W, t.D) * 0.32, s = w.sheet("planks"), at = (u: number, k: number, e: number) => { const beam = Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, u))) ** 0.55, y = lift + k * 1.05 + (1 - beam) * 0.5, x = e * B * beam * Math.sin((0.16 + k * 0.84) * Math.PI * 0.5), z = (u - 0.5) * L; return along ? v(z, y, -x) : v(x, y, z); };
  for (const e of [-1, 1]) s.net(16, 6, (i, j) => ({ p: at(i / 16, j / 6, e), uv: [j * 0.3, (i / 16) * L], c: C(c).multiplyScalar(0.78 + (j % 2) * 0.1 + j * 0.03) }), (e > 0) !== along); for (const e of [-1, 1]) for (let i = 0; i < 16; i++) w.rod(at(i / 16, 1.02, e), at((i + 1) / 16, 1.02, e), 0.06, dim(c, 1.15), { sides: 6 }); for (let i = 1; i < 7; i++) w.beam(at(i / 7, 0.72, -1), at(i / 7, 0.72, 1), 0.12, 0.05, dim(c, 1.1), v(0, 1, 0)); w.rod(at(0.02, 0, 0), at(0.98, 0, 0), 0.08, dim(c, 0.7));
  if (lift > 0.3) for (let i = 1; i < 5; i++) for (const e of [-1, 1]) { const p = at(i / 5, 0.5, e * 1.05), q = p.clone().setY(0); if (along) q.z += e * -0.4; else q.x += e * 0.4; w.rod(q, p, 0.05, "#8a6242", { sides: 6 }); } if (mast) w.rod(v(0, lift, 0), v(0, lift + 3.4, 0), 0.07, "#8a6242", { end: 0.04 });
}
const palace: [RegExp, Build][] = [
  [/karnak/, (w, t) => MONUMENTS.find(([q]) => q.source.includes("pylon"))![1](w, t)], [/sinitic|academy/, (w, t) => hall(w, t, { post: "#a63a2a", wall: /academy/.test(t.family) ? "#f3ecdc" : "#b5503a", tones: /academy/.test(t.family) ? ["#4d5358", "#60676c", "#747c80"] : ["#c79a3a", "#d9ae4e", "#b5872e"], tiers: t.W > 12 ? 2 : 1, rail: "#efe8d8", flick: 0.5, frame: "#7a2f22" })],
  [/meso|calmecac/, (w, t) => { const W = t.W - 0.7, D = t.D - 0.9; for (let i = 0; i < 2; i++) w.box(W - i * 0.7, 0.4, D - i * 0.7, 0, 0.2 + i * 0.4, 0, dim("#c9b89a", 0.86), { top: "#f4ead4", round: 0.04 }); for (let i = 0; i < 5; i++) w.box(2.4, 0.16, 0.3, t.door, 0.72 - i * 0.16, D / 2 - 0.5 + i * 0.26, "#d9c9ac"); const s = styleFor({ ...t, family: "meso-terrace-nahua" }, w); mass(w, { ...s, plinth: false }, { x0: -W / 2 + 0.7, x1: W / 2 - 0.7, z0: -D / 2 + 0.6, z1: D / 2 - 1.3 }, { storeys: 1, y: 0.8, door: t.door }); for (const x of [-W / 2 + 0.5, W / 2 - 0.5]) { w.add(part(tube(1.2, 0.8, 10), "#8f8578", [x, 1.15, D / 2 - 0.8], [0, 0, 0], [0.22, 0.66, 0.22], 0.15), part(ball(8, 6), "#ff9a3c", [x, 1.6, D / 2 - 0.8], [0, 0, 0], [0.15, 0.2, 0.15], 0.2)); } }],
  [/african|sankore/, (w, t) => MONUMENTS.find(([q]) => q.source.includes("sahel"))![1](w, t)], [/divan|madrasa|mughal/, (w, t) => { const s = like(w, t, { corner: undefined, jetty: undefined, frame: undefined, wall: "ashlar", tone: "#e0cda4", lower: undefined, win: "arch", winH: 1.1, door: "portal", stone: "#efe2c0", roof: { edge: "stepped", tone: "#efe2c0" } }); raise(w, s, { ...t, storeys: 1 }); const n = t.W > 12 ? 3 : 1; for (let i = 0; i < n; i++) { const R = i === n >> 1 ? 1.5 : 1, x = (i - (n - 1) / 2) * t.W * 0.3; w.add(part(tube(1, 1, 18), "#e0cda4", [x, 2.85, -0.3], [0, 0, 0], [R, 0.8, R], 0.15)); dome(w, x, 3.2, -0.3, R * 1.04, R, { finish: "plaster", tones: ["#7f98a6", "#93abb7"], line: (q) => Math.sqrt(Math.max(0, 1 - q * q)) }); } }],
  [/eduba|vihara/, (w, t) => raise(w, like(w, t, { porch: "arcade" }), { ...t, storeys: 1 })], [/abbey|university/, (w, t) => { const s = like(w, t, { wall: "ashlar", tone: "#cdbf9f", win: "lancet", winH: 1.25, corner: "quoin", stone: "#e3d8be", wings: true, porch: undefined, door: "portal" }); raise(w, s, { ...t, storeys: t.W > 12 ? 2 : 1 }); if (t.W > 12) { const x = Math.sign(t.door || 1) * -t.W * 0.22, b = { x0: x - 1, x1: x + 1, z0: -1.2, z1: 0.8 }, f = faces(b, 2, 7); for (const q of Object.values(f)) { walling(w, q, "ashlar", "#cdbf9f"); window3(w, q, 1, 5.4, 0.7, 1.1, "lancet", s.joint, 2); } terrace(w, b, 7, { edge: "crenel", tone: "#e3d8be" }, ["ashlar", "#cdbf9f"], "#5a4030"); } }],
  [/colonial/, (w, t) => raise(w, like(w, t, { porch: "arcade", balcony: "iron", stone: "#efe0bf" }), { ...t, storeys: 2 })],
  [/forum|capitol|beaux|modern|alexandrian/, (w, t) => { const s = like(w, t, { wall: "ashlar", tone: "#e6dcc4", stone: "#f3ecda", win: /forum|alex/.test(t.family) ? "arch" : "sash", winH: 1.15, corner: "pilaster", cornice: "#f3ecda", string: "#f3ecda", porch: "portico", door: "bronze", roof: /forum|alex/.test(t.family) ? { cover: "barrel", tones: TERRACOTTA, pitch: 0.36, over: 0.26, form: "hip" } : { edge: "balustrade", tone: "#f3ecda" }, stack: undefined, box: undefined, jetty: undefined, frame: undefined }); raise(w, s, { ...t, storeys: t.W > 12 ? 2 : 1 }); if (/capitol|beaux/.test(t.family) && t.W > 12) { w.add(part(tube(1, 1.05, 22), "#e6dcc4", [0, 5.2, -0.4], [0, 0, 0], [1.7, 1.6, 1.7], 0.15, "#f3ecda")); for (let i = 0; i < 14; i++) w.rod(v(Math.cos(i * 0.449) * 1.85, 4.5, -0.4 + Math.sin(i * 0.449) * 1.85), v(Math.cos(i * 0.449) * 1.85, 5.9, -0.4 + Math.sin(i * 0.449) * 1.85), 0.1, "#f3ecda"); dome(w, 0, 6, -0.4, 1.8, 1.7, { finish: "plaster", tones: ["#efe8d8", "#f7f2e6"], line: (q) => Math.sqrt(Math.max(0, 1 - q * q)) }); w.rod(v(0, 7.6, -0.4), v(0, 8.5, -0.4), 0.16, "#f3ecda", { end: 0.05 }); } }],
];
const GREY = "#c9cccb", STEEL = "#8b979d";
const drum = (w: Works, x: number, z: number, R: number, H: number, c: string, cap: "flat" | "cone" | "ball" = "flat") => { w.add(part(tube(1, 1, 24), dim(c, 0.84), [x, H / 2, z], [0, 0, 0], [R, H, R], 0.35, c), part(cap === "ball" ? ball(20, 10) : cone(24), c, [x, cap === "ball" ? H : H + (cap === "cone" ? R * 0.34 : R * 0.1), z], [0, 0, 0], [R * 1.02, cap === "cone" ? R * 0.7 : cap === "ball" ? R * 0.5 : R * 0.2, R * 1.02], 0.4)); for (let y = 0.9; y < H; y += 0.9) w.add(part(ring(0.02, 26), dim(c, 0.7), [x, y, z], [Math.PI / 2, 0, 0], R * 1.005, 0.3)); for (let i = 0; i < H / 0.24; i++) w.box(0.26, 0.03, 0.03, x, 0.2 + i * 0.24, z + R + 0.07, "#5f686c"); };
const stack = (w: Works, x: number, z: number, H: number, c = "#a5624a") => { w.vent(x, H + 0.1, z, true); w.add(part(tube(0.72, 1, 18), dim(c, 0.84), [x, H / 2, z], [0, 0, 0], [0.62, H, 0.62], 0.14, c), part(ring(0.14, 18), dim(c, 0.7), [x, H - 0.1, z], [Math.PI / 2, 0, 0], 0.47, 0.2)); w.box(1.5, 0.9, 1.5, x, 0.45, z, dim(c, 0.8), { top: c, round: 0.06 }); };
/** Gable sheds side by side, their glazed ends to the street. */
const sheds = (w: Works, b: Box, h: number, wall: string, roofs: string[], pitch = 0.5) => { const W = b.x1 - b.x0, n = Math.max(2, Math.round(W / 3.4)), k = W / n; for (const q of Object.values(faces(b, 0, h))) walling(w, q, "brick", wall); const f = faces(b, 0, h).front; for (let i = 0; i < n; i++) { const g = new Face(v(b.x0 + i * k, 0, b.z1), v(b.x0 + (i + 1) * k, 0, b.z1), h, h + 0.02); walling(w, g, "brick", wall, { head: (u) => h + pitch * (k / 2) * (1 - Math.abs((2 * u) / k - 1)), foot: false, eave: false }); roof(w, { x0: b.x0 + i * k, x1: b.x0 + (i + 1) * k, z0: b.z0, z1: b.z1, y: h }, { cover: "metal", tones: roofs, pitch, over: 0.03, form: "front", verge: 0.14, barge: "#d9d2c2" }); if (i !== n >> 1) window3(w, f, (i + 0.5) * k, 0.9, k * 0.58, h - 1.5, "ribbon", { frame: "#4a5a60", stone: "#d9ccb0" }, i); } door3(w, f, ((n >> 1) + 0.5) * k, 0.02, "plank", { frame: "#4a4442", leaf: "#4f7480", stone: "#d9ccb0" }, { W: 1.9, H: Math.min(2.4, h - 0.3) }); };
const clock = (w: Works, f: Face, u: number, y: number, r: number) => { w.add(f.pin(part(tube(1, 1, 24), "#f7f2e2", [0, 0, 0.03], [Math.PI / 2, 0, 0], [r, 0.06, r], 0.3), u, y), f.pin(part(ring(0.12, 24), "#c9a24a", [0, 0, 0.06], [0, 0, 0], r * 1.04, 0.6), u, y), f.pin(part(block(r * 0.1, r * 0.72, 0.03, 0.2), "#2a2430", [0, r * 0.32, 0.09]), u, y), f.pin(part(block(r * 0.5, r * 0.1, 0.03, 0.2), "#2a2430", [r * 0.22, 0, 0.09]), u, y)); };
/** A row of posts carrying a canopy with a cut valance. */
const canopy = (w: Works, x0: number, x1: number, z0: number, z1: number, y: number, c: string, posts: string) => { const W = x1 - x0, n = Math.max(2, Math.round(W / 2)); w.box(W, 0.1, z1 - z0, (x0 + x1) / 2, y, (z0 + z1) / 2, dim(c, 0.86), { top: c, rot: [0.07, 0, 0] }); for (let i = 0; i <= n; i++) { const x = x0 + 0.2 + (i / n) * (W - 0.4); w.rod(v(x, 0, z1 - 0.2), v(x, y, z1 - 0.2), 0.06, posts, { sides: 8 }); for (const e of [-1, 1]) w.beam(v(x, y - 0.5, z1 - 0.2), v(x + e * 0.4, y - 0.08, z1 - 0.2), 0.05, 0.05, posts); } for (let i = 0, k = Math.round(W / 0.24); i < k; i++) w.box(0.17, 0.26 + (i % 2) * 0.07, 0.04, x0 + ((i + 0.5) / k) * W, y - 0.16, z1, i % 2 ? c : "#f6efdc"); };
const station: Build = (w, t) => {
  const W = t.W - 0.6, D = t.D - 0.6, s = like(w, t, { wall: "brick", tone: "#b0644c", stone: "#ecdfc4", win: "arch", winH: 1.2, corner: "quoin", string: undefined, box: undefined, homely: undefined, stack: ["brick", 2], roof: { cover: "slab", tones: ["#4f5b70", "#5f6e88", "#71829c"], pitch: 0.8, over: 0.3, barge: "#f4efe2" } });
  if (/postwar/.test(t.family)) {
    const b = { x0: -W / 2, x1: W * 0.2, z0: -D / 2 + 1, z1: D / 2 - 1.4 }, slab = { x0: W * 0.2, x1: W / 2, z0: -D / 2, z1: D / 2 - 1.8 };
    mass(w, { ...s, wall: "plaster", tone: "#cfcfc6", corner: undefined, stone: "#dcdad0", win: "ribbon", winW: 1.24, winH: 1.1, gap: 1.42, storey: 2, stack: undefined, plinth: "#9a9a94", door: "glass", roof: { edge: "plain", tone: "#d9d7cd", clutter: ["vent", "tank"] } }, slab, { storeys: 4 });
    for (const q of Object.values(faces(b, 0, 3.4))) { const n = Math.max(2, Math.round(q.long / 1.1)); w.glass(q.pin(part(block(q.long, 3.2, 0.05, 0.02), "#7fb4c8", [0, 1.7, -0.04], [0, 0, 0], 1, 0.9), q.long / 2, 0), false); for (let i = 0; i <= n; i++) w.add(q.pin(part(block(0.09, 3.3, 0.12, 0.1), "#e9ebe8", [0, 1.65, 0]), (i / n) * q.long, 0)); for (const y of [0.1, 2.2]) w.add(q.pin(part(block(q.long, 0.1, 0.12, 0.1), "#e9ebe8"), q.long / 2, y)); }
    w.box(b.x1 - b.x0 + 0.5, 0.34, D - 0.2, (b.x0 + b.x1) / 2, 3.6, 0.3, dim("#c9c7bd", 0.86), { top: "#e4e1d6", rot: [0.05, 0, 0] }); const x = W * 0.12; w.box(0.8, 6.4, 0.5, x, 3.2, D / 2 - 0.5, dim("#c9c7bd", 0.86), { top: "#dedbd0" }); clock(w, new Face(v(x - 0.4, 0, D / 2 - 0.24), v(x + 0.4, 0, D / 2 - 0.24), 0, 6), 0.4, 5.7, 0.34); return;
  }
  if (/terminus/.test(t.family)) {
    // Glazed vaults behind, their arched ends to the street between two pavilions.
    const pw = Math.min(3.4, W * 0.2), span = W - pw * 2, n = span > 9 ? 2 : 1, k = span / n, R = k / 2 - 0.1, h = 2.3, z1 = D / 2 - 0.9, z0 = -D / 2;
    for (let i = 0; i < n; i++) { const x = -span / 2 + (i + 0.5) * k, rise = Math.min(R, 2.9), y = (a: number) => h + Math.sin(a) * rise, sh = w.sheet("plaster"), nz = Math.max(3, Math.round((z1 - z0) / 1.2)); sh.net(18, nz, (a, j) => { const q = (a / 18) * Math.PI; return { p: v(x - Math.cos(q) * R, y(q), z1 - 0.3 - (j / nz) * (z1 - 0.3 - z0)), uv: [a * 0.3, j], c: a > 5 && a < 13 ? C("#a9cfda") : C("#7f8b92") }; }); for (let j = 0; j <= nz; j++) for (let a = 0; a < 12; a++) { const p = (q: number) => v(x - Math.cos(q) * (R + 0.03), y(q) + 0.03, z1 - 0.3 - (j / nz) * (z1 - 0.3 - z0)); w.rod(p((a / 12) * Math.PI), p(((a + 1) / 12) * Math.PI), 0.05, "#f1ecdf", { sides: 5 }); }
      const f = new Face(v(x - k / 2, 0, z1), v(x + k / 2, 0, z1), 0, h + rise + 0.5); walling(w, f, "ashlar", "#e3d5b2", { head: (u) => h + 0.7 + rise * Math.sqrt(Math.max(0.05, 1 - ((2 * u) / k - 1) ** 2)) }); fanlight(w, f, k / 2, h, R * 0.78, rise * 0.78);
      for (let a = 0, m = Math.max(2, Math.round(k / 1.7)); a < m; a++) door3(w, f, ((a + 0.5) / m) * k, 0.04, "double", { frame: "#5a4030", leaf: "#6a4a34", stone: "#ecdfc0" }, { W: 1.05, H: 1.8, step: "#ecdfc0" }); }
    for (const e of [-1, 1]) mass(w, { ...s, wall: "ashlar", tone: "#e3d5b2", corner: "pilaster", cornice: "#f1e8d2", string: "#f1e8d2", stack: undefined, roof: { cover: "lead", tones: ["#76838f", "#84919c", "#6a7884"], pitch: 1.3, over: 0.14, form: "hip" } }, { x0: e < 0 ? -W / 2 : W / 2 - pw, x1: e < 0 ? -W / 2 + pw : W / 2, z0: z1 - 3, z1: z1 + 0.25 }, { storeys: 2 });
    const top = h + Math.min(R, 2.9) + 0.6, x = 0, f = new Face(v(x - 0.8, 0, z1 + 0.2), v(x + 0.8, 0, z1 + 0.2), 0, top); w.box(1.6, 1.7, 0.6, x, top + 0.3, z1 - 0.1, dim("#e3d5b2", 0.88), { top: "#f1e8d2", round: 0.08 }); clock(w, f, 0.8, top + 0.36, 0.56); canopy(w, -span / 2 + 0.2, span / 2 - 0.2, z1, D / 2 - 0.05, 2.15, "#4f7f6a", "#3f5f54"); return;
  }
  const house = { x0: -W / 2, x1: -W / 2 + Math.min(4, W * 0.36), z0: -D / 2 + 1, z1: D / 2 - 1.1 }; mass(w, { ...s, win: "sash", winH: 1.1 }, house, { storeys: 2, door: undefined, roof: { ...(s.roof as RoofStyle), form: "front", pitch: 1 } }); mass(w, { ...s, storey: 2.7 }, { x0: house.x1 - 0.1, x1: W / 2, z0: -D / 2 + 1.4, z1: D / 2 - 1.5 }, { storeys: 1, door: Math.max(house.x1 + 1, t.door) }); canopy(w, house.x1 + 0.1, W / 2, D / 2 - 1.5, D / 2 - 0.1, 2.2, "#3f7f6a", "#3f5f54"); const c = (house.x0 + house.x1) / 2; clock(w, new Face(v(c - 0.5, 0, house.z1), v(c + 0.5, 0, house.z1), 0, 5), 0.5, 4.75, 0.38); w.rod(v(W / 2 - 0.4, 0, D / 2 - 0.3), v(W / 2 - 0.4, 3.9, D / 2 - 0.3), 0.06, "#f4efe2"); w.box(0.9, 0.22, 0.05, W / 2 - 0.86, 3.6, D / 2 - 0.3, "#c9372f");
};
const industry: Build = (w, t) => {
  const f = t.family, W = t.W, D = t.D, yardW = /logistics|tech|auto|sawtooth/.test(f) ? 0 : W * 0.3, b = { x0: -W / 2 + 0.6, x1: W / 2 - 0.6 - yardW, z0: -D / 2 + 0.6, z1: D / 2 - (D > 9 ? 3.6 : 0.6) }, X = b.x1 + 1.4, brick = w.pick(["#a5624a", "#9a5a44", "#b07054"], 3);
  w.box(W - 0.2, 0.07, D - 0.2, 0, 0, 0, "#a39d92", { top: "#b8b1a4", round: 0.02 });
  if (/works/.test(f) && !/steel|gas/.test(f)) {
    // A mill: storeys of arched windows between piers, a stair tower with its tank, and the stack.
    mass(w, like(w, t, { wall: "brick", tone: brick, corner: "pilaster", stone: dim(brick, 1.12).getStyle(), win: "arch", winW: 0.95, winH: 1.35, gap: 1.35, string: "#d9ccb0", cornice: "#d9ccb0", stack: undefined, box: undefined, homely: undefined, door: "plank", doorW: 1.8, doorH: 2, joint: { frame: "#e9e2d0", stone: "#d9ccb0", leaf: "#4f7480" }, roof: { cover: "slab", tones: ["#4f5b70", "#5f6e88"], pitch: 0.5, over: 0.14, form: "hip" } }), { ...b, z1: Math.min(b.z1, b.z0 + 5.4) }, { storeys: 3 });
    const q = { x0: b.x1 - 0.3, x1: b.x1 + 1.7, z0: b.z0 + 1, z1: b.z0 + 3 }; for (const g of Object.values(faces(q, 0, 7.8))) { walling(w, g, "brick", brick); for (const y of [1.6, 3.8, 6]) window3(w, g, 1, y, 0.7, 1, "arch", { frame: "#e9e2d0", stone: "#d9ccb0" }, y); } w.box(2.3, 0.24, 2.3, b.x1 + 0.7, 7.9, b.z0 + 2, "#d9ccb0"); drumAt(w, b.x1 + 0.7, 8, b.z0 + 2); stack(w, W / 2 - 1.5, -D * 0.22, 8.6, brick); return;
  }
  if (/logistics|tech|auto/.test(f)) { mass(w, like(w, t, { wall: "plaster", tone: /tech/.test(f) ? "#dfe5e6" : "#d3d6d2", plinth: "#8f8f8a", corner: undefined, stone: "#c9c8c0", win: "ribbon", winW: 1.24, winH: 1, gap: 1.42, storey: 3.4, string: /logis/.test(f) ? "#2f6f9f" : "#c9483a", door: "glass", stack: undefined, box: undefined, homely: undefined, roof: { edge: "plain", tone: "#dadcd6", clutter: ["vent", "vent", "vent"] } }), b, { storeys: 1 }); if (/logis/.test(f)) { const q = new Face(v(b.x0, 0, b.z1), v(b.x1, 0, b.z1), 0, 3); for (let i = 0, n = Math.round((b.x1 - b.x0) / 2.6); i < n; i++) w.add(q.pin(part(block(1.8, 2, 0.1, 0.04), GREY, [0, 1.1, 0.06]), ((i + 0.5) / n) * q.long, 0)); } return; }
  sheds(w, b, 3, brick, /sawtooth/.test(f) ? [STEEL, "#a9c4cc"] : [STEEL, "#a3adb2"], 0.56); if (/sawtooth/.test(f)) return;
  if (/gasworks/.test(f)) { const R = Math.min(yardW * 0.5, D * 0.3), z = -D * 0.12, x = W / 2 - R - 0.6; drum(w, x, z, R, 3, "#7f9a94", "ball"); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, p = (y: number, q = a) => v(x + Math.cos(q) * (R + 0.34), y, z + Math.sin(q) * (R + 0.34)); w.rod(p(0), p(5), 0.07, "#4f6a64", { sides: 7 }); for (const y of [2.5, 4.9]) w.rod(p(y), p(y, a + Math.PI / 5), 0.05, "#4f6a64", { sides: 6 }); } stack(w, b.x1 + 0.2, b.z0 + 1, 6.4, brick); }
  else if (/grain|cement/.test(f)) { for (let i = 0; i < 6; i++) drum(w, X + (i % 3) * 1.9, b.z0 + 1.1 + (i > 2 ? 1.95 : 0), 0.94, 6.2, "#d6d0c2"); w.box(5.6, 1.3, 2, X + 1.9, 6.9, b.z0 + 2, dim("#cfc8b8", 0.88), { top: "#e2dccd" }); }
  else if (/refinery/.test(f)) { for (let i = 0; i < 4; i++) { const x = X + (i % 2) * 2.6, z = D / 2 - 2 - (i >> 1) * 2.6; if (i % 2) drum(w, x, z, 1.1, 1.7, "#e4e6e2"); else { w.add(part(ball(20, 14), GREY, [x, 1.5, z], [0, 0, 0], 1.05, 0.6, "#ffffff")); for (let a = 0; a < 6; a++) w.rod(v(x + Math.cos(a) * 0.9, 0, z + Math.sin(a) * 0.9), v(x + Math.cos(a) * 0.9, 1.4, z + Math.sin(a) * 0.9), 0.05, STEEL, { sides: 6 }); } } for (let i = 0; i < 4; i++) drum(w, X + i * 1.1, b.z0 + 0.9, 0.34, 5 + (i % 2) * 1.8, "#c4c9c8", "ball"); for (const y of [1.2, 1.5, 2.6]) w.rod(v(b.x1, y, b.z0 + 1.3), v(W / 2 - 0.6, y, b.z0 + 1.3), 0.07, "#d9a03a"); }
  else { for (let i = 0; i < (/power|steel/.test(f) ? 3 : 1); i++) stack(w, X + 0.4 + i * 2, b.z0 + 1.2, 8.4 - i * 0.4, brick); for (let i = 0; i < 3; i++) if (X + 0.4 + i * 2.5 < W / 2 - 1) drum(w, X + 0.4 + i * 2.5, D / 2 - 2, 1.05, 1.8, "#c4cbce"); if (/steel|freight/.test(f)) for (let i = 0; i < 5; i++) w.box(3.4, 0.22, 0.4, b.x0 + 2.4 + (i > 2 ? 0.1 : 0), 0.18 + (i % 3) * 0.24, D / 2 - 1.2 - (i > 2 ? 0.6 : 0), dim(STEEL, 0.8 + (i % 2) * 0.2)); }
};
const drumAt = (w: Works, x: number, y: number, z: number) => { w.add(part(tube(1, 1, 18), "#8a5f3e", [x, y + 0.7, z], [0, 0, 0], [0.8, 1.4, 0.8], 0.15, "#a5784e"), part(cone(18), "#6a6f74", [x, y + 1.7, z], [0, 0, 0], [0.92, 0.62, 0.92], 0.3)); for (const q of [0.3, 0.7, 1.1]) w.add(part(ring(0.03, 20), "#3a3432", [x, y + q, z], [Math.PI / 2, 0, 0], 0.81, 0.4)); };
const petrol: Build = (w, t) => {
  const W = t.W - 0.5, D = t.D - 0.4, c = w.pick(["#c9372f", "#2f6f9f", "#2f8a5a", "#e0962c"], 5); w.box(W, 0.07, D, 0, 0, 0, "#a5a199", { top: "#b8b4aa", round: 0.02 });
  mass(w, styleFor(t, w), { x0: -W / 2, x1: W * 0.12, z0: -D / 2, z1: Math.max(-D / 2 + 1.8, D / 2 - 1.8) }, { storeys: 1, door: -W * 0.2 }); const x0 = -W * 0.18, x1 = W / 2 - 0.1, z = D / 2 - 0.9; w.box(x1 - x0, 0.3, 1.9, (x0 + x1) / 2, 2.7, z, "#f6f2e8", { round: 0.1 }); w.box(x1 - x0 + 0.04, 0.12, 1.94, (x0 + x1) / 2, 2.66, z, c, { round: 0.1 }); for (const x of [x0 + 0.4, x1 - 0.4]) w.rod(v(x, 0, z), v(x, 2.6, z), 0.08, "#f6f2e8");
  for (const x of [(x0 + x1) / 2 - 0.55, (x0 + x1) / 2 + 0.55]) { w.box(0.44, 1.15, 0.32, x, 0.62, z, c, { round: 0.12 }); w.box(0.34, 0.26, 0.03, x, 0.92, z + 0.17, "#f6f2e8"); w.add(part(ball(12, 9), "#fbf6e6", [x, 1.36, z], [0, 0, 0], 0.17, 0.6)); }
};
/** Places of work. First match wins; the rest are built as a plain store of their region. */
export const WORKSITES: [RegExp, Build][] = [
  [/^modern-station/, station], [/^modern-(ind|works|sawtooth)/, industry], [/^mod-gas|gas-station|service-station/, petrol],
  [/^worksite-(gov|scholar)-(?!observatory|school|herb)/, (w, t) => palace.find(([q]) => q.test(t.family))![1](w, t)],
  [/observatory/, (w, t) => { const R = Math.min(t.W, t.D) / 2 - 0.7, old = /ancient/.test(t.family); w.box(t.W - 1, 0.5, t.D - 0.8, 0, 0.25, 0, dim("#c9b89a", 0.84), { top: "#e6dac0" }); const s = w.sheet("ashlar"); s.net(28, 3, (i, j) => { const a = -(i / 28) * Math.PI * 2, y = 0.5 + [0, 0.6, 2.1, 2.6][j]; return { p: v(Math.cos(a) * R, y, Math.sin(a) * R), uv: [i * 0.4, y], c: dim("#d9caa8", j === 3 ? 0.7 : 1) }; }); door3(w, new Face(v(-0.6, 0, R), v(0.6, 0, R), 0.5, 2.6), 0.6, 0.5, "arched", { frame: "#6a4630", stone: "#efe2c4" }, { W: 0.86, H: 1.5 }); w.add(part(ring(0.1, 30), "#efe2c4", [0, 3.1, 0], [Math.PI / 2, 0, 0], R, 0.2)); dome(w, 0, 3.1, 0, R * 0.98, R * 0.94, { finish: "plaster", tones: old ? ["#e6dac0", "#f1e8d2"] : ["#7f9a90", "#93aea4"], line: (q) => Math.sqrt(Math.max(0, 1 - q * q)) }); w.box(0.34, R * 0.9, 0.2, 0, 3.1 + R * 0.52, R * 0.72, "#1c1a22", { rot: [-0.72, 0, 0] }); if (!old) w.rod(v(0, 3.1 + R * 0.4, R * 0.5), v(0, 3.4 + R, R * 1.2), 0.14, "#b8893a", { sides: 12, gloss: 0.7 }); }],
  [/^worksite-market/, (w, t) => { const s = like(w, t), W = t.W - 0.8, D = t.D - 0.9, h = 2.3, n = Math.round(W / 1.8), cloth = [["#b9402f", "#f3e8cc"], ["#2f6f9f", "#f3e8cc"], ["#3f8a5a", "#f3e8cc"], ["#d9a03a", "#f3e8cc"]]; const timber = /asian|african|hall/.test(t.family) && !/south/.test(t.family); for (let i = 0; i <= n; i++) for (const z of [-D / 2, 0, D / 2]) { const x = -W / 2 + (i / n) * W; w.rod(v(x, 0, z), v(x, h, z), timber ? 0.1 : 0.15, dim(timber ? s.wood : s.stone, 0.94), { sides: 12, top: timber ? s.wood : s.stone }); w.box(0.42, 0.14, 0.42, x, h, z, timber ? s.wood : s.stone); }
    const b = { x0: -W / 2, x1: W / 2, z0: -D / 2, z1: D / 2 }; if ("edge" in s.roof) { w.box(W + 0.3, 0.3, D + 0.3, 0, h + 0.2, 0, dim(s.tone, 0.88), { top: s.tone, round: 0.04 }); terrace(w, b, h + 0.34, s.roof, [s.wall, s.tone], s.wood); } else roof(w, { ...b, y: h + 0.06 }, { ...s.roof, pitch: Math.min(0.62, s.roof.pitch), form: s.roof.form === "irimoya" ? "hip" : s.roof.form });
    for (let i = 0; i < n; i++) { const x = -W / 2 + ((i + 0.5) / n) * W, z = D / 2 - 0.42; w.box(1.3, 0.74, 0.62, x, 0.37, z, dim("#8a6242", 0.9), { top: "#a87c54" }); for (let k = 0; k < 6; k++) w.add(part(ball(9, 7), ["#d9583a", "#e8b23c", "#5a9a52", "#c98a4e", "#8a4f7a", "#efe0c0"][(i * 2 + (k >> 1)) % 6], [x - 0.5 + k * 0.2, 0.84, z + (k % 2 ? 0.1 : -0.08)], [0, 0, 0], [0.12, 0.11, 0.12], 0.3)); awning(w, new Face(v(x - 0.75, 0, D / 2 - 0.1), v(x + 0.75, 0, D / 2 - 0.1), 0, 2), 0.75, 2.05, 1.5, 0.8, ...(cloth[(i + w.seed) % 4] as [string, string])); } }],
  [/windmill/, (w, t) => { const R = Math.min(t.W, t.D) * 0.24, H = 4.6; w.add(part(tube(1, 1.12, 22), dim("#c9bda4", 0.84), [0, 0.3, -0.4], [0, 0, 0], [R * 1.25, 0.6, R * 1.25], 0.12, "#ddd2ba")); const s = w.sheet("boards"); s.net(8, 4, (i, j) => { const a = -(i / 8) * Math.PI * 2 - 0.39, q = j / 4, r = R * (1.12 - q * 0.42); return { p: v(Math.cos(a) * r, 0.5 + q * H, -0.4 + Math.sin(a) * r), uv: [i * R * 0.8, q * H], c: dim("#efe6d2", 0.8 + q * 0.2) }; }); dome(w, 0, 0.5 + H, -0.4, R * 0.86, 1.1, { finish: "thatch", tones: [SHINGLE[1], SHINGLE[2]], line: (q) => (1 - q ** 2) ** 0.6, rows: 8 }); door3(w, new Face(v(-0.6, 0, R * 1.05 - 0.4), v(0.6, 0, R * 1.05 - 0.4), 0, 2.2), 0.6, 0.06, "plank", { frame: "#6d4a32", leaf: "#3f7a58", stone: "#cbbd9e" }); for (const y of [2.6, 3.9]) window3(w, new Face(v(-0.5, 0, R * 0.92 - 0.4 - (y - 2.6) * 0.1), v(0.5, 0, R * 0.92 - 0.4 - (y - 2.6) * 0.1), y, y + 1), 0.5, y, 0.46, 0.6, "casement", { frame: "#6d4a32" }, y); const hy = 0.6 + H, hz = R * 0.86; w.rod(v(0, hy, -0.6), v(0, hy + 0.06, hz + 0.3), 0.14, "#5f4230"); w.turning(v(0, hy + 0.05, hz + 0.24), "z", 0.7, (w) => { for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.3, d = v(Math.cos(a), Math.sin(a), 0), e = v(-Math.sin(a), Math.cos(a), 0), o = v(0, 0, 0); w.beam(o, o.clone().addScaledVector(d, 3.1), 0.1, 0.09, "#6d4a32"); for (let k = 0; k < 9; k++) { const p = o.clone().addScaledVector(d, 0.7 + k * 0.28); w.beam(p, p.clone().addScaledVector(e, 0.62), 0.03, 0.03, "#8a6242"); } w.beam(o.clone().addScaledVector(d, 0.7).addScaledVector(e, 0.62), o.clone().addScaledVector(d, 2.96).addScaledVector(e, 0.62), 0.03, 0.03, "#8a6242"); const m = o.clone().addScaledVector(d, 1.84).addScaledVector(e, 0.33); w.add(part(block(2.2, 0.54, 0.03, 0.1), "#f1e6ca", [m.x, m.y, m.z - 0.03], [0, 0, a], 1, 0.1)); } }); }],
  [/-mill|engine-mine|boiler/, (w, t) => { const s = like(w, t), W = t.W - 1, b = { x0: -W / 2 + 1.4, x1: W / 2 - 0.4, z0: -t.D / 2 + 0.5, z1: Math.min(t.D / 2 - 0.6, -t.D / 2 + 5) }; mass(w, s, b, { storeys: /engine|boiler/.test(t.family) ? 1 : 2, door: Math.max(b.x0 + 1, t.door) }); if (/engine|boiler/.test(t.family)) { chimney(w, b.x0 - 0.6, 0, 0, 6.2, "brick", { W: 1, pots: 0 }); return; } const R = 1.55, x = b.x0 - 0.42, z = (b.z0 + b.z1) / 2 + 0.4; w.turning(v(x, R + 0.05, z), "x", -0.55, (w) => { for (const e of [-0.24, 0.24]) w.add(part(ring(0.05, 26), "#7a5638", [e, 0, 0], [0, Math.PI / 2, 0], R, 0.2)); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; w.box(0.56, 0.36, 0.06, 0, Math.sin(a) * R, Math.cos(a) * R, "#8a6242", { rot: [-a, 0, 0] }); } for (let i = 0; i < 4; i++) w.beam(v(0, Math.sin(i * 0.785) * R, Math.cos(i * 0.785) * R), v(0, -Math.sin(i * 0.785) * R, -Math.cos(i * 0.785) * R), 0.09, 0.09, "#7a5638"); }); w.rod(v(x - 0.4, R, z), v(b.x0 + 0.2, R, z), 0.11, "#5f4230"); w.box(1.1, 0.16, t.D - 0.8, x, 0.02, 0, "#4fa8b0", { gloss: 0.9, top: "#8fd9d8" }); }],
  [/adit/, (w, t) => { dome(w, 0, 0, -0.6, t.W * 0.42, 2.8, { finish: "mud", tones: ["#8f9a5a", "#7f8c4e", "#a3ab68"], line: (q) => (1 - q ** 2) ** 0.5, flat: 0.62, rows: 10 }); const f = new Face(v(-0.9, 0, t.D * 0.3), v(0.9, 0, t.D * 0.3), 0, 2.2); door3(w, f, 0.9, 0, "open", { frame: "#6d4a32" }, { W: 1.4, H: 1.8 }); for (let i = 0; i < 9; i++) w.add(part(ball(9, 7), "#8f877a", [-2.4 + (i % 3) * 0.5, 0.2, t.D * 0.36 + Math.floor(i / 3) * 0.4], [i, i, 0], [0.26, 0.22, 0.24], 0.12, "#b8b0a2")); for (const x of [-0.26, 0.26]) w.rod(v(x, 0.05, t.D * 0.3), v(x, 0.05, t.D / 2), 0.03, "#5a5654", { sides: 5 }); }],
  [/bimaristan|hospital$|japanese-infirmary|sri-lankan|caravanserai|colonial-hospital/, (w, t) => court(w, t, like(w, t), { tree: true, pool: !/japan/.test(t.family), columns: /japan/.test(t.family) ? undefined : "#e6d6b2", fore: 1 })],
  [/-hull-south|skiff-south|fishing-boat-south/, (w, t) => hull(w, t, /hull/.test(t.family) ? 0.6 : 0.1, /reed/.test(t.family) ? "#cbb070" : "#9a6f48", /dhow|junk|clinker/.test(t.family))], [/boatyard|dhow-yard|junk-yard/, (w, t) => { w.box(t.W - 0.3, 0.06, t.D - 0.3, 0, 0, 0, "#b98f5e", { top: "#cfa675", round: 0.02 }); hull(w, { ...t, W: Math.min(9, t.W * 0.56), D: Math.min(4.4, t.D * 0.5) }, 0.7, "#a5784e", true); const s = like(w, t), b = { x0: t.W / 2 - Math.min(5, t.W * 0.28), x1: t.W / 2 - 0.4, z0: -t.D / 2 + 0.4, z1: -t.D / 2 + 3.4 }; mass(w, s, b, { storeys: 1, door: (b.x0 + b.x1) / 2 }); for (let i = 0; i < 6; i++) w.box(2.8, 0.09, 0.24, -t.W / 2 + 1.9, 0.08 + i * 0.1, t.D / 2 - 1 + (i % 2) * 0.08, dim("#b58a5c", 0.9 + (i % 3) * 0.08)); }],
  [/saltpans/, pans],
  [/^worksite-forge-/, smithy],
  [/openfiring/, firing],
  [/pottery|kiln|brick-clamp|glassworks|dragonkiln/, (w, t) => yard(w, t, (b) => { if (/dragon/.test(t.family)) for (let i = 0; i < 6; i++) dome(w, b.x0 + 2 + i * 1.5, i * 0.12, (b.z0 + b.z1) / 2, 1.05, 1.15, { finish: "brick", tones: ["#b57f58", "#c4906a"], line: (q) => Math.sqrt(Math.max(0, 1 - q * q)), rows: 8 }); else for (let i = 0; i < 2; i++) kiln(w, b.x1 - 1.9 - i * 3.6, (b.z0 + b.z1) / 2 - 0.2, 1.3, ["#b0745a", "#c08a68"][i]); pots(w, b.x0 + 0.6, b.z1 - 1.3, 12); shed(w, { x0: b.x0 + 3.4, x1: b.x0 + 6, z0: b.z1 - 2, z1: b.z1 - 0.3 }, 1.7, { cover: "thatch", tones: REED, pitch: 0.66, over: 0.26, thick: 0.18 }); pots(w, b.x0 + 3.9, b.z1 - 1.4, 8, ["#d9c4a0", "#c9b08a"]); })],
  [/dye|tannery|full|indigo|soap-yard/, (w, t) => yard(w, t, (b) => { const cs = /tann/.test(t.family) ? ["#a9713f", "#c98a4e", "#efe6d2", "#8a4a2c"] : /indigo/.test(t.family) ? ["#27407a", "#34559a", "#1f3466"] : ["#b5342c", "#d9a02c", "#27509a", "#3f8a5a", "#7a3f7f", "#d9653a"], nx = Math.max(3, Math.round((b.x1 - b.x0) * 0.6 / 1.5)); for (let i = 0; i < nx; i++) for (let j = 0; j < 2; j++) vat(w, b.x0 + 0.8 + i * 1.5, b.z1 - 0.9 - j * 1.45, 0.6, /fez|tann/.test(t.family) ? "#e0cda4" : "#b9a88c", cs[(i + j * 2) % cs.length]); lines(w, b.x0 + nx * 1.5 + 0.8, b.x1 - 0.3, b.z1 - 0.7, cs); lines(w, b.x0 + nx * 1.5 + 0.8, b.x1 - 0.3, b.z1 - 1.9, [...cs].reverse()); })],
  [/^worksite-silk-yard$/, (w) => {
    silkReel(w, -1.44, -0.22);
    for (const x of [0.57, 2.51]) for (const z of [-0.83, 0.46]) w.box(0.092, 1.54, 0.092, x, 0.77, z, "#905e34");
    for (let i = 0; i < 3; i++) {
      const h = 0.41 + i * 0.51;
      w.box(2.19, 0.11, 1.43, 1.54, h, -0.18, "#aa753a", { top: "#c59e61" });
      w.box(1.81, 0.072, 1.21, 1.54, h + 0.04, -0.18, "#647042", { top: "#87984c" });
      for (let k = 0; k < 10; k++) w.add(part(ball(6, 5), "#d8bc75", [0.8 + w.r(k, i) * 1.4, h + 0.12, w.r(k + 97, i) - 0.66], [0, k, 0], [0.115, 0.075, 0.073], 0.13, "#fff8d9"));
    }
  }],
  [/^worksite-ropewalk$/, (w) => {
    for (const x of [-2.21, -0.41, 2.46]) {
      w.box(0.15, 1.33, 0.15, x, 0.66, 0, "#784a2d");
      w.box(0.22, 0.13, 1.41, x, 0.08, 0, "#885b34");
      w.box(0.11, 0.1, 0.76, x, 0.94, 0, "#b87f48");
    }
    w.add(part(ring(0.085), "#8c4f2e", [-2.34, 0.98, 0], [0, Math.PI / 2, 0], 0.81));
    for (let i = 0; i < 4; i++) w.box(0.095, 1.61, 0.074, -2.34, 0.98, 0, "#b77e46", { rot: [i * Math.PI / 4, 0, 0] });
    for (const z of [-0.3, 0, 0.3]) w.rod(v(-2.34, 1, 0), v(2.46, 1, z), 0.033, "#d7ac66", { sides: 5 });
    for (let i = 0; i < 3; i++) w.add(part(ring(0.19), "#9e7039", [1.26, 0.1 + i * 0.12, 0.72], [Math.PI / 2, 0, 0], 0.49, 0.14, "#e9bb72"));
  }],
  [/weaving|filature/, (w, t) => yard(w, t, (b) => {
    for (const side of [-1, 1]) {
      const left = side > 0 ? 1.3 : b.x0 + 0.4, right = side > 0 ? b.x1 - 0.4 : -1.3;
      lines(w, left, right, b.z1 - 0.23, side > 0 ? ["#d14a34", "#efe0c0", "#26728c", "#c98d2a"] : ["#284773", "#f5d595", "#81344d"]);
      if (/silk|filature/.test(t.family)) silkReel(w, left + 1.68, b.z0 + 1.03);
      else goods(w, left + 1.68, b.z0 + 1.03, "cloth", 2.46);
      goods(w, right - 1.84, b.z0 + 1.22, "bales", 1.4);
      vat(w, left + 4.37, b.z0 + 1.8, 0.69, "#965b42", side > 0 ? "#852824" : "#32466b");
    }
  })], [/forge|foundry-yard|charcoal-yard/, (w, t) => yard(w, t, (b) => { chimney(w, b.x0 + 1.4, 0, b.z0 + 1, 2.6, "stone", { W: 1.3, pots: 0 }); w.box(1.2, 0.7, 0.8, b.x0 + 1.4, 0.35, b.z0 + 2, "#8a8076", { top: "#a59b8e" }); w.add(part(ball(10, 8), "#ff8a2e", [b.x0 + 1.4, 0.74, b.z0 + 2], [0, 0, 0], [0.34, 0.14, 0.22], 0.3)); w.box(0.3, 0.42, 0.3, b.x0 + 3, 0.21, b.z0 + 2, "#6d4a32"); w.box(0.62, 0.2, 0.24, b.x0 + 3, 0.52, b.z0 + 2, "#4a4a50", { gloss: 0.6 }); for (let i = 0; i < 3; i++) dome(w, b.x1 - 1.4 - i * 2.2, 0, b.z1 - 1.2, 0.85, 0.95, { finish: "mud", tones: ["#4a423c", "#5a5048"], line: (q) => Math.sqrt(Math.max(0, 1 - q * q)), rows: 7 }); })],
  [/sugar|oilpress|press-yard|paper-yard/, (w, t) => yard(w, t, (b) => { const x = b.x1 - 2.6, z = (b.z0 + b.z1) / 2; w.add(part(tube(1, 1.05, 26), "#b8a88c", [x, 0.2, z], [0, 0, 0], [1.4, 0.4, 1.4], 0.12, "#d6c6a6"), part(tube(1, 1, 22), "#a39a8c", [x + 0.6, 0.86, z], [0, 0, Math.PI / 2], [0.62, 0.36, 0.62], 0.15, "#c4bbac")); w.rod(v(x, 0, z), v(x, 1.7, z), 0.13, "#6d4a32"); w.rod(v(x - 0.4, 0.86, z), v(x + 2.3, 0.94, z), 0.08, "#8a6242"); for (let i = 0; i < 5; i++) barrelOf(w, b.x0 + 0.6 + i * 0.8, b.z1 - 0.6); pots(w, b.x0 + 0.6, b.z1 - 1.8, 8); })],
  [/farm/, (w, t) => { const f = t.family, s = like(w, t), b = { x0: -t.W / 2 + 0.6, x1: -t.W / 2 + Math.min(10, t.W * 0.52), z0: -t.D / 2 + 0.5, z1: -t.D / 2 + 5 }; w.box(t.W - 0.2, 0.06, t.D - 0.2, 0, 0, 0, "#b98f5e", { top: "#cfa675", round: 0.02 }); fence(w, t); const X = b.x1 + 1.9;
    if (/qullqa/.test(f)) terraceStores(w, t);
    else if (/rice-kura/.test(f)) riceYard(w, t, b);
    else if (/glass|hydro/.test(f)) for (let i = 0; i < 3; i++) { const z = -t.D / 2 + 1.8 + i * 3, W = t.W - 2; for (let k = 0; k <= 12; k++) { const x = -W / 2 + (k / 12) * W; for (const e of [-1, 1]) { w.rod(v(x, 0, z + e * 1.2), v(x, 1.3, z + e * 1.2), 0.035, "#eef2f0", { sides: 5 }); w.rod(v(x, 1.3, z + e * 1.2), v(x, 2, z), 0.035, "#eef2f0", { sides: 5 }); } } for (const e of [-1, 1]) { w.glass(part(block(W, 1.2, 0.03, 0.02), "#a9d6dc", [0, 0.66, z + e * 1.2], [0, 0, 0], 1, 0.9), false); w.glass(part(block(W, 1.4, 0.03, 0.02), "#b9e0e4", [0, 1.66, z + e * 0.6], [e * 1.04, 0, 0], 1, 0.9), false); } for (let k = 0; k < 14; k++) w.add(part(ball(8, 6), k % 3 ? "#4f9a45" : "#e0503f", [-W / 2 + 0.6 + (k / 14) * W, 0.42, z], [0, 0, 0], 0.3, 0.3, "#8fd05c")); }
    else { mass(w, { ...s, storey: 2.9, box: undefined, porch: undefined, jetty: undefined, homely: undefined }, b, { storeys: 1, door: (b.x0 + b.x1) / 2 }); if (/bins|dairy/.test(f)) for (let i = 0; i < 3; i++) { const x = X + i * 2.4; if (x > t.W / 2 - 1) break; w.add(part(tube(1, 1, 22), "#b9c2c6", [x, 2, -t.D / 2 + 2], [0, 0, 0], [1, 4, 1], 0.5, "#dfe5e7"), part(cone(22), "#9aa5aa", [x, 4.4, -t.D / 2 + 2], [0, 0, 0], [1.06, 0.8, 1.06], 0.5)); } else { w.add(part(tube(1, 1.05, 20), "#b8a88c", [X + 0.3, 1.3, -t.D / 2 + 2.2], [0, 0, 0], [1.1, 2.6, 1.1], 0.12, "#d6c6a6")); dome(w, X + 0.3, 2.6, -t.D / 2 + 2.2, 1.36, 1.5, { finish: "thatch", tones: STRAW, line: (q) => 1 - q * 0.95, rows: 10, courses: 3, lip: 0.2 }); } for (let i = 0; i < 5; i++) dome(w, b.x0 + 1.4 + i * 1.9, 0, t.D / 2 - 1.8, 0.74, 1.35, { finish: "thatch", tones: STRAW, line: (q) => (1 - q ** 1.7) ** 0.8, rows: 8 }); } }],
  [/fish-table|fish-trays|fish-mat|net-|seine|rack|loom-frame|bench|^worksite-(press|paper|silk|soap|charcoal|foundry)$|gear-shelter|yard-shelter/, (w, t) => { const b = { x0: -t.W / 2 + 0.35, x1: t.W / 2 - 0.35, z0: -t.D / 2 + 0.3, z1: t.D / 2 - 0.4 }; if (/net|seine/.test(t.family)) { lines(w, b.x0, b.x1, 0, ["#8f9a86", "#a3ab94"]); return; } if (/fish-(table|trays|mat)/.test(t.family)) { w.box(t.W - 0.8, 0.1, t.D - 1, 0, 0.7, 0, "#a5784e", { top: "#c49a6a" }); for (const x of [b.x0 + 0.2, b.x1 - 0.2]) for (const z of [-0.5, 0.5]) w.rod(v(x, 0, z), v(x, 0.7, z), 0.05, "#7a5638"); for (let i = 0; i < 14; i++) w.add(part(ball(9, 6), "#9fb4bd", [b.x0 + 0.4 + (i % 7) * ((t.W - 1.5) / 7), 0.79, i > 6 ? 0.3 : -0.3], [0, 0.4, 0], [0.24, 0.05, 0.09], 0.8, "#dfeaee")); return; } shed(w, b, 1.7, { cover: /timber|wattle|thatch|work|palm|reed/.test(t.family) ? "thatch" : "shingle", tones: /timber|wattle|thatch|work|palm|reed/.test(t.family) ? REED : SHINGLE, pitch: 0.7, over: 0.26, thick: 0.18 }); w.box(t.W * 0.5, 0.12, 0.7, 0, 0.72, 0, "#8a6242", { top: "#b08457" }); for (const x of [-t.W * 0.2, t.W * 0.2]) w.box(0.12, 0.66, 0.56, x, 0.34, 0, "#7a5638"); barrelOf(w, b.x1 - 0.5, b.z1 - 0.5, "#8a5f3e", 0.9); w.box(0.5, 0.5, 0.5, b.x0 + 0.5, 0.25, b.z1 - 0.5, "#a5784e", { top: "#c49a6a" }); }],
  [/yard-granary-qullqa/, (w, t) => {
    const r = Math.min((t.D - 0.37) / 2, (t.W - 0.82) / 4);
    for (const i of [-1, 1]) qullqa(w, i * (r + 0.21), 0, r, i + 2);
  }],
  [/yard-granary-kura/, (w, t) => {
    const s = like(w, t, { door: "double", doorH: 1.42, doorW: 0.88, win: "none", low: undefined, frame: undefined, lamp: false, storey: 1.95 });
    mass(w, s, { x0: -t.W / 2 + 0.33, x1: t.W / 2 - 0.33, z0: -t.D / 2 + 0.27, z1: t.D / 2 - 0.38 }, { storeys: 1, door: 0 });
  }],
  [/yard-granary/, (w, t) => { const clay = /clay/.test(t.family); if (clay) { w.add(part(tube(0.86, 1, 18), "#c99a66", [0, 0.95, 0], [0, 0, 0], [0.86, 1.4, 0.86], 0.1, "#ddb482")); for (let i = 0; i < 4; i++) w.add(part(ball(7, 5), "#8f877a", [Math.cos(i * 1.57) * 0.6, 0.12, Math.sin(i * 1.57) * 0.6], [0, 0, 0], 0.18)); dome(w, 0, 1.55, 0, 1.15, 1.25, { finish: "thatch", tones: STRAW, line: (q) => 1 - q * 0.95, rows: 9, courses: 3, lip: 0.2 }); return; } const s = like(w, t), W = t.W - 0.8, D = t.D - 0.6; for (const x of [-W / 2 + 0.2, W / 2 - 0.2]) for (const z of [-D / 2 + 0.2, D / 2 - 0.2]) { w.rod(v(x, 0, z), v(x, 0.6, z), 0.14, "#a39a8c", { end: 0.1 }); w.add(part(tube(1, 1, 14), "#b8b0a2", [x, 0.64, z], [0, 0, 0], [0.27, 0.1, 0.27], 0.12)); } mass(w, { ...s, plinth: false, win: "none", storey: 1.6, stack: undefined, porch: undefined, jetty: undefined, box: undefined, homely: undefined, doorH: 1.2 }, { x0: -W / 2, x1: W / 2, z0: -D / 2, z1: D / 2 }, { storeys: 1, y: 0.7, door: 0, quiet: true }); }],
  [/yard-(stable|byre|henhouse)/, (w, t) => { const s = like(w, t), W = t.W - 0.5, D = t.D - 0.4, b = { x0: -W / 2, x1: W / 2, z0: -D / 2, z1: D / 2 - 0.31 }, hen = /hen/.test(t.family), h = hen ? 1.25 : 2.1; mass(w, { ...s, plinth: false, storey: h, win: "none", low: undefined, frame: undefined, stack: undefined, porch: undefined, jetty: undefined, box: undefined, homely: undefined, dormers: undefined, doorH: hen ? 0.9 : 1.6, doorW: hen ? 0.6 : 1 }, b, { storeys: 1 }); const f = new Face(v(b.x0, 0, b.z1), v(b.x1, 0, b.z1), 0, h), n = hen ? 1 : Math.max(2, Math.round(W / 1.7)); for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * W, dw = hen ? 0.6 : 1.05, dh = hen ? 0.8 : 1.65; w.add(f.pin(part(block(dw, dh, 0.05, 0.04), "#1f1a1c", [0, dh / 2, 0.01]), u, 0)); if (!hen) { for (let k = 0; k < 5; k++) w.add(f.pin(part(block(dw / 5 - 0.02, dh * 0.5, 0.07, 0.12), dim("#8a5f3e", 0.9 + (k % 2) * 0.14), [-dw / 2 + ((k + 0.5) / 5) * dw, dh * 0.25, 0.05]), u, 0)); w.add(f.pin(part(block(dw, 0.07, 0.04, 0.2), "#5f4230", [0, dh * 0.4, 0.1]), u, 0), f.pin(part(block(dw, 0.07, 0.04, 0.2), "#5f4230", [0, dh * 0.12, 0.1]), u, 0)); } for (const e of [-1, 1]) w.add(f.pin(part(block(0.12, dh + 0.1, 0.1, 0.2), s.wood, [(e * (dw + 0.12)) / 2, dh / 2, 0.04]), u, 0)); w.add(f.pin(part(block(dw + 0.34, 0.14, 0.12, 0.2), s.wood, [0, dh + 0.06, 0.05]), u, 0));
    const x = b.x0 + u;
    if (!hen) {
      w.beam(v(x - 0.43, 0.2, b.z1 + 0.13), v(x + 0.43, 0.68, b.z1 + 0.13), 0.075, 0.05, "#64412d");
      if (i === Math.floor(w.r(82) * n)) {
        w.box(1.16, 0.27, 0.36, x, 0.38, b.z1 + 0.29, "#845839", { top: "#bd8550" });
        for (const sign of [-1, 1]) w.box(0.1, 0.49, 0.32, x + sign * 0.44, 0.26, b.z1 + 0.29, "#654431");
        w.add(part(ball(10, 5), "#a98542", [x, 0.51, b.z1 + 0.28], [0, 0, 0], [0.52, 0.13, 0.16], 0.07, "#dfbc63"));
      }
    }
  }
  if (hen) {
    w.box(0.59, 0.32, 0.13, 0, 0.16, b.z1 + 0.06, s.wood);
    for (const side of [-1, 1]) w.beam(v(side * 0.19, 0, b.z1 + 0.64), v(side * 0.19, 0.33, b.z1), 0.067, 0.064, s.wood, v(1, 0, 0));
    for (let i = 0; i < 5; i++) w.box(0.48, 0.05, 0.11, 0, 0.07 + i * 0.066, b.z1 + 0.58 - i * 0.13, "#a67845");
  }
  }],
  [/^worksite-(?:store-(?:andes|india|swahili|meso|sahel)|(?:eastasian|brick|timber|masonry|roman|adobe|wharf)-store)$/, warehouse],
  [/^worksite/, (w, t) => raise(w, like(w, t, { doorW: 1.3, doorH: 1.9, stack: undefined, box: undefined, homely: undefined, lamp: false }), { ...t, storeys: Math.min(2, t.storeys) })],
];
