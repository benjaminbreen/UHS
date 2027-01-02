import { FreeWalk } from "../src/render/free-walk";
import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { generateAppearance, walkingStyles, armours, bags, beardStyles, beltStyles, earOrnaments, faceMarks, footwear, garments, hairdresses, hairOrnaments, hairStyles, headLoads, headwear, leggings, makeups, masks, motifs, neckStyles, neckwear, shields, sidearms, silhouettes, trimPatterns, type CharacterAppearance, type HurtLook } from "../src/core/character";
import type { TopographyCell } from "../src/core/topography";
import type { Place } from "../src/core/types";
import { buildingModels, roofWashing } from "../src/content/graphics/models";
import { faunaStates } from "../src/core/fauna";
import { faunaProfiles } from "../src/content/fauna";
import { creature } from "../src/render/diorama/beasts";
import { Works } from "../src/render/diorama/kit";
import { styleFor } from "../src/render/diorama/traditions";
import { house, siteOf } from "../src/render/diorama/buildings";
import { buildCliffs } from "../src/render/diorama/cliffs";
import { strew } from "../src/render/diorama/shores";
import { masonry, type EdgeStyle } from "../src/content/settlements/terraces";
import type { WorldSetting } from "../src/content/geography/types";
import { CHUNK, buildGround, depthInto, disposeChunk, elevation, surfaceHeight, swardOf, TIER, WATERLINE } from "../src/render/diorama/ground";
import props from "../src/content/graphics/props.json" with { type: "json" };
import type { StreetStroke } from "../src/world/v3/street-geometry";
import { MOTORS, shell } from "../src/render/diorama/motors";
import { mover } from "../src/render/diorama/movers";
import { crewPlace, VehicleLayer, type VehicleFrame } from "../src/render/vehicles";
import type { Vehicle } from "../src/world/v3/conveyances";
import { HarborLayer } from "../src/render/harbor";
import { containerMove } from "../src/world/v3/harbor";
import { buildStreets, KERB } from "../src/render/diorama/streets";
import { walkHeight, wallPiece } from "../src/render/diorama/walls";
import { Glide } from "../src/render/diorama/glide";
import type { StagePosition } from "../src/render/WorldScene";
import { walkOf, chooseLeap, chooseTouch, keys, LEAPS, posed, still, TOUCHES, type Leap, type Moment } from "../src/render/diorama/moves";
import { Person } from "../src/render/diorama/people";
import { writingTool } from "../src/render/diorama/tools";
import { STUFFS, stuffOf, WEAVES } from "../src/render/diorama/cloth";
import { ARM_L, LEG_L, EYES, PALM_L } from "../src/render/diorama/figure";
import { cover } from "../src/render/diorama/cover";
import { plantMould, snowed } from "../src/render/diorama/flora";
import { reliefOf } from "../src/render/diorama/relief";
import { dress, Press } from "../src/render/diorama/plants";
import { bloomsAt } from "../src/content/ecology/blooms";
import { CENTRES } from "../src/render/diorama/centres";
import { ALTARS } from "../src/render/interiors/altars";
import { buildRoom, sink, updateStand } from "../src/render/diorama/rooms";
import { Detail, Lens, Rig } from "../src/render/diorama/lens";
import { guideEdge } from "../src/render/diorama/marks";
import { thing } from "../src/render/diorama/things";
import { carry, heldFor, heldItem, heldLoad } from "../src/render/diorama/held";
import { garland } from "../src/render/diorama/garland";
import { hourLight } from "../src/render/diorama/sky";
import { pools, reflection } from "../src/render/diorama/sun";
import { itemColors } from "../src/render/item-art";
import { deliveryItem, portableProps } from "../src/render/characters/props";
import { defaultLiveGraphicsSettings, DISPLAY_SETTINGS_KEY, storedDisplaySettings } from "../src/render/live-graphics";
import { activityPose, instrumentPose, poses, practicePose, workPoseFor } from "../src/render/characters/poses";
import { generateCharacter } from "../src/content/characters/generate";
import { personalItem } from "../src/core/livelihood";
import { places } from "../src/content/geography/places";
import { settingFor } from "../src/content/geography/resolve";
import { buildInterior, type InteriorLayout } from "../src/world/interior";
import { furnish } from "../src/render/diorama/furnish";
import type { Kind, Prop, RoomParams } from "../src/render/interiors/room";

const finite = (o: THREE.Object3D | THREE.BufferGeometry) => {
  const check = (g: THREE.BufferGeometry) => {
    const p = g.attributes.position;
    expect(p.count).toBeGreaterThan(0);
    for (let i = 0; i < p.array.length; i++) if (!Number.isFinite(p.array[i])) throw Error(`vertex ${i} is ${p.array[i]}`);
  };
  if (o instanceof THREE.BufferGeometry) check(o);
  else o.traverse((m) => { if (m instanceof THREE.Mesh) check(m.geometry); });
};
function checkBounds(group: THREE.Group) {
  const mesh = group.getObjectByProperty("isSkinnedMesh", true) as THREE.SkinnedMesh, at = new THREE.Vector3();
  group.updateMatrixWorld(true);
  for (let i = 0; i < mesh.geometry.attributes.position.count; i += 211)
    if (!mesh.frustumCulled || !mesh.boundingSphere?.containsPoint(mesh.getVertexPosition(i, at))) throw Error(`Pose outside culling bound at vertex ${i}`);
}
const look = (wearing: Partial<CharacterAppearance["wearing"]> = {}, rest: Partial<CharacterAppearance> = {}): CharacterAppearance => ({
  height: 0, build: 0, skin: "#b57a50", hairColor: "#2a1c18", hair: "cropped", beard: "none", ...rest,
  wearing: { garment: "tunic", color: "#a03a2a", lowerColor: "#4a3a2a", trim: "#e0b050", cloak: false, cloakColor: "#333333", headwear: "none", necklace: false, earrings: false, ...wearing },
});

