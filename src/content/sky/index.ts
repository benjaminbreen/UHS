import type { WorldSetting } from "../geography/types";
import { matchesCharacterScope } from "../characters/resolve";
import { americasPacific, OLDEST } from "./americas-pacific";
import { asiaAfrica } from "./asia-africa";
import { MODERN, oldWorld } from "./old-world";
import type { SkyTradition } from "./types";

export type { Figure, Named, SkyEvidence, SkyTradition, Wanderer } from "./types";
export { MODERN };
// The first match is the most local: a community's own sky before its neighbours', and a people's before its continent's.
export const skyTraditions: readonly SkyTradition[] = [...americasPacific, ...asiaAfrica, ...oldWorld, MODERN, OLDEST];

const SCHOLARS = /astronom|astrolog|scholar|priest|monk|friar|clerk|scribe|physician|doctor|navigator|pilot|captain|professor|student|teacher|philosopher|mathematic|cleric|qadi|imam|rabbi|bishop|mandarin|official/i;
/** Whose stars a person here would know, their own first. The modern sky closes the list for comparison. */
export function traditionsFor(setting: WorldSetting | undefined, role = setting?.role ?? ""): SkyTradition[] {
  if (!setting) return [MODERN];
  const found = skyTraditions.filter((t) => t !== OLDEST && t.scopes.some((s) => matchesCharacterScope(s, setting)));
  const common = found.filter((t) => !t.learned).slice(0, 2), learned = found.filter((t) => t.learned).slice(0, 1);
  const mine = SCHOLARS.test(role) ? [...learned, ...common] : [...common, ...learned];
  return [...new Set([...(mine.length ? mine : [OLDEST]), MODERN])];
}
