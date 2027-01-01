import { expect, it } from "vitest";
import { resolveSetting } from "../src/content/geography/resolve";
import { integratedSetting } from "../src/content/geography/defaults";
import { packForSetting } from "../src/content/geography/pack";
import { settlementProfile } from "../src/content/settlements/profiles";
import { planSettlement } from "../src/world/v3/plan";
import { route } from "../src/core/routing";
import { GRAVEL, WATER, plantParterre } from "../src/world/fair";
import { civicProfile, royalGround } from "../src/content/settlements/civic";
import { plazaKitFor } from "../src/content/settlements/plaza";
import { inside } from "../src/world/v3/types";
import { roadCells } from "../src/world/v3/roads";
import { modernBuildings, modernBuildingSince } from "../src/content/settlements/modern-buildings";
import { factoryFor } from "../src/content/interiors/factories";
import { streetMix } from "../src/content/settlements/street-looks";
import { planLot } from "../src/content/settlements/lots";
import { parkTrees } from "../src/content/settlements/landmark-trees";
import { tramStyle, tramways } from "../src/content/settlements/streets/trams";
import { onRailway } from "../src/content/settlements/railways";
import { TramSim } from "../src/core/trams";
import trainFrames from "../public/props/trains.json" with { type: "json" };
import natureFrames from "../src/render/generated/nature-atlas.json" with { type: "json" };
import { propDefs } from "../src/content/props/catalog";
import propFrames from "../src/render/generated/props.json" with { type: "json" };
import { buildingModels, shopArt } from "../src/content/graphics/models";
import { buildingScale, buildingWealthTier } from "../src/content/graphics/building-scale";
import { livelihoodById } from "../src/content/characters/livelihoods";
import { mediterraneanStyle, watchtowerFrame, mediterraneanShrineFrame, mediterraneanInsulaFrames, retainedTowerStyle } from "../src/content/graphics/mediterranean-buildings";
const resolved = resolveSetting("Rome 100 BCE");
if ("error" in resolved) throw Error(resolved.error);
const setting = integratedSetting(resolved.setting);
const flat = () => ({
  elevation: 0,
  moisture: 0.5,
  water: 100,
  kind: "river" as const,
  snow: false,
});
function city(seed: string, radius = 74, ground: Parameters<typeof planSettlement>[3] = flat) {
  return planSettlement(
    {
      id: "city",
      cx: 0,
      cy: 0,
      home: true,
      center: { x: 0, y: 0 },
      profile: { ...settlementProfile(setting), radius },
    },
    packForSetting(setting),
    seed,
    ground,
    [],
  );
}
it("uses the carved stone trough in a medieval steppe plaza", () => {
  const r = resolveSetting("Farmer in Kazakh forest steppe, Ural Mountains, 1239 CE");
  if ("error" in r) throw Error(r.error);
  const pack = packForSetting(integratedSetting(r.setting));
  expect(plazaKitFor(pack)?.water?.sprite).toBe("study-propb-trough-1");
});

it.runIf(!!process.env.FULL)("varies the plaster on neighbouring Oaxacan shops", () => {
  const r = resolveSetting("Weaver in Oaxaca 1650");
  if ("error" in r) throw Error(r.error);
  const s = integratedSetting(r.setting);
  const p = planSettlement({ id: "oaxaca", cx: 0, cy: 0, home: true, center: { x: 0, y: 0 },
    profile: { ...settlementProfile(s), radius: 74 } }, packForSetting(s), "visual-review", flat, []);
  const shops = p.places.filter((b) => /^casa-oaxaca-\d+-urban-shop(?:-north)?$/.test(b.sprite));
  const pairs = shops.flatMap((a) => shops.filter((b) => b.y === a.y && b.x === a.x + a.w + 1)
    .map((b) => [a.sprite.replace(/-north$/, ""), b.sprite.replace(/-north$/, "")]));
  expect(pairs.length).toBeGreaterThan(3);
  expect(pairs.filter(([a, b]) => a !== b).length).toBeGreaterThan(pairs.length * 0.8);
});

it.runIf(!!process.env.FULL)("preserves ground purpose across settlement forms without turning parcel interiors into roads", () => {
  const seen = new Set<string>();
  for (const query of ["Rome 100 BCE", "London 1650", "Kyoto 1700", "Isfahan 1600", "Cairo 1200",
    "Timbuktu 1400", "Delhi 1500", "Tenochtitlan 1500", "Richmond 2014", "Moscow 1975"])
    for (const seed of ["ground-a", "ground-b"]) {
      const r = resolveSetting(query);
      if ("error" in r) throw Error(r.error);
      const s = integratedSetting(r.setting);
      const p = planSettlement({ id: "ground", cx: 0, cy: 0, home: true, center: { x: 0, y: 0 },
        profile: { ...settlementProfile(s), radius: 74 } }, packForSetting(s), seed, flat, []);
      for (const [k, role] of p.pavement ?? []) {
        seen.add(role);
        expect(p.surface.has(k), `${query}: ${role} ${k}`).toBe(true);
        if (role === "footway") expect(["paving", "dirt"]).toContain(p.surface.get(k));
        if (role === "park") expect(p.surface.get(k)).toBe("grass");
        if (role === "vacant") expect(p.surface.get(k)).not.toBe("paving");
        if (["yard", "court", "garden", "park", "vacant"].includes(role))
          expect(p.lanes?.has(k) ?? false, `${query}: parcel became a carriageway`).toBe(false);
      }
      for (const b of p.places.filter((b) => b.owner === "player"))
        expect(route(p.spawn, b.entrance, (q) => p.solid.has(`${q.x},${q.y}`) ? Infinity : 1).status).toBe("found");
    }
  for (const role of ["court", "yard", "garden", "park", "vacant", "footway"])
    expect(seen.has(role), role).toBe(true);
});

