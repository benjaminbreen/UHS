import { ambienceFor, type AmbienceMix } from "./ambience";
import { listeningScenes } from "./ambience-scenes";
import { events, footstep, interfaceClick, voice, type InterfaceKind, type Sound, type VoiceKind } from "./sfx";
import { applyTuning, tuning } from "./sfx-tuning";
import { improved, type SoundPart } from "./soundscape";
import { spoken } from "./speech";
import type { TongueId } from "./tongues";
import type { Tread } from "./touches";

/** The pairs the studio's Compare tab plays and `npm run audio:ambience --
 * --compare` measures. Each is made once with either build. */
export interface Comparison {
  id: string;
  part: SoundPart;
  label: string;
  mix?: AmbienceMix;
  make?: () => Sound;
}
const later = (sound: Sound | undefined, by: number): Sound => (sound ?? []).map((l) => ({ ...l, at: l.at + by }));

const place = (id: string): Comparison => {
  const { label, scene } = listeningScenes.find((s) => s.id === id)!;
  return { id, part: "ambience", label, mix: ambienceFor(scene) };
};
const walk = (id: string, label: string, ground: Parameters<typeof footstep>[0], by: Tread = {}, running = false): Comparison => ({
  id: `step-${id}`,
  part: "footsteps",
  label,
  make: () => Array.from({ length: running ? 12 : 8 }, (_, i) => later(footstep(ground, running, undefined, { ...by, left: i % 2 === 1 }), i * (running ? 0.27 : 0.42))).flat(),
});
const talk = (id: TongueId, label: string, kind: VoiceKind, self: number, cross = false): Comparison => ({
  id: `talk-${id}`,
  part: "speech",
  label,
  make: () => {
    const phrases: [at: number, seconds: number, ends: string][] = [[0, 1.2, ","], [1.4, 1.5, "."], [3.25, 0.9, cross ? "!" : "?"]];
    if (improved("speech")) return phrases.flatMap(([at, seconds, ends]) => later(spoken(id, { kind, self, cross }, seconds, ends), at));
    // The patter's own gap between beeps, from the typewriter.
    const t = tuning("blip");
    return phrases.flatMap(([at, seconds]) => Array.from({ length: Math.round((seconds * 1000) / t.gap) }, (_, i) => later(applyTuning(voice(kind, cross), t), at + (i * t.gap) / 1000)).flat());
  },
});
const press = (id: string, label: string, ...kinds: [InterfaceKind, number][]): Comparison => ({
  id: `touch-${id}`,
  part: "interface",
  label,
  make: () => kinds.flatMap(([kind, at]) => later(interfaceClick(kind), at)),
});
const event = (id: keyof typeof events, label: string): Comparison => ({ id: `event-${id}`, part: "interface", label, make: events[id] });

export const comparisons: Comparison[] = [
  ...["drizzle-meadow", "shower-woods", "thunderstorm", "town-rain", "under-thatch", "under-tile", "windy-woods", "sea-shore", "river-bank", "hearth", "market-seville", "market-kyoto", "city-street", "blizzard"].map(place),
  walk("grass", "Grass", "grass"),
  walk("soil", "Bare earth", "soil"),
  walk("stone", "Paving, in shoes", "stone", { shoe: "hard" }),
  walk("stone-wet", "Paving in the rain", "stone", { shoe: "hard", wet: 0.9 }),
  walk("geta", "Paving, in wooden geta", "stone", { shoe: "wood" }),
  walk("barefoot", "Paving, barefoot", "stone", { shoe: "bare" }),
  walk("rock", "Rock and scree", "rock", { shoe: "hard" }),
  walk("timber", "Floorboards", "timber", { shoe: "hard" }),
  walk("fiber", "Matting", "fiber"),
  walk("sand", "Sand", "sand"),
  walk("snow", "Snow at -10°C", "snow", { tempC: -10 }),
  walk("slush", "Thawing snow", "snow", { tempC: 2 }),
  walk("leaves", "Fallen leaves", "grass", { litter: true }),
  walk("furrow", "Tilled field", "furrow"),
  walk("run", "Running on earth", "soil", { shoe: "hard" }, true),
  talk("mandarin", "Chinese · a woman", "woman", 0.4),
  talk("japonic", "Japanese · a man", "man", 0.6),
  talk("romance", "Spanish or Italian · a woman", "woman", 0.6),
  talk("french", "French · a man", "man", 0.5),
  talk("english", "English · a man, cross", "man", 0.3, true),
  talk("germanic", "German · a woman", "woman", 0.3),
  talk("slavic", "Slavic · a man", "man", 0.2),
  talk("semitic", "Arabic · a man", "man", 0.5),
  talk("indic", "Hindi or Bengali · a woman", "woman", 0.5),
  talk("turkic", "Turkic · a man", "man", 0.7),
  talk("westAfrican", "Yoruba or Akan · a woman", "woman", 0.35),
  talk("bantu", "Bantu · a child", "child", 0.5),
  talk("khoisan", "Khoisan · a woman", "woman", 0.5),
  talk("nahuatl", "Nahuatl · a man", "man", 0.45),
  talk("quechuan", "Quechua · a woman", "woman", 0.45),
  talk("polynesian", "Polynesian · a man", "man", 0.4),
  press("panel", "Open a panel, look round, close it", ["open", 0], ["tap", 0.6], ["tap", 0.95], ["tab", 1.4], ["close", 2]),
  press("haggle", "Set a quantity, offer, be refused", ["more", 0], ["more", 0.2], ["more", 0.4], ["less", 0.75], ["send", 1.2], ["deny", 1.8]),
  press("card", "A card arrives, a choice is made", ["card", 0], ["commit", 1.1]),
  press("things", "Map, pack and bench", ["map", 0], ["bag", 0.9], ["craft", 1.6]),
  press("ledger", "The evening ledger", ["row", 0], ["row", 0.3], ["row", 0.6], ["row", 0.9], ["seal", 1.4]),
  press("notices", "News, then a warning", ["notice", 0], ["warn", 0.9]),
  press("greeting", "Someone turns to talk", ["dialogue", 0]),
  event("gather", "A find"),
  event("trade", "A trade"),
  event("levelUp", "A skill rises"),
  event("rest", "Lying down to rest"),
];
