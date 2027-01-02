import * as THREE from "three";
import { faces, mass, raise, type Site, type Style } from "./assemble";
import { ball, cone, part, ring, tube } from "./clay";
import { block, C, dim, Face, v, walling, type Works } from "./kit";
import { chimney, crown, door3, framing, surround, window3 } from "./openings";
import { dome, roof, type RoofStyle } from "./roofs";
import { KAWARA, REED, SHINGLE, SLATE, STRAW, styleFor, TERRACOTTA } from "./traditions";

type Build = (w: Works, t: Site) => void;
const styled = (w: Works, t: Site, as: string, more: Partial<Style> = {}): Style => ({ ...styleFor({ ...t, family: as }, w), ...more });
/** A half-round window with its bars and stone arch, standing on `y`. */
export function fanlight(w: Works, f: Face, u: number, y: number, R: number, rise = R, stone = "#f1e8d2") {
  const fan = new THREE.Shape(); fan.absarc(0, 0, R, 0, Math.PI);
  w.glass(f.pin(part(new THREE.ExtrudeGeometry(fan, { depth: 0.04, bevelEnabled: false }), "#6fa9c4", [0, 0, 0.02], [0, 0, 0], [1, rise / R, 1], 0.9), u, y), true);
  for (let a = 0; a <= 8; a++) { const q = (a / 8) * Math.PI; w.beam(f.at(u, y, 0.09), f.at(u + Math.cos(q) * R, y + Math.sin(q) * rise, 0.09), 0.06, 0.06, stone, f.n); }
  for (const [m, k] of [[0.54, 0.06], [1.03, 0.2]]) for (let a = 0; a < 14; a++) { const at = (q: number) => f.at(u + Math.cos(q) * R * m, y + Math.sin(q) * rise * m, 0.1); w.beam(at((a / 14) * Math.PI), at(((a + 1) / 14) * Math.PI), k, k * 0.8, stone, f.n); }
}
const turret = (w: Works, x: number, y: number, z: number, wood: string, tones: string[]) => { for (const a of [-1, 1]) for (const b of [-1, 1]) w.rod(v(x + a * 0.36, y - 0.5, z + b * 0.36), v(x + a * 0.36, y + 0.75, z + b * 0.36), 0.06, wood, { sides: 8 }); w.box(0.96, 0.5, 0.96, x, y - 0.3, z, dim(wood, 0.86), { top: wood }); w.box(0.87, 0.088, 0.14, x, y + 0.68, z, wood); w.rod(v(x, y + 0.52, z), v(x, y + 0.69, z), 0.045, "#623a24"); w.add(part(tube(0.4, 1, 12), "#b8893a", [x, y + 0.36, z], [0, 0, 0], [0.22, 0.36, 0.22], 0.7)); roof(w, { x0: x - 0.42, x1: x + 0.42, z0: z - 0.42, z1: z + 0.42, y: y + 0.75 }, { cover: "shingle", tones, pitch: 1.7, over: 0.16, form: "hip" }); };

