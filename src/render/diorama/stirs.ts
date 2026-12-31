import * as THREE from "three";
import type { TopographyCell } from "../../core/topography";
import type { Air } from "./air";
import { knock, shared } from "./clay";
import type { Marks } from "./marks";

/** What a plant sheds when it is shaken: how tall it is, how wide, and the colours of its leaves. */
export function sheds(sprite: string, tall: number, season: string, snow: number) {
  const tree = /^nature-/.test(sprite) && !/tuft|shrub|bush|fern|rock|stone|boulder|stump|log|flower|reed|cactus|agave|mound/.test(sprite), bush = /shrub|bush|fern|heath|scrub|hedge|bamboo/.test(sprite), needle = /pine|spruce|fir|larch|juniper|cedar|cypress/.test(sprite), palm = /palm|banana|pandan|fern/.test(sprite), bare = /bare/.test(sprite) || (season === "winter" && !needle && /oak|beech|birch|maple|elm|ash|lime|poplar|willow|apple|cherry/.test(sprite));
  if (!tree && !bush) return undefined;
  const tones = snow > 0.3 ? ["#ffffff", "#e6effa"] : /spring/.test(sprite) && /cherry|apple|plum|almond|peach|blossom/.test(sprite) ? ["#ffd3e2", "#ffeaf2", "#ffb8d0"] : /autumn/.test(sprite) ? ["#e8842c", "#f2b23a", "#c9482a", "#d9a03a"] : needle ? ["#3f7a44", "#5a944e"] : palm ? ["#7fb04a", "#a8c25a"] : ["#5aa63e", "#86c752", "#3f8a3a"];
  return { tall: tree ? Math.max(2.2, Math.min(5.5, tall)) : 0.9, wide: tree ? 1.15 : 0.45, tones, bare: bare && snow <= 0.3, tree, needle };
}
/** Something ran into, or struck, whatever stands in a cell. Returns whether it was a plant. */
export function jolt(o: { air: Air; x: number; y: number; z: number; dx: number; dz: number; force: number; sprite?: string; tall: number; season: string; snow: number }) {
  const s = o.sprite ? sheds(o.sprite, o.tall, o.season, o.snow) : undefined; if (!s) return undefined;
  knock(o.x, o.z, o.dx, o.dz, o.force);
  const many = s.bare ? 0 : Math.round((s.tree ? 17 : 8) * o.force * (s.needle && o.snow < 0.3 ? 0.5 : 1));
  for (let i = 0; i < many; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * s.wide; o.air.puff(o.x + Math.cos(a) * r, o.y + s.tall * (0.52 + Math.random() * 0.4), o.z + Math.sin(a) * r, s.tones[i % s.tones.length], o.snow > 0.3 ? { size: 0.09, life: 1.4, up: 0.1, spread: 0.3, fall: 6, grow: 0, floor: o.y } : { size: s.needle ? 0.1 : 0.19, life: 3.8, up: 0.3, spread: 0.7, fall: 2 + Math.random() * 1.4, leaf: true, floor: o.y }); }
  if (o.snow > 0.3) o.air.puff(o.x, o.y + s.tall * 0.6, o.z, "#ffffff", { size: 0.3, life: 0.7, up: 0.2, spread: 1, fall: 1.5, n: 5 });
  return s;
}
const WOOD = /tree|oak|pine|beech|birch|trunk|log|stump|fence|post|crate|barrel|table|bench|cart|door|nature-(?!rock|boulder|stone)/, STONE = /rock|stone|boulder|wall|ore|anvil|well|statue/;
/** What flies where a tool lands. */
export function chips(air: Air, pose: string, at: THREE.Vector3, floor: number, what: string, c: TopographyCell | undefined) {
  if (/dig|till|rake|plunge/.test(pose)) { const tone = c?.surface === "sand" ? "#e2c48a" : c?.surface === "snow" ? "#ffffff" : "#8a5f3a"; air.puff(at.x, floor + 0.05, at.z, tone, { size: 0.075, life: 0.7, up: 2.4, spread: 1.1, fall: 8, grow: 0, n: 9 }); return; }
  if (/reap|sickle|scythe/.test(pose)) { air.puff(at.x, floor + 0.3, at.z, "#e6cd7a", { size: 0.12, life: 1.2, up: 1.6, spread: 1.2, fall: 2.6, leaf: true, n: 9 }); return; }
  if (STONE.test(what)) { air.glow(at.x, at.y, at.z, "#ffd98a", { up: 2, spread: 2.2, fall: 7, n: 7 }); air.puff(at.x, at.y, at.z, "#b9b0a2", { size: 0.06, life: 0.6, up: 1.8, spread: 1.3, fall: 8, grow: 0, n: 6 }); }
  else if (WOOD.test(what)) air.puff(at.x, at.y, at.z, "#e2b478", { size: 0.075, life: 0.8, up: 1.9, spread: 1.5, fall: 7, grow: 0, n: 9 });
}
/** The leavings of a job, once a stroke. */
export function labour(air: Air, marks: Marks, pose: string, at: THREE.Vector3, floor: number, seed: number) {
  const { x, y, z } = at, p = (tone: string, o: Parameters<Air["puff"]>[4]) => air.puff(x, y, z, tone, o);
  switch (pose) {
    case "work-hammer": air.glow(x, y - 0.05, z, "#ffc766", { up: 1.9, spread: 1.7, fall: 6, n: 7 }); break;
    case "work-chisel": p("#d8cfbf", { size: 0.045, life: 0.5, up: 1.2, spread: 0.9, fall: 7, grow: 0, n: 4 }); break;
    case "work-saw": p("#ecc98a", { size: 0.035, life: 0.7, up: 0.4, spread: 0.4, fall: 4, grow: 0, n: 5 }); break;
    case "work-sweep": air.puff(x, floor + 0.04, z, "#dcc8a0", { size: 0.09, life: 0.7, up: 0.45, spread: 0.8, n: 4 }); break;
    case "work-pound": case "work-knead": case "work-quern": case "work-grind": p("#fbf3e0", { size: 0.06, life: 0.6, up: 0.5, spread: 0.45, n: 3 }); break;
    case "work-stir": p("#f4f1ea", { size: 0.1, life: 1.6, up: 0.7, spread: 0.12, grow: 1.6, n: 2 }); break;
    case "work-scrub": case "work-rinse": p("#eefcff", { size: 0.05, life: 0.9, up: 0.8, spread: 0.6, fall: 2.4, grow: 0.3, n: 4 }); break;
    case "work-pour": p("#9fd6e8", { size: 0.035, life: 0.4, up: 0, spread: 0.1, fall: 7, grow: 0, n: 4 }); break;
    case "work-tend": p("#86c752", { size: 0.08, life: 0.9, up: 1, spread: 0.6, fall: 2.4, leaf: true, n: 2 }); break;
    case "work-scrape": p("#d9b98a", { size: 0.05, life: 0.6, up: 0.6, spread: 0.6, fall: 5, grow: 0, n: 3 }); break;
    case "cense": p("#efe9dd", { size: 0.08, life: 2, up: 0.6, spread: 0.12, grow: 1.8, n: 2 }); break;
    case "play-strum": case "play-drum": case "play-flute": marks.float("note", at.clone().add(new THREE.Vector3(Math.sin(seed * 9 + shared.uTime.value) * 0.3, 0.5, 0)), seed); break;
  }
}