describe("diorama view", () => {
  it("is off unless chosen", () => {
    expect(defaultLiveGraphicsSettings.visualStyle).toBe("pixel");
  });
  it("models every garment, hat, haircut and beard", () => {
    const looks = [
      ...garments.map((garment) => look({ garment })), ...headwear.map((h) => look({ headwear: h, headColor: "#aa8844" })), ...hairdresses.map((hairdress) => look({ hairdress })),
      ...hairStyles.map((hair) => look({}, { hair })), ...beardStyles.map((beard) => look({}, { beard })), ...leggings.map((l) => look({ garment: "shirt", leggings: l })),
    ];
    // Everything worn with something, a few at a time.
    const parts = { armour: armours, bag: bags, belt: beltStyles, footwear, hairOrnament: hairOrnaments, headLoad: headLoads, makeup: makeups, mask: masks, motif: motifs, neckStyle: neckStyles, neckwear, shield: shields, sidearm: sidearms, silhouette: silhouettes, trimPattern: trimPatterns };
    for (let i = 0; i < motifs.length; i++) looks.push(look({ garment: garments[i % garments.length], necklace: true, quality: i % 3, ...Object.fromEntries(Object.entries(parts).map(([k, list]) => [k, list[i % list.length]])) }, { adornment: { ears: earOrnaments[i % earOrnaments.length], marks: faceMarks[i % faceMarks.length] } }));
    for (const a of looks) { const p = new Person(a, 30, "x"); finite(p.group); p.dispose(); }
  });
  it("models everything a person can hold, at a size a hand can manage", () => {
    const items = [...Object.keys(itemColors), "garment-tunic~wool.madder.1", "footwear-boots", "headwear-turban", "axe", "spade"].map((id) => [id, heldItem(id)] as const);
    const loads = portableProps.flatMap(({ sprite }) => [undefined, "head", "back"].map((how) => [`${sprite}@${how}`, heldLoad(sprite, how, () => thing(sprite, undefined))] as const));
    for (const [id, held] of [...items, ...loads]) {
      if (!held) throw Error(`${id} has no model`);
      const box = new THREE.Box3();
      for (const { geo } of held.model) { finite(geo); geo.computeBoundingBox(); box.union(geo.boundingBox!); }
      expect(box.getSize(new THREE.Vector3()).multiplyScalar(held.scale ?? 1).length(), id).toBeLessThan(1.9);
    }
    expect(heldLoad("study-propb-basket-0", undefined, () => [])!.bearing).toBe("hang");
    expect(heldLoad("study-propb-basket-0+bread+2", "head", () => [])!.bearing).toBe("head");
  });
  it("performs the generated musician's part indoors and outdoors without duplicating the instrument", () => {
    const setting = settingFor(places.find(p => p.id === "london")!, 1750);
    const actor = generateCharacter(setting, "theatre", "performer", 32, "musician");
    const id = personalItem({ ...actor, inventory: { ...actor.inventory, fan: 1 } });
    expect(id).toBe(actor.heldItem);
    const pose = instrumentPose(id)!;
    expect(pose).toBeDefined();
    expect(activityPose("At work", id, actor.origin.livelihood)).toBe(pose);
    expect(practicePose(id, actor.origin.livelihood, "At home", 200, 500)).toBe(pose);
    expect(practicePose(id, actor.origin.livelihood, "At home", 8000, 500)).toBeUndefined();
    expect(practicePose(id, "musician", "Sleeping", 200, 500)).toBeUndefined();
    expect(practicePose(id, "scribe", "At home", 200, 500)).toBeUndefined();
    expect(activityPose("Playing and telling", id)).toBe(pose);
    expect(workPoseFor("work", "Playing and telling", "", actor.origin.livelihood, id)).toBe(pose);
    expect(activityPose("Listening to the music", id)).toBeUndefined();
    expect(activityPose("Playing and telling")).toBe("talk");
    expect(activityPose("Playing the lute")).toBe("play-strum");
    expect(workPoseFor("visit", "In the square", "", "griot", "lute")).toBe("play-strum");
    const p = new Person(actor.appearance, 32, "performer"), key = "icon:" + id, held = heldFor(key, () => undefined)!;
    carry(p, key, held);
    const hand = new THREE.Box3();
    for (let i = 0; i < 60; i++) {
      p.update({ appearance: p.look, pose, frame: Math.floor(i / 5) % 4, facing: 4, mood: "neutral" }, 0, 0, 0, 0, i / 30, 1 / 30, held.bearing === "arms");
      hand.expandByPoint(p.hand.getWorldPosition(new THREE.Vector3()));
    }
    expect(p.held!.mesh.visible).toBe(false);
    expect(hand.getSize(new THREE.Vector3()).length()).toBeGreaterThan(0.025);
    p.dispose();
  });
  it("opens a carried ledger to write and puts the pen away on leaving", () => {
    expect(writingTool({ "clay-tablet": 1 }, -800)).toBe("clay-tablet");
    expect(writingTool({}, 1350, "east-asian")).toBe("ink-brush");
    expect(writingTool({}, 1990)).toBe("pen");
    const p = new Person(look(), 33, "clerk");
    const pose = activityPose("Writing in the register", "ledger")!;
    expect(pose).toBe("work-write");
    expect(activityPose("Copying sutras and debating in the vihara")).toBe(pose);
    carry(p, "icon:ledger", heldItem("ledger"));
    const path = new THREE.Box3();
    for (let i = 0; i < 40; i++) {
      p.update({ appearance: p.look, pose, frame: Math.floor(i / 6) % 4, facing: 4, mood: "neutral" }, 0, 0, 0, 0, i / 30, 1 / 30, false);
      path.expandByPoint(p.group.getObjectByName("tool:work-write:quill")!.position);
    }
    expect(p.held!.mesh.visible).toBe(false);
    expect(path.getSize(new THREE.Vector3()).x).toBeGreaterThan(0.08);
    p.update({ appearance: p.look, pose: "walk", frame: 0, facing: 4, mood: "neutral" }, 0, 0, 0, 0, 1.5, 1 / 30, false);
    expect(p.held!.mesh.visible).toBe(true);
    expect(p.group.getObjectByName("tool:work-write:quill")).toBeUndefined();
    p.dispose();
  });
  it("carries the named port cargo and picked-up amphora in both arms", () => {
    const item = deliveryItem({ cargo: "wine", visual: "bale", label: "wine amphora" });
    expect(item).toBe("amphora");
    expect(deliveryItem({ cargo: "wine", visual: "bale", label: "wine cask" })).toBe("barrel");
    const model = heldFor("icon:" + item, () => undefined);
    expect(model?.bearing).toBe("arms");
    const prop = portableProps.find(p => p.id === "amphora")!;
    expect(heldFor(prop.sprite, () => undefined)).toBe(model);
  });
  it("distinguishes trade tools sharing a pixel icon and packs the actual basket contents", () => {
    for (const [id, bearing] of [["khipu", "hang"], ["spindle", "fist"], ["lota", "palm"], ["clay-tablet", "palm"], ["stone-knife", "tool"], ["ink-brush", "fist"]]) {
      const item = heldItem(id)!;
      expect(item.bearing, id).toBe(bearing);
      for (const m of item.model) finite(m.geo);
    }
    const basket = (goods: string) => heldLoad("study-propb-open-basket-0+" + goods, undefined, () => [])!.model[0].geo;
    expect(basket("bread+2").attributes.position.count).toBeGreaterThan(basket("bread+1").attributes.position.count);
    expect(basket("greens+2").attributes.position.count).not.toBe(basket("fruit+2").attributes.position.count);
  });
  it("keeps both grips on the broom through its sweep and clears it on taking a load", () => {
    const person = new Person(look(), 30, "worker");
    const body = person.group.getObjectByProperty("isSkinnedMesh", true) as THREE.SkinnedMesh;
    const left = body.skeleton.bones[PALM_L];
    for (let i = 0; i < 50; i++) {
      person.update({ appearance: person.look, pose: "work-sweep", frame: Math.floor(i / 5) % 4, facing: 3, mood: "neutral" }, 0, 0, 0, 0, i / 30, 1 / 30, false);
      person.group.updateMatrixWorld(true);
      const broom = person.group.getObjectByName("tool:work-sweep:through")!;
      const rightAt = broom.worldToLocal(person.hand.getWorldPosition(new THREE.Vector3()));
      const leftAt = broom.worldToLocal(left.localToWorld(new THREE.Vector3(0.006, -0.05, 0.03)));
      expect(rightAt.length()).toBeLessThan(0.02);
      expect(Math.hypot(leftAt.x, leftAt.y)).toBeLessThan(0.03);
      expect(leftAt.z).toBeGreaterThan(0.1);
    }
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.26), new THREE.MeshBasicMaterial());
    person.take("crate", box, "arms");
    expect(person.group.getObjectByName("tool:work-sweep:through")).toBeUndefined();
    for (let i = 0; i < 20; i++) person.update({ appearance: person.look, pose: "walk", frame: i % 4, facing: 4, mood: "neutral" }, 0, 0, i / 15, 0, i / 30, 1 / 30, true);
    for (const p of [person.hand.getWorldPosition(new THREE.Vector3()), left.localToWorld(new THREE.Vector3(0.006, -0.05, 0.03))]) {
      const grip = box.worldToLocal(p);
      expect(Math.abs(grip.x)).toBeCloseTo(0.13, 1);
      expect(grip.y).toBeLessThan(-0.03);
      expect(Math.abs(grip.z)).toBeLessThan(0.13);
    }
    box.geometry.dispose(); box.material.dispose(); person.dispose();
  });
  it("keeps what is carried upright as the arm swings, and lets a blow swing it", () => {
    const p = new Person(look(), 30, "x"), up = () => new THREE.Vector3(0, 1, 0).applyQuaternion(p.held!.mesh.getWorldQuaternion(new THREE.Quaternion())).y, go = (pose: string) => { for (let i = 0; i < 40; i++) p.update({ appearance: p.look, pose: pose as never, frame: 1, facing: 4, mood: "neutral" as never }, i * 0.05, 0, 0, 0, i / 30, 1 / 30, false); p.group.updateMatrixWorld(true); };
    p.take("spear", new THREE.Mesh(new THREE.BoxGeometry()), "fist");
    go("walk"); expect(up()).toBeGreaterThan(0.999);
    go("spear-thrust"); expect(up()).toBeLessThan(0.9);
    p.take(); expect(p.held).toBeUndefined(); p.dispose();
  });
  it("carries a baby every way there is, and has it cry real tears", () => {
    for (const infantCarry of ["back", "board", "hip", "arms", "pram"] as const) {
      const p = new Person(look({ infant: true, infantCarry }), 28, "x"), shown = () => { let n = 0; p.infant!.group.traverse((o) => { if (o.visible) n++; }); return n; }, count: Record<string, number> = {};
      for (const mood of ["asleep", "watching", "fussing", "crying"] as const) { p.infant!.mood = mood; for (let i = 0; i < 30; i++) p.update({ appearance: p.look, pose: "walk", frame: i % 4, facing: 4, mood: "neutral" as never }, i * 0.05, 0, 0, 0, i / 30, 1 / 30, false); finite(p.group); count[mood] = shown(); }
      expect(count.crying).toBeGreaterThan(count.watching + 8);
      p.dispose();
    }
  });
  it("shows every injury, on the body or in how it moves", () => {
    const stance = (hurt?: HurtLook) => {
      const p = new Person(look({}, { hurt }), 40, "x"); let n = 0;
      for (let i = 0; i < 50; i++) p.update({ appearance: p.look, pose: "walk", frame: i % 4, facing: 4, mood: "neutral" as never }, i * 0.06, 0, 0, 0, i / 30, 1 / 30, false);
      finite(p.group); p.group.traverse((o) => { if (o instanceof THREE.Mesh) n += o.geometry.attributes.position.count; });
      const bones: number[] = []; p.group.traverse((o) => { if (o instanceof THREE.Bone) bones.push(o.rotation.x, o.rotation.y, o.position.y); });
      p.dispose(); return { n, bones };
    }, well = stance();
    for (const hurt of ["sling", "crutch", "splint", "head", "face", "hand", "arm", "ribs", "stick", "blind", "peg", "empty-sleeve", "leper", "trolley", "wheelchair"] as const) {
      const q = stance(hurt); expect(q.n !== well.n || q.bones.some((v, i) => Math.abs(v - well.bones[i]) > 0.02), hurt).toBe(true);
    }
  });
  it("poses people without breaking the skeleton", () => {
    const p = new Person(look(), 30, "x");
    for (const pose of poses) for (let i = 0; i < 4; i++) {
      p.update({ appearance: p.look, pose, frame: i, facing: i * 2, mood: "neutral" as never }, i * 0.2, 0, 0, 0, i, 1 / 30, i > 1);
      if (i === 3) checkBounds(p.group);
    }
    p.group.traverse((o) => { for (const v of [...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z]) expect(Number.isFinite(v)).toBe(true); });
    p.dispose();
  });
  it("keeps silk, stitched leather, metal and polished stone in one skinned draw", () => {
    expect(stuffOf("camelid")).toBe(STUFFS.wool);
    expect(stuffOf("agave")).toBe(STUFFS.plain);
    const p = new Person(look({ garment: "dress", material: "silk", motif: "plain", quality: 2, necklace: true, neckStyle: "pendant", belt: "leather" }), 30, "x");
    const actors = p.group.getObjectsByProperty("isSkinnedMesh", true) as THREE.SkinnedMesh[];
    expect(actors).toHaveLength(1);
    const { weave, fab } = actors[0].geometry.attributes;
    const surfaces = new Set<number>(), patterns = new Set<number>();
    for (let i = 0; i < fab.count; i++) {
      surfaces.add(Math.floor(fab.getX(i) + 0.01));
      patterns.add(weave.getX(i));
    }
    for (const code of [STUFFS.silk, STUFFS.hide, -4, -5]) expect(surfaces.has(code)).toBe(true);
    expect(patterns.has(WEAVES.indexOf("saddle"))).toBe(true);
    expect(patterns.has(WEAVES.indexOf("roundel"))).toBe(false);
    p.dispose();
  });
  it("keeps family and individual face proportions stable through a change of clothes", () => {
    const eyes = (lineage: string, faceSeed: string, colour: string) => {
      const p = new Person(look({ color: colour }, { lineage, faceSeed }), 30, "x");
      const { position, skinIndex } = (p.group.getObjectByProperty("isSkinnedMesh", true) as THREE.SkinnedMesh).geometry.attributes;
      const points = [];
      for (let i = 0; i < position.count; i++) if (skinIndex.getX(i) === EYES) points.push(position.getX(i), position.getY(i));
      p.dispose();
      return points;
    };
    const first = eyes("one", "a", "#996633");
    expect(eyes("one", "a", "#663399")).toEqual(first);
    expect(eyes("one", "b", "#996633")).not.toEqual(first);
    expect(eyes("two", "a", "#996633")).not.toEqual(first);
  });
  it("frames the chosen head shape and hat without changing the person's standing height for a hat", () => {
    const small = new Person(look({}, { headSize: "small", head: "round" }), 30, "x");
    const large = new Person(look({}, { headSize: "large", head: "long" }), 30, "x");
    const hatted = new Person(look({ headwear: "top-hat" }, { headSize: "large", head: "long" }), 30, "x");
    expect(large.tall).toBeGreaterThan(small.tall);
    expect(hatted.tall).toBe(large.tall);
    expect(hatted.dressedHeight).toBeGreaterThan(large.dressedHeight);
    small.dispose(); large.dispose(); hatted.dispose();
  });
  it("makes someone in the street from half the triangles, to the same size", () => {
    const size = (grain: number) => { const p = new Person(look(), 30, "x", grain), g = (p.group.getObjectByProperty("isSkinnedMesh", true) as THREE.SkinnedMesh).geometry; g.computeBoundingBox(); return { faces: g.index!.count / 3, box: g.boundingBox!.getSize(new THREE.Vector3()) }; };
    const fine = size(1), plain = size(0.66);
    expect(plain.faces).toBeLessThan(fine.faces * 0.65);
    expect(plain.box.distanceTo(fine.box)).toBeLessThan(0.05);
  });
  it("gives every pose a movement of its own", () => {
    const m: Moment = { t: 0, u: 0, n: 0, since: 0, stride: 0, speed: 0, seed: 2.3, climb: 0, lift: 0, push: 0, slide: 0, veer: 0, flight: 0, old: false, child: false, robed: false, mood: "neutral", laden: false }, seen = new Map<string, string>(), shared: string[] = [];
    for (const pose of poses) {
      const out = still(), going = /^(walk|run|wade|push|pull|guide-plough)$/.test(pose), told: string[] = [];
      for (let i = 0; i < 6; i++) { posed(pose, { ...m, t: 3 + i * 0.23, u: (i + 0.5) / 6, since: 0.1 + i * 0.23, stride: i * 1.1, speed: pose === "run" ? 7 : going ? 2.4 : 0, climb: 3 - i }, out); for (const k of keys) { expect(Number.isFinite(out[k]), `${pose} ${k}`).toBe(true); told.push(out[k].toFixed(3)); } }
      const as = told.join(); if (seen.has(as)) shared.push(`${pose} = ${seen.get(as)}`); else seen.set(as, pose);
    }
    // The two ways of naming a spade's work are one movement.
    expect(shared).toEqual(["shovel-dig = dig"]);
  });
  /** Steps begun on the first frame after they are due, as the scene begins them. */
  const travel = (g: Glide, ms: number, frame: number, way: (n: number) => [number, number] | undefined, each: (t: number) => void) => {
    let step: StagePosition["step"], x = 0, y = 0, due = 0, n = 0;
    for (let t = 0; t < 2400; t += frame) {
      const to = t >= due ? way(n) : undefined;
      if (to) { x += to[0]; y += to[1]; n++; step = { x, y, at: t, ms }; due = t + ms; }
      g.follow({ space: "outside", x, y, step }, t + 1, frame / 1000); each(t);
    }
    return { x: x + 0.5, y: y + 0.5 };
  };
  it("carries people evenly through steps that begin late, and stops where they stop", () => {
    for (const [ms, frame] of [[140, 16.7], [64, 16.7], [64, 45]]) {
      const g = new Glide(), pace: number[] = [], end = travel(g, ms, frame, (n) => n < 1500 / ms ? [1, 0] : undefined, (t) => { if (t > 500 && t < 1300) pace.push(g.vx); expect(g.x).toBeLessThan(1502 / ms + 1.62); });
      expect(Math.min(...pace) / Math.max(...pace), `${ms} ms at ${frame}`).toBeGreaterThan(0.72);
      expect(g.x).toBeCloseTo(end.x, 2);
    }
    // A stroll drawn a whole pixel at a time.
    const g = new Glide(), pace: number[] = [];
    for (let i = 0; i < 240; i++) { g.follow({ space: "outside", x: Math.floor((i * 1.3 * 16) / 60) / 16, y: 0 }, i * 16.7 + 1, 1 / 60); if (i > 60) pace.push(g.vx); }
    expect(Math.min(...pace)).toBeGreaterThan(0.8); expect(Math.max(...pace)).toBeLessThan(1.8);
  });
  it("keeps a wall walker on the same tile through a jump and a return to free walking", () => {
    const g = new Glide(), at = { space: "outside", x: -35, y: -50, wall: { kind: "wall" } } as const;
    g.follow(at, 1, 0.016);
    expect([g.x, g.z, walkHeight(at.wall)]).toEqual([-34.5, -49.5, 2.05]);
    g.follow({ ...at, arc: 1.5 }, 17, 0.016);
    expect([g.x, g.z]).toEqual([-34.5, -49.5]);
    g.place(new FreeWalk(-34.5, -49.5), 33, 0.016);
    expect([g.x, g.z]).toEqual([-34.5, -49.5]);
    expect(walkHeight(3)).toBeLessThan(walkHeight(at.wall));
    expect(walkHeight({ kind: "tower" })).toBeGreaterThan(walkHeight(at.wall));
    expect(walkHeight({ kind: "wall", low: true })).toBeLessThan(1);
  });
  it("digs its heels in to turn back at a run, and faces the new way after", () => {
    const g = new Glide(), p = new Person(look({ cloak: true, headwear: "brimmed" }), 30, "x"); let slid = 0, facing = 2;
    travel(g, 72, 16.7, (n) => { facing = n < 16 ? 2 : 6; return [n < 16 ? 1 : -1, 0]; }, (t) => { p.update({ appearance: p.look, pose: "run", frame: 0, facing, mood: "neutral" }, g.x, 0, g.z, 0, 5 + t / 1000, 0.0167, false, undefined, g); if (p.sliding) slid++; });
    expect(slid).toBeGreaterThan(8); expect(slid).toBeLessThan(40);
    expect(Math.sin(p.heading)).toBeLessThan(-0.95);
    finite(p.group); p.dispose();
  });
  it("gives a person a repeatable stride and adapts it to age and carriage", () => {
    const styles = () => Array.from({ length: 128 }, (_, i) => generateAppearance("market", i).walkStyle);
    const cast = styles();
    expect(cast).toEqual(styles());
    expect(new Set(cast)).toEqual(new Set(walkingStyles));
    expect(walkOf(look(), 30)).toEqual(walkOf(look({}, { walkStyle: "easy" }), 30));
    expect(walkOf(look({}, { posture: "stooped" }), 72).lift).toBeLessThan(walkOf(look(), 30).lift);
  });
  it("changes the stride cadence while covering the same ground", () => {
    function travel(walkStyle: "brisk" | "loping", speed: number) {
      const p = new Person(look({}, { walkStyle, faceSeed: "same" }), 30, "walker");
      for (let i = 0; i < 180; i++) p.update({ appearance: p.look, pose: "walk", facing: 2, frame: 0, mood: "neutral" }, i * speed / 60, 0, 0, 0, i / 60, 1 / 60, false);
      const { foot, pace } = p;
      finite(p.group); p.dispose();
      return { foot, pace };
    }
    for (const speed of [20 / 18, 2.5, 1000 / 140]) {
      const brisk = travel("brisk", speed), loping = travel("loping", speed);
      expect(brisk.pace).toBeCloseTo(loping.pace);
      expect(brisk.foot).toBeGreaterThan(loping.foot);
    }
  });
  it("fits sleeves and stance to two bodies of the same nominal build", () => {
    function skeleton(mass: number) {
      const p = new Person(look({}, { faceSeed: "same", posture: "hands-together", physique: { mass, strength: 50, sex: "unspecified" } }), 32, "walker");
      const bones = (p.group.getObjectByProperty("isSkinnedMesh", true) as THREE.SkinnedMesh).skeleton.bones;
      const dims = { shoulder: bones[ARM_L].position.x, hip: bones[LEG_L].position.x };
      p.portrait = "still";
      for (let i = 0; i < 45; i++) p.update({ appearance: p.look, pose: "idle", facing: 4, frame: 0, mood: "neutral" }, 0, 0, 0, 0, i / 60, 1 / 60, false);
      const right = p.hand.getWorldPosition(new THREE.Vector3());
      const left = bones[PALM_L].localToWorld(new THREE.Vector3(0.006, -0.05, 0.03));
      expect(left.distanceTo(right)).toBeCloseTo(0.10, 1);
      p.dispose();
      return dims;
    }
    const lean = skeleton(12), broad = skeleton(88);
    expect(broad.shoulder).toBeGreaterThan(lean.shoulder);
    expect(broad.hip).toBeGreaterThan(lean.hip);
  });
  it("keeps pace over uneven frames and stops counting strides when the feet stop", () => {
    const p = new Person(look(), 30, "player"), g = new Glide(), walk = new FreeWalk(0.5, 0.5);
    const pose = { appearance: p.look, pose: "walk", facing: 2, frame: 0, mood: "neutral" } as const;
    let t = 0;
    const frame = (dt: number) => {
      t += dt;
      g.place(walk, t * 1000, dt);
      p.update(pose, g.x, 0, g.z, 0, t, dt, false, undefined, g);
    };
    walk.vx = walk.wx = 7;
    for (let i = 0; i < 30; i++) { walk.x += 7 / 60; frame(i % 2 ? 1 / 40 : 1 / 120); }
    expect(p.pace).toBeCloseTo(7);
    const foot = p.foot;
    walk.vx = walk.wx = 0;
    for (let i = 0; i < 20; i++) frame(i % 2 ? 1 / 30 : 1 / 60);
    expect(p.foot).toBe(foot);
    p.dispose();
  });
  it("jumps and lands in different ways, never the same leap twice running", () => {
    const m: Moment = { t: 1, u: 0, n: 0, since: 0, stride: 0, speed: 6, seed: 2.3, climb: 0, lift: 1, push: 0, slide: 0, veer: 0, flight: 0.45, old: false, child: false, robed: false, mood: "neutral", laden: false };
    const told = Object.values(LEAPS).map((leap) => { const s = still(); leap(s, m); return keys.map((k) => { expect(Number.isFinite(s[k])).toBe(true); return s[k].toFixed(2); }).join(); });
    expect(new Set(told).size).toBe(told.length);
    for (const { act } of Object.values(TOUCHES)) { const s = still(); act(s, 1, 2); for (const k of ["hy", "lean", "hop", "tilt"] as const) expect(Math.abs(s[k])).toBeLessThan(0.02); }
    let last: Leap | undefined; const seen = new Set<Leap>();
    for (let i = 0; i < 40; i++) { const next = chooseLeap(12, i, 2.3, last, false); expect(next).not.toBe(last); seen.add((last = next)); }
    expect(seen.size).toBeGreaterThan(2);
    expect(chooseLeap(12, 1, 2.3, undefined, true)).toBe("reach");
    expect(chooseTouch(1, 6, 1, 2.3, false, true)).toBe("skip");
  });
  it("lands a blow on the scene's own frame and keeps feet on the ground", () => {
    const p = new Person(look(), 30, "x"), low = new THREE.Vector3(), at = (frame: number, i: number) => p.update({ appearance: p.look, pose: "axe-chop", frame, facing: 2, mood: "neutral" }, 0, 0, 0, 0, 5 + i / 60, 1 / 60, false);
    for (let i = 0; i < 12; i++) at(1, i); expect(p.landed).toBe(""); at(2, 12); expect(p.landed).toBe("axe-chop");
    for (let i = 0; i < 90; i++) { p.update({ appearance: p.look, pose: "walk", frame: (i >> 3) % 8, facing: 2, mood: "neutral" }, i * 0.045, 0, 0, 0, 8 + i / 60, 1 / 60, false); p.group.updateMatrixWorld(true); }
    const feet = (p.group.children[0] as THREE.SkinnedMesh).skeleton.bones.slice(12, 14).map((b) => b.getWorldPosition(low).y);
    expect(Math.min(...feet)).toBeGreaterThan(0.03); expect(Math.min(...feet)).toBeLessThan(0.14);
    p.dispose();
  });
  it("builds every species and moves it soundly through everything it does", () => {
    for (const { id } of faunaProfiles) {
      const c = creature(id, id, 3), box = new THREE.Box3(), v = new THREE.Vector3(); finite(c.group);
      let x = 0, t = 0; for (const state of faunaStates) for (let i = 0; i < 6; i++) { const v0 = /flee|chase|flight/.test(state) ? 6 : /wander|trot|stalk/.test(state) ? 1.2 : 0; t += 1 / 30; x += v0 / 30; c.update({ x, y: 0, z: 0, facing: "east", state, scale: 1, t, dt: 1 / 30, up: state === "flight" ? 1.5 : 0, gaze: i % 2 ? new THREE.Vector3(x + 1, 0, 1) : undefined }); if (i === 5) checkBounds(c.group); }
      c.group.updateMatrixWorld(true); c.group.traverse((o) => { if (o instanceof THREE.Bone) { o.getWorldPosition(v); if (![v.x, v.y, v.z].every(Number.isFinite)) throw Error(`${id}: ${o.id} is lost`); box.expandByPoint(v); } });
      expect(box.max.y - box.min.y, id).toBeLessThan(6); expect(box.min.y, id).toBeGreaterThan(-1.6);
    }
  }, 30_000);
  it("points towards a distant guide even past the camera and after a turn", () => {
    const camera = new THREE.PerspectiveCamera(26, 1.5, 1, 100);
    const here = new THREE.Vector3(-34.5, 1.85, -49.5);
    for (const yaw of [0, Math.PI / 2, Math.PI]) {
      new Rig().update(camera, { x: here.x, y: 0, z: here.z, tall: 12, pitch: 47, yaw }, 0.016);
      const edge = (p: THREE.Vector3) => guideEdge(p, camera, 1200, 800);
      expect(edge(here)).toBeUndefined();
      expect(edge(here.clone().add(new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(200)))?.y).toBeCloseTo(776);
      expect(edge(here.clone().add(new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(70)))?.x).toBeCloseTo(1176);
    }
  });
  it("keeps both speakers above the card at the edge of a room across turns and zooms", () => {
    const camera = new THREE.PerspectiveCamera(26, 1.5, 1, 100);
    for (const yaw of [0, Math.PI / 2, Math.PI, Math.PI * 1.75]) for (const tall of [4.5, 24]) {
      const at = new THREE.Vector3(1, 0, 2);
      new Rig().update(camera, { x: 0, y: 0, z: 0, tall, pitch: 47, yaw, frame: { l: -4, r: 4, t: -4, b: 4 }, subject: { at, conversation: true } }, 0.016);
      for (const p of [new THREE.Vector3(), at]) {
        expect(p.clone().project(camera).y).toBeGreaterThan(0);
        expect(p.clone().setY(1.7).project(camera).y).toBeLessThan(1);
      }
    }
  });
  it("turns the camera about its subject and keeps it inside the map from any side", () => {
    const camera = new THREE.PerspectiveCamera(26, 1.5, 1, 100), frame = { l: -40, r: 40, t: -40, b: 40 };
    for (let i = 0; i < 8; i++) {
      const yaw = (i * Math.PI) / 4, rig = new Rig();
      rig.update(camera, { x: 3, y: 0, z: -2, tall: 12, pitch: 47, yaw }, 0.016);
      expect(Math.atan2(camera.position.x - 3, camera.position.z + 2)).toBeCloseTo(Math.atan2(Math.sin(yaw), Math.cos(yaw)), 4);
      rig.cut();
      rig.update(camera, { x: 39, y: 0, z: 39, tall: 12, pitch: 47, yaw, frame }, 0.016);
      if (i % 2 === 0) expect(Math.max(rig.look.x, rig.look.z)).toBeLessThan(35);
    }
  });
  it("gives each faith and office its own centrepiece, and only churches a cross", () => {
    const row = (style: string) => CENTRES.findIndex(([q]) => q.test(style)), church = row("gothic");
    expect(Object.keys(ALTARS).filter((k) => row(k) === church).sort()).toEqual(["baroque", "gothic", "romanesque", "screen-iconostasis", "screen-templon"]);
    expect(Object.keys(ALTARS).filter((k) => row(k) === CENTRES.length - 1)).toEqual(["dais-plain"]);
  });
  it("puts the hot oven on the London bakehouse's working tiles", () => {
    const layout = buildInterior({ id: "t-baker", name: "Bakehouse", access: "public", claim: "landscape" } as Place, { lon: -0.1, lat: 51.5, year: 1650, settlement: "city" }, { ownerRole: "Baker" });
    const f = layout.furniture.find((p) => p.def === "room-bread-oven")!;
    const s = buildRoom(layout).stands.find((p) => p.q.id === f.propId)!;
    expect(s.group.position.toArray()).toEqual([f.pos.x + f.size[0] / 2, 0, f.pos.y + f.size[1] / 2]);
    expect(s.q.on && s.fire?.visible).toBe(true);
    expect(s.hugs).toBeUndefined();
    expect(s.light).toBeDefined();
    const p = layout.plan.rooms[s.q.room ?? 0];
    for (const fixture of ["press", "metate", "steamer", "tannur"])
      expect(furnish(s.q, { ...p, styles: { ...p.styles, fixture } }).fires.length).toBe(fixture === "tannur" ? 1 : 0);
    expect(furnish({ ...s.q, item: "quirk:birdcage" }, p).fires).toHaveLength(0);
  });
  it("hangs dyed cloth on the working dyehouse rack", () => {
    const layout = buildInterior({ id: "t-dyer", name: "Dyer's workshop", access: "public", claim: "landscape" } as Place,
      { lon: 135.7, lat: 35, year: 1350, settlement: "city" }, { bench: "wash-tub" });
    expect(layout.plan.rooms[0].vatDyes).toHaveLength(1);
    const rack = layout.furniture.find(f => f.def === "room-potrack")!;
    const q = layout.props[rack.propId];
    expect(furnish(q, layout.plan.rooms[q.room ?? 0]).wool.length).toBeGreaterThan(0);
    const room = buildRoom(layout);
    finite(room.group);
    const openings = room.stands.filter(s => s.q.kind === "window" && !s.q.room);
    expect(openings).toHaveLength(2);
    for (const s of openings) {
      s.group.updateMatrixWorld();
      const pane = s.group.getObjectByName("pane")!;
      expect(new THREE.Box3().setFromObject(pane).getSize(new THREE.Vector3()).x).toBeCloseTo(2 * s.opening!);
      const beam = s.group.getObjectByName("beam") as THREE.Mesh;
      expect(beam.geometry.attributes.light.count).toBe(beam.geometry.attributes.position.count);
    }
    const counter = room.stands.find(s => s.q.kind === "shopcounter")!;
    const woven = counter.group.children.find(m => m instanceof THREE.Mesh && m.geometry.attributes.weave) as THREE.Mesh;
    const { weave, fab, position } = woven.geometry.attributes;
    expect(fab.count).toBe(position.count);
    expect(Array.from(weave.array).some((k, i) => i % 3 === 0 && k > 0)).toBe(true);
  });
  it("furnishes a room with every kind of piece", () => {
    const kinds: Kind[] = ["door", "window", "hearth", "shelf", "tapestry", "pegs", "plates", "map", "shrine", "horns", "dresser", "loom", "spinwheel", "basket", "bolts", "vat", "counter", "jars", "crate", "sacks", "throw", "claybin", "potrack", "desk", "scrolls", "firewood", "broom", "bed", "mat", "boxbed", "chest", "table", "stool", "lowtable", "cushions", "divan", "plant", "lamp", "lantern", "rug", "cat", "nestbox", "roost", "stall", "manger", "firepit", "irori", "brazier", "stove", "pole", "ladder", "quern", "hides", "coolamon", "screen", "fountain", "pack", "armchair", "sofa", "radio", "range", "icebox", "tv", "fridge", "cooker", "sink", "clock", "elevator", "clutter", "frame", "bar", "casks", "bench", "settle", "tankards", "tally", "ledge", "pool", "slab", "basin", "altar", "pew", "prayer", "font", "stock", "shopcounter", "fixture", "anvil", "machine", "furnace", "tapers", "display", "well"];
    const w = 12, d = 9, params = { seed: 1, w, d, wall: "#d7c49e", trim: "#6b4a30", floor: "#c6b07c", wood: "#9a7a52", accent: "#4d6a4a", wallPattern: "mud", floorPattern: "plank" } as RoomParams;
    const props = kinds.map((kind, id): Prop => ({ id, kind, x: id % 10, y: id % 8, w: 1 + (id % 3), d: id % 4 ? 1 : 0, wall: false, on: true, seed: id * 7, room: 0 }));
    const layout = { params, plan: { w, d, mask: new Uint8Array(w * d).fill(1), cells: new Int16Array(w * d), rooms: [params], entrance: [5, 8], doorways: [] }, rooms: [], props, furniture: [] } as unknown as InteriorLayout;
    const room = buildRoom(layout);
    expect(room.stands).toHaveLength(kinds.length);
    finite(room.group);
    // North, east, south, west: the side the camera is on goes, and the rest stand.
    const up = (x: number, z: number) => { sink(room, new THREE.Vector2(x, z), 0); return room.sides.map((s) => s.up); };
    expect(up(0, 1)).toEqual([1, 1, 0, 1]);
    expect(up(0, -1)).toEqual([0, 1, 1, 1]);
    expect(up(Math.SQRT1_2, Math.SQRT1_2)).toEqual([1, 0, 0, 1]);
    const window = room.stands.find(s => s.q.kind === "window")!;
    params.windowStyle = "shutter";
    window.hugs = 1;
    room.now = 0;
    updateStand(room, window, window.q, 0);
    expect(window.lit).toBe(true);
    expect(window.group.getObjectByName("pane")?.visible).toBe(false);
    expect(window.group.getObjectByName("beam")?.visible).toBe(true);
    up(0, 1);
    updateStand(room, window, window.q, 0);
    expect(window.group.getObjectByName("pane")?.visible).toBe(true);
    updateStand(room, window, { ...window.q, on: false }, 0);
    expect(window.lit).toBe(false);
    expect(window.group.getObjectByName("beam")?.visible).toBe(false);
    updateStand(room, window, { ...window.q, broken: true }, 0);
    expect(window.lit).toBe(false);
    const geometries = new Set<THREE.BufferGeometry>();
    room.group.traverse((m) => {
      if (!(m instanceof THREE.Mesh)) return;
      geometries.add(m.geometry);
      m.geometry.addEventListener("dispose", () => geometries.delete(m.geometry));
    });
    new THREE.Scene().add(room.group).remove(room.group);
    expect(geometries.size).toBe(0);
  });
  it("releases each animal's bone texture without discarding the shared body", () => {
    const a = creature("horse", "horse", 1), b = creature("horse", "horse", 1);
    const horse = a.group.getObjectByProperty("isSkinnedMesh", true) as THREE.SkinnedMesh;
    expect((b.group.getObjectByProperty("isSkinnedMesh", true) as THREE.SkinnedMesh).geometry).toBe(horse.geometry);
    horse.skeleton.computeBoneTexture();
    expect(horse.skeleton.boneTexture).toBeTruthy();
    const discarded = vi.fn();
    horse.geometry.addEventListener("dispose", discarded);
    new THREE.Scene().add(a.group, b.group).remove(a.group);
    horse.geometry.removeEventListener("dispose", discarded);
    expect(horse.skeleton.boneTexture).toBeNull();
    expect(discarded).not.toHaveBeenCalled();
  });
  it("releases the ground's two paving masks and street geometry, keeping shared moulds", () => {
    const make = buildGround(() => ({ height: 0, surface: "gravel", feature: "paving", streetMaterial: "slab" }), 0, 0, "summer");
    let step = make.next();
    while (!step.done) step = make.next();
    const group = step.value, soil = group.getObjectByName("ground") as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
    const kerb = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()), tree = new THREE.InstancedMesh(new THREE.BoxGeometry(), kerb.material, 1);
    group.add(kerb, tree, new THREE.Group().add(new THREE.Mesh(tree.geometry, kerb.material)));
    const owned = vi.fn(), shared = vi.fn();
    soil.geometry.addEventListener("dispose", owned);
    soil.material.addEventListener("dispose", owned);
    kerb.geometry.addEventListener("dispose", owned);
    tree.addEventListener("dispose", owned);
    tree.geometry.addEventListener("dispose", shared);
    kerb.material.addEventListener("dispose", shared);
    const textures = vi.spyOn(THREE.DataTexture.prototype, "dispose");
    try {
      disposeChunk(group);
      expect(textures).toHaveBeenCalledTimes(2);
    } finally { textures.mockRestore(); }
    expect(owned).toHaveBeenCalledTimes(4);
    expect(shared).not.toHaveBeenCalled();
  });
  it("has a model for plants, props, animals and vehicles without their art", () => {
    for (const n of ["nature-oak", "nature-sugi", "nature-bamboo-clump", "nature-date-palm", "grass-tuft", "rock", "nature-understory-fungi", "nature-hazel"]) for (const g of plantMould(n, undefined, 0)!.parts) finite(g);
    for (const n of ["study-propb-crate-0", "study-propb-pitch-roman-3", "study-propb-farm-cart-0", "study-propb-framed-well-0", "study-propb-lantern-post-1", "study-prop-stick-0", "study-propb-flower-tub-0", "study-classical-fountain", "fire", "gate", "boat-clinker", "never-heard-of-it"]) for (const p of thing(n, undefined)) finite(p.geo);
    for (const s of ["horse", "sheep", "chicken", "unknown"]) finite(creature(s, s, 1).group);
    for (const n of ["vehicle-sedan-1968-1-ne", "vehicle-ox-plough-0-e", "boat-clinker-3-back", "train-blue-coach0-1"]) for (const p of mover(n)!.model) finite(p.geo);
  });
  it("places carts and ships from their routes without a sprite or a ground projection", () => {
    const stage: VehicleFrame[] = [], view = { x: 0, y: 0, top: 0, left: 0, right: 960, bottom: 720 } as never;
    const unused = (): never => { throw Error("requested pixel art"); };
    const carts = new VehicleLayer(undefined as never, unused);
    const plough: Vehicle = {
      id: "plough", conveyance: "plough", model: "ox-plough", gait: "walk", label: "", doing: "", crew: [], rowLength: 1,
      path: [{ x: 8, y: 12 }, { x: 9, y: 12 }], loop: false, phase: 0, speed: 1, waits: [0, 0],
    };
    carts.update([plough], () => 0.25, unused, 0, view, 0, unused, [], 0, false, () => 0, unused, stage);
    expect(stage[0]).toMatchObject({ id: "plough", x: 8.75, y: 12.5 });
    const seat = (facing: number) => crewPlace(plough, { facing, x: 0, y: 0, depth: 0 }, 0)!;
    expect(seat(0).tileDY).toBeCloseTo(1.95);
    expect(seat(2).tileDX).toBeCloseTo(-1.95);
    expect(mover(stage[0].frame)?.yaw).toBeCloseTo(Math.PI / 2);
    const harbor = new HarborLayer(undefined as never, unused);
    const terminal = { x: 20, y: 20, name: "port", automated: true, yard: { x: 0, y: 0, w: 1, h: 1 }, store: "", manifest: "" };
    const clock = 1312, { ship } = containerMove(clock);
    harbor.update(undefined, undefined, clock, 0, view, [], [], 0, undefined, undefined, terminal, 0, 0, stage);
    expect(stage).toHaveLength(2);
    expect(stage[1].x).toBeCloseTo(20.5 + ship.x);
    expect(stage[1].y).toBeCloseTo(20.5 + ship.y - 55 / 16);
    expect(mover(stage[1].frame)?.yaw).toBeCloseTo(Math.PI - ship.heading * Math.PI / 4);
    const anchor = { x: 21, y: 16 };
    const port = { site: "quay", cargo: "grain", outward: { x: 0, y: 1 }, anchor, shore: anchor, landing: anchor, store: anchor, radius: 5, reach: 6, porterPath: [] };
    const boat = { id: "ship", sprite: "harbor-dhow-1-0", vessel: { form: "merchant", site: port.site, skipper: "pilot", finish: 1 } };
    stage.length = 0;
    harbor.update(undefined, undefined, 2455, 0, view, [boat as never], [], 0, port, boat.id, undefined, 0, 0, stage);
    const helm = harbor.pilotSeat("player")!.at!;
    expect(Math.hypot(helm.x + 0.5 - stage[0].x, helm.y + 0.5 - stage[0].y)).toBeCloseTo(Math.hypot(87 * 0.8, 6) / 16);
    harbor.update(undefined, undefined, clock, 0, view, [], [], 0, undefined, undefined, undefined, 0, 0, stage);
    expect(harbor.pilotSeat("player")).toBeUndefined();
  });
  it("has a model for everything that rolls or floats", () => {
    const look = (kind: string) => `cycle:${JSON.stringify({ kind, paint: "#2f4a3a", accent: "#b83a36", tyre: "black", saddle: "#6b4226" })}:side:0:u`;
    const names = [...Object.keys(MOTORS).map((m) => `vehicle-${m}-0-e`), ...["horse-cream", "clerestory-ochre", "vintage-green", "double-crimson", "pcc-teal", "lrv-silver"].map((t) => `train-tram-${t}-0`), ...["early", "victorian", "american", "american-late", "edwardian", "diesel", "streamline-us", "soviet", "blue", "modern"].flatMap((s) => ["loco", "coach0", "wagon0", "wagon2"].map((k) => `train-${s}-${k}-0`)),
      ...["junk", "dhow", "roundship", "carrack", "fluyt", "lighter"].map((h) => `harbor-${h}-0-2`), "harbor-ferry-2", "harbor-tug-2", ...["clinker", "wasen", "papyrus", "dugout", "bark", "hide", "raft"].map((b) => `boat-${b}-2`), ...["hittite-chariot", "farm-cart-pony", "ox-plough", "buffalo-cart"].map((c) => `vv-${c}-walk-2-0-back`), "vcab-hansom-walk-2-0", ...["roadster", "penny", "scooter", "moto-classic", "rickshaw", "sedan", "palanquin"].map(look)];
    for (const n of names) { const m = mover(n); if (!m) throw Error(`${n} has no model`); for (const p of m.model) finite(p.geo); }
    expect(new Set(names.map((n) => mover(n)!.model[0].geo)).size).toBe(names.length);
  });
  it("turns bodywork outward whichever way it is drawn", () => {
    const volume = (g: THREE.BufferGeometry) => { const p = g.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let v = 0; for (let i = 0; i < g.index!.count; i += 3) { a.fromBufferAttribute(p, g.index!.getX(i)); b.fromBufferAttribute(p, g.index!.getX(i + 1)); c.fromBufferAttribute(p, g.index!.getX(i + 2)); v += a.dot(b.cross(c)) / 6; } return v; };
    const at = [-1, 0, 1].map((z) => ({ z, w: 0.5, lo: 0, hi: 1, n: 4 }));
    expect(volume(shell(at, "#fff", 0.5))).toBeGreaterThan(1);
    expect(volume(shell(at.slice().reverse(), "#fff", 0.5))).toBeGreaterThan(1);
  });
  it("models the props towns are furnished with", () => {
    const blank = thing("never-heard-of-it", undefined)[0].geo.attributes.position.count, plain: string[] = [];
    for (const f of props.families) {
      if (/^(exhibit|cave|sewer|mine|tomb|catacomb|prison|palace|harbor)/.test(f.id)) continue;
      const m = thing(`study-propb-${f.id}-0`, undefined);
      for (const p of m) finite(p.geo);
      if (m.length === 1 && m[0].geo.attributes.position.count === blank) plain.push(f.id);
    }
    expect(plain.length, plain.join(" ")).toBeLessThan(30);
  });
  it("distinguishes the earth and stone graves in a burial ground", () => {
    const grave = (variant: number) => {
      const [{ geo }] = thing(`study-propb-grave-mound-${variant}`, undefined);
      finite(geo);
      geo.computeBoundingBox();
      return geo.boundingBox!.max.y;
    };
    expect(grave(10)).toBeGreaterThan(grave(2) + 0.2);
  });
  it("keeps distinct fittings for repeated bamboo benches within three shared meshes", () => {
    const bench = (i: number) => thing("study-propb-bench-2", undefined, `kyoto:bench-${i}`)[0].geo;
    const meshes = new Set(Array.from({ length: 36 }, (_, i) => bench(i)));
    expect(meshes.size).toBe(3);
    expect(bench(8)).toBe(bench(8));
    const widths = Array.from(meshes, geo => { geo.computeBoundingBox(); return geo.boundingBox!.max.x - geo.boundingBox!.min.x; });
    expect(new Set(widths).size).toBe(3);
  });
  it("sets a tipped jar down on its lowest point, including handles and rims", () => {
    for (const family of ["olla", "amphora", "storage-jar", "onggi"]) {
      const [{ geo }] = thing(`study-propb-${family}-0-fallen`, undefined, "cart");
      geo.computeBoundingBox();
      expect(geo.boundingBox!.min.y, family).toBeCloseTo(0, 5);
    }
  });
  it("keeps a low wash basin and cistern separate from framed draw wells", () => {
    const height = (name: string) => {
      const [{ geo }] = thing(`study-propb-${name}`, undefined);
      finite(geo);
      geo.computeBoundingBox();
      return geo.boundingBox!.max.y;
    };
    for (const kind of ["indus", "roman", "maya", "arid", "venice", "timber", "japan", "rahat", "han", "westasia", "windlass", "pump"]) {
      const [{ geo }] = thing(`nature-well-${kind}`, undefined);
      finite(geo);
      geo.computeBoundingBox();
      const low = ["indus", "roman", "maya", "arid", "venice", "timber"].includes(kind);
      expect(geo.boundingBox!.max.y < 1, kind).toBe(low);
    }
    expect(height("well-2")).toBeLessThan(1);
    expect(height("well-1")).toBeLessThan(height("well-0"));
    expect(height("framed-well-1")).toBeGreaterThan(height("well-0"));
  });
  it("lays out pitches by trade and size, with ground mats where the market uses them", () => {
    const pitch = (kit: string, n: number) => {
      const model = thing(`study-propb-pitch-${kit}-${n}`, undefined);
      expect(model).toHaveLength(1);
      const { geo } = model[0];
      finite(geo);
      geo.computeBoundingBox();
      return { height: geo.boundingBox!.max.y, count: geo.attributes.position.count };
    };
    expect(pitch("tianguis", 0).height).toBeLessThan(0.6);
    expect(pitch("andean", 0).height).toBeLessThan(0.6);
    expect(pitch("tianguis", 2).height).toBeGreaterThan(1.5);
    const bread = pitch("roman", 3), amphorae = pitch("roman", 0);
    expect(bread.height).toBeLessThan(amphorae.height);
    expect(bread.count).not.toBe(amphorae.count);
    expect(pitch("tianguis", 18).height).toBeLessThan(pitch("tianguis", 15).height);
    expect(pitch("tianguis", 9).count).not.toBe(pitch("tianguis", 0).count);
  });
  it("sinks a kerbed road below its footway and lays the kerb face up", () => {
    const stroke: StreetStroke = { a: [8, -20], b: [8, 40], radius: 2, walk: 2, material: "asphalt", footway: "concrete" };
    const cell = (x: number): TopographyCell => { const d = Math.abs(x + 0.5 - 8); return d < 4 ? { height: 0, surface: "gravel", feature: "paving", streetMaterial: d < 2 ? "asphalt" : "concrete", pavement: d < 2 ? undefined : "footway", streetGeometry: { strokes: [stroke], edge: false } } : { height: 0, surface: "grass" }; };
    expect(surfaceHeight(cell, 8, 8)).toBeCloseTo(-KERB, 2);
    expect(surfaceHeight(cell, 11, 8)).toBeCloseTo(0, 2);
    const group = new THREE.Group();
    for (const _ of buildStreets(cell, 0, 0, 16, (x, z) => surfaceHeight(cell, x, z, true), new Press(), group, false)) void _;
    const kerbs = group.getObjectByName("kerbs") as THREE.Mesh, g = kerbs.geometry, p = g.attributes.position, v = [0, 1, 2].map(() => new THREE.Vector3());
    let up = 0;
    for (let i = 0; i < g.index!.count; i += 3) { v.forEach((q, k) => q.fromBufferAttribute(p, g.index!.getX(i + k))); up += v[1].sub(v[0]).cross(v[2].sub(v[0])).y; }
    expect(up).toBeGreaterThan(0);
  });
  it("builds every part of a town wall in every stuff it is made of", () => {
    const press = new Press(), group = new THREE.Group();
    let x = 0;
    for (const s of ["limestone", "masonry", "brick", "mudbrick", "earth", "laterite", "drystone", "palisade"]) for (const f of [`wall-${s}-10-3`, `wall-${s}-5-1`, `tower-${s}-a`, `tower-${s}-b`, `stair-${s}-east-2`, `gate-${s}-4`, `gate-${s}-pier-front`, `gate-${s}-side-5-1`]) wallPiece(press, { x: x++, y: 0, frame: f }, 0);
    press.flush(group);
    finite(group);
  });
  it("stands people on the height the game walks them on", () => {
    const cell = (x: number): TopographyCell => (x < 0 ? { height: 0, surface: "grass" } : x === 0 ? { height: 0, surface: "grass", ramp: "e" } : { height: 1, surface: "grass" });
    expect(elevation(cell, -3.5, 0.5)).toBe(0);
    expect(elevation(cell, 0.5, 0.5)).toBeCloseTo(TIER / 2);
    expect(elevation(cell, 3.5, 0.5)).toBe(TIER);
    // The modelled bank is rounded, but level ground either side of it is not moved.
    expect(surfaceHeight(cell, 4.5, 0.5)).toBeCloseTo(TIER, 0);
    expect(Math.abs(surfaceHeight(cell, -4.5, 0.5))).toBeLessThan(0.1);
  });
  it("draws steps as smooth lines without moving the ground people walk on", () => {
    // A plateau with a staircase edge, a one-tile notch with a ramp in it, a two-step drop and a lone raised tile.
    const map = ["..........", "..111111..", "..1111112.", ".11111122.", ".11^11222.", "..........", "....2.....", ".........."];
    const cell = (x: number, y: number): TopographyCell => {
      const c = map[y]?.[x] ?? ".";
      return c === "^" ? { height: 0, surface: "grass", ramp: "n" } : { height: Number(c) || 0, surface: "grass" };
    };
    for (let y = 0; y < map.length; y++) for (let x = 0; x < map[0].length; x++) expect(surfaceHeight(cell, x + 0.5, y + 0.5), `tile ${x},${y}`).toBeCloseTo(elevation(cell, x + 0.5, y + 0.5), 0);
    const group = new THREE.Group();
    for (const _ of buildCliffs(cell, 0, 0, "summer", group)) void _;
    expect(group.children.length).toBeGreaterThan(2);
    finite(group);
  });
  it("restores explicit 3D choices and ignores old automatic downgrades", () => {
    const read = (quality: string | undefined) => {
      vi.stubGlobal("localStorage", { getItem: (key: string) => key === DISPLAY_SETTINGS_KEY
        ? JSON.stringify({ dioramaQuality: quality }) : `4@${Math.floor(Date.now() / 864e5)}` });
      return storedDisplaySettings().dioramaQuality;
    };
    try {
      for (const quality of ["high", "balanced", "performance", "auto"]) expect(read(quality)).toBe(quality);
      expect(read(undefined)).toBe("auto");
      expect(read("broken")).toBe("auto");
    } finally { vi.unstubAllGlobals(); }
  });
  it("keeps edges smooth at 30 Hz, trims effects under sustained load and recovers", () => {
    const detail = new Detail();
    const frames = (n: number, dt: number, playing = true) => { for (let i = 0; i < n; i++) detail.frame(dt, playing); };
    const full = detail.current;
    frames(300, 0.08, false);
    frames(600, 1 / 30);
    frames(120, 0.4);
    expect(detail.current).toBe(full);
    frames(49, 0.05);
    expect(detail.current).toMatchObject({ samples: 2, pixels: full.pixels, bloom: false });
    frames(50, 0.05);
    expect(detail.current.pixels).toBeLessThan(full.pixels);
    expect(detail.current.samples).toBeGreaterThan(0);
    frames(1200, 1 / 60);
    expect(detail.current).toBe(full);
    detail.quality = "high";
    frames(500, 0.06);
    expect(detail.current.pixels).toBeGreaterThan(full.pixels);
    detail.quality = "auto";
    expect(detail.current).toBe(full);
  });
  it("finishes tilt shift in the colour pass and skips unused bloom and shade passes", () => {
    const render = vi.fn(), lens = new Lens({ render, setRenderTarget: vi.fn() } as unknown as THREE.WebGLRenderer);
    const draw = (blur: number) => {
      render.mockClear();
      lens.blur = blur;
      lens.resize(800, 600);
      lens.render(new THREE.Scene(), 1);
      const final = render.mock.lastCall![0].children[0].material.uniforms;
      expect(final.uSoft.value).toBe(blur);
      expect(!!final.tGlow.value).toBe(lens.detail.current.bloom);
      expect(!!final.tShade.value).toBe(lens.detail.current.shade);
      return render.mock.calls.length;
    };
    const sharp = draw(0);
    expect(draw(1)).toBe(sharp);
    lens.detail.quality = "balanced";
    expect(draw(1)).toBe(sharp - 1);
    lens.detail.quality = "performance";
    expect(draw(1)).toBe(2);
    lens.dispose();
  });
  it("keeps wet banks green while open grass cures before the rains", () => {
    const ground = (wet: number, season: string) => swardOf({ height: 0, surface: "grass", habitat: {
      ecology: "tropical-woodland", colorway: "monsoon", rainSeasonBlooms: true, season, kind: "open", wet, cover: 0, exposed: 0, murk: 0,
    } }, season).turf;
    const [r, g] = ground(0.05, "spring");
    expect(r).toBeGreaterThan(g);
    expect(ground(0.9, "spring")[0]).toBeLessThan(r);
    expect(ground(0.05, "summer")[0]).toBeLessThan(r);
    expect(ground(0.05, "spring")[0]).toBe(r);
  });
  it("lights the hours so shade is shade and night can still be played in", () => {
    const clear = { condition: "clear", rain: 0 } as never, wet = { condition: "rain", rain: 0.8 } as never;
    for (let h = 0; h < 24; h += 0.5) { const l = hourLight(h, clear); expect(l.exposure, `${h}`).toBeGreaterThan(0.6); expect(l.from.y).toBeGreaterThan(0.4); }
    expect(hourLight(12, clear).exposure).toBeLessThan(hourLight(23, clear).exposure);
    expect(hourLight(12, wet).power).toBeLessThan(hourLight(12, clear).power * 0.7);
    // Three still has the places the sunlight is patched into, and every lit material is given it.
    const lights = THREE.ShaderChunk.lights_fragment_begin;
    expect(lights.indexOf("sunPool( vViewPosition")).toBeGreaterThan(lights.indexOf("directionalLightShadow ="));
    expect(THREE.UniformsUtils.clone(THREE.ShaderLib.standard.uniforms).uReflection.value).toBe(reflection);
    expect(THREE.UniformsUtils.clone(THREE.ShaderLib.standard.uniforms).uPools.value).toBe(pools);
  });
  it("dresses a house in what grows there, clear of its door and never in mid air", () => {
    const wall = new THREE.Group(); wall.add(new THREE.Mesh(new THREE.BoxGeometry(6, 3, 4).translate(0, 1.5, 0)));
    const dress = (o: Partial<Parameters<typeof garland>[1]>) => { const it = garland(wall, { ecology: "temperate-forest", season: "summer", year: 1500, seed: 1, W: 6, D: 4, door: 0, storeys: 1, roofing: "thatch", turf: new THREE.Color("#5a7a3a"), ground: () => ({ y: 0, soft: true }), ...o }); let q = it.next(); while (!q.done) q = it.next(); return q.value; };
    const count = (g: THREE.Object3D, what: RegExp) => { let n = 0; g.traverse((m) => { if (m instanceof THREE.InstancedMesh && what.test(m.name) && !/shade/.test(m.name)) n += m.count; }); return n; };
    const many = (o: Partial<Parameters<typeof garland>[1]>, what: RegExp) => Array.from({ length: 24 }, (_, seed) => count(dress({ ...o, seed }), what)).reduce((a, b) => a + b, 0);
    expect(many({}, /ivy/)).toBeGreaterThan(many({ ecology: "desert" }, /ivy/) * 2);
    expect(many({ season: "winter" }, /blossom|posy/)).toBe(0);
    expect(many({ storeys: 5, year: 1990 }, /ivy/)).toBe(0);
    expect(many({ year: -9000 }, /pot/)).toBe(0);
    const m = new THREE.Matrix4(), p = new THREE.Vector3();
    for (let seed = 0; seed < 8; seed++) dress({ seed }).traverse((o) => { if (o instanceof THREE.InstancedMesh && /ivy|blossom/.test(o.name)) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); p.setFromMatrixPosition(m); expect(Math.max(Math.abs(p.x) - 3, Math.abs(p.z) - 2)).toBeCloseTo(0, 0); if (p.z > 1.9 && p.y < 1.7) expect(Math.abs(p.x)).toBeGreaterThan(0.5); } });
  });
  it("lets water fall over a step instead of walling it in", () => {
    const cell = (x: number, y: number): TopographyCell => ({ height: y < 4 ? 1 : 0, surface: x > 2 && x < 6 ? "water" : "grass" });
    const group = new THREE.Group();
    for (const _ of buildCliffs(cell, 0, 0, "summer", group)) void _;
    finite(group);
    expect(group.children.some((m) => m instanceof THREE.Mesh && (m.material as THREE.Material).transparent)).toBe(true);
  });
  it("walls a step in town and leaves it as rock outside", () => {
    const names = (edge?: EdgeStyle, rock: TopographyCell["rock"] = "basalt") => {
      const cell = (_x: number, y: number): TopographyCell => ({ height: y < 4 ? 1 : 0, surface: "grass", rock, ...(edge && { edge }) }), group = new THREE.Group();
      for (const _ of buildCliffs(cell, 0, 0, "summer", group)) void _;
      finite(group);
      // The strip along a cliff top is drawn with the ground's material, and goes black without all its colours.
      group.traverse((m) => { if (m instanceof THREE.Mesh && m.geometry.attributes.strand) for (const k of ["color", "under", "sand", "dirt", "lie", "plot"]) expect(m.geometry.attributes[k], k).toBeDefined(); });
      return group.children.map((m) => m.name);
    };
    expect(names()).toContain("press:column");
    expect(names("ashlar")).not.toContain("press:column");
    for (const rock of ["chalk", "limestone", "granite", "sandstone", "redstone", "shale", "laterite"] as const) expect(names(undefined, rock).length).toBeGreaterThan(2);
  });
  it("faces town walls by place and date", () => {
    const at = (culture: WorldSetting["culture"], lon: number, lat: number, year: number, edge: EdgeStyle = "rubble") => masonry({ culture, lon, lat, year, settlement: "city" } as WorldSetting, edge);
    expect(at("european", 23.7, 38, -430, "ashlar")).toBe("marble");
    expect(at("european", 12.5, 41.9, 100, "ashlar")).toBe("travertine");
    expect(at("andean", -72, -13.5, 1500)).toBe("fitted-andesite");
    expect(at("mesoamerican", -99, 19.4, 1500)).toBe("lime-stucco");
    expect(at("east-asian", 135.7, 35, 1650)).toBe("ishigaki");
    expect(at("east-asian", 116.4, 39.9, 1650)).toBe("grey-brick");
    expect(at("south-asian", 78, 27.2, 1640)).toBe("red-sandstone");
    expect(at("west-central-african", -3, 16.8, 1400, "adobe")).toBe("banco");
    expect(at("european", -2, 53.5, 1850, "brick")).toBe("brick");
    expect(at("east-asian", 116.4, 39.9, 1990, "concrete")).toBe("concrete");
  });
  it("shelves a beach down to the water and strews it by climate", () => {
    const shore = (ecology: "tropical-woodland" | "tundra") => (_x: number, y: number): TopographyCell => ({ height: 0, surface: y > 7 ? "water" : "sand", rock: "granite", habitat: { ecology } as TopographyCell["habitat"], waterVisual: { distance: 7.5 - y, kind: "sea", ecology, shoreWidth: 5, flow: [0, 0], frozenMargin: false } }), cell = shore("tundra");
    const down = [2.5, 5.5, 7, 7.9].map((y) => surfaceHeight(cell, 8.5, y));
    expect(down).toEqual([...down].sort((a, b) => b - a));
    expect(down[0] - down[3]).toBeGreaterThan(0.25);
    const lying = (eco: Parameters<typeof shore>[0]) => { const press = new Press(), group = new THREE.Group(); for (let i = 0; i < 6; i++) for (const _ of strew(shore(eco), i, 0, press)) void _; press.flush(group); finite(group); return group.children.map((m) => m.name).join(); };
    expect(lying("tundra")).toMatch(/floe/);
    expect(lying("tropical-woodland")).toMatch(/starfish|scallop|conch|coral/);
    expect(lying("tropical-woodland")).not.toMatch(/floe/);
  });
  it("gives each species a form of its own, bare or under snow", () => {
    const names = ["acacia", "baobab", "banyan", "ceiba", "mangrove", "silver-birch", "riverside-willow", "eucalyptus", "jacaranda", "araucaria", "redwood", "larch", "boreal-spruce", "date-palm", "coconut-palm", "doum-palm", "tree-fern", "banana", "joshua-tree", "quiver-tree", "candelabra-spurge", "saguaro", "prickly-pear", "grass-tree", "understory-tropical-ginger", "understory-sagebrush"], sizes = new Set<number>();
    for (const n of names) { const m = plantMould(`nature-${n}`, undefined, 0)!; m.parts.forEach(finite); sizes.add(m.parts.reduce((k, g) => k + g.attributes.position.count, 0)); }
    expect(sizes.size).toBe(names.length);
    const leafy = plantMould("nature-larch", undefined, 0)!, winter = plantMould("nature-larch-bare", undefined, 0)!;
    winter.parts.forEach(finite);
    expect(winter.parts.length).not.toBe(leafy.parts.length);
    snowed(winter.parts).forEach(finite);
  });
  it("varies the grass silhouette and leaves cut stems close to the ground", () => {
    const height = (name: string, variant: number) => {
      const bounds = new THREE.Box3();
      for (const g of plantMould(name, undefined, variant)!.parts) {
        g.computeBoundingBox();
        bounds.union(g.boundingBox!);
      }
      return bounds.max.y;
    };
    for (const name of ["dry-grass-tuft", "nature-understory-dry-bunchgrass"]) {
      const heights = [0, 1, 2].map((v) => height(name, v));
      expect(Math.max(...heights)).toBeGreaterThan(2 * Math.min(...heights));
    }
    for (const name of ["nature-stubble", "nature-cut-stems", "nature-cut-thorns", "nature-rubble", "nature-furrow"]) expect(height(name, 0)).toBeLessThan(0.3);
  });
  it("grows the gatherable wildflower colonies through a monsoon season, until cut", () => {
    const sample = (season: string) => (): TopographyCell => ({ height: 0, surface: "grass", habitat: { ecology: "tropical-woodland", kind: "meadow", wet: 0.34, cover: 0.1, exposed: 0, lushness: 0.8, rainSeasonBlooms: true, season } });
    const grow = (season: string, cut = false) => {
      const near = sample(season), group = new THREE.Group();
      for (const _ of dress(near, 0, 0, { sample: near, season, year: -4328, sprite: () => undefined, decoration: () => undefined, stone: () => new THREE.Color(), taken: () => false, tile: () => ({ cut }) }, group)) void _;
      finite(group);
      return group.children.flatMap((m) => m instanceof THREE.InstancedMesh && m.name.startsWith("press:wildflower:") ? Array<string>(m.count).fill(m.name.slice("press:wildflower:".length)) : []).sort();
    };
    const expected: string[] = [], summer = sample("summer");
    for (let z = 0; z < CHUNK; z++) for (let x = 0; x < CHUNK; x++) for (const spot of bloomsAt(summer, x, z, 0, 0, 0)) expected.push(spot.kind);
    expect(expected.length).toBeGreaterThan(0);
    expect(grow("spring")).toEqual([]);
    expect(grow("summer")).toEqual(expected.sort());
    expect(grow("summer", true)).toEqual([]);
  });
  it("lays different ground and undergrowth in every kind of country", () => {
    const seen = new Set<string>();
    for (const ecology of ["grassland", "savanna", "temperate-woodland", "boreal-woodland", "tropical-woodland", "wetland", "dry-scrub", "desert", "tundra"] as const) {
      const cell = (): TopographyCell => ({ height: 0, surface: ecology === "desert" ? "sand" : "grass", rock: "granite", habitat: { ecology } as TopographyCell["habitat"] }), press = new Press(), group = new THREE.Group();
      for (let i = 0; i < 1600; i++) cover(press, cell, reliefOf(cell), i % 40, Math.floor(i / 40), cell(), "summer");
      press.flush(group);
      finite(group);
      seen.add(group.children.map((m) => m.name.replace(/:\d+$/, "")).sort().filter((n, i, a) => n !== a[i - 1]).join());
      seen.add(swardOf(cell(), "summer").turf.join());
    }
    expect(seen.size).toBe(18);
  });
  it("runs the sea up the sand, and bears weight on solid ice", () => {
    const sea = (ice?: "solid") => (_x: number, y: number): TopographyCell => ({ height: 0, surface: y > 7 ? "water" : "sand", waterVisual: { distance: 7.5 - y, kind: ice ? "lake" : "sea", ecology: "temperate-woodland", shoreWidth: 5, flow: [0, 0], frozenMargin: false, ice } });
    const build = (near: ReturnType<typeof sea>) => { const g = buildGround(near, 0, 0, "summer"); for (;;) { const s = g.next(); if (s.done) return s.value; } };
    const group = build(sea()), sheet = group.children.find((m) => m.name === "water") as THREE.Mesh, z = sheet.geometry.attributes.position;
    finite(group);
    expect(Math.min(...Array.from({ length: z.count }, (_, i) => z.getZ(i)))).toBeLessThan(6.6);
    expect(depthInto(sea("solid"), 4.5, 12.5)).toBeLessThan(0);
    expect(surfaceHeight(sea("solid"), 4.5, 12.5)).toBeCloseTo(-WATERLINE, 5);
    expect(surfaceHeight(sea(), 4.5, 12.5)).toBeLessThan(-WATERLINE - 0.5);
  });
  it("walls a quay along the water's own line and keeps people on it dry", () => {
    const quay = (x: number, y: number): TopographyCell => { const distance = (12 - x - y) * 0.7; return { height: 0, surface: distance < 0 ? "water" : "gravel", ...(distance >= 0 && distance < 2.5 && { feature: "paving", pavement: "footway", streetMaterial: "ashlar" }), ...(distance >= 2.5 && { surface: "grass" }), waterVisual: { distance, kind: "river", ecology: "grassland", shoreWidth: 2, flow: [1, 0], frozenMargin: false, ...(distance < 2.5 && { quay: "sett", embanked: true }) } } as TopographyCell; };
    // The wall runs corner to corner across these cells, so its foot is off their edges.
    expect(surfaceHeight(quay, 6.75, 6.75, true)).toBeLessThan(-WATERLINE);
    expect(surfaceHeight(quay, 6.95, 5.95)).toBeCloseTo(0, 1);
    expect(depthInto(quay, 6.95, 5.95)).toBeLessThan(0);
    const group = new THREE.Group();
    for (const _ of buildStreets(quay, 0, 0, 16, (x, z) => surfaceHeight(quay, x, z, true), new Press(), group, false)) void _;
    finite(group);
    const p = (group.getObjectByName("kerbs") as THREE.Mesh).geometry.attributes.position, lines = Array.from({ length: p.count }, (_, i) => p.getX(i) + p.getZ(i));
    // Coping and kerb both keep to their own slanted line.
    expect(lines.every((v) => Math.abs(v - 13) < 0.85 || Math.abs(v - 9.43) < 0.35)).toBe(true);
  });
  const plot = (sprite: string, entrance?: [number, number]) => { const [w, h] = buildingModels[sprite].footprint, [ex, ey] = entrance ?? buildingModels[sprite].entrance; return { sprite, x: 40, y: 20, w, h, entrance: { x: 40 + ex, y: 20 + ey } }; };
  const raised = (p: ReturnType<typeof plot>, setting?: Parameters<typeof house>[1]) => { const g = house(p, setting); for (;;) { const s = g.next(); if (s.done) return s.value; } };
  it("models every family of building, inside its plot and at a size people fit", () => {
    const seen = new Set<string>();
    for (const frame of Object.keys(buildingModels)) {
      const family = process.env.FULL ? frame.replace(/-(north|east|west)$/, "") : frame.split(/-(?:small|medium|large|grand|tiny|urban|north|east|west|\d)/)[0];
      if (frame.endsWith("-glow") || seen.has(family)) continue;
      seen.add(family);
      // A fifth of them by default: the whole catalogue takes half a minute.
      if (!process.env.FULL && seen.size % 5) continue;
      const p = plot(frame), g = raised(p), box = new THREE.Box3().setFromObject(g);
      try { finite(g); } catch (e) { throw Error(`${frame}: ${e}`); }
      expect(box.max.y, frame).toBeGreaterThan(0.3);
      expect(box.max.y, frame).toBeLessThan(45);
      // Eaves, steps and sails may overhang; walls may not wander into the next plot.
      expect(Math.max(p.x - box.min.x, box.max.x - p.x - p.w, p.y - box.min.z, box.max.z - p.y - p.h), frame).toBeLessThan(2.4);
    }
    expect(seen.size).toBeGreaterThan(200);
  }, 60_000);
  it("keeps the same plot in its own period and region when switching worlds", () => {
    const p = plot("eastasian-house-japanese-small-1");
    const kyoto = { year: 1350, lat: 35.01, lon: 135.77, seed: "town" };
    const mesh = (setting: typeof kyoto) => raised(p, setting).children[0] as THREE.Mesh;
    const early = mesh(kyoto), late = mesh({ ...kyoto, year: 1800 });
    expect(early.geometry).not.toBe(late.geometry);
    expect(early.geometry).not.toBe(mesh({ ...kyoto, lat: 36.15, lon: 137.25 }).geometry);
    expect(early.geometry).toBe(mesh(kyoto).geometry);
    expect(siteOf(p, kyoto).site).toMatchObject({ year: 1350, lat: 35.01, lon: 135.77 });
    const count = (year: number) => raised(p, { ...kyoto, year }).children.map(o => (o as THREE.Mesh).geometry?.attributes.position.count);
    expect(count(1350)).not.toEqual(count(1800));
  });
  it("gives the town's three generations of shophouses different rooflines and shaded walks", () => {
    const straits = (sprite: string, year: number) => styleFor(siteOf(plot(sprite), { year }).site, new Works(57));
    const old = straits("mod-shophouse-0-urban-shop", 1880), late = straits("mod-shophouse-late-0-urban-shop", 1905);
    const deco = straits("mod-shophouse-deco-0-urban-shop", 1935);
    expect(old).toMatchObject({ walkway: "timber", roof: { cover: "barrel", rafters: true }, door: "double" });
    expect(late).toMatchObject({ walkway: "stucco", roof: { cover: "barrel", rafters: false } });
    expect(deco).toMatchObject({ walkway: "deco", roof: { edge: "cornice", clutter: [] } });
    expect(straits("mod-shophouse-0-urban-shop", 1935).walkway).toBe("timber");
  });
  it("stocks a shop by its actual trade, sharing meshes only for matching displays", () => {
    const p = plot("mod-shophouse-0-urban-shop");
    const counter = (shopKind: string) => {
      const place = { ...p, shopKind }, g = raised(place, { year: 1880 });
      finite(g);
      return g.children.map(mesh => (mesh as THREE.Mesh).geometry);
    };
    const bakery = counter("bread"), draper = counter("cloth");
    expect(bakery[0]).toBe(counter("bread")[0]);
    const counts = (meshes: THREE.BufferGeometry[]) => meshes.map(g => g.attributes.position.count);
    expect(counts(bakery)).not.toEqual(counts(draper));
    expect(counter("tea")[0]).toBe(counter("pots")[0]);
    for (const kind of ["meat", "tools", "books", "fish", "grocery"]) expect(counts(counter(kind))).not.toEqual(counts(draper));
  });
  it("keeps regional yard names and selects workshop cargo without moving the entrance", () => {
    const yard = plot("yard-stable-east");
    expect(siteOf(yard).site.family).toBe("yard-stable-east");
    expect(siteOf({ ...yard, entrance: undefined }).facing).toBe("south");
    const east = (sprite: string) => siteOf({ ...plot(sprite), entrance: undefined });
    expect(east("yard-stable-east-east")).toMatchObject({ facing: "east", base: "yard-stable-east" });
    expect(east("yard-granary-qullqa-east")).toMatchObject({ facing: "east", base: "yard-granary-qullqa" });
    const store = plot("worksite-store-andes");
    const wool = { ...store, name: "Weavers' yard" }, grain = { ...store, name: "Grain store" };
    const a = raised(wool), b = raised(grain);
    expect(a.userData.front.equals(b.userData.front)).toBe(true);
    expect((a.children[0] as THREE.Mesh).geometry).not.toBe((b.children[0] as THREE.Mesh).geometry);
  });
  it("varies courtyard houses along a street and keeps the street gate fixed to its plot", () => {
    const p = plot("eastasian-courtyard-north-chinese-medium-1", [2, 8]);
    const meshes = new Set<THREE.BufferGeometry>();
    for (let i = 0; i < 12; i++) {
      const x = p.x + i * p.w, q = { ...p, x, entrance: { x: x + 2, y: p.y + p.h } };
      const g = raised(q, { year: 1600, seed: "gates" });
      expect(g.userData.front.x).toBeCloseTo(2.5 - p.w / 2);
      meshes.add((g.children[0] as THREE.Mesh).geometry);
    }
    expect(meshes.size).toBeGreaterThan(1);
    expect(meshes.size).toBeLessThanOrEqual(3);
  });
  it("spaces paired stacks on opposite hips of the Paris shop roof", () => {
    const p = plot("euro-haussmann-1-urban-shop");
    for (let i = 0; i < 6; i++) {
      const g = raised({ ...p, x: p.x + i * p.w, entrance: { ...p.entrance, x: p.entrance.x + i * p.w } }, { year: 1880, seed: "review" });
      const vents = g.userData.vents as { at: THREE.Vector3 }[];
      expect(vents).toHaveLength(2);
      expect(vents[0].at.x * vents[1].at.x).toBeLessThan(0);
    }
  });
  it("varies the roofline and split curtains across a row of Kyoto houses while reusing their meshes", () => {
    const home = plot("eastasian-house-japanese-small-1");
    expect(siteOf(home).site.use).toBe("artisan-household");
    const roofs = new Set<string>(), curtains = new Set<THREE.BufferGeometry>();
    for (let i = 0; i < 15; i++) {
      const x = home.x + i * home.w, g = raised({ ...home, x, entrance: { x: x + 2, y: home.entrance.y } });
      const box = new THREE.Box3().setFromObject(g);
      roofs.add(box.max.y.toFixed(3));
      g.traverse((mesh) => {
        if (mesh instanceof THREE.Mesh && mesh.geometry.attributes.loose) curtains.add(mesh.geometry);
      });
    }
    expect(roofs.size).toBeGreaterThan(1);
    expect(curtains.size).toBeGreaterThan(1);
    expect(curtains.size).toBeLessThanOrEqual(3);
  });
  it("roofs a village without a gap, at a cost a street of them can bear", () => {
    const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
    for (const frame of ["house-cottage-thatch-0", "house-cottage-timber-0", "house-longhouse-0", "house-early-stone-0", "house-early-timber-0", "turf-house-norse-turf-small-0", "andes-house-cusco-small-0"]) {
      const p = plot(frame), g = raised(p), meshes: THREE.Object3D[] = []; let tris = 0;
      g.updateMatrixWorld(true); g.traverse((m) => { if (m instanceof THREE.Mesh) { meshes.push(m); tris += m.geometry.index!.count / 3; } });
      expect(tris, frame).toBeLessThan(45_000);
      // Down through the roof from above, hips and ridge included: the first thing met is roof, never the wall or the floor.
      for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) { ray.set(new THREE.Vector3(p.x + 0.35 + (i / 8) * (p.w - 0.7), 40, p.y + 0.35 + (j / 4) * (p.h - 0.7)), down); const y = ray.intersectObjects(meshes, false)[0]?.point.y ?? 0; expect(y, `${frame} at ${i},${j}`).toBeGreaterThan(1.6); }
    }
  });
  it("keeps the washing on its own roof when neighbours share a building kit", () => {
    const p = plot("mod-bazaar-2-urban-cottage");
    const rags = (x: number) => {
      const g = raised({ ...p, x, entrance: { ...p.entrance, x: p.entrance.x + x - p.x } });
      let count = 0;
      g.traverse(o => { if (o instanceof THREE.Mesh) count += o.geometry.attributes.loose?.count ?? 0; });
      return count;
    };
    const sites = Array.from({ length: 30 }, (_, x) => ({ ...p, x }));
    const wet = sites.find(roofWashing)!, dry = sites.find(s => !roofWashing(s))!;
    expect(rags(wet.x)).toBeGreaterThan(rags(dry.x));
    expect(roofWashing({ ...wet, sprite: "house-cottage-thatch-0" })).toBe(false);
  });
  it("models the railway-age street houses of South Asia", () => {
    for (const look of ["canara", "chawl", "bazaar", "calcutta", "thinnai", "saracenic"]) for (const form of ["row", "tall"]) {
      const frame = Object.keys(buildingModels).find((k) => k.startsWith(`mod-${look}-1-urban-${form}`))!, p = plot(frame), g = raised(p), box = new THREE.Box3().setFromObject(g);
      finite(g);
      expect(box.max.y, frame).toBeGreaterThan(2.4);
      expect(Math.max(p.x - box.min.x, box.max.x - p.x - p.w, p.y - box.min.z, box.max.z - p.y - p.h), frame).toBeLessThan(1.2);
    }
  });
  it("puts the door where people go in, whichever way the sprite faces", () => {
    expect(siteOf(plot("euro-ottoman-0-east")).facing).toBe("east");
    expect(siteOf(plot("euro-ottoman-0-east", [2, 3])).facing).toBe("south");
    const g = raised(plot("euro-ottoman-0-east")), door = g.position.clone().add(g.userData.front as THREE.Vector3), [ex, ey] = buildingModels["euro-ottoman-0-east"].entrance;
    expect(Math.hypot(door.x - (40 + ex + 0.5), door.z - (20 + ey + 0.5))).toBeLessThan(0.8);
  });
});

