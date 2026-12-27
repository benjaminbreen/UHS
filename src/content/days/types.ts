import type { CharacterScope, QualifiedContent, Rank } from "../characters/context-types";
import type { Evidence } from "../history/types";
import type { StanceTag } from "../outlook/types";
import type { StationActivity } from "../../core/itinerary";
import type { SocialRelation, Stats } from "../../core/types";
import type { PersonalBelief } from "../beliefs";

/** Why a person does this today. Every trigger on an occasion must hold. */
export type Trigger =
  /** The day an event in the household's history falls on, years later. */
  | { type: "anniversary"; kind: "wed" | "died" | "born-self"; as?: readonly string[] }
  | { type: "observance"; levels: readonly PersonalBelief["observance"][] }
  /** A power in their tradition whose domain matches their work. */
  | { type: "craft-power" }
  | { type: "patron" }
  | { type: "trait"; key: keyof Stats; above?: number; below?: number }
  | { type: "tag"; any: readonly StanceTag[] }
  | { type: "kin"; kind: SocialRelation["kind"]; minAge?: number; maxAge?: number }
  | { type: "seek-match" }
  /** Something going on right now in their own house, or in the house of kin who live elsewhere. */
  | { type: "household"; is: "mourning" | "burying" | "sick" | "old" | "short" | "sentenced"; of: "own" | "kin" }
  | { type: "fortune"; above?: number; below?: number }
  | { type: "rank"; any: readonly Rank[] }
  | { type: "season"; any: readonly string[] }
  | { type: "work"; match: RegExp }
  /** A seeded roll against this chance, per person per day. */
  | { type: "chance"; p: number }
  /** Day of a repeating count of game days: a market day, a rest day. */
  | { type: "cycle"; every: number; on: number }
  /** Day of the solar year, 1-366, northern reckoning. */
  | { type: "date"; dayOfYear: number }
  | { type: "sex"; is: "female" | "male" }
  | { type: "adult" };

/** Where the station goes, resolved against the settlement plan. */
export type PlaceWant =
  | "home"
  | "hearth"
  | "well"
  | "sanctuary"
  | "market"
  | "gathering"
  | "wild"
  | "edge"
  /** Frozen water near the settlement that bears; nowhere in a mild winter. */
  | "ice"
  | "work"
  /** The burial ground or the churchyard; the sanctuary where there is neither. */
  | "graves"
  /** Somebody else's door, a real walk away. */
  | "door"
  | { kin: SocialRelation["kind"] }
  /** The door of whoever the occasion concerns. */
  | { subject: true }
  | { venue: string }
  | { worship: string };

/**
 * Something a person might do on a particular day that is not their work
 * cycle, and why. The picker fills `{partner}`, `{child}`, `{parent}`,
 * `{patron}`, `{craftPower}`, `{paramount}`, `{nth}`, `{years}`, `{dead}`, `{sick}`, `{good}`, `{sentence}` and
 * `{place}` from the person's own household, tradition and settlement.
 */
export type Occasion = QualifiedContent & {
  scope: CharacterScope;
  evidence: Evidence["status"];
  when: readonly Trigger[];
  weight: number;
  /** A stand-in for whatever is unrecorded; discounted where named ones apply. */
  fallback?: boolean;
  part: "morning" | "midday" | "evening";
  place: PlaceWant;
  worship?: string;
  activity: StationActivity;
  participate?: { action: "listen" | "meal" | "row"; claim?: string };
  minutes: number;
  carry?: "basket" | "vessel" | "bundle";
  /** Nobody who does this works that day, as on a festival of rest. */
  rest?: true;
  text: string;
  /** Life aims this serves; the current aim weighs it up. */
  serves?: readonly string[];
};

/**
 * A day the whole settlement keeps. Dated on the compressed game calendar by
 * day of the solar year, or by a repeating count of days.
 */
export type Festival = QualifiedContent & {
  facePowders?: readonly string[];
  scope: CharacterScope;
  evidence: Evidence["status"];
  /** Day of the year, 1-366, northern reckoning; or a repeating cycle. */
  date: { dayOfYear: number } | { every: number; on: number };
  /** True where nobody works: the day's stations are replaced by the gathering. */
  rest: boolean;
  place: "sanctuary" | "market" | "gathering" | "hearth" | "edge";
  text: string;
  minutes: number;
};
