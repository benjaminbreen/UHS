import * as THREE from "three";
import type { CharacterAppearance } from "../../core/character";
import type { PosedFigure } from "../characters/world";
import { frameCount, poseTiming } from "../characters/poses";
import { ball, block, Build, clay, cone, join, part, ring, tube, turned } from "./clay";
import { fidget, keys, posed, still, type Key, type Moment } from "./moves";
import { hash, seedOf, toy } from "./pixels";
import { toolsFor } from "./tools";

const [HIPS, CHEST, HEAD, ARM_L, ARM_R, HAND_L, HAND_R, LEG_L, LEG_R, EYES, SHIN_L, SHIN_R, FOOT_L, FOOT_R, PALM_L, PALM_R, BROW_L, BROW_R, MOUTH, MAW, GLEE, HAT, HAIR, HEM, CAPE] = Array.from({ length: 25 }, (_, i) => i);
/** Joint positions at rest: a big head on a small body, three heads tall. */
const REST: [number, number, number, number][] = [
  [0, 0.42, 0, -1], [0, 0.56, 0, HIPS], [0, 0.88, 0, CHEST], [0.2, 0.82, 0, CHEST], [-0.2, 0.82, 0, CHEST], [0.255, 0.64, 0, ARM_L], [-0.255, 0.64, 0, ARM_R], [0.095, 0.4, 0, HIPS], [-0.095, 0.4, 0, HIPS], [0, 1.19, 0.33, HEAD],
  [0.097, 0.225, 0, LEG_L], [-0.097, 0.225, 0, LEG_R], [0.098, 0.075, 0, SHIN_L], [-0.098, 0.075, 0, SHIN_R], [0.274, 0.5, 0, HAND_L], [-0.274, 0.5, 0, HAND_R], [0.135, 1.29, 0.318, HEAD], [-0.135, 1.29, 0.318, HEAD], [0, 1.048, 0.327, HEAD], [0, 1.04, 0.32, HEAD], [0, 1.19, 0.33, HEAD],
  [0, 1.28, -0.02, HEAD], [0, 1.2, -0.28, HEAD], [0, 0.5, 0, HIPS], [0, 0.84, -0.14, CHEST],
];
const THIGH = 0.175, SHIN = 0.15;
const SKIN_GLOSS = 0.5, CLOTH = 0.16, LEATHER = 0.55, METAL = 0.95;
let resin: THREE.MeshStandardMaterial | undefined;
const material = () => (resin ??= clay({ vertex: true, gloss: true, snow: false, rim: true, double: true }));

/** Bends from one joint to the next between two heights. */
const bending = (upper: number, lower: number, from: number, to: number) => (_x: number, y: number): [number, number][] => { const k = Math.min(1, Math.max(0, (from - y) / (from - to))); return [[upper, 1 - k], [lower, k]]; };
/** Skirts follow both legs, more toward the hem, and swing a little of themselves. */
const skirtBlend = (top: number, hem: number, follow: number) => (x: number, y: number): [number, number][] => {
  const t = Math.min(1, Math.max(0, (top - y) / (top - hem))) * follow, side = Math.min(1, Math.max(0, 0.5 + x * 2.4));
  return [[HIPS, 1 - t], [LEG_L, t * side * 0.78], [LEG_R, t * (1 - side) * 0.78], [HEM, t * 0.22]];
};

