/** Games of two six-sided dice: chō-han, called against the cup, and hazard, thrown against a main. */
export type Pair = [number, number];

export const throwPair = (rand: () => number): Pair => [1 + Math.floor(rand() * 6), 1 + Math.floor(rand() * 6)];

/** Chō is an even total, han an odd one. */
export const choHan = ([a, b]: Pair): "chō" | "han" => ((a + b) % 2 ? "han" : "chō");

export const MAINS = [5, 6, 7, 8, 9] as const;

/**
 * Hazard as Cotton's Compleat Gamester (1674) gives it. On the first throw the caster nicks (wins) on the main,
 * or on 11 to a main of 7, or 12 to a main of 6 or 8; throws out on 2, 3, or any other 11 or 12. Anything else
 * becomes the chance, and the caster throws on until the chance (wins) or the main (loses).
 */
export function hazard(main: number, chance: number | undefined, total: number): "nick" | "out" | "chance" | "again" {
  if (chance !== undefined) return total === chance ? "nick" : total === main ? "out" : "again";
  if (total === main || (total === 11 && main === 7) || (total === 12 && (main === 6 || main === 8))) return "nick";
  if (total <= 3 || total >= 11) return "out";
  return "chance";
}
