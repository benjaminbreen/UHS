/** Procedural cast of officials, clerks, legislators, archivists, guards, and petitioners for government complexes. */
import type { SewerPerson } from "../sewers/types";

const ANY = { years: [-2600, 2100] as [number, number] };
const alone: readonly [number, number, number] = [0.7, 0.25, 0.05];
const pair: readonly [number, number, number] = [0.35, 0.45, 0.2];

const mk = (
  id: string,
  label: string,
  dress: string,
  doing: string,
  manner: SewerPerson["manner"],
  lines: string[],
  more: Partial<SewerPerson> & { note: string },
): SewerPerson => ({
  id,
  scope: ANY,
  label,
  dress,
  doing,
  manner,
  lines,
  party: alone,
  women: 0.3,
  weight: 1,
  basis: "inferred",
  ...more,
});

export const govPeople: readonly SewerPerson[] = [
  mk("gov-official", "State Minister", "statesman", "Reviewing state dispatches", "work", [
    "The treasury report is late again — every department blames the post.",
    "Keep the outer corridor clear; the delegation arrives on the hour.",
    "A law takes ten minutes to pass and ten years to enforce.",
    "If you have a petition, leave it with the secretary in the archive wing.",
  ], { ages: [34, 68], women: 0.2, party: pair, note: "Senior state officials conducting ministry business across eras." }),
  mk("gov-deputy", "Council Deputy", "statesman", "Debating a public motion", "work", [
    "We have three amendments on the river works before the afternoon vote.",
    "Every district wants its own bridge, and nobody wants the bridge tax.",
    "Step into the assembly hall if you want to hear how the debate turns.",
    "Half the real bargains are struck right here in the corridor.",
  ], { ages: [28, 66], women: 0.25, party: pair, note: "Legislators, council deputies, and civic magistrates." }),
  mk("gov-clerk", "Chancery Clerk", "civil-servant", "Copying official decrees", "work", [
    "Three copies of every decree: one for the seal, one for the archive, one for the province.",
    "Watch your elbow — the ink on the harbour ledger is still wet.",
    "Bring the wax stamp over if you're helping at the archive desk.",
    "Every boundary dispute from thirty years ago eventually lands back on my table.",
  ], { ages: [20, 58], women: 0.35, note: "Administrative clerks maintaining tax rolls, seals, and petitions." }),
  mk("gov-archivist", "Keeper of Records", "scholar", "Indexing the state rolls", "work", [
    "Damp is the true enemy of every empire — it eats the tax rolls before armies ever do.",
    "We hold census lists, treaty copies, and water-rights deeds going back generations.",
    "Careful with the sealed scrolls on the north bench; the cords are brittle.",
    "Everything the state promised is written down somewhere in this room.",
  ], { ages: [30, 72], women: 0.3, note: "Keepers of state archives, tabularia, and codex houses." }),
  mk("gov-scribe", "Royal Scribe", "scribe", "Tallying tribute ledgers", "work", [
    "Every bushel of grain from the valley is tallied twice before the seal goes on.",
    "Fresh reed pens and red ink for the headings — black for the tallies.",
    "The overseer wants the flood-gauge reading entered before noon.",
    "A scribe who miscounts the tribute answers to the vizier by sunset.",
  ], { ages: [22, 62], women: 0.15, note: "Royal and imperial scribes keeping census and tribute accounts." }),
  mk("gov-guard", "Ceremonial Guard", "soldier", "Standing watch at the doors", "lookout", [
    "Keep to the public gallery and mind the rope.",
    "State business is in session — keep your voice down in the rotunda.",
    "Quiet shift today, apart from two petitioners arguing on the steps.",
    "Stand clear of the main doors when the bell sounds.",
  ], { ages: [20, 44], women: 0.1, note: "Precinct sentries and ceremonial guards watching state thresholds." }),
  mk("gov-petitioner", "Citizen Petitioner", "merchant", "Waiting with a petition", "explore", [
    "I walked from the lower quarter to get a single stamp on a guild charter.",
    "They sent me from the treasury to the archive, and now back to the hall.",
    "Grand marble ceilings don't make the queue move any faster.",
    "At least the gardens outside are open to everyone.",
  ], { ages: [24, 65], women: 0.45, party: pair, note: "Citizens and guild delegations visiting government precincts with petitions." }),
  mk("gov-journalist", "Press Correspondent", "journalist", "Taking notes in the gallery", "explore", [
    "Watch who walks out of the chamber together — that tells you how the vote went.",
    "My editor wants two columns on the budget debate before the evening press.",
    "Half the clerks in here know more than the ministers they work for.",
    "The public gallery fills up fast whenever taxes are on the docket.",
  ], { ages: [22, 54], women: 0.35, note: "Parliamentary reporters and correspondents following public business." }),
  mk("gov-priest-official", "Temple Steward", "high-priest", "Overseeing sacred stores", "work", [
    "The sacred offerings and the royal grain stores are weighed on the same balance.",
    "Keep your sandals clean on the inner sanctuary flags.",
    "Incense goes to the braziers at dawn, noon, and the cool of evening.",
    "The scribes in the House of Life copy both prayers and river measurements.",
  ], { ages: [30, 68], women: 0.25, note: "Priest-administrators in ancient sacred-royal precincts." }),
  mk("gov-treasurer", "Treasury Officer", "banker", "Checking bullion tallies", "work", [
    "Two keys for the strongbox, and both tallies signed in ink before locking up.",
    "Customs dues from the port kept us balanced this quarter.",
    "Every grand building you see outside was paid for one copper at a time.",
    "Check the weights on the assay table before you sign off on a shipment.",
  ], { ages: [32, 66], women: 0.2, note: "Treasury and revenue officers auditing state funds." }),
];