function headgear(b: Build, a: CharacterAppearance) {
  const w = a.wearing, kind = w.headwear, c = toy(w.headColor ?? w.trim ?? "#8a5a36", 1.15, 1.02), trim = toy(w.trim ?? "#e0b45a", 1.15, 1.05), straw = new THREE.Color("#e8c069"), Y = 1.24;
  const seat = COVERS.has(kind) || kind === "bonnet" ? HEAD : HAT, h = (g: THREE.BufferGeometry) => b.add(seat, g), dome = (r: number, y: number, tall: number, colour: THREE.Color | string, gloss = CLOTH, cut = 1.45, back = 0.12) => h(part(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, cut), colour, [0, y, -0.015], [-back, 0, 0], [r, tall, r], gloss));
  const brim = (r: number, y: number, colour: THREE.Color | string, thick = 0.035, sag = 0) => h(part(turned([[0.2, 0], [r * 0.7, -sag * 0.4], [r, -sag], [r, thick - sag], [r * 0.7, thick - sag * 0.4], [0.2, thick]], 24), colour, [0, y, -0.035], [-0.2, 0, 0], 1, 0.2));
  const crown = (r1: number, r2: number, y: number, tall: number, colour: THREE.Color | string, gloss = CLOTH) => h(part(turned([[r2 * 1.02, 0], [r2, tall * 0.2], [r1, tall * 0.92], [r1 * 0.86, tall], [0, tall]], 20), colour, [0, y, -0.04], [-0.2, 0, 0], 1, gloss));
  const drape = (colour: THREE.Color, low: number, wide: number) => {
    dome(0.415, Y - 0.03, 0.4, colour, CLOTH, 1.62, 0.4);
    b.add(HEAD, part(new THREE.CylinderGeometry(0.4, wide, 0.5 + low, 20, 5, true, Math.PI * 0.3, Math.PI * 1.4), colour, [0, Y - 0.24 - low / 2, -0.03], [0, 0, 0], 1, CLOTH, colour.clone().multiplyScalar(1.08)), bending(HEAD, HAIR, Y - 0.05, Y - 0.6));
  };
  switch (kind) {
    case "none": break;
    case "band": case "fillet": h(part(ring(0.09, 24), kind === "fillet" ? "#f0c24a" : c, [0, Y + 0.06, 0], [Math.PI / 2 - 0.14, 0, 0], [0.375, 0.365, 0.4], kind === "fillet" ? METAL : 0.3)); break;
    case "plume": h(part(ring(0.09, 24), c, [0, Y + 0.06, 0], [Math.PI / 2 - 0.14, 0, 0], [0.375, 0.365, 0.4], 0.3)); for (let i = -2; i <= 2; i++) h(part(ball(8, 8), i % 2 ? trim : c, [i * 0.07, Y + 0.5 - Math.abs(i) * 0.05, -0.2], [-0.3, 0, -i * 0.24], [0.05, 0.24, 0.025], 0.4)); break;
    case "conical": h(part(turned([[0, 0.34], [0.08, 0.31], [0.5, 0.02], [0.52, 0], [0.48, 0], [0, 0.2]], 26), "#c9973f", [0, Y + 0.13, -0.01], [-0.08, 0, 0], 1, 0.15, "#efc56a")); break;
    case "brimmed": brim(0.5, Y + 0.1, w.headColor ? c : straw, 0.045, 0.06); h(part(turned([[0.37, 0], [0.355, 0.16], [0.31, 0.27], [0.2, 0.32], [0, 0.31]], 24), w.headColor ? c : straw, [0, Y + 0.11, -0.02], [-0.1, 0, 0], 1, 0.15)); h(part(tube(0.985, 1, 26), trim, [0, Y + 0.165, -0.025], [-0.1, 0, 0], [0.372, 0.08, 0.372], 0.3)); break;
    case "fedora": brim(0.5, Y + 0.12, c, 0.035, 0.03); crown(0.25, 0.33, Y + 0.13, 0.26, c); h(part(ring(0.1, 22), "#2a2230", [0, Y + 0.18, -0.02], [Math.PI / 2 - 0.1, 0, 0], [0.335, 0.335, 0.4], 0.3)); break;
    case "bowler": brim(0.45, Y + 0.12, "#2b2630", 0.04, -0.03); dome(0.345, Y + 0.14, 0.32, "#2b2630", 0.5, 1.6); break;
    case "top-hat": brim(0.47, Y + 0.14, "#23202b", 0.04, -0.03); crown(0.3, 0.3, Y + 0.15, 0.46, "#23202b", 0.6); break;
    case "fez": crown(0.23, 0.3, Y + 0.14, 0.27, w.headColor ? c : "#c8322f"); h(part(tube(), "#2a2230", [0.12, Y + 0.38, -0.05], [0, 0, 0.5], [0.014, 0.2, 0.014])); break;
    case "cap": case "flat-cap": case "ball-cap": dome(0.405, Y + 0.02, 0.36, c, CLOTH, 1.5); if (kind !== "cap") h(part(ball(16, 8), c, [0, Y + 0.09, 0.36], [0.2, 0, 0], [0.25, 0.028, 0.18], 0.2)); else h(part(ring(0.13, 22), c.clone().multiplyScalar(0.85), [0, Y + 0.07, -0.02], [Math.PI / 2 - 0.16, 0, 0], [0.385, 0.385, 0.42], CLOTH)); break;
    case "turban": for (let i = 0; i < 4; i++) h(part(ring(0.3, 22), i % 2 ? c.clone().multiplyScalar(1.12) : c, [0, Y + 0.1 + i * 0.085, -0.02], [Math.PI / 2 - 0.18 + (i % 2 ? 0.16 : -0.1), 0, 0], [0.345 - i * 0.045, 0.345 - i * 0.045, 0.36], CLOTH)); dome(0.25, Y + 0.24, 0.24, c); break;
    case "hood": drape(c, 0, 0.36); h(part(cone(14), c, [0, Y + 0.33, -0.2], [-0.8, 0, 0], [0.17, 0.3, 0.17], CLOTH)); break;
    case "wrap": dome(0.41, Y, 0.385, c, CLOTH, 1.6); h(part(ball(10, 8), c, [0, Y - 0.02, -0.4], [0, 0, 0], [0.12, 0.1, 0.09], CLOTH)); break;
    case "headscarf": drape(c, 0.02, 0.4); break;
    case "veil": drape(c, 0.24, 0.46); break;
    case "wig": for (let i = 0; i < 9; i++) { const t = (i / 8) * Math.PI + Math.PI; h(part(ball(9, 7), "#efe9dd", [Math.cos(t) * 0.38, Y - 0.1 - (i % 2) * 0.1, Math.sin(t) * 0.26], [0, 0, 0], [0.12, 0.13, 0.12], 0.15)); } dome(0.4, Y, 0.38, "#f4efe4"); break;
    case "helmet": case "nasal": case "visor": case "kettle": case "kabuto": {
      const iron = new THREE.Color(kind === "kabuto" ? "#3a3140" : "#b9c3d1");
      dome(0.415, Y, 0.4, iron, METAL, 1.6);
      if (kind === "nasal") h(part(block(0.07, 0.24, 0.05, 0.3), iron, [0, Y - 0.02, 0.4], [0.05, 0, 0], 1, METAL));
      if (kind === "kettle") brim(0.58, Y + 0.05, iron, 0.03, 0.05);
      if (kind === "kabuto") { h(part(new THREE.CylinderGeometry(0.42, 0.56, 0.24, 20, 1, true, Math.PI * 0.32, Math.PI * 1.36), "#a3302c", [0, Y - 0.1, -0.03], [0, 0, 0], 1, 0.7)); for (const s of [-1, 1]) h(part(block(0.05, 0.36, 0.03, 0.4), "#f0c24a", [s * 0.12, Y + 0.42, 0.24], [0, 0, -s * 0.42], 1, METAL)); }
      if (kind === "helmet") h(part(ring(0.09, 24), iron.clone().multiplyScalar(0.8), [0, Y + 0.03, -0.01], [Math.PI / 2 - 0.12, 0, 0], [0.41, 0.41, 0.4], METAL));
      break;
    }
    case "official-cap": crown(0.27, 0.35, Y + 0.12, 0.24, "#27222f", 0.4); for (const s of [-1, 1]) h(part(block(0.34, 0.07, 0.03, 0.4), "#27222f", [s * 0.48, Y + 0.16, -0.14], [0, 0, s * 0.06], 1, 0.4)); break;
    case "boater": brim(0.5, Y + 0.13, "#f0d28a", 0.045); crown(0.33, 0.33, Y + 0.15, 0.19, "#f3d891"); h(part(tube(1, 1, 24), trim, [0, Y + 0.215, -0.03], [-0.1, 0, 0], [0.337, 0.07, 0.337], 0.3)); break;
    case "capotain": case "gat": { const c2 = kind === "gat" ? "#26222c" : "#2b2733"; brim(kind === "gat" ? 0.56 : 0.48, Y + 0.13, c2, 0.035, 0.01); crown(kind === "gat" ? 0.19 : 0.23, kind === "gat" ? 0.22 : 0.33, Y + 0.14, kind === "gat" ? 0.36 : 0.44, c2, 0.35); h(part(tube(0.97, 1, 24), kind === "gat" ? "#3a3440" : "#8a5a36", [0, Y + 0.205, -0.03], [-0.1, 0, 0], [kind === "gat" ? 0.225 : 0.33, 0.085, kind === "gat" ? 0.225 : 0.33], 0.4)); if (kind === "capotain") h(part(block(0.1, 0.1, 0.03, 0.3), "#f2c14e", [0, Y + 0.24, 0.3], [-0.1, 0, 0], 1, METAL)); break; }
    case "tricorne": case "bicorne": { crown(0.29, 0.35, Y + 0.12, 0.2, "#2b2733", 0.3); const n = kind === "tricorne" ? 3 : 2; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2 + (n === 3 ? Math.PI / 6 : 0); h(part(block(n === 3 ? 0.72 : 0.96, 0.24, 0.045, 0.45), "#2b2733", [Math.sin(t) * 0.33, Y + 0.24, Math.cos(t) * 0.33 - 0.02], [0, t, 0], 1, 0.3)); h(part(block(n === 3 ? 0.72 : 0.96, 0.035, 0.06, 0.4), trim, [Math.sin(t) * 0.33, Y + 0.36, Math.cos(t) * 0.33 - 0.02], [0, t, 0], 1, 0.7)); } break; }
    case "cloche": dome(0.42, Y - 0.03, 0.42, c, CLOTH, 1.72); h(part(tube(1, 1, 24), trim, [0, Y + 0.05, -0.02], [-0.14, 0, 0], [0.418, 0.09, 0.418], 0.3)); brim(0.47, Y - 0.05, c, 0.03, 0.05); break;
    case "beret": case "tam": h(part(ball(22, 12), c, [0.06, Y + (kind === "tam" ? 0.2 : 0.23), -0.05], [0, 0, -0.2], kind === "tam" ? [0.46, 0.24, 0.46] : [0.45, 0.14, 0.44], CLOTH)); h(part(tube(1, 1, 22), c.clone().multiplyScalar(0.8), [0, Y + 0.12, -0.01], [-0.12, 0, 0], [0.375, 0.07, 0.375], CLOTH)); if (kind === "beret") h(part(tube(1, 1, 8), c, [0.08, Y + 0.38, -0.05], [0, 0, -0.2], [0.018, 0.07, 0.018])); break;
    case "kerchief": case "bonnet": drape(c, -0.1, 0.4); h(part(ball(10, 7), c, [0, 0.92, 0.24], [0, 0, 0], [0.09, 0.06, 0.06], CLOTH)); if (kind === "bonnet") h(part(new THREE.CylinderGeometry(0.42, 0.55, 0.24, 24, 2, true, Math.PI * 0.55, Math.PI * 1.9 - Math.PI), c, [0, Y + 0.06, 0.24], [Math.PI / 2 - 0.1, Math.PI, 0], 1, CLOTH, c.clone().multiplyScalar(1.12))); break;
    case "pillbox": crown(0.3, 0.32, Y + 0.18, 0.16, c, 0.25); break;
    case "skullcap": dome(0.395, Y + 0.05, 0.35, c, CLOTH, 1.02); h(part(ring(0.05, 26), trim, [0, Y + 0.22, -0.055], [Math.PI / 2 - 0.12, 0, 0], [0.345, 0.345, 0.4], 0.3)); break;
    case "peaked-cap": case "shako": { const tall = kind === "shako"; h(part(turned(tall ? [[0.36, 0], [0.35, 0.34], [0.37, 0.4], [0, 0.42]] : [[0.36, 0], [0.37, 0.08], [0.46, 0.18], [0.44, 0.23], [0, 0.24]], 24), c, [0, Y + 0.1, -0.02], [-0.12, 0, 0], 1, 0.2)); h(part(ball(18, 8), "#1f1b26", [0, Y + 0.09, 0.35], [0.32, 0, 0], [0.25, 0.022, 0.16], 0.9)); h(part(tube(1, 1, 24), tall ? trim : c.clone().multiplyScalar(0.6), [0, Y + 0.14, -0.02], [-0.12, 0, 0], [0.368, 0.07, 0.368], 0.4)); h(part(ball(10, 8), "#f2c14e", [0, Y + (tall ? 0.36 : 0.24), 0.36], [0, 0, 0], 0.05, METAL)); break; }
    case "pith-helmet": dome(0.42, Y + 0.06, 0.4, "#efe0bd", 0.25, 1.5); brim(0.56, Y + 0.06, "#efe0bd", 0.04, 0.07); h(part(tube(1, 1, 24), "#d8c49a", [0, Y + 0.13, -0.02], [-0.1, 0, 0], [0.415, 0.06, 0.415], 0.2)); break;
    case "crown": h(part(tube(1.08, 1, 26), "#f5c542", [0, Y + 0.2, -0.02], [-0.12, 0, 0], [0.33, 0.13, 0.33], METAL)); for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; h(part(cone(5), "#f5c542", [Math.cos(t) * 0.345, Y + 0.33, Math.sin(t) * 0.345 - 0.03], [0, 0, 0], [0.07, 0.18, 0.05], METAL)); h(part(ball(8, 6), i % 2 ? "#d3263a" : "#2f6fd0", [Math.cos(t) * 0.35, Y + 0.2, Math.sin(t) * 0.35 - 0.02], [0, 0, 0], 0.035, 1)); } break;
    case "nemes": drape(toy("#e8b83c", 1, 1), 0.12, 0.44); for (let i = 0; i < 5; i++) h(part(ring(0.05, 26), "#2a55b0", [0, Y + 0.2 - i * 0.13, -0.03 - i * 0.012], [Math.PI / 2 - 0.05, 0, 0], [0.4 - (i === 0 ? 0.05 : 0) + i * 0.012, 0.4 - (i === 0 ? 0.05 : 0) + i * 0.012, 0.42], 0.3)); break;
    case "mian": crown(0.3, 0.33, Y + 0.14, 0.2, "#231f2b", 0.4); h(part(block(0.5, 0.045, 0.98, 0.3), "#231f2b", [0, Y + 0.38, 0], [0.05, 0, 0], 1, 0.5)); for (const z of [-0.46, 0.46]) for (let i = -2; i <= 2; i++) h(part(tube(1, 1, 6), i % 2 ? "#e2553b" : "#f3d27a", [i * 0.09, Y + 0.26, z], [0, 0, 0], [0.012, 0.2, 0.012], 0.8)); break;
    case "kanmuri": case "eboshi": crown(kind === "eboshi" ? 0.2 : 0.24, 0.29, Y + 0.15, kind === "eboshi" ? 0.42 : 0.24, "#231f2b", 0.5); if (kind === "kanmuri") h(part(block(0.12, 0.62, 0.025, 0.4), "#231f2b", [0, Y + 0.44, -0.3], [-0.24, 0, 0], 1, 0.5)); break;
    case "wimple": drape(new THREE.Color("#fbf6ea"), 0.04, 0.4); h(part(ring(0.2, 26), "#fbf6ea", [0, 1.15, 0.03], [0.06, 0, 0], [0.345, 0.345, 0.5], CLOTH)); h(part(ball(16, 10), "#fbf6ea", [0, 0.9, 0.1], [0, 0, 0], [0.24, 0.13, 0.18], CLOTH)); break;
    case "hennin": h(part(cone(20), c, [0, Y + 0.5, -0.24], [-0.6, 0, 0], [0.32, 0.92, 0.32], 0.35)); h(part(new THREE.CylinderGeometry(0.05, 0.3, 1.1, 14, 3, true, Math.PI * 0.6, Math.PI * 0.8), "#fff6ee", [0, Y + 0.24, -0.56], [0.16, 0, 0], 1, CLOTH)); break;
    case "bork": h(part(turned([[0.34, 0], [0.33, 0.4], [0.26, 0.52], [0, 0.54]], 22), "#f7f1e2", [0, Y + 0.12, -0.04], [-0.16, 0, 0], 1, CLOTH)); h(part(block(0.5, 0.72, 0.08, 0.4), "#f7f1e2", [0, Y + 0.12, -0.44], [0.12, 0, 0], 1, CLOTH)); h(part(tube(1, 1, 24), "#e6b84a", [0, Y + 0.14, -0.03], [-0.14, 0, 0], [0.352, 0.09, 0.352], METAL)); break;
    case "dastar": for (let i = 0; i < 6; i++) for (const s of [-1, 1]) h(part(ring(0.26, 22), i % 2 ? c.clone().multiplyScalar(1.12) : c, [0, Y + 0.05 + i * 0.075, -0.03], [Math.PI / 2 - 0.2, s * 0.24, 0], [0.4 - i * 0.045, 0.38 - i * 0.045, 0.34], CLOTH)); dome(0.24, Y + 0.3, 0.24, c); break;
    case "mobcap": dome(0.43, Y + 0.04, 0.42, "#fbf6ea", CLOTH, 1.5, 0.44); for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; h(part(ball(8, 6), "#fffdf6", [Math.cos(t) * 0.42, Y + 0.06 + Math.sin(t) * 0.17, Math.sin(t) * 0.39 - 0.03], [0, 0, 0], [0.085, 0.06, 0.075], CLOTH)); } h(part(tube(1, 1, 24), trim, [0, Y + 0.13, -0.05], [-0.42, 0, 0], [0.41, 0.05, 0.41], 0.3)); break;
    case "bearskin": case "fur-hat": { const tall = kind === "bearskin", f = tall ? new THREE.Color("#28222c") : new THREE.Color("#7a5638"), rows = tall ? 6 : 2; for (let j = 0; j < rows; j++) for (let i = 0; i < 15; i++) { const t = ((i + (j % 2) * 0.5) / 15) * Math.PI * 2, r = tall ? 0.36 - Math.max(0, j - 3) * 0.05 : 0.38; h(part(ball(8, 6), f.clone().multiplyScalar(0.9 + (i % 3) * 0.12), [Math.cos(t) * r, Y + 0.1 + j * 0.1, Math.sin(t) * r - 0.02], [0, 0, 0], 0.105, 0.03)); } if (tall) dome(0.33, Y + 0.44, 0.24, f, 0.03); else dome(0.36, Y + 0.12, 0.32, c, CLOTH, 1.5); break; }
    case "galea": case "morion": { const iron = new THREE.Color(kind === "galea" ? "#d2a24a" : "#b4bfce"); dome(0.42, Y + 0.01, 0.41, iron, METAL, 1.6); if (kind === "galea") { h(part(block(0.7, 0.06, 0.1, 0.4), iron, [0, Y + 0.1, 0.36], [0.2, 0, 0], 1, METAL)); for (const s of [-1, 1]) h(part(block(0.06, 0.3, 0.2, 0.4), iron, [s * 0.38, 1.05, 0.08], [0, 0, s * -0.08], 1, METAL)); for (let i = 0; i < 9; i++) { const t = -0.9 + i * 0.24; h(part(ball(9, 7), "#c9302c", [0, Y + 0.02 + Math.cos(t) * 0.52, Math.sin(-t) * 0.46], [0, 0, 0], [0.05, 0.12, 0.09], 0.1)); } } else { brim(0.52, Y + 0.05, iron, 0.03, -0.09); for (let i = 0; i < 8; i++) { const t = -0.85 + i * 0.24; h(part(ball(8, 6), iron, [0, Y + Math.cos(t) * 0.44, Math.sin(t) * 0.42], [0, 0, 0], [0.025, 0.09, 0.09], METAL)); } } break; }
    case "phrygian": case "chullo": dome(0.41, Y + 0.02, 0.4, c, CLOTH, 1.6); h(part(ball(14, 10), c, [0, Y + 0.4, kind === "phrygian" ? 0.1 : -0.02], [kind === "phrygian" ? 0.7 : 0, 0, 0], [0.16, 0.2, 0.15], CLOTH)); if (kind === "chullo") { for (const s of [-1, 1]) h(part(ball(10, 8), trim, [s * 0.38, 1.05, 0.02], [0, 0, 0], [0.06, 0.18, 0.12], CLOTH)); h(part(tube(1, 1, 24), trim, [0, Y + 0.08, -0.02], [-0.12, 0, 0], [0.415, 0.09, 0.415], CLOTH)); } break;
    case "keffiyeh": drape(toy(w.headColor ?? "#f4ede0", 1.05, 1.05), 0.12, 0.46); for (const y of [0.13, 0.19]) h(part(ring(0.07, 26), "#26222c", [0, Y + y, -0.03], [Math.PI / 2 - 0.1, 0, 0], [0.375, 0.375, 0.42], 0.3)); break;
    case "headtie": dome(0.405, Y, 0.38, c, CLOTH, 1.55); for (const [x, y, z, r] of [[-0.18, 0.4, 0.06, 0.24], [0.2, 0.44, 0.04, 0.25], [0, 0.36, 0.18, 0.2], [0.02, 0.5, -0.08, 0.2]]) h(part(ball(14, 9), x > 0 ? c.clone().multiplyScalar(1.12) : c, [x, Y + y, z], [0.2, 0, x * -1.6], [r, r * 0.7, r * 0.42], 0.25)); break;
    case "jaguar": case "eagle": { const f = new THREE.Color(kind === "jaguar" ? "#e0a03c" : "#8a5a36"); dome(0.45, Y + 0.03, 0.44, f, 0.2, 1.7); if (kind === "jaguar") { for (const s of [-1, 1]) h(part(ball(10, 8), f, [s * 0.28, Y + 0.42, -0.02], [0, 0, 0], [0.1, 0.12, 0.06], 0.2)); for (let i = 0; i < 14; i++) { const t = i * 2.4; h(part(ball(7, 5), "#3a2618", [Math.cos(t) * 0.36, Y + 0.12 + (i / 14) * 0.26, Math.sin(t) * 0.36 - 0.05], [0, 0, 0], 0.045, 0.2)); } h(part(ball(14, 9), f, [0, Y + 0.26, 0.38], [0.2, 0, 0], [0.2, 0.11, 0.15], 0.3)); } else { h(part(cone(8), "#f2b63a", [0, Y + 0.18, 0.5], [1.9, 0, 0], [0.12, 0.34, 0.12], 0.7)); for (let i = -2; i <= 2; i++) h(part(ball(8, 7), i % 2 ? "#f3ead6" : f, [i * 0.1, Y + 0.44, -0.2], [-0.5, 0, -i * 0.2], [0.05, 0.22, 0.02], 0.2)); } break; }
    default: dome(0.4, Y + 0.02, 0.37, c, CLOTH, 1.5);
  }
  if (w.hatTrim === "feather") h(part(ball(8, 8), trim, [0.3, Y + 0.36, -0.12], [-0.5, 0, -0.5], [0.05, 0.26, 0.02], 0.4));
}
const COVERS = new Set(["hood", "headscarf", "veil", "wig", "wrap", "helmet", "kabuto", "wimple", "nemes", "keffiyeh", "kerchief", "dastar", "jaguar", "eagle", "galea"]);
function hairOf(b: Build, a: CharacterAppearance, c: THREE.Color) {
  const w = a.wearing, dress = w.hairdress ?? "none", hat = w.headwear !== "none" && w.headwear !== "band" && w.headwear !== "fillet" && w.headwear !== "plume", Y = 1.2, light = c.clone().multiplyScalar(1.5);
  if (COVERS.has(w.headwear) || w.shroud) return;
  const h = (g: THREE.BufferGeometry) => b.add(HEAD, g), blob = (x: number, y: number, z: number, s: number | [number, number, number], r: [number, number, number] = [0, 0, 0]) => h(part(ball(12, 9), c, [x, y, z], r, s, 0.3, light));
  if (a.hair === "bald" || dress === "shaven") { return; }
  // The cap: low at the nape, a hairline above the brow.
  const cap = new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, dress === "tonsure" ? Math.PI : 1.72), p = cap.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = p.getY(i); if (z > 0.2 && y < 0.42) p.setXYZ(i, p.getX(i) * 0.93, Math.max(y, 0.3 + (1 - z) * 0.1), z * 0.9); }
  cap.computeVertexNormals();
  h(part(cap, c, [0, Y + 0.025, -0.022], [0, 0, 0], [0.392, 0.375, 0.385], 0.42, light));
  const style = a.hair;
  if (!hat) {
    // A fringe of soft locks, and a cowlick so nobody has a helmet of hair.
    if (dress !== "chonmage" && dress !== "queue") for (let i = -2; i <= 2; i++) blob(i * 0.115 + 0.02, Y + 0.24 - Math.abs(i) * 0.05, 0.29 - Math.abs(i) * 0.035, [0.1, 0.075, 0.075], [0.4, 0, i * 0.35 + 0.3]);
    if (style === "curls" || dress === "afro" || dress === "periwig" || dress === "close-curls") for (let i = 0; i < 26; i++) { const y = 1 - (i + 0.5) / 26 * 1.25, r = Math.sqrt(Math.max(0, 1 - y * y)), t = i * 2.4; if (Math.sin(t) * r > 0.55 && y < 0.35) continue; blob(Math.cos(t) * r * 0.36, Y + y * 0.36, Math.sin(t) * r * 0.36 - 0.02, dress === "afro" ? 0.17 : 0.125); }
  } else for (const s of [-1, 1]) blob(s * 0.33, Y - 0.04, 0.12, [0.06, 0.13, 0.1]);
  if (style === "bob" || dress === "bob") h(part(new THREE.CylinderGeometry(0.39, 0.42, 0.3, 22, 2, true, Math.PI * 0.27, Math.PI * 1.46), c, [0, Y - 0.12, -0.02], [0, 0, 0], 1, 0.42));
  if (style === "long" || dress === "heian" || dress === "long" || dress === "locs") { const l = dress === "heian" ? 0.85 : 0.5; b.add(HAIR, part(new THREE.CylinderGeometry(0.375, 0.3, l, 20, 6, true, Math.PI * 0.36, Math.PI * 1.28), c, [0, Y - l / 2 + 0.02, -0.05], [0.06, 0, 0], 1, 0.5, light), bending(HEAD, HAIR, Y - 0.05, Y - 0.38)); }
  if (style === "braid" || dress === "queue" || dress === "tied") for (let i = 0; i < 5; i++) b.add(HAIR, part(ball(12, 9), c, [0, Y - 0.2 - i * 0.105, -0.36 + i * 0.012], [0, 0, 0], [0.085 - i * 0.008, 0.075, 0.08 - i * 0.008], 0.3, light));
  if (dress === "braids") for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.add(HAIR, part(ball(12, 9), c, [s * 0.3, Y - 0.2 - i * 0.1, 0.14], [0, 0, 0], [0.07 - i * 0.006, 0.07, 0.07], 0.3, light));
  if (!hat && (style === "topknot" || dress === "chonmage" || dress === "crest")) { blob(0, Y + 0.41, -0.08, [0.1, 0.12, 0.1]); h(part(ring(0.3, 10), "#d94b3a", [0, Y + 0.345, -0.08], [Math.PI / 2, 0, 0], 0.06, 0.4)); }
  if (!hat && dress === "bun") { blob(0, Y + 0.08, -0.42, 0.155); }
  if (!hat && (dress === "shimada" || dress === "pouf" || dress === "beehive" || dress === "pompadour")) { blob(0, Y + 0.38, -0.08, [0.27, 0.2, 0.25]); blob(0, Y + 0.2, -0.38, 0.17); h(part(tube(), "#f0c24a", [0, Y + 0.36, -0.2], [0, 0, Math.PI / 2 + 0.1], [0.016, 0.8, 0.016], METAL)); }
  if (dress === "side-buns" || dress === "braid-loops") for (const s of [-1, 1]) blob(s * 0.4, Y + 0.05, -0.02, 0.13);
}
function beardOf(b: Build, a: CharacterAppearance, c: THREE.Color) {
  const h = (x: number, y: number, z: number, s: [number, number, number], r: [number, number, number] = [0, 0, 0]) => b.add(HEAD, part(ball(12, 8), c, [x, y, z], r, s, 0.3)), k = a.beard;
  if (k === "none" || k === "stubble") return;
  if (k !== "goatee" && k !== "sideburns" && k !== "chinstrap") for (const s of [-1, 1]) h(s * 0.066, 1.075, 0.338, [k === "handlebar" ? 0.105 : 0.078, 0.028, 0.035], [0, s * 0.3, -s * (k === "handlebar" ? -0.15 : 0.28)]);
  if (k === "short" || k === "long" || k === "forked" || k === "chinstrap") { h(0, 0.955, 0.2, [0.23, k === "long" ? 0.17 : 0.115, 0.16]); for (const s of [-1, 1]) h(s * 0.26, 1.03, 0.14, [0.07, 0.13, 0.12]); }
  if (k === "long") h(0, 0.83, 0.23, [0.13, 0.17, 0.085]);
  if (k === "forked") for (const s of [-1, 1]) h(s * 0.07, 0.83, 0.24, [0.06, 0.14, 0.06], [0, 0, s * 0.2]);
  if (k === "goatee") h(0, 0.955, 0.28, [0.07, 0.1, 0.06]);
  if (k === "sideburns") for (const s of [-1, 1]) h(s * 0.31, 1.08, 0.14, [0.045, 0.13, 0.08]);
}
const FULL = new Set(["long-tunic", "robe", "dress", "open-robe", "gown", "wrap"]);