it.each([
  ["London 1130", "hall-keep", "masonry", "ditch"],
  ["London 1320", "great-hall", "masonry", "moat"],
  ["Conwy 1310", "great-hall", "masonry", "ditch"],
  ["Cairo 1370", "audience-hall", "limestone", "forecourt"],
])("builds a castle with a reachable hall and wall walk in %s", (query, hall, material, approachKind) => {
  const r = resolveSetting(query);
  if ("error" in r) throw Error(r.error);
  const s = integratedSetting(r.setting);
  const slope = (x: number) => ({ ...flat(), elevation: (Math.floor(x / 12) & 1) * 14 });
  const p = planSettlement({ id: "seat", cx: 0, cy: 0, home: true, center: { x: 0, y: 0 },
    profile: { ...settlementProfile(s), radius: 80 } }, packForSetting(s), "castle-ward", slope, []);
  const ward = p.enclosures.find(e => e.precinct)!, gate = ward.gates![0];
  const plot = p.plots.find(q => q.precinct?.id === ward.precinct)!;
  const building = p.places.find(b => b.claim === "civic-castle-hall")!;
  expect(building.sprite).toContain(`hall-${hall}-`);
  expect(inside(ward, building.x, building.y)).toBe(true);
  expect(inside(ward, building.x + building.w - 1, building.y + building.h - 1)).toBe(true);
  expect(gate.covered).toBe(true);
  expect(gate.opening).toContainEqual(plot.access);
  expect(gate.jambs.every(q => p.solid.has(`${q.x},${q.y}`))).toBe(true);
  expect(gate.opening.map(q => p.surface.get(`${q.x},${q.y}`))).toContain("paving");
  const cuts = [...p.canals ?? []].filter(([, kind]) => kind === "ditch" || kind === "moat");
  if (approachKind === "forecourt") expect(cuts).toHaveLength(0);
  else {
    expect(cuts.length).toBeGreaterThan(3);
    for (const [key, kind] of cuts) {
      const [x, y] = key.split(",").map(Number);
      expect(inside(plot, x, y) && !inside(ward, x, y)).toBe(true);
      expect(kind).toBe(approachKind);
      expect(p.surface.get(key)).toBe(kind === "moat" ? "water" : "dirt");
    }
    const cross = `${plot.access.x + gate.outward.x},${plot.access.y + gate.outward.y}`;
    expect(p.culverts?.has(cross)).toBe(true);
    expect(p.surface.get(cross)).toBe("bridge");
  }
  expect(ward.parts!.filter(q => q.frame.startsWith(`tower-${material}-`)).length).toBeGreaterThanOrEqual(2);
  expect(ward.parts!.some(q => q.frame.startsWith(`stair-${material}-`))).toBe(true);
  for (const axis of ["x", "y"] as const) {
    const mask = axis === "x" ? 5 : 10, span = axis === "x" ? ward.w : ward.h;
    const straight = ward.parts!.filter(q => q.frame.startsWith(`wall-${material}-${mask}-`));
    for (const end of [0, span - 1]) {
      const side = straight.filter(q => q[axis] === ward[axis] + end);
      expect(side.length).toBeGreaterThan(0);
      expect(side.every(q => (Number(q.frame.split("-").at(-1)) >= 4) === (end > 0))).toBe(true);
    }
  }
  expect(new Set(p.actors.map(a => a.id)).size).toBe(p.actors.length);
  const road = plot.precinct!.street;
  const levels = new Set<number | undefined>();
  for (let y = ward.y; y < ward.y + ward.h; y++)
    for (let x = ward.x; x < ward.x + ward.w; x++) levels.add(p.groundLevels?.get(`${x},${y}`));
  expect([...levels]).toEqual([p.groundLevels?.get(`${road.x},${road.y}`) ?? slope(road.x).elevation / 14]);
  const path = route(road, building.entrance, q => {
    const approach = (gate.outward.y ? q.x === road.x : q.y === road.y) &&
      Math.abs(q.x - plot.access.x) + Math.abs(q.y - plot.access.y) <=
      Math.abs(road.x - plot.access.x) + Math.abs(road.y - plot.access.y);
    const key = `${q.x},${q.y}`;
    return (approach || inside(ward, q.x, q.y)) && !p.solid.has(key) && p.surface.get(key) !== "water" ? 1 : Infinity;
  });
  expect(path.status).toBe("found");
  expect(path.path).toContainEqual(plot.access);
});
it("dates the castle forms and varies which other towns receive one", () => {
  const at = (query: string, place: string, roll = 1) => {
    const resolved = resolveSetting(query);
    if ("error" in resolved) throw Error(resolved.error);
    return royalGround(resolved.setting, place, roll)?.castle?.hall;
  };
  expect(at("Conwy 1260", "Conwy", 0)).toBeUndefined();
  expect(at("London 1160", "London")).toBe("hall-keep");
  expect(at("London 1280", "London")).toBe("great-hall");
  expect(at("Rouen 1280", "Rouen", .1)).toBe("great-hall");
  expect(at("Rouen 1280", "Rouen", .9)).toBeUndefined();
  expect(at("Cairo 1200", "Cairo", 0)).toBeUndefined();
  expect(at("Cairo 1517", "Cairo", 0)).toBeUndefined();
  expect(at("Kyoto 1350", "Kyoto", 0)).toBeUndefined();
});
it("keeps the garden walks and plantings mirrored on even and odd bay widths", () => {
  for (const w of [9, 16]) for (const royal of [false, true]) {
    const h = 22, bed = (seed: number) => plantParterre({ w, h, royal, seed }).cells, cells = bed(12);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      expect(cells[y * w + x]).toBe(cells[y * w + w - 1 - x]);
      expect(cells[y * w + x]).toBe(cells[(h - 1 - y) * w + x]);
      if (y === (h >> 1)) expect(cells[y * w + x]).toBe(GRAVEL);
    }
    expect(cells.includes(WATER)).toBe(royal);
    if (!royal) expect(bed(13)).not.toEqual(cells);
  }
});

it.each([["Versailles", 1750, true], ["Sceaux", 1725, false]] as const)("connects the galleries and formal garden to the court at %s", (name, year, royal) => {
  const r = resolveSetting(`Gardener in ${name} ${year}`);
  if ("error" in r) throw Error(r.error);
  const s = integratedSetting(r.setting);
  expect(s.location).toBe(name);
  expect(royalGround(s, "Paris")).toBeUndefined();
  expect(royalGround({ ...s, year: 1500 }, name)).toBeUndefined();
  const p = planSettlement({ id: name, cx: 0, cy: 0, home: true, center: { x: 0, y: 0 },
    profile: { ...settlementProfile(s), radius: 80 } }, packForSetting(s), "court-foundations", flat, []);
  const plot = p.plots.find(q => q.precinct?.id === name.toLowerCase())!, garden = p.parterre!;
  const buildings = p.places.filter(b => b.claim.startsWith("civic-palace"));
  expect(buildings).toHaveLength(3);
  const house = buildings.find(b => b.claim.endsWith("residence"))!;
  const wing = buildings.find(b => b.claim.endsWith("north-wing"))!;
  // A seat with no rooms of its own opens onto a generic palace of its date.
  if (royal) expect(house.venueRoom).toEqual({ venue: "versailles", room: "guard-room" });
  else expect(house.venueRoom?.venue).toMatch(/^palace-/);
  expect(garden.royal).toBe(royal);
  expect(wing.x === house.x + house.w).toBe(royal);
  expect(plot.access.x).toBe(plot.x + plot.w - 1);
  const street = plot.precinct!.street;
  expect(street.x).toBeGreaterThan(plot.access.x);
  expect(house.entrance).toEqual(expect.objectContaining({ x: house.x + house.w, y: plot.access.y }));
  for (const to of [...buildings.map(b => b.entrance), { x: garden.x + (garden.w >> 1), y: plot.access.y }]) {
    expect(route(street, to, q => {
      const approach = q.y === street.y && q.x <= street.x && q.x >= plot.access.x;
      return (approach || inside(plot, q.x, q.y)) && !p.solid.has(`${q.x},${q.y}`) ? 1 : Infinity;
    }).status).toBe("found");
  }
});

