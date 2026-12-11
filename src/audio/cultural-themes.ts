import type { CultureId } from "../content/history/types";
import { layeredThemes } from "./layered-themes";
import type { Voice } from "./score";

export interface CulturalTheme {
  id: string;
  title: string;
  subtitle: string;
  place: string;
  culture: CultureId;
  /** Inclusive soundtrack window; the named place is the composition's anchor. */
  years: [number, number];
  /** Only where the setting's longitude falls inside, when it is known. */
  lon?: [number, number];
  lat?: [number, number];
  /** Documented / inferred / fictional basis, kept beside the notes it justifies. */
  evidence: string;
  bpm: number;
  /** Beats per bar; phrases use the same "pitch:beats" tokens as the default themes. */
  meter: number;
  key: string;
  melody: string[];
  bridge: string[];
  chords: string[];
  bridgeChords: string[];
  lead: Voice;
  nightLead?: Voice;
  answer: Voice;
  /** Answer doubles the melody instead of playing a countermelody. */
  heterophony?: boolean;
  /** Semitones from the melody for the heterophonic answer; default an octave down. */
  answerOctave?: number;
  /** Answer plays at double density an octave up, alternating with the upper neighbour (bonang-style). */
  elaborate?: boolean;
  accompany: Voice;
  /** [beat within bar, chord tone], sounded an octave above the chord. */
  pattern: [number, number][];
  /** Sounds only when the chord root changes, unless a groove is written. */
  bass?: Voice;
  /** A bass line per bar, in melody tokens, played on `bass`. */
  groove?: string[];
  bridgeGroove?: string[];
  /** Sections (0–3) in which the melody plays; default all. */
  melodySections?: number[];
  /** Every bar, twice in even meters; for drum-led pieces. */
  steadyBass?: Voice;
  drone?: boolean;
  droneVoice?: Voice;
  /** [beat within bar, voice, midi, velocity, every n bars (on the last of each n)]. */
  drums: [number, Voice, number, number, number?][];
  /** Sounded at the start of each eight-bar phrase. */
  mark?: [Voice, number];
  /** Cents offset per pitch class, 0 = C. */
  tuning?: Record<number, number>;
  grace?: boolean;
}

