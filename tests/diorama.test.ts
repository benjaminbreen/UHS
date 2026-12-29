import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { beardStyles, garments, hairdresses, hairStyles, headwear, leggings, type CharacterAppearance } from "../src/core/character";
import type { TopographyCell } from "../src/core/topography";
import { Beast } from "../src/render/diorama/beasts";
import { buildCliffs } from "../src/render/diorama/cliffs";
import { elevation, surfaceHeight, TIER } from "../src/render/diorama/ground";
import { mover } from "../src/render/diorama/movers";
import { Person } from "../src/render/diorama/people";
import { plantMould } from "../src/render/diorama/plants";
import { buildRoom } from "../src/render/diorama/rooms";
import { thing } from "../src/render/diorama/things";
import { defaultLiveGraphicsSettings } from "../src/render/live-graphics";
import { poses } from "../src/render/characters/poses";
import type { InteriorLayout } from "../src/world/interior";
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
    for (const a of looks) { const p = new Person(a, 30, "x"); finite(p.group); p.dispose(); }
  });
  it("poses people without breaking the skeleton", () => {
    const p = new Person(look(), 30, "x");
    for (const pose of poses) for (let i = 0; i < 4; i++) p.update({ appearance: p.look, pose, frame: i, facing: i * 2, mood: "neutral" as never }, i * 0.2, 0, 0, 0, i, 1 / 30, i > 1);
    p.group.traverse((o) => { for (const v of [...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z]) expect(Number.isFinite(v)).toBe(true); });
    p.dispose();
  });
  it("furnishes a room with every kind of piece", () => {
    const kinds: Kind[] = ["door", "window", "hearth", "shelf", "tapestry", "pegs", "plates", "map", "shrine", "horns", "dresser", "loom", "spinwheel", "basket", "bolts", "vat", "counter", "jars", "crate", "sacks", "throw", "claybin", "potrack", "desk", "scrolls", "firewood", "broom", "bed", "mat", "boxbed", "chest", "table", "stool", "lowtable", "cushions", "divan", "plant", "lamp", "lantern", "rug", "cat", "nestbox", "roost", "stall", "manger", "firepit", "irori", "brazier", "stove", "pole", "ladder", "quern", "hides", "coolamon", "screen", "fountain", "pack", "armchair", "sofa", "radio", "range", "icebox", "tv", "fridge", "cooker", "sink", "clock", "elevator", "clutter", "frame", "bar", "casks", "bench", "settle", "tankards", "tally", "ledge", "pool", "slab", "basin", "altar", "pew", "prayer", "font", "stock", "shopcounter", "fixture", "anvil", "machine", "furnace", "tapers", "display", "well"];
    const w = 12, d = 9, params = { seed: 1, w, d, wall: "#d7c49e", trim: "#6b4a30", floor: "#c6b07c", wood: "#9a7a52", accent: "#4d6a4a", wallPattern: "mud", floorPattern: "plank" } as RoomParams;
    const props = kinds.map((kind, id): Prop => ({ id, kind, x: id % 10, y: id % 8, w: 1 + (id % 3), d: id % 4 ? 1 : 0, wall: false, on: true, seed: id * 7, room: 0 }));
    const layout = { params, plan: { w, d, mask: new Uint8Array(w * d).fill(1), cells: new Int16Array(w * d), rooms: [params], entrance: [5, 8], doorways: [] }, rooms: [], props, furniture: [] } as unknown as InteriorLayout;
    const room = buildRoom(layout);
    expect(room.stands).toHaveLength(kinds.length);
    finite(room.group);
  });
  it("has a model for plants, props, animals and vehicles without their art", () => {
    for (const n of ["nature-oak", "nature-sugi", "nature-bamboo-clump", "nature-date-palm", "grass-tuft", "rock", "nature-understory-fungi", "nature-hazel"]) for (const g of plantMould(n, undefined, 0)!.parts) finite(g);
    for (const n of ["study-propb-crate-0", "study-propb-pitch-roman-3", "study-propb-farm-cart-0", "study-propb-framed-well-0", "study-propb-lantern-post-1", "study-prop-stick-0", "study-propb-flower-tub-0", "study-classical-fountain", "fire", "gate", "boat-clinker", "never-heard-of-it"]) for (const p of thing(n, undefined)) finite(p.geo);
    for (const s of ["horse", "cattle", "sheep", "chicken", "duck", "cat", "red-deer", "woolly-mammoth", "ostrich", "unknown"]) { const b = new Beast(s, undefined, s, 1); b.update(0, 0, 0, "east", "graze", 1, 0, 1 / 60); finite(b.group); }
    for (const n of ["vehicle-sedan-1968-1-ne", "vehicle-ox-plough-0-e", "boat-clinker-3-back", "train-blue-coach0-1"]) for (const p of mover(n, undefined)!.model) finite(p.geo);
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
  it("lets water fall over a step instead of walling it in", () => {
    const cell = (x: number, y: number): TopographyCell => ({ height: y < 4 ? 1 : 0, surface: x > 2 && x < 6 ? "water" : "grass" });
    const group = new THREE.Group();
    for (const _ of buildCliffs(cell, 0, 0, "summer", group)) void _;
    finite(group);
    expect(group.children.some((m) => m instanceof THREE.Mesh && (m.material as THREE.Material).transparent)).toBe(true);
  });
});