it.each(["Potter in Tenochtitlan 1500", "Clerk in Beijing 1450"])("can walk from the street through the civic forecourt in %s", query => {
  const r = resolveSetting(query);
  if ("error" in r) throw Error(r.error);
  const s = integratedSetting(r.setting);
  const plan = planSettlement({ id: "court", cx: 0, cy: 0, home: true, center: { x: 0, y: 0 },
    profile: { ...settlementProfile(s), radius: 80 } }, packForSetting(s), "court-foundations", flat, []);
  const court = plan.plots.find(p => p.precinct?.id === civicProfile(s).id)!;
  const street = court.precinct!.street, hall = plan.places.find(b => b.id === "court-civic")!;
  expect(street.y).toBeGreaterThan(court.access.y);
  expect(hall.entrance.y).toBeLessThan(court.access.y);
  const reachesDoor = route(street, hall.entrance, q => {
    const approach = q.x === street.x && q.y <= street.y && q.y >= court.access.y;
    return (approach || inside(court, q.x, q.y)) && !plan.solid.has(`${q.x},${q.y}`) ? 1 : Infinity;
  });
  expect(reachesDoor.status).toBe("found");
});

it.runIf(!!process.env.FULL)("keeps market pitches in public courts, with clear aisles and bounded density", () => {
  for (const query of ["Rome 100", "Kyoto 1700", "Isfahan 1600"]) {
    const r = resolveSetting(query);
    if ("error" in r) throw Error(r.error);
    const s = integratedSetting(r.setting);
    const p = planSettlement({ id: "market", cx: 0, cy: 0, home: true, center: { x: 0, y: 0 },
      profile: { ...settlementProfile(s), radius: 74 } }, packForSetting(s), "market-aisles", flat, []);
    const pitches = p.objects.filter((o) => o.prop === "marketCounter");
    expect(pitches.length, query).toBeGreaterThan(0);
    expect(pitches.length, query).toBeLessThanOrEqual(14);
    expect(p.places.some((b) => b.sprite.includes("-urban-stall")), query).toBe(false);
    for (const pitch of pitches) {
      if (pitch.sells) {
        const stand = pitch.sellerStand!;
        expect(p.placement.access.has(`${stand.x},${stand.y}`)).toBe(true);
        expect(p.solid.has(`${stand.x},${stand.y}`)).toBe(false);
        expect(route(p.spawn,stand,q=>p.solid.has(`${q.x},${q.y}`) ? Infinity : 1).status).toBe("found");
        for (const dx of [-1,0,1]) expect(p.placement.access.has(`${pitch.pos.x+dx},${pitch.pos.y+1}`)).toBe(true);
      }
      expect(["square", "court"]).toContain(p.pavement!.get(`${pitch.pos.x},${pitch.pos.y}`));
      for (let dx = -1; dx <= 1; dx++) {
        expect(p.solid.has(`${pitch.pos.x + dx},${pitch.pos.y}`)).toBe(true);
        expect(p.solid.has(`${pitch.pos.x + dx},${pitch.pos.y + 1}`), query).toBe(false);
      }
      expect(route(p.spawn, { x: pitch.pos.x, y: pitch.pos.y + 1 },
        (q) => p.solid.has(`${q.x},${q.y}`) ? Infinity : 1).status, query).toBe("found");
      for (const other of pitches.filter((o) => o !== pitch))
        expect(Math.abs(pitch.pos.x - other.pos.x) >= 4 || Math.abs(pitch.pos.y - other.pos.y) >= 3).toBe(true);
    }
  }
});

it.runIf(!!process.env.FULL)("grades modest urban foundations through one tier and keeps steeper terrain out", () => {
  const site = { id: "grade", cx: 0, cy: 0, home: true, center: { x: 0, y: 0 },
    profile: { ...settlementProfile(setting), radius: 74 } };
  const plan = (ground: (x: number) => ReturnType<typeof flat>) =>
    planSettlement(site, packForSetting(setting), "graded-foundations", ground, []);
  const plot = plan(flat).places.find(b => b.w >= 4)!;
  const edge = plot.x + (plot.w >> 1);
  const slope = (height: number) => (x: number) => ({ ...flat(), elevation: x >= edge ? height : 0 });
  const p = plan(slope(14));
  const crossed = p.places.filter((b) => b.x < edge && b.x + b.w > edge);
  expect(crossed.length).toBeGreaterThan(0);
  for (const b of crossed) {
    const levels = new Set<number | undefined>();
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++)
      levels.add(p.groundLevels?.get(`${x},${y}`));
    expect(levels.size).toBe(1);
    expect(levels.has(undefined)).toBe(false);
    expect(levels.has(p.groundLevels?.get(`${b.entrance.x},${b.entrance.y}`)), b.sprite).toBe(true);
  }
  const steep = plan(slope(28));
  expect(steep.places.some((b) => b.x < edge && b.x + b.w > edge)).toBe(false);
});
it.runIf(!!process.env.FULL)("settles lowland terrace fragments while retaining hills and the low river margin", () => {
  const ground = (hill: number) => (x: number, y: number) => ({ ...flat(),
    elevation: x < -50 ? 0 : x < -44 ? 14 : Math.abs(x) < 36 && Math.abs(y) < 9 ? hill * 14 : 28,
    water: x < -50 ? -3 : x + 50,
  });
  const plan = (hill: number) => planSettlement({ id: "terraces", cx: 0, cy: 0, home: true, center: { x: 0, y: 0 },
    profile: { ...settlementProfile(setting), radius: 74 } }, packForSetting(setting), "town-terraces", ground(hill), []);
  const lowland = plan(3), hillside = plan(6);
  expect(lowland.groundLevels?.get("0,0")).toBe(2);
  expect(hillside.groundLevels?.get("0,0") ?? 6).toBe(6);
  for (const p of [lowland, hillside]) {
    expect(p.groundLevels?.get("-47,0") ?? 1).toBe(1);
    expect(p.groundLevels?.has("-55,0")).toBe(false);
  }
});
it("builds a Japanese grid capital in rows facing their streets, no roof drawn over its neighbour", () => {
  const r = resolveSetting("Kyoto 1350");
  if ("error" in r) throw Error(r.error);
  const s = integratedSetting(r.setting);
  const p = planSettlement({ id: "kyoto", cx: 0, cy: 0, home: true, center: { x: 0, y: 0 },
    profile: { ...settlementProfile(s), radius: 74 } }, packForSetting(s), "panel", flat, []);
  const houses = p.places.filter((b) => /house-japanese/.test(b.sprite ?? ""));
  expect(houses.length).toBeGreaterThan(40);
  // A house turned to front a street from behind hides its door under its own roof.
  expect(houses.filter((b) => b.sprite!.endsWith("-north"))).toEqual([]);
  const drawn = houses.map((b) => {
    const m = buildingModels[b.sprite!] as unknown as { anchor: number[]; visible: number[] };
    const left = (b.x + b.w / 2) * 16 - m.anchor[0];
    return { b, left: left + m.visible[0], right: left + m.visible[2] };
  });
  for (const a of drawn)
    for (const c of drawn) {
      if (a.b.y + a.b.h !== c.b.y + c.b.h || c.b.x <= a.b.x || c.b.x - a.b.x - a.b.w > 3) continue;
      // Eaves may touch; a quarter of a cell is the rounding of two overhangs.
      expect(a.right - c.left, `${a.b.sprite} at ${a.b.x},${a.b.y}`).toBeLessThanOrEqual(4);
    }
});

