import * as THREE from "three";
import type { CharacterAppearance } from "../../core/character";
import type { PosedFigure } from "../characters/world";
import { ball, block, clay, cone, join, part, ring, tube, turned } from "./clay";
import { hash, seedOf, toy } from "./pixels";

const HIPS = 0, CHEST = 1, HEAD = 2, ARM_L = 3, ARM_R = 4, HAND_L = 5, HAND_R = 6, LEG_L = 7, LEG_R = 8, EYES = 9;
/** Joint positions at rest: a big head on a small body, three heads tall. */
const REST: [number, number, number, number][] = [
  [0, 0.42, 0, -1], [0, 0.56, 0, HIPS], [0, 0.88, 0, CHEST], [0.2, 0.82, 0, CHEST], [-0.2, 0.82, 0, CHEST], [0.255, 0.64, 0, ARM_L], [-0.255, 0.64, 0, ARM_R], [0.095, 0.4, 0, HIPS], [-0.095, 0.4, 0, HIPS], [0, 1.2, 0, HEAD],
];
const SKIN_GLOSS = 0.5, CLOTH = 0.16, LEATHER = 0.55, METAL = 0.95;
let resin: THREE.MeshStandardMaterial | undefined;
const material = () => (resin ??= clay({ vertex: true, gloss: true, snow: false, rim: true }));

class Build {
  parts: THREE.BufferGeometry[] = [];
  add(bone: number, g: THREE.BufferGeometry, blend?: (x: number, y: number, z: number) => [number, number][]) {
    const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const w = blend?.(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)) ?? [[bone, 1]];
      w.slice(0, 4).forEach(([b, k], j) => { si[i * 4 + j] = b; sw[i * 4 + j] = k; });
    }
    g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4));
    g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
    this.parts.push(g);
    return this;
  }
}
/** Skirts follow both legs, more toward the hem. */
const skirtBlend = (top: number, hem: number, follow: number) => (x: number, y: number): [number, number][] => {
  const t = Math.min(1, Math.max(0, (top - y) / (top - hem))) * follow, side = Math.min(1, Math.max(0, 0.5 + x * 2.4));
  return [[HIPS, 1 - t], [LEG_L, t * side], [LEG_R, t * (1 - side)]];
};

