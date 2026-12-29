import * as THREE from "three";
import type { TopographySample } from "../../core/topography";
import { ball, block, cone, part, ring, tube } from "./clay";
import { CHUNK, depthInto, sandColour, surfaceHeight, WATERLINE } from "./ground";
import { hash, noise } from "./pixels";
import { rock } from "./leaves";
import { place, type Press } from "./plants";
import { TIER } from "./relief";

const C = (c: string) => new THREE.Color(c);
type Made = { parts: THREE.BufferGeometry[]; mat: "solid" | "blade" | "afloat"; shadow?: boolean };
/** What the sea leaves on a warm beach. */
const WARM: [string, () => Made][] = [
  ["scallop", () => ({ parts: [-2, -1, 0, 1, 2].map((k) => part(ball(8, 6), k % 2 ? "#ffd9c4" : "#f4a48c", [Math.sin(k * 0.36) * 0.05, 0.02, -Math.cos(k * 0.36) * 0.05], [0, -k * 0.36, 0], [0.024, 0.024, 0.066], 0.5, "#fff3e6")), mat: "solid" })],
  ["starfish", () => ({ parts: [0, 1, 2, 3, 4].map((k) => part(ball(8, 6), "#e8683c", [Math.sin(k * 1.2566) * 0.058, 0.018, Math.cos(k * 1.2566) * 0.058], [0, k * 1.2566, 0], [0.03, 0.022, 0.07], 0.35, "#ff9a5e")), mat: "solid" })],
  ["conch", () => ({ parts: [part(cone(10), "#f7e3cc", [0, 0.05, 0.03], [1.5, 0, 0.3], [0.05, 0.14, 0.05], 0.6, "#fff8ee"), part(ring(0.34, 10), "#f29b84", [0, 0.045, -0.04], [0.2, 0, 0], 0.036, 0.6)], mat: "solid" })],
  ["coral", () => ({ parts: [0, 1, 2, 3, 4].map((k) => part(tube(0.6, 1, 7), "#f1e6da", [Math.sin(k * 1.3) * 0.035, 0.06, Math.cos(k * 1.3) * 0.035], [Math.cos(k * 1.3) * 0.5, 0, -Math.sin(k * 1.3) * 0.5], [0.016, 0.12 + (k % 2) * 0.04, 0.016], 0.25, "#fffaf2")), mat: "solid" })],
];
/** Weed, driftwood and cuttlebone from colder water. */
const COOL: [string, () => Made][] = [
  ["driftwood", () => ({ parts: [part(tube(0.6, 1, 8), "#a99c8a", [0, 0.045, 0], [0, 0.3, Math.PI / 2 - 0.06], [0.045, 0.62, 0.045], 0.12, "#d8cdbb"), part(tube(0.5, 1, 7), "#a99c8a", [0.1, 0.07, 0.07], [0, -0.7, Math.PI / 2 - 0.4], [0.022, 0.24, 0.022], 0.12, "#d8cdbb")], mat: "solid" })],
  ["mussel", () => ({ parts: [part(ball(9, 6), "#2d3350", [-0.025, 0.018, 0], [0, 0.4, 0.2], [0.026, 0.018, 0.055], 0.8, "#5b648c"), part(ball(9, 6), "#2d3350", [0.03, 0.018, 0.02], [0, -0.7, -0.2], [0.026, 0.018, 0.055], 0.8, "#8089ad")], mat: "solid" })],
  ["cockle", () => ({ parts: [part(ball(10, 7), "#dccdb4", [0, 0.022, 0], [0, 0, 0], [0.045, 0.03, 0.04], 0.4, "#f6ecd9")], mat: "solid" })],
];
const weed = (): Made => ({ parts: [0, 1, 2, 3, 4, 5].map((k) => part(ball(7, 5), k % 2 ? "#26290f" : "#3a3514", [(hash(k, 1, 3) - 0.5) * 0.34, 0.012, (hash(k, 2, 3) - 0.5) * 0.12], [0, hash(k, 3, 3) * 3, 0], [0.11, 0.018 + (k % 3) * 0.008, 0.034], 0.6, "#5d5a26")), mat: "solid", shadow: false });
/** A plate of sea ice, broken at the edges and blue where it is thick. */
function floe(seed: number): Made {
  const n = 9, shape = new THREE.Shape();
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, r = 0.72 + hash(i, seed, 5) * 0.34; if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.045, bevelSegments: 2 });
  g.deleteAttribute("uv");
  g.rotateX(-Math.PI / 2);
  return { parts: [part(g, "#3f9cc6", [0, -0.05, 0], [0, 0, 0], 1, 0.3, "#d3e4ee")], mat: "afloat" };
}
const berg = (seed: number): Made => ({ parts: [rock(seed, C("#a9d3e6"), 1.1).scale(0.62, 0.72, 0.5).translate(0, 0.1, 0), part(block(0.5, 0.4, 0.4, 0.2), "#58abd0", [0.42, 0.02, 0.18], [0.1, 0.6, 0.12], 1, 0.4, "#dcebf3")], mat: "afloat" });