export const culturalThemes: CulturalTheme[] = [
  {
    id: "salt-road-ostia",
    title: "Salt road to Ostia",
    subtitle: "Tibia and lyre over warehouse stone; the harbour at noon.",
    place: "Roman Ostia, c. 100 CE",
    culture: "european",
    years: [-1000, 600],
    evidence:
      "Documented instruments: tibia (double reed pipe), lyra/cithara, tympanum, scabellum. Drone pipe and mode are inference from Greek theory; the melody is fiction.",
    bpm: 104,
    meter: 4,
    key: "E Phrygian (Greek Dorian species)",
    melody: [
      "E4:1 F4:.5 G4:.5 A4:1 G4:1",
      "F4:.5 G4:.5 A4:.5 B4:.5 A4:2",
      "C5:1 B4:.5 A4:.5 G4:1 A4:1",
      "B4:1.5 A4:.5 G4:1 F4:1",
      "E4:1 G4:.5 A4:.5 B4:1 C5:1",
      "D5:1 C5:.5 B4:.5 A4:2",
      "G4:.5 A4:.5 G4:.5 F4:.5 G4:1 F4:1",
      "E4:3 -:1",
    ],
    bridge: [
      "A4:.5 B4:.5 C5:1 E5:1 D5:1",
      "C5:.5 D5:.5 E5:1 D5:1 C5:1",
      "B4:1 C5:.5 D5:.5 C5:1 B4:1",
      "A4:3 -:1",
      "E5:1 D5:.5 C5:.5 D5:1 B4:1",
      "C5:1 B4:.5 A4:.5 G4:1 A4:1",
      "F4:1 G4:.5 A4:.5 G4:1 F4:1",
      "E4:2 B3:1 -:1",
    ],
    chords: [
      "E2 B2 E3",
      "E2 B2 E3",
      "A2 E3 A3",
      "E2 B2 E3",
      "E2 B2 E3",
      "D2 A2 D3",
      "A2 E3 A3",
      "E2 B2 E3",
    ],
    bridgeChords: [
      "A2 E3 A3",
      "A2 E3 A3",
      "G2 D3 G3",
      "A2 E3 A3",
      "C3 G3 C4",
      "A2 E3 A3",
      "D2 A2 D3",
      "E2 B2 E3",
    ],
    lead: "reed",
    nightLead: "pluck",
    answer: "pluck",
    heterophony: true,
    accompany: "pluck",
    pattern: [
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 1],
    ],
    drone: true,
    drums: [
      [0, "frame", 50, 0.3],
      [1.5, "frame", 57, 0.16],
      [2, "frame", 50, 0.22],
      [1, "wood", 70, 0.14],
      [3, "wood", 70, 0.14],
    ],
  },
  {
    id: "lanterns-bian",
    title: "Lanterns over the Bian canal",
    subtitle:
      "Night market in the Northern Song capital; a flute, a pipa, a clapper.",
    place: "Song dynasty Kaifeng, c. 1100",
    culture: "east-asian",
    years: [600, 10001],
    lon: [73, 129.5],
    evidence:
      "Documented: dizi, pipa, guqin, zheng, paiban clappers, pentatonic modes in Song theory. The zhi-mode tune is fiction in that idiom.",
    bpm: 96,
    meter: 4,
    key: "G zhi mode (pentatonic)",
    melody: [
      "D5:1 E5:.5 D5:.5 C5:1 A4:1",
      "G4:1 A4:.5 C5:.5 D5:2",
      "E5:.5 G5:.5 E5:.5 D5:.5 C5:1 D5:1",
      "A4:1 G4:.5 A4:.5 C5:2",
      "D5:1 C5:.5 A4:.5 G4:1 E4:1",
      "G4:.5 A4:.5 C5:1 A4:1 G4:1",
      "E4:1 D4:.5 E4:.5 G4:1 A4:1",
      "G4:3 -:1",
    ],
    bridge: [
      "G5:1 E5:.5 G5:.5 A5:1 G5:1",
      "E5:1 D5:.5 E5:.5 G5:2",
      "A5:.5 G5:.5 E5:.5 D5:.5 E5:1 C5:1",
      "D5:3 -:1",
      "C5:1 D5:.5 E5:.5 G5:1 E5:1",
      "D5:1 C5:.5 A4:.5 C5:1 D5:1",
      "E5:.5 D5:.5 C5:.5 A4:.5 G4:1 A4:1",
      "G4:2 D4:1 -:1",
    ],
    chords: [
      "G2 D3 G3",
      "G2 D3 G3",
      "C3 G3 C4",
      "A2 E3 A3",
      "G2 D3 G3",
      "C3 G3 C4",
      "A2 E3 A3",
      "G2 D3 G3",
    ],
    bridgeChords: [
      "C3 G3 C4",
      "C3 G3 C4",
      "A2 E3 A3",
      "D3 A3 D4",
      "C3 G3 C4",
      "A2 E3 A3",
      "D3 A3 D4",
      "G2 D3 G3",
    ],
    lead: "flute",
    nightLead: "pluck",
    answer: "oud",
    heterophony: true,
    accompany: "pluck",
    pattern: [
      [0, 0],
      [0.5, 1],
      [1, 2],
      [2, 1],
      [2.5, 2],
      [3, 1],
    ],
    bass: "harp",
    drums: [
      [0, "wood", 76, 0.22],
      [2, "wood", 76, 0.12],
      [3.5, "wood", 81, 0.07],
    ],
    mark: ["gong", 45],
    grace: true,
  },
  {
    id: "niani-kora",
    title: "The griot at Niani",
    subtitle:
      "Kora and balafon under the court tree; a praise song without words.",
    place: "Mali Empire, c. 1350",
    culture: "west-central-african",
    years: [1000, 10001],
    evidence:
      "Documented: balafon and griot praise-singing at the Mali court (Ibn Battuta, 1352). The kora is attested later; the Lydian sauta tuning and 12/8 ostinato are inference from living Mande practice.",
    bpm: 200,
    meter: 6,
    key: "F Lydian (sauta)",
    melody: [
      "C5:2 A4:1 C5:1 D5:1 C5:1",
      "A4:2 G4:1 F4:3",
      "A4:1 C5:1 D5:1 F5:2 E5:1",
      "D5:3 C5:3",
      "C5:2 A4:1 C5:1 D5:1 E5:1",
      "F5:2 E5:1 D5:1 C5:1 A4:1",
      "B4:1 A4:1 G4:1 A4:2 G4:1",
      "F4:5 -:1",
    ],
    bridge: [
      "F5:2 G5:1 F5:1 E5:1 D5:1",
      "C5:3 A4:3",
      "D5:2 E5:1 F5:1 E5:1 D5:1",
      "C5:5 -:1",
      "A5:2 G5:1 F5:1 G5:1 A5:1",
      "F5:2 D5:1 C5:3",
      "A4:1 C5:1 B4:1 A4:1 G4:2",
      "F4:4 C4:1 -:1",
    ],
    chords: [
      "F2 C3 A3",
      "C2 G2 E3",
      "F2 C3 A3",
      "G2 D3 B3",
      "F2 C3 A3",
      "C2 G2 E3",
      "G2 D3 B3",
      "F2 C3 A3",
    ],
    bridgeChords: [
      "F2 C3 A3",
      "C2 G2 E3",
      "G2 D3 B3",
      "C2 G2 E3",
      "F2 C3 A3",
      "C2 G2 E3",
      "G2 D3 B3",
      "F2 C3 A3",
    ],
    lead: "balafon",
    nightLead: "pluck",
    answer: "pluck",
    heterophony: true,
    accompany: "pluck",
    pattern: [
      [1, 1],
      [2, 2],
      [3, 0],
      [3.5, 1],
      [4, 2],
      [5, 1],
    ],
    bass: "harp",
    drums: [
      [0, "frame", 48, 0.3],
      [3, "frame", 48, 0.22],
      [2, "frame", 60, 0.12],
      [5, "frame", 60, 0.12],
      [1, "shaker", 80, 0.08],
      [4, "shaker", 80, 0.08],
    ],
  },
  {
    id: "flower-war-drums",
    title: "Drums at the flowering",
    subtitle:
      "Huehuetl and teponaztli in the precinct; clay flutes over the lake.",
    place: "Tenochtitlan, c. 1500",
    culture: "mesoamerican",
    years: [950, 1600],
    evidence:
      "Documented: huehuetl, two-tone teponaztli, ayoyotl rattles, clay flutes and conch trumpets (Sahagún, surviving instruments). The pentatonic mode is inference from surviving flutes; the tune is fiction.",
    bpm: 100,
    meter: 4,
    key: "D minor pentatonic",
    melody: [
      "A4:1 C5:.5 A4:.5 G4:1 F4:1",
      "G4:.5 A4:.5 G4:.5 F4:.5 D4:2",
      "D4:.5 F4:.5 G4:1 A4:1 C5:1",
      "D5:1.5 C5:.5 A4:2",
      "A4:.5 A4:.5 C5:1 D5:1 C5:1",
      "A4:1 G4:.5 F4:.5 G4:2",
      "F4:.5 G4:.5 A4:.5 G4:.5 F4:1 D4:1",
      "D4:3 -:1",
    ],
    bridge: [
      "D5:1 D5:.5 F5:.5 D5:1 C5:1",
      "A4:1 C5:1 D5:2",
      "F5:.5 D5:.5 C5:.5 A4:.5 C5:1 A4:1",
      "G4:3 -:1",
      "A4:1 C5:.5 D5:.5 F5:1 G5:1",
      "F5:.5 D5:.5 C5:1 D5:2",
      "C5:.5 A4:.5 G4:.5 F4:.5 G4:1 A4:1",
      "D4:2 A3:1 -:1",
    ],
    chords: [
      "D2 A2",
      "D2 A2",
      "F2 C3",
      "D2 A2",
      "C2 G2",
      "G2 D3",
      "F2 C3",
      "D2 A2",
    ],
    bridgeChords: [
      "D2 A2",
      "F2 C3",
      "F2 C3",
      "G2 D3",
      "D2 A2",
      "F2 C3",
      "C2 G2",
      "D2 A2",
    ],
    lead: "ney",
    answer: "ney",
    accompany: "wood",
    pattern: [
      [0, 0],
      [0.75, 1],
      [1.5, 0],
      [2, 1],
      [2.5, 1],
      [3, 0],
      [3.5, 1],
    ],
    steadyBass: "frame",
    drums: [
      [0, "frame", 45, 0.34],
      [1.5, "frame", 45, 0.2],
      [2, "frame", 52, 0.25],
      [3, "frame", 45, 0.2],
      [0, "shaker", 80, 0.1],
      [1, "shaker", 80, 0.1],
      [2, "shaker", 80, 0.1],
      [3, "shaker", 80, 0.1],
      [2.5, "shaker", 80, 0.05],
    ],
    mark: ["reed", 50],
  },
  {
    id: "long-hall",
    title: "Smoke in the long hall",
    subtitle: "A lyre by the hearth and a bone flute; snow on the turf roof.",
    place: "Norse Scandinavia, c. 950",
    culture: "european",
    years: [400, 1300],
    evidence:
      "Documented: lyres (Trossingen, Sutton Hoo type), bone flutes, cow horns. Drone, Dorian mode and 3/4 are inference; the tune is fiction.",
    bpm: 84,
    meter: 3,
    key: "D Dorian",
    melody: [
      "D4:1 E4:1 F4:1",
      "A4:2 G4:1",
      "F4:1 E4:1 D4:1",
      "E4:2 C4:1",
      "D4:1 F4:1 A4:1",
      "C5:1.5 B4:.5 A4:1",
      "G4:1 F4:1 E4:1",
      "D4:3",
    ],
    bridge: [
      "A4:1 C5:1 D5:1",
      "E5:2 D5:1",
      "C5:1 A4:1 G4:1",
      "A4:3",
      "D5:1 C5:1 A4:1",
      "G4:1.5 F4:.5 E4:1",
      "F4:1 E4:1 C4:1",
      "D4:3",
    ],
    chords: [
      "D2 A2 D3",
      "D2 A2 D3",
      "D2 A2 D3",
      "C2 G2 C3",
      "D2 A2 D3",
      "A2 E3 A3",
      "C2 G2 C3",
      "D2 A2 D3",
    ],
    bridgeChords: [
      "A2 E3 A3",
      "C2 G2 C3",
      "C2 G2 C3",
      "A2 E3 A3",
      "D2 A2 D3",
      "C2 G2 C3",
      "C2 G2 C3",
      "D2 A2 D3",
    ],
    lead: "ney",
    nightLead: "pluck",
    answer: "pluck",
    heterophony: true,
    accompany: "pluck",
    pattern: [
      [0, 0],
      [0.04, 1],
      [0.08, 2],
      [1.5, 1],
      [2, 2],
    ],
    drone: true,
    drums: [
      [0, "frame", 43, 0.3],
      [2, "frame", 43, 0.14],
    ],
    mark: ["reed", 50],
  },
  {
    id: "gongs-of-trowulan",
    title: "Gongs of Trowulan",
    subtitle:
      "Bronze keys and kettle gongs in the Majapahit capital; the big gong closes every phrase.",
    place: "Majapahit Java, c. 1350",
    culture: "southeast-asian",
    years: [1000, 10001],
    evidence:
      "Documented: bronze gong-chimes and metallophones on Javanese temple reliefs and in the Nagarakretagama (1365). Slendro's near-equal five steps are approximated; the colotomic lancaran form is inference from later court gamelan. The balungan is fiction.",
    bpm: 88,
    meter: 4,
    key: "slendro on G",
    melody: [
      "E4:1 G4:1 E4:1 D4:1",
      "C4:1 D4:1 E4:1 G4:1",
      "A4:1 G4:1 E4:1 D4:1",
      "E4:1 D4:1 C4:1 A3:1",
      "G3:1 A3:1 C4:1 D4:1",
      "E4:1 C4:1 D4:1 G3:1",
      "A3:1 C4:1 A3:1 G3:1",
      "E4:1 D4:1 A3:1 G3:1",
    ],
    bridge: [
      "D4:1 E4:1 G4:1 A4:1",
      "C5:1 A4:1 G4:1 E4:1",
      "G4:1 A4:1 C5:1 D5:1",
      "E5:1 D5:1 C5:1 A4:1",
      "-:1 A4:1 G4:1 E4:1",
      "D4:1 E4:1 G4:1 A4:1",
      "C5:1 A4:1 E4:1 D4:1",
      "E4:1 G4:1 E4:1 D4:1",
    ],
    chords: Array(8).fill("G2 D3"),
    bridgeChords: Array(8).fill("G2 D3"),
    lead: "saron",
    nightLead: "bonang",
    answer: "bonang",
    elaborate: true,
    accompany: "chime",
    pattern: [],
    drums: [
      [1, "bonang", 62, 0.1],
      [3, "bonang", 67, 0.2],
      [2, "gong", 55, 0.2, 2],
      [0, "frame", 57, 0.16],
      [0.75, "frame", 50, 0.12],
      [1.5, "frame", 62, 0.09],
      [2.5, "frame", 57, 0.12],
      [3.5, "frame", 50, 0.18],
      [3.75, "frame", 62, 0.07, 2],
    ],
    mark: ["gong", 36],
    // Slendro: five near-equal steps of about 240 cents from C.
    tuning: { 0: 0, 2: 40, 4: 80, 7: 20, 9: 60 },
  },
  {
    id: "moon-heian",
    title: "Moon over the Heian palace",
    subtitle:
      "A koto and a court flute on the veranda; the sho breathes clusters behind them.",
    place: "Heian Kyoto, c. 1000",
    culture: "east-asian",
    years: [700, 10001],
    lon: [129.5, 146],
    evidence:
      "Documented: gagaku ensemble of ryuteki flute, sho mouth organ, gakuso koto, kakko, shoko and taiko; the Tale of Genji's moonlit concerts. The ritsu mode is documented; the tune is fiction.",
    bpm: 62,
    meter: 4,
    key: "D ritsu",
    melody: [
      "A4:2 B4:1 A4:1",
      "G4:1.5 E4:.5 D4:2",
      "E4:1 G4:1 A4:2",
      "B4:3 A4:1",
      "D5:2 B4:1 A4:1",
      "G4:1 A4:.5 G4:.5 E4:2",
      "D4:1 E4:1 G4:1 E4:1",
      "D4:4",
    ],
    bridge: [
      "B4:2 D5:1 E5:1",
      "D5:1.5 B4:.5 A4:2",
      "B4:1 A4:1 G4:1 A4:1",
      "E4:4",
      "G4:2 A4:1 B4:1",
      "D5:2 E5:1 D5:1",
      "B4:1 A4:1 G4:1 E4:1",
      "D4:3 -:1",
    ],
    chords: [
      "D3 E3 A3 B3",
      "G3 A3 D4",
      "A3 B3 E4",
      "D3 E3 A3 B3",
      "E3 A3 B3",
      "G3 A3 D4",
      "A3 B3 E4",
      "D3 E3 A3 B3",
    ],
    bridgeChords: [
      "E3 A3 B3",
      "D3 E3 A3 B3",
      "G3 A3 D4",
      "E3 A3 B3",
      "G3 A3 D4",
      "D3 E3 A3 B3",
      "A3 B3 E4",
      "D3 E3 A3 B3",
    ],
    lead: "flute",
    nightLead: "harp",
    answer: "harp",
    heterophony: true,
    accompany: "harp",
    pattern: [
      [0, 0],
      [1.5, 2],
      [3, 1],
    ],
    drone: true,
    droneVoice: "sho",
    drums: [
      [3, "wood", 84, 0.08],
      [3.25, "wood", 84, 0.09],
      [3.5, "wood", 84, 0.11],
      [3.67, "wood", 84, 0.13],
      [2, "bronze", 88, 0.08],
      [0, "frame", 38, 0.3, 2],
    ],
  },
  {
    id: "samudragupta-harp",
    title: "The emperor's harp",
    subtitle:
      "An arched vina and a bamboo flute over a plucked drone; seven beats to the cycle.",
    place: "Gupta Pataliputra, c. 370",
    culture: "south-asian",
    years: [-500, 1000],
    evidence:
      "Documented: Samudragupta's coins show him playing an arched harp (vina); flutes, mridanga and cymbals appear in Gupta art; the Natyashastra describes modal jatis and cyclic talas. Bhairav as a raga is later; the plucked drone and tune are inference and fiction.",
    bpm: 220,
    meter: 7,
    key: "C Bhairav",
    melody: [
      "C4:2 Db4:1 E4:2 F4:1 E4:1",
      "Db4:3 C4:2 B3:2",
      "C4:1 E4:1 F4:1 G4:2 Ab4:1 G4:1",
      "F4:3 E4:2 Db4:2",
      "E4:2 F4:1 G4:2 Ab4:1 B4:1",
      "C5:3 B4:1 Ab4:1 G4:2",
      "F4:1 E4:1 Db4:1 E4:2 Db4:1 B3:1",
      "C4:6 -:1",
    ],
    bridge: [
      "G4:2 Ab4:1 G4:2 F4:1 E4:1",
      "F4:3 E4:2 Db4:2",
      "E4:1 F4:1 G4:1 Ab4:2 B4:1 C5:1",
      "Db5:3 C5:2 B4:2",
      "C5:2 B4:1 Ab4:2 G4:1 F4:1",
      "E4:3 F4:2 G4:2",
      "Ab4:1 G4:1 F4:1 E4:2 Db4:1 B3:1",
      "C4:6 -:1",
    ],
    chords: Array(8).fill("C2 G2 C3"),
    bridgeChords: Array(8).fill("C2 G2 C3"),
    lead: "harp",
    answer: "ney",
    heterophony: true,
    answerOctave: 12,
    accompany: "tanpura",
    pattern: [
      [0, 1],
      [2, 2],
      [3.5, 2],
      [5, 0],
    ],
    drums: [
      [0, "mridanga", 50, 0.3],
      [1, "mridanga", 62, 0.1],
      [2, "mridanga", 62, 0.1],
      [3, "mridanga", 55, 0.22],
      [4, "mridanga", 64, 0.1],
      [5, "mridanga", 55, 0.2],
      [6, "mridanga", 62, 0.12],
      [6.5, "mridanga", 64, 0.08, 2],
      [0, "bronze", 96, 0.05],
      [3, "bronze", 96, 0.04],
      [5, "bronze", 96, 0.04],
    ],
  },
  {
    id: "bells-of-zeng",
    title: "Bells of the Marquis of Zeng",
    subtitle:
      "Sixty-five bronze bells and a rack of stone chimes; a slow ritual in a river kingdom.",
    place: "Zeng, Warring States China, c. 433 BCE",
    culture: "east-asian",
    years: [-1200, 300],
    evidence:
      "Documented: the tomb of Marquis Yi holds a 65-bell bianzhong, stone chimes, se zithers, sheng mouth organs and drums, with inscriptions naming a twelve-tone system. The gong mode with bian tones is inference; the tune is fiction.",
    bpm: 72,
    meter: 4,
    key: "C gong mode",
    melody: [
      "C5:1 D5:1 E5:2",
      "G5:1 E5:1 D5:2",
      "E5:1 G5:.5 A5:.5 G5:1 E5:1",
      "D5:3 -:1",
      "A4:1 C5:1 D5:1 E5:1",
      "G5:1.5 F#5:.5 E5:2",
      "D5:1 E5:1 D5:1 A4:1",
      "C5:3 -:1",
    ],
    bridge: [
      "G5:2 A5:1 G5:1",
      "E5:2 D5:1 E5:1",
      "C5:1 D5:1 E5:1 G5:1",
      "A5:3 -:1",
      "B5:1 A5:1 G5:1 E5:1",
      "D5:1.5 E5:.5 G5:2",
      "E5:1 D5:1 B4:1 D5:1",
      "C5:3 -:1",
    ],
    chords: [
      "C3 G3 D4",
      "G2 D3 A3",
      "C3 G3 D4",
      "D3 A3 E4",
      "A2 E3 G3",
      "C3 G3 D4",
      "G2 D3 A3",
      "C3 G3 D4",
    ],
    bridgeChords: [
      "C3 G3 D4",
      "A2 E3 G3",
      "C3 G3 D4",
      "D3 A3 E4",
      "G2 D3 A3",
      "C3 G3 D4",
      "G2 D3 A3",
      "C3 G3 D4",
    ],
    lead: "bronze",
    answer: "chime",
    elaborate: true,
    accompany: "pluck",
    pattern: [
      [0, 0],
      [2, 1],
      [3, 2],
    ],
    bass: "bronze",
    drone: true,
    droneVoice: "sho",
    drums: [
      [0, "frame", 40, 0.28, 2],
      [2, "wood", 64, 0.1],
      [3.5, "frame", 45, 0.12, 4],
    ],
  },
  {
    id: "zimbabwe-mbira",
    title: "Inside the great enclosure",
    subtitle:
      "Interlocking mbira over a round bass and gourd rattles; the melody hides inside the pattern.",
    place: "Great Zimbabwe, c. 1300",
    culture: "east-southern-african",
    years: [1000, 10001],
    evidence:
      "Documented: Shona mbira and hosho rattles from Portuguese accounts (dos Santos, 1609) and living practice; lamellophones in the Zambezi region are older. Their presence at Great Zimbabwe, the four-chord cycle and the tune are inference and fiction.",
    bpm: 210,
    meter: 6,
    key: "G, four-chord mbira cycle",
    melody: [
      "-:6",
      "-:3 B4:1 D5:1 E5:1",
      "G5:2 E5:1 D5:3",
      "-:6",
      "-:6",
      "-:3 D5:1 E5:1 G5:1",
      "A5:2 G5:1 E5:1 D5:2",
      "-:6",
    ],
    bridge: [
      "B5:3 A5:1 G5:2",
      "-:6",
      "E5:2 G5:1 E5:1 D5:2",
      "-:6",
      "B4:1 D5:1 E5:1 G5:3",
      "-:6",
      "A5:2 F#5:1 E5:1 D5:2",
      "-:6",
    ],
    chords: [
      "G2 D3 B3",
      "E2 B2 G3",
      "C3 G3 E4",
      "D3 A3 F#4",
      "G2 D3 B3",
      "E2 B2 G3",
      "C3 G3 E4",
      "D3 A3 F#4",
    ],
    bridgeChords: [
      "E2 B2 G3",
      "C3 G3 E4",
      "G2 D3 B3",
      "D3 A3 F#4",
      "E2 B2 G3",
      "C3 G3 E4",
      "G2 D3 B3",
      "D3 A3 F#4",
    ],
    lead: "kalimba",
    answer: "kalimba",
    accompany: "kalimba",
    pattern: [
      [0, 0],
      [1, 2],
      [1.5, 1],
      [2, 1],
      [3, 2],
      [4, 0],
      [4.5, 2],
      [5, 1],
    ],
    bass: "sub",
    groove: [
      "G2:2 -:1 D2:1 G2:2",
      "E2:2 -:1 B1:1 E2:2",
      "C2:2 -:1 G1:1 C2:2",
      "D2:2 -:1 A1:1 D2:1 F#2:1",
      "G2:2 -:1 D2:1 G2:2",
      "E2:2 -:1 B1:1 E2:2",
      "C2:2 -:1 G1:1 C2:2",
      "D2:2 -:1 A1:1 D2:1 F#2:1",
    ],
    bridgeGroove: [
      "E2:2 -:1 B1:1 E2:2",
      "C2:2 -:1 G1:1 C2:2",
      "G2:2 -:1 D2:1 G2:2",
      "D2:2 -:1 A1:1 D2:1 F#2:1",
      "E2:2 -:1 B1:1 E2:2",
      "C2:2 -:1 G1:1 C2:2",
      "G2:2 -:1 D2:1 G2:2",
      "D2:2 -:1 A1:1 D2:1 F#2:1",
    ],
    melodySections: [1, 2, 3],
    drums: [
      [0, "shaker", 80, 0.1],
      [1, "shaker", 80, 0.06],
      [2, "shaker", 80, 0.12],
      [3, "shaker", 80, 0.1],
      [4, "shaker", 80, 0.06],
      [5, "shaker", 80, 0.12],
      [0, "frame", 45, 0.26],
      [3, "frame", 50, 0.18],
      [4.5, "frame", 57, 0.1],
      [1.5, "wood", 80, 0.07, 2],
    ],
  },
  {
    id: "qusqu-wankar",
    title: "Stone steps at Qusqu",
    subtitle:
      "A great drum in half time, seed rattles, and panpipe phrases that come and go.",
    place: "Inka Cusco, c. 1480",
    culture: "andean",
    years: [500, 1600],
    evidence:
      "Documented: wankar and tinya drums, pinkillu and quena flutes, antara panpipes and pututu conch trumpets (Guaman Poma, surviving instruments). The pentatonic mode is inference from surviving panpipes; the tune is fiction.",
    bpm: 76,
    meter: 4,
    key: "D minor pentatonic",
    melody: [
      "-:4",
      "-:2 A4:1 C5:1",
      "D5:3 -:1",
      "-:4",
      "-:4",
      "-:2 C5:1 A4:1",
      "G4:1 A4:1 D4:2",
      "-:4",
    ],
    bridge: [
      "F5:2 D5:1 C5:1",
      "D5:4",
      "-:4",
      "-:2 A4:1 C5:1",
      "D5:2 F5:1 G5:1",
      "A5:3 -:1",
      "G5:1 F5:1 D5:1 C5:1",
      "D5:3 -:1",
    ],
    chords: Array(8).fill("D2 A2"),
    bridgeChords: Array(8).fill("D2 A2"),
    lead: "ney",
    answer: "ney",
    heterophony: true,
    accompany: "chime",
    pattern: [],
    bass: "frame",
    groove: [
      "D2:1.5 D2:.5 -:1 A1:1",
      "D2:1.5 D2:.5 -:1 A1:1",
      "D2:1.5 D2:.5 -:1 A1:1",
      "D2:1 -:.5 D2:.5 F2:1 A1:1",
      "D2:1.5 D2:.5 -:1 A1:1",
      "D2:1.5 D2:.5 -:1 A1:1",
      "D2:1.5 D2:.5 -:1 A1:1",
      "D2:1 -:.5 D2:.5 F2:1 A1:1",
    ],
    bridgeGroove: [
      "F2:1.5 F2:.5 -:1 C2:1",
      "F2:1.5 F2:.5 -:1 C2:1",
      "D2:1.5 D2:.5 -:1 A1:1",
      "D2:1 -:.5 D2:.5 F2:1 A1:1",
      "F2:1.5 F2:.5 -:1 C2:1",
      "F2:1.5 F2:.5 -:1 C2:1",
      "D2:1.5 D2:.5 -:1 A1:1",
      "D2:1 -:.5 D2:.5 F2:1 A1:1",
    ],
    melodySections: [1, 2, 3],
    drums: [
      [0.5, "frame", 62, 0.08],
      [1.5, "frame", 62, 0.08],
      [2.5, "frame", 62, 0.08],
      [3.5, "frame", 62, 0.08],
      [1, "shaker", 80, 0.08],
      [3, "shaker", 80, 0.08],
      [3.75, "wood", 76, 0.08, 2],
    ],
    mark: ["reed", 50],
  },
  {
    id: "onon-gallop",
    title: "Wind over the Onon",
    subtitle:
      "A throat-sung drone, a galloping drum, and overtones whistling above them.",
    place: "Mongol steppe, c. 1250",
    culture: "inner-eurasian",
    years: [800, 10001],
    evidence:
      "Documented: music at the Mongol court (William of Rubruck, 1254), frame drums, and bowed and plucked lutes. Throat singing and the horsehead fiddle are attested only later; their use here is inference. The overtone melody follows the drone's harmonic series, so C sits on the flat seventh harmonic.",
    bpm: 180,
    meter: 6,
    key: "D drone, harmonics 6–12",
    melody: [
      "-:6",
      "A4:2 D5:1 E5:3",
      "-:6",
      "F#5:2 E5:1 D5:3",
      "-:6",
      "A5:3 F#5:1 E5:2",
      "D5:6",
      "-:6",
    ],
    bridge: [
      "A5:4 F#5:2",
      "E5:3 D5:3",
      "-:6",
      "E5:2 F#5:1 A5:3",
      "A5:2 F#5:1 E5:1 D5:2",
      "C5:3 D5:3",
      "-:6",
      "D5:6",
    ],
    chords: Array(8).fill("D1 A1"),
    bridgeChords: Array(8).fill("D1 A1"),
    lead: "whistle",
    answer: "strings",
    heterophony: true,
    accompany: "strings",
    pattern: [],
    drone: true,
    droneVoice: "throat",
    melodySections: [1, 2, 3],
    drums: [
      [0, "frame", 45, 0.3],
      [1, "frame", 55, 0.1],
      [1.5, "frame", 55, 0.12],
      [3, "frame", 45, 0.26],
      [4, "frame", 55, 0.1],
      [4.5, "frame", 55, 0.12],
    ],
    // The seventh harmonic of D sits a third of a semitone below equal-tempered C.
    tuning: { 0: -31 },
  },
  {
    id: "cahokia-water-drum",
    title: "The mound at the river's bend",
    subtitle:
      "A water drum's steady pulse, gourd rattles, and a cane flute heard only now and then.",
    place: "Cahokia, c. 1100",
    culture: "other-indigenous-american",
    years: [500, 1600],
    evidence:
      "Documented: Mississippian rattles and flutes in the archaeological record; water drums and gourd rattles in later Southeastern ceremonial practice. Their pairing at Cahokia, the mode and the tune are inference and fiction.",
    bpm: 92,
    meter: 4,
    key: "A minor pentatonic",
    melody: [
      "-:4",
      "-:2 E5:1 G5:1",
      "A5:3 -:1",
      "-:4",
      "-:4",
      "-:2 G5:1 E5:1",
      "D5:1 E5:1 A4:2",
      "-:4",
    ],
    bridge: [
      "C5:2 D5:1 E5:1",
      "G5:2 E5:2",
      "-:4",
      "-:4",
      "A5:1 G5:1 E5:1 D5:1",
      "E5:4",
      "-:4",
      "-:4",
    ],
    chords: Array(8).fill("A2 E3"),
    bridgeChords: Array(8).fill("A2 E3"),
    lead: "flute",
    answer: "whistle",
    accompany: "chime",
    pattern: [],
    bass: "udu",
    groove: [
      "A2:1 A2:1 A2:1 A2:.5 G2:.5",
      "A2:1 A2:1 A2:1 A2:.5 G2:.5",
      "A2:1 A2:1 A2:1 A2:.5 G2:.5",
      "A2:1 A2:1 C3:1 E2:1",
      "A2:1 A2:1 A2:1 A2:.5 G2:.5",
      "A2:1 A2:1 A2:1 A2:.5 G2:.5",
      "A2:1 A2:1 A2:1 A2:.5 G2:.5",
      "A2:1 A2:1 C3:1 E2:1",
    ],
    bridgeGroove: [
      "C3:1 C3:1 C3:1 C3:.5 A2:.5",
      "C3:1 C3:1 C3:1 C3:.5 A2:.5",
      "A2:1 A2:1 A2:1 A2:.5 G2:.5",
      "A2:1 A2:1 C3:1 E2:1",
      "C3:1 C3:1 C3:1 C3:.5 A2:.5",
      "C3:1 C3:1 C3:1 C3:.5 A2:.5",
      "A2:1 A2:1 A2:1 A2:.5 G2:.5",
      "A2:1 A2:1 C3:1 E2:1",
    ],
    melodySections: [2, 3],
    drums: [
      [0, "shaker", 80, 0.08],
      [0.5, "shaker", 80, 0.04],
      [1, "shaker", 80, 0.08],
      [1.5, "shaker", 80, 0.04],
      [2, "shaker", 80, 0.08],
      [2.5, "shaker", 80, 0.04],
      [3, "shaker", 80, 0.08],
      [3.5, "shaker", 80, 0.04],
    ],
  },
  {
    id: "amarna-sistrum",
    title: "Sistrum at Akhetaten",
    subtitle:
      "A harp ostinato, sistra and ivory clappers; a reed flute answers from across the court.",
    place: "Amarna, New Kingdom Egypt, c. 1350 BCE",
    culture: "north-african-west-asian",
    years: [-3000, -30],
    evidence:
      "Documented: Amarna-period reliefs and tomb paintings show harps, lutes, end-blown flutes, sistra, clappers and frame drums. Egyptian tunings are unknown; the pentatonic mode, ostinato and tune are fiction.",
    bpm: 96,
    meter: 4,
    key: "D pentatonic (D E F A C)",
    melody: [
      "-:4",
      "-:4",
      "-:2 A4:1 C5:1",
      "D5:4",
      "-:4",
      "-:4",
      "-:2 F4:1 E4:1",
      "D4:4",
    ],
    bridge: [
      "A4:2 C5:1 D5:1",
      "E5:3 -:1",
      "-:4",
      "D5:1 C5:1 A4:2",
      "F4:2 A4:2",
      "-:4",
      "E4:1 F4:1 A4:1 C5:1",
      "D5:3 -:1",
    ],
    chords: Array(8).fill("D2 A2"),
    bridgeChords: Array(8).fill("D2 A2"),
    lead: "ney",
    answer: "harp",
    accompany: "harp",
    pattern: [],
    bass: "harp",
    groove: [
      "D3:.5 A3:.5 D4:.5 A3:.5 F3:.5 A3:.5 E3:.5 A3:.5",
      "D3:.5 A3:.5 D4:.5 A3:.5 F3:.5 A3:.5 E3:.5 A3:.5",
      "C3:.5 A3:.5 C4:.5 A3:.5 F3:.5 A3:.5 E3:.5 A3:.5",
      "D3:.5 A3:.5 D4:.5 A3:.5 F3:.5 A3:.5 E3:.5 A3:.5",
      "D3:.5 A3:.5 D4:.5 A3:.5 F3:.5 A3:.5 E3:.5 A3:.5",
      "D3:.5 A3:.5 D4:.5 A3:.5 F3:.5 A3:.5 E3:.5 A3:.5",
      "C3:.5 A3:.5 C4:.5 A3:.5 F3:.5 A3:.5 E3:.5 A3:.5",
      "D3:.5 A3:.5 D4:.5 A3:.5 -:2",
    ],
    melodySections: [2, 3],
    drums: [
      [1, "sistrum", 80, 0.12],
      [3, "sistrum", 80, 0.12],
      [0.5, "sistrum", 80, 0.05],
      [2.5, "sistrum", 80, 0.05],
      [1.5, "wood", 78, 0.1],
      [3.5, "wood", 78, 0.1],
      [0, "frame", 45, 0.28],
      [2.75, "frame", 50, 0.14],
    ],
  },
];

