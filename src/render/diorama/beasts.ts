import { SkinnedMesh } from "three";
import { Bird, isBird } from "./birds";
import { Quad, type Creature } from "./quads";
import { isSnake, Snake } from "./snakes";

/** The model for a species: `art` names its form and coat, as the scene's own art does. */
export function creature(species: string, art: string, seed: number): Creature {
  const who = isBird(species) ? new Bird(species, art, seed) : isSnake(species) ? new Snake(species, art, seed) : new Quad(species, art, seed);
  // A species shares its geometry, each animal has its own bone texture.
  who.group.addEventListener("removed", () => who.group.traverse((m) => { if (m instanceof SkinnedMesh) m.skeleton.dispose(); }));
  return who;
}
export type { Creature, Doing } from "./quads";