it.runIf(!!process.env.FULL)("places regional buildings and retains historic towers in later cities with reachable entrances", () => {
  for (const [query, style, retained] of [
    ["Rome 100 BCE", "roman", false], ["medieval London", "western", false], ["Alexandria 200", "egypt", false],
    ["Istanbul 1900", "anatolia", true], ["Istanbul 1950", "anatolia", true],
    ["London 1900", "western", true], ["London 2000", "western", true],
    ["Fez 1950", "maghreb", true], ["Isfahan 1900", "iran", true],
  ] as const) {
    const r = resolveSetting(query);
    if ("error" in r) throw Error(r.error);
    const s = integratedSetting(r.setting);
    expect(retained ? retainedTowerStyle(s) : mediterraneanStyle(s)).toBe(style);
    for (const n of [1, 2, 3]) expect(buildingModels[watchtowerFrame(s, n)!]).toBeDefined();
    const p = planSettlement({ id: "native", cx: 0, cy: 0, home: true, center: { x: 0, y: 0 },
      profile: { ...settlementProfile(s), radius: 74 } }, packForSetting(s), "native-buildings", flat, []);
    const towers = p.places.filter((b) => b.sprite.startsWith("house-watchtower-"));
    expect(towers.length).toBeGreaterThan(0);
    if (retained) {
      expect(towers).toHaveLength(1);
      expect(towers[0].name).toBe("Historic tower");
      expect(mediterraneanInsulaFrames(s)).toEqual([]);
      expect(p.places.some((b) => b.sprite.includes("classical-insula"))).toBe(false);
    }
    for (const b of towers) {
      expect(b.owner).toBe("native-community");
      expect(route(p.spawn, b.entrance, (q) => p.solid.has(`${q.x},${q.y}`) ? Infinity : 1).status).toBe("found");
      for (const other of p.places.filter((a) => a.id !== b.id))
        expect(b.x < other.x + other.w && b.x + b.w > other.x && b.y < other.y + other.h && b.y + b.h > other.y).toBe(false);
    }
    const shrine = mediterraneanShrineFrame(s, "small");
    if (shrine) expect(p.places.some((b) => b.sprite.startsWith(shrine))).toBe(true);
    else expect(p.places.some((b) => b.sprite.includes("mediterranean-shrine"))).toBe(false);
  }
});
it.runIf(!!process.env.FULL)("encloses public squares and courts with varied, non-overlapping ranges and reachable entrances", () => {
  for (const [seed, radius] of [
    ["city-review", 74],
    ["rome", 74],
    ["compact", 27],
  ] as const) {
    const p = city(seed, radius),
      occupied = new Set<string>();
    expect(p.places.length).toBeGreaterThanOrEqual(radius < 40 ? 3 : 20);
    expect(p.places.some((b) => b.id.endsWith("-civic"))).toBe(true);
    expect(p.places.some((b) => b.owner === "player")).toBe(true);
    expect(p.plots.some((b) => b.id.includes("-square-"))).toBe(true);
    expect(
      new Set(p.places.map((b) => `${b.w},${b.h}`)).size,
    ).toBeGreaterThanOrEqual(radius < 40 ? 2 : 3);
    for (const b of p.places)
      for (let y = b.y; y < b.y + b.h; y++)
        for (let x = b.x; x < b.x + b.w; x++) {
          const k = `${x},${y}`;
          expect(occupied.has(k)).toBe(false);
          occupied.add(k);
        }
    for (const goal of [
      ...p.places.map((b) => b.entrance),
      ...p.plots.map((b) => b.access),
      ...p.work.values(),
    ].map((g: any) => g.work ?? g)) {
      expect(
        // Bounded to the territory: a household's field lies out past the
        // built edge, along a track from the gate.
        route(p.spawn, goal, (q) =>
          p.solid.has(`${q.x},${q.y}`) ||
          Math.abs(q.x) > 200 ||
          Math.abs(q.y) > 200
            ? Infinity
            : 1,
        ).status,
        JSON.stringify(goal),
      ).toBe("found");
    }
    // Access routes must not carve through accepted buildings.
    for (const road of p.roads.filter((r) => /door|yard-access/.test(r.id)))
      for (const q of road.points)
        expect(p.solid.has(`${q.x},${q.y}`)).toBe(false);
  }
});
it.runIf(!!process.env.FULL)("keeps a building drawn as a shop open to the public, by someone whose work a shop is", () => {
  const r = resolveSetting("Paris 1888");
  if ("error" in r) throw Error(r.error);
  const s = integratedSetting(r.setting);
  const plan = planSettlement(
    { id: "city", cx: 0, cy: 0, home: false, center: { x: 0, y: 0 }, profile: { ...settlementProfile(s), radius: 90 } },
    packForSetting(s), "shops", flat, [],
  );
  const keeper = (id: string) => plan.actors.find((a) => a.id === id);
  const shops = plan.places.filter((q) => shopArt(q.sprite) && keeper(q.owner));
  expect(shops.length).toBeGreaterThan(10);
  for (const q of shops) {
    expect(q.access, q.name).toBe("public");
    const work = livelihoodById(keeper(q.owner)!.origin?.livelihood ?? "");
    expect(["field", "pasture"], `${q.name}: ${keeper(q.owner)!.role}`).not.toContain(work?.workplace ?? "");
  }
  // The art names some of them, and so does the door.
  for (const q of shops) if (shopArt(q.sprite) === "cafe") expect(q.name).toBe("Cafe");
  // A house is never called a store.
  expect(plan.places.some((q) => q.name === "Household stores")).toBe(false);
});

