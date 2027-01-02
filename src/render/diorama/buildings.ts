import * as THREE from "three";
import type { Place } from "../../core/types";
import { buildingModel, roofWashing } from "../../content/graphics/models";
import { raise, type Site } from "./assemble";
import { BAZAARS } from "./bazaars";
import { HALLS } from "./halls";
import { HUTS } from "./huts";
import { Works, type Kit } from "./kit";
import { MONUMENTS } from "./monuments";
import { hash, seedOf } from "./pixels";
import { styleFor } from "./traditions";
import { WORKSITES } from "./worksites";

/** Models in memory, longest unused first. A street can need more than the cache holds. */
const kits = new Map<string, Kit & { users: number }>(), MOST = 140;
function trim(limit: number) {
  for (const [key, kit] of kits) {
    if (kits.size <= limit) break;
    if (kit.users) continue;
    for (const part of [kit, ...kit.turns].flatMap((q) => q.parts)) part.geo.dispose();
    kits.delete(key);
  }
}
const TURNS: Record<string, number> = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 };
type Plot = Pick<Place, "sprite" | "w" | "h" | "x" | "y"> & Partial<Pick<Place, "name" | "shopKind">> & { entrance?: { x: number; y: number } };
type Setting = Pick<Site, "year" | "lat" | "lon"> & { seed?: string };
// Only the stock visible from the street distinguishes otherwise identical shop kits.
function wares(kind?: string): Site["wares"] {
  switch (kind) {
    case "bread": case "meat": case "cloth": case "tools": case "books": case "fish": case "grocery": return kind;
    case "cafe": case "pub": case "drink": case "tea": case "eatery": case "pots":
    case "oil": case "apothecary": return "vessels";
  }
}

// "yard-stable-east" is an East Asian stable. Its east-facing sprite ends in "-east-east".
const regionalYard = /^yard-(?:stable(?:-gentry)?|byre|henhouse)-east$/;
const namedStore = /^worksite-.*store/;
const houseCourt = /^(?:(?:east|west|south)asian-courtyard|roman-domus|study-courtyard-urban-(?:wide|hall))/;

/** The street a building faces, and its plot seen from there. */
export function siteOf(place: Plot, { year, lat, lon }: Setting = {}) {
  const m = buildingModel(place.sprite) as unknown as { wall: string; roofMaterial: string; stories?: number; buildingFunction?: string; wealthTier?: number; label: string; height: number }, e = place.entrance,
    precinct = /^precinct/.test(place.sprite);
  // The town can move an entrance away from the side its sprite faces. People use the entrance.
  const suffix = precinct || regionalYard.test(place.sprite) ? undefined : place.sprite.match(/-(north|east|west)$/);
  const base = suffix ? place.sprite.slice(0, -suffix[0].length) : place.sprite;
  const facing = precinct ? "south" : !e ? suffix?.[1] ?? "south"
    : e.y >= place.y + place.h ? "south" : e.y < place.y ? "north"
    : e.x >= place.x + place.w ? "east" : e.x < place.x ? "west" : "south";
  const side = facing === "east" || facing === "west";
  const ex = e ? e.x + 0.5 - place.x - place.w / 2 : 0, ez = e ? e.y + 0.5 - place.y - place.h / 2 : 0, door = facing === "south" ? ex : facing === "north" ? -ex : facing === "east" ? -ez : ez, role = base.match(/-(row|shop|wide|tall|cottage|hut|stall|inn|hall|colonnade|midrise|office)(-|$)/)?.[1] ?? "";
  const W = side ? place.h : place.w, D = side ? place.w : place.h, storeys = m.stories ?? Math.max(1, Math.min(4, Math.round((m.height - 14) / 40)));
  return { site: { year, lat, lon, W, D, door: Math.min(W / 2 - 0.7, Math.max(0.7 - W / 2, door)), storeys, role, use: m.buildingFunction, wealth: m.wealthTier, family: base, wall: m.wall, roofing: m.roofMaterial, wares: wares(place.shopKind), label: namedStore.test(base) && place.name ? place.name : m.label } satisfies Site, facing, base };
}
/** A building's model, turned to its street, its origin at the middle of its plot. */
export function* house(place: Plot, setting: Setting = {}): Generator<void, THREE.Group> {
  const { site, facing, base } = siteOf(place, setting);
  const landmark = MONUMENTS.find(([q]) => q.test(base))?.[1];
  const special = HUTS.find(([q]) => q.test(base))?.[1] ?? HALLS.find(([q]) => q.test(base))?.[1]
    ?? WORKSITES.find(([q]) => q.test(base))?.[1] ?? landmark ?? BAZAARS.find(([q]) => q.test(base))?.[1];
  // Share three sets of fittings across a neighbourhood. A new game can reuse the same
  // sprite in a different century or climate, so the setting must travel with the kit.
  const washing = roofWashing(place), salt = setting.seed ? seedOf(setting.seed) : 5;
  const own = landmark && !houseCourt.test(base) ? 0 : Math.floor(hash(place.x, place.y, salt) * 3);
  const key = [base, site.W, site.D, site.door.toFixed(1), own, +washing, site.year, site.lat, site.lon, site.wares, namedStore.test(base) ? site.label : ""].join(":");
  let kit = kits.get(key);
  if (!kit) {
    yield;
    const w = new Works((seedOf(base) + own * 2741) % 9973, washing);
    if (special) special(w, site); else raise(w, styleFor(site, w), site);
    yield;
    kit = { ...yield* w.build(), users: 0 };
    trim(MOST - 1);
  } else kits.delete(key);
  kits.set(key, kit);
  const g = new THREE.Group();
  g.addEventListener("added", () => { kit.users++; });
  g.addEventListener("removed", () => {
    kit.users--;
    if (kits.size > MOST) trim(MOST);
    g.traverse((m) => { if (m instanceof THREE.InstancedMesh) m.dispose(); });
  });
  const hang = (to: THREE.Object3D, parts: Kit["parts"]) => { for (const k of parts) { const m = new THREE.Mesh(k.geo, k.mat); m.castShadow = m.receiveShadow = true; to.add(m); } };
  hang(g, kit.parts);
  g.userData.turns = kit.turns.map(({ at, axis, speed, parts }) => { const o = new THREE.Group(); o.position.copy(at); hang(o, parts); g.add(o); return { o, axis, speed }; });
  g.position.set(place.x + place.w / 2, 0, place.y + place.h / 2);
  g.rotation.y = TURNS[facing];
  g.userData.front = new THREE.Vector3(site.door, 1.1, site.D / 2 + 0.55).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y);
  g.userData.lamps = kit.lamps.map(p => p.clone().applyQuaternion(g.quaternion));
  g.userData.vents = kit.vents.map(({ at, big }) => ({ at: at.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y), big }));
  return g;
}
