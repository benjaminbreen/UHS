import { goodsOf } from "../content/economy/goods";
import { wares } from "../content/economy/wares";
import { matchesCharacterScope } from "../content/characters/resolve";
import { livelihoodOf } from "../world/v3/routines";
import { isStallholder, isWayfarer } from "../world/v3/wayfarers";
import { BEASTS } from "../content/economy/carrying";
import { random } from "./random";
import type { Actor, Inventory, ItemDef, ItemId, Pack, WorldObject } from "./types";

/** What each kind of good puts on a counter, from the items the game has. */
const SHELF: Record<string, ItemId[]> = {
  bread: ["bread", "grain"],
  grain: ["grain", "seeds", "straw"],
  meat: ["meat", "cooked-meat", "hide"],
  fish: ["fish"],
  milk: ["eggs"],
  cloth: ["wool", "flax", "cotton"],
  pots: [],
  ironwork: ["tool"],
  leather: ["hide", "footwear-shoes", "footwear-boots", "belt-leather"],
  instruments: ["lute"],
  timber: ["wood", "walking-cane"],
  light: [],
  drink: ["bread", "cooked-meat", "water"],
  oil: ["herbs"],
  salt: ["salt"],
  fibre: ["wool", "flax", "cotton"],
  hide: ["hide"],
  apothecary: ["herbal-remedy", "clean-dressing", "herbs"],
};
/** Goods whose makers also sell what they themselves wear. */
const DRESSED: Record<string, RegExp> = {
  cloth: /^(garment|leggings|headwear|mantle|cloak|shoulder)/,
  leather: /^(footwear|belt)/,
};
export const TRADER = /merchant|pedlar|peddler|trader|hawker|chapman|huckster|packman|bobusang|pochteca|caravan/i;

/** `opening` is the morning's stock, which the day's other buyers sell down from. */
export type Shop = { day: number; stock: Inventory; purse: number; opening?: Inventory };

/** Who keeps goods to sell: a craftsperson or shopkeeper at their work, or a
 * travelling merchant on the road. */
function roleMatchesKit(kit: ReturnType<typeof livelihoodOf>, actorRole: string) {
  if (!kit) return false;
  const role = actorRole.toLowerCase();
  const words = (s: string) => s.split(/[^a-z]+/).filter((w) => w.length > 3);
  const labels = [kit.label, ...(kit.labels?.map((l) => l.label) ?? [])].map((s) => s.toLowerCase());
  return labels.some((label) => label === role || label.includes(role) || role.includes(label) || words(label).some((w) => words(role).includes(w)));
}

/** Whether this person's trade is one that sells, wherever they are now. */
export function sellsTrade(pack: Pack, actor: Actor) {
  if (actor.kind !== "human" || actor.dead || (actor.age ?? 30) < 14) return false;
  if (actor.stockroom) return true;
  if (isWayfarer(actor.id)) return isStallholder(actor.id) || TRADER.test(actor.role);
  if (actor.staff) return false;
  const kit = livelihoodOf(pack, actor);
  // Farmers and herders sell at market, not from the field; a porter dressed as a tailor is still a porter.
  if (!goodsOf(kit, pack.setting?.economyRevision).some((g) => g !== "grain" && (g !== "meat" || kit!.id === "butcher"))) return false;
  return roleMatchesKit(kit, actor.role);
}
export function keepsShop(pack: Pack, actor: Actor) {
  if (!sellsTrade(pack, actor)) return false;
  return isWayfarer(actor.id) || (actor.pos.space === actor.work.space &&
    Math.abs(actor.pos.x - actor.work.x) + Math.abs(actor.pos.y - actor.work.y) <= 8);
}

/** The day's stock, the same for the same person on the same day. Someone
 * with no trade to stock from sells what they have about them. A merchant
 * brings mostly what the place `lacks`, and a little of everything else.
 * `counter` is what the shop they keep sells, on top of their own trade. */