export const anywhereThemes = layeredThemes.filter((t) => t.anywhere);

export function culturalMusic(
  culture: CultureId,
  year: number,
  location?: { lon: number; lat: number },
) {
  // These gazetteer labels miss Hawaiʻi and the Ethiopian highlands.
  if (
    location &&
    location.lon >= -161 &&
    location.lon <= -154 &&
    location.lat >= 18 &&
    location.lat <= 23
  )
    culture = "australian-pacific";
  else if (
    location &&
    location.lon >= 33 &&
    location.lon <= 43 &&
    location.lat >= 3 &&
    location.lat <= 15
  )
    culture = "east-southern-african";
  const direct = [...culturalThemes, ...layeredThemes].filter(
    (t) =>
      [t.culture].flat().includes(culture) &&
      year >= t.years[0] &&
      year <= t.years[1] &&
      !(location && t.lon &&
        (location.lon < t.lon[0] || location.lon > t.lon[1])) &&
      !(location && t.lat &&
        (location.lat < t.lat[0] || location.lat > t.lat[1])),
  );
  // From 1900 music turns over within a lifetime: a place with pieces from its own century leads with those.
  const recent = direct.filter((t) => year >= 1900 && year - t.years[0] <= 100);
  if (year >= 1900 && recent.length < 3)
    recent.push(
      ...layeredThemes.filter(
        (t) =>
          t.abroad && year >= t.abroad[0] && year <= t.abroad[1] &&
          !recent.includes(t),
      ),
    );
  return {
    direct,
    current: recent.length ? recent : direct,
    family: [...direct, ...anywhereThemes],
  };
}

