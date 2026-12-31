import {
  Amphora,
  Cog,
  Compass,
  Crosshair,
  Fish,
  Grid2x2,
  Hammer,
  Heart,
  Home,
  Leaf,
  Mountain,
  Package,
  Rabbit,
  Sailboat,
  Scissors,
  ScrollText,
  ShoppingBag,
  Soup,
  TreePine,
  Waves,
  Wheat,
  type LucideIcon,
} from "lucide-react";
import { deityIconFor } from "../content/beliefs/deity-icons";
import { glyphForPower } from "../content/beliefs/icons";
import type { PersonalBelief } from "../content/beliefs";
import type { Power } from "../content/beliefs/types";
import { livelihoodById } from "../content/characters/livelihoods";
import type { Actor, HouseholdEvent } from "../core/types";
import { GlyphIcon } from "./GlyphIcon";

// What the profile shows in both the Classic and the New layout.

export const abilityIcons: Record<string, LucideIcon> = {
  Amphora,
  Cog,
  Compass,
  Crosshair,
  Fish,
  Grid2x2,
  Hammer,
  Heart,
  Home,
  Leaf,
  Mountain,
  Package,
  Rabbit,
  Sailboat,
  Scissors,
  ScrollText,
  ShoppingBag,
  Soup,
  TreePine,
  Waves,
  Wheat,
};
export type HouseholdRow = {
  person: Actor;
  note: string;
  isSelf: boolean;
  isHead: boolean;
};
export type HouseholdGroup = { label: string; rows: HouseholdRow[] };

export function roleOf(person: Actor): string {
  if (person.age !== undefined && person.age < 2) return "Infant";
  if (person.age !== undefined && person.age < 14) return "Child";
  return (
    person.origin?.roleLabel ??
    (person.origin
      ? (livelihoodById(person.origin.livelihood)?.label ?? person.role)
      : person.role)
  );
}

export const abilityTip = (stat: string, rank: number) =>
  `${["Learning", "Practised", "Expert"][Math.max(0, Math.min(2, rank - 1))]}. Leans on ${stat}.`;

export function PowerIcon({
  power,
  large = false,
}: {
  power: Power;
  large?: boolean;
}) {
  const source = deityIconFor(power.name);
  return source ? (
    <img
      className="deity-icon"
      src={source}
      alt=""
      width={large ? 96 : 64}
      height={large ? 96 : 64}
    />
  ) : (
    <GlyphIcon
      glyph={glyphForPower(power)}
      rank={power.rank}
      scale={large ? 6 : 4}
    />
  );
}

export const OBSERVANCE: Record<PersonalBelief["observance"], string> = {
  devout: "keeps the faith devoutly",
  regular: "keeps the observances regularly",
  occasional: "keeps the observances now and then",
  indifferent: "pays the observances little mind",
};

/** A reconstructed name's asterisk, drawn in a face that has one. */
export function PowerName({ name }: { name: string }) {
  return name.startsWith("*") ? (
    <>
      <span className="reconstructed" title="Reconstructed name">*</span>
      {name.slice(1)}
    </>
  ) : (
    <>{name}</>
  );
}

export const HOUSE_EVENTS: Record<HouseholdEvent["kind"], string> = {
  wed: "A wedding",
  born: "A birth",
  died: "A death",
  left: "Left the household",
  joined: "Joined the household",
  built: "The house was built",
  inherited: "The house was inherited",
  moved: "The household moved",
  fire: "A fire",
  "good-year": "A good year",
  "bad-year": "A hard year",
  robbed: "Robbed",
};