function headgear(b: Build, a: CharacterAppearance) {
  const w = a.wearing, kind = w.headwear, c = toy(w.headColor ?? w.trim ?? "#8a5a36", 1.15, 1.02), trim = toy(w.trim ?? "#e0b45a", 1.15, 1.05), straw = new THREE.Color("#e8c069"), Y = 1.24;
  const h = (g: THREE.BufferGeometry) => b.add(HEAD, g), dome = (r: number, y: number, tall: number, colour: THREE.Color | string, gloss = CLOTH, cut = 1.45) => h(part(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, cut), colour, [0, y, -0.015], [-0.12, 0, 0], [r, tall, r], gloss));
  const brim = (r: number, y: number, colour: THREE.Color | string, thick = 0.035, sag = 0) => h(part(turned([[0.2, 0], [r * 0.7, -sag * 0.4], [r, -sag], [r, thick - sag], [r * 0.7, thick - sag * 0.4], [0.2, thick]], 24), colour, [0, y, -0.035], [-0.2, 0, 0], 1, 0.2));
  const crown = (r1: number, r2: number, y: number, tall: number, colour: THREE.Color | string, gloss = CLOTH) => h(part(turned([[r2 * 1.02, 0], [r2, tall * 0.2], [r1, tall * 0.92], [r1 * 0.86, tall], [0, tall]], 20), colour, [0, y, -0.04], [-0.2, 0, 0], 1, gloss));
  const drape = (colour: THREE.Color, low: number, wide: number) => {
    dome(0.415, Y - 0.03, 0.4, colour, CLOTH, 1.75);
    h(part(new THREE.CylinderGeometry(0.4, wide, 0.5 + low, 20, 3, true, Math.PI * 0.3, Math.PI * 1.4), colour, [0, Y - 0.24 - low / 2, -0.03], [0, 0, 0], 1, CLOTH, colour.clone().multiplyScalar(1.08)));
  };
  switch (kind) {
    case "none": break;
    case "band": case "fillet": h(part(ring(0.09, 24), kind === "fillet" ? "#f0c24a" : c, [0, Y + 0.06, 0], [Math.PI / 2 - 0.14, 0, 0], [0.375, 0.365, 0.4], kind === "fillet" ? METAL : 0.3)); break;
    case "plume": h(part(ring(0.09, 24), c, [0, Y + 0.06, 0], [Math.PI / 2 - 0.14, 0, 0], [0.375, 0.365, 0.4], 0.3)); for (let i = -2; i <= 2; i++) h(part(ball(8, 8), i % 2 ? trim : c, [i * 0.07, Y + 0.5 - Math.abs(i) * 0.05, -0.2], [-0.3, 0, -i * 0.24], [0.05, 0.24, 0.025], 0.4)); break;
    case "conical": h(part(turned([[0, 0.34], [0.08, 0.31], [0.5, 0.02], [0.52, 0], [0.48, 0], [0, 0.2]], 26), straw, [0, Y + 0.08, -0.01], [-0.08, 0, 0], 1, 0.25, "#f8dd92")); break;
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
    case "mobcap": dome(0.43, Y + 0.02, 0.42, "#fbf6ea", CLOTH, 1.6); for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; h(part(ball(8, 6), "#fffdf6", [Math.cos(t) * 0.42, Y + 0.03 - Math.sin(t) * 0.05, Math.sin(t) * 0.42 - 0.02], [0, 0, 0], [0.085, 0.06, 0.075], CLOTH)); } h(part(tube(1, 1, 24), trim, [0, Y + 0.09, -0.03], [-0.12, 0, 0], [0.415, 0.05, 0.415], 0.3)); break;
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
  if (style === "long" || dress === "heian" || dress === "long" || dress === "locs") { const l = dress === "heian" ? 0.85 : 0.5; h(part(new THREE.CylinderGeometry(0.375, 0.3, l, 20, 3, true, Math.PI * 0.36, Math.PI * 1.28), c, [0, Y - l / 2 + 0.02, -0.05], [0.06, 0, 0], 1, 0.5, light)); }
  if (style === "braid" || dress === "queue" || dress === "tied") for (let i = 0; i < 5; i++) blob(0, Y - 0.2 - i * 0.105, -0.36 + i * 0.012, [0.085 - i * 0.008, 0.075, 0.08 - i * 0.008]);
  if (dress === "braids") for (const s of [-1, 1]) for (let i = 0; i < 4; i++) blob(s * 0.3, Y - 0.2 - i * 0.1, 0.14, [0.07 - i * 0.006, 0.07, 0.07]);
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
    b.add(HEAD, part(ball(10, 6), a.hair === "bald" ? hair.clone().lerp(skin, 0.3) : hair, [s * 0.135, 1.29, 0.318], [-0.3, s * 0.36, s * -0.12], [0.062, woman ? 0.012 : 0.018, 0.016], 0.3));
    if (woman) b.add(EYES, part(ball(8, 5), "#15101a", [s * 0.168, 1.225, 0.316], [0, s * 0.5, s * 0.6], [0.03, 0.01, 0.012], 0.8));
  }
  b.add(HEAD, part(ball(10, 6), new THREE.Color(w.makeup === "lipstick" || w.makeup === "whitened" ? "#d3263a" : "#8f3c36"), [0, 1.048, 0.327], [0.25, 0, 0], [woman ? 0.034 : 0.042, 0.011, 0.012], 0.6));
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
  if (w.cloak || w.kataginu) { const c = toy(w.cloakColor ?? w.trim, 1.2, 1.02); if (w.cloak) b.add(CHEST, part(new THREE.CylinderGeometry(0.2, 0.4, 0.76, 20, 4, true, Math.PI * 0.42, Math.PI * 1.16), c.clone().multiplyScalar(0.9), [0, 0.5, -0.03], [0.07, 0, 0], [wide, 1, wide], CLOTH, c), (_x, y) => [[CHEST, Math.min(1, Math.max(0.35, (y - 0.1) / 0.6))], [HIPS, 1 - Math.min(1, Math.max(0.35, (y - 0.1) / 0.6))]]); b.add(CHEST, part(ring(0.24, 18), c, [0, 0.87, 0], [Math.PI / 2 - 0.1, 0, 0], [0.17, 0.16, 0.2], CLOTH)); }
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
  for (const [s, arm, hand, leg] of [[1, ARM_L, HAND_L, LEG_L], [-1, ARM_R, HAND_R, LEG_R]] as const) {
    b.add(arm, part(new THREE.CapsuleGeometry(0.068, 0.14, 5, 12), sleeves ? body : skin, [s * 0.228, 0.735, 0], [0, 0, s * 0.3], sleeves === 3 ? [1.35, 1, 1.35] : 1.08, sleeves ? CLOTH : SKIN_GLOSS));
    b.add(hand, part(new THREE.CapsuleGeometry(0.056, 0.12, 5, 12), sleeves > 1 ? body : skin, [s * 0.268, 0.575, 0], [0, 0, s * 0.12], sleeves === 3 ? [1.75, 1, 1.75] : 1.08, sleeves > 1 ? CLOTH : SKIN_GLOSS));
    if (sleeves > 1) b.add(hand, part(ring(0.3, 14), trim, [s * 0.276, 0.505, 0], [Math.PI / 2, 0, 0], sleeves === 3 ? 0.092 : 0.058, 0.25));
    b.add(hand, part(ball(12, 9), skin, [s * 0.28, 0.462, 0.005], [0, 0, 0], [0.066, 0.072, 0.066], SKIN_GLOSS));
    b.add(hand, part(ball(8, 6), skin, [s * 0.25, 0.474, 0.055], [0.4, 0, 0], [0.026, 0.042, 0.026], SKIN_GLOSS));
    const covered = legs !== "none", loose = legs === "wide" || legs === "sarong", stock = legs === "breeches" ? new THREE.Color("#f4efe2") : lower;
    b.add(leg, part(new THREE.CapsuleGeometry(loose ? 0.125 : 0.083, 0.17, 5, 12), covered ? lower : skin, [s * 0.098 * wide, 0.275, 0], [0, 0, 0], 1, covered ? CLOTH : SKIN_GLOSS));
    if (legs === "breeches" || legs === "shorts") b.add(leg, part(tube(1, 1, 12), legs === "shorts" ? skin : stock, [s * 0.098 * wide, 0.14, 0], [0, 0, 0], [0.068, 0.14, 0.068], CLOTH));
    const shoe = w.footwear ?? "none", sole = { none: skin, sandals: new THREE.Color("#a5713e"), clogs: new THREE.Color("#e0b46c"), geta: new THREE.Color("#b98a52"), sneakers: new THREE.Color("#f4f4f4"), slippers: toy(w.trim, 1.3, 1), moccasins: new THREE.Color("#c08a50") }[shoe as string] ?? new THREE.Color("#5e3a26");
    b.add(leg, part(ball(14, 9), sole, [s * 0.1 * wide, 0.058, 0.045], [0, s * 0.12, 0], [0.09, 0.062, 0.142], shoe === "none" ? SKIN_GLOSS : LEATHER));
    if (shoe === "boots") b.add(leg, part(tube(1.08, 0.94, 14), sole, [s * 0.098 * wide, 0.165, 0], [0, 0, 0], [0.094, 0.18, 0.094], LEATHER));
    if (shoe === "geta") b.add(leg, part(block(0.15, 0.03, 0.26, 0.3), "#c79a5c", [s * 0.1 * wide, 0.012, 0.04], [0, 0, 0], 1, 0.2));
    if (w.shield && w.shield !== "none" && s > 0) b.add(hand, part(ball(20, 8), toy(w.shieldColor ?? "#b0402f", 1.2, 1), [0.35, 0.6, 0.05], [0, 0.9, 0], w.shield === "tall" ? [0.24, 0.36, 0.05] : [0.25, 0.25, 0.06], 0.6)), b.add(hand, part(ball(10, 7), "#f0c24a", [0.39, 0.6, 0.09], [0, 0.9, 0], 0.07, METAL));
  }
  if (w.headLoad && w.headLoad !== "none") b.add(HEAD, w.headLoad === "jar" ? part(turned([[0, 0], [0.12, 0.02], [0.2, 0.16], [0.17, 0.3], [0.09, 0.36], [0.12, 0.42]], 16), "#c0683b", [0, 1.56, 0], [0, 0, 0], 1, 0.6) : part(turned([[0, 0], [0.2, 0.02], [0.3, 0.18], [0.27, 0.18], [0, 0.1]], 16), "#d2a35a", [0, 1.55, 0], [0, 0, 0], 1, 0.15));
  const child = age !== undefined && age < 13, scale = (child ? 0.62 + Math.min(12, age!) * 0.018 : a.growth === "teen" ? 0.9 : 1) * (1.12 + (a.height ?? 0) * 0.04 + (woman ? -0.02 : 0.02)) * (0.985 + hash(seed, 3) * 0.03);
  return { geo: join(b.parts), scale };
}

