import * as THREE from "three";
import { faces, grow, mass, quoins, raise, terrace, type Box, type Flat, type Site, type Style } from "./assemble";
import { ball, cone, part, ring, tube } from "./clay";
import { block, C, dim, Face, v, walling, type Finish, type Works } from "./kit";
import { Maker } from "./maker";
import { door3, window3, type DoorStyle, type WindowStyle } from "./openings";
import { dome, roof, type RoofStyle } from "./roofs";
import { KAWARA, PALM, SHINGLE, SLATE, styleFor, TERRACOTTA } from "./traditions";

type Build = (w: Works, t: Site) => void;
const round = (q: number) => Math.sqrt(Math.max(0, 1 - q * q)), onion = (q: number) => (q < 0.42 ? 0.86 + 0.24 * Math.sin((q / 0.42) * Math.PI * 0.62) : 1.05 * Math.max(0.02, 1 - (q - 0.42) / 0.58) ** 1.5 + 0.02), bulb = (q: number) => 0.9 * round(q ** 1.3) + 0.12 * Math.sin(Math.min(1, q * 2) * Math.PI);
const box4 = (w: Works, b: Box, y0: number, y1: number, f: Finish, c: string, head?: (side: string) => ((u: number) => number) | undefined, foot = y0 < 0.3) => { const q = faces(b, y0, y1); for (const [side, s] of Object.entries(q)) walling(w, s, f, c, { head: head?.(side), foot, eave: true }); return q; };
const finial = (w: Works, x: number, y: number, z: number, k: "cross" | "moon" | "spike" | "ball", c = "#e0b24a", s = 1) => { w.rod(v(x, y - 0.1, z), v(x, y + 0.5 * s, z), 0.032 * s, c, { gloss: 0.7 }); w.add(part(ball(9, 7), c, [x, y + 0.06 * s, z], [0, 0, 0], 0.09 * s, 0.7)); if (k === "cross") w.rod(v(x - 0.15 * s, y + 0.34 * s, z), v(x + 0.15 * s, y + 0.34 * s, z), 0.03 * s, c, { gloss: 0.7 }); else if (k === "moon") w.add(part(new THREE.TorusGeometry(1, 0.2, 6, 14, 4.6), c, [x, y + 0.6 * s, z], [0, 0, 2.4], 0.12 * s, 0.7)); else if (k === "ball") w.add(part(ball(9, 7), c, [x, y + 0.36 * s, z], [0, 0, 0], 0.07 * s, 0.7)); };
const steps = (w: Works, W: number, D: number, n: number, rise: number, c: string, x = 0, z = 0, tread = 0.3) => { for (let i = 0; i < n; i++) { const k = (n - 1 - i) * tread; w.box(W + k * 2, rise, D + k * 2, x, (i + 0.5) * rise, z, dim(c, 0.82), { top: c, round: 0.08 }); } return n * rise; };
const column = (w: Works, x: number, y0: number, y1: number, z: number, r: number, c: string, cap: "plain" | "leaf" | "bracket" | "lotus" = "plain") => { w.rod(v(x, y0 + 0.1, z), v(x, y1 - 0.12, z), r, dim(c, 0.92), { end: r * 0.84, sides: 14, top: c }); w.box(r * 2.9, 0.12, r * 2.9, x, y0 + 0.06, z, c); if (cap === "leaf") w.add(part(tube(1.35, 0.9, 12), c, [x, y1 - 0.18, z], [0, 0, 0], [r, 0.24, r], 0.2)); if (cap === "lotus") w.add(part(tube(1.6, 0.8, 12), "#4f8f7a", [x, y1 - 0.26, z], [0, 0, 0], [r, 0.4, r], 0.2, "#d9b04a")); if (cap === "bracket") for (const s of [0.5, 0.8]) w.box(r * 2 + s * 0.6, 0.09, 0.14, x, y1 - 0.24 + s * 0.16, z, "#3f7f8a"); w.box(r * 2.8, 0.11, r * 2.8, x, y1 - 0.05, z, c); };