it.runIf(!!process.env.FULL)("zones an industrial-age city into a downtown, factories and the housing of each ring's date", () => {
  const plan = (query: string) => {
    const r = resolveSetting(query);
    if ("error" in r) throw Error(r.error);
    const s = integratedSetting(r.setting);
    return planSettlement(
      {
        id: "city",
        cx: 0,
        cy: 0,
        home: true,
        center: { x: 0, y: 0 },
        profile: { ...settlementProfile(s), radius: 90 },
      },
      packForSetting(s),
      "zoning",
      flat,
      [],
    );
  };
  const uses = (p: ReturnType<typeof plan>) =>
    new Set(p.places.map((q) => q.landUse).filter(Boolean));
  const richmond = plan("Richmond 2014");
  expect([...uses(richmond)]).toEqual(
    expect.arrayContaining(["downtown", "industrial", "suburb"]),
  );
  // Downtown is the rebuilt centre; the suburbs are the last ring.
  const distance = (use: string) => {
    const at = richmond.places.filter((q) => q.landUse === use);
    return at.reduce((d, q) => d + Math.hypot(q.x, q.y), 0) / at.length;
  };
  expect(distance("downtown")).toBeLessThan(distance("suburb"));
  // Sheds by the works; the street family on the shopping streets and
  // downtown, with the American strip kit among the shops; office blocks
  // downtown once the date allows them.
  const built = (use: string, name: string) =>
    richmond.places.some((q) => q.landUse === use && q.sprite.startsWith(name));
  expect(richmond.places.some((q) => q.landUse === "industrial" && /^modern-(ind-|works|sawtooth-shed)/.test(q.sprite))).toBe(true);
  expect(built("commercial", "mod-")).toBe(true);
  expect(built("commercial", "candidate-modern-")).toBe(true);
  expect(built("downtown", "mod-")).toBe(true);
  expect(streetMix({ lon: -77.44, lat: 37.54, year: 2014 }, "downtown").office).toBeDefined();
  expect(streetMix({ lon: -77.44, lat: 37.54, year: 1935 }, "downtown").office).toBeUndefined();
  // Its last ring was laid after the Khrushchev programme began.
  expect(uses(plan("Moscow 1990")).has("estate")).toBe(true);
  // Before the industrial onset there is no zoning at all.
  expect(uses(plan("Richmond 1790")).size).toBe(0);
  // Open-air market pitches give way to shops once cars come.
  expect(
    richmond.objects.filter((o) => o.id.includes("-pitch-")),
  ).toHaveLength(0);
  // Its streets are wide enough to park on, cross at junctions and are
  // marked for crossing on the approach.
  const lanes = [...richmond.lanes!.values()];
  // A city this size lays its arterials as boulevards with planted medians.
  expect(Math.max(...lanes.map((l) => l.span))).toBe(12);
  expect(lanes.some((l) => l.boulevard)).toBe(true);
  expect(lanes.some((l) => l.junction)).toBe(true);
  expect(lanes.some((l) => l.toJunction === 1 || l.toJunction === -1)).toBe(true);
  for (const l of lanes) expect(l.at).toBeGreaterThanOrEqual(0);
  for (const l of lanes) expect(l.at).toBeLessThan(l.span);
  // Cars of the date park along the kerb, facing the way their side drives,
  // standing on cells nobody can walk through.
  const cars = richmond.objects.filter((o) => o.sprite.startsWith("vehicle-"));
  expect(cars.length).toBeGreaterThan(20);
  for (const car of cars) {
    expect(richmond.solid.has(`${car.pos.x},${car.pos.y}`)).toBe(true);
    expect(car.sprite).not.toMatch(/tourer|1935|1948/);
  }
  expect(new Set(cars.map((c) => c.sprite.at(-1)))).toEqual(
    new Set(["e", "w", "n", "s"]),
  );
  expect(
    plan("Richmond 1790").objects.some((o) => o.sprite.startsWith("vehicle-")),
  ).toBe(false);
  expect(richmond.objects.some((o) => o.sprite.includes("traffic-signal-2"))).toBe(true);

  // Between the wars: trams on the arterials, concrete side streets, the
  // railway through town with its station, and the first signals.
  const interwar = plan("Richmond 1935");
  const lanes35 = [...interwar.lanes!.values()];
  expect(lanes35.some((l) => l.tram)).toBe(true);
  expect(new Set(interwar.streetSurfaces!.values())).toContain("concrete");
  expect([...interwar.pavement!.values()]).toContain("rail");
  expect(interwar.places.some((p) => p.name === "Railway station")).toBe(true);
  expect([...interwar.pavement!.values()]).toContain("platform");
  expect(interwar.objects.some((o) => o.sprite.includes("traffic-signal-0"))).toBe(true);
});

it.runIf(!!process.env.FULL)("keeps urban geometry deterministic", () => {
  expect(city("same").places).toEqual(city("same").places);
  expect(settlementProfile(setting).pattern).toBe("dense");
});

it.runIf(!!process.env.FULL)("frames modern civic squares without roads, market stalls or a shared fire", () => {
  const r = resolveSetting("Moscow 1975");
  if ("error" in r) throw Error(r.error);
  const s = integratedSetting(r.setting);
  for (const seed of ["modern-square-review", "another-square"]) {
    const p = planSettlement({ id: "city", cx: 0, cy: 0, home: true, center: { x: 0, y: 0 },
      profile: { ...settlementProfile(s), radius: 90 } }, packForSetting(s), seed, flat, []);
    const square = p.plots.find((p) => p.id.startsWith("city-square-"))!;
    expect(square.w).toBeLessThanOrEqual(21);
    expect(p.objects.some((o) => o.id === "city-hearth")).toBe(false);
    expect(p.objects.filter((o) => inside(square, o.pos.x, o.pos.y)).some((o) =>
      o.kind === "fire" || o.prop === "marketCounter")).toBe(false);
    expect(p.places.some((p) => p.id === "city-civic" && p.sprite.startsWith("modern-civic-hall"))).toBe(true);
    const road = new Set<string>();
    for (const r of p.roads.filter((r) => /-(street-\d|avenue-)/.test(r.id)))
      roadCells(r, (x, y) => road.add(`${x},${y}`));
    const queue = [road.values().next().value!];
    road.delete(queue[0]);
    for (let i = 0; i < queue.length; i++) {
      const [x, y] = queue[i].split(",").map(Number);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = `${x + dx},${y + dy}`;
        if (road.delete(k)) queue.push(k);
      }
    }
    expect(road.size, "laid streets remain connected after terrain clipping").toBe(0);
    for (const park of p.plots.filter((p) => p.id.startsWith("city-park-"))) {
      expect(p.solid.has(`${park.access.x},${park.access.y}`)).toBe(false);
      expect(p.places.some((b) => b.x < park.x + park.w && b.x + b.w > park.x &&
        b.y < park.y + park.h && b.y + b.h > park.y)).toBe(false);
    }
    for (const enclosure of p.enclosures.filter((e) => e.parts?.some((part) => part.frame.includes("works-fence"))))
      expect(p.solid.has(`${enclosure.gate.x},${enclosure.gate.y}`)).toBe(false);
    for (const b of p.places.filter((b) => b.landUse === "industrial"))
      expect(route(p.spawn, b.entrance, (q) => p.solid.has(`${q.x},${q.y}`) ||
        Math.abs(q.x) > 160 || Math.abs(q.y) > 160 ? Infinity : 1).status, b.id).toBe("found");
    if (p.places.some((b) => b.landUse === "industrial")) expect(p.loadingBays!.size).toBeGreaterThan(0);
    for (const k of p.loadingBays?.keys() ?? []) expect(p.solid.has(k), `loading access ${k}`).toBe(false);
    for (const b of p.places) {
      const since = modernBuildingSince(b.sprite);
      if (since && b.structure) expect(b.structure.built).toBeGreaterThanOrEqual(since);
    }
    for (let y = square.y; y < square.y + square.h; y++)
      for (let x = square.x; x < square.x + square.w; x++) expect(p.lanes!.has(`${x},${y}`)).toBe(false);
    expect(p.objects.filter((o) => o.id.startsWith("city-square-bench-") && o.sprite.startsWith("study-propb-street-bench-"))).toHaveLength(4);
    for (const o of p.objects.filter((o) => o.id.includes("-quarter-well"))) {
      expect(o.sprite).toBe("study-propb-street-fountain-0");
      expect(p.pavement!.get(`${o.pos.x},${o.pos.y}`)).toBe("footway");
    }
    expect(p.junctions!.some((j) => j.approaches.some((a) => a.crossing))).toBe(true);
    for (const j of p.junctions!)
      for (const a of j.approaches.filter((a) => a.crossing))
        for (const landing of a.landings) {
          const k = `${landing.x},${landing.y}`;
          expect(p.solid.has(k), k).toBe(false);
          expect(["footway", "square"]).toContain(p.pavement!.get(k));
        }
    const hall = p.places.find((p) => p.id === "city-civic")!;
    expect(route(p.spawn, hall.entrance, (q) =>
      p.solid.has(`${q.x},${q.y}`) || Math.abs(q.x) > 150 || Math.abs(q.y) > 150 ? Infinity : 1).status).toBe("found");
  }
});
it("selects civic institutions by local date, with an explicitly unresearched fallback", () => {
  expect(civicProfile(setting).label).toBe("Civic basilica");
  expect(civicProfile({ ...setting, year: 1500, lon: 0, lat: 52 }).label).toBe(
    "Market hall",
  );
  expect(civicProfile({ ...setting, year: -500 }).evidence.status).toBe(
    "fictional",
  );
  expect(
    civicProfile({ ...setting, culture: "east-asian", lon: 120, lat: 32 })
      .label,
  ).toBe("Magistrate's yamen");
});