type Joint = { x: number; y: number; z: number };
type Stance = { hips: number; lean: number; twist: number; tilt: number; nod: number; look: number; aL: Joint; aR: Joint; eL: number; eR: number; lL: number; lR: number; splay: number; lie: number; hop: number };
const still = (): Stance => ({ hips: 0, lean: 0, twist: 0, tilt: 0, nod: 0, look: 0, aL: { x: 0, y: 0, z: 0.1 }, aR: { x: 0, y: 0, z: -0.1 }, eL: -0.15, eR: -0.15, lL: 0, lR: 0, splay: 0, lie: 0, hop: 0 });
const STRIKE = /^(swing|chop|slash|axe-chop|pick-strike|stick-swing|sickle-cut|scythe-sweep|spear-thrust|knife-thrust|thrust|pitchfork-jab|plunge|carve|dig|shovel-dig|till|rake-pull|reap|kick|spear-throw|cast|drop)$/;

/** A pose as angles. Forward is negative about x. `t` runs in seconds, `f` is the 2D frame. */
function stance(pose: string, f: number, t: number, stride: number, speed: number, seed: number, laden: boolean): Stance {
  const s = still(), breathe = Math.sin(t * 2 + seed);
  const go = pose === "walk" || pose === "run" || pose === "setoff" || pose === "bear" || pose === "pull" || pose === "push";
  s.lean = 0.02 + breathe * 0.012;
  s.hips = breathe * 0.006;
  s.look = Math.sin(t * 0.37 + seed * 3) > 0.86 ? 0.35 : Math.sin(t * 0.31 + seed) < -0.9 ? -0.35 : 0;
  s.aL.x = breathe * 0.03;
  s.aR.x = -breathe * 0.03;
  if (go && (speed > 0.35 || pose !== "setoff")) {
    const run = Math.min(1, Math.max(0, (speed - 5) / 6)), a = Math.sin(stride), k = 0.72 + run * 0.42;
    s.lL = a * k; s.lR = -a * k;
    s.aL.x = -a * (0.62 + run * 0.65); s.aR.x = a * (0.62 + run * 0.65);
    s.eL = s.eR = -0.35 - run * 1.05;
    s.hips = Math.abs(Math.cos(stride)) * (0.045 + run * 0.04) - 0.03;
    s.lean = 0.07 + run * 0.24; s.twist = a * 0.14; s.tilt = Math.sin(stride) * 0.035; s.nod = -0.06 - run * 0.1; s.look = 0;
    if (pose === "push" || pose === "pull") { s.aL.x = s.aR.x = pose === "push" ? -1.3 : 0.5; s.eL = s.eR = -0.2; s.lean = pose === "push" ? 0.42 : -0.1; }
  } else if (STRIKE.test(pose)) {
    const low = /dig|till|rake|reap|plunge|sickle|scythe/.test(pose), jab = /thrust|jab/.test(pose), side = /slash|scythe|sickle|stick-swing|swing/.test(pose), k = [0.15, 1, -0.75, -0.3][Math.min(3, f)] ?? 0;
    if (jab) { s.aR.x = -1.35 + k * 0.5; s.aL.x = -1.15 + k * 0.45; s.eR = -0.9 - k * 0.9; s.eL = -0.7 - k * 0.8; s.lean = 0.18 - k * 0.26; }
    else { s.aR.x = -1.5 - k * 1.45; s.aL.x = -1.2 - k * 1.25; s.eR = -0.5 - Math.max(0, k) * 0.9; s.eL = -0.4; s.lean = (low ? 0.38 : 0.16) - k * 0.42; if (side) s.twist = k * 0.95; }
    s.hips = -0.04 - Math.max(0, -k) * 0.05; s.lL = -0.28; s.lR = 0.34; s.look = 0;
  } else if (pose === "jump" || pose === "fall" || pose === "flail") {
    s.aL = { x: -0.5, y: 0, z: pose === "jump" ? 1.2 : 2.3 }; s.aR = { x: -0.5, y: 0, z: pose === "jump" ? -1.2 : -2.3 }; s.lL = -0.85; s.lR = 0.55; s.eL = s.eR = -0.4; s.lean = 0.12;
    if (pose === "flail") { s.aL.z += Math.sin(t * 22) * 0.6; s.aR.z += Math.cos(t * 22) * 0.6; }
  } else if (pose === "land" || pose === "crouch" || pose === "stumble" || pose === "recover" || pose === "teeter" || pose === "pivot" || pose === "skid") {
    s.hips = -0.12; s.lL = -0.5; s.lR = 0.45; s.lean = 0.34; s.aL.z = 0.7; s.aR.z = -0.7; s.splay = 0.15;
    if (pose === "teeter") { s.aL.z = 1.6 + Math.sin(t * 16) * 0.5; s.aR.z = -1.6 + Math.sin(t * 16) * 0.5; s.lean = Math.sin(t * 9) * 0.2; s.hips = 0; }
  } else if (pose === "roll") { s.lie = 3; s.hips = -0.12; s.lL = s.lR = -1.5; s.aL.x = s.aR.x = -1.2; s.nod = 0.5; }
  else if (/^sit$|^sit-seat$|^ride|^drive|^cycle|^moto|^guide/.test(pose)) {
    const seat = pose !== "sit"; s.hips = seat ? 0.05 : -0.27; s.lL = s.lR = seat ? -1.35 : -1.5; s.splay = pose === "sit" ? 0.34 : /ride|cycle|moto/.test(pose) ? 0.42 : 0.06; s.lean = 0.02 + breathe * 0.015;
    if (/ride|drive|cycle|moto|guide/.test(pose)) { s.aL.x = s.aR.x = -0.95; s.eL = s.eR = -0.35; } else { s.aL.x = s.aR.x = -0.55; s.eL = s.eR = -0.6; }
    if (pose === "guide-plough") { s.hips = 0; s.lL = Math.sin(stride) * 0.5; s.lR = -s.lL; s.splay = 0; }
  } else if (pose === "stoop" || pose === "kneel" || pose === "pickup" || pose === "work-tend" || pose === "wince") {
    s.lean = 0.85; s.hips = pose === "kneel" ? -0.24 : -0.08; s.aL.x = s.aR.x = -0.6 + Math.sin(t * 3.6) * 0.16; s.eL = s.eR = -0.35; s.nod = -0.4; if (pose === "kneel") { s.lL = -1.5; s.lR = 0.9; s.lean = 0.4; }
  } else if (/^work|^play|^throw/.test(pose)) {
    const q = Math.sin(t * (/hammer|pound|chisel/.test(pose) ? 6.4 : 4.4) + seed), r = Math.cos(t * 4.4 + seed);
    s.lean = 0.24 + q * 0.05; s.nod = 0.16; s.look = 0; s.aL.x = -0.95 + r * 0.16; s.aR.x = -1 + q * 0.34; s.eL = s.eR = -0.75; s.aL.z = -0.12; s.aR.z = 0.12;
    if (/hammer|pound|chisel/.test(pose)) { s.aR.x = -1.45 - q * 0.85; s.eR = -0.7 - Math.max(0, q) * 0.7; }
    if (/sweep|scrub|saw/.test(pose)) { s.aL.x = s.aR.x = -0.85 + q * 0.5; s.lean = 0.38; s.twist = q * 0.16; }
    if (/hang|sort/.test(pose)) { s.lean = -0.04; s.aL.x = -2.3 + r * 0.25; s.aR.x = -2.4 + q * 0.3; s.eL = s.eR = -0.3; }
    if (/fish/.test(pose)) { s.lean = 0; s.aR.x = -1.1 + q * 0.06; s.aL.x = -0.9; }
  } else if (/^(wave|beckon|call|raise-hand|cheer|clap|transcend|shock|rage|laugh)$/.test(pose)) {
    const q = Math.sin(t * 11), both = /cheer|transcend|shock|rage/.test(pose); s.aR = { x: -0.2, y: 0, z: -2.55 + q * 0.28 }; s.eR = -0.2;
    if (both) s.aL = { x: -0.2, y: 0, z: 2.55 - q * 0.28 };
    if (pose === "clap") { s.aL.x = s.aR.x = -1.15; s.aL.z = -0.3 + Math.max(0, q) * 0.5; s.aR.z = 0.3 - Math.max(0, q) * 0.5; s.eL = s.eR = -0.5; }
    if (pose === "beckon") { s.aR = { x: -1.6, y: 0, z: -0.2 }; s.eR = -0.7 + q * 0.5; }
    if (pose === "call") { s.aR = { x: -1.9, y: 0, z: 0.35 }; s.eR = -1.5; s.nod = -0.2; }
    if (pose === "laugh") { s.aR = { x: -0.5, y: 0, z: -0.2 }; s.nod = -0.3 + q * 0.06; }
    if (pose === "cheer") s.hop = Math.abs(Math.sin(t * 8)) * 0.12;
    s.look = 0;
  } else if (/^(bow|salaam|curtsy|nod|doff|palms|fist-salute|pray)$/.test(pose)) {
    const k = [0.2, 0.7, 1, 0.6][Math.min(3, f)]; s.look = 0; s.nod = 0.3 * k; s.lean = /bow|salaam|pray/.test(pose) ? 0.62 * k : pose === "nod" ? 0.04 : 0.2 * k;
    if (/palms|pray|fist/.test(pose)) { s.aL.x = s.aR.x = -1.05; s.aL.z = -0.35; s.aR.z = 0.35; s.eL = s.eR = -1.2; }
    if (pose === "salaam") { s.aR = { x: -0.7, y: 0, z: 0.5 }; s.eR = -1.5; }
    if (pose === "doff") { s.aR = { x: -2.3, y: 0, z: 0.1 }; s.eR = -0.9; }
  } else if (/^(talk|gesture|give|receive|pay|point|halt-hand|shrug|inspect-held|listen|fold-arms)$/.test(pose)) {
    const q = Math.sin(t * 5 + seed), r = Math.sin(t * 3.3 + seed * 2); s.nod = q * 0.05; s.look = 0;
    if (pose === "point" || pose === "halt-hand") { s.aR.x = -1.5; s.eR = -0.05; }
    else if (/give|receive|pay|inspect/.test(pose)) { s.aL.x = s.aR.x = -0.95; s.eL = s.eR = -0.5; s.nod = 0.1; }
    else if (pose === "fold-arms") { s.aL.x = s.aR.x = -0.75; s.aL.z = -0.55; s.aR.z = 0.55; s.eL = s.eR = -1.5; }
    else if (pose !== "listen") { s.aR.x = -0.75 + q * 0.32; s.eR = -1.1 + r * 0.3; s.aL.x = -0.5 + r * 0.25; s.eL = -0.9; s.aR.z = -0.25; s.aL.z = 0.25; }
    else s.tilt = 0.08;
  } else if (/^(carry|lift|heave)$/.test(pose)) { s.aL.x = s.aR.x = -1.2; s.eL = s.eR = -0.4; }
  else if (/^(sprawl|supine|hurt|getup|getup-back)$/.test(pose)) { s.lie = pose === "sprawl" || pose === "getup" ? 1 : 2; s.aL.z = 1.3; s.aR.z = -1.3; s.splay = 0.2; if (/getup/.test(pose)) { s.lie = 0; s.hips = -0.2; s.lean = 0.7; s.lL = -1.4; s.aL.z = 0.3; s.aR.x = -0.8; } }
  else if (pose === "climb" || pose === "hang" || pose === "tug") { s.aL.x = -2.7 + Math.sin(t * 9) * 0.35; s.aR.x = -2.7 - Math.sin(t * 9) * 0.35; s.lL = -0.6 + Math.sin(t * 9) * 0.4; s.lR = -0.6 - Math.sin(t * 9) * 0.4; s.nod = -0.3; }
  else if (pose === "wade") { const a = Math.sin(stride); s.lL = a * 0.6; s.lR = -a * 0.6; s.aL.z = 0.75; s.aR.z = -0.75; s.aL.x = -a * 0.4; s.aR.x = a * 0.4; s.lean = 0.12; }
  else if (pose === "swim" || pose === "tread" || pose === "surface") { const a = t * 6; s.lean = pose === "swim" ? 1.15 : 0.1; s.nod = pose === "swim" ? -0.95 : -0.1; s.aL.x = -1.6 + Math.sin(a) * 1.3; s.aR.x = -1.6 - Math.sin(a) * 1.3; s.lL = Math.sin(t * 9) * 0.35; s.lR = -s.lL; s.aL.z = 0.5; s.aR.z = -0.5; }
  else if (pose === "draw" || pose === "whirl") { s.aL.x = -1.55; s.eL = -0.02; s.aR.x = -1.5; s.eR = -0.5 - f * 0.55; s.twist = -0.35; if (pose === "whirl") { s.aR = { x: -2.9, y: 0, z: Math.sin(t * 16) * 0.5 }; s.eR = Math.cos(t * 16) * 0.5; } }
  else if (/^(shiver|cower|tremble|nurse|cry|sag|abashed|startle)$/.test(pose)) { s.lean = 0.24; s.nod = 0.28; s.aL.x = s.aR.x = -0.85; s.aL.z = -0.5; s.aR.z = 0.5; s.eL = s.eR = -1.55; s.tilt = /shiver|tremble/.test(pose) ? Math.sin(t * 40) * 0.02 : 0; if (pose === "sag") { s.aL = { x: 0.05, y: 0, z: 0.05 }; s.aR = { x: 0.05, y: 0, z: -0.05 }; s.eL = s.eR = -0.05; } if (pose === "startle") { s.hop = 0.1; s.lean = -0.14; } }
  else if (/wipe|fan|adjust-hat|touch-face|straighten/.test(pose)) { s.aR = { x: -2.1, y: 0, z: 0.45 + Math.sin(t * 6) * 0.14 }; s.eR = -1.45; }
  else if (pose === "sway") { s.tilt = Math.sin(t * 2.4 + seed) * 0.12; s.hips = Math.abs(Math.sin(t * 2.4 + seed)) * 0.03; s.aL.z = 0.35; s.aR.z = -0.35; }
  else if (pose === "spin") { s.aR = { x: -1.5, y: 0, z: -0.3 }; s.eR = 0; s.aL.z = 0.9; s.lL = -0.3; s.lR = 0.3; }
  if (laden && !STRIKE.test(pose) && s.lie === 0) { s.aL.x = s.aR.x = -1.05; s.aL.z = -0.08; s.aR.z = 0.08; s.eL = s.eR = -0.55; s.lean -= 0.05; }
  return s;
}

