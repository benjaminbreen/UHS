import { situationSchema } from "./situation";
import {
  ecologies,
  landforms,
  populations,
  starts,
  householdForms,
  colorways,
} from "../ecology/profiles";
import { z } from "zod";
import { patterns } from "../settlements/profiles";
import { monasticKinds } from "../settlements/monasteries";
import { cultures } from "../history/types";
import { requestableConditions } from "../health/conditions";
import { requestableAilments } from "../health/ailments";
export const climates = [
  "temperate",
  "mediterranean",
  "tropical",
  "monsoon",
  "arid",
  "boreal",
  "tundra",
] as const;
export const forms = ["village", "city", "port", "farm", "camp"] as const;
export const architectures = [
  "classical",
  "timber",
  "mudbrick",
  "courtyard",
  "board",
  "shelter",
] as const;
export const waters = [
  "none",
  "river-ew",
  "river-ns",
  "coast-n",
  "coast-e",
  "coast-s",
  "coast-w",
  "lake",
  "island",
  "ocean",
] as const;
export type AtlasPlace = {
  id: string;
  name: string;
  aliases: string[];
  lon: number;
  lat: number;
  climate: (typeof climates)[number];
  relief: number;
  water: (typeof waters)[number];
  culture: (typeof cultures)[number][0];
  year: number;
  settlement: (typeof forms)[number];
  architecture: (typeof architectures)[number];
  /** Modern gazetteer population used only to size a procedural footprint. */
  population?: number;
  /** Nearest atlas coastline, in tiles, and the compass direction to it. */
  coast?: WaterNeighbour;
  /** Nearest atlas river; bearing is the direction to it, not its flow. */
  river?: WaterNeighbour;
};
export const bearings = ["n", "ne", "e", "se", "s", "sw", "w", "nw"] as const;
export type WaterNeighbour = {
  distance: number;
  bearing: (typeof bearings)[number];
};
/** Both interpreters produce this same immutable input. No model text is executable. */
const sexSchema = z.enum(["male", "female"]);
export const playerAge = z.number().int().min(18).max(90);
/** What World Weaver settled about the person beyond place and trade: who
 * they are if they are someone, their people, their aim and the day's news.
 * `documented` keeps the record apart from what was filled in. */
/** Where a staged opening is set: the player's house, the nearest building of that kind, or where they stand. */
export const momentRooms = ["home", "hall", "temple", "tavern", "bath", "school", "hospital", "university", "library", "observatory", "theatre", "hotel", "outside"] as const;
const response = z.object({
  label: z.string().trim().min(1).max(80),
  effort: z.enum(["rush", "steady", "wait"]),
  outcome: z.string().trim().min(1).max(220),
  effect: z.enum(["trust", "distrust", "earn", "pay", "receiveBread", "giveBread", "earlyReturn", "lateReturn"]).optional(),
}).strict();
export const startBriefSchema = z
  .object({
    figure: z.string().min(1).max(120).optional(),
    work: z.string().min(1).max(60).optional(),
    sex: sexSchema.optional(),
    hook: z.string().min(1).max(500).optional(),
    choices: z.array(response.extend({
      /** Where this response takes the player, or whom it is done with: its follow-up is answered there.
       * `who` is a name from `kin` or `figures`, or "boss" or "neighbour" for the town's own. */
      at: z.enum(["home", "hall", "temple", "tavern", "bath", "school", "theatre"]).optional(),
      who: z.string().min(1).max(80).optional(),
      followUp: z.object({
        within: z.number().int().min(10).max(180),
        missed: z.string().trim().min(1).max(180),
        choices: z.array(response).length(2),
      }).strict(),
    })).min(2).max(3).optional(),
    aim: z
      .object({ text: z.string().min(1).max(240), reason: z.string().min(1).max(240), means: z.string().min(1).max(240) })
      .strict()
      .optional(),
    kin: z
      .array(z.object({ name: z.string().min(1).max(80), relation: z.enum(["parent", "partner", "child", "sibling"]), sex: sexSchema, documented: z.boolean() }).strict())
      .max(6)
      .optional(),
    figures: z
      .array(z.object({ name: z.string().min(1).max(80), role: z.string().min(1).max(100), sex: sexSchema, documented: z.boolean(),
        age: z.number().int().min(1).max(110).optional(),
        /** What they are to the player, as it reads after "your": "husband", "oldest friend". */
        tie: z.string().min(1).max(60).optional(),
        /** Who they are and what they want today, in a sentence or two. */
        about: z.string().min(1).max(300).optional() }).strict())
      .max(6)
      .optional(),
    tidings: z
      .array(z.object({ text: z.string().min(1).max(300), documented: z.boolean() }).strict())
      .max(4)
      .optional(),
    /** The opening staged: the room, who of `kin` and `figures` is there, and what they are all doing. */
    moment: z
      .object({ where: z.enum(momentRooms), with: z.array(z.string().min(1).max(80)).max(6), doing: z.string().min(1).max(80),
        /** The hour it opens, when the story is not a morning's. */
        hour: z.number().int().min(5).max(21).optional() })
      .strict()
      .optional(),
  })
  .strict();
