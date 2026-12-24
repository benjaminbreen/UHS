import type { CharacterScope } from "../characters/context-types";
import type { Planet } from "../../core/sky/ephemeris";

export type SkyEvidence = "documented" | "inferred" | "hypothesis";
/** A name as its people said it, and what is worth knowing about it. */
export type Named = { name: string; gloss?: string; note?: string };
export type Figure = Named & {
  id: string;
  /** Chains of stars to join, split by ";". The first word is the constellation the Bayer letters or Flamsteed numbers
   * belong to; "Alp.And" borrows from another; "@305,-1" is a point in galactic longitude and latitude. */
  lines: string;
  /** Known from, and until, these years within the tradition. */
  from?: number;
  until?: number;
  /** A shape in the dark lanes of the Milky Way. */
  dark?: true;
  evidence?: SkyEvidence;
};
export type Wanderer = Planet | "sun" | "moon" | "milkyway" | "comet" | "guest";
export type SkyTradition = {
  id: string;
  /** Whose sky, as the switch in the view shows it. */
  label: string;
  scopes: readonly CharacterScope[];
  /** The sky of people who studied it from books, where neighbours had other names. */
  learned?: true;
  evidence: SkyEvidence;
  /** One or two plain sentences on what these people used the stars for and how we know. */
  intro: string;
  figures: readonly Figure[];
  stars: Readonly<Record<string, Named>>;
  wanderers: Partial<Record<Wanderer, Named>>;
};
