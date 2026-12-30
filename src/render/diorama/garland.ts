import * as THREE from "three";
import { ball, part, ring, turned } from "./clay";
import { posy } from "./cover";
import { bloom } from "./flora";
import { foliage, v3 } from "./leaves";
import { hash } from "./pixels";
import { cobble, Press, tuft } from "./plants";

const C = (c: string) => new THREE.Color(c);
export type Setting = {
  ecology: string; season: string; year: number; seed: number; W: number; D: number; /** Where along the front the way in is. */ door: number; storeys: number; roofing: string; turf: THREE.Color;
  /** The land by the wall, from the building's own middle: how high it lies, and whether anything could root there. */
  ground: (x: number, z: number) => { y: number; soft: boolean } | undefined;
};
/** How readily things grow on a house here. */
const lushness = (eco: string) => (/tropical|wetland/.test(eco) ? 1 : /temperate|woodland/.test(eco) ? 0.85 : /mediterranean|scrub|chaparral/.test(eco) ? 0.7 : /grassland|savanna/.test(eco) ? 0.5 : /boreal/.test(eco) ? 0.4 : /desert/.test(eco) ? 0.16 : /tundra/.test(eco) ? 0.08 : 0.6);
const BLOSSOM = [["hot", /tropical|savanna|mediterranean|scrub/, ["#c93f86", "#d9632f", "#e8ddc8", "#c9a02c"]], ["mild", /./, ["#e6dccb", "#cf7f94", "#8583c4", "#c98f3a"]]] as const;

/**
 * Greenery on and about a finished building: a creeper up a corner and along the eaves, moss and grass on an old roof,
 * pots by the door, and whatever seeds itself at the foot of the walls. It feels for the walls with rays, so it fits any building.
 */
