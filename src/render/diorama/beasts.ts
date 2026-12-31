import { Bird, isBird } from "./birds";
import { Quad, type Creature } from "./quads";
import { isSnake, Snake } from "./snakes";

/** The model for a species: `art` names its form and coat, as the scene's own art does. */
export function creature(species: string, art: string, seed: number): Creature { return isBird(species) ? new Bird(species, art, seed) : isSnake(species) ? new Snake(species, art, seed) : new Quad(species, art, seed); }
export type { Creature, Doing } from "./quads";
