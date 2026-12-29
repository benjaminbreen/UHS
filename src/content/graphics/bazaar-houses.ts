import type { WorldSetting } from "../geography/types";
import { industrialized } from "../settlements/modernity";
import { streetLooks } from "../settlements/street-looks";

/** The street houses of a South Asian town of the railway age, drawn by
 * scripts/art/front_bazaar.py. `street-looks.ts` says which region built which;
 * a town far from all of them keeps its courtyard houses. After independence
 * the concrete kit takes over. */
export function bazaarHouses(setting: WorldSetting): string[] {
  const { year, culture, settlement } = setting;
  if (culture !== "south-asian" || (settlement !== "city" && settlement !== "port")) return [];
  if (!industrialized(setting) || year >= 1950) return [];
  return streetLooks(setting, "rowhouse").blocks
    .filter(({ share }) => share >= 0.2)
    .flatMap(({ look }) => [0, 1, 2].map((i) => `mod-${look}-${i}`));
}
