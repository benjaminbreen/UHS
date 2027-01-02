import * as THREE from "three";
import { carpetColor, dryingCloth, shopFixture, vatDye, type Kind, type Prop, type RoomParams } from "../interiors/room";
import { oven, riceBales, tannur, vessel } from "./craft";
import { block, coarser, part } from "./clay";
import { against, folded, pleats, sheet, strand, type Weave } from "./cloth";
import { CENTRES } from "./centres";
import { candle, dye as C, Maker, STUFF as S, type P3, type Tint } from "./maker";
import { hash, toy } from "./pixels";

/** One piece of furniture: what it is made of, woven cloth, the panes of a window or screen, and whether it hangs on a wall. */
export class Piece extends Maker {
  shutters: THREE.BufferGeometry[] = [];
  wool: THREE.BufferGeometry[] = []; panes: THREE.BoxGeometry[] = []; wall = false;
  /** Lays what `make` builds as weaving. */
  weave(make: () => void) { const n = this.out.length; make(); this.wool.push(...this.out.splice(n)); return this; }
  pane(w: number, h: number, at: P3, d = 0.05) { this.panes.push(new THREE.BoxGeometry(w, h, d).translate(...at)); return this; }
}
type Ctx = { q: Prop; p: RoomParams; w: number; d: number; style: string; item: string; wood: THREE.Color; dark: THREE.Color; pale: THREE.Color; acc: THREE.Color; acc2: THREE.Color; fine: number };
type Build = (m: Piece, k: Ctx) => void;
const POTS = ["#c0683b", "#3f7f9f", "#e3c78f", "#7c9a57", "#a8443c", "#d99a45", "#f1ead8", "#5a4a6a"], CLOTH = ["#874332", "#3d5474", "#c59656", "#4e7068", "#715363", "#d6c8a6", "#8b6047"], BOOKS = ["#8a2f2c", "#2f4f7a", "#3f6f4a", "#b9863a", "#5a3a5f", "#7a4a2c", "#d9cba6"], FRUIT = ["#e2493c", "#f0b63a", "#8dbf3e", "#d9632c"];
const pick = <T,>(l: readonly T[], i: number) => l[((i % l.length) + l.length) % l.length];

/** A turned leg: square at the top, a swelling, a waist and a foot. */
const leg = (m: Maker, h: number, c: Tint, at: P3, r = 0.055) => m.lathe([[r * 0.7, 0], [r * 1.1, 0.03], [r * 0.7, 0.08], [r * 0.9, h * 0.3], [r * 1.25, h * 0.55], [r * 0.75, h * 0.72], [r * 1.2, h * 0.78], [r * 1.2, h]], c, at, 1, 0.4, undefined, 12);
const four = (w: number, d: number, f: (x: number, z: number) => void) => { for (const x of [-1, 1]) for (const z of [-1, 1]) f((x * w) / 2, (z * d) / 2); };
/** A top with a rounded nose, over a frame. */
const top = (m: Maker, w: number, d: number, y: number, c: THREE.Color, apron?: THREE.Color) => { m.boards(w, d, Math.max(2, Math.round(d / 0.24)), c, y, { along: true, thick: 0.075 }); m.box(w + 0.05, 0.045, d + 0.05, C(c).multiplyScalar(0.9), [0, y - 0.045, 0], { round: 0.4, gloss: 0.45 }); if (apron) for (const s of [-1, 1]) { m.box(w * 0.86, 0.12, 0.04, apron, [0, y - 0.12, s * d * 0.42]); m.box(0.04, 0.12, d * 0.8, apron, [s * w * 0.44, y - 0.12, 0]); } };
function runner(m: Piece, w: number, d: number, h: number, [x, y, z]: P3, base: Tint, edge: Tint) {
  const c = C(base), border = against(c, C(edge)), ink = c.clone().lerp(border, 0.46);
  const kind = pick(["diamond", "roundel", "plaid"] as const, m.seed), repeats = Math.max(2, Math.round(w / 0.24));
  m.weave(() => {
    m.out.push(sheet(10, 4, (u, v, out) => out.set(x + (u - 0.5) * w, y + 0.01 + 0.004 * Math.sin(u * 16), z + (v - 1) * d),
      (u) => u === 0.1 || u === 0.9 ? border : c, { gloss: 0.05, weave: { kind, u: repeats, v: Math.max(2, Math.round(d / 0.24)), ink } }));
    if (h > 0) m.cloth(w, h, [x, y + 0.012, z - 0.01], c, { kind, u: repeats, v: Math.max(1, Math.round(h / 0.24)), ink }, border);
  });
}
// Cloth turns over a rod, then falls in folds. A wet end narrows into the dye.
function overRod(m: Piece, [x, y, z]: P3, width: number, length: number, color: THREE.Color, kind: Weave["kind"], seed: number, wet = false) {
  const fold = pleats(3, seed), ink = against(color, C("#ffecc8")), phase = seed % 7;
  const hang = (u: number, t: number, out: THREE.Vector3, lift = 0) => {
    const az = Math.PI * Math.min(1, t * 5), v = Math.max(0, (t - 0.2) / 0.8), billow = fold(u * 6.28);
    out.set(x + (u - 0.5) * width * (1 - v * (wet ? 0.36 : 0.035)) + v * 0.021 * Math.sin(phase),
      y + Math.sin(az) * 0.063 - v * length + v * v * (0.022 * billow + 0.046 * (u - 0.5)),
      z - Math.cos(az) * 0.061 + v * (billow * 0.052 + v * (wet ? 0.148 : 0.056) + Math.sin(phase + u * 3) * 0.022) + lift);
  };
  const dye = (u: number, t: number) => {
    const base = folded(color, fold(u * 6.28), 0.79);
    if (wet) base.lerp(ink, Math.max(0, 0.52 - t + Math.sin(u * 23) * 0.058)).multiplyScalar(1 - 0.62 * t * t);
    return base;
  };
  m.wool.push(sheet(24, 10, hang, dye, { weave: { kind, u: 2, v: Math.round(length * 4), ink: ink.clone().lerp(color, wet ? 0.89 : 0.42) }, gloss: wet ? 0.24 : 0.08 }));
  for (const side of [0, 0.966]) m.wool.push(sheet(1, 10, (u, t, o) => hang(side + 0.034 * u, t, o, 0.004), (_u, t) => dye(side, t).lerp(ink, wet ? 0.14 : 0.49)));
  if (!wet) m.wool.push(sheet(24, 2, (u, v, o) => hang(u, 0.854 + v * 0.118, o, 0.007), ink, { weave: { kind: "meander", u: 4, v: 1, ink: color } }));
}
function dyeBath(m: Piece, [x, y, z]: P3, r: number, dye: THREE.Color) {
  const wave = (u: number, v: number) => Math.sin(26 * v + 1.4 * Math.sin(u * 6.28)) * Math.sin(u * 12.57 + 0.5 * v);
  m.out.push(sheet(32, 14, (u, v, p) => {
    const a = u * 2 * Math.PI;
    p.set(x + r * v * Math.sin(a), y + 0.012 * v * wave(u, v) + 0.014 * v ** 14, z + r * v * Math.cos(a));
  }, (u, v) => dye.clone().multiplyScalar(0.58 + 0.27 * wave(u, v) * v).lerp(C("#b5e7f5"), 0.41 * v * Math.max(0, wave(u, v)) ** 5),
  { closed: true, gloss: 0.97 }));
}
const binding = new THREE.BoxGeometry(), disc = new THREE.CircleGeometry(1, 10);
function bolt(m: Piece, [x, y, z]: P3, radius: number, length: number, tint: Tint, seed: number, along = false) {
  const c = C(tint), ink = against(c, C("#fceac0")), twist = along ? 0 : 0.09 * Math.sin(seed);
  const tube = sheet(18, 5, (u, t, p) => {
    const a = u * Math.PI * 2, r = radius * (0.986 + 0.026 * Math.sin(a * 3 + seed) - 0.04 * Math.cos(t * 4 * Math.PI));
    p.set(Math.sin(a) * r, (0.5 - t) * length, Math.cos(a) * r);
  }, c, { closed: true, gloss: 0.08, weave: { kind: pick(["floral", "diamond", "bars", "cloud"] as const, seed), u: 3, v: Math.max(2, Math.round(length * 4)), ink: c.clone().lerp(ink, 0.39) } });
  const turn = along ? Math.PI / 2 : twist;
  m.wool.push(tube.rotateZ(turn).translate(x, y, z));
  const start = m.out.length;
  for (const s of [-1, 1]) {
    if (!along && s < 0) continue;
    const rot: P3 = [-s * Math.PI / 2, 0, 0];
    m.out.push(part(disc, c, [0, s * length / 2, 0], rot, radius * 0.98, 0.08),
      part(disc, S.pale, [0, s * (length / 2 + 0.003), 0], rot, radius * 0.4),
      part(disc, S.dark, [0, s * (length / 2 + 0.006), 0], rot, radius * 0.24));
    m.lathe([[radius * 1.05, -0.016], [radius * 1.05, 0.016]], S.rope, [0, s * length * 0.32, 0], 1, 0.09, undefined, 18);
  }
  for (const g of m.out.slice(start)) g.rotateZ(turn).translate(x, y, z);
}
/** Everyday things along a shelf: jars, folded cloth, books, plates on edge, a basket. */
function wares(m: Piece, x0: number, x1: number, y: number, z: number, seed: number, room = 0.34, of = "any") {
  let x = x0; const r = (i: number) => hash(seed, i, 9);
  if (of === "oven" || of === "tannur" || of === "metate" || of === "steamer") {
    if (x1 - x0 < 0.26) return;
    const n = Math.max(1, Math.floor((x1 - x0) / 0.35)), step = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      if (room > 0.3 && i > 0 && r(i + 3) < 0.34) continue;
      const crust = pick(["#c97825", "#e6a74a", "#ae5421", "#d78e3b"], seed + i), cx = x0 + (i + 0.5) * step, cz = z + (r(i) - 0.5) * 0.05;
      if (of === "steamer") {
        m.drum(0.15, 0.078, S.pale, [cx, y, cz]);
        for (let j = 0; j < 3; j++) m.ball(0.062, S.cloth, [cx + Math.cos(j * 2.1) * 0.08, y + 0.1, cz + Math.sin(j * 2.1) * 0.08], 0.1);
      } else if (of !== "oven") {
        for (let j = 0; j < 2 + Math.floor(r(7 + i) * 3); j++) m.ball([0.15, 0.024, 0.135], j % 2 ? "#e7ba74" : "#d09a5c", [cx + 0.01 * j, y + 0.022 + j * 0.034, cz], 0.06);
      } else {
        const from = m.out.length, size = Math.min(step * 3.8, 1.22 + r(i + 4) * 0.34);
        m.loaf([0, 0, 0], size, crust, "#ffe1a4", r(i + 9) < 0.44);
        for (const g of m.out.slice(from)) g.rotateY((r(i + 1) - 0.5) * 0.92).translate(cx, y, cz);
      }
    }
    return;
  }
  for (let i = 0; x < x1 - 0.16 && i < 24; i++) {
    const c = pick(POTS, Math.floor(r(i + 40) * 8)), left = x1 - x;
    if (of === "tools" || of === "timber") {
      if (of === "timber") {
        const width = Math.min(left, 0.73);
        for (let k = 0; k < 3; k++) m.box(width * (0.94 - r(i + k) * 0.12), 0.069, 0.23, k % 2 ? S.oak : S.pale, [x + width / 2, y + k * 0.07 + 0.035, z], { rot: [0, r(i + k) * 0.12 - 0.06, 0] });
        x += width + 0.04;
      } else {
        const h = Math.min(room * 0.87, 0.25 + r(i) * 0.14);
        m.rod([x + 0.065, y, z + 0.09], [x + 0.095, y + h, z - 0.08], 0.021, S.oak);
        m.box(0.152, 0.074, 0.064, S.iron, [x + 0.095, y + h - 0.016, z - 0.07], { gloss: 0.63, top: S.steel });
        x += 0.225;
      }
      continue;
    }
    if (of === "candles") {
      const h = room * (0.51 + r(i) * 0.33);
      m.drum(0.046, h, S.cloth, [x + 0.05, y, z]).drum(0.009, 0.026, S.soot, [x + 0.05, y + h, z]);
      x += 0.12;
      continue;
    }
    if (of === "fish" || of === "meat") {
      if (left < 0.33) break;
      if (of === "fish") {
        m.ball([0.143, 0.046, 0.058], "#88a8ad", [x + 0.148, y + 0.049, z], 0.85)
          .ball(0.012, S.soot, [x + 0.05, y + 0.066, z + 0.036]);
        for (const a of [-1, 1]) m.ball([0.056, 0.019, 0.026], "#49647c", [x + 0.282, y + 0.035, z + 0.02 * a], 0.52, [0, a * -0.49, 0]);
      } else m.ball([0.15, 0.092, 0.11], "#a14b3a", [x + 0.166, y + 0.073, z], 0.31).ring(0.105, 0.14, S.rope, [x + 0.166, y + 0.073, z], [0, Math.PI / 2, 0], 0.15);
      x += 0.37;
      continue;
    }
    if (of === "general" || of === "grocery" || of === "grain") {
      const size = Math.min(0.145, left / 2, room / 2.3);
      if (r(i) < 0.51 || of === "grain") m.sack(size, i % 2 ? "#d8bd8c" : "#e3d0aa", [x + size, y, z], r(i + 18) > 0.4 ? pick(["#9f4932", "#efb136", "#ead8ad"], seed + i) : undefined);
      else if (r(i) < 0.8) m.jar(size, c, [x + size, y, z], "pot", 0.68).drum(size * 0.92, 0.022, S.pale, [x + size, y + size * 1.16, z]);
      else m.basket(size, size, S.pale, [x + size, y, z], [pick(FRUIT, seed + i)]);
      x += size * 2 + 0.052;
      continue;
    }
    const t = of === "pots" || of === "tea" ? r(i) * 0.4 : of === "books" || of === "ledgers" ? 0.62 : of === "cloth" || of === "leather" ? 0.48 : /^(bottles|oil|apothecary|drink)$/.test(of) ? 0.9 : r(i);
    if (t < 0.17) { const s = Math.min(0.11, room * 0.3); m.jar(s, c, [x + s, y, z], "jar", 0.7); x += s * 2 + 0.03; }
    else if (t < 0.3) { const s = 0.09; m.jar(s, c, [x + s, y, z], "jug", 0.7); x += s * 2.4 + 0.02; }
    else if (t < 0.42) { for (let k = 0; k < 3; k++) m.jar(0.1, k % 2 ? "#f1ead8" : c, [x + 0.1, y + k * 0.028, z], "bowl", 0.75); x += 0.23; }
    else if (t < 0.56) {
      const n = 2 + Math.floor(r(i + 9) * 3), w = Math.min(0.38, left), colors = of === "leather" ? ["#904627", "#683d26", "#ba8056"] : CLOTH;
      for (let k = 0; k < n && k * 0.072 < room - 0.07; k++) {
        const cx = x + w / 2 + 0.015 * (k % 2), cy = y + 0.036 + k * 0.072, cz = z + r(i * 7 + k) * 0.033;
        const tint = C(pick(colors, seed + i)).multiplyScalar(0.77 + 0.18 * k), turn = (r(i * 13 + k) - 0.5) * 0.14;
        const top = k + 1 === n || (k + 1) * 0.072 >= room - 0.07;
        m.box(w, 0.074, 0.3, tint.clone().multiplyScalar(0.5), [cx, cy, cz], { round: top ? 0.46 : 0, gloss: 0.05, top: tint, rot: [0, turn, 0] });
        if (top) {
          const print = sheet(6, 6, (u, t, p) => {
            const a = Math.max(0, (t - 2 / 3) * Math.PI * 1.5);
            p.set((u - 0.5) * (w - 0.061), 0.041 * Math.cos(a) + 0.005 * Math.sin(u * 9 + i),
              Math.min(t * 0.37, 0.245) - 0.13 + 0.041 * Math.sin(a));
          }, tint, { gloss: 0.055, weave: { kind: pick(["cloud", "diamond", "plaid"] as const, i + seed), u: 2, v: 2, ink: tint.clone().lerp(against(tint, C(S.cloth)), 0.45) } });
          m.wool.push(print.rotateY(turn).translate(cx, cy, cz));
        }
        if (k % 2 === 0) for (const s of [-1, 1])
          m.out.push(part(binding, "#e7c279", [cx + s * w * 0.35, cy, cz - s * w * 0.35 * Math.sin(turn)], [0, turn, 0], [0.018, 0.085, 0.312], 0.06));
      }
      x += w + 0.04;
    }
    else if (t < 0.78) {
      const n = Math.min(3 + Math.floor(r(i + 5) * 5), Math.floor(left / 0.065));
      for (let k = 0; k < n; k++) {
        const h = Math.min(room * 0.86, 0.22 + r(i * 9 + k) * 0.11), start = m.out.length, tint = pick(BOOKS, Math.floor(r(i * 7 + k) * 7));
        m.box(0.059, h, 0.193, tint, [0, h / 2, 0], { round: 0.16, gloss: 0.36 });
        m.out.push(part(binding, "#f3deb2", [0, h, -0.005], [0, 0, 0], [0.042, 0.005, 0.155], 0.07));
        for (const at of [0.16, 0.77]) m.out.push(part(binding, S.brass, [0, h * at, 0.096], [0, 0, 0], [0.049, 0.017, 0.006], 0.85));
        const lean = k === n - 1 && x + 0.12 < x1 ? -0.16 : 0;
        for (const g of m.out.slice(start)) g.rotateZ(lean).translate(x + 0.031, y, z);
        x += 0.064;
      }
      x += 0.06;
    }
    else if (t < 0.86) { m.basket(0.12, Math.min(0.16, room * 0.6), "#c99a55", [x + 0.12, y, z], FRUIT); x += 0.27; }
    else { const h = 0.16 + r(i + 3) * 0.1; m.lathe([[0, 0], [0.05, 0], [0.052, h * 0.6], [0.02, h * 0.8], [0.02, h], [0.028, h + 0.012], [0, h + 0.012]], pick(["#3f7a4a", "#8a4a24", "#a9cbdc", "#c98a2c", "#5a3a6a"], i + seed), [x + 0.06, y, z], 1, 0.98, undefined, 12); x += 0.135; }
    if (r(i + 60) < 0.18) x += 0.09;
  }
}
/** A mattress, sheet, blanket with a turned-back hem and a plump pillow. */
function bedding(m: Piece, w: number, d: number, y: number, cover: Tint, cover2: Tint, unmade: boolean, pillows = w > 1.2 ? 2 : 1) {
  m.box(w, 0.2, d, "#f3ead6", [0, y + 0.02, 0], { round: 0.42, gloss: 0.05 });
  const long = d * (unmade ? 0.5 : 0.66), z = d / 2 - long / 2, n = Math.max(3, Math.round(w / 0.3)), rows = Math.max(2, Math.round(long / 0.32));
  m.weave(() => {
    // A quilt, patch by patch, falling over both sides.
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) m.box((w / n) * 1.02, 0.1, (long / rows) * 1.02, (i + r) % 2 ? cover : cover2, [-w / 2 + ((i + 0.5) * w) / n, y + 0.14, z - long / 2 + ((r + 0.5) * long) / rows], { round: 0.46, gloss: 0.03 });
    for (const s of [-1, 1]) for (let r = 0; r < rows; r++) m.box(0.07, 0.26, (long / rows) * 1.02, r % 2 ? cover : cover2, [s * (w / 2 + 0.015), y + 0.04, z - long / 2 + ((r + 0.5) * long) / rows], { round: 0.4, gloss: 0.03 });
    m.box(w + 0.05, 0.12, 0.17, "#fffaf0", [0, y + 0.16, z - long / 2 - 0.02], { round: 0.48, gloss: 0.03, rot: unmade ? [0, 0.16, 0] : undefined });
  });
  for (let i = 0; i < pillows; i++) m.ball([Math.min(0.34, (w / pillows) * 0.42), 0.1, 0.2], "#fffdf6", [(i - (pillows - 1) / 2) * (w / pillows), y + 0.17, -d / 2 + 0.26], 0.05, [0.12, 0, 0]);
}
/** A chair facing +z. */
function chair(m: Piece, x: number, z: number, turn: number, wood: THREE.Color, seat?: Tint) { const a = m.out.length; m.box(0.42, 0.055, 0.4, wood, [0, 0.42, 0], { round: 0.3, gloss: 0.45 }); if (seat) m.box(0.36, 0.05, 0.34, seat, [0, 0.462, 0], { round: 0.45, gloss: 0.05 }); for (const s of [-1, 1]) { m.rod([s * 0.17, 0.41, 0.15], [s * 0.18, 0, 0.17], 0.026, C(wood).multiplyScalar(0.72)); m.rod([s * 0.17, 0, -0.18], [s * 0.18, 0.96, -0.2], 0.028, C(wood).multiplyScalar(0.8)); m.ball(0.035, wood, [s * 0.18, 0.98, -0.2]); m.rod([s * 0.175, 0.2, 0.16], [s * 0.175, 0.2, -0.18], 0.015, C(wood).multiplyScalar(0.72)); } for (let i = 0; i < 3; i++) m.box(0.34, 0.06, 0.025, wood, [0, 0.6 + i * 0.13, -0.195], { round: 0.3 }); for (const g of m.out.slice(a)) g.rotateY(turn).translate(x, 0, z); }
const pillar = (m: Maker, r: number, h: number, c: Tint, cap: Tint) => m.lathe([[r * 1.5, 0], [r * 1.5, 0.07], [r * 1.18, 0.14], [r, 0.2], [r * 0.9, h - 0.26], [r * 1.2, h - 0.16], [r * 1.45, h - 0.06], [r * 1.45, h]], C(c).multiplyScalar(0.9), [0, 0, 0], 1, 0.3, cap);
/** The breast of a chimney, drawing in as it climbs. */
const hood = (m: Maker, w: number, y: number, c: Tint) => { const n = m.out.length; m.lathe([[1, 0], [0.98, 0.2], [0.62, 0.62], [0.56, 1.1]], C(c).multiplyScalar(0.92), [0, 0, 0], 1, 0.12, c, 4); m.out.push(...m.out.splice(n).map((g) => g.rotateY(Math.PI / 4).scale(w / 1.414, 1, 0.44).translate(0, y, -0.02))); };
/** A picture on the wall. */
function picture(m: Piece, w: number, h: number, y: number, seed: number, wood: Tint, of = seed % 4) { m.box(w + 0.13, h + 0.13, 0.05, wood, [0, y, 0.03], { round: 0.3, gloss: 0.6 }).box(w + 0.03, h + 0.03, 0.056, S.brass, [0, y, 0.032], { gloss: 0.8, round: 0.1 }).box(w, h, 0.06, ["#a9d3e6", "#f0d9a6", "#e9c9b0", "#cfe0d0"][of], [0, y, 0.034], { gloss: 0.1, round: 0.04 }); const z = 0.066; if (of === 0) m.ball([w * 0.3, h * 0.24, 0.01], "#6fae58", [-w * 0.2, y - h * 0.34, z]).ball([w * 0.34, h * 0.3, 0.012], "#4f9148", [w * 0.2, y - h * 0.38, z]).ball([0.05, 0.05, 0.01], "#ffd95e", [w * 0.24, y + h * 0.24, z]); else if (of === 1) m.box(w * 0.98, h * 0.3, 0.012, "#3f8fb5", [0, y - h * 0.33, z - 0.004]).box(w * 0.3, 0.05, 0.02, "#7a4a2c", [0, y - h * 0.16, z]).cone(w * 0.13, h * 0.42, "#fff8ea", [0.01, y - h * 0.12, z], { sides: 3 }); else if (of === 2) m.ball([w * 0.15, h * 0.17, 0.016], "#d9a27c", [0, y + h * 0.1, z]).ball([w * 0.26, h * 0.22, 0.016], "#7a2f3a", [0, y - h * 0.34, z]).ball([w * 0.17, h * 0.1, 0.02], "#4a2f22", [0, y + h * 0.24, z]); else { m.jar(w * 0.11, "#2f62a4", [0, y - h * 0.38, z], "jar"); for (let i = 0; i < 5; i++) m.ball(w * 0.075, pick(["#e85d6a", "#ffd23d", "#ffffff"], i), [Math.cos(i * 1.26) * w * 0.14, y + h * 0.12 + Math.sin(i * 1.26) * h * 0.13, z + 0.01]); } }
/** Curtains drawn back either side of a window or doorway. */
const curtains = (m: Piece, w: number, y0: number, y1: number, c: Tint, z = 0.1) => m.weave(() => { m.rod([-w / 2 - 0.12, y1 + 0.02, z], [w / 2 + 0.12, y1 + 0.02, z], 0.022, S.brass, 0.8); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (w / 2 + 0.07 - i * 0.055), k = i / 3; m.rod([x, y1, z + (i % 2) * 0.02], [x + s * k * 0.05, (y0 + y1) / 2, z + 0.02 + (i % 2) * 0.02], 0.036, i % 2 ? c : C(c).multiplyScalar(0.84), 0.03).rod([x + s * k * 0.05, (y0 + y1) / 2, z + 0.02], [x - s * 0.02 + s * k * 0.05, y0, z + 0.02 + (i % 2) * 0.02], 0.042, i % 2 ? c : C(c).multiplyScalar(0.84), 0.03); } for (const s of [-1, 1]) m.rod([s * (w / 2 + 0.11), (y0 + y1) / 2, z + 0.05], [s * (w / 2 - 0.09), (y0 + y1) / 2 - 0.02, z + 0.05], 0.022, S.brass, 0.6); });