it("houses the covered bazaar in a local range when the town has no arcade frame", () => {
  const r = resolveSetting("Damascus 1500");
  if ("error" in r) throw Error(r.error);
  const s = integratedSetting(r.setting), pack = packForSetting(s);
  const plan = planSettlement({id:"city",cx:0,cy:0,home:true,center:{x:0,y:0},profile:{...settlementProfile(s),radius:74}}, pack,"bazaar",flat,[]);
  const bazaar = plan.places.find(p => p.claim === "civic-bazaar");
  expect(bazaar?.access).toBe("public");
  expect(pack.buildings).toContain(bazaar!.sprite.replace(/-(north|east|west)$/, ""));
  expect(plan.solid.has(`${bazaar!.entrance.x},${bazaar!.entrance.y}`)).toBe(false);
});

it("assigns coherent, deterministic materials to civic squares and street lanes", () => {
  const p = city("surface-mix");
  expect(p.streetSurfaces).toEqual(city("surface-mix").streetSurfaces);
  expect(new Set(p.streetSurfaces!.values()).size).toBeGreaterThan(1);
  for (const plot of p.plots.filter((v) => v.id.includes("-square-"))) {
    const materials = new Set<string>();
    for (let y = plot.y; y < plot.y + plot.h; y++)
      for (let x = plot.x; x < plot.x + plot.w; x++)
        if (p.pavement?.get(`${x},${y}`) === "square")
          materials.add(p.streetSurfaces!.get(`${x},${y}`)!);
    expect(materials.size).toBe(1);
    expect(materials.has("earth")).toBe(false);
  }
});

it("mixes twentieth-century street looks by place and date", () => {
  const share = (m: Record<string, number>, ...looks: string[]) => looks.reduce((t, l) => t + (m[l] ?? 0), 0);
  const santaCruz = streetMix({ lon: -122.03, lat: 36.97, year: 1985 }, "commercial");
  expect(share(santaCruz, "brick", "strip", "bank", "office", "mission")).toBeGreaterThan(0.45);
  expect(share(santaCruz, "strip-mx", "brick-mx", "moderno")).toBeGreaterThan(0.1);
  expect(share(santaCruz, "strip-asia", "brick-cn")).toBeGreaterThan(0.005);
  expect(streetMix({ lon: -122.03, lat: 36.97, year: 1965 }, "commercial")["strip-asia"]).toBeUndefined();
  expect(Object.keys(streetMix({ lon: 139.7, lat: 35.7, year: 1985 }, "commercial"))).toEqual(["zakkyo", "bubble"]);
  expect(Object.keys(streetMix({ lon: 139.7, lat: 35.7, year: 1970 }, "commercial"))).toEqual(["zakkyo"]);
  expect(streetMix({ lon: 37.62, lat: 55.75, year: 1955 }, "commercial").vysotka).toBeGreaterThan(0);
  expect(streetMix({ lon: 37.62, lat: 55.75, year: 1948 }, "commercial").vysotka).toBeUndefined();
  expect(Object.keys(streetMix({ lon: 31.2, lat: 30, year: 1975 }, "commercial"))).toEqual(["cairo"]);
  const paris = streetMix({ lon: 2.35, lat: 48.86, year: 1975 }, "commercial");
  expect(share(paris, ...Object.keys(paris))).toBeLessThan(0.1);
  for (const m of [santaCruz, streetMix({ lon: 18.4, lat: -33.9, year: 1960 }, "commercial")])
    expect(share(m, ...Object.keys(m))).toBeLessThanOrEqual(1.0001);
  // Houses in gardens follow the same map: who built what, and when they stopped.
  const chicago = (year: number) => streetMix({ lon: -87.65, lat: 41.88, year }, "suburb");
  expect(Object.keys(chicago(1890)).sort()).toEqual(["villa", "villa-board", "villa-stucco"]);
  expect(chicago(1925).bungalow).toBeGreaterThan(chicago(1925)["villa-board"]!);
  expect(chicago(1960).ranch).toBeGreaterThan(chicago(1960).bungalow!);
  expect(streetMix({ lon: -0.12, lat: 51.5, year: 1935 }, "suburb").suburban).toBeGreaterThan(0.5);
  expect(streetMix({ lon: 11.58, lat: 48.14, year: 1975 }, "suburb").rendered).toBeGreaterThan(0.5);
  expect(streetMix({ lon: 139.7, lat: 35.7, year: 1985 }, "suburb")).toEqual({});
  // A Victorian centre: chambers and stores downtown, the parade on the shop streets.
  const london = (year: number, use: "downtown" | "commercial") => streetMix({ lon: -0.12, lat: 51.5, year }, use);
  expect(share(london(1890, "downtown"), "chambers", "emporium")).toBeGreaterThan(0.4);
  expect(london(1890, "commercial").highstreet).toBeGreaterThan(0.5);
  expect(london(1890, "commercial").precinct).toBeUndefined();
  expect(london(1850, "commercial").highstreet).toBeUndefined();
  expect(streetMix({ lon: 72.83, lat: 18.93, year: 1900 }, "downtown").chambers).toBeGreaterThan(0.1);
  // Rows of the South China Sea, in the fronts of their date.
  const singapore = (year: number) => streetMix({ lon: 103.85, lat: 1.29, year }, "rowhouse");
  expect(singapore(1925)["shophouse-late"]).toBeGreaterThan(singapore(1925).shophouse!);
  expect(singapore(1955)["shophouse-deco"]).toBeGreaterThan(singapore(1955).shophouse!);
  expect(streetMix({ lon: 121.47, lat: 31.23, year: 1930 }, "rowhouse").lilong).toBeGreaterThan(0.5);
  // South Asian streets of the railway age, by region, until concrete replaced them.
  const street = (lon: number, lat: number, year: number) => {
    const mix = streetMix({ lon, lat, year }, "tenement");
    return Object.entries(mix).sort((a, b) => b[1] - a[1])[0]?.[0];
  };
  expect(street(74.85, 12.9, 1921)).toBe("canara");
  expect(street(72.84, 18.95, 1910)).toBe("chawl");
  expect(street(74.34, 31.55, 1910)).toBe("bazaar");
  expect(street(88.36, 22.57, 1900)).toBe("calcutta");
  expect(street(78.12, 9.93, 1900)).toBe("thinnai");
  expect(street(77.23, 28.65, 1975)).toBe("delhi");
});