export type StartBrief = z.infer<typeof startBriefSchema>;
export const askedWeathers = ["snow", "blizzard", "hail", "storm", "rain", "dust", "clear"] as const;
export const settingSchema = z
  .object({
    version: z.literal(2),
    situation: situationSchema.optional(),
    brief: startBriefSchema.optional(),
    /** Where under the ground the player starts, if not in the open. */
    below: z.enum(["cave", "sewer", "mine", "ship", "fair", "tomb", "prison", "catacomb"]).optional(),
    /** Aboard which hull, by id or kind, when the start is at sea. */
    ship: z.string().max(40).optional(),
    /** Which fair or palace, by id, when the start is inside one that no place on the map stands for. */
    venue: z.string().max(40).optional(),
    venueRoom: z.string().max(60).optional(),
    /** A start inside the nearest building of this kind: "a tavern in London 1600". */
    startIn: z.enum(momentRooms).optional(),
    // 1 is the scoped hand-written kits; 2 adds the ported naming
    // traditions and the capability-gated workforce.
    characterRevision: z.union([z.literal(1), z.literal(2)]).optional(),
    worksiteRevision: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6), z.literal(7)]).optional(),
    friendshipRevision: z.literal(1).optional(),
    employmentRevision: z.literal(1).optional(),
    beliefRevision: z.literal(1).optional(),
    namingRevision: z.literal(1).optional(),
    lifeStoryRevision: z.literal(1).optional(),
    economyRevision: z.literal(1).optional(),
    /** The player's surname; their family in the household shares it. */
    familyName: z.string().trim().min(1).max(40).optional(),
    characterCommunity: z
      .enum([
        "local",
        "english-colonial",
        "indigenous-local",
        "african-diaspora",
        "us-anglo",
        "us-latino",
        "us-chinese",
        "us-irish",
        "us-italian",
        "us-polish",
        "us-jewish",
        "us-armenian",
        "us-portuguese",
        "us-japanese",
        "us-acadian",
        "us-czech",
        "us-filipino",
        "us-french-canadian",
        "us-greek",
        "us-korean",
        "us-levantine",
        "us-lithuanian",
        "us-okinawan",
        "us-russian",
        "us-rusyn",
        "us-sikh",
        "us-finnish",
        "us-hungarian",
        "us-slovak",
        "us-croatian",
        "us-danish",
        "us-basque",
        "us-assyrian",
        "us-west-indian",
        "us-haitian",
        "us-vietnamese",
        "us-hmong",
        "us-asian-indian",
      ])
      .optional(),
    // Pins the integrated geography rules without changing old generation inputs.
    geographyRevision: z.literal(1).optional(),
    // How a town stands on its ground: houses in their own plots, or rows on
    // the street. Absent, `settlementLayout()` decides from place and date.
    settlementLayout: z.enum(["plots", "rows"]).optional(),
    /** The metropolis this map's town is a suburb of: it has shops of its
     * own but no downtown. */
    suburbOf: z.string().optional(),
    /** Built for the soft ground look chosen in Settings: worn dooryards in
     * place of squares of kept earth. A comparison switch, not a revision. */
    softGround: z.literal(true).optional(),
    roadRevision: z.literal(1).optional(),
    // Premodern streets are earth unless the place and date paved them.
    streetRevision: z.literal(1).optional(),
    // Towns straighten the contours under them and wall their steps.
    terraceRevision: z.literal(1).optional(),
    placementRevision: z.union([z.literal(0), z.literal(1)]).optional(),
    ecologyRevision: z.union([z.literal(1), z.literal(2)]).optional(),
    playableMap: z.object({ id: z.string(), name: z.string().optional(), size: z.union([z.literal(304), z.literal(384), z.literal(512)]), exits: z.array(z.object({ id: z.string(), to: z.string(), bearing: z.string(), mode: z.string(), name: z.string().optional(), settlement: z.string().optional(), waterways: z.array(z.object({ at: z.number(), width: z.number(), flow: z.number() })).optional(), peer: z.object({ side: z.enum(["N","E","S","W"]), start: z.number(), end: z.number() }).optional(), neighbor: z.object({ lon: z.number(), lat: z.number(), ecology: z.enum(ecologies), colorway: z.enum(colorways).optional(), relief: z.number(), climate: z.enum(climates), water: z.enum(waters), landform: z.enum(landforms), size: z.number(), geographyMode: z.enum(["earth","configured"]) }).optional(), seam: z.object({side:z.enum(["N","E","S","W"]), start:z.number(),end:z.number(),water:z.array(z.number()),sea:z.array(z.boolean()),height:z.array(z.number()),road:z.boolean(),roadAt:z.number(),band:z.number().optional(),walkable:z.number()}).optional() })).default([]) }).strict().optional(),
    geographyMode: z.enum(["earth", "configured"]).optional(),
    environment: z
      .object({
        ecology: z.enum(ecologies),
        colorway: z.enum(colorways).optional(),
        vegetation: z.enum(["savanna", "steppe", "alpine"]).optional(),
        landform: z.enum(landforms),
        population: z.enum(populations),
        start: z.enum(starts),
        household: z.enum(householdForms).default("mixed"),
      })
      .strict()
      .optional(),
    placeId: z.string().min(1).max(100),
    location: z.string().min(1).max(120),
    lon: z.number().min(-180).max(180),
    lat: z.number().min(-85).max(85),
    year: z.number().int().min(-1000000).max(10000),
    culture: z.enum(cultures.map(([id]) => id)),
    climate: z.enum(climates),
    relief: z.number().min(0).max(1),
    water: z.enum(waters),
    settlement: z.enum(forms),
    settlementPattern: z.enum(patterns).optional(),
    monastic: z.enum(monasticKinds).optional(),
    /** Gazetteer population at this date; sizes the footprint, nothing else. */
    population: z.number().int().min(0).optional(),
    architecture: z.enum(architectures),
    role: z.string().min(1).max(100),
    characterName: z.string().min(1).max(80),
    /** The weather the first morning asked for: "a snowy day", "a hailstorm". */
    weather: z.enum(askedWeathers).optional(),
    /** A lasting condition the start asked for: "a blind beggar", "a leper". */
    condition: z.enum(requestableConditions).optional(),
    /** An illness the start asked to begin with: "the Black Death", "smallpox". */
    ailment: z.enum(requestableAilments).optional(),
    character: z
      .object({
        appearanceSeed: z.string().max(100).optional(),
        hunger: z.number().int().min(0).max(100),
        fatigue: z.number().int().min(0).max(100),
        age: playerAge.optional(),
        sex: sexSchema.optional(),
        community: z.literal("african-diaspora").optional(),
        standing: z.literal("free").optional(),
      })
      .strict()
      .optional(),
    community: z.string().max(160),
    season: z.enum(["spring", "summer", "autumn", "winter"]),
    /** The day the start asked for, "7 January 1610", in the calendar kept there then. */
    date: z.object({ month: z.number().int().min(1).max(12), day: z.number().int().min(1).max(31) }).strict().optional(),
  })
  .strict()
  .refine((s) => !s.geographyRevision || !!s.environment, {
    message: "Integrated geography requires environment settings",
    path: ["geographyRevision"],
  });
export type WorldSetting = z.infer<typeof settingSchema>;