const shelves: Build = (m, { q, p, w, d, style, wood, dark, pale, fine }) => {
  if (q.kind === "bolts") {
    m.basket(0.36, 0.34, S.pale, [0, 0, 0]);
    for (let i = 0; i < 5; i++) {
      const h = 0.59 + m.r(i) * 0.35, x = i % 3 * 0.2 - (i > 2 ? 0.1 : 0.2), z = i > 2 ? 0.108 : -0.1;
      bolt(m, [x, h / 2 + 0.019, z], 0.096, h, pick(CLOTH, q.seed + i), q.seed + i);
    }
    return;
  }
  const stock = shopFixture(p.styles), ground = p.styles?.shopcounter === "ground", W = w * 0.96;
  if ((q.kind === "display" || (ground && q.kind === "stock")) && p.styles?.shopcounter !== "glazed") {
    const y = ground ? 0.034 : 0.37, cloth = stock === "cloth" || stock === "leather";
    if (ground) m.box(W, y, 0.83, S.straw, [0, y / 2, 0], { gloss: 0.05 });
    else {
      top(m, W, 0.69, y - 0.04, pale, wood);
      four(W * 0.85, 0.5, (x, z) => m.box(0.085, y - 0.06, 0.085, dark, [x, (y - 0.06) / 2, z]));
      runner(m, W * 0.69, 0.71, 0.235, [-W * 0.08, y, 0.37], cloth ? pick(CLOTH, q.seed) : S.cloth, cloth ? S.straw : "#964a32");
    }
    if (stock === "general" || stock === "grocery" || stock === "grain") {
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * W * 0.32, tint = pick(FRUIT, q.seed + i);
        if (i === 1) m.sack(0.22, S.rope, [x, y, -0.08], "#efd2a1");
        else m.crate(W * 0.28, 0.18, 0.51, wood, [x, y, 0], [tint, C(tint).multiplyScalar(0.76)]);
      }
    } else {
      const step = ground ? 0 : 0.125;
      if (step) m.box(W * 0.96, step, 0.34, wood, [0, y + step / 2, -0.16], { round: 0.16, top: pale });
      if (cloth) for (let i = 0; i < Math.floor(W * 0.42 / 0.2); i++) {
        const x = -W * 0.46 + 0.1 + i * 0.2, h = 0.33 + 0.29 * m.r(i), c = pick(CLOTH, q.seed + i);
        bolt(m, [x, y + step + h / 2, -0.14], 0.096, h, c, q.seed + i);
      }
      wares(m, cloth ? -W * 0.03 : -W * 0.46, W * 0.46, y + step, -0.15, q.seed, 0.42, stock);
      wares(m, -W * 0.45, W * 0.46, y + 0.01, 0.18, q.seed + 7, 0.24, stock);
    }
    return;
  }
  const low = q.kind === "display", cabinet = q.kind === "stock" && q.seed % 3 === 0;
  const h = low ? 1 : style === "niche" || cabinet ? 1.5 : 1.95, D = Math.min(0.5, d * 0.62), n = low ? 2 : 4;
  const of = q.kind === "scrolls" || style === "bookcase" ? "books" : q.kind === "plates" || q.kind === "potrack" || q.kind === "tankards" ? "pots" : q.kind === "stock" || low ? stock : "any";
  if (style === "tansu") { // Chests of drawers stepped like stairs, black iron at the corners.
    for (let r = 0; r < n; r++) { const x1 = W / 2 - (r * W) / (n + 1), ww = W - (r * W) / (n + 1); m.box(ww, 0.42, D, r % 2 ? wood : C(wood).multiplyScalar(0.94), [x1 - ww / 2, 0.23 + r * 0.44, 0], { round: 0.05, gloss: 0.7 }); const k = Math.max(1, Math.round(ww / 0.5)); for (let i = 0; i < k; i++) { const x = x1 - ww + ((i + 0.5) * ww) / k; m.box(ww / k - 0.05, 0.35, 0.03, pale, [x, 0.23 + r * 0.44, D / 2], { round: 0.1, gloss: 0.7 }).ring(0.05, 0.22, S.iron, [x, 0.21 + r * 0.44, D / 2 + 0.03], [0, 0, 0], 0.7).ball([0.03, 0.03, 0.02], S.iron, [x, 0.26 + r * 0.44, D / 2 + 0.02]); } } wares(m, -W / 2 + 0.05, -W / 2 + W / (n + 1), 0.45, 0, q.seed); return; }
  if (style === "niche") { m.wall = true; const c = toy("#d8c2a0", 1, 1); for (let i = 0; i < Math.max(1, Math.round(w)); i++) { const x = -w / 2 + 0.5 + i; m.box(0.84, 1.24, 0.08, c, [x, 1.2, 0.02], { round: 0.08 }).box(0.64, 0.86, 0.1, C(c).multiplyScalar(0.5), [x, 1.12, 0.03], { gloss: 0, round: 0.04 }).ball([0.32, 0.26, 0.05], C(c).multiplyScalar(0.5), [x, 1.55, 0.03], 0).box(0.72, 0.05, 0.2, pale, [x, 0.7, 0.1]).box(0.66, 0.04, 0.17, pale, [x, 1.16, 0.09]); wares(m, x - 0.3, x + 0.3, 0.725, 0.11, q.seed + i, 0.4); wares(m, x - 0.3, x + 0.3, 1.18, 0.1, q.seed + i + 9, 0.34); } return; }
  m.box(W, h, 0.045, C(dark).multiplyScalar(0.8), [0, h / 2, -D / 2 + 0.02], { round: 0.03, gloss: 0.15 }); for (const s of [-1, 1]) m.box(0.07, h, D, wood, [s * (W / 2 - 0.035), h / 2, 0], { round: 0.12, gloss: 0.45 }); if (w > 1.5) m.box(0.05, h, D * 0.96, wood, [0, h / 2, -0.01], { round: 0.12, gloss: 0.45 });
  const hutch = style === "hutch" || q.kind === "dresser" || cabinet, y0 = hutch ? 0.86 : 0.06;
  if (hutch) { m.box(W, 0.8, D + 0.1, wood, [0, 0.42, 0.05], { round: 0.03, gloss: 0.45 }).box(W + 0.07, 0.06, D + 0.18, pale, [0, 0.85, 0.05], { round: 0.35, gloss: 0.55 }); const k = Math.max(2, Math.round(W / 0.5)); for (let i = 0; i < k; i++) { const x = -W / 2 + ((i + 0.5) * W) / k; m.box(W / k - 0.07, 0.42, 0.03, pale, [x, 0.29, D / 2 + 0.1], { round: 0.08 }).box(W / k - 0.17, 0.3, 0.035, wood, [x, 0.29, D / 2 + 0.104], { round: 0.08 }).box(W / k - 0.07, 0.16, 0.03, pale, [x, 0.66, D / 2 + 0.1], { round: 0.14 }).ball(0.026, S.brass, [x, 0.66, D / 2 + 0.13], 0.95).ball(0.024, S.brass, [x + (i % 2 ? -1 : 1) * (W / k) * 0.32, 0.32, D / 2 + 0.13], 0.95); } }
  const rows = cabinet ? 1 : hutch ? 2 : n; for (let i = 0; i <= rows; i++) { const y = y0 + ((h - y0 - 0.04) * i) / rows; m.box(W, 0.05, D, pale, [0, y, 0], { round: 0.25, gloss: 0.45 }); if (i === rows) break; const gap = (h - y0) / rows - 0.06; if (of === "cloth" && i % 2 === 0 && gap > 0.22) {
      const count = Math.floor((W - 0.16) / 0.216), step = (W - 0.14) / count;
      for (let k = 0; k < count; k++) {
        const x = (k + 0.5 - count / 2) * step, c = C(pick(CLOTH, Math.floor(k / 2) + i + q.seed));
        const roll = (x: number, h: number, d: number) => {
          const at: P3 = [x, h, d], rot: P3 = [Math.PI / 2, 0, 0];
          m.drum(0.101, D * 0.81, c, at, { rot, gloss: 0.05, sides: 16 });
          m.out.push(part(disc, c.clone().multiplyScalar(1.5), [x, h, d + D * 0.405 + 0.003], [0, 0, 0], 0.079, 0.08),
            part(disc, S.rope, [x, h, d + D * 0.405 + 0.006], [0, 0, 0], 0.035, 0.1));
        };
        roll(x, y + 0.124, m.r(i * 13 + k) * 0.062);
        if (gap > 0.389 && k % 2 === 0 && k + 1 < count && k + 1 !== count / 2) roll(x + step * 0.5, y + 0.296, 0.018);
      }
    } else if (q.kind === "scrolls") for (let k = 0; k < Math.round(W / 0.12); k++) { const t = hash(q.seed, k + i * 20, 3); if (t < 0.82) m.drum(0.042, D * 0.8, t < 0.2 ? "#e2cfa0" : "#f3e8cc", [-W / 2 + 0.1 + k * 0.12, y + 0.07 + (k % 2) * 0.07, 0], { rot: [Math.PI / 2, 0, 0], gloss: 0.08 }).drum(0.014, D * 0.94, "#7a3f26", [-W / 2 + 0.1 + k * 0.12, y + 0.07 + (k % 2) * 0.07, 0], { rot: [Math.PI / 2, 0, 0] }); } else if ((q.kind === "plates" || (hutch && !cabinet)) && i % 2 === (hutch ? 1 : 0)) for (let k = 0; k < Math.round(W / 0.25); k++) { const x = -W / 2 + 0.15 + k * 0.25; m.drum(0.105, 0.018, fine > 1 ? "#f8f4ea" : pick(POTS, k + q.seed), [x, y + 0.135, -D * 0.22], { rot: [Math.PI / 2 - 0.2, 0, 0], gloss: 0.9 }).ring(0.072, 0.09, "#2f62a4", [x, y + 0.138, -D * 0.22 + 0.012], [-0.2, 0, 0], 0.9); } else if (w > 1.5) { wares(m, -W / 2 + 0.06, -0.04, y + 0.025, 0.02, q.seed + i * 13, gap, of); wares(m, 0.05, W / 2 - 0.05, y + 0.025, 0.02, q.seed + i * 13 + 5, gap, of); } else wares(m, -W / 2 + 0.06, W / 2 - 0.05, y + 0.025, 0.02, q.seed + i * 13, gap, of); }
  if (!cabinet && q.kind === "stock" && W >= 1.5) {
    m.box(W - 0.07, 0.082, D + 0.072, dark, [0, 0.049, 0], { top: wood });
    for (const side of [-1, 1]) {
      const x = side * (W / 2 - 0.034);
      m.box(0.084, h, 0.061, dark, [x, h / 2, D / 2], { top: wood });
      for (const cy of [0.16, h - 0.135])
        m.box(0.095, 0.122, 0.066, S.iron, [x, cy, D / 2], { gloss: 0.65 })
          .drum(0.019, 0.017, S.brass, [x, cy, D / 2 + 0.037], { rot: [Math.PI / 2, 0, 0], sides: 8, gloss: 0.73 });
    }
    const y = h + 0.06;
    if (of === "cloth" || of === "leather") {
      for (let i = 0; i < 3; i++) {
        const c = pick(CLOTH, q.seed + i), z = i === 2 ? 0 : (i - 0.5) * 0.23, l = W * (0.78 - 0.06 * i), cy = y + (i === 2 ? 0.31 : 0.115);
        bolt(m, [-0.08, cy, z], 0.116, l, c, q.seed + i, true);
      }
    } else {
      m.jar(0.17, pick(POTS, q.seed + 1), [W * 0.33, y, 0], "jug", 0.62);
      if (p.styles?.stock === "bread") m.sack(0.2, S.rope, [-W * 0.32, y, 0]).sack(0.15, S.pale, [-W * 0.1, y, 0.04], S.cloth);
      else wares(m, -W * 0.44, W * 0.12, y, 0.02, q.seed + 70, 0.31, of);
    }
  }
  if (cabinet) {
    m.basket(0.24, 0.17, S.pale, [-W * 0.29, h + 0.06, 0]);
    m.jar(0.12, S.clay, [W * 0.33, h + 0.06, 0], "jug", 0.68);
    wares(m, -0.25, W * 0.21, h + 0.06, 0, q.seed, 0.25, of);
  }
  if (!low) m.box(W + 0.12, 0.08, D + 0.12, wood, [0, h + 0.02, 0.01], { round: 0.35, gloss: 0.5 }).box(W + 0.04, 0.09, D + 0.05, dark, [0, h - 0.05, 0.01], { round: 0.2 }); else m.pane(W * 0.94, h - 0.1, [0, h / 2, D / 2 + 0.02], 0.012);
};
const fireplace: Build = (m, { q, w, style, wood, p, fine }) => {
  const W = Math.max(1.3, w * 0.97), brick = C(style === "firebox" ? "#b9b2a6" : fine > 1 ? "#d9cfba" : "#b0654a"), light = C(brick).lerp(C("#fff2dc"), 0.24);
  if (style === "kamado") { m.box(W, 0.6, 0.86, "#e6dcc6", [0, 0.3, 0], { round: 0.12, top: "#f6eedc" }); for (let i = 0; i < Math.round(W / 0.62); i++) { const x = -W / 2 + 0.36 + i * 0.62; m.drum(0.23, 0.05, S.soot, [x, 0.6, 0]).jar(0.23, "#3a3a42", [x, 0.6, 0], "pot", 0.6).drum(0.22, 0.05, S.pale, [x, 0.84, 0]).box(0.2, 0.05, 0.05, S.oak, [x, 0.91, 0]).box(0.26, 0.26, 0.06, S.soot, [x, 0.24, 0.42], { gloss: 0, round: 0.3 }).fire([x, 0.16, 0.42], 0.42); } return; }
  // Jambs and a lintel round a dark opening, in courses you can count.
  const open = Math.min(1.15, W * 0.56), side = (W - open) / 2, course = (x: number, ww: number, y0: number, n: number) => { for (let r = 0; r < n; r++) { const k = Math.max(1, Math.round(ww / 0.27)); for (let i = 0; i < k; i++) m.box(ww / k - 0.014, 0.13, 0.78, C(brick).multiplyScalar(0.88 + hash(q.seed + r * 7, i + Math.round(x * 9), 4) * 0.26), [x - ww / 2 + ((i + 0.5) * ww) / k, y0 + 0.07 + r * 0.142, 0], { round: 0.1, gloss: 0.12 }); } };
  course(-open / 2 - side / 2, side, 0, 6); course(open / 2 + side / 2, side, 0, 6); m.box(open + 0.02, 0.86, 0.1, "#1d1418", [0, 0.43, -0.34], { gloss: 0 });
  for (let i = 0; i < 7; i++) { const a = ((i + 0.5) / 7 - 0.5) * 1.1; m.box(open / 6.4, 0.24, 0.8, i === 3 ? light : C(brick).multiplyScalar(0.94 + (i % 2) * 0.12), [Math.sin(a) * open * 0.52, 0.72 + Math.cos(a) * 0.2, 0.005], { rot: [0, 0, -a * 0.6], round: 0.1, gloss: 0.12 }); }
  m.box(W + 0.24, 0.1, 0.96, wood, [0, 1.05, 0.03], { round: 0.3, gloss: 0.5 }).box(W + 0.1, 0.07, 0.86, C(wood).multiplyScalar(0.74), [0, 0.97, 0.02], { round: 0.3 }); hood(m, W * 0.9, 1.22, C(p.wall).lerp(light, 0.4));
  m.box(W + 0.2, 0.07, 0.5, "#a49b8f", [0, 0.03, 0.58], { round: 0.25 }); for (const s of [-1, 1]) m.rod([s * open * 0.3, 0.03, 0.3], [s * open * 0.3, 0.3, 0.32], 0.02, S.iron, 0.7).ball(0.035, S.brass, [s * open * 0.3, 0.33, 0.32], 0.9); for (let i = 0; i < 4; i++) m.rod([-open * 0.3, 0.12 + (i % 2) * 0.1, 0.02 + i * 0.05], [open * 0.3, 0.12 + (i % 2) * 0.1, 0.05 + (3 - i) * 0.05], 0.055, i % 2 ? "#6d4326" : "#8a5a36", 0.05);
  m.fire([0, 0.14, 0.14], 1.15).fire([-open * 0.2, 0.12, 0.12], 0.7).fire([open * 0.2, 0.12, 0.12], 0.75); m.light = new THREE.Vector3(0, 0.6, 1);
  if (q.kind === "hearth" && fine < 2) m.rod([-open * 0.5, 0.86, 0.2], [0.02, 0.86, 0.26], 0.018, S.iron).rod([0, 0.86, 0.26], [0, 0.66, 0.26], 0.008, S.iron).jar(0.15, "#33323b", [0, 0.44, 0.26], "pot", 0.5);
  candle(m, [-W * 0.4, 1.1, 0.12], 0.18); candle(m, [W * 0.4, 1.1, 0.12], 0.14); m.jar(0.1, pick(POTS, q.seed), [-W * 0.2, 1.1, 0.12], "jug").jar(0.085, pick(POTS, q.seed + 3), [W * 0.16, 1.1, 0.12]); if (fine) picture(m, 0.46, 0.34, 1.62, q.seed, wood); for (const g of fine ? m.out.slice(-12) : []) g.translate(0, 0, 0.24);
  // Poker, shovel and a log basket stand by.
  m.rod([W / 2 + 0.06, 0, 0.5], [W / 2 + 0.03, 0.72, 0.36], 0.014, S.iron, 0.7);
};
const seats: Build = (m, { q, w, style, wood, dark, acc, acc2, pale }) => {
  if (q.kind === "stool") {
    if (style === "chair") return chair(m, 0, 0, hash(q.seed, 3, 1) * 0.7 - 0.35, wood, acc);
    m.lathe([[0.21, 0], [0.29, 0.035], [0.29, 0.066], [0.265, 0.077], [0, 0.077]], dark, [0, 0.36, 0], 1, 0.41, pale);
    m.lathe([[0.23, 0], [0.253, 0.04], [0.234, 0.076], [0.165, 0.09], [0.04, 0.082], [0, 0.062]], C(acc).multiplyScalar(0.62), [0, 0.43, 0], 1, 0.05, acc)
      .drum(0.255, 0.017, S.rope, [0, 0.462, 0], { gloss: 0.08 }).drum(0.03, 0.02, S.brass, [0, 0.5, 0], { sides: 8, gloss: 0.65 });
    for (let i = 0; i < 3; i++) {
      const x = Math.cos(i * 2.094 + m.r(0)), z = Math.sin(i * 2.094 + m.r(0));
      m.rod([x * 0.14, 0.4, z * 0.14], [x * 0.226, 0, z * 0.226], 0.034, dark, 0.35, 1.28);
    }
    m.ring(0.188, 0.105, wood, [0, 0.165, 0], undefined, 0.3);
    return;
  }
  const W = w * 0.96;
  if (/^(sofa|divan|armchair|settle)$/.test(q.kind)) {
    const modern = style === "modern", soft = q.kind !== "settle", c = soft ? acc : wood;
    if (q.kind === "divan") { m.box(W, 0.26, 0.86, wood, [0, 0.14, 0], { round: 0.06 }).weave(() => { m.box(W * 0.98, 0.18, 0.82, acc, [0, 0.36, 0], { round: 0.42, gloss: 0.04 }); for (let i = 0; i < Math.round(W * 5); i++) m.box(0.035, 0.12, 0.012, i % 2 ? "#f3d489" : acc2, [-W * 0.48 + i * 0.2, 0.25, 0.42]); }); for (let i = 0, n = Math.max(2, Math.round(W / 0.55)); i < n; i++) m.box(0.44, 0.36, 0.15, i % 2 ? acc2 : "#f3d489", [-W / 2 + ((i + 0.5) * W) / n, 0.58, -0.32], { rot: [-0.22, 0, (m.r(i) - 0.5) * 0.12], round: 0.48, gloss: 0.04 }).box(0.24, 0.18, 0.16, i % 2 ? "#f3d489" : acc, [-W / 2 + ((i + 0.5) * W) / n, 0.58, -0.315], { rot: [-0.22, 0, 0], round: 0.45, gloss: 0.04 }); return; }
    if (!soft) { m.box(W, 0.4, 0.5, wood, [0, 0.22, 0.02], { round: 0.03, gloss: 0.4 }).box(W + 0.04, 0.05, 0.56, pale, [0, 0.44, 0.03], { round: 0.3 }); for (let i = 0, n = Math.max(2, Math.round(W / 0.4)); i < n; i++) { const x = -W / 2 + ((i + 0.5) * W) / n; m.box(W / n - 0.05, 0.8, 0.045, wood, [x, 0.86, -0.22], { round: 0.06 }).box(W / n - 0.14, 0.62, 0.05, pale, [x, 0.86, -0.217], { round: 0.1 }).box(W / n - 0.09, 0.26, 0.02, pale, [x, 0.22, 0.275]); } m.box(W + 0.08, 0.09, 0.12, wood, [0, 1.29, -0.2], { round: 0.4 }); for (const s of [-1, 1]) m.box(0.07, 0.5, 0.5, wood, [s * W * 0.49, 0.66, 0.02], { round: 0.3 }); return; }
    for (const s of [-1, 1]) for (const z of [-0.28, 0.32]) modern ? m.rod([s * (W / 2 - 0.12), 0.18, z], [s * (W / 2 - 0.07), 0, z * 1.1], 0.022, wood) : m.ball([0.06, 0.05, 0.06], dark, [s * (W / 2 - 0.1), 0.05, z]);
    m.box(W, 0.26, 0.78, c, [0, 0.25, 0.02], { round: 0.24, gloss: 0.06 }).box(W, 0.6, 0.24, c, [0, 0.62, -0.28], { round: 0.42, gloss: 0.06, rot: [-0.1, 0, 0] }); for (const s of [-1, 1]) m.box(0.2, 0.36, 0.76, C(c).multiplyScalar(0.92), [s * (W / 2 - 0.08), 0.48, 0.02], { round: 0.46, gloss: 0.06 }).drum(0.1, 0.77, C(c).multiplyScalar(1.04), [s * (W / 2 - 0.08), 0.62, 0.02], { rot: [Math.PI / 2, 0, 0], gloss: 0.06 }); const n = Math.max(1, Math.round((W - 0.4) / 0.62)); for (let i = 0; i < n; i++) { const x = -(W - 0.4) / 2 + ((i + 0.5) * (W - 0.4)) / n; m.box((W - 0.4) / n - 0.02, 0.15, 0.6, C(c).multiplyScalar(1.08), [x, 0.43, 0.07], { round: 0.46, gloss: 0.05 }).box((W - 0.4) / n - 0.03, 0.42, 0.13, C(c).multiplyScalar(1.05), [x, 0.72, -0.17], { round: 0.46, gloss: 0.05, rot: [-0.14, 0, 0] }); } m.box(0.3, 0.28, 0.12, acc2, [-W * 0.28, 0.63, 0.0], { rot: [-0.34, 0.2, 0.14], round: 0.48, gloss: 0.04 }); return;
  }
  if (q.kind === "pew") { if (style === "chairs" || style === "seat") { for (let i = 0; i < Math.max(1, Math.round(w)); i++) chair(m, -w / 2 + 0.5 + i, 0, Math.PI, wood, style === "seat" ? "#b5322c" : undefined); return; } if (/desk|classroom/.test(style)) { const low = style === "lowdesk"; for (let i = 0; i < Math.max(1, Math.round(w)); i++) { const x = -w / 2 + 0.5 + i, y = low ? 0.32 : 0.62; m.box(0.8, 0.05, 0.36, pale, [x, y, -0.18], { rot: [0.12, 0, 0], gloss: 0.45 }); for (const s of [-1, 1]) m.box(0.05, y, 0.3, low ? dark : S.iron, [x + s * 0.34, y / 2, -0.18]); if (!low) m.box(0.7, 0.05, 0.26, pale, [x, 0.4, 0.26]).rod([x - 0.3, 0, 0.26], [x - 0.3, 0.4, 0.26], 0.025, S.iron).rod([x + 0.3, 0, 0.26], [x + 0.3, 0.4, 0.26], 0.025, S.iron); m.box(0.2, 0.025, 0.15, "#f6f0de", [x - 0.1, y + 0.04, -0.17], { rot: [0.12, 0.1, 0] }).drum(0.03, 0.05, S.soot, [x + 0.26, y + 0.03, -0.24]); } return; } m.box(W, 0.06, 0.42, wood, [0, 0.42, 0.04], { round: 0.3, gloss: 0.5 }).box(W, 0.5, 0.05, wood, [0, 0.68, 0.24], { rot: [0.1, 0, 0], gloss: 0.45 }).box(W, 0.06, 0.12, pale, [0, 0.95, 0.27], { round: 0.4 }); for (const s of [-1, 1]) m.box(0.08, 0.9, 0.52, dark, [s * (W / 2 - 0.02), 0.45, 0.05], { round: 0.14 }).ball(0.07, pale, [s * (W / 2 - 0.02), 0.98, 0.26]); return; }
  if (q.kind === "ledge" && style === "marble") { m.box(W, 0.4, 0.5, "#dcd6ca", [0, 0.2, 0], { round: 0.05, top: "#f6f2ea", gloss: 0.6 }); return; }
  if (q.kind === "ledge") { m.box(W, 0.36, 0.66, C(wood).lerp(C("#d8c2a0"), 0.6), [0, 0.18, 0], { round: 0.08 }).weave(() => { m.box(W * 0.96, 0.08, 0.6, acc, [0, 0.4, 0], { round: 0.45, gloss: 0.03 }); for (let i = 0; i < Math.round(W * 3); i++) m.box(0.08, 0.085, 0.605, i % 2 ? "#f3d489" : acc2, [-W * 0.46 + i * 0.33, 0.4, 0], { round: 0.4, gloss: 0.03 }); }); return; }
  m.boards(W, 0.36, 2, wood, 0.43, { along: true, thick: 0.07 }); for (const s of [-1, 1]) m.box(0.08, 0.4, 0.3, dark, [s * W * 0.38, 0.2, 0], { round: 0.14 }); m.box(W * 0.76, 0.07, 0.05, dark, [0, 0.18, 0]);
};
const tables: Build = (m, k) => {
  const { q, w, d, style, item, wood, dark, pale, acc, acc2, fine } = k, W = w * 0.94, D = d * 0.9, low = q.kind === "lowtable" || style === "low", y = low ? 0.33 : 0.73;
  if (/lute|guitar|piano|globe|birdcage|fishtank|terrarium|samovar|easel|fan|dog|herb/.test(item)) return quirk(m, k);
  if (style === "round" || (!style && w <= 1.2 && d <= 1.2 && !low && q.kind === "table")) { const r = Math.min(W, D) * 0.5; m.lathe([[0.26, 0], [0.24, 0.05], [0.08, 0.1], [0.07, 0.3], [0.11, 0.42], [0.07, 0.56], [0.13, y - 0.03]], dark, [0, 0, 0], 1, 0.4).lathe([[r, 0], [r + 0.02, 0.03], [r, 0.06], [0, 0.06]], wood, [0, y - 0.05, 0], 1, 0.5, pale, 30).weave(() => m.lathe([[r * 1.03, -0.16], [r * 1.02, -0.02], [r * 0.99, 0.025], [0, 0.025]], fine ? "#fbf5e6" : acc, [0, y, 0], 1, 0.03, undefined, 26).lathe([[r * 0.62, 0], [0, 0]], acc2, [0, y + 0.03, 0], 1, 0.03)); }
  else { top(m, W, D, y, pale, low ? undefined : wood); four(W * 0.88, D * 0.8, (x, z) => (low ? m.box(0.09, y - 0.05, 0.09, dark, [x, (y - 0.05) / 2, z], { round: 0.2 }) : style === "trestle" || style === "plain" ? m.rod([x, y - 0.08, z * 0.5], [x, 0, z], 0.04, dark) : leg(m, y - 0.08, dark, [x, 0, z]))); if (style === "trestle") for (const s of [-1, 1]) m.box(0.07, 0.07, D * 0.8, dark, [s * W * 0.44, 0.22, 0]); if (q.kind === "table" && !low) runner(m, W * 0.36, D + 0.06, 0.27, [0, y + 0.04, D / 2 + 0.035], acc, "#f3d489"); }
  const Y = y + 0.05;
  if (q.kind === "desk") { m.box(0.3, 0.03, 0.22, "#f6f0de", [-W * 0.16, Y, 0.06], { rot: [0, 0.1, 0] }).box(0.28, 0.034, 0.2, "#fffaf0", [-W * 0.12, Y + 0.02, 0.05], { rot: [0, -0.08, 0] }); for (let i = 0; i < 5; i++) m.box(0.2, 0.006, 0.012, S.soot, [-W * 0.12, Y + 0.04, -0.01 + i * 0.03], { rot: [0, -0.08, 0] }); m.drum(0.045, 0.06, "#2b2a34", [W * 0.14, Y - 0.01, -0.08], { gloss: 0.8 }).rod([W * 0.14, Y + 0.03, -0.08], [W * 0.2, Y + 0.24, -0.12], 0.008, "#f6f2e6").ball([0.02, 0.07, 0.01], "#ffffff", [W * 0.2, Y + 0.22, -0.12]); wares(m, W * 0.24, W * 0.46, Y - 0.01, -0.06, q.seed, 0.26, "books"); candle(m, [-W * 0.4, Y, -0.1], 0.18); m.lathe([[0.07, 0], [0.08, 0.02], [0.03, 0.03]], S.brass, [-W * 0.4, Y - 0.01, -0.1], 1, 0.9); if (W > 1.1) for (const s of [-1, 1]) m.box(W * 0.22, 0.5, D * 0.8, wood, [s * W * 0.36, 0.38, 0], { round: 0.04 }).box(W * 0.18, 0.13, 0.03, pale, [s * W * 0.36, 0.52, D * 0.41]).box(W * 0.18, 0.2, 0.03, pale, [s * W * 0.36, 0.3, D * 0.41]).ball(0.022, S.brass, [s * W * 0.36, 0.52, D * 0.43], 0.9).ball(0.022, S.brass, [s * W * 0.36, 0.32, D * 0.43], 0.9); return; }
  if (q.kind === "fixture") {
    const stock = shopFixture(k.p.styles, item);
    wares(m, -W * 0.43, -0.04, Y, -0.07, q.seed, 0.35, stock);
    m.box(W * 0.4, 0.052, D * 0.66, stock === "leather" ? "#854830" : pale, [W * 0.21, Y + 0.025, 0], { round: 0.3 });
    if (stock === "tools" || stock === "timber") {
      m.rod([0.17, Y + 0.09, 0.15], [0.62, Y + 0.115, -0.08], 0.033, dark)
        .box(0.106, 0.111, 0.27, stock === "tools" ? S.iron : wood, [0.6, Y + 0.11, -0.067], { rot: [0, 0.48, 0] });
    } else if (stock === "meat") {
      m.box(0.23, 0.018, 0.126, S.steel, [0.36, Y + 0.061, 0.04], { gloss: 0.76 }).rod([0.47, Y + 0.074, 0.09], [0.65, Y + 0.074, 0.09], 0.024, wood);
    } else m.jar(0.146, S.stone, [0.42, Y + 0.054, 0], "bowl").rod([0.42, Y + 0.086, 0], [0.61, Y + 0.29, 0.08], 0.03, S.oak);
    return;
  }
  if ((q.kind === "table" || low) && q.seed % 3 === 1) {
    m.jar(0.144, pick(POTS, q.seed), [-0.17, Y, -0.056], "jug", 0.68);
    for (const side of [-1, 1]) {
      const cx = side * W * 0.22;
      m.jar(0.094, S.cloth, [cx, Y, 0.162], "bowl", 0.84).drum(0.063, 0.007, "#82452c", [cx, Y + 0.046, 0.162], { gloss: 0.96 });
    }
    if (W > 1.1) wares(m, 0.24, 0.63, Y, -0.11, q.seed, 0.14, "cloth");
    return;
  }
  // Laid for a meal: a loaf, a jug, bowls at each place and a dish of fruit.
  const n = Math.max(1, Math.round(W / 0.62)); for (let i = 0; i < n; i++) for (const s of D > 0.6 ? [-1, 1] : [1]) { const x = -W / 2 + ((i + 0.5) * W) / n; if (style === "round" && i) break; m.drum(0.12, 0.014, fine ? "#f8f4ea" : S.oak, [x, Y - 0.008, s * D * 0.27], { gloss: 0.8 }).jar(0.075, pick(POTS, q.seed + i), [x, Y + 0.004, s * D * 0.27], "bowl", 0.8).ball([0.055, 0.02, 0.055], "#d99a4c", [x, Y + 0.045, s * D * 0.27], 0.3).drum(0.035, 0.09, S.brass, [x + 0.17, Y - 0.008, s * D * 0.22], { gloss: 0.8, taper: 1.15 }); }
  m.lathe([[0, 0], [0.07, 0], [0.09, 0.05], [0.19, 0.1], [0.17, 0.1], [0.05, 0.06]], pick(POTS, q.seed + 2), [W * 0.02, Y, 0], 1, 0.7).heap([W * 0.02, Y + 0.06, 0], 0.11, 0.05, 7, FRUIT, 0.75); if (W > 1.1) m.loaf([-W * 0.27, Y, 0], 1.2).jar(0.1, pick(POTS, q.seed + 5), [W * 0.3, Y, 0], "jug", 0.75);
};
function quirk(m: Piece, { q, item, wood, dark, pale }: Ctx) {
  if (/lute|guitar/.test(item)) { m.rod([-0.2, 0, 0.2], [0, 0.5, -0.06], 0.02, dark).rod([0.2, 0, 0.2], [0, 0.5, -0.06], 0.02, dark).ball([0.2, 0.24, 0.09], "#c77b35", [0, 0.38, 0.06], 0.85, [-0.2, 0, 0]).ball([0.14, 0.15, 0.085], "#c77b35", [0, 0.62, 0], 0.85, [-0.2, 0, 0]).ball([0.055, 0.055, 0.02], S.soot, [0, 0.5, 0.115], 0).box(0.055, 0.6, 0.035, dark, [0, 0.98, -0.07], { rot: [-0.2, 0, 0] }).box(0.09, 0.14, 0.04, dark, [0, 1.32, -0.14], { rot: [-0.3, 0, 0] }); for (const s of [-1, 0, 1]) m.rod([s * 0.014, 0.3, 0.15], [s * 0.014, 1.28, -0.1], 0.003, "#f6f2e6"); return; }
  if (/piano/.test(item)) { m.box(1.5, 1.05, 0.44, dark, [0, 0.55, -0.12], { round: 0.03, gloss: 0.9 }).box(1.56, 0.06, 0.52, dark, [0, 1.1, -0.1], { gloss: 0.9 }).box(1.44, 0.1, 0.3, dark, [0, 0.64, 0.2], { gloss: 0.9 }).box(1.34, 0.03, 0.18, "#fffaf0", [0, 0.7, 0.22], { gloss: 0.8, round: 0.02 }); for (let i = 0; i < 20; i++) if (![2, 6].includes(i % 7)) m.box(0.032, 0.03, 0.1, "#1b1a20", [-0.62 + i * 0.066, 0.72, 0.18], { gloss: 0.9 }); for (const s of [-1, 1]) leg(m, 0.6, dark, [s * 0.64, 0, 0.3]), candle(m, [s * 0.5, 1.13, -0.08], 0.16); m.box(0.4, 0.28, 0.02, "#f6f0de", [0, 0.9, 0.12], { rot: [-0.2, 0, 0] }).lathe([[0.2, 0], [0.2, 0.05], [0.05, 0.08], [0.05, 0.36], [0.2, 0.4], [0.2, 0.46], [0, 0.46]], "#6b2f2a", [0, 0, 0.72], 1, 0.4); return; }
  if (/globe/.test(item)) { m.lathe([[0.2, 0], [0.18, 0.05], [0.05, 0.1], [0.05, 0.5]], dark, [0, 0, 0], 1, 0.5).ball(0.27, "#4f9fc4", [0, 0.82, 0], 0.7).ring(0.31, 0.06, S.brass, [0, 0.82, 0], [0, 0, 0.4], 0.95); for (let i = 0; i < 7; i++) m.ball([0.1, 0.09, 0.05], i % 2 ? "#8fbf5a" : "#d9b86a", [Math.sin(i * 1.7) * 0.2, 0.82 + Math.cos(i * 2.3) * 0.13, Math.abs(Math.cos(i * 1.7)) * 0.2 + 0.03], 0.4); return; }
  if (/birdcage/.test(item)) { m.lathe([[0.2, 0], [0.04, 0.06], [0.04, 0.8]], dark).drum(0.22, 0.05, S.brass, [0, 0.8, 0], { gloss: 0.9 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; m.rod([Math.cos(a) * 0.2, 0.84, Math.sin(a) * 0.2], [Math.cos(a) * 0.2, 1.24, Math.sin(a) * 0.2], 0.008, S.brass, 0.9).rod([Math.cos(a) * 0.2, 1.24, Math.sin(a) * 0.2], [0, 1.44, 0], 0.008, S.brass, 0.9); } m.ring(0.05, 0.2, S.brass, [0, 1.49, 0], [0, 0, 0], 0.9).ball([0.06, 0.07, 0.09], "#f3c12e", [0, 1.02, 0], 0.2).ball(0.045, "#f3c12e", [0, 1.1, 0.05], 0.2).cone(0.015, 0.04, "#e8622c", [0, 1.1, 0.1], { rot: [Math.PI / 2, 0, 0] }).rod([-0.18, 0.94, 0], [0.18, 0.94, 0], 0.012, S.oak); return; }
  if (/fishtank|terrarium/.test(item)) { m.box(0.9, 0.5, 0.42, dark, [0, 0.25, 0]).box(0.84, 0.06, 0.38, "#d9c08a", [0, 0.54, 0]); if (/fish/.test(item)) { m.pane(0.84, 0.42, [0, 0.76, 0], 0.36); for (let i = 0; i < 4; i++) m.ball([0.06, 0.035, 0.02], pick(["#f2742c", "#f3c12e", "#e8433a"], i), [-0.28 + i * 0.19, 0.68 + (i % 2) * 0.14, 0.2], 0.9); } m.bush([-0.24, 0.64, 0], [0.12, 0.12, 0.1], "#1d6b34", "#7cc850", 24).box(0.88, 0.05, 0.42, S.iron, [0, 1.0, 0]); return; }
  if (/samovar/.test(item)) { m.box(0.6, 0.6, 0.5, wood, [0, 0.3, 0]).box(0.66, 0.05, 0.56, pale, [0, 0.62, 0]).lathe([[0.13, 0], [0.15, 0.04], [0.08, 0.1], [0.17, 0.2], [0.19, 0.42], [0.12, 0.52], [0.13, 0.55], [0.06, 0.58], [0.06, 0.66], [0, 0.68]], S.brass, [0, 0.64, 0], 1, 1).rod([0, 0.84, 0.18], [0, 0.82, 0.28], 0.018, S.brass, 1).jar(0.08, "#f6f2e6", [0, 1.32, 0], "jug", 0.9); for (const s of [-1, 1]) m.ring(0.06, 0.24, S.brass, [s * 0.2, 1.0, 0], [0, 0, 0], 1); return; }
  if (/easel/.test(item)) { for (const s of [-1, 1]) m.rod([s * 0.3, 0, 0.12], [s * 0.05, 1.5, -0.1], 0.024, wood); m.rod([0, 0, -0.42], [0, 1.4, -0.1], 0.024, wood).box(0.6, 0.05, 0.08, wood, [0, 0.6, 0.06]); picture(m, 0.56, 0.44, 0.92, q.seed, pale); for (const g of m.out.slice(-7)) g.rotateX(-0.14).translate(0, 0.02, 0.18); return; }
  if (/fan/.test(item)) { m.lathe([[0.18, 0], [0.16, 0.04], [0.03, 0.08], [0.03, 0.9]], S.iron, [0, 0, 0], 1, 0.6).ring(0.24, 0.04, S.steel, [0, 1.12, 0.06], [0, 0, 0], 0.9).ball(0.05, S.brass, [0, 1.12, 0.07], 0.9); for (let i = 0; i < 4; i++) m.box(0.09, 0.2, 0.012, S.brass, [Math.cos(i * 1.571) * 0.12, 1.12 + Math.sin(i * 1.571) * 0.12, 0.05], { rot: [0.3, 0, i * 1.571 + 1.57], round: 0.4, gloss: 0.9 }); return; }
  if (/dog/.test(item)) { m.weave(() => m.ball([0.42, 0.06, 0.3], "#b5563c", [0, 0.05, 0], 0.03)).ball([0.28, 0.14, 0.18], "#c98a4c", [0, 0.17, 0], 0.12).ball([0.12, 0.11, 0.11], "#d9a062", [0.27, 0.2, 0.1], 0.12).ball([0.07, 0.05, 0.05], "#d9a062", [0.37, 0.17, 0.13], 0.12).ball(0.022, S.soot, [0.43, 0.18, 0.14], 0.8).ball([0.04, 0.09, 0.05], "#8a5a30", [0.24, 0.2, 0.2], 0.1).rod([-0.26, 0.14, 0.02], [-0.16, 0.08, 0.2], 0.03, "#c98a4c", 0.1); return; }
  for (let i = 0; i < 5; i++) m.rod([-0.5 + i * 0.25, 1.7, 0.06], [-0.5 + i * 0.25, 1.4, 0.08], 0.01, S.rope).bush([-0.5 + i * 0.25, 1.32, 0.08], [0.08, 0.14, 0.07], "#4a6a34", "#9aae5a", 16); m.rod([-0.6, 1.72, 0.06], [0.6, 1.72, 0.06], 0.025, wood); m.wall = true;
}
const counters: Build = (m, { q, p, w, d, style, wood, dark, pale, acc, fine }) => {
  const W = w * 0.98, D = Math.min(0.72, d * 0.72), glass = style === "glazed" || style === "showcase", tile = style === "deco" || q.kind === "bar" && fine > 1;
  const low = style === "platform" || style === "ground", Y = style === "ground" ? 0.046 : low ? 0.39 : 0.955, stock = shopFixture(p.styles);
  if (low) {
    if (style === "platform") {
      m.box(W - 0.03, Y - 0.09, D - 0.05, dark, [0, (Y - 0.09) / 2, 0], { round: 0.12 })
        .box(W + 0.03, 0.064, D + 0.04, wood, [0, Y - 0.071, 0], { round: 0.21, top: pale });
      const n = Math.max(2, Math.round(W / 0.68));
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5 - n / 2) * W / n;
        m.box(W / n - 0.04, 0.205, 0.052, wood, [x, 0.171, D / 2 - 0.014], { top: C(wood).lerp(pale, 0.23) })
          .box(0.096, 0.086, 0.022, S.iron, [x, 0.176, D / 2 + 0.015])
          .drum(0.032, 0.043, S.brass, [x, 0.178, D / 2 + 0.037], { rot: [Math.PI / 2, 0, 0], sides: 9, gloss: 0.84 });
      }
    }
    const mat = style === "ground" ? C(S.straw) : stock === "cloth" ? C("#ae874f") : acc;
    m.weave(() => {
      m.box(W, 0.036, D, mat, [0, Y - 0.02, 0], { gloss: 0.05 });
      m.out.push(sheet(6, 3, (u, v, o) => o.set(W * (u - 0.5), Y, D * (v - 0.5)), mat,
        { gloss: 0.078, weave: { kind: "stripes", u: 1, v: 10, ink: mat.clone().lerp(C("#ebd399"), 0.43) } }));
      for (const z of [-1, 1]) m.box(W, 0.012, 0.041, dark, [0, Y, z * (D / 2 - 0.023)], { gloss: 0.03 });
    });
  } else if (style === "taberna") {
    m.box(W, Y - 0.08, D, "#963c2b", [0, (Y - 0.08) / 2, 0]).box(W + 0.06, 0.08, D + 0.06, S.marble, [0, Y - 0.04, 0]);
    for (let i = 0; i < w; i++) {
      const x = ((i + 0.5) / w - 0.5) * W;
      m.ring(0.205, 0.16, S.clay, [x, Y + 0.02, 0]).drum(0.19, 0.01, S.soot, [x, Y, 0], { gloss: 0.05 });
      m.box(0.68, 0.53, 0.014, S.ochre, [x, 0.46, D / 2]).box(0.63, 0.48, 0.015, "#b24330", [x, 0.46, D / 2 + 0.004]);
    }
    return;
  } else {
    m.box(W, 0.88, D, wood, [0, 0.45, 0], { round: 0.02, gloss: 0.4 })
      .box(W + 0.02, 0.09, D + 0.05, dark, [0, 0.05, 0], { round: 0.1 })
      .box(W + 0.12, 0.052, D + 0.15, dark, [0, 0.862, 0], { round: 0.32 });
    m.boards(W + 0.1, D + 0.14, 3, q.kind === "bar" ? dark : pale, 0.92, { thick: 0.07, along: true });
    const n = Math.max(2, Math.round(W / 0.74));
    if (!glass) for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * W;
      m.box(W / n - 0.07, 0.62, 0.04, tile ? "#e9e2d2" : C(wood).lerp(pale, 0.52), [x, 0.47, D / 2], { round: 0.25 })
        .box(W / n - 0.16, 0.52, 0.04, tile ? acc : dark, [x, 0.47, D / 2 + 0.012], { round: 0.2, top: wood });
      if (W / n > 0.54) m.box(0.182, 0.182, 0.036, tile ? pale : wood, [x, 0.47, D / 2 + 0.039], { rot: [0, 0, Math.PI / 4], round: 0.3 })
        .drum(0.036, 0.018, fine ? S.brass : pale, [x, 0.47, D / 2 + 0.062], { rot: [Math.PI / 2, 0, 0], gloss: 0.87, sides: 8 });
    }
    if (glass) { m.box(W * 0.96, 0.5, 0.03, C(dark).multiplyScalar(0.6), [0, 0.56, D / 2 - 0.03], { gloss: 0 }); wares(m, -W * 0.46, W * 0.46, 0.34, D / 2 - 0.02, q.seed, 0.3, stock); wares(m, -W * 0.46, W * 0.46, 0.62, D / 2 - 0.02, q.seed + 4, 0.24, stock); m.box(W * 0.96, 0.025, 0.2, S.brass, [0, 0.61, D / 2 - 0.04], { gloss: 0.9 }).pane(W * 0.96, 0.56, [0, 0.58, D / 2 + 0.05], 0.012); }
  }
  if (q.kind === "bar") { m.rod([-W / 2 + 0.1, 0.16, D / 2 + 0.16], [W / 2 - 0.1, 0.16, D / 2 + 0.16], 0.026, S.brass, 0.95); wares(m, -W * 0.44, -W * 0.1, Y, -0.06, q.seed, 0.3, "bottles"); if (/tabula|cards|domino|chohan/.test(style)) { m.box(0.44, 0.03, 0.34, "#3f7a52", [W * 0.12, Y + 0.01, 0.02]); for (let i = 0; i < 8; i++) m.box(0.05, 0.012, 0.075, i % 3 ? "#fffaf0" : "#c8362c", [W * 0.12 - 0.14 + (i % 4) * 0.09, Y + 0.032, -0.05 + Math.floor(i / 4) * 0.13], { rot: [0, i, 0] }); } else for (let i = 0; i < 3; i++) m.drum(0.045, 0.1, /tea|chai|sake/.test(style) ? "#f1ead8" : S.steel, [W * 0.06 + i * 0.14, Y - 0.01, 0.08 - (i % 2) * 0.1], { gloss: 0.8, taper: 1.12 }); m.barrel(0.15, 0.3, wood, [W * 0.38, Y, -0.04]).rod([W * 0.38, Y + 0.08, 0.1], [W * 0.38, Y + 0.06, 0.2], 0.018, S.brass, 0.9); return; }
  if (p.styles?.stock === "bread") {
    const x = -W * 0.235, board = Math.min(1.17, W * 0.39);
    m.box(board, 0.047, 0.57, S.pale, [x, Y + 0.023, 0], { round: 0.35, gloss: 0.13, top: "#e8ba77" });
    m.ball([0.28, 0.009, 0.15], "#ebd7ac", [x, Y + 0.049, 0.04], 0.03, [0, 0.25, 0]);
    for (let i = 0; i < 7; i++) m.drum(0.019 + m.r(i + 10) * 0.025, 0.006, S.cloth, [x + board * (m.r(i) - 0.5) * 0.87, Y + 0.046, m.r(i + 7) * 0.21], { sides: 6 });
    if (W >= 3.5) m.jar(0.157, S.clay, [-W * 0.443, Y, -0.124], "jug", 0.71);
    for (let k = 0; k < 3; k++) m.ball([0.09, 0.063, 0.079], "#f4e4bd", [x + (k - 1) * 0.176, Y + 0.099, k % 2 ? -0.02 : 0.1], 0.04);
    m.rod([x - 0.28, Y + 0.09, -0.12], [x + 0.28, Y + 0.09, -0.21], 0.021, dark)
      .rod([x - 0.18, Y + 0.09, -0.136], [x + 0.18, Y + 0.09, -0.194], 0.047, wood);
    if (W > 2.1) m.jar(0.19, "#99512f", [0.02, Y, -0.1], "bowl").ball([0.154, 0.067, 0.154], S.cloth, [0.02, Y + 0.1, -0.1], 0.03)
      .rod([0.02, Y + 0.12, -0.1], [0.167, Y + 0.32, -0.22], 0.014, wood, 0.25, 1.4);
    runner(m, W * 0.34, D + 0.04, low ? 0 : 0.32, [W * 0.258, Y, D / 2 + (low ? 0 : 0.077)], S.cloth, "#ae4c39");
    if (W > 2.5) wares(m, 0.28, W * 0.46, Y + 0.01, -0.167, q.seed + 13, 0.36, stock);
    wares(m, 0.22, W * 0.46, Y + 0.01, W > 2.5 ? 0.182 : 0, q.seed, 0.28, stock);
    return;
  }
  if (stock === "cloth" || stock === "leather") {
    const c = stock === "cloth" ? p.vatDyes?.length ? vatDye(p, q.seed)[3] : pick(CLOTH, q.seed) : "#a86238";
    const z = D / 2 + (low ? 0.018 : 0.077), width = Math.min(W * 0.31, 0.917);
    runner(m, width, D, style === "ground" ? 0 : Math.min(Y * 0.84, 0.5), [0, Y, z], c, "#ead8a9");
    bolt(m, [0, Y + 0.12, -0.17], 0.112, width, c, q.seed, true);
    if (W > 2.6) for (let i = 0; i < 3; i++) {
      const cx = -width / 2 - 0.083 - i * 0.158, tint = pick(CLOTH, q.seed + i + 2);
      m.drum(0.076, 0.222, pale, [cx, Y, -0.045], { sides: 12 })
        .drum(0.081, 0.16, tint, [cx, Y + 0.031, -0.045], { gloss: 0.08 })
        .drum(0.03, 0.028, dark, [cx, Y + 0.222, -0.045]);
    }
  } else m.box(0.2, 0.03, 0.15, "#f6f0de", [-W * 0.08, Y + 0.012, 0.1], { rot: [0, 0.3, 0] });
  m.box(0.26, 0.05, 0.2, S.oak, [-W * 0.32, Y + 0.01, 0.06]).rod([-W * 0.32, Y, 0.06], [-W * 0.32, Y + 0.34, 0.06], 0.014, S.brass, 0.9).box(0.34, 0.018, 0.018, S.brass, [-W * 0.32, Y + 0.34, 0.06], { gloss: 0.9 }); for (const s of [-1, 1]) m.jar(0.075, S.brass, [-W * 0.32 + s * 0.16, Y + 0.12, 0.06], "bowl", 0.9).rod([-W * 0.32 + s * 0.16, Y + 0.34, 0.06], [-W * 0.32 + s * 0.16, Y + 0.17, 0.06], 0.004, S.brass);
  wares(m, W > 2.6 ? 0.51 : 0.31, W * 0.46, Y, -0.04, q.seed + 3, 0.37, stock);
};
const windowed: Build = (m, { q, p, wood, dark, pale, acc, fine }) => {
  m.wall = true; const s = p.windowStyle, w = s === "shoji" ? 1.26 : Math.max(0.74, Math.min(q.w * 0.8, 1.5)), y = 1.46, h = 1.04, frame = s === "shoji" ? dark : fine ? C("#f4ecd8") : wood;
  m.pane(w, h, [0, y, 0.0], 0.12); m.light = new THREE.Vector3(0, 1.4, 0.8); for (const x of [-1, 1]) m.box(0.09, h + 0.2, 0.16, frame, [x * (w / 2 + 0.03), y, 0.02], { round: 0.18, gloss: 0.4 }); m.box(w + 0.24, 0.1, 0.17, frame, [0, y + h / 2 + 0.04, 0.02], { round: 0.2, gloss: 0.4 }).box(w + 0.3, 0.075, 0.28, pale, [0, y - h / 2 - 0.04, 0.07], { round: 0.35, gloss: 0.45 });
  if (s === "lattice") for (const t of [-1, 1]) for (let i = -9; i <= 9; i++) {
    // Each lath runs at a slant from one edge of the opening to another.
    const x0 = (i / 9) * (w + h) * 0.5, lo = Math.max(-h / 2, (-w / 2 - x0) * t < (w / 2 - x0) * t ? (-w / 2 - x0) * t : (w / 2 - x0) * t), hi = Math.min(h / 2, Math.max((-w / 2 - x0) * t, (w / 2 - x0) * t));
    if (hi - lo > 0.06) m.rod([x0 + lo * t, y + lo, 0.07], [x0 + hi * t, y + hi, 0.07], 0.014, dark);
  }
  else if (s === "shoji") {
    for (let i = 1; i < 4; i++) m.box(i === 2 ? 0.042 : 0.018, h, 0.14, dark, [w * (i / 4 - 0.5), y, 0.025]);
    for (let i = 1; i < 6; i++) m.box(w, 0.018, 0.14, wood, [0, y + h * (i / 6 - 0.5), 0.022]);
    for (const sign of [-1, 1]) m.box(w + 0.42, 0.055, 0.26, dark, [0, y + sign * (h / 2 + 0.1), 0.057], { top: wood, gloss: 0.38 });
    for (const x of [-0.48, 0.48]) m.box(0.096, 0.15, 0.19, dark, [x, y - h / 2 - 0.17, 0.06], { rot: [0.28, 0, 0] });
  }
  else { m.box(0.045, h, 0.14, frame, [0, y, 0.01]).box(w, 0.045, 0.14, frame, [0, y + h * 0.12, 0.01]); if (s === "stained") for (let i = 0; i < 12; i++) m.box(w / 4 - 0.04, h / 3 - 0.04, 0.125, pick(["#d8473a", "#3f7fc4", "#f0b63a", "#4f9f5a", "#8a4fb0"], i * 3 + q.seed), [-w / 2 + ((i % 4) + 0.5) * (w / 4), y - h / 2 + (Math.floor(i / 4) + 0.5) * (h / 3), 0.012], { round: 0.1, gloss: 1 }); }
  if (s === "glazed") curtains(m, w + 0.1, y - h / 2 - 0.02, y + h / 2 + 0.12, acc); if (s === "shutter") for (const x of [-1, 1]) { m.box(w * 0.46, h, 0.05, acc, [x * (w * 0.76), y, 0.05], { round: 0.06, rot: [0, x * 0.14, 0] }); for (let i = 0; i < 6; i++) m.box(w * 0.36, 0.05, 0.06, C(acc).multiplyScalar(1.15), [x * (w * 0.76), y - h * 0.38 + i * h * 0.152, 0.06], { rot: [0.3, x * 0.14, 0] }); }
  if (s === "shutter") {
    const a = m.out.length;
    for (let i = 0; i < 6; i++) m.box(w / 6 - 0.006, h, 0.055, i % 2 ? wood : C(wood).multiplyScalar(0.85), [w * (i - 2.5) / 6, y, 0.082], { round: 0.09 });
    for (const sign of [-1, 1]) m.box(w, 0.07, 0.055, dark, [0, y + sign * 0.28, 0.12]);
    m.shutters = m.out.splice(a);
  }
  if (s !== "shoji" && q.seed % 3) { const x = (hash(q.seed, 2, 2) - 0.5) * w * 0.5; m.lathe([[0, 0], [0.06, 0], [0.085, 0.11], [0.095, 0.13], [0.07, 0.13]], S.clay, [x, y - h / 2, 0.13]).bush([x, y - h / 2 + 0.2, 0.13], [0.11, 0.1, 0.09], "#1d6b34", "#7cc850", 22).flowers([x, y - h / 2 + 0.2, 0.13], 0.1, 5, [pick(["#ff7fa8", "#ff5a4f", "#ffd84a"], q.seed)]); }
};
const altar: Build = (m, k) => CENTRES.find(([q]) => q.test(k.style || "dais-plain"))![1](m, { ...k, W: Math.max(1.2, k.w * 0.92) });
const fixture: Build = (m, k) => {
  const style = shopFixture(k.p.styles, k.q.item);
  if (style === "tannur") return tannur(m);
  if (style !== "oven") return tables(m, k);
  oven(m, true, "bakehouse");
  m.rod([0.66, 0, 0.47], [0.85, 1, 0.31], 0.032, k.wood)
    .box(0.23, 0.34, 0.055, k.pale, [0.87, 1.1, 0.29], { rot: [-0.14, -0.3, -0.18], round: 0.3 });
};
/** What each kind of piece is. */
export const FURNITURE: Record<Kind, Build> = {
  window: windowed, shelf: shelves, stock: shelves, dresser: shelves, plates: shelves, bolts: shelves, scrolls: shelves, display: shelves, tankards: shelves, hearth: fireplace, range: fireplace, furnace: fireplace, stool: seats, bench: seats, pew: seats, settle: seats, ledge: seats, stall: seats, sofa: seats, divan: seats, armchair: seats, table: tables, lowtable: tables, desk: tables, fixture, slab: tables, offering: tables, counter: counters, shopcounter: counters, bar: counters, altar,
  door: (m, { p, wood, dark, pale, acc, q }) => { m.wall = true; const W = Math.max(1, Math.min(1.5, q.w * 0.96)); if (/curtain|flap/.test(p.door)) { m.box(W + 0.16, 2.0, 0.05, S.soot, [0, 1, 0.0], { gloss: 0, round: 0.02 }); curtains(m, W, 0.04, 1.96, acc, 0.12); return; } for (const s of [-1, 1]) m.box(0.13, 2.1, 0.18, dark, [s * (W / 2 + 0.03), 1.05, 0.02], { round: 0.14 }); m.box(W + 0.34, 0.15, 0.2, dark, [0, 2.12, 0.03], { round: 0.2 }).box(W + 0.24, 0.05, 0.3, pale, [0, 0.03, 0.1], { round: 0.3 }); if (p.door === "opening" || p.door === "none") { m.box(W - 0.06, 2.0, 0.03, S.soot, [0, 1, 0], { gloss: 0 }); return; } m.boards(W - 0.08, 0.05, Math.round(W / 0.2), wood, 1.02, { thick: 1.96, at: [0, 0.05] }); for (const y of [0.4, 1.6]) m.box(W - 0.14, 0.09, 0.03, S.iron, [0, y, 0.09], { round: 0.3, gloss: 0.6 }); for (let i = 0; i < 8; i++) m.ball(0.02, S.iron, [(i % 4 - 1.5) * W * 0.22, i < 4 ? 0.4 : 1.6, 0.11], 0.8); m.ring(0.065, 0.2, S.brass, [W * 0.32, 0.98, 0.12], [0, 0, 0], 0.95).ball(0.03, S.brass, [W * 0.32, 1.05, 0.11], 0.95); },
  bed: (m, { q, w, d, style, wood, dark, pale, acc, fine }) => { const W = w * 0.95, D = d * 0.96; if (style === "charpai") { four(W * 0.94, D * 0.94, (x, z) => leg(m, 0.44, pick(["#c8403a", "#2f6b4c"], q.seed), [x, 0, z], 0.06)); for (const s of [-1, 1]) m.rod([-W * 0.47, 0.38, s * D * 0.47], [W * 0.47, 0.38, s * D * 0.47], 0.04, wood).rod([s * W * 0.47, 0.38, -D * 0.47], [s * W * 0.47, 0.38, D * 0.47], 0.04, wood); m.weave(() => { for (let i = 0; i < 14; i++) m.box(W * 0.94, 0.02, (D * 0.94) / 15, i % 2 ? "#e2cd9c" : "#cdb27c", [0, 0.39 + (i % 2) * 0.008, -D * 0.44 + (i * D * 0.94) / 14.6], { gloss: 0.03 }); }); bedding(m, W * 0.86, D * 0.9, 0.36, acc, "#f3d489", q.on); return; } if (style === "clinical" || style === "linen") { for (const [z, h] of [[-1, 1.05], [1, 0.8]]) { for (const s of [-1, 1]) m.rod([s * W * 0.46, 0, z * D * 0.48], [s * W * 0.46, h, z * D * 0.48], 0.026, "#eef1f2", 0.9).ball(0.04, S.brass, [s * W * 0.46, h, z * D * 0.48], 0.95); m.rod([-W * 0.46, h - 0.06, z * D * 0.48], [W * 0.46, h - 0.06, z * D * 0.48], 0.022, "#eef1f2", 0.9); for (let i = 1; i < 6; i++) m.rod([-W * 0.46 + (i * W * 0.92) / 6, 0.4, z * D * 0.48], [-W * 0.46 + (i * W * 0.92) / 6, h - 0.06, z * D * 0.48], 0.013, "#eef1f2", 0.9); } bedding(m, W * 0.9, D * 0.94, 0.42, "#dfe9ee", "#ffffff", q.on, 1); return; } four(W, D, (x, z) => { const h = z < 0 ? 1.02 : 0.68; m.box(0.11, h, 0.11, dark, [x * 0.96, h / 2, z * 0.97], { round: 0.2 }).ball(0.075, pale, [x * 0.96, h + 0.05, z * 0.97], 0.55); }); m.box(W * 0.9, 0.56, 0.07, wood, [0, 0.66, -D * 0.485], { round: 0.1, gloss: 0.45 }).box(W * 0.9, 0.1, 0.11, pale, [0, 0.97, -D * 0.485], { round: 0.4, gloss: 0.5 }).box(W * 0.9, 0.36, 0.07, wood, [0, 0.42, D * 0.485], { round: 0.1, gloss: 0.45 }).box(W * 0.9, 0.08, 0.1, pale, [0, 0.62, D * 0.485], { round: 0.4, gloss: 0.5 }); for (let i = 0, n = Math.max(2, Math.round(W / 0.4)); i < n; i++) m.box((W * 0.86) / n - 0.05, 0.38, 0.09, pale, [-W * 0.43 + ((i + 0.5) * W * 0.86) / n, 0.68, -D * 0.485], { round: 0.1 }); for (const s of [-1, 1]) m.box(0.07, 0.2, D * 0.94, wood, [s * W * 0.47, 0.3, 0], { round: 0.14, gloss: 0.4 }); bedding(m, W * 0.88, D * 0.92, 0.42, acc, fine ? C(acc).lerp(C("#fff2d6"), 0.5) : "#f3d489", q.on); },
  boxbed: (m, { q, w, d, wood, dark, pale, acc }) => { const W = w * 0.98, D = d * 0.94; m.box(W, 0.36, D, wood, [0, 0.2, 0], { round: 0.03 }); for (const s of [-1, 1]) m.box(0.09, 2.0, D, wood, [s * (W / 2 - 0.04), 1, 0], { round: 0.05 }); m.box(W, 2.0, 0.07, dark, [0, 1, -D / 2 + 0.03]).box(W + 0.1, 0.12, D + 0.1, pale, [0, 2.04, 0], { round: 0.25 }).box(W, 0.22, 0.07, wood, [0, 1.86, D / 2 - 0.02], { round: 0.1 }); for (let i = 0; i < 4; i++) m.box(W / 5, 0.24, 0.02, pale, [-W * 0.36 + (i * W * 0.72) / 3, 0.2, D / 2]); bedding(m, W * 0.86, D * 0.88, 0.42, acc, "#f3d489", q.on); const n = m.wool.length; curtains(m, W * 0.8, 0.44, 1.74, acc, 0); for (const g of m.wool.slice(n)) g.translate(0, 0, D / 2 - 0.05); },
  mat: (m, { q, w, d, style, acc }) => {
    const W = w * 0.92, D = d * 0.9;
    m.weave(() => {
      m.box(W, 0.04, D, "#cdb676", [0, 0.02, 0], { round: 0, gloss: 0.03 });
      m.out.push(sheet(1, 1, (u, v, out) => out.set((u - 0.5) * W, 0.043, (v - 0.5) * D), C("#dcc88e"),
        { gloss: 0.03, weave: { kind: "bars", u: Math.round(W / 0.14), v: 1, ink: C("#c2a76b") } }));
      for (const s of [-1, 1]) m.box(W + 0.03, 0.05, 0.05, acc, [0, 0.022, s * D * 0.49], { round: 0 });
    });
    if (style !== "bare") bedding(m, W * 0.84, D * 0.9, 0.08, acc, "#f3ead8", q.on, 1);
  },
  chest: (m, { style, wood, dark, acc }) => { const p = style === "painted", c = p ? acc : wood; m.box(0.92, 0.42, 0.58, c, [0, 0.27, 0], { round: 0.04, gloss: 0.45 }).box(0.98, 0.07, 0.64, dark, [0, 0.05, 0], { round: 0.2 }).box(0.96, 0.05, 0.62, dark, [0, 0.49, 0], { round: 0.2 }); for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI; m.box(0.92, 0.055, 0.155, C(c).multiplyScalar(0.96 + (i % 2) * 0.1), [0, 0.5 + Math.sin(a) * 0.19, Math.cos(a) * 0.27], { rot: [Math.PI / 2 - a, 0, 0], round: 0.25, gloss: 0.45 }); } for (const x of [-0.32, 0.32]) { m.box(0.075, 0.44, 0.61, S.brass, [x, 0.27, 0], { gloss: 0.9, round: 0.1 }); for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI; m.box(0.075, 0.03, 0.165, S.brass, [x, 0.5 + Math.sin(a) * 0.215, Math.cos(a) * 0.295], { rot: [Math.PI / 2 - a, 0, 0], gloss: 0.9 }); } } m.box(0.17, 0.2, 0.05, "#ffd45e", [0, 0.46, 0.31], { gloss: 0.95, round: 0.2 }).ball([0.025, 0.035, 0.02], S.soot, [0, 0.45, 0.34]); for (const s of [-1, 1]) m.ring(0.08, 0.2, S.iron, [s * 0.49, 0.3, 0], [0, Math.PI / 2, 0], 0.7); if (p) for (let i = 0; i < 3; i++) m.ball([0.05, 0.05, 0.015], "#ffe6a8", [(i - 1) * 0.16, 0.24, 0.295]).ball([0.02, 0.02, 0.02], "#c8403a", [(i - 1) * 0.16, 0.24, 0.3]); },
  stove: (m, { style, w, fine }) => { if (style === "pech") { m.box(w * 0.94, 1.0, 0.96, "#f3ecdc", [0, 0.5, 0], { round: 0.05 }).box(w * 0.7, 1.4, 0.7, "#f3ecdc", [w * 0.08, 1.4, -0.1], { round: 0.05 }).box(w, 0.09, 1.02, S.oak, [0, 1.02, 0]).box(0.5, 0.42, 0.06, S.soot, [0, 0.42, 0.47], { gloss: 0, round: 0.3 }).fire([0, 0.26, 0.4], 0.8); for (let i = 0; i < 8; i++) m.box(0.1, 0.1, 0.03, i % 2 ? "#2f62a4" : "#c8403a", [-w * 0.36 + i * w * 0.1, 0.84, 0.48], { rot: [0, 0, 0.785] }); return; } const c = fine > 1 ? "#3f6f5a" : "#3a3a46"; four(0.44, 0.4, (x, z) => m.rod([x, 0.2, z], [x * 1.15, 0, z * 1.15], 0.03, c)); m.lathe([[0.3, 0], [0.33, 0.06], [0.3, 0.12], [0.29, 0.58], [0.34, 0.64], [0.3, 0.7], [0.16, 0.78]], c, [0, 0.18, 0], 1, 0.6).box(0.28, 0.24, 0.05, C(c).multiplyScalar(1.3), [0, 0.5, 0.28], { round: 0.14, gloss: 0.6 }).glow(block(0.2, 0.14, 0.05, 0.2), [0, 0.5, 0.29]).drum(0.075, 1.5, c, [0, 0.9, -0.05], { gloss: 0.5 }).ring(0.085, 0.2, S.brass, [0, 1.3, -0.05], undefined, 0.9).jar(0.12, S.copper, [0.12, 0.9, 0.12], "jug", 0.9); m.box(0.8, 0.04, 0.8, "#a49b8f", [0, 0.02, 0], { round: 0.2 }); },
  firepit: (m, { style, w, d }) => { const r = Math.min(w, d) * 0.4; m.drum(r * 0.94, 0.05, "#5b4a40", [0, 0, 0], { gloss: 0.02 }); for (let i = 0, n = Math.round(r * 22); i < n; i++) { const a = (i / n) * Math.PI * 2; m.ball([0.13, 0.1, 0.11], i % 2 ? "#a49c90" : "#8a8378", [Math.cos(a) * r, 0.07, Math.sin(a) * r], 0.12, [0, i, 0]); } for (let i = 0; i < 6; i++) m.rod([Math.cos(i * 1.05) * r * 0.62, 0.05, Math.sin(i * 1.05) * r * 0.62], [Math.cos(i * 1.05) * 0.03, 0.28, Math.sin(i * 1.05) * 0.03], 0.05, i % 2 ? "#6d4326" : "#8a5a36", 0.05); m.fire([0, 0.1, 0], 1.1).fire([0.1, 0.08, 0.06], 0.7); m.light = new THREE.Vector3(0, 0.7, 0.2); if (style !== "stones") { for (let i = 0; i < 3; i++) m.rod([Math.cos(i * 2.1 + 0.5) * r, 0, Math.sin(i * 2.1 + 0.5) * r], [0, 1.24, 0], 0.028, S.dark); m.rod([0, 1.22, 0], [0, 0.82, 0], 0.008, S.iron).jar(0.18, "#33323b", [0, 0.58, 0], "pot", 0.5); } },
  irori: (m, { w, d, wood }) => { const s = Math.min(w, d) * 0.9; for (const [x, z, ww, dd] of [[0, -s * 0.44, s, 0.13], [0, s * 0.44, s, 0.13], [-s * 0.44, 0, 0.13, s * 0.78], [s * 0.44, 0, 0.13, s * 0.78]]) m.box(ww, 0.1, dd, wood, [x, 0.05, z], { round: 0.2, gloss: 0.7 }); m.box(s * 0.78, 0.05, s * 0.78, "#cfc6b6", [0, 0.03, 0], { gloss: 0.02 }); for (let i = 0; i < 5; i++) m.rod([Math.cos(i * 1.257) * 0.22, 0.07, Math.sin(i * 1.257) * 0.22], [0, 0.12, 0], 0.035, S.soot, 0.05); m.rod([0, 2.5, 0], [0, 0.74, 0], 0.022, "#4a3a2c").box(0.34, 0.11, 0.03, "#7a5232", [0, 1.15, 0.03], { round: 0.4 }).ring(0.15, 0.08, S.iron, [0, 0.66, 0], [0, 0, 0], 0.6).jar(0.18, "#2f2c38", [0, 0.36, 0], "pot", 0.6).fire([0, 0.06, 0], 0.62); m.light = new THREE.Vector3(0, 0.6, 0.2); for (let i = 0; i < 3; i++) m.rod([0.24, 0.06, -0.12 + i * 0.12], [0.16, 0.36, -0.1 + i * 0.1], 0.008, S.pale).ball([0.025, 0.07, 0.03], "#c98a4c", [0.18, 0.3, -0.1 + i * 0.1], 0.5); },
  brazier: (m, { style }) => { const c = /censer/.test(style) ? S.bronze : S.iron; for (let i = 0; i < 3; i++) m.rod([Math.cos(i * 2.1) * 0.27, 0, Math.sin(i * 2.1) * 0.27], [Math.cos(i * 2.1) * 0.17, 0.44, Math.sin(i * 2.1) * 0.17], 0.026, c, 0.7).ball(0.04, c, [Math.cos(i * 2.1) * 0.27, 0.03, Math.sin(i * 2.1) * 0.27], 0.7); m.lathe([[0, 0], [0.13, 0], [0.31, 0.16], [0.37, 0.24], [0.31, 0.23], [0, 0.13]], c, [0, 0.38, 0], 1, 0.75).heap([0, 0.52, 0], 0.22, 0.06, 15, ["#3a2a26", "#e8602c", "#5b3026", "#ff9a3c"], 0.1); for (const s of [-1, 1]) m.ring(0.06, 0.2, c, [s * 0.37, 0.56, 0], [0, 0, 0], 0.8); if (/censer/.test(style)) m.lathe([[0.33, 0], [0.26, 0.12], [0.09, 0.24], [0.1, 0.3], [0, 0.36]], c, [0, 0.62, 0], 1, 0.8); else m.fire([0, 0.52, 0], 0.72); },
  jars: (m, { q, w, d, p }) => {
    const textile = p.styles?.vat === "dyevat", color = pick(POTS, q.seed), sign = q.seed % 2 ? 1 : -1;
    const y = textile ? 0.088 : 0;
    if (textile) {
      m.boards(w - 0.09, 0.86, 3, "#976541", y - 0.036, { along: true, thick: 0.072 });
      for (const s of [-1, 1]) m.box(w - 0.08, 0.083, 0.048, S.dark, [0, 0.108, s * 0.41], { top: S.oak })
        .box(0.058, 0.14, 0.89, S.dark, [s * (w / 2 - 0.052), 0.091, 0], { top: S.oak });
    }
    for (let i = 0; i < Math.round(w); i++) {
      const x = (i + 0.5) - w / 2, z = -0.14 * d, s = 0.24 + m.r(i) * 0.05, cx = x - sign * 0.16;
      const family = q.containerFamily, place: P3 = [cx, y, z];
      if (family === "taru") m.barrel(s * 1.14, s * 1.76, S.pale, place, "#b18b51", true);
      else if (family) {
        const tone = family === "onggi" ? pick(["#72422d", "#492924"], q.seed + i)
          : family === "trade-jar" ? pick(["#396851", "#815033", "#ead7aa"], q.seed + i)
          : family === "stoneware-crock" ? "#e1ceac" : pick(["#c86638", "#b84928", "#d29259"], q.seed + i);
        vessel(m, family, tone, place, s * 1.09);
      } else {
        const med = p.era && p.era.lon >= -8 && p.era.lon <= 37 && p.era.lat >= 30 && p.era.lat <= 46 && p.era.year < 700 && p.era.year >= -1700;
        const shape = !textile && med && m.r(i + 7) < 0.5 ? "amphora" : "jar";
        m.jar(s, textile && i % 2 ? "#38746e" : i % 2 ? S.clay : color, place, shape, 0.56, "", shape === "jar" && m.r(6 + i) > 0.36 ? S.pale : undefined);
      }
      const px = x + sign * 0.24;
      const little = family && !textile ? "bowl" : textile ? "pot" : "jug";
      m.jar(0.195, textile || family ? "#905335" : pick(POTS, q.seed + 2), [px, y, 0.16], little, 0.52);
      if (textile) m.drum(0.135, 0.02, vatDye(p, q.seed)[2], [px, y + 0.19, 0.16], { gloss: 0.7 }).rod([px, y + 0.18, 0.16], [px + 0.14, y + 0.46, 0.06], 0.013, S.oak);
    }
  },
  casks: (m, { w, wood }) => { for (let i = 0; i < Math.max(1, Math.round(w)); i++) { const a = m.out.length; m.barrel(0.36, 0.78, wood); for (const g of m.out.slice(a)) g.translate(0, -0.39, 0).rotateX(Math.PI / 2).translate(-w / 2 + 0.5 + i, 0.5, 0); m.rod([-w / 2 + 0.5 + i, 0.3, 0.36], [-w / 2 + 0.5 + i, 0.28, 0.5], 0.026, S.brass, 0.9); for (const z of [-0.2, 0.2]) m.box(0.8, 0.13, 0.1, S.dark, [-w / 2 + 0.5 + i, 0.07, z]); } },
  vat: (m, { w, d, style, wood, pale, dark, q, p }) => { const r = Math.min(w, d) * 0.42; if (style === "boiler") { m.drum(r, 1.5, S.copper, [0, 0.16, 0], { gloss: 0.9 }).ball([r, r * 0.5, r], S.copper, [0, 1.66, 0], 0.9).kerb(r * 1.06, 14, 0.14, 0.24, "#a8654a").rod([0, 1.9, 0], [0, 2.4, 0], 0.07, S.copper, 0.9); for (const y of [0.4, 0.9, 1.5]) m.ring(r * 1.005, 0.03, S.brass, [0, y, 0], undefined, 0.95); return; }
    const dye = style === "dyevat", color = C(dye ? vatDye(p, q.seed)[3] : "#8a5a2c"), wide = dye && w >= 2;
    const R = dye ? Math.min(r * 1.075, 0.48) : r, x = wide ? -0.45 : 0;
    m.lathe([[R * 0.87, 0], [R, 0.79], [R, 0.829], [R * 0.93, 0.829], [R * 0.91, 0.705]], dark, [x, 0, 0], 1, 0.15, pale, 32);
    for (let i = 0; i < 16; i++) {
      const c = wood.clone().multiplyScalar(0.75 + m.r(i + 50) * 0.47);
      m.out.push(sheet(2, 3, (u, v, p) => {
        const a = (i + u * 0.97) * Math.PI / 8, r = R * (1.012 - 0.13 * v);
        p.set(x + Math.sin(a) * r, 0.81 * (1 - v), Math.cos(a) * r);
      }, (u, v) => c.clone().multiplyScalar((u === 0 ? 0.54 : 1.06) * (1.1 - 0.42 * v))));
    }
    for (const h of [0.13, 0.62]) {
      const rad = R * (0.89 + h * 0.16);
      m.lathe([[rad, -0.034], [rad + 0.016, -0.028], [rad + 0.02, 0.028], [rad, 0.034]], S.iron, [x, h, 0], 1, 0.72, "#a7875c", 24);
      for (const a of [-0.7, 0.1, 0.9]) m.ball(0.019, S.brass, [x + Math.sin(a) * (rad + 0.018), h, Math.cos(a) * (rad + 0.018)], 0.87);
    }
    m.ring(R * 1.012, 0.042, S.rope, [x, 0.759, 0], undefined, 0.12);
    dyeBath(m, [x, 0.718, 0], R * 0.936, color);
    if (!wide) m.rod([R * 0.36, 0.68, 0.08], [R * 0.91, 1.08, 0.28], 0.024, S.oak);
    if (!dye) return;
    for (const side of [-1, 1]) {
      const sx = x + side * R * 0.96;
      m.rod([sx, 0.745, -0.128], [sx, 1.47, -0.128], 0.039, wood)
        .drum(0.048, 0.089, S.rope, [sx, 1.31, -0.128]);
    }
    m.rod([x - R * 1.095, 1.409, -0.108], [x + R * 1.095, 1.409, -0.108], 0.041, pale);
    overRod(m, [x - R * 0.13, 1.409, -0.108], R * 1.38, 0.729, color, "cloud", q.seed, true);
    for (let i = 0; i < 13; i++) {
      const r = 0.016 + m.r(32 + i) ** 2 * 0.058, z = 0.38 + m.r(i) ** 2 * 0.52;
      m.out.push(part(disc, color.clone().multiplyScalar(0.46 + m.r(i + 12) * 0.58), [x + (m.r(72 + i) - 0.5) * 0.72, 0.005 + i * 0.0003, z], [-Math.PI / 2, 0, 0.4], [r, r * 1.44, 1], 0.88));
    }
    if (wide) {
      const cx = 0.525, z = 0.04;
      m.boards(0.9, 0.86, 4, wood, 0.072, { at: [cx, z], thick: 0.08 });
      m.lathe([[0.22, 0], [0.32, 0.09], [0.39, 0.4], [0.35, 0.56], [0.27, 0.62], [0.28, 0.66], [0.25, 0.66], [0.25, 0.58]], "#473031", [cx, 0.112, z], 1, 0.76, "#538582");
      m.ring(0.35, 0.032, "#d5ab70", [cx, 0.665, z], undefined, 0.4);
      dyeBath(m, [cx, 0.722, z], 0.255, color);
      m.rod([cx - 0.087, 0.642, z], [cx + 0.277, 1.32, z - 0.14], 0.027, pale)
        .box(0.117, 0.277, 0.042, color.clone().multiplyScalar(0.68), [cx - 0.011, 0.777, z - 0.028], { rot: [-0.2, 0, -0.48], top: wood, round: 0.38 });
    }
  },
  claybin: (m, { w, wood }) => { m.crate(Math.min(1, w * 0.9), 0.46, 0.66, wood).heap([0, 0.36, 0], 0.34, 0.17, 11, ["#b5846a", "#a5745c", "#c0917a"], 0.2); },
  basin: (m, { fine, wood, dark }) => {
    const bowl = fine ? "#f8f4ea" : S.copper;
    m.legs(0.56, 0.62, 0.45, dark, 0.067).boards(0.69, 0.61, 3, wood, 0.63)
      .box(0.56, 0.048, 0.41, dark, [0, 0.133, 0])
      .lathe([[0.13, 0], [0.22, 0.06], [0.282, 0.18], [0.279, 0.21], [0.251, 0.21], [0.192, 0.078]], bowl, [0, 0.665, 0], 1, 0.79)
      .ring(0.27, 0.056, fine ? S.brass : "#edb477", [0, 0.87, 0], undefined, 0.76)
      .jar(0.138, bowl, [-0.057, 0.16, 0.05], "jug", 0.68);
    dyeBath(m, [0, 0.83, 0], 0.244, C("#73aea9"));
    m.rod([-0.3, 0.58, 0.32], [0.3, 0.58, 0.32], 0.021, dark);
    m.weave(() => m.cloth(0.29, 0.36, [0.106, 0.59, 0.292], S.cloth, { kind: "rib", u: 8, v: 1, ink: C("#d5c5aa") }, "#687795"));
  },
  font: (m) => { m.lathe([[0.3, 0], [0.3, 0.1], [0.14, 0.2], [0.13, 0.6], [0.34, 0.74], [0.38, 0.92], [0.32, 0.92], [0.2, 0.8]], "#e2dac8", [0, 0, 0], 1, 0.3, undefined, 8).drum(0.3, 0.02, S.water, [0, 0.86, 0], { gloss: 1 }); },
  plant: (m, { q, fine }) => {
    const pot = fine ? pick(["#315893", "#377a6d", "#90372a"], q.seed) : S.clay;
    m.lathe([[0, 0], [0.17, 0], [0.19, 0.04], [0.18, 0.07], [0.28, 0.27], [0.28, 0.34], [0.24, 0.39], [0.265, 0.42], [0.265, 0.46], [0.21, 0.46], [0.21, 0.4]], C(pot).multiplyScalar(0.55), [0, 0, 0], 1, fine ? 0.85 : 0.26, pot)
      .drum(0.215, 0.02, "#4a3222", [0, 0.41, 0], { gloss: 0 })
      .drum(0.283, 0.046, fine ? "#e7cf9c" : "#813f28", [0, 0.28, 0], { gloss: 0.55 });
    if (q.seed % 2) {
      m.rod([0, 0.41, 0], [0.02, 0.78, 0], 0.03, "#7a5a38").bush([0, 1.04, 0], [0.36, 0.38, 0.34], "#1d6b34", "#7cc850", 110);
      if (q.seed % 3 === 0) m.heap([0, 1.02, 0], 0.3, 0.055, 8, ["#f39a2c"], 0.8);
      return;
    }
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4 + m.r(20), x = Math.cos(a), z = Math.sin(a), h = 0.33 + i * 0.04 + m.r(i) * 0.18, reach = 0.5 - 0.025 * i;
      const green = C(pick(["#29644a", "#477b33", "#629336"], q.seed + i));
      m.out.push(strand(8, 6, (t, l) => {
        const r = reach * t ** 1.6, bend = 2.5 - i * 0.064, rise = h * bend * Math.cos(t * bend);
        l.p.set(x * r, 0.413 + h * Math.sin(t * bend), z * r);
        l.o.set(-x * rise, reach * 1.6 * t ** 0.6, -z * rise);
        l.w = 0.005 + 0.122 * Math.sin(t * Math.PI) ** 1.4;
        l.h = 0.002 + 0.26 * l.w;
      }, (t, top) => green.clone().lerp(C("#b9ce50"), 0.26 * t * Math.max(0, top)).multiplyScalar(0.56 + 0.43 * t + top * 0.18), { gloss: 0.34 }));
    }
  },
  lamp: (m, { style, acc, fine }) => { if (/electric|modern/.test(style)) { m.lathe([[0.17, 0], [0.16, 0.04], [0.025, 0.08], [0.022, 1.25]], fine ? S.brass : S.iron, [0, 0, 0], 1, 0.85).glow(new THREE.CylinderGeometry(0.15, 0.25, 0.3, 20, 1, true), [0, 1.38, 0]).ring(0.25, 0.04, acc, [0, 1.23, 0], undefined, 0.3).ring(0.15, 0.05, acc, [0, 1.53, 0], undefined, 0.3); return; } m.lathe([[0.18, 0], [0.16, 0.05], [0.04, 0.1], [0.035, 0.5], [0.06, 0.56], [0.035, 0.62], [0.035, 0.84], [0.13, 0.9], [0.13, 0.94], [0, 0.93]], S.brass, [0, 0, 0], 1, 0.95).lathe([[0, 0], [0.09, 0], [0.13, 0.06], [0.1, 0.1], [0.03, 0.11]], S.brass, [0, 0.94, 0], 1, 0.95).fire([0.11, 0.98, 0], 0.22); m.light = new THREE.Vector3(0, 1.3, 0); },
  lantern: (m) => { m.lathe([[0.17, 0], [0.15, 0.04], [0.03, 0.08], [0.028, 0.9]], S.dark).box(0.3, 0.04, 0.3, S.dark, [0, 0.92, 0]).glow(block(0.24, 0.36, 0.24, 0.1), [0, 1.13, 0]).box(0.32, 0.04, 0.32, S.dark, [0, 1.34, 0]); four(0.27, 0.27, (x, z) => m.box(0.03, 0.4, 0.03, S.dark, [x, 1.13, z])); for (const a of [0, 1]) for (const s of [-1, 1]) m.box(a ? 0.012 : 0.25, a ? 0.36 : 0.012, 0.012, S.dark, [0, 1.13, s * 0.125]); m.ring(0.06, 0.18, S.iron, [0, 1.4, 0], [0, 0, 0]); },
  tapers: (m, { w }) => { const n = Math.max(3, Math.round(w * 4)); m.box(w * 0.8, 0.06, 0.34, S.iron, [0, 0.7, 0], { gloss: 0.6 }); for (const s of [-1, 1]) m.rod([s * w * 0.34, 0, 0], [s * w * 0.34, 0.7, 0], 0.025, S.iron, 0.6); for (let i = 0; i < n; i++) candle(m, [-w * 0.36 + (i * w * 0.72) / (n - 1), 0.73, (i % 2) * 0.16 - 0.08], 0.12 + m.r(i) * 0.12); },
  rug: (m, { w, d, style, acc, q }) => { const W = w * 0.98, D = d * 0.98, cream = C("#f1dfb4"), deep = C(acc).multiplyScalar(0.58); m.weave(() => { const lay = (sw: number, sd: number, c: Tint, x = 0, z = 0, turn = 0, y = 0) => m.box(sw, 0.03, sd, c, [x, 0.02 + y, z], { rot: [0, turn, 0], round: 0, gloss: 0.02 }); if (style === "hide") { m.ball([W * 0.4, 0.03, D * 0.34], "#c9a06a", [0, 0.01, 0], 0.03).ball([W * 0.3, 0.034, D * 0.24], "#b0804a", [0.04, 0.012, 0], 0.03); for (const x of [-1, 1]) for (const z of [-1, 1]) m.ball([0.17, 0.025, 0.1], "#c9a06a", [x * W * 0.36, 0.01, z * D * 0.3], 0.03, [0, x * z * -0.7, 0]); for (let i = 0; i < 9; i++) m.ball([0.09, 0.036, 0.07], "#f0e2c8", [(m.r(i) - 0.5) * W * 0.46, 0.014, (m.r(i + 9) - 0.5) * D * 0.34], 0.03); return; } if (style === "reed") {
      const reed = C("#d7b778"), trim = C(acc).lerp(C("#35291e"), 0.34), gold = C("#e6bb6f");
      lay(W, D, "#8f6c3c");
      const strips = Math.max(1, Math.round(D / 1.45)), span = D / strips;
      for (let i = 0; i < strips; i++) {
        const z = -D / 2 + i * span;
        m.out.push(sheet(11, 15, (u, v, p) => p.set((u - 0.5) * W, 0.0375 + 0.003 * Math.sin(v * 9), z + v * span),
          (u, v) => reed.clone().multiplyScalar(0.88 + m.r(Math.round(u * 11) + i * 20) * 0.14 + 0.05 * Math.sin(v * 34)),
          { gloss: 0.07, weave: { kind: "stripes", u: 1, v: Math.round(span * 9), ink: C("#ab844d") } }));
        if (i) lay(W, 0.024, trim, 0, z, 0, 0.009);
      }
      for (const side of [-1, 1]) {
        const x = side * (W / 2 - 0.063);
        m.out.push(sheet(1, 1, (u, v, p) => p.set(x + (u - 0.5) * 0.126, 0.046, (v - 0.5) * D), trim,
          { gloss: 0.08, weave: { kind: "diamond", u: 1, v: Math.round(D * 5), ink: gold } }));
        lay(W, 0.092, trim, 0, side * (D / 2 - 0.046), 0, 0.016);
        lay(W, 0.02, gold, 0, side * (D / 2 - 0.071), 0, 0.02);
      }
      return;
    } if (style === "kente") { const n = Math.max(3, Math.round(W / 0.3)), k = Math.max(3, Math.round(D / 0.24)); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) lay((W / n) * 1.01, (D / k) * 1.01, pick(["#e8b52c", "#c8362c", "#2f7a4a", "#23222a"], i * 2 + j * ((i % 2) + 1)), -W / 2 + ((i + 0.5) * W) / n, -D / 2 + ((j + 0.5) * D) / k); return; } lay(W, D, deep);
    const cols = Math.max(20, Math.min(96, Math.round(w * 16))), rows = Math.max(20, Math.min(96, Math.round(d * 16)));
    m.out.push(sheet(cols - 1, rows - 1, (u, v, out) => out.set((u - 0.5) * W, 0.04, (v - 0.5) * D),
      (u, v) => C(carpetColor(Math.round(u * (cols - 1)), Math.round(v * (rows - 1)), cols, rows, Math.abs(q.seed))), { gloss: 0.03 }));
    const fringe = new THREE.PlaneGeometry().rotateX(-Math.PI / 2);
    for (const sign of [-1, 1]) for (let i = 0; i < cols; i++) {
      const x = ((i + 0.5) / cols - 0.5) * W;
      m.out.push(part(fringe, cream, [x, 0.019, sign * (D / 2 + 0.04)], [0, m.r(i + 10) * 0.4 - 0.2, 0], [0.033, 1, 0.1 + m.r(i) * 0.04], 0.02));
    }
  }); },
  cushions: (m, { style, acc, acc2, w }) => m.weave(() => {
    if (/hide|boughs|petate/.test(style)) { m.ball([0.42, 0.06, 0.34], /boughs/.test(style) ? "#5f8a45" : /petate/.test(style) ? "#dcc88e" : "#b98a5c", [0, 0.04, 0], 0.03); return; }
    for (let i = 0; i < Math.max(1, Math.round(w)); i++) {
      const x = -w / 2 + 0.5 + i, c = i % 2 ? acc2 : acc, ink = against(c, C("#f3d489")), turn = (m.r(i) - 0.5) * 0.46;
      m.box(0.67, 0.122, 0.63, c, [x, 0.07, 0], { round: 0.48, gloss: 0.04, rot: [0, turn, 0] });
      m.out.push(sheet(10, 10, (u, v, out) => {
        const tuft = Math.exp(-83 * ((u - 0.5) ** 2 + (v - 0.5) ** 2));
        out.set((u - 0.5) * 0.65, 0.102 + 0.088 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) - 0.05 * tuft, (v - 0.5) * 0.61);
      }, (u, v) => u === 0.1 || u === 0.9 || v === 0.1 || v === 0.9 ? ink : c, { gloss: 0.04, weave: { kind: "roundel", u: 1, v: 1, ink } }).rotateY(turn).translate(x, 0, 0));
      m.drum(0.027, 0.022, ink, [x, 0.14, 0], { sides: 9, gloss: 0.1 });
    }
  }),
  prayer: (m, { acc, style }) => m.weave(() => { m.box(0.7, 0.03, 1.1, style === "reed" ? "#dcc88e" : acc, [0, 0.016, 0], { gloss: 0.02 }).box(0.56, 0.034, 0.94, C(acc).multiplyScalar(0.6), [0, 0.017, 0], { gloss: 0.02 }).box(0.42, 0.038, 0.56, "#f1dfb4", [0, 0.018, 0.12], { gloss: 0.02 }).ball([0.21, 0.02, 0.2], "#f1dfb4", [0, 0.02, -0.17], 0.02).ball([0.05, 0.03, 0.09], acc, [0, 0.03, -0.1], 0.02); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) m.rod([-0.32 + i * 0.08, 0.015, s * 0.55], [-0.32 + i * 0.08, 0.01, s * 0.63], 0.01, "#efe2c2"); }),
  screen: (m, { w, style, dark, acc, fine }) => { const n = Math.max(3, Math.round(w * 1.8)); for (let i = 0; i < n; i++) { const a = (i % 2 ? 1 : -1) * 0.42, x = -w / 2 + ((i + 0.5) * w) / n, k = m.out.length, pw = (w / n) * 1.04; m.box(pw, 1.5, 0.045, dark, [0, 0.78, 0], { round: 0.1, gloss: 0.6 }).box(pw - 0.08, 1.38, 0.055, style === "privacy" ? "#dfe9ee" : fine ? "#e9cf86" : "#f3e6c4", [0, 0.8, 0], { round: 0.03, gloss: 0.12 }); if (style !== "privacy") { m.rod([-pw * 0.2, 0.2, 0.034], [pw * 0.1, 0.9 + (i % 3) * 0.2, 0.034], 0.014, "#6d4a34"); for (let j = 0; j < 6; j++) m.out.push(part(disc, j % 3 ? "#f2a0b5" : acc, [-pw * 0.15 + j * pw * 0.07, 0.5 + j * 0.12, 0.046], [0, 0, j * 1.7], [0.04, 0.029, 1], 0.08)); } for (const g of m.out.slice(k)) g.rotateY(a).translate(x, 0, 0); } },
  tapestry: (m, { q, w, acc, acc2, wood }) => {
    m.wall = true;
    const W = Math.min(w * 0.86, 1.8), ink = against(acc, C("#e5be72"));
    m.rod([-W / 2 - 0.12, 2.08, 0.07], [W / 2 + 0.12, 2.08, 0.07], 0.028, wood);
    for (const s of [-1, 1]) m.ball(0.045, S.brass, [s * (W / 2 + 0.13), 2.08, 0.07], 0.9);
    m.weave(() => {
      const n = Math.max(1, Math.round(W / 0.68)), motif = pick(["diamond", "floral", "roundel"] as const, q.seed);
      m.cloth(W, 1.36, [0, 2.08, 0.06], acc, { kind: motif, u: n, v: 2, ink }, ink);
      for (const s of [-1, 1]) m.rod([s * W * 0.46, 2.08, 0.075], [s * W * 0.46, 0.91, 0.099], 0.018, ink, 0.07);
      for (let i = 0; i < W / 0.075; i++) {
        const x = -W / 2 + 0.03 + i * 0.075;
        m.rod([x, 0.72, 0.08], [x, 0.62 + m.r(i) * 0.04, 0.08], 0.012, i % 3 ? ink : acc2, 0.07);
      }
    });
  },
  frame: (m, { q, w, style, wood }) => { m.wall = true; if (style === "scroll") { m.rod([-0.26, 2.1, 0.05], [0.26, 2.1, 0.05], 0.022, S.dark).box(0.44, 1.2, 0.02, "#7a8f6a", [0, 1.5, 0.04]).box(0.36, 0.86, 0.024, "#f6efdc", [0, 1.5, 0.04], { gloss: 0.04 }).rod([-0.28, 0.89, 0.05], [0.28, 0.89, 0.05], 0.03, S.dark); m.ball([0.14, 0.18, 0.012], "#8f9a9a", [-0.03, 1.36, 0.055]).ball([0.1, 0.12, 0.013], "#6f7a7a", [0.08, 1.3, 0.056]).ball([0.05, 0.05, 0.01], "#d8362c", [0.08, 1.76, 0.055]); return; } picture(m, Math.min(0.72, w * 0.6), style === "miniature" ? 0.4 : 0.54, 1.5, q.seed, wood); },
  map: (m, { w, wood }) => { m.wall = true; const W = Math.min(1.3, w * 0.8); m.rod([-W / 2 - 0.08, 1.92, 0.05], [W / 2 + 0.08, 1.92, 0.05], 0.028, wood).rod([-W / 2 - 0.08, 1.12, 0.05], [W / 2 + 0.08, 1.12, 0.05], 0.028, wood).box(W, 0.8, 0.02, "#efdcae", [0, 1.52, 0.04], { gloss: 0.05 }).ball([W * 0.22, 0.2, 0.012], "#b9c98a", [-W * 0.2, 1.56, 0.055], 0.05).ball([W * 0.16, 0.26, 0.012], "#d9b87a", [W * 0.2, 1.5, 0.055], 0.05).ball([W * 0.1, 0.1, 0.013], "#b9c98a", [W * 0.06, 1.34, 0.055], 0.05); for (let i = 0; i < 5; i++) m.box(0.05, 0.01, 0.012, "#c8362c", [-W * 0.2 + i * W * 0.08, 1.5 + Math.sin(i) * 0.05, 0.066]); m.ring(0.07, 0.16, "#8a5a30", [W * 0.36, 1.74, 0.056], [0, 0, 0], 0.1); },
  pegs: (m, { q, w, wood }) => { m.wall = true; const n = Math.max(3, Math.round(w * 3)); m.box(w * 0.84, 0.1, 0.06, wood, [0, 1.75, 0.03], { round: 0.25, gloss: 0.45 }); for (let i = 0; i < n; i++) { const x = -w * 0.38 + (i * w * 0.76) / (n - 1), c = pick(CLOTH, q.seed + i * 2); m.rod([x, 1.75, 0.05], [x, 1.78, 0.15], 0.016, S.dark); if (i % 3 === 0) m.lathe([[0.2, 0], [0.18, 0.02], [0.1, 0.04], [0.09, 0.13], [0, 0.15]], "#c99a55", [x, 1.62, 0.12], 1, 0.08).ring(0.098, 0.12, c, [x, 1.67, 0.12]); else if (i % 3 === 1) m.box(0.26, 0.6, 0.1, c, [x, 1.44, 0.1], { round: 0.42, gloss: 0.04 }).box(0.1, 0.42, 0.08, C(c).multiplyScalar(0.86), [x - 0.15, 1.5, 0.09], { round: 0.42, gloss: 0.04, rot: [0, 0, -0.1] }).box(0.1, 0.42, 0.08, C(c).multiplyScalar(0.86), [x + 0.15, 1.5, 0.09], { round: 0.42, gloss: 0.04, rot: [0, 0, 0.1] }); else m.ball([0.11, 0.14, 0.07], "#8a5a34", [x, 1.52, 0.11], 0.3).rod([x - 0.06, 1.62, 0.11], [x, 1.76, 0.12], 0.012, "#5b3a22").rod([x + 0.06, 1.62, 0.11], [x, 1.76, 0.12], 0.012, "#5b3a22"); } },
  potrack: (m, { w, wood, pale, q, p }) => {
    for (const sign of [-1, 1]) {
      const x = sign * w * 0.42;
      m.box(0.09, 1.68, 0.09, wood, [x, 0.84, 0]).box(0.12, 0.09, 0.66, wood, [x, 0.045, 0]);
      for (const side of [-1, 1]) m.rod([x, 0.09, side * 0.27], [x, 0.49, 0], 0.028, pale);
    }
    if (p.styles?.vat === "dyevat") {
      m.rod([-w / 2, 1.594, 0], [w / 2, 1.594, 0], 0.044, pale);
      for (const sign of [-1, 1]) {
        const x = sign * w * 0.42;
        m.box(0.142, 0.106, 0.136, wood, [x, 1.613, 0], { top: pale }).drum(0.069, 0.074, S.rope, [x, 1.489, 0]);
      }
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * w * 0.259, { colors: c, length } = dryingCloth(p, q.seed, i);
        const tint = C(c[3]).lerp(C(vatDye(p, q.seed)[3]), i === 1 ? 0.18 : 0.39);
        overRod(m, [x, 1.594, 0], w * 0.24, length / 16, tint, (["cloud", "floral", "roundel"] as const)[i], q.seed + i);
      }
    } else for (let i = 0; i < 2; i++) {
      const y = 0.27 + i * 0.72;
      m.box(w * 0.94, 0.07, 0.48, wood, [0, y, 0]);
      for (let j = 0; j < 4; j++) m.jar(0.15 + m.r(i * 4 + j) * 0.04, i ? S.pale : S.clay, [(j - 1.5) * 0.4, y + 0.035, 0], j % 2 ? "jar" : "pot", 0.13);
    }
  },
  clock: (m, { style, wood, dark, pale }) => { if (style === "wall") { m.wall = true; m.drum(0.26, 0.08, wood, [0, 1.72, 0.05], { rot: [Math.PI / 2, 0, 0], gloss: 0.6 }).drum(0.21, 0.09, "#fbf6e8", [0, 1.72, 0.052], { rot: [Math.PI / 2, 0, 0] }).box(0.02, 0.13, 0.02, S.soot, [0, 1.78, 0.1]).box(0.1, 0.02, 0.02, S.soot, [0.045, 1.72, 0.1]); return; } m.box(0.5, 0.36, 0.34, wood, [0, 0.18, 0], { gloss: 0.6, round: 0.05 }).box(0.38, 1.0, 0.27, wood, [0, 0.84, 0], { gloss: 0.6, round: 0.05 }).box(0.24, 0.76, 0.02, dark, [0, 0.86, 0.14]).box(0.52, 0.5, 0.35, wood, [0, 1.58, 0], { gloss: 0.6, round: 0.05 }).drum(0.17, 0.03, "#fbf6e8", [0, 1.58, 0.18], { rot: [Math.PI / 2, 0, 0], gloss: 0.6 }).ring(0.18, 0.1, S.brass, [0, 1.58, 0.19], [0, 0, 0], 0.95).box(0.016, 0.11, 0.02, S.soot, [0, 1.62, 0.2]).box(0.08, 0.016, 0.02, S.soot, [0.036, 1.58, 0.2]).box(0.6, 0.08, 0.42, pale, [0, 1.86, 0], { round: 0.35 }).drum(0.055, 0.02, S.brass, [0.04, 0.66, 0.16], { rot: [Math.PI / 2, 0, 0], gloss: 1 }).rod([0, 1.16, 0.16], [0.04, 0.68, 0.16], 0.008, S.brass, 0.9); },
  shrine: (m, { fine }) => { m.wall = true; m.box(0.98, 0.07, 0.44, S.dark, [0, 0.96, 0.22], { gloss: 0.6 }).box(0.7, 0.62, 0.34, "#a3302c", [0, 1.32, 0.18], { gloss: 0.7, round: 0.04 }).box(0.5, 0.5, 0.05, "#2a1a20", [0, 1.29, 0.35], { gloss: 0 }).gable(1.0, 0.62, 1.62, 0.22, fine ? "#e6b84a" : "#5f6878", { rows: 2, at: [0, 0.18] }); for (const s of [-1, 1]) { m.box(0.06, 0.6, 0.06, "#e6b84a", [s * 0.32, 1.32, 0.35], { gloss: 0.9 }); candle(m, [s * 0.38, 1.0, 0.34], 0.11); m.jar(0.05, "#f6f2e6", [s * 0.24, 1.0, 0.4], "jar").flowers([s * 0.24, 1.12, 0.4], 0.06, 4, ["#ffffff", "#ff9fc0"]); } m.lathe([[0.11, 0], [0.07, 0.1], [0.09, 0.2], [0.03, 0.26]], "#f0c24a", [0, 1.05, 0.36], 1, 0.95).ball(0.055, "#f0c24a", [0, 1.36, 0.36], 0.95).lathe([[0, 0], [0.04, 0], [0.06, 0.05]], S.bronze, [0, 1.0, 0.42]).rod([0, 1.03, 0.42], [0.01, 1.17, 0.42], 0.005, "#a5523a"); m.light = new THREE.Vector3(0, 1.3, 0.7); },
  loom: (m, { w, d, wood, dark, pale, acc, q }) => { const W = w * 0.9, D = d * 0.84; four(W, D, (x, z) => m.box(0.1, 1.55, 0.1, wood, [x * 0.96, 0.78, z * 0.96], { round: 0.14 })); for (const z of [-1, 1]) for (const y of [0.34, 1.5]) m.box(W, 0.09, 0.08, wood, [0, y, (z * D) / 2.08]); for (const s of [-1, 1]) for (const y of [0.34, 1.5]) m.box(0.08, 0.09, D, wood, [(s * W) / 2.08, y, 0]); m.rod([-W * 0.46, 0.68, D * 0.42], [W * 0.46, 0.68, D * 0.42], 0.075, pale).rod([-W * 0.46, 0.84, -D * 0.42], [W * 0.46, 0.84, -D * 0.42], 0.085, pale); const n = Math.round(W / 0.075); for (let i = 0; i < n; i++) m.rod([-W * 0.42 + (i * W * 0.84) / (n - 1), 0.75, D * 0.1], [-W * 0.42 + (i * W * 0.84) / (n - 1), 0.92, -D * 0.42], 0.006, "#fbf4e2"); m.weave(() => { for (let i = 0; i < 9; i++) m.box(W * 0.84, 0.025, D * 0.05, pick([acc, "#f1dfb4", C(acc).multiplyScalar(0.6), "#f3d489"], i), [0, 0.755 + i * 0.003, D * 0.38 - i * D * 0.042], { gloss: 0.03 }); m.cloth(W * 0.84, 0.44, [0, 0.753, D * 0.45], acc, { kind: "stripes", u: 8, v: 2, ink: dark }, "#eed397");
    for (const side of [-1, 1]) m.box(0.038, 0.024, D * 0.38, S.cloth, [side * W * 0.376, 0.779, D * 0.21], { rot: [0.046, 0, 0], gloss: 0.06 }); }); for (const z of [0.02, 0.12]) m.box(W * 0.9, 0.03, 0.03, dark, [0, 1.06, -z * D]).box(W * 0.9, 0.03, 0.03, dark, [0, 0.72, -z * D]); for (let i = 0; i < 12; i++) m.rod([-W * 0.4 + i * W * 0.073, 0.72, -0.02 * D], [-W * 0.4 + i * W * 0.073, 1.06, -0.02 * D], 0.005, "#fbf4e2"); m.box(W * 0.94, 0.3, 0.05, pale, [0, 0.98, D * 0.16]).box(0.3, 0.06, 0.09, wood, [W * 0.16, 0.8, D * 0.24], { round: 0.45, gloss: 0.6 }).box(W * 0.8, 0.07, 0.26, wood, [0, 0.42, D * 0.62]); for (let i = 0; i < 4; i++) m.ball(0.075, pick(CLOTH, q.seed + i), [-W * 0.4 + i * 0.17, 0.07, -D * 0.2], 0.05); },
  spinwheel: (m, { wood, dark, pale }) => { m.wheel(0.42, [-0.14, 0.72, 0], 10, wood).rod([-0.14, 0.72, -0.1], [-0.14, 0.72, 0.1], 0.03, dark); for (const s of [-1, 1]) m.rod([-0.14, 0.74, s * 0.09], [-0.2, 0.2, s * 0.12], 0.03, dark); m.box(0.98, 0.08, 0.28, wood, [0, 0.24, 0], { rot: [0, 0, 0.12] }); for (const [x, z] of [[-0.4, 0.12], [-0.4, -0.12], [0.42, 0]]) m.rod([x, 0.24, z], [x * 1.12, 0, z * 1.4], 0.03, dark); m.rod([0.4, 0.3, 0], [0.42, 1.2, 0], 0.024, dark).ball([0.1, 0.17, 0.1], "#fffaf0", [0.42, 1.16, 0], 0.03).box(0.05, 0.2, 0.16, pale, [0.36, 0.56, 0]).drum(0.045, 0.16, "#f3e6c8", [0.36, 0.66, 0], { rot: [Math.PI / 2, 0, 0], gloss: 0.05 }).rod([0.36, 0.7, 0], [-0.1, 1.13, 0], 0.004, "#fffaf0"); },
  throw: (m, { wood, dark }) => { m.box(0.9, 0.06, 0.76, wood, [0, 0.52, 0]).legs(0.86, 0.5, 0.72, dark, 0.08).drum(0.36, 0.07, "#a59d90", [0, 0.1, 0]).rod([0, 0.1, 0], [0, 0.62, 0], 0.045, S.iron).drum(0.2, 0.04, S.oak, [0, 0.6, 0]).lathe([[0.09, 0], [0.16, 0.12], [0.15, 0.22], [0.09, 0.3], [0.11, 0.33], [0.08, 0.33]], "#b5785a", [0, 0.64, 0], 1, 0.75).box(0.3, 0.06, 0.24, wood, [0, 0.44, 0.52]).jar(0.07, "#f1ead8", [0.32, 0.55, 0.2], "bowl"); },
  anvil: (m, { dark }) => { m.drum(0.26, 0.44, dark, [0, 0, 0], { taper: 0.92 }).ring(0.25, 0.06, S.iron, [0, 0.32, 0], undefined, 0.7).box(0.32, 0.1, 0.2, "#5b606b", [0, 0.49, 0], { gloss: 0.8 }).box(0.18, 0.12, 0.15, "#5b606b", [0, 0.58, 0], { gloss: 0.8 }).box(0.5, 0.13, 0.21, "#7a808b", [-0.02, 0.7, 0], { gloss: 0.95 }).cone(0.09, 0.32, "#7a808b", [0.38, 0.71, 0], { rot: [0, 0, -Math.PI / 2], gloss: 0.95 }).box(0.16, 0.09, 0.09, "#5b606b", [-0.16, 0.81, 0.02], { gloss: 0.8 }).rod([-0.16, 0.81, 0.05], [0.0, 0.83, 0.34], 0.02, S.oak); },
  quern: (m, { wood }) => { m.drum(0.4, 0.14, "#a39d92", [0, 0, 0]).drum(0.34, 0.12, "#c2bbad", [0, 0.17, 0]).drum(0.06, 0.012, S.soot, [0, 0.29, 0], { gloss: 0 }).rod([0.24, 0.28, 0], [0.24, 0.48, 0], 0.026, wood).heap([0.42, 0, 0.24], 0.13, 0.025, 24, ["#f6eed8"]).basket(0.17, 0.17, "#c99a55", [-0.5, 0, 0.12], ["#e8c26a"]); },
  broom: (m, { wood }) => { m.rod([-0.12, 0.3, 0.05], [0.14, 1.5, -0.12], 0.022, wood).cone(0.17, 0.44, S.straw, [-0.17, 0.0, 0.08], { gloss: 0.03 }).ring(0.07, 0.3, "#c8362c", [-0.13, 0.34, 0.055], [Math.PI / 2 - 0.2, 0, 0.1], 0.05); for (let i = 0; i < 10; i++) m.rod([-0.15 + Math.cos(i) * 0.05, 0.3, 0.07 + Math.sin(i) * 0.05], [-0.18 + Math.cos(i) * 0.17, 0, 0.09 + Math.sin(i) * 0.15], 0.012, i % 2 ? "#f0d684" : "#c9a548", 0.03); },
  ladder: (m, { wood, pale }) => { for (const s of [-1, 1]) m.rod([s * 0.24, 0, 0.28], [s * 0.22, 2.5, -0.24], 0.04, wood); for (let i = 0; i < 8; i++) { const t = (i + 0.6) / 8.4; m.rod([-0.25, t * 2.5, 0.28 - t * 0.52], [0.25, t * 2.5, 0.28 - t * 0.52], 0.028, pale); } },
  pole: (m, { style, wood, pale, acc }) => { if (style === "stone") return void pillar(m, 0.16, 2.5, "#d2c7b0", "#f0e8d6"); const red = /red|dancheong/.test(style), c = red ? "#b5362c" : style === "earth" ? S.mud : wood; m.lathe([[0.24, 0], [0.24, 0.08], [0.17, 0.13]], "#b5ac9f").rod([0, 0.1, 0], [0, 2.5, 0], 0.135, c, red ? 0.75 : 0.3, 0.94); if (red) for (const [y, k] of [[2.3, "#2f6f8f"], [2.18, "#e6b84a"], [2.08, "#3f8f5a"]] as const) m.ring(0.135, 0.3, k, [0, y, 0], undefined, 0.6); else m.box(0.36, 0.1, 0.36, pale, [0, 2.42, 0], { round: 0.2 }).box(0.24, 0.1, 0.24, C(pale).multiplyScalar(0.84), [0, 2.32, 0], { round: 0.2 }); if (!red && style !== "earth") m.ring(0.14, 0.14, S.rope, [0, 1.5, 0], undefined, 0.05).box(0.14, 0.2, 0.02, acc, [0.02, 1.38, 0.14], { gloss: 0.04 }); },
  cat: (m, { q }) => { const c = pick(["#e89a4a", "#3a3640", "#d8d2c8", "#8a7a6a"], q.seed), l = C(c).lerp(C("#ffffff"), 0.35); m.ball([0.25, 0.12, 0.19], c, [0, 0.12, 0], 0.12).ball([0.12, 0.105, 0.11], c, [0.2, 0.16, 0.08], 0.12).ball([0.055, 0.04, 0.04], l, [0.27, 0.13, 0.15], 0.12).ball([0.016, 0.012, 0.012], "#e88a94", [0.3, 0.145, 0.185], 0.6); for (const s of [-1, 1]) m.cone(0.04, 0.085, c, [0.19 + s * 0.055, 0.235, 0.08 - s * 0.02], { sides: 5 }).rod([0.25 + s * 0.02, 0.175, 0.17], [0.27 + s * 0.025, 0.17, 0.175], 0.006, S.soot); let p: P3 = [-0.22, 0.08, 0.02]; for (let i = 1; i < 8; i++) { const a = Math.PI - i * 0.32, n: P3 = [Math.cos(a) * 0.26 - 0.0, 0.05, Math.sin(a) * 0.22]; m.rod(p, n, 0.032, i % 2 ? c : C(c).multiplyScalar(0.82), 0.1); p = n; } for (let i = 0; i < 4; i++) m.box(0.03, 0.02, 0.2, C(c).multiplyScalar(0.7), [-0.1 + i * 0.07, 0.235 - Math.abs(i - 1.5) * 0.008, 0], { round: 0.45, gloss: 0.1 }); },
  fountain: (m, { w, d }) => { m.lathe([[0.36 * w, 0], [0.48 * w, 0], [0.48 * w, 0.36], [0.5 * w, 0.42], [0.41 * w, 0.42], [0.39 * w, 0.12]], "#e6dfce", [0, 0, 0], [1, 1, d / w], 0.4, "#fbf6ea", 8).drum(1, 1, S.water, [0, 0, 0]); m.out.pop(); m.lathe([[0.4 * w, 0], [0, 0]], "#3fb0d6", [0, 0.32, 0], [1, 1, d / w], 1, undefined, 8).lathe([[0.13, 0], [0.09, 0.2], [0.08, 0.6], [0.34, 0.78], [0.36, 0.84], [0.3, 0.82], [0.05, 0.74], [0.05, 0.96], [0, 1]], "#efe8d8", [0, 0.1, 0], 1, 0.4).drum(0.3, 0.012, "#7ad3ea", [0, 0.9, 0], { gloss: 1 }); for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) m.ball([0.02, 0.05, 0.02], "#d8f4ff", [Math.cos(i * 0.785) * (0.35 + k * 0.04), 0.88 - k * k * 0.055, Math.sin(i * 0.785) * (0.35 + k * 0.04)], 1); },
  pool: (m, { w, d, style }) => { if (style === "tub") { m.lathe([[0, 0], [0.42 * w, 0], [0.46 * w, 0.62], [0.42 * w, 0.62]], S.pale, [0, 0, 0], [1, 1, d / w], 0.3).lathe([[0.42 * w, 0], [0, 0]], "#a9dcea", [0, 0.54, 0], [1, 1, d / w], 1); for (const y of [0.12, 0.44]) m.lathe([[0.432 * w + y * 0.04, 0], [0.437 * w + y * 0.04, 0.05]], S.copper, [0, y, 0], [1, 1, d / w], 0.9); return; } m.box(w, 0.18, d, "#cfe0dc", [0, 0.09, 0], { round: 0.1, top: "#f0f6f2" }).box(w - 0.4, 0.02, d - 0.4, style === "cold" ? "#5fb5d6" : "#5cc3cf", [0, 0.185, 0], { gloss: 1, round: 0.02 }); for (let i = 0; i < Math.round(w * 4); i++) for (const s of [-1, 1]) m.box(0.12, 0.02, 0.12, i % 2 ? "#2f7f9f" : "#e8bf48", [-w / 2 + 0.12 + i * 0.25, 0.19, s * (d / 2 - 0.1)], { rot: [0, 0.785, 0], gloss: 0.8 }); },
  well: (m) => { m.kerb(0.44, 12, 0.18, 0.5, "#b5ac9f").kerb(0.44, 12, 0.24, 0.1, "#cfc6b8", [0, 0.5, 0]).drum(0.34, 0.02, "#2f7fae", [0, 0.34, 0], { gloss: 1 }); for (const s of [-1, 1]) m.rod([s * 0.54, 0, 0], [s * 0.54, 1.4, 0], 0.045, S.oak); m.rod([-0.6, 1.36, 0], [0.6, 1.36, 0], 0.05, S.dark).rod([0.08, 1.34, 0], [0.08, 0.86, 0], 0.012, S.rope).lathe([[0, 0], [0.09, 0], [0.12, 0.18], [0.1, 0.18]], S.oak, [0.08, 0.68, 0]); },
  tv: (m, { style, wood, dark }) => { if (style === "flat") { m.box(1.3, 0.36, 0.38, wood, [0, 0.2, 0], { gloss: 0.6 }).box(1.36, 0.76, 0.05, "#1b1a20", [0, 0.86, -0.02], { gloss: 0.9 }).pane(1.28, 0.68, [0, 0.87, 0.02], 0.02); m.light = new THREE.Vector3(0, 0.9, 0.8); return; } for (const s of [-1, 1]) m.rod([s * 0.34, 0.3, 0.1], [s * 0.42, 0, 0.18], 0.022, dark).rod([s * 0.34, 0.3, -0.1], [s * 0.42, 0, -0.18], 0.022, dark); m.box(0.96, 0.7, 0.46, wood, [0, 0.64, 0], { round: 0.1, gloss: 0.7 }).box(0.7, 0.54, 0.04, "#d9c9a6", [-0.09, 0.66, 0.22], { round: 0.2 }).pane(0.58, 0.43, [-0.09, 0.67, 0.235], 0.03); for (let i = 0; i < 2; i++) m.drum(0.04, 0.03, S.brass, [0.38, 0.8 - i * 0.14, 0.24], { rot: [Math.PI / 2, 0, 0], gloss: 0.9 }); for (let i = 0; i < 4; i++) m.box(0.1, 0.015, 0.02, dark, [0.38, 0.54 - i * 0.04, 0.235]); for (const s of [-1, 1]) m.rod([0, 1.0, -0.05], [s * 0.26, 1.5, -0.1], 0.008, S.steel, 0.9); m.light = new THREE.Vector3(0, 0.9, 0.8); },
  radio: (m, { wood, dark, pale }) => { m.box(0.7, 0.5, 0.36, dark, [0, 0.27, 0], { round: 0.05 }).box(0.64, 0.4, 0.3, wood, [0, 0.72, 0], { round: 0.2, gloss: 0.8 }).ball([0.32, 0.16, 0.15], wood, [0, 0.9, 0], 0.8).glow(block(0.3, 0.08, 0.02, 0.2), [0, 0.62, 0.155]); for (let i = 0; i < 6; i++) m.box(0.022, 0.24, 0.02, pale, [-0.14 + i * 0.056, 0.84, 0.15], { gloss: 0.6 }); for (const s of [-1, 1]) m.drum(0.032, 0.03, S.brass, [s * 0.23, 0.6, 0.16], { rot: [Math.PI / 2, 0, 0], gloss: 0.9 }); },
  cooker: (m, { style }) => { const c = style === "hob" ? "#3a3a44" : "#f0f2f0"; m.box(0.86, 0.86, 0.66, c, [0, 0.45, 0], { round: 0.07, gloss: 0.85 }).box(0.9, 0.05, 0.7, "#c9ced2", [0, 0.9, 0], { gloss: 0.9 }).box(0.62, 0.4, 0.03, "#2b2f38", [0, 0.44, 0.33], { gloss: 0.95, round: 0.1 }).rod([-0.3, 0.7, 0.38], [0.3, 0.7, 0.38], 0.016, S.steel, 1).box(0.86, 0.34, 0.05, c, [0, 1.08, -0.31], { gloss: 0.85 }); for (let i = 0; i < 4; i++) m.ring(0.11, 0.1, S.iron, [(i % 2 - 0.5) * 0.4, 0.935, (Math.floor(i / 2) - 0.5) * 0.32], undefined, 0.6).drum(0.03, 0.03, "#c8362c", [-0.27 + i * 0.18, 0.8, 0.34], { rot: [Math.PI / 2, 0, 0], gloss: 0.8 }); m.jar(0.13, "#c8362c", [-0.2, 0.94, 0.16], "pot", 0.9).jar(0.1, S.steel, [0.2, 0.94, -0.14], "jug", 0.95); },
  sink: (m, { w, wood, pale }) => { const W = w * 0.94; m.box(W, 0.84, 0.6, wood, [0, 0.43, 0], { round: 0.03 }).box(W + 0.05, 0.06, 0.66, "#eef1ef", [0, 0.88, 0], { gloss: 0.9, round: 0.3 }).box(0.5, 0.03, 0.38, "#b9c2c4", [0, 0.912, 0.02], { gloss: 0.95, round: 0.3 }).box(0.44, 0.02, 0.32, "#8fc3d6", [0, 0.925, 0.02], { gloss: 1, round: 0.3 }).rod([0, 0.9, -0.24], [0, 1.16, -0.24], 0.024, S.steel, 1).rod([0, 1.16, -0.24], [0, 1.12, -0.04], 0.022, S.steel, 1); for (const s of [-1, 1]) m.ball([0.05, 0.02, 0.02], S.brass, [s * 0.11, 0.96, -0.24], 0.95).box(W * 0.42, 0.62, 0.025, pale, [s * W * 0.23, 0.42, 0.305], { round: 0.06 }).ball(0.022, S.brass, [s * 0.06, 0.6, 0.33], 0.9); for (let i = 0; i < 4; i++) m.drum(0.09, 0.014, "#f8f4ea", [W * 0.34, 0.92 + i * 0.018, 0.0], { gloss: 0.9 }); },
  fridge: (m) => { m.box(0.8, 1.66, 0.68, "#e9f0ee", [0, 0.86, 0], { round: 0.12, gloss: 0.9 }).box(0.74, 0.02, 0.7, "#b9c5c2", [0, 1.18, 0.0]).box(0.035, 0.26, 0.05, S.steel, [-0.31, 1.36, 0.36], { gloss: 1 }).box(0.035, 0.4, 0.05, S.steel, [-0.31, 0.86, 0.36], { gloss: 1 }); for (let i = 0; i < 4; i++) m.box(0.09, 0.11, 0.012, ["#f3d489", "#f2a0b5", "#a9d3e6", "#ffffff"][i], [0.02 + (i % 2) * 0.16, 1.0 - Math.floor(i / 2) * 0.17, 0.347], { rot: [0, 0, (m.r(i) - 0.5) * 0.3] }); },
  icebox: (m, { wood, pale, dark }) => { m.box(0.8, 1.2, 0.6, wood, [0, 0.66, 0], { round: 0.05, gloss: 0.6 }).legs(0.76, 0.08, 0.56, dark, 0.08).box(0.68, 0.38, 0.03, pale, [0, 1.0, 0.3], { round: 0.06 }).box(0.68, 0.58, 0.03, pale, [0, 0.46, 0.3], { round: 0.06 }); for (const [x, y] of [[0.24, 1.0], [0.24, 0.5]]) m.box(0.12, 0.05, 0.05, S.brass, [x, y, 0.33], { gloss: 0.95 }); for (const y of [1.12, 0.88, 0.68, 0.26]) m.box(0.1, 0.04, 0.02, S.brass, [-0.31, y, 0.32], { gloss: 0.95 }); },
  basket: (m, { q, p }) => {
    const sewing = p.styles?.vat === "dyevat" || p.styles?.stock === "cloth" || p.furnish?.includes("loom"), bread = p.styles?.stock === "bread";
    m.basket(0.33, 0.29, "#c99a55", [0, 0, 0], sewing || bread ? undefined : [pick(FRUIT, q.seed), pick(FRUIT, q.seed + 1)]);
    if (bread) {
      wares(m, -0.16, 0.18, 0.204, -0.108, q.seed, 0.18, shopFixture(p.styles));
      wares(m, -0.16, 0.18, 0.22, 0.112, q.seed + 1, 0.18, shopFixture(p.styles));
    } else if (sewing) {
      for (let i = 0; i < 4; i++) {
        const x = i === 3 ? 0 : Math.cos(i * 2.1) * 0.14, z = i === 3 ? 0 : Math.sin(i * 2.1) * 0.14, y = i === 3 ? 0.45 : 0.298, c = C(pick(CLOTH, q.seed + 2 * i));
        m.ball(0.116, c, [x, y, z], 0.04).ring(0.115, 0.08, c.multiplyScalar(0.72), [x, y, z], [0.8, i, 0], 0.04);
      }
      for (const s of [-1, 1]) m.rod([0.08, 0.2, -0.08], [0.25 + s * 0.08, 0.62, -0.08], 0.012, S.pale);
    } else m.ring(0.306, 0.067, "#b77f41", [0, 0.29, 0], [0, 0.26, 0], 0.1);
  },
  sacks: (m, { q, w, p }) => {
    if (q.containerFamily === "rice-bale") return riceBales(m, m.r(4) < 0.35);
    if (q.containerFamily === "taru") {
      for (let i = 0; i < Math.round(w); i++) m.barrel(0.375, 0.628, S.pale, [i + 0.5 - w / 2, 0, 0], "#a88451", true);
      return;
    }
    const flour = p.styles?.stock === "bread", n = Math.max(2, Math.round(w * 2)), open = q.seed % n;
    for (let i = 0; i < n; i++) {
      const s = i === open ? 0.242 : 0.25 + m.r(i + 7) * 0.05, x = (i + 0.5) * w / n - w / 2, z = i === open ? 0.14 : -0.12;
      m.sack(s, pick(["#d6b579", "#e1cea0", "#bc965d"], q.seed + i), [x, 0, z], i === open ? flour ? "#faf1d9" : "#eaba63" : undefined, q.containerFamily === "andean-sack" ? "#b63132" : undefined);
      if (i !== open) continue;
      m.jar(0.077, S.pale, [x, 0.423, z], "bowl").rod([x, 0.435, z], [x + 0.15, 0.61, z - 0.11], 0.018, S.oak);
      m.heap([x * 0.68, 0.016, z + 0.255], 0.076, 0.018, 11, [flour ? "#f3e5c8" : "#eabe67"], 0.1);
    }
  },
  crate: (m, { q, w, wood }) => { m.crate(0.66, 0.5, 0.56, wood, [w > 1.4 ? -0.36 : 0, 0, 0], q.seed % 2 ? FRUIT : undefined); if (w > 1.4) m.crate(0.6, 0.44, 0.52, C(wood).multiplyScalar(1.12), [0.36, 0, 0.02]); if (q.seed % 3 === 0 && !(q.seed % 2)) m.crate(0.5, 0.36, 0.44, C(wood).multiplyScalar(0.9), [w > 1.4 ? -0.32 : 0.03, 0.5, 0]); },
  firewood: (m, { w, wood, dark }) => {
    const W = Math.min(1.2, w * 0.9), n = Math.floor(W / 0.17);
    for (const z of [-0.18, 0.18]) m.box(W, 0.054, 0.075, dark, [0, 0.027, z]);
    for (let row = 0; row < 4; row++) for (let i = 0; i < n - row; i++) {
      const k = i + row * n, x = (i - (n - row - 1) / 2) * 0.17, y = 0.139 + row * 0.145, end = 0.21 + m.r(k) * 0.15;
      m.rod([x, y, -0.24 - m.r(k + 16) * 0.11], [x, y, end], 0.086, (i + row) % 3 ? wood : dark, 0.05)
        .drum(0.072, 0.012, m.r(k + 8) > 0.4 ? "#e6ba81" : "#ce965e", [x, y, end], { rot: [Math.PI / 2, 0, 0], gloss: 0.06 });
      if (m.r(k) > 0.51) m.drum(0.036, 0.014, "#ad7545", [x + 0.009, y, end + 0.003], { rot: [Math.PI / 2, 0, 0], gloss: 0.06 });
    }
  },
  pack: (m) => { m.sack(0.26, "#a5764a").box(0.3, 0.16, 0.06, "#7a5232", [0, 0.2, 0.22], { round: 0.3 }).drum(0.09, 0.56, "#c8403a", [0, 0.56, -0.04], { rot: [0, 0, Math.PI / 2], gloss: 0.05 }); },
  coolamon: (m) => { m.ball([0.36, 0.12, 0.17], S.oak, [0, 0.08, 0], 0.3).ball([0.31, 0.06, 0.13], "#5b3a22", [0, 0.16, 0], 0.05).heap([0, 0.12, 0], 0.16, 0.035, 18, ["#8a4a24", "#c98a4c"]); },
  hides: (m, { w }) => { m.wall = true; m.box(w * 0.7, 1.0, 0.03, "#b98a5c", [0, 1.36, 0.04], { round: 0.45, gloss: 0.05 }); for (const s of [-1, 1]) { m.box(0.2, 0.34, 0.03, "#b98a5c", [s * w * 0.34, 1.76, 0.04], { round: 0.4, rot: [0, 0, s * -0.6], gloss: 0.05 }).box(0.2, 0.34, 0.03, "#b98a5c", [s * w * 0.32, 0.92, 0.04], { round: 0.4, rot: [0, 0, s * 0.6], gloss: 0.05 }); } m.ball([w * 0.2, 0.3, 0.012], "#e6cfa6", [0, 1.36, 0.06], 0.03); },
  horns: (m, { wood }) => { m.wall = true; m.box(0.26, 0.34, 0.05, wood, [0, 1.6, 0.03], { round: 0.3, gloss: 0.5 }).ball([0.09, 0.12, 0.07], "#efe6d2", [0, 1.6, 0.1]); for (const s of [-1, 1]) { let p: P3 = [s * 0.07, 1.68, 0.1]; for (let i = 1; i < 7; i++) { const n: P3 = [s * (0.07 + Math.sin(i * 0.34) * 0.36), 1.68 + i * 0.075, 0.1 + i * 0.01]; m.rod(p, n, 0.034 - i * 0.004, "#a5845c", 0.4); if (i % 2 === 0) m.rod(n, [n[0] + s * 0.05, n[1] + 0.15, n[2] + 0.05], 0.016, "#c9ab80", 0.4, 0.4); p = n; } } },
  tally: (m) => { m.wall = true; m.box(0.8, 0.56, 0.04, S.oak, [0, 1.5, 0.03]).box(0.7, 0.46, 0.045, "#2e3b36", [0, 1.5, 0.032], { gloss: 0.05 }); for (let i = 0; i < 14; i++) m.box(0.012, 0.09, 0.05, "#f3f0e6", [-0.28 + (i % 7) * 0.085 + (i % 5 === 4 ? -0.02 : 0), 1.6 - Math.floor(i / 7) * 0.16, 0.034], { rot: [0, 0, i % 5 === 4 ? 0.9 : 0] }); },
  votive: (m, { style, w }) => { m.wall = true; const g = /gold|saints|icon/.test(style) ? "#e8bf48" : "#c98a5c"; m.box(w * 0.8, 0.07, 0.3, S.oak, [0, 1.1, 0.15]); for (let i = 0, n = Math.max(2, Math.round(w * 2.4)); i < n; i++) { const x = -w * 0.34 + (i * w * 0.68) / Math.max(1, n - 1); m.lathe([[0.08, 0], [0.05, 0.12], [0.07, 0.24], [0.03, 0.3]], i % 2 ? g : C(g).multiplyScalar(0.8), [x, 1.13, 0.14], 1, 0.8).ball(0.045, i % 2 ? g : "#d9a27c", [x, 1.47, 0.14], 0.7); if (i % 2) candle(m, [x + 0.1, 1.13, 0.22], 0.08); } },
  effigy: (m, { fine }) => { const g = fine ? "#e8bf48" : "#b0743f"; m.lathe([[0.32, 0], [0.32, 0.3], [0.26, 0.36]], "#b5ac9f").lathe([[0.18, 0], [0.13, 0.3], [0.2, 0.62], [0.08, 0.76]], g, [0, 0.36, 0], 1, 0.6).ball([0.13, 0.17, 0.13], g, [0, 1.28, 0], 0.6); for (const s of [-1, 1]) m.rod([s * 0.19, 0.94, 0], [s * 0.24, 0.64, 0.12], 0.05, g, 0.6).rod([s * 0.24, 0.64, 0.12], [s * 0.05, 0.62, 0.2], 0.045, g, 0.6).ball([0.025, 0.02, 0.02], "#fffaf0", [s * 0.05, 1.32, 0.12]); candle(m, [-0.24, 0.3, 0.2], 0.1); },
  standard: (m, { style, acc }) => { m.lathe([[0.2, 0], [0.18, 0.06], [0.04, 0.12]], S.dark).rod([0, 0.08, 0], [0, 2.1, 0], 0.028, S.brass, 0.8).box(0.6, 0.03, 0.03, S.brass, [0, 1.9, 0], { gloss: 0.9 }).weave(() => m.box(0.52, 0.86, 0.02, acc, [0, 1.46, 0.02], { gloss: 0.04 }).box(0.42, 0.72, 0.025, C(acc).multiplyScalar(0.7), [0, 1.48, 0.02], { gloss: 0.04 })); const g = "#f3c94e"; if (/crescent/.test(style)) m.ring(0.13, 0.2, g, [0, 1.5, 0.04], [0, 0, 0], 0.9); else if (/sun|star|disc/.test(style)) { m.drum(0.11, 0.03, g, [0, 1.5, 0.04], { rot: [Math.PI / 2, 0, 0], gloss: 0.95 }); for (let i = 0; i < 8; i++) m.box(0.03, 0.09, 0.02, g, [Math.sin(i * 0.785) * 0.18, 1.5 + Math.cos(i * 0.785) * 0.18, 0.04], { rot: [0, 0, -i * 0.785], gloss: 0.95 }); } else m.box(0.2, 0.2, 0.03, g, [0, 1.5, 0.04], { rot: [0, 0, 0.785], gloss: 0.95 }); m.ball(0.06, g, [0, 2.16, 0], 0.95); },
  guardian: (m, { style }) => { const red = /dvara/.test(style), c = /shishi/.test(style) ? "#5ea684" : red ? "#b5563c" : "#b5ac9f"; m.box(0.6, 0.3, 0.6, "#a59d90", [0, 0.15, 0], { round: 0.08 }).ball([0.24, 0.26, 0.24], c, [0, 0.56, -0.05], 0.5).ball([0.2, 0.2, 0.18], c, [0, 0.92, 0.06], 0.5).ball([0.11, 0.09, 0.09], c, [0, 0.86, 0.22], 0.5); for (let i = 0; i < 10; i++) m.ball(0.07, C(c).multiplyScalar(0.82), [Math.cos(i * 0.63) * 0.19, 0.94 + Math.sin(i * 0.63) * 0.18, 0.0], 0.5); for (const s of [-1, 1]) m.rod([s * 0.15, 0.56, 0.12], [s * 0.16, 0.32, 0.2], 0.065, c, 0.5).ball([0.03, 0.03, 0.02], "#fffaf0", [s * 0.08, 0.97, 0.22]).ball([0.015, 0.018, 0.02], S.soot, [s * 0.08, 0.97, 0.235]); },
  pulpit: (m, { style, wood, dark, pale, acc }) => { if (style === "minbar") { for (let i = 0; i < 7; i++) m.box(0.7, 0.2 + i * 0.2, 0.24, wood, [0, 0.1 + i * 0.1, 0.7 - i * 0.24], { round: 0.04 }).box(0.6, 0.02, 0.22, acc, [0, 0.21 + i * 0.2, 0.7 - i * 0.24], { gloss: 0.03 }); for (const s of [-1, 1]) { m.box(0.05, 0.6, 0.05, dark, [s * 0.34, 1.7, -0.78]).box(0.06, 0.05, 1.9, pale, [s * 0.36, 1.05, -0.1], { rot: [0.7, 0, 0] }); } m.cone(0.44, 0.6, acc, [0, 2.0, -0.7], { sides: 4 }).ball(0.06, S.brass, [0, 2.66, -0.7], 0.95); return; } m.lathe([[0.16, 0], [0.14, 0.7], [0.5, 1.0]], dark, [0, 0, 0], 1, 0.4, undefined, 8).lathe([[0.5, 0], [0.52, 0.7], [0.56, 0.74], [0.48, 0.76], [0.44, 0.06]], wood, [0, 0.98, 0], 1, 0.4, undefined, 8).box(0.44, 0.04, 0.3, acc, [0, 1.78, 0.42], { rot: [0.4, 0, 0] }).lathe([[0.7, 0], [0.62, 0.12], [0.1, 0.3], [0, 0.4]], wood, [0, 2.36, 0], 1, 0.4, undefined, 8); },
  lectern: (m, { wood, dark, pale }) => { m.lathe([[0.24, 0], [0.22, 0.06], [0.06, 0.12], [0.055, 0.86]], dark, [0, 0, 0], 1, 0.4).box(0.56, 0.05, 0.42, wood, [0, 1.0, 0], { rot: [0.46, 0, 0], gloss: 0.5 }).box(0.56, 0.05, 0.05, pale, [0, 0.9, 0.2]); for (const s of [-1, 1]) m.box(0.23, 0.05, 0.32, "#fbf5e4", [s * 0.12, 1.05, 0.01], { rot: [0.46, 0, s * 0.1], gloss: 0.05 }); for (let i = 0; i < 10; i++) m.box(0.16, 0.006, 0.012, S.soot, [i < 5 ? -0.12 : 0.12, 1.12 - (i % 5) * 0.022, -0.09 + (i % 5) * 0.045], { rot: [0.46, 0, 0] }); },
  machine: (m, { style, wood, w }) => { if (/typewriter|desk-high/.test(style)) { m.box(1.0, 0.06, 0.56, wood, [0, 0.72, 0], { gloss: 0.6 }).legs(0.96, 0.7, 0.52, S.dark, 0.06).box(0.4, 0.14, 0.34, "#2b2d36", [0, 0.82, 0], { round: 0.16, gloss: 0.8 }).rod([-0.24, 0.96, -0.08], [0.24, 0.96, -0.08], 0.04, S.soot).box(0.26, 0.24, 0.01, "#fffaf0", [0, 1.08, -0.09]); for (let i = 0; i < 18; i++) m.drum(0.017, 0.02, "#f3ead6", [-0.14 + (i % 6) * 0.056, 0.87 - Math.floor(i / 6) * 0.018, 0.04 + Math.floor(i / 6) * 0.05]); return; } if (/growbed|hydroponic/.test(style)) { m.box(w * 0.94, 0.5, 0.7, "#eef1ef", [0, 0.26, 0], { gloss: 0.7 }); for (let i = 0; i < Math.round(w * 3); i++) m.bush([-w * 0.4 + i * 0.32, 0.62, 0], [0.14, 0.14, 0.24], "#1d6b34", "#9ad65a", 26); m.box(w * 0.94, 0.05, 0.5, "#3a3d46", [0, 1.4, 0]).glow(block(w * 0.86, 0.03, 0.36, 0.2), [0, 1.36, 0]); return; } m.box(w * 0.9, 0.5, 0.7, "#3f5f52", [0, 0.26, 0], { gloss: 0.6 }).drum(0.36, 0.14, "#c8362c", [w * 0.2, 0.9, 0], { rot: [Math.PI / 2, 0, 0], gloss: 0.7 }).ring(0.38, 0.12, S.iron, [w * 0.2, 0.9, 0], [0, 0, 0], 0.7).drum(0.2, w * 0.5, S.steel, [-w * 0.14, 0.72, 0], { rot: [0, 0, Math.PI / 2], gloss: 0.9 }); for (let i = 0; i < 5; i++) m.drum(0.04, 0.03, S.brass, [-w * 0.34 + i * 0.13, 0.36, 0.36], { rot: [Math.PI / 2, 0, 0], gloss: 0.95 }); },
  mainframe: (m, { w }) => { const n = Math.max(1, Math.round(w / 0.8)); for (let i = 0; i < n; i++) { const x = -w / 2 + ((i + 0.5) * w) / n; m.box(w / n - 0.05, 1.7, 0.66, "#c9d3d6", [x, 0.87, 0], { gloss: 0.6, round: 0.04 }).box(w / n - 0.14, 0.62, 0.03, "#22303f", [x, 1.28, 0.33], { gloss: 0.95 }); for (const s of [-1, 1]) m.drum(0.12, 0.03, "#e9e4d4", [x + s * 0.15, 1.36, 0.36], { rot: [Math.PI / 2, 0, 0] }).drum(0.04, 0.04, "#c8362c", [x + s * 0.15, 1.36, 0.37], { rot: [Math.PI / 2, 0, 0] }); for (let k = 0; k < 12; k++) m.glow(block(0.035, 0.035, 0.02, 0.2), [x - 0.2 + (k % 6) * 0.08, 0.86 - Math.floor(k / 6) * 0.09, 0.34]); } },
  elevator: (m) => { m.wall = true; for (const s of [-1, 1]) m.box(0.46, 1.96, 0.06, S.brass, [s * 0.235, 1, 0.05], { gloss: 0.85, round: 0.02 }).box(0.34, 1.7, 0.07, "#b98a3c", [s * 0.235, 1, 0.052], { gloss: 0.8, round: 0.03 }); m.box(1.2, 0.2, 0.1, "#3a3036", [0, 2.12, 0.05]).glow(block(0.3, 0.1, 0.04, 0.2), [0, 2.12, 0.1]); },
  nestbox: (m, { w, wood }) => { for (let i = 0; i < Math.max(2, Math.round(w * 2)); i++) { const x = -w / 2 + 0.26 + i * 0.46; m.box(0.44, 0.4, 0.44, wood, [x, 0.6, 0]).box(0.34, 0.28, 0.05, S.soot, [x, 0.6, 0.2], { gloss: 0 }).box(0.32, 0.1, 0.1, S.straw, [x, 0.5, 0.2], { gloss: 0.03 }).ball([0.05, 0.06, 0.05], "#f6ead6", [x, 0.58, 0.22], 0.4); } m.box(w * 0.96, 0.4, 0.4, S.dark, [0, 0.2, 0]); },
  roost: (m, { w, wood }) => { for (const [y, z] of [[0.4, 0.2], [0.75, 0], [1.1, -0.2]]) m.rod([-w * 0.44, y, z], [w * 0.44, y, z], 0.03, wood); for (const s of [-1, 1]) m.rod([s * w * 0.4, 0, 0.36], [s * w * 0.4, 1.3, -0.3], 0.035, S.dark); },
  manger: (m, { w, wood }) => { m.box(w * 0.9, 0.34, 0.5, wood, [0, 0.5, 0], { round: 0.1 }); for (const s of [-1, 1]) m.rod([s * w * 0.36, 0, -0.2], [s * w * 0.36, 0.5, 0.2], 0.04, S.dark).rod([s * w * 0.36, 0, 0.2], [s * w * 0.36, 0.5, -0.2], 0.04, S.dark); for (let i = 0; i < 26; i++) m.rod([(m.r(i) - 0.5) * w * 0.8, 0.66, (m.r(i + 30) - 0.5) * 0.4], [(m.r(i) - 0.5) * w * 0.8 + 0.12, 0.74 + m.r(i + 60) * 0.1, (m.r(i + 30) - 0.5) * 0.5], 0.014, i % 2 ? "#e3c463" : "#c9a548", 0.03); },
  sipapu: (m) => { m.kerb(0.17, 8, 0.07, 0.05, "#a59d90").drum(0.14, 0.012, S.soot, [0, 0.0, 0], { gloss: 0 }); },
  clutter: (m, { q, item: i }) => { const x = (m.r(3) - 0.5) * 0.3, z = (m.r(4) - 0.5) * 0.3;
    if (i === "cloth") return wares(m, x - 0.19, x + 0.19, 0, z, q.seed, 0.23, "cloth");
    if (i === "bottles") return wares(m, x - 0.21, x + 0.21, 0, z, q.seed, 0.32, "bottles");
    if (i === "shards" || i === "grain") {
      const grain = i === "grain";
      for (let k = 0; k < (grain ? 13 : 5); k++) {
        const r = grain ? 0.014 : 0.037, t = 0.22 * m.r(k);
        m.drum(r + r * m.r(k + 2), 0.016, grain ? "#e8bf6e" : k % 2 ? S.clay : "#8d462d", [x + t * Math.cos(k * 2.4), 0.003, z + t * Math.sin(k * 2.4)], { sides: grain ? 6 : 3, gloss: 0.07 });
      }
      return;
    }
    if (i === "potted-herb") {
      m.jar(0.125, S.clay, [x, 0, z], "pot").bush([x, 0.21, z], [0.16, 0.124, 0.15], "#3a622a", "#93b83c", 16);
      return;
    }
    if (i === "pot" || i === "bowl") {
      m.jar(0.15, pick(POTS, q.seed), [x, 0, z], i);
      if (i === "bowl") m.rod([x, 0.035, z], [x + 0.214, 0.16, z - 0.078], 0.013, S.oak);
      return;
    }
    if (i === "cup" || i === "tea-set") {
      if (i === "tea-set") m.box(0.58, 0.024, 0.33, S.dark, [x, 0.012, z], { round: 0.36 }).jar(0.104, pick(POTS, q.seed), [x + 0.116, 0.024, z], "jug", 0.78);
      for (let k = 0; k < (i === "cup" ? 1 : 2); k++) {
        const cx = x - k * 0.131 - 0.057, cz = z - k * 0.097 + 0.062, y = i === "cup" ? 0 : 0.024;
        m.drum(0.054, 0.085, S.cloth, [cx, y, cz], { taper: 1.17, gloss: 0.76 }).drum(0.05, 0.006, "#763917", [cx, y + 0.084, cz], { gloss: 0.98 });
      }
      return;
    }
    if (/candle/.test(i)) { m.lathe([[0.16, 0], [0.17, 0.02], [0.13, 0.02]], S.brass, [x, 0, z], 1, 0.9); if (!q.snuffed) for (let k = 0; k < 3; k++) candle(m, [x + (k - 1) * 0.07, 0.015, z + (k % 2) * 0.06], 0.12 + k * 0.05); return; } if (/flower/.test(i)) { m.jar(0.1, "#5b8fc0", [x, 0, z], "jar", 0.9).flowers([x, 0.24, z], 0.13, 9, ["#ff7fa8", "#ffd84a", "#ffffff"]); return; } if (/book|letter|scroll|paper/.test(i)) { for (let k = 0; k < 3; k++) m.box(0.28, 0.055, 0.2, pick(BOOKS, q.seed + k * 2), [x, 0.03 + k * 0.055, z], { rot: [0, m.r(k + 8) * 0.9, 0], round: 0.12 }).box(0.26, 0.036, 0.205, "#fbf5e4", [x + 0.008, 0.03 + k * 0.055, z], { rot: [0, m.r(k + 8) * 0.9, 0] }); return; } if (/shoe/.test(i)) { for (const s of [-1, 1]) m.ball([0.055, 0.045, 0.13], "#7a4a2a", [x + s * 0.08, 0.045, z + s * 0.02], 0.5, [0, s * 0.14, 0]).ball([0.045, 0.05, 0.05], "#5b341c", [x + s * 0.08, 0.075, z - 0.06 + s * 0.02], 0.3); return; } if (/toy/.test(i)) { m.box(0.2, 0.12, 0.09, "#c8362c", [x, 0.12, z]).ball([0.05, 0.06, 0.04], "#c8362c", [x + 0.12, 0.22, z]); for (const a of [-1, 1]) for (const b of [-1, 1]) m.drum(0.04, 0.02, "#f0b63a", [x + a * 0.08, 0.04, z + b * 0.055], { rot: [Math.PI / 2, 0, 0] }); return; } if (/yarn/.test(i)) { for (let k = 0; k < 3; k++) m.ball(0.085, pick(CLOTH, q.seed + k), [x + (k - 1) * 0.15, 0.08, z + (k % 2) * 0.1], 0.04).ring(0.084, 0.05, C(pick(CLOTH, q.seed + k)).multiplyScalar(0.75), [x + (k - 1) * 0.15, 0.08, z + (k % 2) * 0.1], [0.6, k, 0], 0.03); return; } if (/block/.test(i)) { for (let k = 0; k < 4; k++) m.box(0.12, 0.12, 0.12, pick(["#c8362c", "#2f62a4", "#f0b63a", "#3f8f5a"], k), [x + (k < 3 ? (k - 1) * 0.15 : 0.06), k < 3 ? 0.06 : 0.18, z], { rot: [0, k * 0.4, 0], round: 0.12 }); return; } for (let k = 0; k < 2; k++) m.jar(0.095, pick(POTS, q.seed + k), [x + k * 0.21, 0, z + k * 0.07], k ? "bowl" : "jug", 0.7); },
};
/** A piece of furniture from its place in the room and what the room asks of it. */
export function furnish(q: Prop, p: RoomParams): Piece {
  const wood = toy(p.wood, 1.28, 1.02), acc = toy(p.accent, 1.4, 1.12), m = new Piece(q.seed % 9973), item = q.item ?? "";
  const k: Ctx = { q, p, w: Math.max(0.6, q.w), d: Math.max(0.6, q.d), style: p.styles?.[q.kind] ?? "", item, wood, dark: C(wood).multiplyScalar(0.6), pale: C(wood).lerp(C("#ffe6b8"), 0.3), acc, acc2: C(acc).offsetHSL(0.42, 0, 0.06), fine: p.finish ?? 1 };
  if (["stock", "display", "shopcounter", "shelf", "bolts", "sacks", "firewood", "clutter", "table", "lowtable", "vat", "basket", "jars", "lantern", "chest", "potrack", "screen", "basin", "broom", "pegs", "frame"].includes(q.kind)) coarser(0.58, () => FURNITURE[q.kind](m, k));
  else FURNITURE[q.kind](m, k);
  if (q.wall) m.wall = true;
  return m;
}