export function stockFor(
  pack: Pack,
  seed: string,
  actor: Actor,
  day: number,
  coined: boolean,
  item: (id: ItemId) => ItemDef | undefined,
  lacks: ItemId[] = [],
  counter: string[] = [],
): Shop {
  const roll = (...k: (string | number)[]) => random(seed, "shop", actor.id, day, ...k);
  const kit = actor.staff ? undefined : livelihoodOf(pack, actor);
  const tradeGoods = kit && roleMatchesKit(kit, actor.role) ? goodsOf(kit, pack.setting?.economyRevision) : [];
  const goods = [...new Set([...counter, ...tradeGoods])];
  const ids = new Set<ItemId>(goods.flatMap((g) => SHELF[g] ?? []));
  const setting = pack.setting;
  // An alehouse kept tobacco and pipes for its drinkers.
  const sold = goods.includes("drink") ? [...goods, "tobacco"] : goods;
  for (const w of wares) if (sold.includes(w.good) && setting && matchesCharacterScope(w.scope, setting)) ids.add(w.id);
  const worn = Object.values(actor.worn ?? {}).filter((id): id is ItemId => !!id);
  for (const g of goods) for (const id of worn) if (DRESSED[g]?.test(id)) ids.add(id);
  // Helmets and arrowheads from the smith, until guns made them obsolete.
  if (goods.includes("ironwork") && pack.year < 1650) ids.add("headwear-helmet").add("arrow");
  if (goods.includes("apothecary") || /\b(apothecary|pharmacist|herbalist)\b/i.test(actor.role)) {
    ids.add("herbal-remedy").add("clean-dressing").add("herbs");
    if (pack.year >= 1945) ids.add("antibiotic-course");
    if (pack.year >= 1970) ids.add("rehydration-salts");
  }
  if (isWayfarer(actor.id) && !isStallholder(actor.id)) {
    for (const id of lacks) ids.add(id);
    for (const id of pack.commodities) if (roll("carry", id) < (lacks.length ? 0.25 : 0.6)) ids.add(id);
    for (const id of worn) ids.add(id);
  }
  if (!ids.size) for (const [id, n] of Object.entries(actor.inventory)) if ((n ?? 0) > 0) ids.add(id);
  const stock: Inventory = {};
  for (const id of ids) {
    const def = item(id);
    if (!def || def.value <= 0 || id === "coin") continue;
    const many = (def.edible || def.value <= 2 ? 6 : def.value <= 5 ? 3 : 2) * (lacks.includes(id) ? 2 : 1);
    stock[id] = 1 + Math.floor(roll("n", id) * many);
  }
  const train = actor.wayfarer?.train;
  if (train && BEASTS[train.species] && train.count > 1) {
    stock[`beast-${train.species}`] = 1;
    stock[`hire-${train.species}-${day}`] = Math.min(2, train.count - 1);
  }
  return { day, stock, purse: coined ? 15 + Math.floor(roll("purse") * 40) : 0 };
}

export function outdoorTradeStop(a:Pick<Actor,"dead"|"inventory"|"workVisit"|"workedAt"|"workSeconds"|"workMaterial">,o:WorldObject,action:string,clock:number,find:(id:string)=>WorldObject|undefined) {
  if (a.dead || o.broken) return;
  if (o.marketDisplay && ["market-unpack","market-open","market-close"].includes(action)) {
    const phase=action==="market-open" ? "open" : action==="market-unpack" ? "unpacking" : "packed";
    const packed=o.marketReserve ??= {};
    if (phase==="unpacking" && o.marketDisplay==="packed") {
      for (const item of Object.keys(packed)) {
        const n=Math.min(a.inventory[item]??0,Math.max(0,6-(packed[item]??0)-(o.inventory[item]??0)));
        if(n) {a.inventory[item]!-=n; packed[item]=(packed[item]??0)+n;}
      }
    }
    const from=phase==="packed" ? o.inventory : packed, to=phase==="packed" ? packed : o.inventory;
    if (phase!=="unpacking" || o.marketDisplay!=="unpacking" || clock%180===0) {
      for(const [item,n] of Object.entries(from)) if(n && item!=="coin") {
        const count=phase==="unpacking" ? 1 : n;
        from[item]!-=count; to[item]=(to[item]??0)+count;
      }
    }
    o.marketDisplay=phase;
    const reserve=find(o.id+"-stock");
    if (reserve) reserve.away=phase!=="open";
    return;
  }
  const job=o.workshop, store=job && find(job.store);
  if (!job || !store || store.broken) return;
  const visit=o.id+action+Math.floor(clock/86400), first=a.workVisit!==visit;
  if (action==="yard-work") {
    a.workSeconds=first ? 0 : (a.workSeconds??0)+Math.max(0,Math.min(12,clock-(a.workedAt??clock)));
    a.workedAt=clock;
    if (a.workSeconds>=1800 && (a.workMaterial??0)>0 && (a.inventory[job.input]??0)>0) {
      a.inventory[job.input]!--; a.workMaterial!--;
      o.inventory[job.output]=(o.inventory[job.output]??0)+1;
      a.workSeconds-=1800;
    }
  } else if (first) {
    const move=(from:Inventory,to:Inventory,item:string,limit:number)=>{
      const n=Math.min(from[item]??0,limit);
      if (n>0) { from[item]!-=n; to[item]=(to[item]??0)+n; }
      return n;
    };
    if(action==="yard-deliver") {
      const n=Math.min(8,a.inventory[job.input]??0);
      a.inventory[job.input]=(a.inventory[job.input]??0)-n;
      job.waiting=(job.waiting??0)+n;
    }
    if(action==="yard-unload") {
      a.inventory[job.input]=(a.inventory[job.input]??0)+(job.waiting??0);
      job.waiting=0;
    }
    if(action==="yard-receive") move(a.inventory,store.inventory,job.input,a.inventory[job.input]??0);
    if(action==="yard-draw") a.workMaterial=(a.workMaterial??0)+move(store.inventory,a.inventory,job.input,Math.max(0,4-(a.workMaterial??0)));
    if(action==="yard-lift") move(o.inventory,a.inventory,job.output,4);
    if(action==="yard-store") move(a.inventory,store.inventory,job.output,4);
  }
  a.workVisit=visit;
}
