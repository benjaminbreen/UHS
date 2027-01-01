import type { Pack, Place, Position, WorldModel, WorldObject } from "../../../core/types";
import { random } from "../../../core/random";
import { isRuin } from "../../../core/time/structure";
import { propKit } from "../selection";
import { detailProps, graveAxis, muslimBurialStyle, settlementDetails } from "./index";

export type DetailPlacement = {
  free: (pos: Position, prop: string) => boolean;
  front: (pos: Position, prop: string, doorY: number) => boolean;
  stamp: (object: WorldObject, prop: string) => void;
  add: (object: WorldObject) => void;
  reserve: (cells: Position[]) => void;
};
const gap = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

function frontSpots(b: Place, seed: string, margin = 0): Position[] {
  const { x, y } = b.entrance;
  if (y !== b.y + b.h || b.w < 4) return [];
  const side = random(seed, "front-side", b.id) < 0.5 ? -1 : 1;
  const spots: Position[] = [];
  for (const row of [y, y + 1])
    for (const n of [2, 3, 4]) for (const dx of [n * side, -n * side])
      if (x + dx >= b.x + margin && x + dx < b.x + b.w - margin) spots.push({ x: x + dx, y: row, space: "outside" });
  return spots;
}

function edgeSpots(b: Place): Position[] {
  const spots: Position[] = [];
  for (let away = 2; away <= 5; away++) {
    for (const x of [b.x - away, b.x + b.w + away])
      for (const y of [b.y + b.h - 1, b.y + b.h + 1, b.y + Math.floor(b.h / 2)])
        spots.push({ x, y, space: "outside" });
    for (const x of [b.x + 1, b.x + b.w - 2])
      spots.push({ x, y: b.y + b.h + away, space: "outside" });
  }
  return spots;
}