/** Whatever lies along the water's edge in one chunk, by climate. */
export function* strew(near: TopographySample, cx: number, cz: number, press: Press) {
  for (let z = cz * CHUNK; z < (cz + 1) * CHUNK; z++) {
    if (z % 4 === 0) yield;
    for (let x = cx * CHUNK; x < (cx + 1) * CHUNK; x++) {
      const c = near(x, z), v = c?.waterVisual;
      if (!c || !v || v.quay || v.kind === "canal" || c.bridge || c.pier || c.ramp || c.feature === "paving") continue;
      const eco = c.habitat?.ecology ?? v.ecology ?? "", polar = /tundra/.test(eco), cold = polar || /boreal/.test(eco), warm = /tropical/.test(eco), sea = v.kind === "sea", r = (n: number) => hash(x, z, 300 + n);
      const px = x + r(0), pz = z + r(1), d = depthInto(near, px, pz), turn = r(2) * 6.3;
      if (c.surface === "water") {
        if (v.ice === "solid" || d < 0.5) continue;
        // Pack ice gathers in drifts, with leads of open water between.
        if ((v.ice === "floes" || (polar && sea)) && noise(x * 0.16, z * 0.16, 31) > 0.46 && r(3) < 0.42) {
          const big = 0.3 + r(4) ** 2 * 0.75;
          if (d > big * 0.7) press.put(`floe${Math.floor(r(5) * 3)}`, () => floe(Math.floor(r(5) * 3)), place(px, c.height * TIER - WATERLINE + 0.02, pz, turn, [big, 1, big * (0.75 + r(6) * 0.4)]));
        } else if (polar && sea && d > 3 && r(7) < 0.012) press.put(`berg${Math.floor(r(5) * 2)}`, () => berg(Math.floor(r(5) * 2) + 4), place(px, c.height * TIER - WATERLINE, pz, turn, 0.8 + r(8) * 0.9));
        continue;
      }
      const sandy = c.surface === "sand" || c.surface === "gravel", y = (qx: number, qz: number) => surfaceHeight(near, qx, qz);
      if (d > -0.05) continue;
      // Shingle: everywhere in the north, elsewhere in patches near the water.
      const stony = (cold ? 5 : warm ? 0.3 : c.surface === "gravel" ? 4 : sea ? 1.6 * +(noise(x * 0.22, z * 0.22, 33) > 0.5) : 1.4) * Math.max(0, 1 + d / (sea ? 5 : 1.6)), tone = sandColour(c).clone().lerp(C(cold ? "#767c84" : "#a89c8c"), 0.6);
      if (sandy || d > -0.9) for (let i = 0; i < 5; i++) if (r(10 + i) < stony / 5) {
        const qx = x + r(20 + i), qz = z + r(30 + i), big = 0.03 + r(40 + i) ** 3 * (cold ? 0.15 : 0.1), k = 0.75 + r(50 + i) * 0.6;
        press.put(`shingle${i % 3}`, () => ({ parts: [rock(i + 20, C("#ffffff"), 0.55)], mat: "solid", shadow: false }), place(qx, y(qx, qz) + big * 0.15, qz, r(60 + i) * 6.3, big), new THREE.Color(tone.r * k, tone.g * k, tone.b * k * (0.96 + r(70 + i) * 0.1)));
      }
      if (!sandy || !sea) continue;
      // The tide line: a ragged string of weed, thickest in cool seas.
      if (!warm && !polar && Math.abs(d + 1.55 + (noise(x * 0.5, z * 0.5, 32) - 0.5) * 0.7) < 0.42 && r(80) < 0.6) press.put("weed", weed, place(px, y(px, pz), pz, turn, 0.7 + r(81) * 0.6));
      if (d < -0.5 && d > -3.4 && r(82) < (warm ? 0.13 : 0.07)) { const kinds = warm ? WARM : COOL, [id, make] = kinds[Math.floor(r(83) * kinds.length)]; press.put(id, make, place(px, y(px, pz) + 0.004, pz, turn, 1.25 + r(84) * 0.6)); }
      if (polar && r(85) < 0.09 && d > -2.2) press.put(`floe${Math.floor(r(5) * 3)}`, () => floe(Math.floor(r(5) * 3)), place(px, y(px, pz) + 0.05, pz, turn, 0.16 + r(86) * 0.24));
    }
  }
}