/** The whole oval an amphitheatre's five pieces were cut from: its plan, and where this piece's middle falls in it. */
function oval(t: Site) {
  const [, size, side] = t.family.match(/-(small|medium|large)-(.+)$/)!, [W, H, n, e, s] = ({ small: [28, 20, 6, 5, 4], medium: [36, 26, 8, 6, 5], large: [46, 32, 10, 8, 6] } as Record<string, number[]>)[size];
  const x = side === "west" || side === "south-l" ? -W / 2 + t.W / 2 : side === "east" || side === "south-r" ? W / 2 - t.W / 2 : 0, z = side === "north" ? -H / 2 + n / 2 : side.startsWith("south") ? H / 2 - s / 2 : -H / 2 + n + t.D / 2;
  return { W, H, x, z, ax: W / 2 - e, az0: -H / 2 + n, az1: H / 2 - s };
}
function amphitheatre(w: Works, t: Site) {
  const o = oval(t), rows = 7, top = 3.1, sup = (a: number, k: number) => 1 / (Math.abs(Math.cos(a)) ** k + Math.abs(Math.sin(a)) ** k) ** (1 / k), zc = (o.az0 + o.az1) / 2, seat = w.pick(["#e2d2aa", "#dccaa0"], 1), wall = "#d8c49a";
  const at = (a: number, q: number): [number, number] => { const i = sup(a, 5), u = sup(a, 2.7), x0 = Math.cos(a) * i * (o.ax + 0.1), z0 = zc + Math.sin(a) * i * ((o.az1 - o.az0) / 2 + 0.1), x1 = Math.cos(a) * u * (o.W / 2 - 0.35), z1 = Math.sin(a) * u * (o.H / 2 - 0.35); return [x0 + (x1 - x0) * q, z0 + (z1 - z0) * q]; };
  const mine = (x: number, z: number) => Math.abs(x - o.x) <= t.W / 2 + 0.02 && Math.abs(z - o.z) <= t.D / 2 + 0.02, n = Math.round((o.W + o.H) * 1.5);
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2, aisle = i % Math.round(n / 14) === 0;
    for (let j = 0; j < rows; j++) { const [x, z] = at(a, (j + 0.5) / rows); if (!mine(x, z)) continue; const [xa, za] = at(a - Math.PI / n, (j + 0.5) / rows), [xb, zb] = at(a + Math.PI / n, (j + 0.5) / rows), [xi, zi] = at(a, j / rows), [xo, zo] = at(a, (j + 1) / rows), h = 0.75 + (j / (rows - 1)) * (top - 0.95); w.box(Math.hypot(xb - xa, zb - za) + 0.05, h, Math.hypot(xo - xi, zo - zi) + 0.05, x - o.x, h / 2, z - o.z, dim(seat, aisle ? 0.6 : 0.74), { top: dim(seat, aisle ? 0.84 : 0.98 + (j % 2) * 0.05), rot: [0, -Math.atan2(zb - za, xb - xa), 0], round: 0.05 }); }
    // The outer wall, an arch to each bay.
    const [x, z] = at(a, 1); if (!mine(x * 0.985, z * 0.985)) continue; const [xa, za] = at(a + Math.PI / n, 1), [xb, zb] = at(a - Math.PI / n, 1), f = new Face(v(xa - o.x, 0, za - o.z), v(xb - o.x, 0, zb - o.z), 0, top + 0.35);
    walling(w, f, "ashlar", wall); w.add(f.pin(part(block(f.long + 0.06, 0.16, 0.2, 0.2), dim("#eadcb8", 0.9), [0, 0, 0], [0, 0, 0], 1, 0.15, "#f1e6c6"), f.long / 2, top + 0.35), f.pin(part(block(f.long + 0.04, 0.1, 0.14, 0.2), "#eadcb8"), f.long / 2, 1.75));
    if (i % 2 === 0) for (const y of [0.12, 1.92]) { const aw = Math.min(0.62, f.long * 0.72), k = new THREE.Shape(); k.moveTo(-aw / 2, 0); k.lineTo(aw / 2, 0); k.lineTo(aw / 2, 0.75); k.absarc(0, 0.75, aw / 2, 0, Math.PI); k.lineTo(-aw / 2, 0); const g = new THREE.ExtrudeGeometry(k, { depth: 0.03, bevelEnabled: false }); w.add(f.pin(part(g, "#4a3428", [0, 0, 0.05], [0, 0, 0], [1, y > 1 ? 0.92 : 1.15, 1]), f.long / 2, y)); }
  }
}
/** One range or end wall of a ball court, sloping to the alley. */
function ballcourt(w: Works, t: Site) {
  const side = t.family.match(/-(north|south|nw|ne|sw|se)$/)![1], inner = side[0] === "n" ? 1 : -1, W = t.W - 0.06, D = t.D - 0.1, stone = /maya/.test(t.family) ? "#e2d8bf" : "#efe6d0", red = "#b5402c", z = (q: number) => inner * (q - 0.5) * D;
  const bar = (q0: number, q1: number, h: number, c = stone) => w.box(W, h, (q1 - q0) * D, 0, h / 2, z((q0 + q1) / 2), dim(c, 0.8), { top: c, round: 0.03 });
  if (side.length === 2) { bar(0.1, 0.8, 0.8); w.box(W, 0.12, D * 0.8, 0, 0.86, z(0.45), stone); w.box(W, 0.14, 0.04, 0, 0.55, z(0.8) + inner * 0.02, red); return; }
  const tall = side === "north" ? 2 : 1.5; bar(0, 0.4, tall); w.box(W + 0.02, 0.13, D * 0.4 + 0.12, 0, tall + 0.04, z(0.2), stone); w.box(W, 0.2, 0.05, 0, tall - 0.24, z(0.4) + inner * 0.02, red);
  const s = w.sheet("plaster"), p = (x: number, q: number, y: number) => v(x, y, z(q)), low = 0.52, mid = tall * 0.62, e = W / 2, q = inner > 0 ? [p(-e, 0.86, low), p(e, 0.86, low), p(e, 0.4, mid), p(-e, 0.4, mid)] : [p(e, 0.86, low), p(-e, 0.86, low), p(-e, 0.4, mid), p(e, 0.4, mid)]; s.quad(q, C(stone), [[0, 0], [W, 0], [W, 1], [0, 1]], [0.86, 0.86, 1, 1]); bar(0.86, 1, low);
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) w.box(0.16, low + (mid - low) * ((i + 0.5) / 4), (0.46 * D) / 4 + 0.01, k * (e - 0.08), (low + (mid - low) * ((i + 0.5) / 4)) / 2, z(0.86 - ((i + 0.5) / 4) * 0.46), dim(stone, 0.8), { top: stone });
  w.add(part(ring(0.34, 20), "#a59a84", [0, tall - 0.12, z(0.4) + inner * 0.3], [Math.PI / 2, Math.PI / 2, 0].map((a, i) => (i === 1 ? a : 0)) as [number, number, number], 0.3, 0.2)); for (let i = 0, n = Math.round(W / 1.5); i < n; i++) if (Math.abs((i + 0.5) / n - 0.5) > 0.06) w.add(part(ball(9, 7), i % 2 ? "#2f7fa0" : red, [-e + ((i + 0.5) / n) * W, tall * 0.8, z(0.4) + inner * 0.03], [0, 0, 0], [0.12, 0.12, 0.04], 0.2));
  if (side === "north") for (const x of [-e + 0.5, e - 0.5]) { w.add(part(tube(1.2, 0.8, 10), "#8f8578", [x, tall + 0.36, z(0.2)], [0, 0, 0], [0.2, 0.56, 0.2], 0.15), part(ball(8, 6), "#ff9a3c", [x, tall + 0.74, z(0.2)], [0, 0, 0], [0.14, 0.18, 0.14], 0.2)); }
}
/** A stage under its own roof, a pine on its back wall and a bridge from the mirror room. */
function noh(w: Works, t: Site) {
  const S = Math.min(4.4, t.D - 1.3, t.W * 0.6), x = t.W / 2 - S / 2 - 0.7, z = t.D / 2 - S / 2 - 0.6, wood = "#a9764a", y = 0.7, h = 2.5, shrine = /-1$/.test(t.family), straw = /-2$/.test(t.family), r: RoofStyle = { cover: straw ? "thatch" : shrine ? "shingle" : "east", tones: straw ? STRAW : shrine ? SHINGLE : KAWARA, pitch: 0.72, over: 0.6, form: "irimoya", sag: straw ? 0 : 0.14, flick: straw ? 0 : 0.26, thick: 0.34, wood: "#6a4632", rafters: true };
  w.box(t.W - 0.4, 0.08, t.D - 0.4, 0, 0, 0, "#cfc9ba", { top: "#e6e1d2", round: 0.02 });
  for (let i = 0; i < 9; i++) w.box(S / 9 - 0.015, 0.12, S + 0.2, x - S / 2 + ((i + 0.5) / 9) * S, y, z, dim(wood, 0.94 + (i % 3) * 0.05), { top: dim("#d9a874", 0.95 + (i % 3) * 0.05) }); w.box(S - 0.2, y - 0.1, S - 0.2, x, y / 2, z, "#4a362a");
  for (const a of [-1, 1]) for (const b of [-1, 1]) w.rod(v(x + a * (S / 2 - 0.1), 0, z + b * (S / 2 - 0.1)), v(x + a * (S / 2 - 0.1), h, z + b * (S / 2 - 0.1)), 0.11, dim(wood, 0.94), { sides: 12, top: wood }); for (const b of [-1, 1]) { w.beam(v(x - S / 2, h - 0.1, z + b * (S / 2 - 0.1)), v(x + S / 2, h - 0.1, z + b * (S / 2 - 0.1)), 0.14, 0.22, wood, v(0, 1, 0)); w.beam(v(x + b * (S / 2 - 0.1), h - 0.1, z - S / 2), v(x + b * (S / 2 - 0.1), h - 0.1, z + S / 2), 0.14, 0.22, wood, v(0, 1, 0)); }
  const f = new Face(v(x - S / 2, 0, z - S / 2 + 0.05), v(x + S / 2, 0, z - S / 2 + 0.05), y, h - 0.2); walling(w, f, "boards", "#d9ae7a", { foot: false }); w.beam(f.at(S * 0.5, y, 0.05), f.at(S * 0.44, y + 1.2, 0.05), 0.1, 0.03, "#6d4a32", f.n); for (const [u, q, k] of [[0.42, 1.3, 0.34], [0.58, 1.05, 0.3], [0.34, 0.9, 0.26], [0.52, 1.5, 0.24], [0.66, 0.75, 0.22]]) w.add(f.pin(part(ball(12, 8), "#3f7f52", [0, 0, 0.05], [0, 0, 0], [k * 1.3, k * 0.62, 0.04], 0.15, "#6aa866"), S * u, y + q));
  roof(w, { x0: x - S / 2, x1: x + S / 2, z0: z - S / 2, z1: z + S / 2, y: h }, r);
  const x0 = -t.W / 2 + 0.4, x1 = x - S / 2, zb = z - S / 2 + 0.7, m = { x0, x1: x0 + 1.5, z0: zb - 0.8, z1: zb + 0.8 }; for (const q of Object.values(faces(m, 0, h - 0.2))) walling(w, q, "plaster", "#efe4cc"); w.box(x1 - m.x1, 0.12, 1, (x1 + m.x1) / 2, y, zb, wood, { top: "#d9a874" }); for (let i = 0; i < 3; i++) { const px = m.x1 + ((i + 0.5) / 3) * (x1 - m.x1); w.rod(v(px, 0, zb + 0.45), v(px, h - 0.3, zb + 0.45), 0.06, wood); w.add(part(cone(9), "#3f7f45", [px, 0.62, zb + 0.9], [0, 0, 0], [0.26, 0.9, 0.26], 0.15, "#6aa85a")); } w.rod(v(m.x1, y + 0.45, zb + 0.45), v(x1, y + 0.45, zb + 0.45), 0.03, wood); w.box(0.05, 1.3, 0.9, m.x1 + 0.03, y + 0.7, zb, "#c9583a", { top: "#e6b84a" }); roof(w, { x0, x1, z0: zb - 0.75, z1: zb + 0.65, y: h - 0.24 }, { ...r, form: "gable", over: 0.36, flick: 0, sag: 0 });
}
const kabuki: Build = (w, t) => {
  const s = styled(w, t, "eastasian-house-japanese-grand", { win: "slats", dormers: undefined, wings: false }); raise(w, s, { ...t, storeys: 2 }); const z = t.D / 2 - 0.16, W = t.W - 1, f = new Face(v(-W / 2, 0, z), v(W / 2, 0, z), 0, 4), n = Math.max(4, Math.round(W / 0.72));
  for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * W; if (Math.abs(u - W / 2 - t.door) < 0.7) continue; w.add(f.pin(part(block(0.5, 0.86, 0.06, 0.04), "#f6eed8", [0, 0, 0.18]), u, 2.5), f.pin(part(ball(10, 8), ["#c9372f", "#27476d", "#3f7a4a", "#d99a2c"][i % 4], [0, 0.12, 0.22], [0, 0, 0], [0.16, 0.2, 0.03], 0.1), u, 2.5), f.pin(part(block(0.3, 0.07, 0.03, 0.1), "#2a2430", [0, -0.24, 0.22]), u, 2.5)); }
  for (let i = 0; i < n * 1.4; i++) { const u = ((i + 0.5) / (n * 1.4)) * W; w.rod(f.at(u, 1.9, 0.46), f.at(u, 1.95, 0.46), 0.02, "#54382a"); w.add(f.pin(part(ball(9, 7), "#d9402f", [0, 0, 0.46], [0, 0, 0], [0.12, 0.16, 0.12], 0.3), u, 1.76)); }
  const y = 5.1, d = t.door * 0.6; w.box(1.7, 0.16, 1.5, d, y, z - 0.9, "#54382a"); for (const a of [-1, 1]) for (const b of [-1, 1]) w.rod(v(d + a * 0.7, y - 1.6, z - 0.9 + b * 0.6), v(d + a * 0.7, y + 1.2, z - 0.9 + b * 0.6), 0.07, "#54382a"); w.box(1.5, 0.6, 0.05, d, y + 0.36, z - 0.26, "#27476d", { round: 0.04 }); w.add(part(ball(12, 8), "#f6eed8", [d, y + 0.36, z - 0.22], [0, 0, 0], [0.2, 0.2, 0.03], 0.1)); roof(w, { x0: d - 0.8, x1: d + 0.8, z0: z - 1.6, z1: z - 0.2, y: y + 1.2 }, { cover: "east", tones: KAWARA, pitch: 0.7, over: 0.3, form: "hip" });
};
const cinema: Build = (w, t) => {
  const s = styled(w, t, "mod-deco", { fin: w.pick(["#d9402f", "#3f9a94", "#e0a83a"], 6), win: "none", storey: 2.7, wall: /brick/.test(t.wall) ? "brick" : "plaster", tone: /brick/.test(t.wall) ? "#a9604a" : w.pick(["#f2dcb4", "#a9d4cc", "#f0c8a4"], 3) }); raise(w, s, { ...t, storeys: 2 }); const z = t.D / 2 - 0.16, W = t.W - 0.8, k = Math.min(W, 5.4), x = Math.min(W / 2 - k / 2, Math.max(k / 2 - W / 2, t.door)), f = new Face(v(x - k / 2, 0, z), v(x + k / 2, 0, z), 0, 3);
  w.box(k, 0.62, 1.2, x, 2.6, z + 0.5, "#fbf3dc", { round: 0.06 }); for (const y of [2.26, 2.94]) w.box(k + 0.08, 0.1, 1.28, x, y, z + 0.5, "#c9372f"); for (let i = 0, n = Math.round(k / 0.24); i <= n; i++) for (const y of [2.26, 2.94]) w.glass(part(ball(7, 5), "#ffe9a0", [x - k / 2 + (i / n) * k, y, z + 1.16], [0, 0, 0], 0.055, 0.6), true); for (let i = 0; i < 9; i++) if (i !== 4) w.box(0.16 + (i % 3) * 0.06, 0.22, 0.03, x - k * 0.36 + (i / 8) * k * 0.72, 2.6, z + 1.11, "#2a2430");
  for (let i = 0, n = Math.max(2, Math.round(k / 1.1)); i < n; i++) door3(w, f, ((i + 0.5) / n) * k, 0.04, "glass", { frame: "#c9a24a", leaf: "#7a2f2a" }, { W: 0.9, H: 1.9 }); const e = W / 2 - 0.1; w.box(0.26, 3.4, 0.7, e, 4, z + 0.36, "#c9372f", { round: 0.1 }); for (let i = 0; i < 6; i++) w.glass(part(block(0.3, 0.36, 0.42, 0.1), "#fff0b8", [e, 2.7 + i * 0.52, z + 0.38], [0, 0, 0], 1, 0.5), true);
};
const baths: Build = (w, t) => {
  const s = styled(w, t, "casa-toscana", { wall: /brick/.test(t.wall) ? "brick" : /stone/.test(t.wall) ? "ashlar" : "plaster", tone: /brick/.test(t.wall) ? "#b9785a" : /stone/.test(t.wall) ? "#dcc9a0" : "#efdcb8", stone: "#efe2c4", win: "arch", winH: 1.1, corner: "pilaster", cornice: "#efe2c4", storey: 2.3, stack: undefined, balcony: undefined, box: undefined, homely: undefined }), W = t.W - 0.4, D = t.D - 0.5, k = W * 0.42, R = k * 0.34, h = 3 + R, r: RoofStyle = { cover: "barrel", tones: TERRACOTTA, pitch: 0.4, over: 0.24, verge: 0.2 };
  for (const e of [-1, 1]) { const b = { x0: e < 0 ? -W / 2 : k / 2 - 0.1, x1: e < 0 ? -k / 2 + 0.1 : W / 2, z0: -D / 2 + 0.5, z1: D / 2 - 0.5 }; mass(w, s, b, { storeys: 1, roof: { ...r, form: "hip" }, blind: [e < 0 ? "right" : "left"] }); }
  const b = { x0: -k / 2, x1: k / 2, z0: -D / 2, z1: D / 2 }; for (const [side, q] of Object.entries(faces(b, 0, h))) walling(w, q, s.wall, s.tone, { head: side === "front" || side === "back" ? (u) => h + 0.4 * (k / 2) * (1 - Math.abs((2 * u) / k - 1)) : undefined }); const f = faces(b, 0, h).front; w.box(k + 0.2, 0.18, 0.2, 0, 2.6, b.z1 + 0.04, "#efe2c4"); fanlight(w, f, k / 2, 2.78, R, R, "#efe2c4"); door3(w, f, k / 2, 0.05, "portal", { frame: "#6a4030", leaf: "#6a4030", stone: "#efe2c4" }, { W: 1.3, H: 2.1, step: "#efe2c4", lamp: true }); for (const e of [-1, 1]) window3(w, f, k / 2 + e * k * 0.32, 0.8, 0.6, 1.2, "arch", s.joint, e); roof(w, { ...b, y: h }, { ...r, form: "front" });
  chimney(w, W / 2 - 0.7, 0, -D / 2 + 0.9, 5, "brick", { W: 0.8, pots: 0 });
};
const keep: Build = (w, t) => {
  const W = Math.min(t.W - 0.6, 5.6), D = Math.min(t.D - 0.5, 4.6), b = { x0: -W / 2, x1: W / 2, z0: -t.D / 2 + 0.25, z1: -t.D / 2 + 0.25 + D }, h = 7.2, stone = "#c4b89c", s = styled(w, t, "house-early-stone", { wall: "ashlar", tone: stone, stone: "#ddd2b6", corner: "quoin", win: "lancet", winH: 1.1, winW: 0.5, gap: 1.8, porch: undefined, wings: false, dormers: undefined, stack: undefined, box: undefined, homely: undefined, storey: 2.4, string: "#ddd2b6", roof: { edge: "crenel", tone: "#d3c8ac", clutter: ["hatch"] } }); mass(w, s, b, { storeys: 3, door: t.door < b.x1 && t.door > b.x0 ? t.door : 0 });
  for (const a of [-1, 1]) for (const c of [b.z0, b.z1]) { w.add(part(tube(1, 1.08, 16), dim(stone, 0.84), [(a * W) / 2, (h + 1) / 2, c], [0, 0, 0], [0.62, h + 1, 0.62], 0.14, stone), part(ring(0.12, 18), "#ddd2b6", [(a * W) / 2, h + 1, c], [Math.PI / 2, 0, 0], 0.66, 0.2)); w.add(part(cone(16), SLATE[1], [(a * W) / 2, h + 1.8, c], [0, 0, 0], [0.84, 1.6, 0.84], 0.35, SLATE[2])); w.rod(v((a * W) / 2, h + 2.5, c), v((a * W) / 2, h + 3.3, c), 0.03, "#7a5638", { sides: 5 }); if (c === b.z1) w.box(0.6, 0.3, 0.03, (a * W) / 2 + 0.32, h + 3.1, c, "#b5402c"); }
  if (t.W - W > 2) { const e = t.door > 0 ? -1 : 1, q = { x0: e > 0 ? W / 2 + 0.3 : -t.W / 2 + 0.3, x1: e > 0 ? t.W / 2 - 0.3 : -W / 2 - 0.3, z0: b.z0 + 0.6, z1: b.z1 - 0.4 }; if (q.x1 - q.x0 > 1.2) mass(w, s, q, { storeys: 1, roof: { cover: "slab", tones: SLATE, pitch: 0.8, over: 0.2, form: "gable" } }); }
};
/** Public rooms, theatres and courts. First match wins. */
/** The open sides and five bays of the Mamluk audience hall leave the dais visible from the court. */
const iwan: Build = (w, t) => {
  const W = t.W - 1.25, D = t.D - 1.12, H = 3.5, pale = "#f1dfba", dark = "#9a5741";
  const f = faces({ x0: -W / 2, x1: W / 2, z0: -D / 2, z1: D / 2 }, 0.22, H);
  w.box(W + 0.78, 0.24, D + 0.78, 0, 0.1, 0, "#bd9661", { top: pale });
  w.box(2.9, 0.22, 1.12, 0, 0.31, -D / 2 + 0.57, dark, { top: pale });
  w.box(W + 0.22, H - 0.23, 0.29, 0, (H + 0.22) / 2, -D / 2, "#bd956f", { top: pale });
  // A woven runner leads through the central bay to the cushioned dais.
  const mat = Math.min(W * 0.18, 1.82), teal = "#226565", gold = "#e5b04e";
  w.box(mat, 0.03, D - 0.8, 0, 0.229, 0.72, "#a73729");
  w.box(1.62, 0.19, 0.7, 0, 0.5, -D / 2 + 0.64, teal, { round: 0.08 });
  for (const e of [-1, 1]) {
    w.box(0.075, 0.02, D - 0.84, e * (mat / 2 - 0.1), 0.248, 0.72, gold);
    w.box(mat, 0.016, 0.09, 0, 0.26, D / 2 + e * 0.13, teal);
    w.add(part(ball(10, 7), "#bb3e28", [e * 0.64, 0.67, -D / 2 + 0.66], [0, 0, 0], [0.15, 0.13, 0.29], 0.14));
  }
  const inside = new Face(v(-W / 2, 0, -D / 2 + 0.15), v(W / 2, 0, -D / 2 + 0.15), 0.22, H);
  for (const e of [-1, 1]) window3(w, inside, W / 2 + e * W * 0.31, 0.82, 0.79, 1.33, "jali", { frame: dark, stone: pale });
  const pillar = (x: number, z: number) => {
    w.rod(v(x, 0.28, z), v(x, 2.01, z), 0.157, "#b4875b", { end: 0.131, top: pale, sides: 12 });
    for (const y of [0.32, 2.01]) w.box(0.42, 0.19, 0.42, x, y, z, pale);
  };
  for (const q of [f.front, f.left, f.right]) {
    const widths = q === f.front ? [0, 0.184, 0.368, 0.632, 0.816, 1] : [0, 0.5, 1];
    for (let i = 1; i < widths.length; i++) {
      const u = q.long * (widths[i] + widths[i - 1]) / 2, width = q.long * (widths[i] - widths[i - 1]);
      const high = q === f.front && i === 3, rise = high ? 1.22 : 0.91;
      const arch = crown(width, "point", 10).map(([x, y]): [number, number] => [x, y * rise / (width * 0.866)]);
      const spandrel = w.sheet("ashlar");
      for (let j = 1; j < arch.length; j++) {
        const [a, y] = arch[j - 1], [b, z] = arch[j];
        spandrel.quad([q.at(u + a, 2.08 + y), q.at(u + b, 2.08 + z), q.at(u + b, H), q.at(u + a, H)], C("#d5b081"),
          [[a, y], [b, z], [b, 1.42], [a, 1.42]], [0.86, 0.86, 1, 1]);
      }
      surround(w, q, u, 2.08, width, 0, arch, pale, 0.154, 0.14, false, dark);
    }
    for (const u of q === f.front ? widths : [0.5]) {
      const p = q.at(q.long * u, 0);
      pillar(p.x, p.z);
    }
  }
  w.box(W + 0.51, 0.25, D + 0.5, 0, H, 0, "#b48654", { top: pale });
  w.box(W + 0.55, 0.105, D + 0.54, 0, H - 0.035, 0, teal);
  w.box(W + 0.64, 0.09, D + 0.62, 0, H + 0.124, 0, dark, { top: pale });
  w.sheet("ashlar").quad([v(-W / 2, H + 0.175, D / 2), v(W / 2, H + 0.175, D / 2), v(W / 2, H + 0.175, -D / 2), v(-W / 2, H + 0.175, -D / 2)], C("#d7b58a"), [[0, 0], [W, 0], [W, D], [0, D]]);
  const r = Math.min(D * 0.43, W * 0.18), apex = H + 0.89 + r * 0.97;
  w.add(part(tube(1, 1, 8), "#d2aa79", [0, H + 0.51, 0], [0, Math.PI / 8, 0], [r * 1.07, 0.76, r * 1.07], 0.11, pale));
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, x = Math.sin(a), z = Math.cos(a);
    for (const e of [-1, 1]) w.box(0.18, 0.38, 0.055, x * r + z * e * 0.18, H + 0.51, z * r - x * e * 0.18, "#62453d", { rot: [0, a, 0] });
  }
  w.add(part(tube(1, 1, 8), dark, [0, H + 0.84, 0], [0, Math.PI / 8, 0], [r * 1.12, 0.13, r * 1.12], 0.11, pale));
  dome(w, 0, H + 0.89, 0, r, r * 0.97, { finish: "plaster", tones: ["#e7ce97", "#fff0cc"], line: q => Math.sqrt(Math.max(0, 1 - q * q)) });
  w.rod(v(0, apex - 0.07, 0), v(0, apex + 0.71, 0), 0.084, "#ac712a", { end: 0.013 });
  for (const i of [0, 1]) w.add(part(ball(10, 6), gold, [0, apex + 0.11 + i * 0.24, 0], [0, 0, 0], 0.152 - 0.055 * i, 0.54));
};