export function* garland(home: THREE.Object3D, s: Setting): Generator<void, THREE.Group> {
  const out = new THREE.Group(), press = new Press(), r = (k: number) => hash(s.seed, k, 611), lush = lushness(s.ecology) * (s.season === "winter" ? 0.45 : 1), modern = s.year > 1945 && s.storeys > 2, autumn = s.season === "autumn" && /temperate|boreal/.test(s.ecology), flowering = s.season !== "winter";
  home.updateMatrixWorld(true);
  const meshes: THREE.Object3D[] = [], ray = new THREE.Raycaster(), inward = new THREE.Matrix3(), back = home.matrixWorld.clone().invert(); home.traverse((o) => { if (o instanceof THREE.Mesh) meshes.push(o); });
  const feel = (from: THREE.Vector3, way: THREE.Vector3) => {
    ray.set(from.clone().applyMatrix4(home.matrixWorld), way.clone().transformDirection(home.matrixWorld)); ray.far = 14;
    const hit = ray.intersectObjects(meshes, false)[0]; if (!hit?.face) return undefined;
    const n = hit.face.normal.clone().applyMatrix3(inward.getNormalMatrix(hit.object.matrixWorld)).transformDirection(back); if (n.dot(way) > 0) n.negate();
    return { p: hit.point.applyMatrix4(back), n };
  };
  const flat = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), spin = new THREE.Quaternion(), on = (p: THREE.Vector3, n: THREE.Vector3, size: number, turn: number, axis = flat) => new THREE.Matrix4().compose(p, q.setFromUnitVectors(axis, n).multiply(spin.setFromAxisAngle(axis, turn)), v3(size, size, size)).clone();
  const [, , hues] = BLOSSOM.find(([, where]) => where.test(s.ecology))!, hue = hues[Math.floor(r(1) * hues.length)], side = s.door > 0.2 ? -1 : s.door < -0.2 ? 1 : r(2) < 0.5 ? -1 : 1, half = s.W / 2;
  const kind = autumn ? ["#5a1f16", "#c9582a"] : /tropical/.test(s.ecology) ? ["#1c5a34", "#6fb845"] : ["#2c5a30", "#8ab84e"];
  const ivy = (m: THREE.Matrix4, k: number) => press.put(`ivy:${kind[0]}`, () => ({ parts: foliage(v3(0, 0, 0.02), [0.26, 0.26, 0.1], 0.15, C(kind[0]), C(kind[1]), 7, 30, 0.35), mat: "leaf" }), m, new THREE.Color().setScalar(0.86 + hash(s.seed, k, 3) * 0.28));
  const blossom = (m: THREE.Matrix4) => press.put(`blossom:${hue}`, () => ({ parts: [0, 1, 2, 3].flatMap((i) => bloom(v3(Math.cos(i * 2.2) * 0.1 * (i ? 1 : 0), 0.1, Math.sin(i * 2.2) * 0.1 * (i ? 1 : 0)), 0.065 - i * 0.006, hue, "#e9c35c", 5)).map((g) => g.rotateX(Math.PI / 2)), mat: "leaf", shadow: false }), m);
  const byDoor = (x: number, y: number, m = 0.72) => Math.abs(x - s.door) < m && y < 1.95;

  if (!modern && r(3) < lush * 0.72) {
    const rich = 0.55 + r(4) * 0.45, x0 = side * (half - 0.35), climb: { x: number; y: number; k: number }[] = []; let top = 0.3;
    // How high the wall goes before it turns into eaves.
    for (let y = 0.5; y < 7; y += 0.35) { yield; const h = feel(v3(x0, y, s.D / 2 + 5), v3(0, 0, -1)); if (!h || h.n.z < 0.6 || h.p.z < s.D / 2 - 2.2) break; top = y; }
    yield;
    // An open shed has nothing to climb.
    if (top > 1.2) {
    const reach = Math.min(s.W * 0.75, 1.2 + rich * 3.4), up = Math.round(top * 5 * rich) + 4, over = Math.round(reach * 3.6 * rich);
    for (let i = 0; i < up; i++) { const t = i / up; climb.push({ x: x0 - side * (r(20 + i) * (0.28 + t * 0.5)), y: 0.12 + t * (top - 0.05), k: 1.1 - t * 0.2 }); }
    for (let i = 0; i < over; i++) { const t = i / over, x = x0 - side * t * reach; climb.push({ x, y: top - 0.05 - r(60 + i) * 0.22, k: 1.05 - t * 0.45 }); if (r(100 + i) < 0.4) for (let j = 1; j <= 1 + r(140 + i) * 2.4; j++) climb.push({ x: x + (r(180 + i + j) - 0.5) * 0.12, y: top - 0.2 - j * 0.25, k: 0.75 - j * 0.12 }); }
    for (const [i, c] of climb.entries()) {
      if (i % 2) yield;
      if (byDoor(c.x, c.y)) continue;
      const h = feel(v3(c.x, c.y, s.D / 2 + 5), v3(0, 0, -1)); if (!h || h.n.z < 0.35) continue;
      ivy(on(h.p, h.n, c.k * (0.8 + r(220 + i) * 0.45), r(260 + i) * 6.3), i);
      if (flowering && !autumn && r(300 + i) < 0.42) blossom(on(h.p.clone().addScaledVector(h.n, 0.03).add(v3((r(340 + i) - 0.5) * 0.2, (r(380 + i) - 0.5) * 0.2, 0)), h.n, 0.8 + r(420 + i) * 0.5, r(460 + i) * 6.3));
    }
    // It has started round the corner too.
    for (let i = 0; i < 9 * rich; i++) { if (i % 2) yield; const h = feel(v3(side * (half + 5), 0.2 + r(500 + i) * top * 0.8, s.D / 2 - 0.35 - r(520 + i) * 0.9), v3(-side, 0, 0)); if (h && h.n.x * side > 0.5) ivy(on(h.p, h.n, 0.7 + r(540 + i) * 0.4, r(560 + i) * 6.3), i + 50); }
    }
    yield;
  }

  // An old roof grows its own garden.
  if (/thatch|turf|straw|reed|shingle|wood|bark|slate|stone/.test(s.roofing) && !modern) {
    const soft = /thatch|turf|straw|reed/.test(s.roofing), n = Math.round(lush * (soft ? 12 : 5) * (0.4 + r(5)));
    for (let i = 0; i < n; i++) {
      if (i % 2) yield;
      const h = feel(v3((r(600 + i) - 0.5) * (s.W - 0.6), 14, s.D / 2 - r(620 + i) ** 1.4 * s.D * 0.75), v3(0, -1, 0));
      if (!h || h.n.y < 0.35 || h.n.y > 0.985 || h.p.y < 1) continue;
      if (soft && r(640 + i) < 0.45) press.put("roof-grass", tuft(7, 0.2, 0.06, 0.09, 0.1, 5, 0.4), on(h.p, v3(0, 1, 0), 0.8 + r(660 + i) * 0.6, r(680 + i) * 6.3, v3(0, 1, 0)), s.turf);
      else press.put("roof-moss", () => ({ parts: [[0, 0, 0.15], [0.14, 0.05, 0.1], [-0.1, 0.1, 0.085]].map(([x, z, k]) => part(ball(10, 6), "#3a4322", [x, 0, z], [0, 0, 0], [k, k * 0.2, k * 0.9], 0.08, "#69743a")), mat: "solid", shadow: false }), on(h.p, h.n, 0.8 + r(700 + i) * 0.9, r(720 + i) * 6.3, v3(0, 1, 0)));
      if (soft && flowering && r(740 + i) < 0.3) press.put(`posy:${hue}`, posies(hue), on(h.p, v3(0, 1, 0), 0.7, r(760 + i) * 6.3, v3(0, 1, 0)));
    }
    yield;
  }

  // Along the foot of the wall the broom never reaches.
  for (let i = 0, n = Math.round(s.W / 0.36); i < n; i++) {
    if (i % 2) yield;
    const x = -half + ((i + r(800 + i)) / n) * s.W; if (Math.abs(x - s.door) < 0.62) continue;
    const wall = feel(v3(x, 0.3, s.D / 2 + 5), v3(0, 0, -1)); if (!wall || wall.n.z < 0.5) continue;
    const z = wall.p.z + 0.1 + r(840 + i) * 0.16, g = s.ground(x, z); if (!g) continue;
    const at = v3(x, g.y - 0.015, z), up = v3(0, 1, 0), pick = r(880 + i), turn = r(900 + i) * 6.3;
    if (pick < (g.soft ? 0.2 + lush * 0.5 : 0.08)) press.put("foot-grass", tuft(10, 0.26, 0.07, 0.12, 0.14, 9, 0.45), on(at, up, 0.7 + r(920 + i) * 0.7, turn, up), s.turf);
    if (g.soft && flowering && r(940 + i) < lush * 0.24) press.put(`posy:${hue}`, posies(hue), on(at.clone().setZ(z + 0.07), up, 0.8 + r(960 + i) * 0.4, turn, up));
    if (pick > 0.86) press.put("cobble1", cobble(3), on(at, up, 0.07 + r(980 + i) * 0.1, turn, up), new THREE.Color(0.55, 0.5, 0.44));
  }

  // And somebody has put pots out.
  if (s.year > -6000 && r(6) < 0.3 + lush * 0.45) {
    const glaze = ["#a4623f", "#8a5236", "#b98a5c", s.year > 900 ? "#4f7480" : "#9a5a3c"][Math.floor(r(7) * 4)], sides = r(8) < 0.45 ? [-1, 1] : [r(9) < 0.5 ? -1 : 1];
    for (const e of sides) for (let i = 0; i < 1 + Math.floor(r(10 + e) * 2.4); i++) {
      yield;
      const x = s.door + e * (0.82 + i * 0.36); if (Math.abs(x) > half - 0.15) continue;
      const wall = feel(v3(x, 0.35, s.D / 2 + 5), v3(0, 0, -1)), g = wall && s.ground(x, wall.p.z + 0.26); if (!wall || !g || wall.n.z < 0.5) continue;
      const v = Math.floor(r(1000 + i + e * 7) * 3), leafy = lush > 0.2;
      press.put(`pot:${glaze}:${v}:${hue}:${flowering}:${leafy}`, () => ({ parts: [
        part(turned([[0, 0], [0.62, 0], [0.86, 0.5], [0.98, 1], [1.1, 1.02], [1.1, 1.2], [0.92, 1.2], [0.86, 1.05], [0, 1.05]], 18), C(glaze).multiplyScalar(0.86), [0, 0, 0], [0, 0, 0], v === 1 ? [0.13, 0.17, 0.13] : [0.15, 0.13, 0.15], 0.42, C(glaze).multiplyScalar(1.12)), part(ring(0.09, 18), C(glaze).multiplyScalar(0.7), [0, 0.09, 0], [Math.PI / 2, 0, 0], 0.132, 0.42),
        ...(leafy ? foliage(v3(0, v === 1 ? 0.38 : 0.28, 0), v === 1 ? [0.16, 0.22, 0.16] : [0.2, 0.15, 0.2], 0.13, C("#1f5230"), C("#7fb04a"), v + 3, 46) : foliage(v3(0, 0.22, 0), [0.1, 0.12, 0.1], 0.1, C("#4a6448"), C("#a3b48a"), v, 20)),
        ...(flowering && leafy && v !== 1 ? [0, 1, 2, 3, 4].flatMap((k) => bloom(v3(Math.cos(k * 1.3) * 0.12, 0.4 - (k % 2) * 0.05, Math.sin(k * 1.3) * 0.12), 0.055, hue, "#e9c35c", 5)) : []),
      ], mat: "leaf" }), on(v3(x, g.y, wall.p.z + 0.26 + r(1040 + i) * 0.05), v3(0, 1, 0), 0.85 + r(1060 + i + e) * 0.4, r(1080 + i) * 6.3, v3(0, 1, 0)));
    }
  }
  yield;
  press.flush(out);
  return out;
}
const posies = (hue: string) => () => ({ parts: posy(5, 0.075, 0.2, [hue, new THREE.Color(hue).lerp(new THREE.Color("#fff6e6"), 0.35).getStyle()], "#e0b64a", 0.15, 3), mat: "flower" as const, shadow: false });
