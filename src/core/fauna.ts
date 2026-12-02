import type { Point, Position } from "./types";

export const faunaStates = [
  "idle",
  "rest",
  "forage",
  "graze",
  "wander",
  "flee",
  "stalk",
  "chase",
  "pounce",
  "carry",
  "dig",
  "perch",
  "takeoff",
  "flight",
  "approach",
  "landing",
  // Drawn, never decided: a swimmer on water paddles, or upends to feed;
  // mounts trot and rear on command.
  "swim",
  "dabble",
  "trot",
  "rear",
  // Drawn and decided: the threat before an attack (a bear up on its hind
  // legs, a cobra's hood, a rattle) and an ambusher showing only its eyes.
  "warn",
  "lurk",
] as const;

export type FaunaState = (typeof faunaStates)[number];
export const aerialStates = new Set<FaunaState>([
  "takeoff",
  "flight",
  "approach",
  "landing",
]);

/** One animal's cell and facing, numbered as for actors: 0 north, 1 east,
 * 2 south, 3 west. Side-view species only ever hold 1 or 3. */
export type FaunaMember = {
  purchase?: number;
  x: number;
  y: number;
  direction: 0 | 1 | 2 | 3;
  /** Stable within the group, so a death does not renumber the rest. Absent
   * until the engine first sees the animal, like `tier` and `hp`. */
  n?: number;
  tier?: "weak" | "ordinary" | "strong" | "very-strong" | "legendary";
  hp?: number;
  /** The cell it has just left, which its body is still crossing: solid to
   * the player until the clock passes `until`. */
  trail?: { x: number; y: number; until: number };
  /** Someone walked into it: until then it keeps moving away from there. */
  shy?: { x: number; y: number; until: number };
  /** Clock until which a blow has it reeling: it does not move. */
  stun?: number;
  /** Struck by a poisoned dart: the clock at which it drops. */
  poisoned?: number;
  /** A calf in its mother's herd, drawn small, with the member number of its
   * mother. Species with young art of their own have a group of young instead. */
  young?: boolean;
  mother?: number;
  /** Clock until which it carries the mud of a wallow, drying as it goes. */
  muddy?: number;
  /** Legendaries only: "the grey boar of the ford". */
  name?: string;
  /** Art to show instead of the group's, while this one is doing something
   * the rest are not: pawing the ground, running in. */
  pose?: FaunaState;
  /** Lying up in cover: not seen until someone is almost on it. */
  hidden?: boolean;
};

/** One animal's attack on the player, a phase at a time. `dir` is fixed when
 * the run starts, which is what makes a sidestep work. */
export type FaunaAttack = {
  n: number;
  phase: "windup" | "charge" | "recover";
  until: number;
  dir?: { x: number; y: number };
  from?: { x: number; y: number };
  /** Cells run so far. */
  ran?: number;
};

/** One simulation decision drives every member; members keep their own cells
 * so a person can corner one. */
export type FaunaGroup = {
  market?: string;
  id: string;
  speciesId: string;
  members: FaunaMember[];
  /** The leader's cell; other members keep near it. */
  pos: Position;
  home: Position;
  homeRadius: number;
  state: FaunaState;
  target?: Position;
  nextDecisionAt: number;
  /** Steps banked between ticks: a pace under one waits, over one hurries. */
  stride: number;
  /** Clock at which the current state began. */
  since: number;
  /** Something has been noticed: the clock at which the group will act on it.
   * Until then it has its head up, watching. Cleared when the threat goes. */
  alarm?: number;
  /** How hard the last fright was, 0 to 1. It sets the pace of the run and
   * eases off once whatever caused it has gone. */
  panic?: number;
  /** What it ran from, when that is no longer anything it can see: the place
   * the herd next to it bolted from, or where it was struck. */
  fright?: Position;
  /** Seconds of hard running banked. A blown animal cannot keep the pace up. */
  hard?: number;
  /** Hunters: the clock after which this group hunts again. A kill feeds a
   * pack for the best part of a day. */
  fedUntil?: number;
  /** Hunters: the group being hunted, held between ticks so a pack does not
   * swap quarry whenever another herd drifts closer. */
  quarry?: string;
  /** A pounce that landed: the animal held under the paws until the next
   * tick, when it is taken. */
  catching?: { group: string; n: number };
  /** The species of what it is taking home in its jaws. */
  carrying?: string;
  /** The last member number handed out. */
  serial?: number;
  /** Clock until which the group runs from people because one of them hit it.
   * Kept animals need this: nothing else makes a sheep bolt from its herder. */
  hurtUntil?: number;
  /** Clock until which the group means the player harm. */
  provoked?: number;
  /** A named man-eater a plot has loosed: it hunts people, not game. */
  maneater?: { name: string; plot?: string };
  /** A raider a plot has loosed on someone's stock: the pen it is making for. */
  stockRaid?: { at: Position; plot?: string; night?: boolean; repelled?: number; took?: number };
  /** Clock until which the group is warning the player off before it comes. */
  warning?: number;
  /** A snake's place to lie up or bask, and the way it is going there. */
  refuge?: Point;
  /** Clock until which a snake that chose to stand its ground keeps to it. */
  holds?: number;
  /** Clock until which it is creeping up on the player to take them. */
  stalking?: number;
  /** Until when a hunt that came to nothing is not tried again. */
  balked?: number;
  /** Until when a hunter that found no way round does not search again. */
  unrouted?: number;
  /** A dog gone mad: no warning, no fear, and it bites whoever is near. */
  rabid?: boolean;
  attack?: FaunaAttack;
  /** Packs: how far round the ring they have worked, in eighths of a turn. */
  ring?: number;
  /** A wayfarer's pack animals: each walks its own day, `${id}-${n}`, behind
   * the party, rather than deciding anything. */
  train?: boolean;
  /** Kept animals: who tends them, which gate they pass, where they graze. */
  draft?: boolean;
  hitch?: string;
  /** Tied to a hitching post by a rider; stays calm there until untied. */
  tethered?: string;
  /** Pinned build/coat (e.g. a hired or dismounted mount). */
  form?: string;
  coat?: string;
  owner?: string;
  /** A hunting dog: it keeps to its owner and runs down game near them. */
  hound?: boolean;
  /** A yard dog whose owner went indoors: where it waits for them, and since when. */
  waiting?: { x: number; y: number; since: number };
  gateId?: string;
  pasture?: Position;
  /** Burrowers: clock until which they are down the hole, out of sight.
   * Housed poultry use it too, for the night indoors. */
  burrowed?: number;
  /** Poultry with a henhouse, cattle with a byre: its place id, and a cell
   * under its roof where the animals are kept while they are indoors. */
  house?: string;
  roost?: Position;
  /** The keeper has shut the henhouse: the flock stays in until let out. */
  shut?: boolean;
  /** Eggs waiting in the nest boxes, and the day they were last laid. */
  eggs?: number;
  laid?: number;
  /** Housed cattle: milk waiting to be drawn, and the day the manger was last filled. */
  milk?: number;
  fed?: number;
  /** Young: the group of the adults they keep to. */
  follows?: string;
  /** Kept stock: the way worked out to its target, round the crops. */
  route?: Point[];
  /** Being brought in: home through the open gate rather than out of it. */
  fold?: boolean;
  /** Come down on a crop: the cell it went for, and how it has gone. */
  raid?: {
    x: number;
    y: number;
    since: number;
    eaten: number;
    /** Clock it was put up, by a person or by having had its fill. */
    left?: number;
  };
};