function figure(a: CharacterAppearance, age: number | undefined, id: string) {
  const b = new Build(), w = a.wearing, skin = toy(a.skin, 1.12, 1.1), rosy = skin.clone().lerp(new THREE.Color("#ff7a66"), 0.3), hair = toy(w.hairDye ?? a.hairColor, 1.15, 1.02), body = toy(w.color, 1.3, 1.1), lower = toy(w.lowerColor ?? w.color, 1.25, 1.08), trim = toy(w.trim ?? "#e8c068", 1.2, 1.08), inner = toy(w.innerColor ?? "#f3ead6", 1.05, 1.06);
  const woman = a.physique?.sex === "female", seed = seedOf(id), g = w.garment, bareTop = g === "none" || g === "loincloth", long = FULL.has(g), wide = 1 + (a.build ?? 0) * 0.07 + (g === "gown" ? 0.05 : 0);
  // Head: a smooth bead with everything set into it.
  b.add(HEAD, part(ball(26, 18), skin, [0, 1.18, 0], [0, 0, 0], [0.372, 0.345, 0.352], SKIN_GLOSS));
  b.add(HEAD, part(ball(14, 10), skin, [0, 1.06, 0.03], [0, 0, 0], [0.3, 0.24, 0.29], SKIN_GLOSS));
  b.add(HEAD, part(ball(10, 8), rosy, [0, 1.118, 0.366], [0, 0, 0], [0.043, 0.036, 0.04], 0.6));
  for (const s of [-1, 1]) {
    b.add(HEAD, part(ball(10, 8), skin.clone().multiplyScalar(0.96), [s * 0.368, 1.14, -0.01], [0, 0, s * 0.2], [0.045, 0.075, 0.055], SKIN_GLOSS));
    b.add(HEAD, part(ball(10, 6), rosy, [s * 0.222, 1.07, 0.272], [0, s * 0.62, 0], [0.056, 0.036, 0.012], 0.4));
    b.add(EYES, part(ball(12, 10), "#15101a", [s * 0.128, 1.185, 0.326], [-0.06, s * 0.34, 0], [0.045, woman ? 0.073 : 0.066, 0.024], 1));
    b.add(EYES, part(ball(7, 6), "#ffffff", [s * 0.128 + 0.013, 1.212, 0.35], [0, 0, 0], [0.0145, 0.018, 0.008], 1));
    b.add(s > 0 ? BROW_L : BROW_R, part(ball(10, 6), a.hair === "bald" ? hair.clone().lerp(skin, 0.3) : hair, [s * 0.135, 1.29, 0.318], [-0.3, s * 0.36, s * -0.12], [0.062, woman ? 0.012 : 0.018, 0.016], 0.3));
    if (woman) b.add(EYES, part(ball(8, 5), "#15101a", [s * 0.168, 1.225, 0.316], [0, s * 0.5, s * 0.6], [0.03, 0.01, 0.012], 0.8));
  }
  // A curve for a smile or, turned over, a frown; an open mouth; and eyes creased shut with laughing.
  const lip = new THREE.Color(w.makeup === "lipstick" || w.makeup === "whitened" ? "#d3263a" : "#8f3c36"), curve = (r: number, thick: number, up: number) => new THREE.TorusGeometry(r, thick, 6, 12, 2.3).rotateZ(-Math.PI / 2 - 1.15 + (up ? Math.PI : 0)).translate(0, up ? -r * 0.7 : r * 0.7, 0);
  b.add(MOUTH, part(curve(woman ? 0.042 : 0.05, 0.0085, 0), lip, [0, 1.048, 0.334], [0.2, 0, 0], 1, 0.6));
  b.add(MAW, part(ball(14, 10), "#5a1420", [0, 1.04, 0.318], [0.2, 0, 0], [0.052, 0.05, 0.022], 0.5)); b.add(MAW, part(ball(10, 7), "#e8707a", [0, 1.016, 0.328], [0.2, 0, 0], [0.032, 0.02, 0.016], 0.6));
  for (const s of [-1, 1]) b.add(GLEE, part(curve(0.044, 0.0125, 1), "#15101a", [s * 0.13, 1.2, 0.338], [-0.06, s * 0.34, 0], 1, 0.8));
  hairOf(b, a, hair);
  beardOf(b, a, hair);
  headgear(b, a);
  if (w.eyewear && w.eyewear !== "none") for (const s of [-1, 1]) b.add(HEAD, part(ring(0.13, 16), "#2a2430", [s * 0.13, 1.185, 0.358], [0, s * 0.3, 0], [0.078, 0.078, 0.078], 0.9));
  if (w.earrings) for (const s of [-1, 1]) b.add(HEAD, part(ball(7, 6), "#f5c542", [s * 0.385, 1.06, 0], [0, 0, 0], 0.026, METAL));

  // Trunk.
  const top = bareTop ? skin : body, chest = turned([[0, 0.38], [0.2, 0.4], [0.215, 0.5], [0.205, 0.64], [0.215, 0.76], [0.175, 0.86], [0.09, 0.905], [0, 0.91]], 20);
  b.add(CHEST, part(chest, top, [0, 0, 0], [0, 0, 0], [wide, 1, wide * 0.84], bareTop ? SKIN_GLOSS : CLOTH), (_x, y) => { const t = Math.min(1, Math.max(0, (y - 0.42) / 0.16)); return [[HIPS, 1 - t], [CHEST, t]]; });
  b.add(CHEST, part(tube(), skin, [0, 0.9, 0], [0, 0, 0], [0.085, 0.1, 0.085], SKIN_GLOSS));
  const robeLike = w.front === "cross" || /open-robe/.test(g) || (g === "robe" && w.front !== "closed");
  if (!bareTop) {
    if (robeLike) for (const s of [-1, 1]) b.add(CHEST, part(block(0.055, 0.34, 0.03, 0.4), s > 0 ? inner : trim, [s * 0.062, 0.76, 0.17 * wide], [-0.14, s * 0.2, s * 0.44], 1, 0.25));
    else b.add(CHEST, part(ring(0.2, 18), trim, [0, 0.888, 0.004], [Math.PI / 2 - 0.12, 0, 0], [0.115, 0.115, 0.13], 0.25));
    if (w.front === "open" || g === "coat" || (w.waistcoat && w.waistcoat !== "none")) { b.add(CHEST, part(block(0.13, 0.4, 0.03, 0.3), inner, [0, 0.67, 0.176 * wide], [-0.04, 0, 0], 1, 0.2)); for (let i = 0; i < 3; i++) b.add(CHEST, part(ball(7, 6), "#f2c14e", [0, 0.6 + i * 0.09, 0.2 * wide], [0, 0, 0], 0.017, METAL)); }
  }
  // Below the waist.
  const legs = w.leggings ?? "none", hem = w.hem === "calf" ? 0.2 : 0.06;
  if (g === "poncho" || w.mantle || (w.shawl && w.shawl !== "none")) b.add(CHEST, part(turned([[0.1, 0.92], [0.24, 0.83], [g === "poncho" ? 0.44 : 0.35, g === "poncho" ? 0.44 : 0.58], [g === "poncho" ? 0.42 : 0.33, g === "poncho" ? 0.42 : 0.57], [0.1, 0.8]], 22), g === "poncho" ? body : trim, [0, 0, 0], [0, 0, 0], [wide, 1, wide * 0.9], CLOTH));
  if (long || w.drape && w.drape !== "none") {
    const flare = g === "gown" || w.silhouette && w.silhouette !== "none" ? 0.46 : g === "dress" ? 0.34 : 0.29, prof: [number, number][] = [[0.19, 0.56], [0.225, 0.44], [flare * 0.86, 0.22], [flare, hem + 0.03], [flare * 0.985, hem], [flare * 0.6, hem + 0.02]];
    b.add(HIPS, part(turned(prof, 24), body.clone().multiplyScalar(0.86), [0, 0, 0], [0, 0, 0], [wide, 1, wide * 0.88], CLOTH, body), skirtBlend(0.5, hem, 0.72));
    b.add(HIPS, part(new THREE.TorusGeometry(flare * 0.985, 0.017, 6, 28), trim, [0, hem + 0.02, 0], [Math.PI / 2, 0, 0], [wide, wide * 0.88, 1], 0.25), skirtBlend(0.5, hem, 0.72));
    if (robeLike) b.add(HIPS, part(block(0.05, 0.42, 0.02, 0.4), trim, [-0.05, 0.3, 0.245 * wide], [-0.12, 0, 0.1], 1, 0.2), skirtBlend(0.5, hem, 0.72));
  } else if (g === "tunic" || g === "skirt" || g === "loincloth" || g === "coat" || bareTop && legs === "none") {
    const low = g === "coat" ? 0.2 : g === "loincloth" || bareTop ? 0.3 : 0.24, c = g === "skirt" || bareTop ? lower : body;
    b.add(HIPS, part(turned([[0.19, 0.54], [0.22, 0.43], [0.3, low + 0.02], [0.29, low], [0.17, low + 0.02]], 22), c.clone().multiplyScalar(0.88), [0, 0, 0], [0, 0, 0], [wide, 1, wide * 0.88], CLOTH, c), skirtBlend(0.48, low, 0.6));
    b.add(HIPS, part(new THREE.TorusGeometry(0.295, 0.014, 6, 26), trim, [0, low + 0.015, 0], [Math.PI / 2, 0, 0], [wide, wide * 0.88, 1], 0.25), skirtBlend(0.48, low, 0.6));
  } else b.add(HIPS, part(ball(16, 10), legs === "none" ? body : lower, [0, 0.42, 0], [0, 0, 0], [0.205 * wide, 0.12, 0.175 * wide], CLOTH));
  if (w.belt && w.belt !== "none") b.add(CHEST, part(tube(1, 1, 22), w.belt === "leather" || w.belt === "wide" ? "#6d3f22" : w.belt === "cord" ? "#e2c58d" : trim, [0, 0.555, 0], [0, 0, 0], [0.222 * wide, w.belt === "obi" ? 0.15 : w.belt === "cord" ? 0.03 : 0.065, 0.19 * wide], w.belt === "leather" ? LEATHER : 0.25)), (w.belt === "leather" || w.belt === "wide") && b.add(CHEST, part(block(0.075, 0.075, 0.02, 0.3), "#f2c14e", [0, 0.555, 0.19 * wide], [0, 0, 0], 1, METAL));
  if (w.belt === "obi") b.add(CHEST, part(ball(12, 8), trim, [0, 0.6, -0.21 * wide], [0, 0, 0], [0.13, 0.09, 0.06], 0.25));
  if (w.apron && w.apron !== "none") { const c = w.apron === "leather" ? new THREE.Color("#8d5a34") : w.apron === "overalls" ? lower : new THREE.Color("#f6efe0"); b.add(HIPS, part(new THREE.CylinderGeometry(0.235, 0.315, 0.42, 14, 3, true, -0.85, 1.7), c, [0, 0.34, 0.01], [0, 0, 0], [wide, 1, wide * 0.92], CLOTH), skirtBlend(0.5, 0.12, 0.6)); b.add(CHEST, part(block(0.24, 0.24, 0.03, 0.3), c, [0, 0.68, 0.178 * wide], [-0.05, 0, 0], 1, CLOTH)); }
  if (w.cloak || w.kataginu) { const c = toy(w.cloakColor ?? w.trim, 1.2, 1.02); if (w.cloak) b.add(CHEST, part(new THREE.CylinderGeometry(0.2, 0.4, 0.76, 20, 4, true, Math.PI * 0.42, Math.PI * 1.16), c.clone().multiplyScalar(0.9), [0, 0.5, -0.03], [0.07, 0, 0], [wide, 1, wide], CLOTH, c), bending(CHEST, CAPE, 0.82, 0.3)); b.add(CHEST, part(ring(0.24, 18), c, [0, 0.87, 0], [Math.PI / 2 - 0.1, 0, 0], [0.17, 0.16, 0.2], CLOTH)); }
  if (w.drape && w.drape !== "none") { const c = w.drape === "cloth" ? toy(w.drapeColor ?? w.trim, 1.2, 1.05) : new THREE.Color("#fbf5e6"); b.add(CHEST, part(ring(0.3, 26), c, [0.01, 0.67, 0], [Math.PI / 2, 0.72, 0], [0.25 * wide, 0.2, 0.32], CLOTH)); b.add(CHEST, part(ring(0.36, 26), c, [0.02, 0.6, 0], [Math.PI / 2, 0.6, 0], [0.245 * wide, 0.2, 0.3], CLOTH)); }
  if (w.necklace) for (let i = -3; i <= 3; i++) b.add(CHEST, part(ball(7, 6), i % 2 ? "#e2553b" : "#f3c546", [i * 0.04, 0.8 + Math.abs(i) * 0.018, 0.186 * wide - Math.abs(i) * 0.012], [0, 0, 0], 0.022, 0.9));
  if (w.neckwear && w.neckwear !== "none") b.add(CHEST, part(ring(w.neckwear === "ruff" ? 0.4 : 0.26, 20), w.neckwear === "neckerchief" ? "#d8412f" : "#fbf7ec", [0, 0.895, 0], [Math.PI / 2, 0, 0], [w.neckwear === "ruff" ? 0.2 : 0.13, w.neckwear === "ruff" ? 0.2 : 0.13, 0.16], CLOTH));
  if (w.armour && w.armour !== "none") b.add(CHEST, part(turned([[0.2, 0.46], [0.245, 0.56], [0.245, 0.74], [0.2, 0.85], [0.1, 0.9]], 20), toy(w.armourColor ?? "#b9c3d1", 1, 1.05), [0, 0, 0], [0, 0, 0], [wide, 1, wide * 0.88], w.armour === "quilted" ? CLOTH : METAL));
  if (w.bag === "satchel" || w.bag === "purse") b.add(HIPS, part(block(0.15, 0.14, 0.09, 0.35), "#8b5530", [0.22 * wide, 0.42, 0.04], [0, 0.3, 0], 1, LEATHER));
  if (w.bag === "creel" || w.bag === "backpack") b.add(CHEST, part(block(0.3, 0.34, 0.2, 0.35), w.bag === "creel" ? "#c79a55" : toy(w.trim, 1.3, 1), [0, 0.7, -0.26], [0, 0, 0], 1, 0.2));
  if (w.infant) { b.add(CHEST, part(ball(14, 10), trim, [0, 0.68, -0.23], [0, 0, 0], [0.17, 0.21, 0.13], CLOTH)); b.add(CHEST, part(ball(14, 10), skin, [0.03, 0.9, -0.24], [0, 0, 0], 0.13, SKIN_GLOSS)); b.add(CHEST, part(new THREE.SphereGeometry(1, 12, 8, 0, 7, 0, 1.5), hair, [0.03, 0.915, -0.245], [0, 0, 0], 0.138, 0.4)); }
  if (w.sidearm && w.sidearm !== "none") b.add(HIPS, part(block(0.045, 0.05, 0.62, 0.4), "#3b2a35", [0.23 * wide, 0.47, -0.1], [0.32, 0.1, 0], 1, 0.7)), b.add(HIPS, part(block(0.06, 0.06, 0.14, 0.4), "#f0c24a", [0.215 * wide, 0.36, 0.26], [0.32, 0.1, 0], 1, METAL));

  // Limbs.
  const sleeves = bareTop || w.sleeves === "none" ? 0 : w.sleeves === "short" ? 1 : w.sleeves === "loose" || g === "open-robe" || g === "gown" ? 3 : 2;
  for (const [s, arm, hand, palm, leg, shin, sock] of [[1, ARM_L, HAND_L, PALM_L, LEG_L, SHIN_L, FOOT_L], [-1, ARM_R, HAND_R, PALM_R, LEG_R, SHIN_R, FOOT_R]]) {
    b.add(arm, part(new THREE.CapsuleGeometry(0.068, 0.14, 5, 12), sleeves ? body : skin, [s * 0.228, 0.735, 0], [0, 0, s * 0.3], sleeves === 3 ? [1.35, 1, 1.35] : 1.08, sleeves ? CLOTH : SKIN_GLOSS));
    b.add(hand, part(new THREE.CapsuleGeometry(0.056, 0.12, 5, 12), sleeves > 1 ? body : skin, [s * 0.268, 0.575, 0], [0, 0, s * 0.12], sleeves === 3 ? [1.75, 1, 1.75] : 1.08, sleeves > 1 ? CLOTH : SKIN_GLOSS));
    if (sleeves > 1) b.add(hand, part(ring(0.3, 14), trim, [s * 0.276, 0.505, 0], [Math.PI / 2, 0, 0], sleeves === 3 ? 0.092 : 0.058, 0.25));
    b.add(palm, part(ball(12, 9), skin, [s * 0.28, 0.462, 0.005], [0, 0, 0], [0.066, 0.072, 0.066], SKIN_GLOSS));
    b.add(palm, part(ball(8, 6), skin, [s * 0.25, 0.474, 0.055], [0.4, 0, 0], [0.026, 0.042, 0.026], SKIN_GLOSS));
    const covered = legs !== "none", loose = legs === "wide" || legs === "sarong", stock = legs === "breeches" ? new THREE.Color("#f4efe2") : lower;
    b.add(leg, part(new THREE.CapsuleGeometry(loose ? 0.125 : 0.083, 0.17, 5, 12, 5), covered ? lower : skin, [s * 0.098 * wide, 0.275, 0], [0, 0, 0], 1, covered ? CLOTH : SKIN_GLOSS), bending(leg, shin, 0.27, 0.185));
    if (legs === "breeches" || legs === "shorts") b.add(shin, part(tube(1, 1, 12), legs === "shorts" ? skin : stock, [s * 0.098 * wide, 0.14, 0], [0, 0, 0], [0.068, 0.14, 0.068], CLOTH));
    const shoe = w.footwear ?? "none", sole = { none: skin, sandals: new THREE.Color("#a5713e"), clogs: new THREE.Color("#e0b46c"), geta: new THREE.Color("#b98a52"), sneakers: new THREE.Color("#f4f4f4"), slippers: toy(w.trim, 1.3, 1), moccasins: new THREE.Color("#c08a50") }[shoe as string] ?? new THREE.Color("#5e3a26");
    b.add(sock, part(ball(14, 9), sole, [s * 0.1 * wide, 0.058, 0.045], [0, s * 0.12, 0], [0.09, 0.062, 0.142], shoe === "none" ? SKIN_GLOSS : LEATHER));
    if (shoe === "boots") b.add(shin, part(tube(1.08, 0.94, 14), sole, [s * 0.098 * wide, 0.165, 0], [0, 0, 0], [0.094, 0.18, 0.094], LEATHER));
    if (shoe === "geta") b.add(sock, part(block(0.15, 0.03, 0.26, 0.3), "#c79a5c", [s * 0.1 * wide, 0.012, 0.04], [0, 0, 0], 1, 0.2));
    if (w.shield && w.shield !== "none" && s > 0) b.add(hand, part(ball(20, 8), toy(w.shieldColor ?? "#b0402f", 1.2, 1), [0.35, 0.6, 0.05], [0, 0.9, 0], w.shield === "tall" ? [0.24, 0.36, 0.05] : [0.25, 0.25, 0.06], 0.6)), b.add(hand, part(ball(10, 7), "#f0c24a", [0.39, 0.6, 0.09], [0, 0.9, 0], 0.07, METAL));
  }
  if (w.headLoad && w.headLoad !== "none") b.add(HEAD, w.headLoad === "jar" ? part(turned([[0, 0], [0.12, 0.02], [0.2, 0.16], [0.17, 0.3], [0.09, 0.36], [0.12, 0.42]], 16), "#c0683b", [0, 1.56, 0], [0, 0, 0], 1, 0.6) : part(turned([[0, 0], [0.2, 0.02], [0.3, 0.18], [0.27, 0.18], [0, 0.1]], 16), "#d2a35a", [0, 1.55, 0], [0, 0, 0], 1, 0.15));
  const child = age !== undefined && age < 13, scale = (child ? 0.62 + Math.min(12, age!) * 0.018 : a.growth === "teen" ? 0.9 : 1) * (1.12 + (a.height ?? 0) * 0.04 + (woman ? -0.02 : 0.02)) * (0.985 + hash(seed, 3) * 0.03);
  return { geo: join(b.parts), scale };
}

