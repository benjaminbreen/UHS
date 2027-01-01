import * as THREE from "three";
import { ball, dressed, part } from "./clay";
import { cliffMats } from "./cliffs";
import { groundMats } from "./ground";
import { houseMats } from "./kit";
import { plantMats } from "./plants";
import { coat } from "./quads";
import { streetMats } from "./streets";
import { thingMats } from "./things";
import { waterMaterial } from "./water";

/** One of each material met out of doors, in the forms it is drawn in, to have its shaders built from. */
export function* stock(): Generator<THREE.Object3D> {
  const g = part(ball(4, 3), "#fff"), one = (m: THREE.Material) => new THREE.Mesh(g, m);
  const many = (m: THREE.Material) => { const q = new THREE.InstancedMesh(g, m, 1); q.setColorAt(0, new THREE.Color()); return q; };
  for (const m of [...groundMats, waterMaterial, ...cliffMats, ...houseMats, ...streetMats, ...thingMats, dressed, coat]) yield one(m());
  for (const m of plantMats) yield many(m());
  for (const m of [dressed, coat]) yield new THREE.SkinnedMesh(g, m());
}
