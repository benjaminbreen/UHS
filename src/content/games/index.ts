import type { CharacterScope } from "../characters/context-types";
import { matchesCharacterScope } from "../characters/resolve";
import type { WorldSetting } from "../geography/types";
import type { VenueKind } from "../venues/types";
import type { Side } from "../../core/games/knucklebones";

type Lines = readonly (readonly [string, string])[];

/** A game played for money at a table, where and when it was the game, and how sure we are of its rules. */
export type TableGame = {
  id: string;
  engine: "knucklebones" | "ur" | "chohan" | "hazard" | "tables" | "oware";
  title: string;
  aka: string;
  scope: CharacterScope;
  /** The venues it is played in here. */
  kinds: readonly VenueKind[];
  /** Also played sitting on the ground in streets and squares, where passers-by can join. */
  open?: boolean;
  /** Knucklebones only: how the pot is won, and what the best throw is called. */
  rule?: "most" | "augustus";
  best?: string;
  /** Someone at the table may be throwing weighted bones. */
  cheat?: boolean;
  /** Opponents at the table besides the player. */
  seats: number;
  sides?: readonly (readonly [Side, string, string])[];
  lines: Lines;
  evidence: Lines;
};

const SIDES = [
  [1, "One", "the narrow notched side"],
  [3, "Three", "the broad bulging side"],
  [4, "Four", "the broad hollow side"],
  [6, "Six", "the narrow twisted side"],
] as const;