const STRIKE = /^(swing|chop|slash|axe-chop|pick-strike|stick-swing|sickle-cut|scythe-sweep|spear-thrust|knife-thrust|thrust|pitchfork-jab|dig|shovel-dig|till|rake-pull|reap|spear-throw|cast)$/, REST_POSE = /^(idle|breathe|listen|fold-arms)$/;
/** The scene holds the four frames of a blow for these shares of its beat. */
const HELD = [1.4, 0.6, 1.2, 0.8], FACE = new Set<Key>(["brow", "cross", "smile", "maw", "lids", "glee", "gaze"]), FEET = new Set<Key>(["flx", "fly", "flz", "flp", "frx", "fry", "frz", "frp"]), SPRUNG = keys.filter((k) => !FACE.has(k) && k !== "turn" && k !== "pitch");
/** Something loose: an angle on a spring. */
type Loose = { at: number; go: number };
const loose = (): Loose => ({ at: 0, go: 0 });
const swing = (o: Loose, to: number, stiff: number, drag: number, h: number) => { o.go += ((to - o.at) * stiff - o.go * drag) * h; o.at += o.go * h; };
const _q = new THREE.Quaternion(), _hip = new THREE.Quaternion(), _w = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), AHEAD = new THREE.Vector3(0, 0, 1), SIDE = new THREE.Vector3(1, 0, 0);