type Church = { wall: Finish; tone: string; trim: string; roof: RoofStyle; win: WindowStyle; door: DoorStyle; tower: "spire" | "pyramid" | "crenel" | "bellgable" | "none" | "helm"; buttress?: boolean; domes?: { n: 1 | 3 | 5; tones: string[]; line: (q: number) => number; drum?: boolean; finial?: "cross" | "moon" }; aisles?: boolean; bands?: string; h?: number };
/** Nave, aisles, apse and tower, the long way lying back from the street or along it, as the plot allows. */
function church(w: Works, t: Site, s: Church) {
  const along = t.W > t.D * 1.5, L = (along ? t.W : t.D) - 0.7, B = Math.min((along ? t.D : t.W) - 0.7, L * 0.62), h = s.h ?? 3.3, nb = s.aisles ? B * 0.52 : B * 0.78, joint = { frame: s.trim, stone: s.trim, leaf: "#6a4630" }, tw = Math.min(2.4, nb * 0.92), pitch = Math.min(s.roof.pitch, 3.2 / nb * 2);
  // Built facing south, then turned if the nave runs along the street.
  const at = (x: number, z: number): [number, number] => (along ? [z, -x] : [x, z]), turnBox = (x0: number, x1: number, z0: number, z1: number): Box => { const [a, b] = at(x0, z0), [c, d] = at(x1, z1); return { x0: Math.min(a, c), x1: Math.max(a, c), z0: Math.min(b, d), z1: Math.max(b, d) }; }, form = along ? undefined : ("front" as const), half = nb / 2, z1 = L / 2 - (s.tower === "none" || s.tower === "bellgable" ? 0 : tw * 0.7), z0 = -L / 2 + (s.domes ? 0 : Math.min(L * 0.3, half * 0.86)), nave = turnBox(-half, half, z0, z1), gableOf = (y: number, b: number) => (side: string) => ((along ? "left right" : "front back").includes(side) ? (u: number) => y + pitch * b * (1 - Math.abs(u / b - 1)) : undefined);
  const f = box4(w, nave, 0, h, s.wall, s.tone, gableOf(h, half)); quoins(w, nave, 0, h, s.trim);
  roof(w, { ...nave, y: h }, { ...s.roof, pitch, form: along ? "gable" : form });
  if (s.aisles) for (const e of [-1, 1]) { const a = turnBox(e > 0 ? half : -B / 2, e > 0 ? B / 2 : -half, z0 + 0.2, z1 - 0.2), ah = h * 0.56, q = box4(w, a, 0, ah, s.wall, s.tone), out = along ? (e > 0 ? q.back : q.front) : e > 0 ? q.right : q.left, k = Math.max(2, Math.round(out.long / 1.7)); for (let i = 0; i < k; i++) { window3(w, out, ((i + 0.5) / k) * out.long, 0.5, 0.56, ah - 0.75, s.win, joint, i); } if (s.buttress) for (let i = 0; i <= k; i++) { const p = out.at(Math.min(out.long - 0.16, Math.max(0.16, (i / k) * out.long)), 0, 0.16); w.box(0.3, ah + 0.1, 0.42, p.x, ah / 2, p.z, dim(s.trim, 0.86), { top: s.trim, rot: [0, along ? 0 : Math.PI / 2, 0] }); w.add(part(cone(4), s.trim, [p.x, ah + 0.42, p.z], [0, 0.78, 0], [0.18, 0.5, 0.18], 0.15)); }
    const lean = (B / 2 - half) + 0.3, sheet: RoofStyle = { ...s.roof, form: "shed", pitch: 0.55, over: 0.14, verge: 0.1 }; if (!along) { const n = Math.round(out.long / 0.42); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const z = a.z0 + ((i + 0.5) / n) * (a.z1 - a.z0), x = e * (half + ((j + 0.5) / 4) * lean); w.box(lean / 4 + 0.06, 0.06, (a.z1 - a.z0) / n - 0.02, x, ah + 0.62 - ((j + 0.5) / 4) * 0.62, z, dim(s.roof.tones[(i + j) % s.roof.tones.length], 0.84), { top: s.roof.tones[(i * 3 + j) % s.roof.tones.length], rot: [0, 0, -e * 0.62] }); } } else if (e < 0) roof(w, { x0: a.x0, x1: a.x1, z0: a.z0, z1: a.z1, y: ah }, sheet); }
  const sides = along ? [f.front, f.back] : [f.left, f.right], k = Math.max(2, Math.round(L / 1.9)); for (const q of sides) for (let i = 0; i < k; i++) window3(w, q, ((i + 0.5) / k) * q.long, s.aisles ? h * 0.66 : 0.8, 0.6, s.aisles ? h * 0.26 : h - 1.3, s.aisles ? "round" : s.win, joint, i + 20);
  if (s.bands) for (const y of [0.7, 1.4, 2.1, 2.8]) { const g = grow(nave, 0.02); for (const q of Object.values(faces(g, y, y + 0.12))) w.add(q.pin(part(block(q.long, 0.14, 0.05, 0.1), s.bands, [0, 0.06, 0]), q.long / 2, y)); }
  if (!s.domes) { const [ax, az] = at(0, z0), sh = w.sheet(s.wall), R = half * 0.86, ah = h * 0.82; sh.net(16, 2, (i, j) => { const a = Math.PI + (i / 16) * Math.PI, y = [0, 0.4, ah][j], [x, z] = at(Math.cos(a) * R, Math.sin(a) * R); return { p: v(ax + x, y, az + z), uv: [(i / 16) * R * 3.14, y], c: dim(s.tone, j ? 1 : 0.62) }; }, true); dome(w, ax, ah, az, R + 0.16, R * 0.9, { finish: "plaster", tones: [s.roof.tones[0], s.roof.tones[1]], line: (q) => 1 - q * 0.96, rows: 5 }); }
  // The west front.
  const face = along ? (t.door > 0 ? f.right : f.left) : f.front, front = f.front, du = along ? Math.min(front.long - 1, Math.max(1, t.door - nave.x0)) : front.long / 2;
  if (s.tower === "none" || s.tower === "bellgable" || along) door3(w, front, du, 0.05, s.door, joint, { W: 1.15, H: 2.15, step: s.trim, lamp: true });
  const [tx, tz] = at(0, L / 2 - tw / 2), top = (x: number, z: number, y: number, wide: number) => {
    if (s.tower === "spire" || s.tower === "helm") { const H = s.tower === "helm" ? 1.7 : 3.2; w.add(part(cone(8), dim(s.roof.tones[1], 0.9), [x, y + H / 2, z], [0, 0.39, 0], [wide * 0.6, H, wide * 0.6], 0.35, s.roof.tones[2] ?? s.roof.tones[0])); for (let i = 1; i < 6; i++) w.add(part(ring(0.02, 8), s.roof.tones[0], [x, y + (i / 6) * H, z], [Math.PI / 2, 0, 0.39], wide * 0.6 * (1 - i / 6) + 0.02, 0.3)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) w.add(part(cone(4), s.trim, [x + sx * wide * 0.43, y + 0.36, z + sz * wide * 0.43], [0, 0.78, 0], [0.15, 0.8, 0.15], 0.2)); finial(w, x, y + H, z, "cross"); }
    else if (s.tower === "pyramid") { const r = roof(w, { x0: x - wide / 2, x1: x + wide / 2, z0: z - wide / 2, z1: z + wide / 2, y }, { ...s.roof, form: "hip", pitch: 0.8, over: 0.2 }); finial(w, x, r - 0.1, z, "cross"); }
    else terrace(w, { x0: x - wide / 2 - 0.08, x1: x + wide / 2 + 0.08, z0: z - wide / 2 - 0.08, z1: z + wide / 2 + 0.08 }, y, { edge: "crenel", tone: s.trim }, [s.wall, s.tone], "#5a4030"); };
  if (s.tower !== "none" && s.tower !== "bellgable") { const b = { x0: tx - tw / 2, x1: tx + tw / 2, z0: tz - tw / 2, z1: tz + tw / 2 }, th = h + pitch * half + 1.5, q = box4(w, b, 0, th, s.wall, s.tone); quoins(w, b, 0, th, s.trim); for (const y of [h * 0.62, h * 1.18]) for (const o of Object.values(faces(b, y, y + 0.1))) w.add(o.pin(part(block(o.long + 0.16, 0.13, 0.14, 0.2), s.trim, [0, 0, 0.02]), o.long / 2, y)); for (const [side, o] of Object.entries(q)) { window3(w, o, tw / 2, th - 1.35, 0.72, 1.05, s.win, joint, side.length); if (side !== "back") window3(w, o, tw / 2, h * 0.72, side === "front" && !along ? 0.95 : 0.5, 0.95, side === "front" && !along && s.win === "lancet" ? "rose" : s.win, joint, 9); } if (!along) door3(w, q.front, tw / 2, 0.05, s.door, joint, { W: 1.15, H: 2.1, step: s.trim, lamp: true }); top(tx, tz, th, tw); }
  else if (s.tower === "bellgable") { const g = face, W2 = Math.min(3, g.long * 0.62), y = h + (along ? 0.4 : pitch * half * 0.55), p = along ? front : g, u = along ? du : g.long / 2; for (const [i, k2] of [1, 0.62].entries()) { w.add(p.pin(part(block(W2 * k2, 1.15, 0.34, 0.06), dim(s.tone, 0.86), [0, 0.56, -0.12], [0, 0, 0], 1, 0.15, s.tone), u, y + i * 1.12), p.pin(part(block(W2 * k2 + 0.16, 0.12, 0.44, 0.2), s.trim, [0, 1.14, -0.12]), u, y + i * 1.12)); for (const e of i ? [0] : [-1, 1]) { w.add(p.pin(part(block(0.5, 0.72, 0.4, 0.3), "#2a2430", [e * W2 * 0.24, 0.52, -0.1]), u, y + i * 1.12), p.pin(part(tube(0.4, 1, 12), "#b8893a", [e * W2 * 0.24, 0.5, 0.06], [0, 0, 0], [0.17, 0.3, 0.17], 0.7), u, y + i * 1.12)); } } const c = p.at(u, y + 2.34, -0.1); finial(w, c.x, c.y, c.z, "cross", "#5a4a3a"); window3(w, p, u, h * 0.62, 0.9, 0.9, "round", joint, 3); }
  if (s.domes) { const spots: [number, number, number][] = s.domes.n === 1 ? [[0, 0, 1]] : s.domes.n === 3 ? [[0, 0, 1], [0, L * 0.3, 0.62], [0, -L * 0.3, 0.62]] : [[0, 0, 1], [half * 0.62, L * 0.2, 0.62], [-half * 0.62, L * 0.2, 0.62], [half * 0.62, -L * 0.2, 0.62], [-half * 0.62, -L * 0.2, 0.62]]; for (const [i, [x, z, k2]] of spots.entries()) { const [px, pz] = at(x, z), R = half * (s.domes.n > 3 ? 0.4 : 0.56) * k2 + 0.2, y0 = h + (s.domes.drum ? pitch * half * 0.5 : 0.1), dh = 1.1 * (i ? 0.8 : 1.15); w.add(part(tube(1, 1, 12), dim(s.tone, 0.9), [px, y0 + dh / 2, pz], [0, 0, 0], [R * 0.86, dh, R * 0.86], 0.15, s.tone)); for (let a = 0; a < 8; a++) { const q = (a / 8) * Math.PI * 2; w.glass(part(block(R * 0.24, dh * 0.6, 0.06, 0.3), "#2f4f7a", [px + Math.sin(q) * R * 0.86, y0 + dh * 0.52, pz + Math.cos(q) * R * 0.86], [0, q, 0], 1, 0.7), a % 2 === 0); } w.add(part(ring(0.07, 24), s.trim, [px, y0 + dh, pz], [Math.PI / 2, 0, 0], R * 0.92, 0.2)); const c = s.domes.tones[i % s.domes.tones.length]; dome(w, px, y0 + dh, pz, R, R * (s.domes.line === onion ? 1.9 : 0.86), { finish: "plaster", tones: [c, dim(c, 1.15).getStyle()], line: s.domes.line, rows: 14 }); finial(w, px, y0 + dh + R * (s.domes.line === onion ? 1.86 : 0.84), pz, s.domes.finial ?? "cross", "#e6bb52", 0.9 + k2 * 0.4); } }
}
const minaret = (w: Works, x: number, z: number, H: number, r: number, c: string, trim: string, kind: "pencil" | "square" | "round" | "mud") => {
  if (kind === "mud") {
    // Earth rendering tapers inward. Palm toron follow the batter of the four faces.
    const width = (y: number) => r * (1.42 - 0.81 * y / H), wall = w.sheet("mud");
    for (const q of Object.values(faces({ x0: x - 1, x1: x + 1, z0: z - 1, z1: z + 1 }, 0, H))) {
      const at = (a: number, y: number, d = 0) => q.at(1 + a * width(y), y, width(y) - 1 + d);
      wall.quad([at(-1, 0), at(1, 0), at(1, H), at(-1, H)], C(c), [[0, 0], [2, 0], [2, H], [0, H]], [0.68, 0.68, 1, 1]);
      for (let row = 0; row < 6; row++) {
        const y = H * (0.16 + row * 0.143);
        for (const a of row < 3 ? [-0.77, 0, 0.77] : [-0.71, 0.71])
          w.rod(at(a, y, -0.09), at(a, y - 0.02, 0.27 + 0.15 * w.r(row, 77)), 0.045, "#68432e", { sides: 6 });
      }
      for (const y of [H * 0.57, H * 0.77])
        w.beam(at(0, y, 0.018), at(0, y + 0.41, 0.018), 0.125, 0.045, "#301f1a", q.n);
    }
    const cap = width(H) * 2;
    w.box(cap + 0.11, 0.15, cap + 0.11, x, H, z, trim);
    for (const a of [-1, 1]) for (const b of [-1, 1])
      w.add(part(tube(0.53, 1, 7), c, [x + a * cap * 0.39, H + 0.19, z + b * cap * 0.39], [0, 0, 0], [0.14, 0.38, 0.14], 0.11, trim));
    return;
  }
  if (kind === "square") { const b = { x0: x - r, x1: x + r, z0: z - r, z1: z + r }, q = box4(w, b, 0, H, "plaster", c); for (const o of Object.values(q)) { window3(w, o, r, H * 0.62, r * 0.7, H * 0.2, "jali", { frame: trim, stone: trim }, 1); w.add(o.pin(part(block(r * 1.7, 0.36, 0.05, 0.1), "#2f8a7a", [0, 0, 0.02]), r, H - 0.5)); } terrace(w, grow(b, 0.06), H, { edge: "crenel", tone: trim, tall: 0.2 }, ["plaster", c], "#5a4030"); const k = r * 0.52; box4(w, { x0: x - k, x1: x + k, z0: z - k, z1: z + k }, H, H + 1, "plaster", c); dome(w, x, H + 1, z, k * 1.05, k * 1.1, { finish: "plaster", tones: [trim, c], line: round, rows: 7 }); finial(w, x, H + 1 + k, z, "moon"); return; }
  w.add(part(tube(0.8, 1, 16), dim(c, 0.84), [x, H / 2, z], [0, 0, 0], [r, H, r], 0.16, c)); for (const q of kind === "pencil" ? [0.55, 0.78] : [0.8]) { w.add(part(tube(1.2, 0.8, 16), dim(trim, 0.86), [x, H * q, z], [0, 0, 0], [r * 1.35, 0.3, r * 1.35], 0.16, trim), part(ring(0.06, 20), trim, [x, H * q + 0.34, z], [Math.PI / 2, 0, 0], r * 1.62, 0.2)); for (let i = 0; i < 12; i++) w.rod(v(x + Math.cos(i * 0.5236) * r * 1.6, H * q + 0.14, z + Math.sin(i * 0.5236) * r * 1.6), v(x + Math.cos(i * 0.5236) * r * 1.6, H * q + 0.34, z + Math.sin(i * 0.5236) * r * 1.6), 0.02, trim, { sides: 5 }); }
  if (kind === "pencil") w.add(part(cone(16), "#5f7484", [x, H + 0.7, z], [0, 0, 0], [r * 1.02, 1.5, r * 1.02], 0.4, "#93a9b6")); else dome(w, x, H, z, r * 1.05, r * 1.5, { finish: "plaster", tones: ["#2f95a5", "#4fb3bd"], line: onion, rows: 9 }); finial(w, x, H + (kind === "pencil" ? 1.4 : r * 1.5), z, "moon", "#e6bb52", 0.8);
};
/** A prayer hall under a dome or a flat roof, its towers and its forecourt. */
function mosque(w: Works, t: Site, s: { wall: Finish; tone: string; trim: string; dome?: string; line?: (q: number) => number; half?: boolean; tower: "pencil" | "square" | "round" | "mud" | "none"; n: number; door: DoorStyle; edge: Flat["edge"]; win: WindowStyle; tiles?: string; mud?: boolean }) {
  const mamluk = (t.lat ?? 0) > 22 && (t.lat ?? 0) < 32 && Math.abs((t.lon ?? 0) - 31) < 4 && (t.year ?? 0) >= 1250 && (t.year ?? 0) < 1550;
  const W = t.W - 0.8, D = t.D - 0.7, h = 2.7, court = D > 5.4 ? D * 0.36 : 0, hall = { x0: -W / 2 + 0.3, x1: W / 2 - 0.3, z0: -D / 2, z1: D / 2 - court - 0.1 }, joint = { frame: s.trim, stone: s.trim, leaf: "#6a4630", band: mamluk ? "#a96645" : undefined }, f = box4(w, hall, 0, h, s.wall, s.tone);
  terrace(w, hall, h, { edge: s.edge, tone: s.trim, tall: 0.3, beams: s.mud ? "#6b4a32" : undefined }, [s.wall, s.tone], "#6b4a32");
  for (const q of [f.front, f.left, f.right]) { const n = Math.max(2, Math.round(q.long / 1.5)); for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * q.long; if (q === f.front && Math.abs(u - (t.door - hall.x0)) < 1.4) continue; window3(w, q, u, 0.6, 0.8, 1.4, s.win, joint, i); } }
  const du = Math.min(f.front.long - 1.2, Math.max(1.2, t.door - hall.x0)), p = f.front.at(du, 0, 0), ih = h + 0.9;
  // The great arched doorway stands above the wall.
  w.box(2.3, ih, 0.6, p.x, ih / 2, p.z + 0.06, dim(s.tiles ?? s.tone, 0.86), { top: s.tiles ?? s.tone, round: 0.03 }); const g = new Face(v(p.x - 1.15, 0, p.z + 0.37), v(p.x + 1.15, 0, p.z + 0.37), 0, ih); if (s.tiles) { w.add(g.pin(part(block(2.1, 0.32, 0.05, 0.1), "#f3ead2", [0, 0, 0.02]), 1.15, ih - 0.34)); for (let i = 0; i < 9; i++) w.add(g.pin(part(ball(7, 5), i % 2 ? "#e6bb52" : "#1f5f8a", [-0.92 + i * 0.23, 0, 0.05], [0, 0, 0], [0.08, 0.1, 0.02], 0.4), 1.15, ih - 0.34)); } door3(w, g, 1.15, 0.05, s.door, joint, { W: 1.3, H: 2.5, step: s.trim, lamp: !s.mud });
  if (s.mud) for (let i = 0, n = Math.round(W / 1.5); i <= n; i++) { const x = hall.x0 + (i / n) * (hall.x1 - hall.x0); if (Math.abs(x - p.x) < 1.12) continue; w.add(part(tube(0.5, 1, 10), dim(s.tone, 0.86), [x, (h + 0.8) / 2, hall.z1 + 0.05], [0, 0, 0], [0.32, h + 0.8, 0.26], 0.1, s.tone), part(ball(9, 7), s.tone, [x, h + 0.84, hall.z1 + 0.05], [0, 0, 0], [0.17, 0.24, 0.17], 0.1)); for (const y of [1, 1.8, 2.5]) w.rod(v(x, y, hall.z1), v(x, y, hall.z1 + 0.6), 0.04, "#6b4a32", { sides: 6 }); }
  if (s.dome) { const R = Math.min(hall.x1 - hall.x0, hall.z1 - hall.z0) * 0.31, zc = (hall.z0 + hall.z1) / 2; w.add(part(tube(1, 1.04, 20), dim(s.tone, 0.92), [0, h + 0.5, zc], [0, 0, 0], [R, 1, R], 0.15, s.tone)); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; w.glass(part(block(0.22, 0.5, 0.06, 0.3), "#2f4f6a", [Math.sin(a) * R, h + 0.55, zc + Math.cos(a) * R], [0, a, 0], 1, 0.7), i % 2 === 0); } dome(w, 0, h + 1, zc, R * 1.03, R * (s.line === onion ? 1.7 : 0.92), { finish: "plaster", tones: [s.dome, dim(s.dome, 1.14).getStyle()], line: s.line ?? round, rows: 14 }); finial(w, 0, h + 1 + R * (s.line === onion ? 1.68 : 0.9), zc, "moon", "#e6bb52", 1.3); if (s.half) for (const [x, z] of [[-R * 1.25, 0], [R * 1.25, 0], [0, R * 1.05]]) dome(w, x, h + 0.1, zc + z, R * 0.66, R * 0.62, { finish: "plaster", tones: [s.dome, dim(s.dome, 1.1).getStyle()], line: round, rows: 9 }); }
  if (s.mud && court) {
    w.box(W - 0.55, 0.1, court + 0.1, 0, 0.03, hall.z1 + court / 2, s.tone, { top: s.trim });
    for (const e of [-1, 1]) {
      const x = e * hall.x1;
      w.box(0.33, 1.38, court, x, 0.69, hall.z1 + court / 2, s.tone, { top: s.trim, round: 0.29 });
      w.rod(v(x, 0, hall.z1 + court), v(x, 1.95, hall.z1 + court), 0.28, s.tone, { end: 0.14, top: s.trim });
    }
  } else if (court) { const c = { x0: hall.x0, x1: hall.x1, z0: hall.z1, z1: D / 2 }; w.box(c.x1 - c.x0, 0.12, c.z1 - c.z0, 0, 0.04, (c.z0 + c.z1) / 2, dim(s.mud ? s.tone : "#d9cdb2", 0.86), { top: s.mud ? s.trim : "#e6dcc4", round: 0.03 }); for (const e of [-1, 1]) for (let i = 0, n = Math.max(2, Math.round((c.z1 - c.z0) / 0.9)); i <= n; i++) column(w, e * (c.x1 - 0.2), 0.08, 1.7, c.z0 + 0.3 + (i / n) * (c.z1 - c.z0 - 0.5), 0.1, s.trim); for (const e of [-1, 1]) w.box(0.5, 0.22, c.z1 - c.z0, e * (c.x1 - 0.2), 1.8, (c.z0 + c.z1) / 2, s.trim); w.add(part(tube(1, 1.08, 8), dim(s.trim, 0.9), [Math.sign(t.door || 1) * -W * 0.2, 0.25, c.z1 - (c.z1 - c.z0) / 2], [0, 0.39, 0], [0.62, 0.42, 0.62], 0.2, s.trim), part(tube(1, 1, 8), "#5fc4c8", [Math.sign(t.door || 1) * -W * 0.2, 0.44, c.z1 - (c.z1 - c.z0) / 2], [0, 0.39, 0], [0.5, 0.06, 0.5], 0.9)); }
  if (s.tower === "mud") {
    const e = t.door > 0 ? -1 : 1;
    minaret(w, e * (hall.x1 - 0.82), hall.z1 + 0.1, 5.5 + Math.min(2, W * 0.1), 0.84, s.tone, s.trim, "mud");
    return;
  }
  for (let i = 0; i < s.n; i++) if (s.tower !== "none") minaret(w, (i ? -1 : 1) * (W / 2 - 0.35) * (Math.sign(t.door || -1) === 1 && s.n === 1 ? -1 : 1), hall.z1 - 0.35, s.tower === "square" ? 5 : 6.2, s.tower === "square" ? 0.62 : 0.36, s.tone, s.trim, s.tower);
}
/** Columns all round, a low gable, and steps up to it. */
function peripteral(w: Works, t: Site, s: { c: string; roof: string[]; tone: string; high: boolean; cap: "plain" | "leaf"; paint: [string, string] }) {
  const n = s.high ? 7 : 3, W = t.W - 1.2, D = t.D - (s.high ? 2 : 1), y = steps(w, W, D, n, s.high ? 0.2 : 0.2, s.c, 0, s.high ? -0.5 : 0, s.high ? 0.02 : 0.16), zc = s.high ? -0.5 : 0, H = 3, r = Math.min(0.24, W / 24); if (s.high) for (let i = 0; i < n; i++) w.box(W * 0.62, 0.2, 0.28, 0, (n - i - 0.5) * 0.2, zc + D / 2 + 0.16 + i * 0.26, dim(s.c, 0.84), { top: s.c });
  const nx = Math.max(4, Math.round(W / 1.15)) & ~1, nz = Math.max(3, Math.round(D / 1.2)), x0 = W / 2 - 0.35, z0 = D / 2 - 0.35; for (let i = 0; i < nx; i++) for (const e of s.high ? [1] : [1, -1]) column(w, -x0 + (i / (nx - 1)) * x0 * 2, y, y + H, zc + e * z0, r, s.c, s.cap); for (let i = 1; i < nz - 1; i++) for (const e of [1, -1]) column(w, e * x0, y, y + H, zc - z0 + (i / (nz - 1)) * z0 * 2, r, s.c, s.cap);
  const cella = { x0: -W / 2 + 1.05, x1: W / 2 - 1.05, z0: zc - D / 2 + (s.high ? 0.3 : 1), z1: zc + D / 2 - 1.3 }, f = box4(w, cella, y, y + H, "ashlar", s.tone, undefined, false); door3(w, f.front, f.front.long / 2, y, "bronze", { frame: s.c, stone: s.c }, { W: 1.2, H: 2.3 });
  w.box(W + 0.1, 0.26, D + 0.1, 0, y + H + 0.1, zc, dim(s.c, 0.9), { top: s.c, round: 0.04 }); w.box(W + 0.02, 0.3, D + 0.02, 0, y + H + 0.36, zc, s.paint[0], { round: 0.02 }); for (let i = 0, k = Math.round(W / 0.36); i <= k; i++) w.box(0.15, 0.26, 0.06, -W / 2 + 0.1 + (i / k) * (W - 0.2), y + H + 0.36, zc + D / 2 + 0.03, i % 2 ? s.paint[1] : s.c); w.box(W + 0.34, 0.12, D + 0.34, 0, y + H + 0.56, zc, s.c, { round: 0.2 });
  const b = { x0: -W / 2, x1: W / 2, z0: zc - D / 2, z1: zc + D / 2 }, front = new Face(v(b.x0, 0, b.z1 - 0.1), v(b.x1, 0, b.z1 - 0.1), y + H + 0.6, y + H + 0.62), rise = 0.36 * W / 2; walling(w, front, "plaster", s.paint[1], { head: (u) => y + H + 0.62 + rise * (1 - Math.abs(u / (W / 2) - 1)), foot: false, eave: false }); for (let i = -2; i <= 2; i++) { const q = 1 - Math.abs(i) / 3; w.add(part(ball(10, 8), s.c, [i * W * 0.11, y + H + 0.62 + rise * q * 0.36, b.z1 - 0.04], [0, 0, i * 0.3], [0.15, rise * q * 0.36, 0.12], 0.15)); } roof(w, { ...b, y: y + H + 0.6 }, { cover: "barrel", tones: s.roof, pitch: 0.36, over: 0.2, form: "front", verge: 0.12, barge: s.c, ridge: s.roof[1] });
}
/** A great timbered hall on a stone terrace, its eaves lifting at the corners. */
export function hall(w: Works, t: Site, s: { post: string; wall: string; tones: string[]; tiers?: number; gold?: boolean; rail?: string; flick?: number; cover?: RoofStyle["cover"]; pagoda?: boolean; frame?: string }) {
  const japan = /japanese/.test(t.family) || (t.lon ?? 0) >= 130 && (t.lon ?? 0) < 146 && (t.lat ?? 0) > 30;
  const W = t.W - 1.3, D = t.D - 1.5, base = steps(w, W + 0.7, D + 0.7, 2, 0.26, "#cfc8b8", 0, -0.12, 0.2), b = { x0: -W / 2 + 0.5, x1: W / 2 - 0.5, z0: -D / 2 + 0.3, z1: D / 2 - 0.75 }, h = 2.4; for (let i = 0; i < 4; i++) w.box(1.7, 0.13, 0.26, 0, 0.46 - i * 0.13, D / 2 + 0.32 + i * 0.24, dim("#cfc8b8", 0.84), { top: "#ddd6c6" });
  const f = box4(w, b, base, base + h, "plaster", s.wall, undefined, false), n = Math.max(3, Math.round(f.front.long / 1.35)) | 1; for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * f.front.long; if (i === n >> 1) door3(w, f.front, u, base, "paper", { frame: s.frame ?? s.post, leaf: s.post }, { W: 1.25, H: 1.95 }); else window3(w, f.front, u, base + 0.55, f.front.long / n - 0.34, 1.3, "paper", { frame: s.frame ?? s.post }, i); } for (const q of [f.left, f.right]) window3(w, q, q.long / 2, base + 0.6, Math.min(1.4, q.long * 0.5), 1.1, "paper", { frame: s.frame ?? s.post }, 7);
  // Keep the central bay free and line each bracket set up with a post.
  const z = D / 2 - 0.12, head = base + h, timber = japan ? "#65382b" : "#285c62", cap = japan ? "#ebd3ae" : "#dfac44";
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * (W - 0.2);
    column(w, x, base, head - 0.32, z, 0.136, s.post);
    w.box(0.45, 0.13, 0.36, x, head - 0.29, z, timber);
    w.box(0.15, 0.15, 0.68, x, head - 0.185, z + 0.07, s.post, { top: cap });
    for (const e of [-1, 1]) w.box(0.134, 0.13, 0.31, x + e * 0.16, head - 0.17, z, cap);
    w.box(0.72, 0.105, 0.33, x, head - 0.072, z + 0.06, timber);
  }
  w.box(W + 0.1, 0.18, 0.23, 0, head, z, timber, { top: cap });
  w.box(W, 0.08, 0.27, 0, head + 0.11, z, cap);
  const rail = s.rail;
  if (rail) for (const e of [-1, 1]) {
    const end = W / 2 + 0.16, edge = D / 2 + 0.11, side = Math.min(D * 0.38, 1.75);
    for (const height of [0.25, 0.51]) {
      w.box(end - 0.96, 0.07, 0.08, e * (end + 0.96) / 2, base + height, edge, rail);
      w.box(0.08, 0.07, side, e * end, base + height, edge - side / 2, rail);
    }
    const post = (u: number, depth: number) => {
      w.box(0.109, 0.62, 0.109, e * u, base + 0.31, depth, rail);
      w.add(part(ball(7, 5), japan ? "#4d4940" : "#efe9d6", [e * u, base + 0.65, depth], [0, 0, 0], [0.078, 0.104, 0.078], 0.41));
    };
    for (let i = 0, k = Math.max(1, Math.round((end - 0.96) / 0.84)); i <= k; i++) post(0.96 + (end - 0.96) * i / k, edge);
    for (const k of [0.5, 1]) post(end, edge - k * side);
  }
  const eave = { x0: -W / 2, x1: W / 2, z0: -D / 2, z1: D / 2 - 0.05 }, r: RoofStyle = { cover: s.cover ?? "east", tones: s.tones, pitch: 0.72, over: 0.66, sag: 0.24, flick: s.flick ?? 0.46, form: "irimoya", rafters: true, wood: s.post, ornament: japan ? undefined : "chiwen", ridge: s.tones[0] }; let y = base + h + 0.1;
  for (let i = 0; i < (s.tiers ?? 1); i++) { const last = i === (s.tiers ?? 1) - 1, k = i * 0.62; const g = { x0: eave.x0 + k, x1: eave.x1 - k, z0: eave.z0 + k * 0.8, z1: eave.z1 - k * 0.8 }; if (i) { box4(w, grow(g, -0.32), y - 0.9, y + 0.2, "plaster", s.wall, undefined, false); for (let c = 0; c <= 5; c++) w.box(0.12, 0.7, 0.1, g.x0 + 0.4 + (c / 5) * (g.x1 - g.x0 - 0.8), y - 0.2, g.z1 - 0.28, s.post); } roof(w, { ...g, y }, last ? r : { ...r, form: "hip", pitch: 0.5 }); y += 1.45; }
  if (s.gold) for (const x of [-0.35, 0, 0.35]) finial(w, x, y - 0.1, (eave.z0 + eave.z1) / 2, "spike", "#e6bb52");
}
/** Storeys of roof, each smaller than the last, about a mast. */
function pagoda(w: Works, x: number, z: number, W: number, n: number, post: string, wall: string, tones: string[]) { let y = 0.4; w.box(W + 0.8, 0.4, W + 0.8, x, 0.2, z, dim("#cfc8b8", 0.84), { top: "#ddd6c6" }); for (let i = 0; i < n; i++) { const k = W * (1 - i * 0.12), b = { x0: x - k / 2, x1: x + k / 2, z0: z - k / 2, z1: z + k / 2 }, h = i ? 0.8 : 1.6; const f = box4(w, b, y, y + h, "plaster", wall, undefined, false); for (const q of Object.values(f)) { w.add(q.pin(part(block(k * 0.36, h * 0.72, 0.05, 0.1), post, [0, h * 0.38, 0.02]), k / 2, y)); for (const e of [0.06, 0.94]) w.add(q.pin(part(block(0.12, h, 0.1, 0.1), post, [0, h / 2, 0.02]), k * e, y)); } y += h; roof(w, { ...b, y }, { cover: "east", tones, pitch: 0.42, over: 0.55, form: "hip", flick: 0.24, sag: 0.05, rafters: false, wood: post }); y += 0.42; } w.rod(v(x, y, z), v(x, y + 1.6, z), 0.05, "#c9a24a", { gloss: 0.6 }); for (let i = 0; i < 6; i++) w.add(part(ring(0.16, 14), "#d9b25a", [x, y + 0.4 + i * 0.17, z], [Math.PI / 2, 0, 0], 0.2 - i * 0.02, 0.7)); }
/** Terraces climbing to a shrine. */
function pyramid(w: Works, t: Site, s: { tone: string; trim: string; tiers: number; steep: number; shrines: number; stair: string; roofs: [string, string]; comb?: boolean; finish?: Finish; hut?: boolean; ushnu?: boolean }) {
  const W = t.W - 0.9, D = t.D - 1.5, n = s.tiers, h = Math.min(1.15, (s.steep * D) / 2 / n), z0 = -0.45, cut = Math.min(D * 0.36, W * 0.3) / n; let y = 0; for (let i = 0; i < n; i++) { const k = i * cut, b = { x0: -W / 2 + k, x1: W / 2 - k, z0: z0 - D / 2 + k, z1: z0 + D / 2 - k }, lean = 0.12; for (const q of Object.values(faces(b, y, y + h))) { const sh = w.sheet(s.finish ?? "ashlar"); sh.quad([q.at(0, y), q.at(q.long, y), q.at(q.long - lean, y + h, -lean), q.at(lean, y + h, -lean)], C(s.tone), [[0, y], [q.long, y], [q.long, y + h], [0, y + h]], [0.72, 0.72, 1, 1]); w.add(q.pin(part(block(q.long - lean, 0.2, 0.12, 0.1), dim(s.trim, 0.9), [0, h - 0.12, -lean + 0.05], [0, 0, 0], 1, 0.12, s.trim), q.long / 2, y)); } const g = grow(b, -lean); w.sheet("plaster").quad([v(g.x0, y + h, g.z1), v(g.x1, y + h, g.z1), v(g.x1, y + h, g.z0), v(g.x0, y + h, g.z0)], C(s.trim), [[0, 0], [W, 0], [W, D], [0, D]]); y += h; }
  const stairs = Math.round(y / 0.17), run = (n - 1) * cut + 0.79, sw = Math.min(2.2, W * 0.3), off = s.shrines > 1 ? [-W * 0.17, W * 0.17] : [0]; for (const x of off) { const k = s.shrines > 1 ? sw * 0.72 : sw; for (let i = 0; i < stairs; i++) w.box(k, 0.18, run / stairs + 0.06, x, (i + 0.5) * (y / stairs), z0 + D / 2 + 0.7 - (i + 0.5) * (run / stairs), dim(s.stair, 0.8), { top: s.stair, round: 0.05 }); for (const e of [-1, 1]) w.beam(v(x + e * (k / 2 + 0.14), 0.1, z0 + D / 2 + 0.76), v(x + e * (k / 2 + 0.14), y + 0.12, z0 + D / 2 + 0.7 - run), 0.24, 0.34, s.trim, v(0, 1, 0)); }
  if (s.ushnu) {
    // Vilcashuamán's double seat stands on the open summit, looking out over the stair.
    const width = Math.min(2.05, (W - n * cut * 2) * 0.8), rear = z0 - 0.33;
    w.box(width, 0.42, 0.89, 0, y + 0.2, rear, s.tone, { top: s.trim });
    w.box(width, 0.51, 0.26, 0, y + 0.61, rear - 0.31, s.tone, { top: s.trim });
    for (const i of [-1, 0, 1]) w.box(0.16, 0.27, 0.69, i * (width / 2 - 0.081), y + 0.53, rear + 0.025, s.tone, { top: s.trim });
    return;
  }
  const tw = Math.min(2.4, (W - n * cut * 2 - 0.5) / s.shrines), td = Math.min(2.2, D - n * cut * 2 - 0.5); for (const [i, x] of off.entries()) { const b = { x0: x - tw / 2, x1: x + tw / 2, z0: z0 - td / 2, z1: z0 + td / 2 }, th = 1.55; if (s.hut) { box4(w, b, y, y + 1.4, "mud", "#d2a672", undefined, false); door3(w, faces(b, y, y + 1.4).front, tw / 2, y, "curtain", { frame: "#7a5638" }, { W: 0.7, H: 1.1, cloth: "#b5522f" }); roof(w, { ...b, y: y + 1.4 }, { cover: "thatch", tones: ["#c4aa74", "#dcc592", "#a58b58"], pitch: 1.2, over: 0.36, form: "hip", thick: 0.28 }); continue; } const f = box4(w, b, y, y + th, "plaster", s.trim, undefined, false); door3(w, f.front, tw / 2, y, "curtain", { frame: s.roofs[i % 2] }, { W: 0.76, H: 1.15, cloth: s.roofs[i % 2] }); for (const e of [-1, 1]) w.box(0.22, th, 0.12, x + e * (tw / 2 - 0.14), y + th / 2, b.z1 + 0.04, s.roofs[i % 2]); w.box(tw + 0.2, 0.7, td + 0.16, x, y + th + 0.3, z0, dim(s.roofs[i % 2], 0.86), { top: s.trim, round: 0.05 }); for (let k = 0; k < 7; k++) w.add(part(ball(8, 6), s.trim, [x - tw / 2 + 0.16 + (k / 6) * (tw - 0.32), y + th + 0.32, b.z1 + 0.12], [0, 0, 0], [0.1, 0.1, 0.05], 0.15)); if (s.comb) { w.box(tw * 0.86, 1.3, 0.3, x, y + th + 1.24, z0 - 0.1, dim(s.trim, 0.86), { top: s.trim, round: 0.05 }); for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) w.box(0.2, 0.34, 0.34, x - tw * 0.3 + k * tw * 0.2, y + th + 0.96 + j * 0.5, z0 - 0.1, s.roofs[0]); } else for (let k = 0; k < 5; k++) w.add(part(cone(4), s.trim, [x - tw / 2 + 0.2 + (k / 4) * (tw - 0.4), y + th + 0.86, z0], [0, 0.78, 0], [0.13, 0.4, 0.13], 0.15)); }
  for (const e of [-1, 1]) { const x = e * (off.length > 1 ? W * 0.17 + sw * 0.62 : sw * 0.86); w.add(part(tube(1.2, 0.8, 10), "#8f8578", [x, 0.4, z0 + D / 2 + 0.9], [0, 0, 0], [0.24, 0.7, 0.24], 0.15), part(ball(8, 6), "#ff9a3c", [x, 0.86, z0 + D / 2 + 0.9], [0, 0, 0], [0.16, 0.2, 0.16], 0.2)); }
}
/** A curving tower of stone over a sanctuary, or a gate of the same kind. */
function shikhara(w: Works, t: Site, s: { tone: string; trim: string; kind: "nagara" | "dravida" | "khmer" | "candi"; n: number }) {
  const W = t.W - 1, D = t.D - 1, y = steps(w, W, D, 3, 0.24, s.tone, 0, 0, 0.14), tower = (x: number, z: number, R: number, H: number) => { if (s.kind === "dravida") { const n = 6; for (let i = 0; i < n; i++) { const k = 1 - i * 0.13, h = H / (n + 0.6), c = ["#d9785a", "#4f9aa0", "#e0b050", "#c95f7a"][i % 4]; w.box(R * 2 * k, h * 0.92, R * 1.5 * k, x, y + (i + 0.5) * h, z, dim(s.tone, 0.86), { top: s.trim, round: 0.05 }); for (let a = 0, m = Math.max(3, Math.round(k * 6)); a < m; a++) for (const e of [1, -1]) w.add(part(ball(8, 6), a % 2 ? c : s.trim, [x - R * k * 0.86 + (a / (m - 1)) * R * k * 1.72, y + (i + 0.55) * h, z + e * R * 0.77 * k], [0, 0, 0], [0.12, h * 0.36, 0.1], 0.2)); } w.add(part(tube(1, 1, 16), s.trim, [x, y + H * 0.98, z], [0, 0, Math.PI / 2], [R * 0.36, R * 0.96, R * 0.36], 0.2)); for (let i = -2; i <= 2; i++) finial(w, x + i * R * 0.18, y + H * 0.98 + R * 0.36, z, "spike", "#e6bb52", 0.6); return; }
      const sh = w.sheet("plaster"), rows = 20, cols = 32, ribs = s.kind === "khmer" ? 8 : 4; sh.net(cols, rows, (i, j) => { const q = j / rows, a = -(i / cols) * Math.PI * 2, sq = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** (s.kind === "khmer" ? 0.35 : 0.72), prof = s.kind === "candi" ? 1 - Math.floor(q * 5) / 6.2 : (1 - q ** (s.kind === "khmer" ? 1.9 : 2.6)) * 0.86 + 0.14, step = 1 + 0.05 * Math.sign(Math.sin(q * 48)) + 0.05 * Math.cos(a * ribs * 2), r = R * prof * step * sq * 0.92; return { p: v(x + Math.cos(a) * r, y + q * H, z + Math.sin(a) * r), uv: [(i / cols) * R * 6, q * H], c: C(s.tone).lerp(C(s.trim), (Math.sin(q * 48) > 0 ? 0.5 : 0) + q * 0.3).multiplyScalar(0.92) }; }); w.add(part(ball(18, 10), s.trim, [x, y + H + R * 0.02, z], [0, 0, 0], [R * 0.42, R * 0.17, R * 0.42], 0.2)); for (let i = 0; i < 14; i++) w.add(part(ball(6, 5), dim(s.trim, 0.9), [x + Math.cos(i * 0.4488) * R * 0.4, y + H + R * 0.02, z + Math.sin(i * 0.4488) * R * 0.4], [0, 0, 0], [0.06, R * 0.14, 0.06], 0.2)); finial(w, x, y + H + R * 0.2, z, "ball", "#e6bb52", 1); };
  const R = Math.min(W, D) * 0.27, H = Math.min(5.4, R * 3.4); tower(0, -D * 0.16, R, H); const hallBox = { x0: -Math.min(W * 0.34, 1.9), x1: Math.min(W * 0.34, 1.9), z0: -D * 0.16 + R * 0.7, z1: D / 2 - 0.35 }; box4(w, hallBox, y, y + 1.75, "ashlar", s.tone, undefined, false); const f = faces(hallBox, y, y + 1.75); door3(w, f.front, f.front.long / 2, y, s.kind === "nagara" ? "ogee" : "bronze", { frame: s.trim, stone: s.trim, leaf: "#6a4030" }, { W: 0.95, H: 1.45 }); for (const e of [-1, 1]) column(w, e * (hallBox.x1 - 0.12), y, y + 1.75, hallBox.z1 + 0.16, 0.1, s.trim, "leaf"); for (let i = 0; i < 3; i++) w.box((hallBox.x1 - hallBox.x0) * (1.1 - i * 0.24), 0.26, (hallBox.z1 - hallBox.z0) * (1.06 - i * 0.2), 0, y + 1.86 + i * 0.25, (hallBox.z0 + hallBox.z1) / 2, dim(s.tone, 0.88), { top: s.trim, round: 0.14 });
  if (s.n > 1) for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]].slice(0, s.n - 1)) tower(sx * (W / 2 - R * 0.5), sz * (D / 2 - R * 0.5) - (sz > 0 ? 0.2 : 0), R * 0.42, H * 0.5);
}
function stupa(w: Works, t: Site, s: { tone: string; trim: string; bell: boolean }) { const W = Math.min(t.W, t.D * 1.2) - 0.9, y = steps(w, W, Math.min(W, t.D - 0.9), 3, 0.28, "#efe6d2", 0, 0, 0.18), R = W * 0.4, k = Math.min(1, (t.D / 2 - 0.5) / (R + 0.2)); for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; w.rod(v(Math.cos(a) * (R + 0.24), y, Math.sin(a) * (R + 0.24) * k), v(Math.cos(a) * (R + 0.24), y + 0.55, Math.sin(a) * (R + 0.24) * k), 0.045, s.trim, { sides: 6 }); } for (const q of [0.24, 0.5]) w.add(part(ring(0.02, 36), s.trim, [0, y + q, 0], [Math.PI / 2, 0, 0], [R + 0.24, (R + 0.24) * k, R], 0.2)); dome(w, 0, y, 0, R, R * (s.bell ? 1.5 : 0.92), { finish: "plaster", tones: [s.tone, dim(s.tone, 1.06).getStyle()], line: s.bell ? (q) => (q < 0.3 ? 1 - q * 0.5 : 0.85 * (1 - (q - 0.3) / 0.7) ** 0.72 + 0.1) : round, flat: k, rows: 16 }); const top = y + R * (s.bell ? 1.48 : 0.9); w.box(R * 0.5, R * 0.3, R * 0.5, 0, top + R * 0.12, 0, dim(s.trim, 0.9), { top: s.trim }); for (let i = 0; i < 9; i++) w.add(part(tube(0.9, 1, 14), i % 2 ? s.trim : "#e6bb52", [0, top + R * 0.32 + i * 0.14, 0], [0, 0, 0], [R * 0.24 * (1 - i * 0.095), 0.12, R * 0.24 * (1 - i * 0.095)], 0.6)); finial(w, 0, top + R * 0.3 + 1.3, 0, "ball", "#e6bb52", 1); for (const sx of [-1, 1]) for (const e of [1]) { w.rod(v(sx * 0.55, 0, e * (t.D / 2 - 0.36)), v(sx * 0.55, 2.1, e * (t.D / 2 - 0.36)), 0.1, s.trim); } for (const q of [1.7, 2.05]) w.box(1.9, 0.12, 0.14, 0, q, t.D / 2 - 0.36, s.trim); }
/** Ranges of rooms about an open court. */
/** A roofed gate cuts through the privacy wall. The approach belongs to the street plan. */
function courtGate(w: Works, t: Site, s: Style, f: number, r: RoofStyle) {
  const half = (t.W - 0.4) / 2, x = t.door, z = f - 0.27, h = 1.54;
  const cap: RoofStyle = { ...r, form: "gable", over: 0.13, verge: 0.035, pitch: 0.47, sag: 0, flick: 0, ornament: undefined, rafters: false, thick: 0.12 };
  for (const e of [-1, 1]) {
    const a = Math.max(-half, e < 0 ? -half : x + 0.91), b = Math.min(half, e < 0 ? x - 0.91 : half);
    if (b - a < 0.1) continue;
    const slab = { x0: a, x1: b, z0: z - 0.19, z1: z + 0.19 };
    box4(w, slab, 0, h, s.wall, s.tone);
    w.box(b - a, 0.26, 0.46, (a + b) / 2, 0.13, z, dim(s.tone, 0.66));
    w.box(b - a, 0.08, 0.47, (a + b) / 2, h - 0.085, z, dim(s.tone, 1.18));
    roof(w, { ...slab, y: h }, cap);
  }
  const box = { x0: x - 0.99, x1: x + 0.99, z0: z - 0.61, z1: z + 0.37 };
  const j = s.joint, gate = box4(w, box, 0, 2.17, s.wall, s.tone);
  door3(w, gate.front, 0.99, 0.02, "double", j, { W: 1.29, H: 1.76, step: s.stone });
  for (const e of [-1, 1]) {
    w.box(0.16, 2.02, 0.19, x + e * 0.84, 1.04, z + 0.42, s.wood);
    w.box(0.26, 0.32, 0.28, x + e * 0.84, 0.16, z + 0.42, "#8c8783", { top: "#b1aba0" });
    w.box(0.34, 0.145, 0.42, x + e * 0.84, 1.92, z + 0.47, s.wood);
    w.box(0.54, 0.095, 0.48, x + e * 0.84, 2.03, z + 0.47, "#426159");
  }
  w.box(2.39, 0.14, 0.21, x, 2.13, z + 0.53, s.wood, { top: "#c48947" });
  for (const u of [-0.43, -0.18, 0.18, 0.43])
    w.rod(v(x + u, 1.97, z + 0.37), v(x + u, 1.97, z + 0.61), 0.058, "#bd843e", { sides: 6 });
  roof(w, { ...box, y: 2.21 }, { ...cap, pitch: 0.67, over: 0.38, verge: 0.26, sag: 0.08, flick: 0.14, rafters: true, wood: s.wood }, { finish: s.wall, tone: s.tone });
}