export interface Placed {
  id: string;
  hours?: [number, number];
  rain?: boolean;
  town?: boolean;
}

/** Play the regional pieces that fit the moment, rest on two shared pieces, then play them again. */
export class MusicRotation {
  private played = new Set<string>();
  private rest = 0;
  private sharedRemaining: { id: string }[] = [];
  constructor(
    private local: readonly Placed[],
    private shared: readonly { id: string }[],
  ) {}
  nextLocal(previous?: string, fits: (t: Placed) => boolean = () => true) {
    if (this.rest > 0) return;
    const fitting = this.local.filter(fits);
    const choices = fitting.filter(
      (t) => !this.played.has(t.id) && t.id !== previous,
    );
    if (!choices.length) return;
    const chosen = choices[Math.floor(Math.random() * choices.length)];
    this.played.add(chosen.id);
    if (fitting.every((t) => this.played.has(t.id))) {
      this.played.clear();
      this.rest = 2;
    }
    return chosen.id;
  }
  nextShared(previous?: string): string {
    this.rest--;
    if (!this.sharedRemaining.length) this.sharedRemaining.push(...this.shared);
    const choices = this.sharedRemaining.filter((t) => t.id !== previous);
    if (!choices.length) {
      this.sharedRemaining.splice(
        0,
        this.sharedRemaining.length,
        ...this.shared.filter((t) => t.id !== previous),
      );
      choices.push(...this.sharedRemaining);
    }
    const chosen = choices[Math.floor(Math.random() * choices.length)];
    this.sharedRemaining.splice(
      this.sharedRemaining.findIndex((t) => t.id === chosen.id),
      1,
    );
    return chosen.id;
  }
  next(previous?: string, fits?: (t: Placed) => boolean): string {
    return this.nextLocal(previous, fits) ?? this.nextShared(previous);
  }
}