export function placeSettlementDetails(world: WorldModel, seed: string, placement: DetailPlacement) {
  const buildings = world.places.filter(b => !isRuin(b) && b.w >= 2 && b.h >= 2);
  const settlements = world.settlements.length ? world.settlements : [{ id: "local", name: world.pack.name, ...world.spawn, size: 50 }];
  const groups = new Map<string, Place[]>();
  for (const b of buildings) {
    const town = settlements.reduce((a, v) => gap(b, a) <= gap(b, v) ? a : v);
    const list = groups.get(town.id) ?? []; list.push(b); groups.set(town.id, list);
  }
  const ids = new Set(world.initialObjects.map(o => o.id));
  for (const [townId, houses] of groups) {
    const town = settlements.find(t => t.id === townId)!;
    const pack: Pack = world.geography?.packAt(town.x, town.y) ?? world.pack;
    // The world pins placement; local geography supplies the dated culture.
    if (!pack.setting) continue;
    const rules = settlementDetails(pack);
    const displays = new Set<string>();
    for (const rule of rules) {
      const prefix = `${townId}-detail-${rule.id}-`;
      const existing = world.initialObjects.filter(o => o.id.startsWith(prefix));
      const target = Math.min(rule.limit, Math.max(1, Math.ceil(houses.length / rule.perBuildings)));
      const choices = houses.filter(b => !rule.trade || rule.trade.test(b.name) && !ids.has(`${b.id}-front-0`) &&
        (b.shopKind ? ["cloth", "general", "apothecary", "grocery"].includes(b.shopKind) : !/workshop/i.test(b.name)))
        .sort((a, b) => random(seed, rule.id, a.id) - random(seed, rule.id, b.id) || a.id.localeCompare(b.id));
      for (const b of choices) {
        if (existing.length >= target) break;
        const id = `${prefix}${b.id}`;
        if (ids.has(id)) continue;
        const stock = b.shopKind === "cloth" ? 1 : b.shopKind === "apothecary" ? 0 : b.shopKind === "grocery" ? 2 : undefined;
        if (rule.trade && stock !== undefined && !rule.variants.includes(stock)) continue;
        const anchor = rule.trade || rule.roadside ? b.entrance : world.propSlots?.(b.id)?.yard[0] ?? b.entrance;
        const spots = edgeSpots(b).sort((a,c)=>gap(a,anchor)-gap(c,anchor));
        const close = rule.trade && frontSpots(b, seed, 1).find(p => placement.front(p, rule.prop, b.entrance.y) &&
          existing.every(o => gap(o.pos, p) >= rule.spacing));
        if (rule.trade && b.shopKind && !close) continue;
        const pos = close ?? spots.find(p => placement.free(p, rule.prop) &&
          (!rule.roadside || [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) =>
            !!world.topography?.(p.x + dx, p.y + dy)?.pathArt?.length ||
            ["footway","lane","square"].includes(world.topography?.(p.x + dx,p.y + dy)?.pavement ?? "") ||
            (!world.topography && ["dirt","paving","bridge"].includes(world.terrain(p.x+dx,p.y+dy))))) &&
          existing.every(o => gap(o.pos, p) >= rule.spacing));
        if (!pos) continue;
        const variant = rule.trade && stock !== undefined ? stock :
          rule.variants[Math.floor(random(seed, "street-detail-form", id) * rule.variants.length)];
        const def = detailProps[rule.prop];
        const object: WorldObject = {
          id, name: rule.name, description: rule.description, prop: rule.prop,
          kind: def.drink ? "well" : "monument", pos, inventory: {},
          sprite: `study-propb-${def.family}-${variant}`,
        };
        placement.add(object); existing.push(object); ids.add(id);
      }
      if (rule.trade) for (const o of existing) displays.add(o.id.slice(prefix.length));
    }
    const s = pack.setting;
    if (s.settlement === "camp" || s.settlement === "farm") continue;
    if (world.generatorVersion === 3) {
      const { household, yard, work } = propKit(pack).contexts;
      const stock = new Set([...household, ...yard, ...work]);
      for (const b of houses) {
        if (b.claim !== "landscape" || b.institution || displays.has(b.id) || ids.has(`${b.id}-front-0`)) continue;
        const shop = b.shopKind;
        const roll = random(seed, "front-stock", b.id);
        if (shop ? b.owner !== "player" && roll > 0.8 :
          b.access !== "household" || roll > 0.28 || world.propSlots?.(b.id)?.furnished) continue;
        const goods = shop === "cloth" ? ["tradeGoods", "glazed", "jar"] :
          shop === "books" ? ["newspapers", "stool"] :
          shop === "bread" ? ["grainSacks", "basket"] :
          shop === "general" && roll < 0.4 ? ["waterJar", "stencilCrate", "liddedBasket", "sack"] :
          shop === "general" || shop === "grocery" ? ["basket", "crate", "sack"] :
          shop === "tools" || shop === "timber" ? ["choppingBlock", "bucket"] :
          shop === "pots" || shop === "apothecary" ? ["glazed", "jar", "pot"] :
          shop === "drink" || shop === "tea" || shop === "pub" ? ["taru", "barrel", "jug"] :
          !shop ? roll < 0.14 ? ["flowerTub", "stool", "jug"] : ["waterJar", "jar", "basket"] : [];
        const spots = frontSpots(b, seed);
        let first: Position | undefined;
        for (const prop of goods) {
          if (prop !== "tradeGoods" && !stock.has(prop)) continue;
          const pos = spots.find(p => (!first || p.y === first.y && Math.abs(p.x - first.x) === 1) && placement.front(p, prop, b.entrance.y));
          if (!pos) continue;
          const id = `${b.id}-front-${first ? 1 : 0}`;
          const o: WorldObject = { id, name: "", kind: "container", sprite: "", inventory: {}, pos, owner: b.owner };
          placement.stamp(o, prop);
          if (prop === "tradeGoods") {
            o.name = "Folded cloth";
            o.sprite = "study-propb-trade-goods-0";
          }
          placement.add(o);
          if (first) break;
          first = pos;
        }
      }
    }
    const burial = muslimBurialStyle(s);
    const prefix = `${townId}-burial-`;
    if (!burial || world.initialObjects.some(o => o.id.startsWith(prefix))) continue;
    const axis = graveAxis(s);
    const outskirts = [...houses].sort((a, b) => gap(b, town) - gap(a, town) || a.id.localeCompare(b.id));
    let found = false;
    for (const b of outskirts) {
      if (found) break;
      for (const at of edgeSpots(b)) {
        const cells: Position[] = [];
        for (let y = -2; y <= 3; y++) for (let x = -1; x <= 5; x++) cells.push({ x: at.x + x, y: at.y + y, space: "outside" });
        if (!cells.every(p => ["grass", "dry", "sand", "dirt"].includes(world.terrain(p.x, p.y)) && placement.free(p, "burialStone"))) continue;
        const graves = [[0, 0], [3, 0], [0, 3], [3, 3]];
        graves.forEach(([dx, dy], i) => {
          const variant = (burial === "ottoman" && i === 0 ? 4 : i % 2 ? 2 : 0) + axis;
          placement.add({
            id: `${prefix}${i}`, name: "Small neighborhood burial ground",
            description: "One of four aligned graves in a small burial plot. Plain head and foot stones predominate; carved headgear is reserved for one Ottoman example. The grave axis approximates the local qibla on the tile grid.",
            prop: "burialStone", kind: "monument", inventory: {},
            pos: { x: at.x + dx, y: at.y + dy, space: "outside" },
            sprite: `study-propb-burial-stone-${variant}`,
          });
        });
        placement.reserve(cells); found = true; break;
      }
    }
  }
}