export function court(w: Works, t: Site, s: Style, o: { back?: number; tree?: boolean; pool?: boolean; columns?: string; gate?: boolean; fore?: number }) {
  const W = t.W - 0.4, D = t.D - 0.4, f = D / 2, storeys = Math.min(2, t.storeys);
  const gate = o.gate && !("edge" in s.roof) && W >= 5 && D >= 4;
  const domestic = /^(west|south)asian-courtyard/.test(t.family);
  const depth = Math.min(2.8, D * (0.225 + w.r(67) * 0.043)), side = Math.min(2.52, W * (0.171 + w.r(68) * 0.05));
  const front = { x0: -W / 2, x1: W / 2, z0: f - (gate ? 0.57 : depth), z1: f };
  const inset = Math.min(side * 0.5, o.back ?? 0);
  const back = { x0: -W / 2 + inset, x1: W / 2 - inset, z0: -f, z1: -f + depth * 1.16 };
  const left = { x0: -W / 2, x1: -W / 2 + side, z0: back.z1 - 0.09, z1: front.z0 + 0.09 };
  const right = { ...left, x0: -left.x1, x1: -left.x0 };
  const z = (back.z1 + front.z0) / 2, cw = right.x0 - left.x1, cd = front.z0 - back.z1;
  const stone = gate ? "#aaa59a" : s.stone, mat = gate ? "#877e70" : w.pick(["#b57a4e", "#b67f63", "#c29566"], 84);
  w.box(cw + 0.3, 0.12, cd + 0.3, 0, 0.03, z, dim(stone, 0.8), { top: stone });
  for (const e of [-1, 1]) {
    w.box(cw - 0.24, 0.028, 0.13, 0, 0.096, z + e * cd * 0.39, mat);
    w.box(0.13, 0.027, cd * 0.78, e * (cw / 2 - 0.18), 0.096, z, mat);
  }
  // The principal rooms face into the yard. Reserve roof furniture and laundry for that terrace.
  const terraceRoof = (r: Flat, main: boolean): Flat => {
    if (!main) return { ...r, tall: 0.22, clutter: undefined };
    if (domestic && r.clutter?.includes("awning")) return { ...r, clutter: ["shade", "water"] };
    return r;
  };
  const make = (b: Box, n: number, door?: number) => {
    const main = b === back, wing = b === left || b === right, r = s.roof;
    const roof: Flat | RoofStyle = "edge" in r ? terraceRoof(r, main)
      : { ...r, form: wing ? "front" : r.form === "hip" ? "hip" : "gable", over: main ? 0.38 : 0.23,
        verge: wing ? 0.105 : 0.17, ornament: undefined, flick: wing ? 0.06 : r.flick };
    const storey = main ? s.storey : wing ? 2.06 : domestic ? 2.26 : s.storey;
    return mass(w, { ...s, storey, balcony: main ? s.balcony : undefined }, b, {
      storeys: n, door, roof, quiet: wing, blind: wing ? [b === left ? "left" : "right", "front", "back"] : ["back"],
      wares: b === front ? t.wares : undefined,
    });
  };
  make(back, storeys, 0);
  make(left, 1);
  make(right, 1);
  if (gate && !("edge" in s.roof)) courtGate(w, t, s, f, s.roof);
  else {
    const face = make(front, o.fore ?? 1, t.door);
    if (domestic && "edge" in s.roof) {
      const x = Math.max(0.75 - W / 2, Math.min(W / 2 - 0.75, t.door)), indian = /^south/.test(t.family);
      const c = indian ? stone : dim(s.tone, 1.14), width = Math.min(2.35, W * 0.48);
      // The taller surround makes the actual street door visible over the low parapet.
      w.box(width, 0.49, 0.47, x, face.y + 0.18, f - 0.12, c, { top: s.tone });
      w.box(width + 0.17, 0.113, 0.59, x, face.y + 0.45, f - 0.095, c, { top: dim(c, 1.19) });
      w.box(width + 0.26, 0.106, indian ? 0.93 : 0.64, x, face.y - 0.047, f + 0.14, indian ? stone : s.wood);
      for (const e of [-1, 1]) {
        const u = x + e * (width / 2 - 0.17);
        w.box(0.139, 0.35, 0.24, u, face.y - 0.19, f + 0.12, c);
        w.box(0.161, 0.152, 0.192, u, face.y - 0.126, f + 0.287, c);
      }
      if (indian) for (let i = -3; i <= 3; i++)
        w.box(0.16, 0.16, 0.036, x + i * 0.293, face.y + 0.18, f + 0.12, "#f2e1bd", { rot: [0, 0, Math.PI / 4] });
    }
  }
  if (o.columns && cd > 1.75) {
    for (const az of [back.z1 + 0.42, front.z0 - 0.42]) {
      for (let i = 0, n = 2 * Math.max(1, Math.floor(cw / 2.75)) + 1; i <= n; i++) {
        const u = left.x1 + 0.3 + i / n * (cw - 0.6);
        column(w, u, 0.08, 1.91, az, 0.098, o.columns, domestic ? "bracket" : "leaf");
      }
      w.box(cw, 0.145, 0.68, 0, 1.985, az + (az < z ? -0.18 : 0.18), o.columns, { top: s.tone });
    }
  }
  if (o.pool && cd > 1.58) {
    const pw = cw * 0.32, pd = cd * 0.4;
    w.box(pw + 0.26, 0.173, pd + 0.26, 0, 0.159, z, dim(stone, 0.8), { top: "#efdab4" });
    w.box(pw, 0.025, pd, 0, 0.248, z, "#428189", { gloss: 0.8, top: "#67bfb9" });
    for (const e of [-1, 1]) w.box(pw * 0.78, 0.01, 0.034, 0, 0.262, z + e * pd * 0.35, "#b3dfcf", { gloss: 0.9 });
  }
  if (o.tree && cw > 2.4 && cd > 1.6) {
    const x = (w.r(82) < 0.5 ? 1 : -1) * cw * 0.309, a = Math.min(1.1, cd * 0.25, cw * 0.15);
    const m = new Maker(w.seed), h = 1.79 + w.r(83) * 0.79;
    m.box(0.74, 0.16, 0.74, stone, [x, 0.17, z], { top: "#725236" }).rod([x, 0.19, z], [x + 0.14, h, z], 0.096, "#735034", 0.23, 0.49);
    for (let i = 0; i < 4; i++) {
      const phi = 2.4 * i, u = x + a * 0.46 * Math.cos(phi), v = z + a * 0.4 * Math.sin(phi);
      const y = h - 0.18 + i * 0.16;
      m.rod([x + 0.07, h * 0.54, z], [u, y, v], 0.058, "#704833", 0.24, 0.48)
        .bush([u, y, v], [a * 0.62, a * 0.54, a * 0.59], "#2e6137", gate ? "#a1b948" : "#92ab4c", 32 + i);
    }
    m.jar(0.231, "#ad6337", [-x, 0.1, z], "jar").jar(0.179, "#bb814f", [-x + 0.39, 0.1, z + 0.26], "jug");
    w.add(...m.out);
  }
}
const big = (w: Works, t: Site, more: Partial<Style> = {}) => raise(w, { ...styleFor(t, w), ...more }, t);
const slate = (p = 1.2): RoofStyle => ({ cover: "slab", tones: SLATE, pitch: p, over: 0.22, verge: 0.14, barge: "#cfc4ae", ridge: "#5f6c80" }), clay = (p = 0.55): RoofStyle => ({ cover: "barrel", tones: TERRACOTTA, pitch: p, over: 0.26, verge: 0.16 }), wood = (p = 1): RoofStyle => ({ cover: "shingle", tones: SHINGLE, pitch: p, over: 0.34 });
/** Everything built to be looked at. First match wins; what is not here is built as a large house of its kind. */
export const MONUMENTS: [RegExp, Build][] = [
  [/religious-gothic/, (w, t) => church(w, t, { wall: "ashlar", tone: "#c9c2b0", trim: "#e3dbc6", roof: slate(1.3), win: "lancet", door: "portal", tower: "spire", buttress: true, aisles: true, h: 3.7 })],
  [/religious-(romanesque|parish)/, (w, t) => church(w, t, { wall: /limestone/.test(t.wall) ? "ashlar" : "rubble", tone: /sand/.test(t.wall) ? "#d8bb84" : "#bdb6a4", trim: "#ded2b6", roof: /slate/.test(t.roofing) ? slate(1) : clay(0.7), win: /parish/.test(t.family) ? "lancet" : "arch", door: "arched", tower: /parish/.test(t.family) ? "crenel" : "pyramid", h: 3 })],
  [/religious-mission/, (w, t) => church(w, t, { wall: "plaster", tone: "#f7f2e4", trim: "#e2c48e", roof: clay(0.42), win: "arch", door: "arched", tower: "bellgable", h: 3.1 })],
  [/religious-(byzantine|orthodox|coptic)/, (w, t) => church(w, t, { wall: /coptic/.test(t.family) ? "plaster" : "brick", tone: /coptic/.test(t.family) ? "#eadcc0" : "#b97a58", trim: "#f0e4c8", roof: clay(0.4), win: "arch", door: "arched", tower: "none", bands: /coptic/.test(t.family) ? undefined : "#efe0bf", domes: { n: 3, tones: /coptic/.test(t.family) ? ["#f3ead4"] : ["#b5603f", "#c67750"], line: round, drum: true }, h: 2.8 })],
  [/religious-(rus|muscovite)/, (w, t) => church(w, t, { wall: "plaster", tone: "#f8f5ea", trim: "#ffffff", roof: { cover: "lead", tones: ["#5f8f78", "#6f9f88"], pitch: 0.4, over: 0.2 }, win: "arch", door: "arched", tower: "none", domes: { n: 5, tones: /musc/.test(t.family) ? ["#e0b040", "#2f6fae", "#3f9a5a", "#c9483a", "#2f6fae"] : ["#e6bb52"], line: onion }, h: 3.3 })],
  [/religious-caucasian/, (w, t) => church(w, t, { wall: "ashlar", tone: "#c99a78", trim: "#dcb898", roof: { cover: "slab", tones: ["#8f8478", "#a3978a"], pitch: 0.8, over: 0.16 }, win: "arch", door: "arched", tower: "none", domes: { n: 1, tones: ["#9a8f82"], line: (q) => 1 - q * 0.98, drum: true }, h: 3 })],
  [/religious-ethiopian/, (w, t) => { const R = Math.min(t.W, t.D * 1.3) / 2 - 0.8, k = Math.min(1, (t.D / 2 - 0.6) / R), s = w.sheet("plaster"); s.net(36, 3, (i, j) => { const a = -(i / 36) * Math.PI * 2, y = [0, 0.5, 1.9, 2.2][j]; return { p: v(Math.cos(a) * R, y, Math.sin(a) * R * k), uv: [i * R * 0.17, y], c: C(j === 3 ? "#3f7a4a" : "#f1e4c4") }; }); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; w.rod(v(Math.cos(a) * (R + 0.42), 0, Math.sin(a) * (R + 0.42) * k), v(Math.cos(a) * (R + 0.42), 2.1, Math.sin(a) * (R + 0.42) * k), 0.07, "#8a5a3a", { sides: 8 }); } door3(w, new Face(v(-0.8, 0, R * k), v(0.8, 0, R * k), 0, 2.2), 0.8, 0.05, "double", { frame: "#c9483a", leaf: "#3f7a4a" }, { W: 1.1, H: 1.7 }); dome(w, 0, 2, 0, R + 0.72, R * 0.72, { finish: "thatch", tones: ["#d9bd80", "#eed9a4", "#bfa066"], line: (q) => 1 - q * 0.94, flat: k, rows: 16, courses: 5, lip: 0.3 }); w.add(part(tube(0.9, 1, 14), "#e0b040", [0, 2 + R * 0.72, 0], [0, 0, 0], [0.3, 0.4, 0.3], 0.6)); finial(w, 0, 2.2 + R * 0.72, 0, "cross", "#e6bb52", 1.6); }],
  [/religious-.*synagogue/, (w, t) => church(w, t, { wall: /ashkenazi/.test(t.family) ? "brick" : "ashlar", tone: /ashkenazi/.test(t.family) ? "#b0644c" : "#e0cda4", trim: "#f0e4c8", roof: /ashkenazi/.test(t.family) ? wood(0.8) : clay(0.42), win: "arch", door: "arched", tower: "none", h: 3.2 })],
  [/religious-ottoman/, (w, t) => mosque(w, t, { wall: "ashlar", tone: "#d9d2c0", trim: "#efe9d8", dome: "#7f98a6", half: true, tower: "pencil", n: 2, door: "portal", edge: "balustrade", win: "arch" })],
  [/religious-arab-mosque/, (w, t) => mosque(w, t, { wall: "ashlar", tone: "#e3d2a8", trim: "#f3e8cb", dome: "#e9dcb8", tower: "square", n: 1, door: "portal", edge: "stepped", win: "arch" })], [/religious-maghrebi/, (w, t) => mosque(w, t, { wall: "plaster", tone: "#f6f1e2", trim: "#d9b26a", tower: "square", n: 1, door: "horseshoe", edge: "crenel", win: "jali" })],
  [/religious-persian/, (w, t) => mosque(w, t, { wall: "brick", tone: "#d9b98a", trim: "#f1e4c4", dome: "#2f95a5", line: onion, tower: "round", n: 2, door: "portal", edge: "plain", win: "arch", tiles: "#2a7fa0" })], [/religious-sahel/, (w, t) => mosque(w, t, { wall: "mud", tone: "#bb7845", trim: "#dfac72", tower: "mud", n: 1, door: "plank", edge: "rounded", win: "slit", mud: true })], [/religious-swahili/, (w, t) => mosque(w, t, { wall: "plaster", tone: "#f3ecdc", trim: "#ffffff", dome: "#f3ecdc", tower: "round", n: 1, door: "horseshoe", edge: "crenel", win: "arch" })],
  [/religious-greek/, (w, t) => peripteral(w, t, { c: "#f3ece0", roof: TERRACOTTA, tone: "#e6dcca", high: false, cap: "plain", paint: ["#2f5f9a", "#b5402c"] })], [/religious-roman-temple/, (w, t) => peripteral(w, t, { c: "#f0e8d8", roof: TERRACOTTA, tone: "#dccfb6", high: true, cap: "leaf", paint: ["#e6dcc8", "#a63c28"] })],
  [/religious-pylon/, (w, t) => { const W = t.W - 0.6, D = t.D - 0.6, tone = "#dcbc86", h = 4.6, body = { x0: -W / 2 + 0.5, x1: W / 2 - 0.5, z0: -D / 2, z1: D / 2 - 1.4 }; box4(w, body, 0, 2.7, "ashlar", tone); terrace(w, body, 2.7, { edge: "cornice", tone: "#e6cc9a" }, ["ashlar", tone], "#7a5434"); for (const e of [-1, 1]) { const x0 = e > 0 ? 0.75 : -W / 2, x1 = e > 0 ? W / 2 : -0.75, sh = w.sheet("ashlar"), z = D / 2, lean = 0.42, d = 1.3; for (const q of Object.values(faces({ x0, x1, z0: z - d, z1: z }, 0, h))) sh.quad([q.at(0, 0), q.at(q.long, 0), q.at(q.long - lean, h, -lean * 0.8), q.at(lean, h, -lean * 0.8)], C(tone), [[0, 0], [q.long, 0], [q.long, h], [0, h]], [0.66, 0.66, 1, 1]); w.box(x1 - x0 - lean, 0.24, d - 0.2, (x0 + x1) / 2, h + 0.08, z - d / 2, "#e6cc9a", { top: "#f1ddb2" }); const face = new Face(v(x0, 0, z - 0.14), v(x1, 0, z - 0.14), 0, h); for (let i = 0; i < 3; i++) { const u = face.long * (0.28 + i * 0.22); w.add(face.pin(part(block(0.26, 1.2, 0.06, 0.3), ["#b5402c", "#2f7fa0", "#b5402c"][i], [0, 0, 0]), u, 2)); w.add(face.pin(part(ball(10, 8), "#c98a5c", [0, 0.76, 0.02], [0, 0, 0], [0.14, 0.16, 0.06], 0.1), u, 2)); } for (const u of [0.24, 0.76]) { const p = face.at(face.long * u, 0, 0.3); w.rod(p, p.clone().setY(h + 1.3), 0.06, "#8a5a3a"); w.box(0.62, 0.3, 0.03, p.x + 0.34, h + 1.1, p.z, u < 0.5 ? "#c9483a" : "#2f8aa0"); } } w.box(1.8, 0.5, 1.2, 0, 2.9, D / 2 - 0.66, dim(tone, 0.94), { top: "#e6cc9a" }); w.add(part(ball(14, 8), "#e0b040", [0, 2.9, D / 2], [0, 0, 0], [0.24, 0.24, 0.05], 0.6)); for (const s of [-1, 1]) w.add(part(ball(14, 6), "#2f8aa0", [s * 0.52, 2.92, D / 2], [0, 0, s * 0.1], [0.4, 0.12, 0.04], 0.3)); door3(w, new Face(v(-0.8, 0, D / 2 - 0.4), v(0.8, 0, D / 2 - 0.4), 0, 2.6), 0.8, 0.02, "open", { frame: "#dcbc86" }, { W: 1.3, H: 2.4 }); }],
  [/religious-hittite/, (w, t) => court(w, t, { ...styleFor({ ...t, family: "westasian-house-levantine" }, w), wall: "mud", tone: "#cfa878", lower: ["ashlar", "#b9ae98"], win: "slit", winH: 1.2, door: "portal", stone: "#c4baa6", wings: false, roof: { edge: "plain", tone: "#d6b384", beams: "#6b4a32" } }, { columns: "#c4baa6" })],
  [/religious-mesopotamian/, (w, t) => pyramid(w, t, { tone: "#c99c68", trim: "#dcb684", tiers: 3, steep: 1, shrines: 1, stair: "#d9b684", roofs: ["#2f6fa8", "#2f6fa8"], finish: "brick" })],
  [/religious-meso-temple-nahua/, (w, t) => pyramid(w, t, { tone: "#c9b89a", trim: "#f4ead4", tiers: 4, steep: 1.5, shrines: t.W > 8 ? 2 : 1, stair: "#d9c9ac", roofs: ["#b5402c", "#2f7fa8"] })], [/religious-meso-temple-maya/, (w, t) => pyramid(w, t, { tone: "#cfc2a6", trim: "#f1e8d2", tiers: 6, steep: 2, shrines: 1, stair: "#d9ceb4", roofs: ["#b5402c", "#b5402c"], comb: true })], [/religious-stepped-platform/, (w, t) => {
    if ((t.lat ?? 0) < -6 && (t.lat ?? 0) > -22 && Math.abs((t.lon ?? 0) + 73) < 5 && (t.year ?? 0) >= 1200 && (t.year ?? 0) < 1572)
      return pyramid(w, t, { tone: "#94877a", trim: "#cab799", tiers: t.W < 9 ? 3 : 4, steep: 1.08, shrines: 1, stair: "#b9a795", roofs: ["#94877a", "#94877a"], ushnu: true });
    pyramid(w, t, { tone: "#7fa050", trim: "#8fb45c", tiers: 2, steep: 0.8, shrines: 1, stair: "#a98458", roofs: ["#b5402c", "#b5402c"], finish: "mud", hut: true });
  }],
  [/religious-chinese/, (w, t) => hall(w, t, { post: "#a63a2a", wall: "#b5503a", tones: ["#c79a3a", "#d9ae4e", "#b5872e"], tiers: t.D > 6 ? 2 : 1, rail: "#efe8d8", flick: 0.5, frame: "#7a2f22" })], [/religious-japanese/, (w, t) => { hall(w, t.W > 13 ? { ...t, W: t.W - 5.9 } : t, { post: "#7a4a34", wall: "#f3ecdc", tones: KAWARA, rail: "#c9483a", flick: 0.34, frame: "#5a3a2a" }); if (t.W > 13) pagoda(w, t.W / 2 - 1.28, t.D * 0.23, 1.51, 3, "#a6402c", "#f3ecdc", KAWARA); }],
  [/religious-wat/, (w, t) => { const W = Math.min(t.W - 1, 7), D = t.D - 1, y = steps(w, W, D, 2, 0.26, "#f3ecdc", 0, 0, 0.16), b = { x0: -W / 2 + 0.6, x1: W / 2 - 0.6, z0: -D / 2 + 0.4, z1: D / 2 - 1 }, f = box4(w, b, y, y + 2.2, "plaster", "#faf6ea", undefined, false); door3(w, f.front, f.front.long / 2, y, "bronze", { frame: "#d9a83a", stone: "#d9a83a" }, { W: 1, H: 1.7 }); for (const e of [-1, 1]) for (const x of [b.x1 - 0.1, b.x1 * 0.4]) column(w, e * x, y, y + 2.2, D / 2 - 0.42, 0.12, "#d9a83a", "lotus"); for (let i = 0; i < 3; i++) { const k = i * 0.52, g = { x0: b.x0 + k - 0.2, x1: b.x1 - k + 0.2, z0: b.z0 + i * 0.5, z1: D / 2 - 0.3 - i * 0.62, y: y + 2.2 + i * 0.44 }; roof(w, g, { cover: "barrel", tones: ["#c9622f", "#d97a3a", "#2f7a4f"].slice(0, 2), pitch: 1.3 - i * 0.02, over: 0.5, verge: 0.22, form: "front", sag: 0.26, flick: 0.12, barge: "#e0b040", ornament: "horns", ridge: "#2f7a4f" }); } }],
  [/religious-khmer/, (w, t) => shikhara(w, t, { tone: "#a3917a", trim: "#c4b294", kind: "khmer", n: 5 })], [/religious-javanese/, (w, t) => shikhara(w, t, { tone: "#7f7c78", trim: "#a5a19a", kind: "candi", n: 1 })], [/religious-nagara/, (w, t) => shikhara(w, t, { tone: "#d0966a", trim: "#e9bd92", kind: "nagara", n: t.W > 8 ? 5 : 1 })], [/religious-dravida/, (w, t) => shikhara(w, t, { tone: "#d9b48c", trim: "#f0d8b0", kind: "dravida", n: 1 })],
  [/religious-(stupa|dagoba)/, (w, t) => stupa(w, t, { tone: "#f7f3e8", trim: "#d9c49a", bell: false })], [/religious-burmese/, (w, t) => stupa(w, t, { tone: "#e0b040", trim: "#f3d98a", bell: true })],
  [/religious-(fire|parsi)/, (w, t) => {
    if (Math.abs((t.lon ?? 0) - 67) < 5 && Math.abs((t.lat ?? 0) - 40) < 4 && (t.year ?? 0) < 900) {
      const W = t.W - 1.1, D = t.D - 1.1, y = steps(w, W, D, 3, 0.21, "#bd8f60", 0, 0, 0.19);
      const b = { x0: -W / 2 + 0.13, x1: W / 2 - 0.13, z0: -D / 2 + 0.15, z1: D / 2 - 1.8 };
      const wood = "#763c28", lime = "#eace98", height = y + 2.64, z = D / 2 - 0.35;
      const f = box4(w, b, y, height, "mud", lime);
      door3(w, f.front, f.front.long / 2, y, "open", { frame: wood }, { W: 1.56, H: 1.99 });
      terrace(w, { ...b, z1: z + 0.14 }, height, { edge: "plain", tall: 0.21, beams: wood }, ["mud", lime], wood);
      for (const e of [-1, 1]) for (const x of [e * W * 0.19, e * (W / 2 - 0.38)]) {
        column(w, x, y, height - 0.17, z, 0.15, wood);
        w.box(0.63, 0.17, 0.39, x, height - 0.24, z, "#c79c54");
      }
      w.box(W - 0.18, 0.19, 0.31, 0, height - 0.09, z, wood, { top: "#be6234" });
      for (const i of [-1, 1]) w.box(W * 0.26, 0.36, 0.53, i * W * 0.31, y + 0.18, b.z1 + 0.26, "#be7d52", { top: lime });
      const depth = b.z1 + 0.27;
      w.box(0.52, 0.19, 0.52, 0, y + 0.09, depth, "#cc9a61");
      w.rod(v(0, y + 0.15, depth), v(0, y + 0.61, depth), 0.16, "#a26a3e", { end: 0.123 });
      w.rod(v(0, y + 0.56, depth), v(0, y + 0.76, depth), 0.14, "#ad7748", { end: 0.3, top: "#efbe70" });
      for (const i of [-1, 0, 1]) w.glass(part(cone(7), i ? "#f88132" : "#ffca4a", [i * 0.091, y + (i ? 0.84 : 0.93), depth], [0, 0, -i * 0.27], [0.087, i ? 0.2 : 0.37, 0.082], 0.1, "#ffe99e"), true);
      return;
    }
    const W = Math.min(t.W, t.D) - 1, y = steps(w, W, W, 3, 0.22, "#d9c49a", 0, 0, 0.2), h = 2.2, b = { x0: -W / 2 + 0.3, x1: W / 2 - 0.3, z0: -W / 2 + 0.3, z1: W / 2 - 0.3 }, f = box4(w, b, y, y + h, "ashlar", "#dcc294", undefined, false); for (const q of Object.values(f)) door3(w, q, q.long / 2, y, "arched", { frame: "#e9d6ac", stone: "#e9d6ac", leaf: "#6a4030" }, { W: 1.2, H: 1.8 }); terrace(w, b, y + h, { edge: "stepped", tone: "#e9d6ac" }, ["ashlar", "#dcc294"], "#6a4030"); dome(w, 0, y + h, 0, W * 0.32, W * 0.34, { finish: "plaster", tones: ["#e6d2a6", "#f1e2be"], line: round }); finial(w, 0, y + h + W * 0.335, 0, "ball", "#a77d49", 0.72); }],
  [/religious-yoruba/, (w, t) => court(w, t, { ...styleFor({ ...t, family: "house-longhouse" }, w), tone: "#b5653f", roof: { cover: "palm", tones: PALM, pitch: 0.8, over: 0.4 }, wall: "mud" }, { columns: "#7a4a2f", tree: true })],
  [/^roman-domus/, (w, t) => court(w, t, { ...styleFor(t, w), lower: ["plaster", "#efe0c0"], win: "slit", porch: undefined, veranda: undefined, wings: false }, { pool: true, tree: true, columns: "#efe6d2", fore: t.storeys })], [/^eastasian-courtyard|^study-courtyard-urban-(wide|hall)/, (w, t) => court(w, t, { ...styleFor(t, w), veranda: undefined, wings: false }, { tree: true, back: 0.4, gate: /chinese/.test(t.family) })], [/^(westasian|southasian)-courtyard/, (w, t) => court(w, t, { ...styleFor(t, w), wings: false }, { pool: /iran|magh|raj|sult|north/.test(t.family), tree: true, columns: /south/.test(t.family) ? "#cf8a5c" : undefined, fore: 1 })],
  [/hall-hammam/, (w, t) => { const s = styleFor(t, w); raise(w, { ...s, roof: { edge: "plain", tone: "#e6d8b8" }, wings: false }, { ...t, storeys: 1 }); const n = Math.max(2, Math.round(t.W / 3)); for (let i = 0; i < n; i++) for (let j = 0; j < (t.D > 5 ? 2 : 1); j++) { const x = -t.W / 2 + ((i + 0.5) / n) * t.W, z = (t.D > 5 ? (j - 0.5) * t.D * 0.42 : 0), R = Math.min(1.15, t.W / n / 2 - 0.2) * (i === n >> 1 ? 1.2 : 0.9); dome(w, x, 2.7, z, R, R * 0.78, { finish: "plaster", tones: ["#efe4c8", "#f8f0da"], line: round, rows: 9 }); for (let a = 0; a < 7; a++) w.glass(part(ball(7, 5), "#7fc4d4", [x + Math.cos(a * 0.9) * R * 0.56, 2.7 + R * 0.64, z + Math.sin(a * 0.9) * R * 0.56], [0, 0, 0], 0.09, 0.9), true); } }],
  [/hall-madrasa/, (w, t) => {
    const sahel = (t.lat ?? 0) > 10 && (t.lat ?? 0) < 21 && Math.abs(t.lon ?? 180) < 18;
    const hindustan = (t.lat ?? 0) > 22 && (t.lat ?? 0) < 33 && Math.abs((t.lon ?? 0) - 77) < 6;
    if (hindustan) return mosque(w, t, { wall: "ashlar", tone: "#b76548", trim: "#f0d9ae", dome: "#e8d6b5", tower: "none", n: 0, door: "ogee", edge: "plain", win: "jali", tiles: "#994331" });
    if (sahel || /mud/.test(t.wall)) {
      const W = t.W - 0.68, D = t.D - 0.68, wood = "#693f24", lime = "#eac18a";
      const edge = D / 2, rear = edge - 1.84, e = t.door > 0 ? -1 : 1;
      const x = e * (W / 2 - 1.17);
      const style: Style = { wall: "mud", tone: "#cf9358", plinth: false, wood, stone: "#b48248", storey: 2.45,
        joint: { frame: wood, leaf: "#986346" }, door: "open", doorW: 1.19, win: "slit", gap: 2.19,
        roof: { edge: "rounded", tone: lime, beams: wood, tall: 0.29 } };
      w.box(W, 0.12, D, 0, 0.02, 0, "#bc895c", { top: "#ddae78" });
      mass(w, style, { x0: -W / 2, x1: W / 2, z0: -edge, z1: rear }, { storeys: 1, door: t.door });
      const room = { x0: x - 1.17, x1: x + 1.17, z0: rear - 0.02, z1: edge };
      mass(w, { ...style, storey: 3.23, win: "slats", winW: 0.66, winH: 0.76, gap: 1.56, roof: { edge: "rounded", tone: lime } },
        room, { storeys: 1, blind: ["back"] });
      const a = e < 0 ? room.x1 : -W / 2, b = e < 0 ? W / 2 : room.x0, z = edge - 0.38;
      w.rod(v(a, 1.97, z), v(b, 1.97, z), 0.079, wood);
      for (let i = 0; i <= 4; i++) {
        const pos = a + 0.16 + (b - a - 0.32) * i / 4;
        if (Math.abs(pos - t.door) > 0.54) w.rod(v(pos, 0.05, z), v(pos, 1.97, z), 0.079, wood, { end: 0.065 });
      }
      for (let i = 0; i < 4; i++) {
        const l = a + i * (b - a) / 4, r = l + (b - a) / 4;
        w.rod(v(l, 2.26, rear), v(l, 1.97, z + 0.16), 0.056, wood);
        w.sheet("reed").quad([v(l, 2.04, z + 0.14), v(r, 2.04, z + 0.14), v(r, 2.32, rear), v(l, 2.32, rear)],
          dim("#c68c41", 0.86 + w.r(i, 57) * 0.22), [[0, 0], [1.5, 0], [1.5, 1.7], [0, 1.7]]);
      }
      const m = new Maker(w.seed), desk = t.door < (a + b) / 2 ? b - 1.25 : a + 1.25;
      m.box(1.72, 0.03, 1.2, "#9e442e", [desk, 0.1, z - 0.45]);
      for (const j of [-1, 1]) m.box(0.058, 0.016, 1.16, "#e7c385", [desk + j * 0.71, 0.12, z - 0.45]);
      for (const j of [-1, 1]) {
        m.box(0.54, 0.055, 0.32, wood, [desk + 0.13, 0.29, z - 0.43], { rot: [0, 0, j * 0.68] });
        m.box(0.27, 0.068, 0.34, "#efd5a7", [desk + 0.13 + j * 0.13, 0.436, z - 0.43], { rot: [0, 0, j * 0.22] });
      }
      m.jar(0.19, "#a7572b", [desk - 0.5, 0.13, z - 0.28], "pot");
      w.add(...m.out);
      return;
    }
    mosque(w, t, /stone/.test(t.wall) ? { wall: "ashlar", tone: "#e0cda4", trim: "#f1e4c4", dome: "#e6d6b0", tower: "square", n: 1, door: "portal", edge: "stepped", win: "arch" } : { wall: "brick", tone: "#d3b080", trim: "#efe0bc", dome: "#3a9aa0", line: bulb, tower: "none", n: 0, door: "portal", edge: "plain", win: "arch", tiles: "#2f8aa0" });
  }],
  [/hall-(town-hall|hoteldeville)|modern-hotel/, (w, t) => { big(w, t, { porch: "arcade" }); const tw = 1.7, x = 0, z = t.D / 2 - 1.6, h = 6.4, b = { x0: x - tw / 2, x1: x + tw / 2, z0: z - tw / 2, z1: z + tw / 2 }, s = styleFor(t, w), f = box4(w, b, 2.4, h, s.wall, s.tone, undefined, false); quoins(w, b, 2.4, h, s.stone); for (const q of Object.values(f)) { w.add(q.pin(part(tube(1, 1, 22), "#f7f2e2", [0, 0, 0.02], [Math.PI / 2, 0, 0], [0.52, 0.06, 0.52], 0.3), tw / 2, h - 0.8), q.pin(part(ring(0.1, 22), "#c9a24a", [0, 0, 0.05], [0, 0, 0], 0.54, 0.6), tw / 2, h - 0.8), q.pin(part(block(0.05, 0.36, 0.03, 0.2), "#2a2430", [0, 0.16, 0.08]), tw / 2, h - 0.8), q.pin(part(block(0.26, 0.05, 0.03, 0.2), "#2a2430", [0.11, 0, 0.08]), tw / 2, h - 0.8)); } roof(w, { ...b, y: h }, { cover: "slab", tones: SLATE, pitch: 1.6, over: 0.16, form: "hip" }); finial(w, x, h + 1.7, z, "ball"); }],
  [/theatre-globe/, (w, t) => { const R = Math.min(t.W, t.D * 1.15) / 2 - 0.5, n = 12, k = Math.min(1, (t.D / 2 - 0.45) / R), h = 4.1; for (let i = 0; i < n; i++) { const a0 = ((i - 0.5) / n) * Math.PI * 2, a1 = ((i + 0.5) / n) * Math.PI * 2, f = new Face(v(Math.sin(a0) * R, 0, Math.cos(a0) * R * k), v(Math.sin(a1) * R, 0, Math.cos(a1) * R * k), 0, h); walling(w, f, "plaster", "#f3e6c8"); for (const y of [0.08, 1.4, 2.75, h - 0.1]) w.beam(f.at(0, y, 0.03), f.at(f.long, y, 0.03), 0.15, 0.12, "#5f4230", f.n); w.beam(f.at(0.06, 0, 0.03), f.at(0.06, h, 0.03), 0.17, 0.13, "#5f4230", f.n); w.beam(f.at(0.1, 1.5, 0.03), f.at(f.long - 0.1, 2.7, 0.03), 0.11, 0.1, "#5f4230", f.n); if (i) window3(w, f, f.long / 2, 3, 0.5, 0.6, "casement", { frame: "#5f4230" }, i); else door3(w, f, f.long / 2, 0.02, "arched", { frame: "#5f4230", stone: "#cbbd9e", leaf: "#7a4f32" }, { W: 1.1, H: 1.85 }); } const s = w.sheet("thatch"); s.net(36, 6, (i, j) => { const a = -(i / 36) * Math.PI * 2, q = j / 6, r = R * (1.1 - q * 0.5), y = h + 0.1 + Math.sin(q * Math.PI * 0.62) * 1.15 - (j === 0 ? 0.24 : 0); return { p: v(Math.cos(a) * r, y, Math.sin(a) * r * k), uv: [i * 0.3, q * 2], c: C(["#d9bd80", "#eed9a4", "#c9ab6e"][(i >> 1) % 3]).multiplyScalar(j ? 1 : 0.6) }; }); w.add(part(tube(1, 1, 30), "#8a6a4a", [0, 0.6, 0], [0, 0, 0], [R * 0.6, 1.1, R * 0.6 * k], 0.1, "#b58f66")); w.rod(v(0, h, -R * 0.4 * k), v(0, h + 3, -R * 0.4 * k), 0.05, "#7a5638"); w.box(0.8, 0.46, 0.03, 0.42, h + 2.7, -R * 0.4 * k, "#c9483a"); }],
  [/theatre-(opera|court)|modern-opera/, (w, t) => { const s = styleFor(t, w); raise(w, { ...s, wall: "ashlar", tone: "#e6d9ba", porch: "portico", cornice: "#f3ead2", roof: { cover: "lead", tones: ["#6f8f82", "#7f9f90"], pitch: 0.4, over: 0.1, form: "hip" } }, { ...t, storeys: 2 }); dome(w, 0, 5.4, -t.D * 0.1, Math.min(2.2, t.W * 0.17), 1.9, { finish: "plaster", tones: ["#6f9a88", "#86b09c"], line: round }); finial(w, 0, 7.2, -t.D * 0.1, "ball", "#e6bb52", 1.6); }],
];