// First match wins.
export const tableGames: readonly TableGame[] = [
  {
    id: "ur",
    engine: "ur",
    title: "Twenty squares",
    aka: "the Royal Game of Ur",
    // Boards from the graves at Ur, c. 2600 BCE, to the Babylonian tablet of 177 BCE; boards are cut into
    // the gate bulls at Khorsabad, where the guards sat.
    scope: { years: [-2600, 100], bounds: [34, 28, 58, 38] },
    kinds: ["tavern", "gaming-house"],
    // Boards scratched into pavements and gate stones, at Ur and at Khorsabad.
    open: true,
    seats: 1,
    lines: [
      ["Throw", "Four three-sided dice, two tips of each marked. Count the marked tips that land up: 0 to 4."],
      ["Race", "Bring all seven pieces along your row, up the shared middle and off the far end. You need the exact throw to bear off."],
      ["Take", "Land on their piece in the middle row to send it back to the start."],
      ["Rosettes", "Landing on a rosette gives you another throw. The middle rosette is safe: no one can be taken there."],
    ],
    evidence: [
      ["Documented", "The board and pieces, from graves at Ur around 2500 BCE, and a Babylonian tablet of 177 BCE describing play, read by Irving Finkel."],
      ["Inference", "The route and the rosette rules follow Finkel. Other scholars route pieces differently."],
      ["Our guess", "The tablet mentions betting, but not clearly how. Here you just stake on the game."],
    ],
  },
  {
    id: "knucklebones-greek",
    engine: "knucklebones",
    title: "Knucklebones",
    aka: "astragaloi",
    scope: { years: [-800, -30], bounds: [19, 22, 40, 45] },
    kinds: ["gaming-house", "tavern"],
    open: true,
    rule: "most",
    best: "Aphrodite",
    cheat: true,
    seats: 3,
    sides: SIDES,
    lines: [
      ["Aphrodite", "All four sides different. Beats any other throw."],
      ["The Dog", "Four ones. The worst throw there is."],
      ["Most throw", "Otherwise add up the sides. Highest takes the pot; a tie at the top leaves it for the next round."],
      ["Weighted bones", "Someone at this table may be cheating. Watch what they throw."],
    ],
    evidence: [
      ["Documented", "Four bones, the values 1, 3, 4 and 6, and the named throws Aphrodite and the Dog. Loaded bones are found at ancient sites."],
      ["Our reconstruction", "The 'most throw' pot game as a gaming house would run it."],
    ],
  },
  {
    id: "knucklebones-roman",
    engine: "knucklebones",
    title: "Knucklebones",
    aka: "tali",
    scope: { years: [-300, 500], bounds: [-10, 24, 45, 56] },
    kinds: ["gaming-house", "tavern"],
    open: true,
    rule: "augustus",
    best: "Venus",
    seats: 3,
    sides: SIDES,
    lines: [
      ["Pay in", "For every bone that lands on one or six, put a coin in the pool."],
      ["Venus", "All four sides different takes the whole pool."],
      ["The Dog", "Four ones: four coins in, and nothing back."],
    ],
    evidence: [
      ["Documented", "Augustus describes this game in a letter quoted by Suetonius: a coin in the pool for each bone showing the dog or the six, the whole pool to whoever threw Venus."],
      ["Our reconstruction", "Playing it for small coins in a cookshop's back room. Augustus played at home, for high stakes."],
    ],
  },
  {
    id: "chohan",
    engine: "chohan",
    title: "Chō-han",
    aka: "even or odd",
    scope: { years: [1600, 1900], bounds: [128, 30, 146, 46] },
    kinds: ["gaming-house"],
    open: true,
    // The dealer and one other player; the player makes a third.
    seats: 2,
    lines: [
      ["The cup", "The dealer shakes two dice in a cup and turns it down on the mat."],
      ["Call", "Bet chō, an even total, or han, an odd one. The cup comes up and the dice decide."],
      ["Win", "A right call pays your stake. The house keeps a coin from any win of five or more."],
    ],
    evidence: [
      ["Documented", "Edo-period gamblers (bakuto) ran chō-han in rented rooms and temple halls, where the town magistrate had no authority. The dealer, often stripped to the waist to show he hid nothing, threw two dice in a cup. The house took a cut of the winnings, called terasen, 'temple money'."],
      ["Inference", "Playing it outdoors. Gambling was banned and raided, but labourers and porters diced wherever there was a corner out of sight."],
      ["Our guess", "The size of the house's cut, which varied from den to den."],
    ],
  },
  {
    id: "hazard",
    engine: "hazard",
    title: "Hazard",
    aka: "dice against a main",
    scope: { years: [1250, 1800], bounds: [-11, 35, 30, 60] },
    kinds: ["gaming-house"],
    open: true,
    seats: 1,
    lines: [
      ["Main", "Call a number from 5 to 9 and stake against the other player."],
      ["First throw", "Throw your main and you win (a nick). Throw 2 or 3 and you lose. 11 wins with a main of 7; 12 wins with 6 or 8; otherwise 11 or 12 loses."],
      ["Chance", "Any other number becomes your chance. Throw on until it comes again and you win, or your main comes and you lose."],
    ],
    evidence: [
      ["Documented", "Hazard was the dice game of medieval and early modern Europe, from Chaucer's Pardoner's Tale to the London clubs of the 1700s. Charles Cotton's Compleat Gamester (1674) sets out these rules with two dice."],
      ["Inference", "Using Cotton's rules before 1600. Alfonso X's Book of Games (1283) describes an older form, azar, played with three dice."],
      ["Our reconstruction", "One player against one, staking on each main, instead of a table of setters."],
    ],
  },
  {
    id: "nard",
    engine: "tables",
    title: "Nard",
    aka: "nardshir, the game of tables",
    // Persia, Iraq, the Levant, Egypt and Arabia; Central Asia to the Indus.
    scope: { years: [400, 1900], bounds: [25, 12, 72, 42] },
    kinds: ["tavern", "gaming-house"],
    open: true,
    seats: 1,
    lines: [
      ["Race", "Bring all fifteen of your men round the board into your home quarter, then bear them off. The first to bear off all fifteen wins."],
      ["Dice", "Throw two dice and move a man for each. Doubles play four times. You must use both dice if you can."],
      ["Points", "Two or more men hold a point; the other side can't land there. A lone man is a blot: land on it and it goes to the bar, to come in again from the start."],
    ],
    evidence: [
      ["Documented", "A Middle Persian text, the Explanation of Chess and Nard, credits nard's invention to the Sasanian minister Wuzurgmihr. Nard was played across the Abbasid world, and jurists and hadith collections condemned it, which shows how common it was."],
      ["Inference", "The board of twenty-four points and fifteen men a side, from later Persian and Arabic play."],
      ["Our guess", "The opening layout and the rule that both dice must be used are today's backgammon. Early rules are not recorded."],
    ],
  },
  {
    id: "tables",
    engine: "tables",
    title: "Tables",
    aka: "tabula, the ancestor of backgammon",
    scope: { years: [1100, 1700], bounds: [-11, 35, 30, 60] },
    kinds: ["tavern"],
    seats: 1,
    lines: [
      ["Race", "Bring all fifteen of your men round the board into your home quarter, then bear them off. The first to bear off all fifteen wins."],
      ["Dice", "Throw two dice and move a man for each. Doubles play four times. You must use both dice if you can."],
      ["Points", "Two or more men hold a point; the other side can't land there. A lone man is a blot: land on it and it goes to the bar."],
    ],
    evidence: [
      ["Documented", "Tables boards and men survive from across medieval Europe, and Alfonso X's Book of Games (1283) gives over a dozen versions of the game."],
      ["Our guess", "This is today's backgammon, one version among many; the name backgammon is first recorded in the 1630s."],
    ],
  },
  {
    id: "oware",
    engine: "oware",
    title: "Oware",
    aka: "mancala, sowing seeds",
    // Africa south of the Sahara, and the Horn.
    scope: { years: [600, 1950], bounds: [-18, -35, 52, 18] },
    kinds: ["tavern"],
    open: true,
    seats: 1,
    lines: [
      ["Sow", "Pick up all the seeds in one of your pits and drop them one by one into the pits that follow, anticlockwise."],
      ["Take", "If your last seed makes two or three in one of their pits, take them, and any 2s and 3s just before it on their side."],
      ["Feed", "If they have no seeds, you must give them some if you can. Taking every seed they have takes nothing."],
      ["Win", "Take 25 of the 48 seeds."],
    ],
    evidence: [
      ["Documented", "Two-row sowing games are played across Africa, and boards cut in rock at Aksum and elsewhere in Ethiopia may date to the first millennium CE. European visitors to the Gold Coast describe oware in the 1600s."],
      ["Inference", "The Abapa rules, recorded among the Akan in the 1900s, played here for every region and century in this range."],
      ["Our guess", "Staking coin on it. Most play was for pride."],
    ],
  },
];

export function tableGameFor(setting: WorldSetting | undefined, kind: VenueKind | undefined): TableGame | undefined {
  if (!setting || !kind) return;
  return tableGames.find((g) => g.kinds.includes(kind) && matchesCharacterScope(g.scope, setting));
}

/** What people sit down to in the street here, if anything. */
export function openGameFor(setting: WorldSetting | undefined): TableGame | undefined {
  return setting && tableGames.find((g) => g.open && matchesCharacterScope(g.scope, setting));
}