export const HALLS: [RegExp, Build][] = [
  [/^precinct-amphitheatre/, amphitheatre], [/^precinct-ballcourt/, ballcourt], [/theatre-noh/, noh], [/theatre-kabuki/, kabuki], [/theatre-picture/, cinema], [/hall-thermae/, baths], [/hall-keep/, keep],
  [/theatre-playhouse/, (w, t) => raise(w, styled(w, t, "euro-vienna", { wall: /brick/.test(t.wall) ? "brick" : "plaster", tone: /brick/.test(t.wall) ? "#b0644c" : w.pick(["#f0e2c0", "#e9d2b0", "#dfe0cc"], 3), win: "sash", winH: 1.3, porch: "portico", door: "double", lamp: true, roof: { cover: "slab", tones: SLATE, pitch: 0.7, over: 0.14, form: "hip" } }), { ...t, storeys: 3 })],
  [/hall-sento/, (w, t) => { raise(w, styled(w, t, "eastasian-house-japanese-grand", { dormers: undefined, wings: false, roof: { cover: /shingle/.test(t.roofing) ? "shingle" : "east", tones: /shingle/.test(t.roofing) ? SHINGLE : KAWARA, pitch: 0.72, over: 0.6, form: "irimoya", sag: 0.14, flick: 0.24, rafters: true, wood: "#54382a" } }), { ...t, storeys: 1 }); chimney(w, t.W / 2 - 0.9, 0, -t.D / 2 + 0.7, 5.6, "brick", { W: 0.7, pots: 0 }); }],
  [/hall-open-shelter/, (w, t) => { const W = t.W - 1, D = t.D - 1, h = 1.9, brush = /-1$/.test(t.family), wood = "#7a5638"; w.box(W + 0.5, 0.08, D + 0.5, 0, 0, 0, "#b98f5e", { top: "#cfa675", round: 0.03 }); const n = Math.max(2, Math.round(W / 1.8)); for (let i = 0; i <= n; i++) for (const z of [-D / 2, D / 2]) { const x = -W / 2 + (i / n) * W; w.rod(v(x, 0, z), v(x, h, z), 0.13, dim(wood, 0.92), { end: 0.1, sides: 10, top: wood }); if (/-2$/.test(t.family)) for (const y of [0.6, 1.1, 1.5]) w.add(part(ring(0.16, 14), ["#b5402c", "#efe0c0", "#3a2a24"][Math.round(y * 2) % 3], [x, y, z], [Math.PI / 2, 0, 0], 0.13, 0.15)); } for (const z of [-D / 2, D / 2]) w.beam(v(-W / 2 - 0.2, h, z), v(W / 2 + 0.2, h, z), 0.15, 0.16, wood, v(0, 1, 0)); roof(w, { x0: -W / 2, x1: W / 2, z0: -D / 2, z1: D / 2, y: h + 0.05 }, { cover: brush ? "palm" : "thatch", tones: brush ? ["#8f8a4a", "#a9a25c", "#75703c"] : REED, pitch: brush ? 0.34 : 0.78, over: 0.5, form: "hip", thick: brush ? 0.3 : 0.5 }); for (const z of [-D * 0.22, D * 0.22]) { w.box(W * 0.62, 0.14, 0.34, 0, 0.42, z, "#8a6242", { top: "#b08457" }); for (const x of [-W * 0.24, W * 0.24]) w.box(0.16, 0.36, 0.26, x, 0.2, z, wood); } }],
  [/hall-moot/, (w, t) => { const W = t.W - 0.5, D = Math.min(t.D - 0.6, 5), b = { x0: -W / 2, x1: W / 2, z0: t.D / 2 - 0.4 - D, z1: t.D / 2 - 0.4 }, wood = "#5f4230", h = 2.2, H = 4.5, n = Math.max(3, Math.round(W / 1.9)); w.box(W, 0.14, D, 0, 0.03, (b.z0 + b.z1) / 2, "#a59c8c", { top: "#c9c0ae", round: 0.03 }); for (let i = 0; i <= n; i++) for (const z of [b.z0 + 0.15, b.z1 - 0.15]) { const x = -W / 2 + 0.15 + (i / n) * (W - 0.3); w.box(0.3, h, 0.3, x, h / 2, z, dim(wood, 0.95), { top: wood }); w.box(0.44, 0.24, 0.44, x, 0.2, z, "#b8ae9a"); for (const e of [-1, 1]) if (Math.abs(x + e * 0.5) < W / 2) w.beam(v(x, h - 0.6, z), v(x + e * 0.5, h - 0.04, z), 0.1, 0.12, wood); } const g = { x0: b.x0 - 0.2, x1: b.x1 + 0.2, z0: b.z0 - 0.2, z1: b.z1 + 0.24 }, q = faces(g, h, H); w.box(W + 0.44, 0.2, D + 0.48, 0, h, (g.z0 + g.z1) / 2, wood); for (const [side, f] of Object.entries(q)) { walling(w, f, "plaster", "#f3e6c8", { foot: false, head: side === "left" || side === "right" ? (u) => H + 1.05 * (f.long / 2) * (1 - Math.abs((2 * u) / f.long - 1)) : undefined }); framing(w, f, wood, { brace: "herring", bay: 1.2, mid: true }); const k = Math.max(2, Math.round(f.long / 2)); for (let i = 0; i < k; i++) window3(w, f, ((i + 0.5) / k) * f.long, h + 0.72, 0.95, 1, "casement", { frame: wood }, i); } const top = roof(w, { ...g, y: H }, { cover: "shingle", tones: SHINGLE, pitch: 1.05, over: 0.36 }); turret(w, 0, top + 0.1, (g.z0 + g.z1) / 2, wood, SHINGLE); for (let i = 0; i < 4; i++) { const x = -W * 0.3 + i * W * 0.2; w.box(0.9, 0.6, 0.5, x, 0.36, b.z1 - 0.7, "#8a6242", { top: "#a87c54" }); for (let k = 0; k < 4; k++) w.add(part(ball(8, 6), ["#d9583a", "#e8b23c", "#5a9a52", "#efe0c0"][(i + k) % 4], [x - 0.3 + k * 0.2, 0.74, b.z1 - 0.68], [0, 0, 0], 0.11, 0.3)); } }],
  [/hall-(rathaus|grammar|stew|charity|union|schola)/, (w, t) => { const f = t.family, s = styled(w, t, /rathaus/.test(f) ? "euro-amsterdam" : /charity|union/.test(f) ? "period-georgian" : /schola/.test(f) ? "house-roman" : /stew/.test(f) ? "house-early-timber" : "house-early-stone"); raise(w, { ...s, wings: /rathaus/.test(f), porch: /charity|union/.test(f) ? "portico" : /schola/.test(f) ? "arcade" : s.porch, winH: 1.25, gable: undefined }, { ...t, storeys: /rathaus|charity|union/.test(f) ? 2 : 1 }); const top = (/rathaus/.test(f) ? 7 : 4.4) + 0.1; if (/rathaus|grammar/.test(f)) turret(w, 0, top, t.D / 2 - 2.5, "#e9e0c8", /rath/.test(f) ? ["#5f9a86", "#76ad98"] : SLATE); if (/stew/.test(f)) for (const x of [-t.W * 0.3, t.W * 0.3]) chimney(w, x, 0, t.D / 2 - 2.8, 5, "stone", { W: 1, pots: 0 }); }],
  [/hall-palace/, (w, t) => raise(w, styled(w, t, "euro-petersburg", { wall: "ashlar", tone: "#e6d6b0", stone: "#f6eed8", win: "sash", winH: 1.4, storey: 2.5, porch: /residence/.test(t.family) ? "portico" : undefined, roof: { cover: "slab", tones: SLATE, pitch: 0.9, over: 0.16, form: "hip" }, dormers: 1, wings: /residence/.test(t.family) }), { ...t, storeys: /residence/.test(t.family) ? 2 : 1 })],
  [/hall-great/, (w, t) => { const s = styled(w, t, "house-early-stone", { wall: "ashlar", tone: "#c9bd9f", stone: "#e3d8be", corner: "quoin", win: "lancet", winH: 1.7, winW: 0.72, gap: 1.9, storey: 3.5, door: "portal", porch: "gable", wings: false, stack: undefined, box: undefined, homely: undefined, dormers: undefined, roof: { cover: "slab", tones: SLATE, pitch: 1.1, over: 0.24, barge: "#e3d8be" } }), b = { x0: -t.W / 2 + 0.3, x1: t.W / 2 - 0.3, z1: t.D / 2 - 0.3 }, n = Math.floor((b.x1 - b.x0 - 0.55) / 1.9); raise(w, s, { ...t, storeys: 1 }); for (let i = 0; i <= n; i++) { const x = b.x0 + 0.1 + (i / n) * (b.x1 - b.x0 - 0.2); if (Math.abs(x - t.door) < 1.1) continue; for (const [h, d] of [[2.9, 0.34], [1.6, 0.62]]) w.box(0.34, h, d, x, h / 2, b.z1 + d / 2, dim("#c9bd9f", 0.84), { top: "#e3d8be", round: 0.05 }); } turret(w, 0, 5.7, b.z1 - 2.3, "#e9e0c8", SLATE); }],
  [/hall-kiva/, (w, t) => { const R = Math.min(t.W, t.D) / 2 - 0.5, tone = /-1$/.test(t.family) ? "#d2a878" : "#c09468", s = w.sheet(/-1$/.test(t.family) ? "mud" : "rubble"), h = 0.95; s.net(40, 4, (i, j) => { const a = -(i / 40) * Math.PI * 2, [r, y] = [[1.03, 0], [1, h], [0.86, h], [0.86, h - 0.22]][Math.min(3, j)]; return { p: v(Math.cos(a) * R * r, y, Math.sin(a) * R * r), uv: [(i / 40) * R * 6.3, y + (1 - r) * R], c: dim(tone, j > 2 ? 0.7 : 1) }; }); w.add(part(tube(1, 1, 36), "#b98a5e", [0, h - 0.24, 0], [0, 0, 0], [R * 0.87, 0.06, R * 0.87], 0.08, "#d0a070")); for (let i = -4; i <= 4; i++) { const l = Math.sqrt(Math.max(0, 1 - (i / 5) ** 2)) * R; w.rod(v((i / 5) * R, h - 0.36, -l - 0.24), v((i / 5) * R, h - 0.36, l + 0.24), 0.075, "#7a5638", { sides: 8 }); } w.box(1.1, 0.12, 1.1, 0, h - 0.14, 0, "#7a5638", { top: "#9a7350" }); w.box(0.78, 0.13, 0.78, 0, h - 0.12, 0, "#1c1a22"); for (const x of [-0.2, 0.2]) w.rod(v(x, h - 0.5, 0.25), v(x, h + 1.7, -0.5), 0.05, "#8a6242", { sides: 7 }); for (let i = 0; i < 6; i++) w.rod(v(-0.24, h - 0.1 + i * 0.29, 0.12 - i * 0.1), v(0.24, h - 0.1 + i * 0.29, 0.12 - i * 0.1), 0.032, "#a5784e", { sides: 6 }); for (let i = 0; i < 5; i++) w.box(1, 0.2, 0.26, t.door, h - 0.1 - i * 0.2, R + 0.1 + i * 0.2 - 0.05, tone); }],
  [/hall-sweat/, (w, t) => { const R = Math.min(t.W, t.D) / 2 - 0.6, hide = !/-[12]$/.test(t.family); dome(w, 0, 0, -0.3, R, R * 0.8, { finish: hide ? "cloth" : "mud", tones: hide ? ["#a9835c", "#c09a70", "#8f6c4a"] : ["#a57c50", "#b98f60", "#8f9a5a"], line: (q) => Math.sqrt(Math.max(0, 1 - q * q)), rows: 12 }); w.add(part(ball(14, 10), "#1c1a22", [0, 0.36, R - 0.36], [0, 0, 0], [0.42, 0.48, 0.14])); for (let i = 0; i < 9; i++) w.add(part(ball(8, 6), "#8f877a", [Math.cos(i * 0.7) * 0.5, 0.12, R + 0.55 + Math.sin(i * 0.7) * 0.4], [i, 0, 0], 0.16, 0.1, "#b8b0a2")); w.add(part(ball(9, 7), "#ff9a3c", [0, 0.2, R + 0.55], [0, 0, 0], [0.22, 0.3, 0.2], 0.3)); if (hide) for (let i = 0; i < 10; i++) w.add(part(ball(7, 5), "#8f877a", [Math.cos(i * 0.628) * (R + 0.08), 0.1, -0.3 + Math.sin(i * 0.628) * (R + 0.08)], [0, i, 0], 0.17, 0.1, "#b8b0a2")); }],
  [/hall-audience/, (w, t) => {
    if (Math.abs((t.lon ?? 0) - 31.26) < 2 && Math.abs((t.lat ?? 0) - 30.04) < 1.5 && (t.year ?? 0) >= 1250 && (t.year ?? 0) < 1600 && t.W >= 8) return iwan(w, t);
    raise(w, styled(w, t, "westasian-house-levantine", { wall: "ashlar", tone: "#dfc79a", porch: "arcade", stone: "#efe0ba", win: "arch", winH: 1.2, storey: 3, door: "portal", roof: { edge: "stepped", tone: "#efe0ba", tall: 0.36 } }), { ...t, storeys: 1 }); dome(w, 0, 3.2, -t.D * 0.1, 1.3, 1.2, { finish: "plaster", tones: ["#efe0ba", "#f6ecd0"], line: (q) => Math.sqrt(Math.max(0, 1 - q * q)) }); }],
];