describe("walking freely between tiles", () => {
  /** Walks for a while across a map drawn with # for what is shut, as the scene does: a step for every crossing. */
  const go = (map: string[], from: [number, number], way: [number, number], seconds: number, hz = 60) => {
    const shut = (x: number, y: number) => (map[y]?.[x] ?? "#") === "#", walk = new FreeWalk(from[0] + 0.5, from[1] + 0.5), steps: string[] = [];
    let [tx, ty] = from, leant = 0, near = Infinity;
    for (let i = 0; i < seconds * hz; i++) {
      const { cross, lean } = walk.advance(1 / hz, way[0], way[1], tx, ty, (dx, dy) => !shut(tx + dx, ty + dy));
      if (lean) leant++;
      if (cross) { tx += cross[0]; ty += cross[1]; steps.push(cross.join()); expect(shut(tx, ty)).toBe(false); }
      for (let y = 0; y < map.length; y++) for (let x = 0; x < map[y].length; x++) if (shut(x, y)) near = Math.min(near, Math.hypot(Math.max(x - walk.x, 0, walk.x - x - 1), Math.max(y - walk.y, 0, walk.y - y - 1)));
    }
    return { walk, tile: [tx, ty], steps, leant, near };
  };
  const field = Array.from({ length: 12 }, () => ".".repeat(12));
  it("goes any way it is steered, at the pace asked", () => {
    const { walk } = go(field, [2, 2], [5, 2], 1);
    expect((walk.y - 2.5) / (walk.x - 2.5)).toBeCloseTo(0.4, 2);
    expect(walk.x).toBeGreaterThan(7);
  });
  it("only asks the engine about tiles a shoulder could meet this frame", () => {
    const walk = new FreeWalk(2.5, 2.5), open = vi.fn(() => true);
    walk.advance(1 / 60, 0, 0, 2, 2, open);
    walk.advance(1 / 60, 6, 0, 2, 2, open);
    expect(open).not.toHaveBeenCalled();
    walk.x = 2.69;
    walk.advance(1 / 60, 6, 0, 2, 2, open);
    expect(open.mock.calls).toEqual([[1, 0]]);
  });
  it("covers the same ground at any frame rate", () => {
    const at = [30, 60, 120].map((hz) => go(field, [2, 2], [7, 0], 1, hz).walk.x);
    expect(Math.max(...at) - Math.min(...at)).toBeLessThan(0.15);
  });
  it("checks the full distance of a long frame before crossing into a wall", () => {
    const walk = new FreeWalk(2.15, 2.5);
    walk.vx = 12;
    const { cross, lean } = walk.advance(0.1, 12, 0, 2, 2, (dx) => dx !== 1);
    expect(cross).toBeUndefined();
    expect(lean).toEqual([1, 0]);
    expect(walk.x).toBeLessThanOrEqual(2.7);
  });
  it("takes off between tiles and keeps moving through a vault and its landing", () => {
    const walk = new FreeWalk(11.68, 4.37), g = new Glide();
    g.place(walk, 0, 0);
    const fly = walk.launch(14.5, 4.5, 450);
    for (const t of [16, 39, 70, 225, 430, 450]) {
      const before = g.x;
      fly(t / 450);
      g.place(walk, t, 1 / 60);
      expect(g.x).toBeGreaterThan(before);
      expect(g.x).toBeCloseTo(11.68 + 2.82 * t / 450);
      expect(g.z).toBeCloseTo(4.37 + 0.13 * t / 450);
    }
    walk.advance(1 / 60, 7, 0, 14, 4, () => true);
    expect(walk.x).toBeGreaterThan(14.6);
  });
  it("takes one step for each tile, and a slanting one on the slant", () => {
    expect(go(field, [2, 2], [7, 0], 0.8).steps.every((s) => s === "1,0")).toBe(true);
    expect(go(field, [2, 2], [5, 5], 0.8).steps.every((s) => s === "1,1")).toBe(true);
  });
  it("does not flicker between tiles along a seam", () => {
    const walk = new FreeWalk(2.98, 2.5);
    for (let i = 0; i < 60; i++) expect(walk.advance(1 / 60, i % 2 ? 0.6 : -0.6, 0, 2, 2, () => true).cross).toBeUndefined();
  });
  it("leans on a wall it meets square, and slides along one it meets at a slant", () => {
    const map = ["........", "........", "########"], square = go(map, [1, 1], [0, 6], 0.5), slant = go(map, [1, 1], [5, 5], 0.8);
    expect(square.leant).toBeGreaterThan(5); expect(square.near).toBeGreaterThan(0.29);
    expect(slant.leant).toBe(0); expect(slant.tile[0]).toBeGreaterThan(3); expect(slant.near).toBeGreaterThan(0.29);
  });
  it("eases a shoulder round a corner into a gap one tile wide", () => {
    const map = ["....####", "........", "....####"], walk = new FreeWalk(3.5, 1.75);
    let tx = 3; const ty = 1;
    for (let i = 0; i < 60; i++) { const { cross } = walk.advance(1 / 60, 6, 0, tx, ty, (dx, dy) => (map[ty + dy]?.[tx + dx] ?? "#") !== "#"); if (cross) tx += cross[0]; }
    expect(tx).toBeGreaterThan(5);
  });
  it("comes back inside the tile when the engine will not have the step", () => {
    const walk = new FreeWalk(3.15, 2.5); walk.vx = 5; walk.refuse(1, 0, 2, 2);
    expect(walk.x).toBeCloseTo(2.7); expect(walk.vx).toBe(0);
  });
  it("can always walk away from something that has closed on it", () => {
    const walk = new FreeWalk(3.05, 2.5);
    for (let i = 0; i < 20; i++) walk.advance(1 / 60, -5, 0, 2, 2, (dx) => dx !== 1);
    expect(walk.x).toBeLessThan(2.7);
  });
});
