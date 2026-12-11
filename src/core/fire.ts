import { propDefs, type PropDef } from "../content/props/catalog";
import type { InteriorLayout } from "../world/interior";
import { isElectricLamp } from "./room-props";
import type { Actor, Fire, WorldObject } from "./types";

export type BurnKind = NonNullable<PropDef["burns"]>;

export const BURN_PROPS: Record<BurnKind, { seconds: number; spread: number; brand?: boolean }> = {
  paper: { seconds: 90, spread: 0.045, brand: true },
  leaf: { seconds: 120, spread: 0.03 },
  thatch: { seconds: 180, spread: 0.055, brand: true },
  cloth: { seconds: 210, spread: 0.035, brand: true },
  oil: { seconds: 240, spread: 0.07 },
  wood: { seconds: 420, spread: 0.022, brand: true },
};

const BREAKABLE_BURN: Partial<Record<NonNullable<PropDef["breakable"]>, BurnKind>> = {
  wood: "wood",
  fiber: "thatch",
  paper: "paper",
};

export function propBurnKind(propId: string | undefined): BurnKind | undefined {
  if (!propId) return undefined;
  const def = propDefs[propId];
  if (!def || def.fire || def.drink || def.muck) return undefined;
  if (def.burns) return def.burns;
  if (def.breakable) return BREAKABLE_BURN[def.breakable];
  return undefined;
}

/** True when a world object carries an open flame hot enough to light a stick or prop. */
export function isFlameSource(o: WorldObject, clock: number): boolean {
  if (o.broken || o.depleted || o.submerged) return false;
  if (o.lit !== undefined && o.lit > clock) return true;
  const def = propDefs[o.prop ?? ""];
  if (o.kind === "fire") {
    if (def?.act?.room === "fire") return !!o.open;
    return true;
  }
  return !!def?.act && def.act.room === "light" && !!o.open && o.prop !== "room-fan";
}

export function fireSpace(f: Fire): string {
  return f.space ?? "outside";
}

/** Downwind fire spread multiplier from wind direction (radians) and strength (0..1). */
export function windSpreadBias(dx: number, dy: number, wind?: { angle: number; strength: number }): number {
  if (!wind || wind.strength <= 0.05) return 1;
  const len = Math.hypot(dx, dy) || 1;
  const dot = (Math.cos(wind.angle) * dx + Math.sin(wind.angle) * dy) / len;
  return Math.max(0.35, 1 + dot * wind.strength * 1.4);
}

/** Whether an actor is carrying a live flame or lit lamp right now. */
export function carriedLightOf(
  actor: Pick<Actor, "held" | "heldItem" | "dead">,
  objects: WorldObject[],
  clock: number,
): { kind: "torch" | "lamp"; radius: number; tone: [number, number, number] } | undefined {
  if (actor.dead) return undefined;
  if (actor.heldItem === "torch") return { kind: "torch", radius: 96, tone: [255, 198, 134] };
  if (!actor.held) return undefined;
  const held = objects.find((o) => o.id === actor.held);
  if (!held || held.broken) return undefined;
  if (held.lit !== undefined && held.lit > clock) return { kind: "torch", radius: 88, tone: [255, 194, 128] };
  const def = propDefs[held.prop ?? ""];
  if (def?.act?.room === "light" && held.open) return { kind: "lamp", radius: 64, tone: [255, 206, 146] };
  if (held.sprite.startsWith("made:palace:") && /(candle|lamp|torchere|lantern)/.test(held.sprite))
    return { kind: "lamp", radius: 56, tone: [255, 202, 138] };
  return undefined;
}

/** True when an object is a lit flame-based light (candle stand, oil lamp,
 * paper lantern, brazier, palace candlestick) that can spill fire if knocked
 * over. Modern electric lamps return false. */
export function isOpenFlameLight(
  o: WorldObject,
  room: InteriorLayout | undefined,
  year: number,
  clock: number,
): boolean {
  if (o.carriedBy || o.broken || o.tipped || o.submerged) return false;
  if (o.lit !== undefined && o.lit > clock) return true;
  if (o.prop === "room-lamp") return !!o.open && !isElectricLamp(o, room, year);
  if (o.prop === "room-lantern" || o.prop === "room-tapers" || o.prop === "room-brazier") return !!o.open;
  if (o.sprite.startsWith("made:palace:") && /(candle|lamp|torchere|lantern)/.test(o.sprite)) return true;
  return false;
}

export function flameFuelWord(o: WorldObject): string {
  if (o.prop === "room-brazier") return "coals";
  if (o.prop === "room-tapers" || o.sprite.includes("candle")) return "tallow and flame";
  if (o.prop === "room-lantern" || o.sprite.includes("lantern")) return "burning paper and oil";
  return "lamp oil";
}