export class Person {
  readonly group = new THREE.Group();
  private bones: THREE.Bone[] = [];
  private mesh: THREE.SkinnedMesh;
  private now = still();
  private yaw = 0;
  private stride = 0;
  /** Counts footfalls; even is the left foot. */
  foot = 0;
  heading = 0;
  private at = new THREE.Vector3(NaN, 0, 0);
  private speed = 0;
  private rate = still();
  private seed: number;
  /** Squash (below nothing) and stretch, on a spring of its own. */
  private give = 0; private giveRate = 0; private aloft = false; private bank = 0; private was = 0;
  readonly hand: THREE.Object3D;
  readonly headBone: THREE.Object3D;
  readonly tall: number;
  seen = 0;
  held?: { key: string; mesh: THREE.Object3D };
  constructor(readonly look: CharacterAppearance, age: number | undefined, id: string) {
    const { geo, scale } = figure(look, age, id);
    this.seed = (seedOf(id) % 628) / 100;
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
    this.hand = new THREE.Object3D();
    this.hand.position.set(-0.025, -0.19, 0.03);
    this.bones[HAND_R].add(this.hand);
    this.headBone = this.bones[HEAD];
    this.tall = 1.56 * scale;
  }
  /** `gaze` is someone worth turning the head to. */
  update(p: PosedFigure, x: number, y: number, z: number, lift: number, t: number, dt: number, laden: boolean, gaze?: THREE.Vector3) {
    if (Number.isNaN(this.at.x)) { this.at.set(x, y, z); this.yaw = ((4 - p.facing) * Math.PI) / 4; }
    const step = Math.hypot(x - this.at.x, z - this.at.z), v = dt > 0 && step < 3 ? step / dt : 0;
    this.speed += (v - this.speed) * (1 - Math.exp(-dt * 12));
    this.stride += Math.min(step, 1) * (this.speed > 7 ? 3.3 : 4.3);
    this.at.set(x, y, z);
    this.foot = Math.floor(this.stride / Math.PI + 0.5);
    this.heading = this.yaw;
    const want = stance(p.pose, p.frame, t, this.stride, this.speed, this.seed, laden), n = this.now, v2 = this.rate, still2 = !/walk|run/.test(p.pose) && this.speed < 0.4;
    if (still2 && /^(idle|breathe|stand|listen|talk|gesture)$/.test(p.pose)) this.fidget(want, t);
    if (gaze && still2 && !want.lie) { const to = Math.atan2(gaze.x - x, gaze.z - z) - this.yaw, off = Math.atan2(Math.sin(to), Math.cos(to)); if (Math.abs(off) < 1.9) { want.look = Math.max(-0.95, Math.min(0.95, off)); want.twist += want.look * 0.16; } }
    // Stiff enough to keep time with the feet, loose enough to swing past and settle.
    const stiff = STRIKE.test(p.pose) || p.pose === "jump" ? 620 : /walk|run/.test(p.pose) ? 760 : 170, damp = 2 * Math.sqrt(stiff) * (/walk|run/.test(p.pose) ? 0.8 : 0.52), beats = Math.max(1, Math.ceil(dt / 0.012)), h = dt / beats;
    for (let i = 0; i < beats; i++) {
      for (const key of ["hips", "lean", "twist", "tilt", "nod", "eL", "eR", "lL", "lR", "splay", "hop"] as const) { v2[key] += ((want[key] - n[key]) * stiff - v2[key] * damp) * h; n[key] += v2[key] * h; }
      for (const key of ["aL", "aR"] as const) for (const a of ["x", "y", "z"] as const) { v2[key][a] += ((want[key][a] - n[key][a]) * stiff * 0.8 - v2[key][a] * damp * 0.82) * h; n[key][a] += v2[key][a] * h; }
      this.giveRate += (-this.give * 320 - this.giveRate * 17) * h; this.give += this.giveRate * h;
    }
    n.look += (want.look - n.look) * (1 - Math.exp(-dt * 6));
    if (this.aloft !== lift > 0.12) { this.aloft = lift > 0.12; this.giveRate += this.aloft ? 2.4 : -4.2; }
    if (this.foot !== this.was) { this.was = this.foot; this.giveRate -= this.speed > 5 ? 0.85 : 0.4; }
    const goal = ((4 - p.facing) * Math.PI) / 4, turn = Math.atan2(Math.sin(goal - this.yaw), Math.cos(goal - this.yaw));
    this.yaw += turn * (1 - Math.exp(-dt * 16));
    // Leans into a turn, as anyone does at a run.
    this.bank += (Math.max(-0.22, Math.min(0.22, turn * Math.min(1, this.speed / 5) * 0.4)) - this.bank) * (1 - Math.exp(-dt * 10));
    const b = this.bones, up = lift + n.hop;
    this.group.position.set(x, y + up, z);
    this.group.rotation.set(0, this.yaw, -this.bank);
    this.mesh.rotation.x = want.lie === 1 ? 1.5 : want.lie === 2 ? -1.5 : want.lie === 3 ? ((t * 11) % (Math.PI * 2)) : 0;
    this.mesh.position.y = want.lie === 3 ? 0.35 : want.lie ? 0.16 : 0;
    b[HIPS].position.y = 0.42 + n.hips;
    b[HIPS].rotation.set(n.lean * 0.25, n.twist * -0.4, n.tilt);
    b[CHEST].rotation.set(n.lean * 0.75, n.twist, -n.tilt * 0.6);
    // Faces tip a little toward the camera, or a brim hides them from above.
    b[HEAD].rotation.set(n.nod - n.lean * 0.55 - (want.lie ? 0 : 0.13) * Math.cos(this.yaw), n.look - n.twist * 0.7, -n.tilt * 0.5);
    b[ARM_L].rotation.set(n.aL.x, n.aL.y, n.aL.z);
    b[ARM_R].rotation.set(n.aR.x, n.aR.y, n.aR.z);
    b[HAND_L].rotation.x = n.eL;
    b[HAND_R].rotation.x = n.eR;
    b[LEG_L].rotation.set(n.lL - n.lean * 0.25, 0, n.splay);
    b[LEG_R].rotation.set(n.lR - n.lean * 0.25, 0, -n.splay);
    const blink = (t * 0.27 + this.seed) % 1 < 0.035 || want.lie === 2 || (p.pose === "idle" && p.frame === 3);
    b[EYES].scale.y = blink ? 0.12 : 1;
    // Squash and stretch, as a soft toy would.
    const air = Math.max(-0.24, Math.min(0.2, Math.min(0.1, lift * 0.1) + this.give));
    this.group.scale.set(1 - air * 0.55, 1 + air, 1 - air * 0.55);
  }
  /** Small things people do while standing about, each at their own time. */
  private fidget(s: Stance, t: number) {
    const slow = Math.sin(t * 0.55 + this.seed * 2);
    s.tilt += slow * 0.045; s.lL += slow * 0.05; s.lR -= slow * 0.05;
    const turn = t * 0.085 + this.seed * 1.37, u = (turn % 1) / 0.17, which = Math.floor(turn) % 5;
    if (u > 1) return;
    const k = Math.sin(Math.PI * u) ** 0.6;
    if (which === 0) { s.aL = { x: -0.4 * k, y: 0, z: 2.6 * k }; s.aR = { x: -0.4 * k, y: 0, z: -2.6 * k }; s.lean -= 0.16 * k; s.nod -= 0.24 * k; s.hips += 0.03 * k; }
    else if (which === 1) { s.aR = { x: -1.9 * k, y: 0, z: 0.36 * k }; s.eR = -1.7 * k + Math.sin(t * 19) * 0.14 * k; s.nod += 0.14 * k; }
    else if (which === 2) { s.lR -= 0.16 * k * Math.max(0, Math.sin(t * 13)); s.look = 0.3 * k; }
    else if (which === 3) { s.look = 0.75 * Math.sin(u * 6.28) * k; s.twist += s.look * 0.2; }
    else { s.aL.x -= 0.75 * k; s.aR.x -= 0.75 * k; s.eL -= 1.1 * k; s.eR -= 1.1 * k; s.nod += 0.28 * k; }
  }
  /** On their back in bed, breathing slowly. */
  sleep(x: number, z: number, t: number) {
    this.group.position.set(x, 0.5, z);
    this.group.rotation.set(0, 0, 0);
    this.mesh.rotation.x = -1.45;
    this.bones[EYES].scale.y = 0.12;
    this.group.scale.set(1, 1 + Math.sin(t * 1.4 + this.seed) * 0.02, 1);
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.skeleton.dispose(); }
}
