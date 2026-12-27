import type { Livelihood } from "./context-types";

// Work with the sea or with a great animal, too local for the ported tables.
// Their days are in economy/road-recipes.ts.

const NEW_ENGLAND: Livelihood["bounds"] = [-74, 40, -66, 47];
const ARCTIC: Livelihood["bounds"] = [-80, 58, -12, 84];
const BURMA: Livelihood["bounds"] = [92, 9.5, 101.5, 28.5];
const JAPAN: Livelihood["bounds"] = [129, 30, 146, 46];

export const countryLivelihoods: readonly Livelihood[] = [
  // The North Atlantic: Biscay shore whaling from about 1000, the Dutch,
  // English and German Arctic fleets from 1610, New England from the 1690s,
  // and the Thule and Greenland Inuit hunting bowheads from skin boats.
  { id: "whaler", label: "Whaler", activity: "Working the water", years: [1000, 1930], bounds: [-80, 40, 12, 80],
    requires: ["coast"], weight: 0.3, sex: "male", rank: "labouring", inventory: { water: 2, fish: 1, tool: 1 },
    labels: [
      { scope: { years: [1690, 1925], bounds: NEW_ENGLAND }, label: "Whaler", weight: 2 },
      { scope: { years: [1690, 1925], bounds: NEW_ENGLAND }, label: "Harpooner" },
      { scope: { years: [1000, 1930], bounds: ARCTIC }, label: "Whale Hunter" },
    ] },
  // The Gulf banks off Bahrain and the Trucial coast, and the Gulf of Mannar
  // fishery between Ceylon and India. Both collapsed after Japanese cultured
  // pearls reached the market in the 1920s and 1930s.
  { id: "pearl-diver", label: "Pearl Diver", activity: "Working the water", years: [-2000, 1960], bounds: [47, 7.5, 80.5, 30.5],
    requires: ["coast"], weight: 0.3, sex: "male", rank: "labouring", inventory: { water: 2, fish: 1 } },
  // War elephants from the first millennium BCE, then court, temple and
  // timber elephants; in Burma the British timber firms called him an oozie.
  { id: "mahout", label: "Mahout", activity: "Carrying a load", tier: "village", years: [-1000, 10001],
    cultures: ["south-asian", "southeast-asian"], weight: 0.1, sex: "male", rank: "labouring", inventory: { water: 2, fodder: 2 },
    labels: [
      { scope: { years: [1850, 10001], bounds: BURMA }, label: "Oozie", weight: 2 },
      { scope: { years: [1850, 10001], bounds: BURMA }, label: "Mahout" },
    ] },
  // A lord's household kept hawks and the men to fly them, from Frankish
  // courts and the caliphs to the Mughals, Chinese emperors and the shoguns.
  { id: "falconer", label: "Falconer", activity: "Attending on someone", tier: "village", years: [500, 1900],
    bounds: [-10, 8, 146, 60], cultures: ["european", "north-african-west-asian", "inner-eurasian", "south-asian", "east-asian"],
    capabilities: ["heritable_land"], weight: 0.05, sex: "male", rank: "labouring", inventory: { water: 1, coin: 1 },
    labels: [
      { scope: { years: [600, 1868], bounds: JAPAN }, label: "Falconer" },
      { scope: { years: [600, 1868], bounds: JAPAN }, label: "Takajo" },
    ] },
];