it("gives open lots a use from the place, inside the lot and drawn", () => {
  const places = [
    { culture: "european", climate: "temperate", architecture: "timber", settlement: "city", year: 1780 },
    { culture: "south-asian", climate: "tropical", architecture: "courtyard", settlement: "village", year: -400 },
    { culture: "east-southern-african", climate: "mediterranean", architecture: "mudbrick", settlement: "village", year: 1186 },
    { culture: "east-asian", climate: "temperate", architecture: "courtyard", settlement: "village", year: 1268 },
  ] as const;
  const frames = propFrames.frames as Record<string, unknown>;
  const uses = new Set<string>();
  for (const s of places)
    for (let i = 0; i < 40; i++) {
      const [w, h] = [4 + (i % 9), 4 + ((i * 5) % 8)];
      const lot = planLot(s, w, h, `${s.culture}-${i}`);
      expect(planLot(s, w, h, `${s.culture}-${i}`)).toEqual(lot);
      uses.add(lot.use);
      for (const item of lot.items) {
        expect(item.x >= 0 && item.x < w && item.y >= 0 && item.y < h, `${item.prop} in ${w}x${h}`).toBe(true);
        expect(frames[propDefs[item.prop]?.sprite ?? ""], item.prop).toBeDefined();
      }
    }
  expect(uses.size).toBeGreaterThanOrEqual(6);
  // Dung for fuel where wood is scarce, not in a European town.
  const fuel = (s: (typeof places)[number]) =>
    Array.from({ length: 60 }, (_, i) => planLot(s, 9, 7, `f${i}`)).filter((l) => l.use === "fuel").flatMap((l) => l.items.map((t) => t.prop));
  expect(fuel(places[1])).toContain("lotDungStack");
  expect(fuel(places[0])).not.toContain("lotDungStack");
});

it("keeps formal houses and external-worksite trades from being labelled home workshops", () => {
  const katowice = resolveSetting("Katowice, 1738");
  if ("error" in katowice) throw Error(katowice.error);
  for (const s of [katowice.setting, { ...katowice.setting, settlement: "village" as const }]) {
    const p = planSettlement(
      { id: "k", cx: 0, cy: 0, center: { x: 0, y: 0 }, home: true, profile: settlementProfile(s) },
      packForSetting(s),
      `workshop-fit-${s.settlement}`,
      flat,
      [],
    );
    for (const place of p.places) {
      if (place.name.endsWith("'s workshop")) {
        expect(buildingScale(place.sprite), place.name).not.toBe("large");
        expect(buildingWealthTier(place.sprite), place.name).not.toBe(2);
        expect(buildingWealthTier(place.sprite), place.name).not.toBe(1);
        expect(place.name).not.toMatch(/Brickmaker|Watchman|Apprentice/i);
      }
      if (buildingScale(place.sprite) === "large" || buildingWealthTier(place.sprite) === 2) {
        const owner = p.actors.find((a) => a.id === place.owner);
        expect(owner?.origin?.livelihood).not.toBe("brickmaker");
      }
    }
  }
});

it("selects era- and region-specific industrial complexes from 1845 freight sheds to 2020 solar tech campuses", () => {
  const expectedFrames = [
    "modern-ind-freight-small-0", "modern-ind-freight-medium-0",
    "modern-ind-grain-medium-0", "modern-ind-grain-large-0",
    "modern-ind-auto-medium-0", "modern-ind-auto-large-0",
    "modern-ind-logistics-small-0", "modern-ind-logistics-large-0",
    "modern-ind-tech-medium-0", "modern-ind-tech-large-0",
  ];
  for (const frame of expectedFrames) {
    expect(buildingModels[frame], frame).toBeDefined();
    expect(modernBuildingSince(frame), frame).toBeDefined();
  }
  const chicago = (year: number) => {
    const r = resolveSetting(`Chicago ${year}`);
    if ("error" in r) throw Error(r.error);
    return modernBuildings(integratedSetting(r.setting), "industrial");
  };
  expect(chicago(1885)).toContain("modern-ind-freight-medium-0");
  expect(chicago(1885)).not.toContain("modern-ind-auto-large-0");
  expect(chicago(1885)).not.toContain("modern-ind-tech-large-0");

  const interwar = chicago(1930);
  expect(interwar.slice(0, 3)).toContain("modern-ind-grain-large-0");
  expect(interwar.slice(0, 3)).toContain("modern-ind-auto-large-0");
  expect(interwar).not.toContain("modern-ind-logistics-large-0");

  const contemporary = chicago(2020);
  expect(contemporary.slice(0, 2)).toEqual(["modern-ind-tech-large-0", "modern-ind-logistics-large-0"]);
  expect(contemporary).toContain("modern-ind-tech-medium-0");
  expect(contemporary).toContain("modern-ind-logistics-small-0");

  expect(factoryFor("Hyperscale Data & Fab Campus", 2020, 1).label).toBe("Clean-room and server hall");
  expect(factoryFor("Logistics & Fulfillment Center", 2020, 1).styles?.machine).toBe("terminal");
  expect(factoryFor("Railway Freight Warehouse", 1880, 1).styles?.machine).toBe("desk-high");
  expect(factoryFor("Automobile Assembly Plant", 1935, 1).label).toBe("Assembly and machine hall");
  expect(factoryFor("Terminal Grain Elevator", 1935, 1).label).toBe("Grain elevator and mill floor");
});