export class Person {
  readonly group = new THREE.Group();
  private bones: THREE.Bone[] = [];
  private mesh: THREE.SkinnedMesh;
  private now = still(); private rate = still(); private want = still();
  private yaw = 0;
  private stride = 0;
  /** Counts footfalls; even is the left foot. */
  foot = 0;
  heading = 0;
  private at = new THREE.Vector3(NaN, 0, 0);
  private speed = 0; private high = 0; private climb = 0;
  private seed: number; private size: number; private robed: boolean;
  private pose = ""; private begun = 0; private frame = 0; private frameAt = 0; private goes = 0;
  /** Squash (below nothing) and stretch, on a spring of its own. */
  private give = 0; private giveRate = 0; private aloft = false; private bank = 0; private was = 0;
  private hat = loose(); private brim = loose(); private hair = loose(); private lock = loose(); private hem = loose(); private hemSide = loose(); private cape = loose(); private pot = loose();
  readonly hand = new THREE.Object3D();
  readonly headBone: THREE.Object3D;
  readonly tall: number;
  /** How fast they are going, units a second. */
  get pace() { return this.speed; }
  /** The pose whose stroke has just come down, for whoever is watching to take. */
  landed = "";
  private tools: { sit: string; mesh: THREE.Mesh }[] = [];
  seen = 0;
  held?: { key: string; mesh: THREE.Object3D };
  constructor(readonly look: CharacterAppearance, private age: number | undefined, id: string) {
    const { geo, scale } = figure(look, age, id);
    this.seed = (seedOf(id) % 628) / 100;
    this.size = scale;
    this.robed = FULL.has(look.wearing.garment);
    this.bones = REST.map(() => new THREE.Bone());
    REST.forEach(([x, y, z, p], i) => {
      const from = p < 0 ? [0, 0, 0] : REST[p];
      this.bones[i].position.set(x - from[0], y - from[1], z - from[2]);
      if (p >= 0) this.bones[p].add(this.bones[i]);
    });
    this.mesh = new THREE.SkinnedMesh(geo, material());
    this.mesh.add(this.bones[HIPS]);
    this.mesh.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(this.bones));
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.scale.setScalar(scale);
    this.group.add(this.mesh);
    this.hand.position.set(-0.006, -0.05, 0.03);
    this.bones[PALM_R].add(this.hand);
    this.headBone = this.bones[HEAD];
    this.tall = 1.56 * scale;
  }
  /** Where they are in the pose, kept in step with the scene's frames so a hammer falls on its own sound. */
  private moment(p: PosedFigure, t: number, lift: number, laden: boolean): Moment {
    if (p.pose !== this.pose) { this.pose = p.pose; this.begun = this.frameAt = t; this.frame = p.frame; this.goes = 0; this.equip(p.pose); }
    else if (p.frame !== this.frame) { if (p.frame < this.frame) this.goes++; this.frame = p.frame; this.frameAt = t; if (p.frame === 2) this.landed = p.pose; }
    const beat = (poseTiming(p.pose) / 1000) * (STRIKE.test(p.pose) ? HELD[Math.min(3, p.frame)] : 1);
    return { t, u: Math.min(1, (p.frame + Math.min(1, (t - this.frameAt) / beat)) / frameCount(p.pose)), n: this.goes, since: t - this.begun, stride: this.stride, speed: this.speed, seed: this.seed, climb: this.climb, lift, old: (this.age ?? 30) > 62, robed: this.robed, child: (this.age ?? 30) < 13, mood: p.mood, laden };
  }
  private equip(pose: string) {
    for (const o of this.tools) o.mesh.removeFromParent();
    this.tools = (!this.held && toolsFor(pose)) || [];
    for (const { sit, mesh } of this.tools) {
      const to = sit === "right" || sit === "hung" ? PALM_R : sit === "left" ? PALM_L : sit === "chest" ? CHEST : -1;
      if (to < 0) { this.mesh.add(mesh); continue; }
      const [x, y, z] = sit === "chest" ? [0, -REST[CHEST][1], 0] : [0, -0.03, 0.01];
      mesh.position.set(x, y, z); this.bones[to].add(mesh);
    }
  }
  /** `gaze` is someone worth turning the head to. */
  update(p: PosedFigure, x: number, y: number, z: number, lift: number, t: number, dt: number, laden: boolean, gaze?: THREE.Vector3) {
    if (Number.isNaN(this.at.x)) { this.at.set(x, y, z); this.yaw = ((4 - p.facing) * Math.PI) / 4; this.high = lift; }
    const step = Math.hypot(x - this.at.x, z - this.at.z), v = dt > 0 && step < 3 ? step / dt : 0, before = this.speed;
    this.speed += (v - this.speed) * (1 - Math.exp(-dt * 12));
    this.stride += (Math.min(step, 1) * (this.speed > 7 ? 3.5 : 4.7) * 1.12) / this.size;
    this.at.set(x, y, z);
    this.foot = Math.floor(this.stride / Math.PI);
    this.heading = this.yaw;
    const rise = dt > 0 ? (lift - this.high) / dt : 0; this.high = lift; this.climb += (rise - this.climb) * (1 - Math.exp(-dt * 25));
    const m = this.moment(p, t, lift, laden), want = posed(p.pose, m, this.want), n = this.now, rate = this.rate, calm = !/walk|run/.test(p.pose) && this.speed < 0.4, going = /^(walk|run|wade|push|pull|guide-plough|carry|bear|setoff)$/.test(p.pose) && this.speed > 0.3;
    if (calm && REST_POSE.test(p.pose) && !laden) fidget(want, m);
    if (laden && !STRIKE.test(p.pose) && !want.pitch) { want.alx = want.arx = -1.05; want.alz = -0.08; want.arz = 0.08; want.el = want.er = -0.75; want.aly = -0.12; want.ary = 0.12; want.lean -= 0.06; }
    if (gaze && calm && !want.pitch) { const to = Math.atan2(gaze.x - x, gaze.z - z) - this.yaw, off = Math.atan2(Math.sin(to), Math.cos(to)); if (Math.abs(off) < 1.9) { want.look = Math.max(-0.95, Math.min(0.95, off)); want.twist += want.look * 0.16; want.brow += 0.25; want.smile = Math.max(want.smile, p.mood === "concerned" || p.mood === "serious" ? -0.1 : 0.55); } }
    // Stiff enough to keep time, loose enough to swing past and settle.
    const strike = STRIKE.test(p.pose) || p.pose === "kick", stiff = strike ? 1500 : going ? 900 : 240, damp = 2 * Math.sqrt(stiff) * (strike ? 0.85 : going ? 0.8 : 0.58), beats = Math.max(1, Math.ceil(dt / 0.01)), h = dt / beats;
    for (let i = 0; i < beats; i++) {
      for (const k of SPRUNG) { const f = FEET.has(k) ? 2.2 : 1; rate[k] += ((want[k] - n[k]) * stiff * f - rate[k] * damp * Math.sqrt(f) * (f > 1 ? 1.5 : 1)) * h; n[k] += rate[k] * h; }
      this.giveRate += (-this.give * 320 - this.giveRate * 17) * h; this.give += this.giveRate * h;
    }
    // A sprung foot must not go through the floor.
    n.fly = Math.max(-0.004, n.fly); n.fry = Math.max(-0.004, n.fry);
    const quick = 1 - Math.exp(-dt * 20); for (const k of FACE) n[k] += (want[k] - n[k]) * quick;
    n.turn = want.turn; n.pitch = p.pose === "roll" ? want.pitch : n.pitch + (want.pitch - n.pitch) * (1 - Math.exp(-dt * 14));
    if (this.aloft !== lift > 0.12) { this.aloft = lift > 0.12; this.giveRate += this.aloft ? 2.6 : -4.4; }
    if (this.foot !== this.was) { this.was = this.foot; if (going) this.giveRate -= this.speed > 5 ? 0.8 : 0.32; }
    const goal = ((4 - p.facing) * Math.PI) / 4, turn = Math.atan2(Math.sin(goal - this.yaw), Math.cos(goal - this.yaw)), spun = turn * (1 - Math.exp(-dt * 16));
    this.yaw += spun;
    // Leans into a turn, as anyone does at a run.
    this.bank += (Math.max(-0.26, Math.min(0.26, turn * Math.min(1, this.speed / 5) * 0.46)) - this.bank) * (1 - Math.exp(-dt * 10));
    this.group.position.set(x, y + lift + n.hop * this.size, z);
    this.group.rotation.set(0, this.yaw + n.turn, -this.bank);
    // Lying down turns about the hips, which come to rest just off the ground.
    const down = Math.abs(Math.sin(n.pitch)), hub = p.pose === "roll" ? 0.3 : 0.42 - 0.26 * down;
    this.mesh.rotation.x = n.pitch;
    this.mesh.position.set(0, (hub - 0.42 * Math.cos(n.pitch)) * this.size, -0.42 * Math.sin(n.pitch) * this.size);
    this.pose3d(want.pitch !== 0);
    this.dangle(dt, dt > 0 ? (this.speed - before) / dt : 0, spun / Math.max(dt, 0.001), t);
    for (const o of this.tools) if (o.sit !== "right" && o.sit !== "left" && o.sit !== "chest") this.span(o, t, dt);
    const b = this.bones, blink = (t * 0.27 + this.seed) % 1 < 0.035 || (t * 0.27 + this.seed * 1.7) % 4 < 0.03 ? 1 : 0, glee = n.glee > 0.5 ? 1 : 0, shut = Math.max(blink, Math.min(1, n.lids));
    b[EYES].scale.set(1, glee ? 0.001 : Math.max(0.12, 1 - shut * 0.9) * (1 + Math.max(0, n.brow - 0.6) * 0.18), 1); b[EYES].position.x = REST[EYES][0] + n.gaze * 0.016;
    b[GLEE].scale.setScalar(glee || 0.001);
    for (const [i, s] of [[BROW_L, 1], [BROW_R, -1]]) { b[i].position.y = REST[i][1] - REST[HEAD][1] + n.brow * 0.026 - Math.max(0, n.cross) * 0.02; b[i].rotation.z = s * n.cross * 0.42; }
    const open = Math.max(0, Math.min(1.2, n.maw)), grin = n.smile;
    b[MAW].scale.set(open > 0.06 ? 0.75 + open * 0.3 + Math.max(0, grin) * 0.25 : 0.001, open > 0.06 ? 0.25 + open * 0.85 : 0.001, 1);
    b[MOUTH].scale.set(open > 0.06 ? 0.001 : 1 + Math.abs(grin) * 0.15, open > 0.06 ? 0.001 : Math.max(0.16, Math.abs(grin)), 1); b[MOUTH].rotation.z = grin < 0 ? Math.PI : 0;
    // Squash and stretch, as a soft toy would.
    const air = Math.max(-0.24, Math.min(0.2, Math.min(0.1, lift * 0.1) + this.give));
    this.group.scale.set(1 - air * 0.55, 1 + air, 1 - air * 0.55);
  }
  /** Joints from the numbers. Feet are put where they are wanted and the legs made to reach. */
  private pose3d(lying: boolean) {
    const n = this.now, b = this.bones;
    b[HIPS].position.set(n.hx, 0.42 + n.hy, n.hz);
    b[HIPS].rotation.set(n.lean * 0.3, n.twist * -0.35, n.tilt);
    b[CHEST].rotation.set(n.lean * 0.7, n.twist * 1.1, -n.tilt * 0.75);
    // Faces tip a little toward the camera, or a brim hides them from above.
    b[HEAD].rotation.set(n.nod - n.lean * 0.6 - (lying ? 0 : 0.13) * Math.cos(this.yaw), n.look - n.twist * 0.6, n.cock - n.tilt * 0.2);
    b[ARM_L].rotation.set(n.alx, n.aly, n.alz); b[ARM_R].rotation.set(n.arx, n.ary, n.arz);
    // Short arms and big heads: a hand going up reaches further than it should.
    b[ARM_L].scale.y = 1 + 0.55 * Math.max(0, -Math.cos(n.alz) * Math.cos(n.alx)); b[ARM_R].scale.y = 1 + 0.55 * Math.max(0, -Math.cos(n.arz) * Math.cos(n.arx));
    b[HAND_L].rotation.x = Math.min(0.05, n.el); b[HAND_R].rotation.x = Math.min(0.05, n.er);
    b[PALM_L].rotation.x = n.wl; b[PALM_R].rotation.x = n.wr;
    _hip.setFromEuler(b[HIPS].rotation);
    this.leg(LEG_L, SHIN_L, FOOT_L, 1, n.flx, n.fly, n.flz, n.flp); this.leg(LEG_R, SHIN_R, FOOT_R, -1, n.frx, n.fry, n.frz, n.frp);
  }
  private leg(thigh: number, shin: number, foot: number, side: number, x: number, y: number, z: number, tip: number) {
    const b = this.bones, hip = _a.set(side * 0.095, -0.02, 0).applyQuaternion(_hip).add(b[HIPS].position), way = _b.set(side * 0.098 + x, 0.075 + y + Math.max(0, Math.sin(Math.max(0, tip))) * 0.045, z).sub(hip), d = Math.max(0.1, Math.min(THIGH + SHIN - 0.001, way.length()));
    way.normalize();
    _x.crossVectors(_y.set(side * 0.12, 0.3, 1), way).normalize();
    const lift = Math.acos(Math.min(1, (THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d))), knee = Math.PI - Math.acos(Math.max(-1, Math.min(1, (THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN))));
    _y.copy(way).applyAxisAngle(_x, -lift).negate(); _z.crossVectors(_x, _y);
    _w.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
    b[thigh].quaternion.copy(_hip).invert().multiply(_w);
    b[shin].rotation.x = knee;
    _w.multiply(_q.setFromAxisAngle(SIDE, knee)).invert();
    b[foot].quaternion.copy(_w).multiply(_q.setFromEuler(_e.set(tip, side * 0.1, 0)));
  }
  /** Hats, hair, hems and capes lag behind, fly up in a fall and settle late. */
  private dangle(dt: number, push: number, spin: number, t: number) {
    const b = this.bones, n = this.now, beats = Math.max(1, Math.ceil(dt / 0.012)), h = dt / beats, fall = Math.max(-6, Math.min(6, this.climb + (this.rate.hop + this.rate.hy) * 1.2)), kick = Math.max(-40, Math.min(40, push)), go = Math.min(9, this.speed), side = Math.max(-9, Math.min(9, spin)), breeze = Math.sin(t * 2.1 + this.seed) * 0.02 + Math.sin(t * 5.3 + this.seed * 3) * 0.008;
    for (let i = 0; i < beats; i++) {
      swing(this.hat, Math.max(0, n.hat) + Math.max(0, -fall) * 0.02, 420, 17, h); swing(this.brim, -kick * 0.006 + this.rate.lean * -0.03 + fall * 0.012, 260, 13, h);
      swing(this.hair, go * 0.045 + kick * 0.01 - this.rate.nod * 0.03 - fall * 0.05 - n.lean * 0.35 + breeze, 110, 8, h); swing(this.lock, side * 0.05, 110, 8, h);
      swing(this.hem, go * 0.022 + kick * 0.008 - n.lean * 0.12 + breeze, 130, 8, h); swing(this.hemSide, side * 0.03 + this.rate.hx * 0.7, 130, 7, h);
      swing(this.cape, 0.04 + go * 0.105 + kick * 0.012 - fall * 0.09 - n.lean * 0.3 + breeze * 2, 60, 6.5, h);
    }
    b[HAT].position.y = REST[HAT][1] - REST[HEAD][1] + Math.max(0, this.hat.at); b[HAT].position.x = -this.hat.at * 0.45; b[HAT].position.z = REST[HAT][2] + this.hat.at * 0.25; b[HAT].rotation.set(this.brim.at + this.hat.at * 0.9, 0, this.hat.at * 0.8);
    b[HAIR].rotation.set(Math.max(-0.3, Math.min(1.1, this.hair.at)), 0, Math.max(-0.7, Math.min(0.7, this.lock.at)));
    b[HEM].rotation.set(Math.max(-0.35, Math.min(0.5, this.hem.at)), 0, Math.max(-0.4, Math.min(0.4, this.hemSide.at)));
    b[CAPE].rotation.set(Math.max(-0.05, Math.min(1.35, this.cape.at + Math.sin(t * (6 + go) + this.seed) * 0.012 * go)), 0, Math.max(-0.5, Math.min(0.5, this.lock.at * 0.8)));
  }
  /** Lays a tool from hand to hand. */
  private span(o: { sit: string; mesh: THREE.Mesh }, t: number, dt: number) {
    if (o.sit === "hung") { for (let i = 0; i < 2; i++) swing(this.pot, this.now.arx + this.now.er + Math.sin(t * 3.1) * 0.25, 40, 3, dt / 2); o.mesh.rotation.x = -(this.now.arx + this.now.er + this.now.wr) - this.now.lean + (this.pot.at - this.now.arx - this.now.er) * 0.9; return; }
    this.bones[HIPS].updateWorldMatrix(true, true);
    _m.copy(this.mesh.matrixWorld).invert();
    const r = _a.set(0, -0.035, 0.012).applyMatrix4(this.bones[PALM_R].matrixWorld).applyMatrix4(_m), l = _b.set(0, -0.035, 0.012).applyMatrix4(this.bones[PALM_L].matrixWorld).applyMatrix4(_m);
    if (o.sit === "upright") { o.mesh.position.copy(r).add(l).multiplyScalar(0.5); o.mesh.rotation.set(0, 0, 0); return; }
    if (o.sit === "between") { o.mesh.position.copy(r).add(l).multiplyScalar(0.5); o.mesh.quaternion.setFromUnitVectors(SIDE, _x.copy(l).sub(r).normalize()); return; }
    o.mesh.position.copy(r); _x.copy(l).sub(r);
    // Two hands close together say little about where a pole points, so it leans on where the job is.
    if (this.pose !== "play-flute") _x.add(_y.set(0, -0.62, 0.3)); else _x.negate();
    o.mesh.quaternion.setFromUnitVectors(AHEAD, _x.normalize());
  }
  /** On their back in bed, breathing slowly, and turning over now and then. */
  sleep(x: number, z: number, t: number) {
    const n = this.now, breath = Math.sin(t * 1.4 + this.seed), over = Math.sin(t * 0.11 + this.seed * 2) > 0.2 ? 0.55 : -0.25;
    for (const k of keys) n[k] = 0;
    this.yaw = 0; n.look += over; n.smile = 0.3; n.alx = -0.5; n.aly = -0.5; n.el = -1.1; n.arz = -0.3; n.flz = 0.02; n.lean = breath * 0.02;
    this.pose3d(true);
    this.group.position.set(x, 0.5, z);
    this.group.rotation.set(0, 0, 0);
    this.mesh.position.set(0, 0, 0);
    this.mesh.rotation.x = -1.45;
    const b = this.bones; b[EYES].scale.y = 0.12; b[GLEE].scale.setScalar(0.001); b[MOUTH].scale.set(1, 0.3, 1); b[MAW].scale.setScalar(breath > 0.5 ? 0.45 : 0.001);
    this.group.scale.set(1, 1 + breath * 0.025, 1);
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.skeleton.dispose(); }
}