it("selects valid regional park flora and replaces downtown kitchen gardens after 1920", () => {
  const frames = natureFrames.frames as Record<string, unknown>;
  const check = (query: string, accent: string) => {
    const r = resolveSetting(query);
    if ("error" in r) throw Error(r.error);
    const flora = parkTrees(r.setting);
    expect(flora, query).toBeDefined();
    expect(flora!.accent, query).toBe(accent);
    for (const s of [...flora!.shade, ...(flora!.accent ? [flora!.accent] : [])])
      expect(frames[s], `${query}: ${s}`).toBeDefined();
  };
  check("Buenos Aires 1955", "nature-jacaranda");
  check("Pretoria 1950", "nature-jacaranda");
  check("Nairobi 1955", "nature-flamboyant");
  check("Havana 1955", "nature-flamboyant");
  check("Seoul 1955", "nature-cherry");
  check("Chicago 1935", "nature-cherry");

  const home1955 = { culture: "european", climate: "temperate", architecture: "courtyard", settlement: "city", year: 1955 } as const;
  const uses1955 = new Set(Array.from({ length: 40 }, (_, i) => planLot(home1955, 8, 6, `h-${i}`, "homes").use));
  expect(uses1955.has("garden")).toBe(false);
  expect(uses1955.has("square")).toBe(true);
  const uses1890 = new Set(Array.from({ length: 40 }, (_, i) => planLot({ ...home1955, year: 1890 }, 8, 6, `h-${i}`, "homes").use));
  expect(uses1890.has("garden")).toBe(true);
});

it("gives trams and trains only to the cities that had them, from the year they did", () => {
  const at = (query: string) => {
    const r = resolveSetting(query);
    if ("error" in r) throw Error(r.error);
    return r.setting;
  };
  for (const q of ["Mangaluru 1921", "Hyderabad 1921", "Lagos 1920", "Venice 1920", "Shanghai 1900", "Bombay 1970"])
    expect(tramways(at(q)), q).toBe(false);
  for (const q of ["Houston 1900", "Manaus 1905", "Leipzig 1900"]) expect(tramways(at(q)), q).toBe(true);
  for (const q of ["Mangaluru 1900", "Kathmandu 1950", "Kabul 1930", "Lhasa 1990", "Reykjavik 1920", "London 1829"])
    expect(onRailway(at(q)), q).toBe(false);
  for (const q of ["Mangaluru 1921", "Bombay 1860", "Medina 1912", "Lhasa 2015", "Lyon 1900"]) expect(onRailway(at(q)), q).toBe(true);
  expect(onRailway(at("Medina 1950"))).toBe(false);
});

it("selects era-and-region streetcars with baked sprites and runs trams on E-W and N-S corridors", () => {
  const frames = trainFrames.frames as Record<string, unknown>;
  const check = (query: string, first: string, electric: boolean) => {
    const r = resolveSetting(query);
    if ("error" in r) throw Error(r.error);
    expect(tramways(r.setting), query).toBe(true);
    const style = tramStyle(r.setting);
    expect(style.fleet[0], query).toBe(first);
    expect(style.electric, query).toBe(electric);
    for (const k of style.fleet) {
      for (const f of [0, 1, 2, 3]) expect(frames[`train-tram-${k}-${f}`], `${query}:${k}`).toBeDefined();
      expect(frames[`train-tram-${k}-glow`], `${query}:${k}`).toBeDefined();
      expect(frames[`train-tram-${k}-top-s`], `${query}:${k}`).toBeDefined();
      expect(frames[`train-tram-${k}-top-n`], `${query}:${k}`).toBeDefined();
    }
  };
  check("Paris 1888", "horse-cream", false);
  check("Bombay 1890", "horse-cream", false);
  check("Bombay 1921", "double-crimson", true);
  check("Karachi 1921", "vintage-green", false);
  check("Buenos Aires 1955", "vintage-crimson", true);
  check("London 1935", "double-crimson", true);
  check("Hong Kong 1965", "double-green", true);
  check("Chicago 1945", "pcc-burgundy", true);
  check("Melbourne 1955", "vintage-green", true);
  check("Vienna 2005", "lrv-silver", true);

  const ba = resolveSetting("Buenos Aires 1955");
  if ("error" in ba) throw Error(ba.error);
  const s = integratedSetting(ba.setting);
  const p = planSettlement(
    {
      id: "ba-tram",
      cx: 0,
      cy: 0,
      home: true,
      center: { x: 0, y: 0 },
      profile: settlementProfile(s),
    },
    packForSetting(s),
    "tram-test",
    flat,
    [],
  );
  const sim = new TramSim(p.lanes!, s);
  expect(sim.corridors.some((c) => c.axis === "x")).toBe(true);
  expect(sim.corridors.some((c) => c.axis === "y")).toBe(true);
  expect(sim.cars.length).toBeGreaterThanOrEqual(4);
  expect(p.objects.some((o) => o.name === "Tram stop")).toBe(true);

  const car = sim.cars[0];
  const before = car.along;
  for (let i = 0; i < 5; i++) sim.step(0.1, {});
  expect(Math.abs(car.along - before)).toBeGreaterThan(0.5);
  expect(sim.occupied(Math.floor(car.x), Math.floor(car.y))).toBe(true);

  // An obstacle directly ahead stops the streetcar and triggers a warning bell.
  let warned = false;
  for (let i = 0; i < 20; i++) {
    const ev = sim.step(0.1, { obstacle: () => true });
    if (ev.some((e) => e.kind === "warn")) warned = true;
  }
  expect(warned).toBe(true);
  expect(car.speed).toBe(0);

  // Continuous proximity audio rises when closer to a moving streetcar and drops farther away.
  const sim2 = new TramSim(p.lanes!, s);
  const mover = sim2.cars[0];
  const near = sim2.nearest({ x: Math.round(mover.x + 2), y: Math.round(mover.y) });
  const far = sim2.nearest({ x: Math.round(mover.x + 24), y: Math.round(mover.y) });
  expect(near.tram).toBeGreaterThan(far.tram);
  expect(near.tram).toBeGreaterThan(0.7);

  // Stepping directly in front of a moving streetcar too close to stop triggers a hit event and emergency stop.
  const hitX = Math.floor(mover.corridor.axis === "x" ? mover.along + mover.dir * 3.1 : mover.across);
  const hitY = Math.floor(mover.corridor.axis === "x" ? mover.across : mover.along + mover.dir * 2.1);
  const hitEvents = sim2.step(0.1, { people: [{ id: "player", x: hitX, y: hitY, player: true }] });
  expect(hitEvents.some((e) => e.kind === "hit" && e.player)).toBe(true);
  expect(mover.speed).toBe(0);
});

it("leaves no scraps of ground behind a river walk", () => {
  const river = (x: number, y: number) => ({ ...flat(), water: Math.abs(x * 0.5 - y + 14) * 0.9 - 5 });
  const p = city("slanted-river", 48, river);
  const paved = (k: string) => p.surface.get(k) === "paving", around = (k: string) => { const [x, y] = k.split(",").map(Number); return [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => `${x + dx},${y + dy}`); };
  const walk = [...p.embankment!.keys()].filter(paved);
  expect(walk.length).toBeGreaterThan(40);
  const holes = walk.flatMap(around).filter((k) => !paved(k) && !p.embankment!.has(k) && !p.solid.has(k) && p.pavement!.get(k) === "vacant" && around(k).every((n) => paved(n) || p.embankment!.has(n)));
  expect(holes).toEqual([]);
});
