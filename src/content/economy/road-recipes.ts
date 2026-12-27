import type { SeasonId } from "../../core/season";
import type { Recipe } from "./recipes";

// The days of the carriers, drivers, sailors and estate work, and of the
// country trades in characters/country-work.ts.

const SOUTH_ASIA = [60, 5, 97, 37] as const;
const EAST_ASIA = [100, 18, 146, 46] as const;
const JAPAN = [129, 30, 146, 46] as const;
const CHINA = [100, 18, 125, 42] as const;
/** Everywhere honeybees were kept before the Europeans took them to the Americas. */
const OLD_WORLD = [-30, -40, 180, 75] as const;
const hives = (seasons: SeasonId[]) => [{ seasons, bounds: OLD_WORLD }, { seasons, years: [1620, 10001] as const }];
const PACIFIC = [{ bounds: [130, -50, 180, 30] as const }, { bounds: [-180, -50, -110, 30] as const }];
const BASQUE = [-6, 42.5, -1, 44] as const;
const NEW_ENGLAND = [-74, 40, -66, 47] as const;
const ARCTIC = [-80, 58, -12, 84] as const;
const GULF = [47, 22, 57.5, 30.5] as const;
const MANNAR = [77.5, 7.5, 80.5, 10] as const;
const KERALA = [74, 8, 78.5, 13] as const;
const TIMBER_FORESTS = [88, 10, 105, 28.5] as const;
const THAILAND = [97, 5, 106, 21] as const;

export const roadRecipes: Recipe[] = [
  {
    ids: ["woodcutter"],
    rises: 5, skill: "woodcraft", wiki: ["Lumberjack", "Coppicing"], rate: 0.9,
    day: [
      // Felling waited for the sap to fall: autumn and winter.
      { title: "Felling in the woods", when: { seasons: ["autumn", "winter"] }, steps: [
        { name: "walk", task: "Sharpen the axe and walk out to the trees marked for felling", at: "wild", label: "the woods", scene: "walk", hours: 1 },
        { name: "fell", task: "Fell the trees and lop off the branches", at: "wild", label: "the woods", scene: "gather", hours: 4 },
        { name: "haul", task: "Drag the logs out and tie the brushwood in bundles", at: "yard", scene: "haul", hours: 2 },
      ] },
      // Oak bark for the tanners came off in spring, when the sap made it peel.
      { title: "Peeling bark for the tanners", when: { seasons: ["spring"], bounds: [-10, 36, 40, 62] }, steps: [
        { name: "walk", task: "Walk out to the oaks being felled this spring", at: "wild", label: "the woods", scene: "walk", hours: 1 },
        { name: "peel", task: "Strip the bark in long pieces with the barking iron", at: "wild", label: "the woods", scene: "gather", hours: 4 },
        { name: "stack", task: "Stack the bark to dry for the tanner's cart", at: "yard", scene: "haul", hours: 2 },
      ] },
      { title: "Splitting and selling firewood", when: { seasons: ["spring", "summer"] }, steps: [
        { name: "split", task: "Saw the seasoned logs and split them for the fire", at: "yard", scene: "craft", hours: 3 },
        { name: "bundle", task: "Tie the firewood into loads", at: "yard", scene: "craft", hours: 1 },
        { name: "sell", task: "Take the firewood round to sell", at: "client", client: true, scene: "haul", hours: 3 },
      ] },
    ],
  },
  {
    ids: ["beekeeper"],
    rises: 6, skill: "animals", wiki: ["Beekeeping", "Skep", "Stingless bee"], rate: 1.1,
    day: [
      { title: "Watching for swarms", when: hives(["spring"]), steps: [
        { name: "open", task: "Open the hives and see which came through the winter", scene: "tend", hours: 2 },
        { name: "swarm", task: "Watch for swarms and shake them into an empty hive", at: "wild", label: "the trees by the hives", scene: "gather", hours: 3 },
        { name: "clean", task: "Scrape out the dead bees and old comb", scene: "craft", hours: 1 },
      ] },
      { title: "Taking the honey", when: hives(["summer"]), steps: [
        { name: "smoke", task: "Smoke the bees quiet", scene: "tend", hours: 1 },
        { name: "cut", task: "Cut out the full combs and leave the bees enough", scene: "gather", hours: 3 },
        { name: "strain", task: "Crush the combs and strain the honey into jars", at: "home", scene: "cook", hours: 3 },
      ] },
      { title: "Wax and honey for sale", when: hives(["autumn"]), steps: [
        { name: "feed", task: "Check the weak hives and feed them for the winter", scene: "tend", hours: 2 },
        { name: "wax", task: "Melt the old comb down into cakes of wax", at: "home", scene: "cook", hours: 2 },
        { name: "sell", task: "Sell honey and wax at the market", at: "market", scene: "market", hours: 3 },
      ] },
      { title: "Making hives", when: hives(["winter"]), steps: [
        { name: "make", task: "Make new hives for the spring swarms", at: "home", scene: "craft", hours: 4 },
        { name: "wrap", task: "Check the hives are dry and sheltered from the wind", scene: "tend", hours: 1 },
        { name: "sell", task: "Sell wax to the candle-maker", at: "market", scene: "market", hours: 2 },
      ] },
      // The Maya kept stingless bees in hollow logs under the eaves, with
      // ceremonies for the bee gods.
      { title: "Tending the log hives", when: { bounds: [-92, 14, -86, 22] }, steps: [
        { name: "check", task: "Check the hollow-log hives hanging under the eaves", scene: "tend", hours: 2 },
        { name: "open", task: "Unplug the end of a log and cut out the honey pots", scene: "gather", hours: 2 },
        { name: "strain", task: "Strain the honey and set some aside for the bee ceremony", at: "home", scene: "cook", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["planter"],
    rises: 6, skill: "trade", wiki: ["Plantation", "Plantation economy"], rate: 2,
    day: [
      { title: "Riding round the cane", when: { bounds: [-90, -25, -34, 28] }, steps: [
        { name: "ride", task: "Ride out to the cane fields with the overseer", at: "field", scene: "walk", hours: 3 },
        { name: "mill", task: "Look over the mill and the boiling house", at: "yard", label: "the boiling house", scene: "talk", hours: 2 },
        { name: "accounts", task: "Go over the accounts and write to your merchant in the home port", at: "home", scene: "craft", hours: 2 },
      ] },
      { title: "Riding round the crop", when: { bounds: [-95, 25, -75, 40] }, steps: [
        { name: "ride", task: "Ride the fields with the overseer and look at the crop", at: "field", scene: "walk", hours: 3 },
        { name: "report", task: "Hear the overseer's report on the enslaved workers and the work done", at: "yard", scene: "talk", hours: 1 },
        { name: "factor", task: "Settle prices for the season's crop with your agent", at: "market", scene: "talk", hours: 2 },
      ] },
      { title: "Walking the estate", when: { bounds: [75, -11, 125, 30], years: [1820, 1975] }, steps: [
        { name: "walk", task: "Walk the gardens with the field supervisor", at: "field", scene: "walk", hours: 3 },
        { name: "weigh", task: "Watch the day's leaf weighed in at the factory", at: "yard", label: "the estate factory", scene: "talk", hours: 2 },
        { name: "returns", task: "Write up the estate returns for the agency house", at: "home", scene: "craft", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["landowner"],
    rises: 7, skill: "speech", wiki: ["Landed property", "Manorialism", "Zamindar"], rate: 2,
    day: [
      { title: "Riding round the estate", steps: [
        { name: "ride", task: "Ride out and look at the tenants' fields", at: "field", scene: "walk", hours: 3 },
        { name: "tenant", task: "Hear a tenant about the rent and the repairs", at: "client", client: true, scene: "talk", hours: 2 },
        { name: "steward", task: "Go over the accounts with your steward", at: "home", scene: "craft", hours: 2 },
      ] },
      { title: "Rent day", steps: [
        { name: "sit", task: "Sit with the steward while the tenants bring their rent", at: "home", scene: "talk", hours: 3 },
        { name: "arrears", task: "Call on a tenant who is behind and decide what to do", at: "client", client: true, scene: "talk", hours: 2 },
        { name: "book", task: "Enter what was paid in the rent book", at: "home", scene: "craft", hours: 1 },
      ] },
      { title: "Taking in the rent grain", when: { bounds: CHINA, years: [-200, 1950] }, steps: [
        { name: "floor", task: "Look over the tenants' grain on the threshing floor", at: "field", scene: "walk", hours: 2 },
        { name: "measure", task: "Have the rent grain measured into your granary", at: "yard", scene: "haul", hours: 3 },
        { name: "teahouse", task: "Meet the other landlords at the teahouse", at: "market", label: "the teahouse", scene: "talk", hours: 2 },
      ] },
      { title: "Holding court in the estate office", when: { bounds: SOUTH_ASIA, years: [1200, 1951] }, steps: [
        { name: "office", task: "Sit in the estate office while your agents bring the villages' rents", at: "home", scene: "talk", hours: 3 },
        { name: "dispute", task: "Settle a quarrel between two tenants over a field boundary", at: "field", scene: "talk", hours: 2 },
        { name: "visit", task: "Receive a village headman who has come to ask a favour", at: "client", client: true, scene: "talk", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["caravaneer"],
    rises: 4, skill: "wayfaring", wiki: ["Caravan (travellers)", "Trans-Saharan trade", "Caravanserai"],
    day: [
      { title: "On the caravan road", steps: [
        { name: "load", task: "Load the camels before dawn and check every rope", at: "yard", scene: "haul", hours: 2 },
        { name: "march", task: "Lead your string of camels along the caravan route", at: "wild", label: "the caravan route", scene: "walk", hours: 5 },
        { name: "water", task: "Water the camels and hobble them for the night", at: "well", scene: "herd", hours: 1 },
      ] },
      { title: "At the caravanserai", when: { bounds: [30, 15, 110, 50] }, steps: [
        { name: "unload", task: "Unload the bales in the caravanserai courtyard", at: "market", label: "the caravanserai", scene: "haul", hours: 2 },
        { name: "feed", task: "Feed and water the camels and look at their feet", at: "yard", scene: "herd", hours: 2 },
        { name: "bargain", task: "Agree a price with a merchant for the next load", at: "market", scene: "talk", hours: 2 },
      ] },
      { title: "Loading salt for the south", when: { bounds: [-17, 10, 30, 36] }, steps: [
        { name: "load", task: "Lash the slabs of salt onto the camels in pairs", at: "market", scene: "haul", hours: 3 },
        { name: "water", task: "Fill the waterskins and water the camels for the crossing", at: "well", scene: "water", hours: 2 },
        { name: "guide", task: "Agree the route and the wells with the guide", at: "market", scene: "talk", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["sailor"],
    rises: 5, paid: "wage", boss: "mate", skill: "wayfaring", wiki: ["Sailor", "Seamanship"],
    day: [
      { title: "Working the ship in port", when: { years: [-3000, 1880] }, steps: [
        { name: "cargo", task: "Hoist the cargo out of the hold and into the boats", at: "shore", label: "the ship", scene: "haul", card: "harbor-quay", hours: 3 },
        { name: "rigging", task: "Mend sail and splice the worn ropes", at: "shore", label: "the ship", scene: "craft", card: "harbor-rigging", hours: 3 },
        { name: "ashore", task: "Go ashore for a drink with the rest of the watch", at: "market", label: "the waterfront", scene: "talk", card: "harbor-watch", hours: 2 },
      ] },
      { title: "Working the steamer in port", when: { years: [1870, 10001] }, steps: [
        { name: "cargo", task: "Rig the derricks and work cargo with the dock gang", at: "shore", label: "the ship", scene: "haul", card: "harbor-quay", hours: 3 },
        { name: "paint", task: "Chip rust and paint the deck plating", at: "shore", label: "the ship", scene: "craft", card: "harbor-rigging", hours: 3 },
        { name: "ashore", task: "Take your shore leave on the waterfront", at: "market", label: "the waterfront", scene: "talk", card: "harbor-watch", hours: 2 },
      ] },
      { title: "Looking for a ship", steps: [
        { name: "ask", task: "Ask round the harbour which ships need hands", at: "shore", scene: "walk", hours: 2 },
        { name: "sign", task: "Sign on with a master and agree the pay", at: "market", label: "the waterfront", scene: "talk", hours: 2 },
        { name: "kit", task: "Pack your sea chest and say your goodbyes", at: "home", scene: "craft", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["navigator"],
    rises: 6, skill: "wayfaring", wiki: ["Navigation", "Celestial navigation", "Polynesian navigation"], rate: 1.8,
    day: [
      { title: "Planning the passage", when: { years: [-1500, 1200] }, steps: [
        { name: "sky", task: "Read the weather from the sky, the swell and the birds", at: "shore", scene: "walk", hours: 2 },
        { name: "course", task: "Talk over the headlands and harbours of the passage with the shipmaster", at: "shore", label: "the ship", scene: "talk", hours: 2 },
        { name: "lead", task: "Check the sounding lead and its marked line", at: "home", scene: "craft", hours: 1 },
      ] },
      { title: "Correcting the charts", when: { years: [1200, 1760], bounds: [-100, -60, 45, 72] }, steps: [
        { name: "compass", task: "Check the compass needle and the log line", at: "home", scene: "craft", hours: 2 },
        { name: "charts", task: "Correct the charts from the other masters' reports", at: "market", label: "the waterfront", scene: "talk", hours: 2 },
        { name: "noon", task: "Take the sun's height at noon to check your tables", at: "shore", scene: "craft", hours: 1 },
      ] },
      { title: "Rating the chronometer", when: { years: [1760, 1990] }, steps: [
        { name: "noon", task: "Take the sun at noon with the sextant", at: "shore", scene: "craft", hours: 1 },
        { name: "rate", task: "Check the chronometer against the harbour time signal", at: "market", label: "the harbour office", scene: "craft", hours: 2 },
        { name: "plot", task: "Lay off the course on the chart for the next passage", at: "home", scene: "craft", hours: 3 },
      ] },
      { title: "Planning the passage", when: { years: [1990, 10001] }, steps: [
        { name: "plot", task: "Load the passage plan into the electronic chart", at: "home", scene: "craft", hours: 3 },
        { name: "check", task: "Check the radar, the GPS and the notices to mariners", at: "shore", label: "the bridge", scene: "craft", hours: 2 },
        { name: "brief", task: "Brief the master on the route and the weather", at: "shore", label: "the bridge", scene: "talk", hours: 1 },
      ] },
      // Caroline Islands navigators taught the star compass with stones laid in a ring.
      { title: "Teaching the star compass", when: PACIFIC, steps: [
        { name: "swells", task: "Watch the swells from the beach and feel how they run", at: "shore", scene: "walk", hours: 2 },
        { name: "stars", task: "Lay out the ring of stones and teach the young ones where each star rises", at: "yard", scene: "talk", hours: 3 },
        { name: "canoe", task: "Talk with the canoe builder about the season's winds", at: "shore", label: "the canoe shed", scene: "talk", hours: 1 },
      ] },
      { title: "Waiting for the monsoon", when: { bounds: [30, -10, 100, 32], years: [700, 1900] }, steps: [
        { name: "star", task: "Measure the Pole Star's height with the kamal, a board on a knotted cord", at: "shore", scene: "craft", hours: 1 },
        { name: "book", task: "Go over the sailing directions for the coasts ahead", at: "home", scene: "craft", hours: 3 },
        { name: "date", task: "Agree the sailing date with the captain for the turn of the monsoon", at: "market", label: "the waterfront", scene: "talk", hours: 2 },
      ] },
      // Chinese sailors kept an altar to Mazu, the sea goddess, by the compass.
      { title: "Keeping the needle", when: { bounds: CHINA, years: [1000, 1912] }, steps: [
        { name: "needle", task: "Check the compass needle and burn incense to Mazu", at: "shore", label: "the junk", scene: "craft", hours: 1 },
        { name: "book", task: "Read through the needle book of courses for this route", at: "home", scene: "craft", hours: 3 },
        { name: "merchants", task: "Tell the merchants aboard when the wind will serve", at: "market", label: "the waterfront", scene: "talk", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["bound-labourer"],
    rises: 5, skill: "wayfaring", wiki: ["Unfree labour"], rate: 0.2,
    day: [
      { title: "Carrying for the master", steps: [
        { name: "orders", task: "Take the day's orders from your master's steward", at: "door", scene: "talk", hours: 1 },
        { name: "carry", task: "Carry water, wood and loads wherever you are sent", at: "market", scene: "haul", hours: 5 },
        { name: "store", task: "Stack what you carried in the master's store", at: "yard", scene: "haul", hours: 1 },
      ] },
      { title: "Working the master's field", steps: [
        { name: "orders", task: "Take the day's orders from your master's steward", at: "door", scene: "talk", hours: 1 },
        { name: "hoe", task: "Hoe and weed the master's field", at: "field", scene: "tend", hours: 5 },
        { name: "carry", task: "Carry the tools and the cut weeds back", at: "yard", scene: "haul", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["palanquin-bearer"],
    rate: 0.7, rises: 6, paid: "takings", skill: "wayfaring", wiki: ["Palanquin"],
    day: [
      // Bearers in India worked in teams under a head bearer and chanted to keep step.
      { title: "Carrying the palanquin", when: [{ bounds: SOUTH_ASIA }, { bounds: [92, -11, 125, 18] }], steps: [
        { name: "wait", task: "Wait with the other bearers at the stand", at: "market", label: "the bearers' stand", scene: "rest", hours: 2 },
        { name: "carry", task: "Carry a passenger across town, chanting to keep in step", at: "client", client: true, scene: "haul", hours: 4 },
        { name: "share", task: "Hand the fare to the head bearer and take your share", at: "market", label: "the bearers' stand", scene: "talk", hours: 1 },
      ] },
      { title: "Carrying the sedan chair", when: { bounds: CHINA }, steps: [
        { name: "wait", task: "Wait with the chair at the stand by the gate", at: "market", label: "the chair stand", scene: "rest", hours: 2 },
        { name: "carry", task: "Carry an official or a lady to their call and wait outside", at: "client", client: true, scene: "haul", hours: 4 },
        { name: "share", task: "Split the fare with the other bearers", at: "market", label: "the chair stand", scene: "talk", hours: 1 },
      ] },
      { title: "Carrying on the highway", when: { bounds: JAPAN }, steps: [
        { name: "wait", task: "Wait at the post station for travellers", at: "market", label: "the post station", scene: "rest", hours: 2 },
        { name: "carry", task: "Carry a traveller in the kago to the next post station", at: "wild", label: "the highway", scene: "haul", hours: 4 },
        { name: "rest", task: "Take your fare and rest at the teahouse", at: "market", label: "the teahouse", scene: "talk", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["sedan-chairman"],
    rate: 0.8, rises: 9, paid: "takings", skill: "wayfaring", wiki: ["Litter (vehicle)"],
    day: { title: "Plying for hire", steps: [
      { name: "stand", task: "Wait at the chair stand with your partner", at: "market", label: "the chair stand", scene: "rest", hours: 2 },
      { name: "carry", task: "Carry a fare through the streets to their door", at: "client", client: true, scene: "haul", hours: 3 },
      { name: "late", task: "Wait outside the assembly rooms for the late fares home", at: "market", label: "the assembly rooms", scene: "rest", hours: 3 },
    ] },
  },
  {
    ids: ["rickshaw-puller"],
    rate: 0.6, rises: 6, paid: "takings", boss: "rickshaw owner", skill: "wayfaring", wiki: ["Rickshaw", "Pulled rickshaw"],
    day: [
      { title: "Pulling the rickshaw", steps: [
        { name: "hire", task: "Take out the rickshaw from the owner's yard", at: "market", label: "the owner's yard", scene: "talk", hours: 1 },
        { name: "run", task: "Run fares through the streets", at: "client", client: true, scene: "haul", hours: 6 },
        { name: "pay", task: "Pay the owner the day's hire and keep what is left", at: "market", label: "the owner's yard", scene: "market", hours: 1 },
      ] },
      { title: "Waiting at the stand", when: { bounds: JAPAN, years: [1870, 1960] }, steps: [
        { name: "wait", task: "Wait for fares at the rickshaw stand", at: "market", label: "the rickshaw stand", scene: "rest", hours: 2 },
        { name: "run", task: "Pull a passenger to their house at a run", at: "client", client: true, scene: "haul", hours: 4 },
        { name: "lamp", task: "Light the paper lantern and work the evening fares", at: "market", label: "the rickshaw stand", scene: "walk", hours: 2 },
      ] },
      { title: "Pedalling the cycle rickshaw", when: { bounds: [68, -11, 125, 35], years: [1950, 10001] }, steps: [
        { name: "hire", task: "Rent the cycle rickshaw for the day and pump up the tyres", at: "market", label: "the owner's yard", scene: "craft", hours: 1 },
        { name: "ride", task: "Pedal fares and their shopping through the streets", at: "client", client: true, scene: "haul", hours: 6 },
        { name: "pay", task: "Pay the rent and count what you kept", at: "market", label: "the owner's yard", scene: "market", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["cabman"],
    rises: 7, paid: "takings", boss: "cab proprietor", skill: "wayfaring", wiki: ["Hackney carriage", "Hansom cab"],
    day: [
      { title: "Driving the hackney coach", when: { years: [1650, 1830] }, steps: [
        { name: "harness", task: "Harness the horses to the coach at the livery yard", at: "yard", scene: "herd", hours: 1 },
        { name: "stand", task: "Wait on the stand for a fare", at: "market", label: "the coach stand", scene: "rest", hours: 2 },
        { name: "drive", task: "Drive fares about town and argue the price", at: "client", client: true, scene: "haul", hours: 4 },
      ] },
      { title: "On the cab rank", when: { years: [1830, 1940] }, steps: [
        { name: "yard", task: "Take out the cab and the horse from the cab yard", at: "yard", scene: "herd", hours: 1 },
        { name: "rank", task: "Wait on the rank with the nosebag on the horse", at: "market", label: "the cab rank", scene: "rest", hours: 2 },
        { name: "drive", task: "Drive fares about town and collect the fare at the door", at: "client", client: true, scene: "haul", hours: 4 },
      ] },
    ],
  },
  {
    ids: ["cab-driver"],
    rises: 7, paid: "takings", boss: "cab owner", skill: "wayfaring", wiki: ["Taxicab"],
    day: [
      { title: "Driving the cab", when: { years: [1905, 2012] }, steps: [
        { name: "take", task: "Take over the cab from the night driver and check the meter", at: "market", label: "the garage", scene: "talk", hours: 1 },
        { name: "fares", task: "Work the ranks and pick up fares in the street", at: "client", client: true, scene: "haul", hours: 6 },
        { name: "settle", task: "Fill up and pay the owner his share", at: "market", label: "the garage", scene: "market", hours: 1 },
      ] },
      { title: "Driving for the app", when: { years: [2012, 10001] }, steps: [
        { name: "log", task: "Log on to the app and wait for a ride request", at: "home", scene: "rest", hours: 1 },
        { name: "rides", task: "Pick up riders and take them where they are going", at: "client", client: true, scene: "haul", hours: 6 },
        { name: "check", task: "Check your rating and the day's earnings", at: "home", scene: "market", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["chauffeur"],
    rate: 1.2, rises: 7, paid: "wage", boss: "family", skill: "wayfaring", wiki: ["Chauffeur"],
    day: { title: "Driving the family", steps: [
      { name: "car", task: "Wash and polish the car and check the oil, water and tyres", at: "yard", scene: "craft", hours: 2 },
      { name: "drive", task: "Drive the family to their engagements", at: "client", client: true, scene: "haul", hours: 3 },
      { name: "wait", task: "Wait with the car and drive them home", at: "client", client: true, scene: "rest", hours: 2 },
    ] },
  },
  {
    ids: ["bus-driver"],
    rate: 1.3, rises: 5, paid: "wage", boss: "depot inspector", skill: "wayfaring", wiki: ["Bus driver", "Bus conductor"],
    day: [
      { title: "Driving the route", when: { years: [1900, 1970] }, steps: [
        { name: "out", task: "Take the bus out and meet your conductor at the terminus", at: "market", label: "the terminus", scene: "talk", hours: 1 },
        { name: "route", task: "Drive the route while the conductor takes the fares", at: "client", client: true, scene: "haul", hours: 6 },
        { name: "in", task: "Bring the bus in and sign off with the inspector", at: "market", label: "the terminus", scene: "talk", hours: 1 },
      ] },
      { title: "Driving the route", when: { years: [1970, 10001] }, steps: [
        { name: "out", task: "Check the bus over and set the destination board", at: "market", label: "the terminus", scene: "craft", hours: 1 },
        { name: "route", task: "Drive the route, take the fares and check the passes", at: "client", client: true, scene: "haul", hours: 6 },
        { name: "in", task: "Hand in the takings and sign off", at: "market", label: "the terminus", scene: "talk", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["lorry-driver"],
    rate: 1.3, rises: 5, paid: "wage", boss: "transport manager", skill: "wayfaring", wiki: ["Truck driver"],
    day: [
      { title: "Delivering a load", steps: [
        { name: "load", task: "Load up at the goods yard and rope a sheet over the load", at: "market", label: "the goods yard", scene: "haul", hours: 2 },
        { name: "drive", task: "Drive the load out along the road", at: "wild", label: "the road", scene: "walk", hours: 4 },
        { name: "unload", task: "Unload and get the delivery note signed", at: "client", client: true, scene: "talk", hours: 1 },
      ] },
      { title: "On the long haul", when: { years: [1970, 10001] }, steps: [
        { name: "check", task: "Walk round the truck, check the tyres and fill in your hours", at: "market", label: "the depot", scene: "craft", hours: 1 },
        { name: "drive", task: "Drive the trailer to the next drop within your hours", at: "wild", label: "the road", scene: "walk", hours: 6 },
        { name: "drop", task: "Back onto the loading bay and get the load signed for", at: "client", client: true, scene: "talk", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["delivery-rider"],
    rate: 0.8, rises: 10, paid: "fee", skill: "wayfaring", wiki: ["Courier", "Online food ordering"],
    day: [
      { title: "Riding for the takeaway", when: { years: [1980, 2012] }, steps: [
        { name: "wait", task: "Wait at the shop for the next order", at: "market", label: "the takeaway", scene: "rest", hours: 2 },
        { name: "ride", task: "Ride the order out to the customer's door", at: "client", client: true, scene: "haul", hours: 4 },
        { name: "hand", task: "Hand over the food and take the money", at: "client", client: true, scene: "talk", hours: 1 },
      ] },
      { title: "Riding for the app", when: { years: [2012, 10001] }, steps: [
        { name: "log", task: "Log on and wait near the restaurants for an order", at: "market", scene: "rest", hours: 2 },
        { name: "ride", task: "Collect an order and ride it across town", at: "client", client: true, scene: "haul", hours: 4 },
        { name: "drop", task: "Leave it at the door and take a photo for the app", at: "client", client: true, scene: "talk", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["courier"],
    rises: 5, paid: "fee", skill: "wayfaring", wiki: ["Courier", "Bicycle messenger"],
    day: [
      { title: "Carrying letters", when: { years: [-3000, 1880] }, steps: [
        { name: "collect", task: "Collect the letters and the pouch from the merchant who sent for you", at: "client", client: true, scene: "talk", hours: 1 },
        { name: "road", task: "Run the road to the next town as fast as you can keep up", at: "wild", label: "the road", scene: "walk", hours: 5 },
        { name: "deliver", task: "Hand the letters over and wait for the replies", at: "market", scene: "talk", hours: 1 },
      ] },
      { title: "Running packets across town", when: { years: [1880, 10001] }, steps: [
        { name: "collect", task: "Pick up a packet from an office", at: "client", client: true, scene: "talk", hours: 1 },
        { name: "ride", task: "Ride it across town through the traffic", at: "market", label: "the streets", scene: "walk", hours: 4 },
        { name: "sign", task: "Get a signature and call in for the next job", at: "client", client: true, scene: "talk", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["postman"],
    rises: 5, paid: "wage", boss: "postmaster", skill: "wayfaring", wiki: ["Mail carrier", "Uniform Penny Post"],
    day: [
      // Before the penny post the person receiving a letter paid for it.
      { title: "Delivering the letters", when: { years: [1700, 1840] }, steps: [
        { name: "collect", task: "Collect your letters at the post office", at: "market", label: "the post office", scene: "talk", hours: 1 },
        { name: "deliver", task: "Deliver them and collect the postage at each door", at: "client", client: true, scene: "walk", hours: 5 },
        { name: "account", task: "Hand in the postage money at the post office", at: "market", label: "the post office", scene: "market", hours: 1 },
      ] },
      { title: "Walking the round", when: { years: [1840, 10001] }, steps: [
        { name: "sort", task: "Sort your round at the post office", at: "market", label: "the post office", scene: "craft", hours: 2 },
        { name: "round", task: "Walk the round delivering the letters and parcels", at: "client", client: true, scene: "walk", hours: 4 },
        { name: "boxes", task: "Empty the post boxes on the way back", at: "market", label: "the post office", scene: "haul", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["errand-boy"],
    rate: 0.4, rises: 6, paid: "wage", boss: "shopkeeper", skill: "wayfaring", wiki: ["Messenger", "Child labour"],
    day: [
      { title: "Running errands for the shop", steps: [
        { name: "sweep", task: "Sweep the shop and get your list of deliveries", at: "market", label: "the shop", scene: "craft", hours: 1 },
        { name: "deliver", task: "Carry parcels and messages round the town", at: "client", client: true, scene: "haul", hours: 5 },
        { name: "back", task: "Bring back the money owed and run the last errands", at: "market", label: "the shop", scene: "walk", hours: 1 },
      ] },
      { title: "On the shop bicycle", when: { years: [1890, 1960] }, steps: [
        { name: "load", task: "Load the orders into the basket on the shop bicycle", at: "market", label: "the shop", scene: "haul", hours: 1 },
        { name: "ride", task: "Ride the orders round the houses", at: "client", client: true, scene: "haul", hours: 5 },
        { name: "back", task: "Bring back the money and the empty baskets", at: "market", label: "the shop", scene: "walk", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["refuse-collector"],
    rate: 0.9, rises: 5, paid: "wage", boss: "council foreman", skill: "wayfaring", wiki: ["Waste collector", "Waste collection"],
    day: [
      { title: "Following the dustcart", when: { years: [1900, 1950] }, steps: [
        { name: "harness", task: "Harness the horse to the dustcart at the depot", at: "market", label: "the council depot", scene: "herd", hours: 1 },
        { name: "round", task: "Carry out the dustbins and ash and tip them into the cart", at: "client", client: true, scene: "haul", hours: 5 },
        { name: "tip", task: "Tip the load at the dump and pick out what can be sold", at: "wild", label: "the dump", scene: "haul", hours: 1 },
      ] },
      { title: "On the bin round", when: { years: [1950, 10001] }, steps: [
        { name: "crew", task: "Join the crew at the depot and climb on the lorry", at: "market", label: "the council depot", scene: "talk", hours: 1 },
        { name: "round", task: "Wheel the bins to the lorry and back down the streets", at: "client", client: true, scene: "haul", hours: 5 },
        { name: "tip", task: "Ride out with the lorry to tip the load", at: "wild", label: "the dump", scene: "haul", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["traveler"],
    rate: 0, rises: 6, skill: "wayfaring", wiki: ["Travel"],
    day: { title: "A day on the road", steps: [
      { name: "news", task: "Ask in the market for news and the way on", at: "market", scene: "talk", hours: 2 },
      { name: "walk", task: "Walk out and see the country round the town", at: "wild", scene: "walk", hours: 4 },
      { name: "rest", task: "Rest and look after your feet and your pack", at: "home", scene: "rest", hours: 1 },
    ] },
  },

  {
    ids: ["whaler"],
    rises: 5, skill: "hunting", wiki: ["Whaling", "History of whaling", "Basque whaling", "Whaling in the United States"],
    day: [
      { title: "Fitting out for a voyage", when: { bounds: NEW_ENGLAND, years: [1690, 1925] }, steps: [
        { name: "sign", task: "Sign on at the agent's office for your lay, your share of the catch", at: "market", label: "the agent's office", scene: "talk", hours: 1 },
        { name: "stow", task: "Help stow casks, bread and the whaleboats aboard", at: "shore", label: "the wharf", scene: "haul", hours: 4 },
        { name: "irons", task: "Sharpen the harpoons and lances and coil the whale line", at: "home", scene: "craft", hours: 2 },
      ] },
      // Biscay towns and, before 1760, Nantucket and Long Island whaled from
      // the beach, with a lookout on the headland.
      { title: "Whaling from the beach", when: [{ bounds: BASQUE, years: [1000, 1700] }, { bounds: NEW_ENGLAND, years: [1690, 1760] }], steps: [
        { name: "watch", task: "Watch from the lookout for a whale blowing", at: "shore", label: "the lookout", scene: "rest", hours: 3 },
        { name: "row", task: "Row out with the harpoons when the signal goes up", at: "shore", label: "the boats", scene: "water", hours: 3 },
        { name: "cut", task: "Cut up the whale on the beach and boil the blubber", at: "shore", label: "the beach", scene: "craft", hours: 2 },
      ] },
      // The Dutch, English and German Arctic fleets sailed in spring and boiled
      // the blubber at home when they came back in autumn.
      { title: "Fitting out for the Greenland voyage", when: { bounds: [-6, 50, 12, 60], years: [1610, 1870], seasons: ["winter", "spring"] }, steps: [
        { name: "sign", task: "Sign on with the commander and take your advance", at: "market", label: "the waterfront", scene: "talk", hours: 1 },
        { name: "stow", task: "Stow the casks, lines and boats aboard", at: "shore", label: "the ship", scene: "haul", hours: 4 },
        { name: "kit", task: "Pack your warm clothes for the ice", at: "home", scene: "craft", hours: 1 },
      ] },
      { title: "Boiling the blubber", when: { bounds: [-6, 50, 12, 60], years: [1610, 1870], seasons: ["summer", "autumn"] }, steps: [
        { name: "land", task: "Land the casks of blubber from the ship", at: "shore", label: "the ship", scene: "haul", hours: 3 },
        { name: "boil", task: "Boil the blubber down to oil", at: "yard", label: "the boiling house", scene: "warm", hours: 3 },
        { name: "bone", task: "Scrape and bundle the whalebone for sale", at: "market", scene: "craft", hours: 1 },
      ] },
      { title: "Fitting out the catcher", when: { bounds: [-75, 40, 32, 72], years: [1865, 1990] }, steps: [
        { name: "gun", task: "Clean and grease the harpoon gun", at: "shore", label: "the catcher", scene: "craft", hours: 2 },
        { name: "coal", task: "Take on coal and stow the lines", at: "shore", label: "the catcher", scene: "haul", hours: 3 },
        { name: "sign", task: "Sign on for the season at the company office", at: "market", label: "the company office", scene: "talk", hours: 1 },
      ] },
      { title: "Waiting at the ice edge", when: { bounds: ARCTIC, years: [1000, 1990] }, steps: [
        { name: "watch", task: "Wait at the edge of the ice for a bowhead to surface", at: "shore", label: "the ice edge", scene: "rest", hours: 3 },
        { name: "strike", task: "Paddle out in the skin boat and strike with the harpoon and floats", at: "shore", label: "the boats", scene: "water", hours: 3 },
        { name: "share", task: "Butcher the whale on the ice and share out the meat", at: "shore", label: "the ice", scene: "craft", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["pearl-diver"],
    rises: 5, skill: "foraging", wiki: ["Pearl hunting", "Gulf of Mannar"],
    day: [
      // The Gulf's diving season ran through the hot months; out of it the
      // divers lived on the captain's advance against the next.
      { title: "Diving on the banks", when: { bounds: GULF, seasons: ["summer"] }, steps: [
        { name: "dive", task: "Dive with the stone weight and nose clip and fill the basket with oysters", at: "shore", label: "the pearl banks", scene: "water", hours: 4 },
        { name: "haul", task: "Tug the rope for your puller to haul you up, breathe, and go down again", at: "shore", label: "the pearl banks", scene: "water", hours: 2 },
        { name: "open", task: "Open the oysters on deck under the captain's eye", at: "shore", label: "the boat", scene: "craft", hours: 1 },
      ] },
      { title: "Waiting for the season", when: { bounds: GULF, seasons: ["spring", "autumn", "winter"] }, steps: [
        { name: "advance", task: "Ask the captain for an advance against next season's diving", at: "market", scene: "talk", hours: 1 },
        { name: "mend", task: "Mend the boat's ropes and baskets", at: "shore", label: "the boat", scene: "craft", hours: 3 },
        { name: "fish", task: "Fish off the shore for the family's supper", at: "shore", scene: "gather", hours: 2 },
      ] },
      // The Mannar fishery ran for a few weeks in spring under a licence; the
      // oysters were left to rot open on the beach.
      { title: "The pearl fishery", when: { bounds: MANNAR, seasons: ["spring"] }, steps: [
        { name: "sail", task: "Sail out to the banks before dawn", at: "shore", label: "the boats", scene: "water", hours: 1 },
        { name: "dive", task: "Dive with the stone while your rope man keeps count", at: "shore", label: "the pearl banks", scene: "water", hours: 4 },
        { name: "land", task: "Land the oysters and hand over the government's share", at: "shore", label: "the beach", scene: "haul", hours: 2 },
      ] },
      { title: "Diving for chank", when: { bounds: MANNAR, seasons: ["summer", "autumn", "winter"] }, steps: [
        { name: "sail", task: "Row out to the sandy shallows", at: "shore", label: "the boats", scene: "water", hours: 1 },
        { name: "dive", task: "Dive for chank shells to be cut into bangles", at: "shore", label: "the shallows", scene: "water", hours: 4 },
        { name: "sell", task: "Sell the shells to the bangle merchants", at: "market", scene: "market", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["mahout"],
    rises: 5, paid: "wage", boss: "elephant's owner", skill: "animals", wiki: ["Mahout", "War elephant", "Elephants in Kerala culture"],
    day: [
      { title: "Keeping the elephant", steps: [
        { name: "bathe", task: "Take the elephant down to the river and scrub it", at: "shore", label: "the river", scene: "water", hours: 2 },
        { name: "fodder", task: "Cut branches and grass for its fodder", at: "wild", scene: "gather", hours: 3 },
        { name: "drill", task: "Drill the elephant at the words of command and check its feet", at: "yard", scene: "herd", hours: 2 },
      ] },
      { title: "In the procession", when: { bounds: KERALA, years: [800, 10001] }, steps: [
        { name: "bathe", task: "Scrub the elephant and fit its gold forehead plate", at: "yard", scene: "herd", hours: 2 },
        { name: "carry", task: "Lead the elephant in the temple procession with the deity's image on its back", at: "market", label: "the temple festival", scene: "walk", hours: 3 },
        { name: "rest", task: "Chain it in the shade and give it its rice balls and palm leaves", at: "yard", scene: "herd", hours: 1 },
      ] },
      { title: "Hauling timber", when: { bounds: TIMBER_FORESTS, years: [1850, 2000] }, steps: [
        { name: "find", task: "Track the elephant down where it grazed in the forest overnight", at: "wild", label: "the forest", scene: "walk", hours: 2 },
        { name: "drag", task: "Drag the cut logs down to the stream", at: "wild", label: "the logging camp", scene: "haul", hours: 4 },
        { name: "bathe", task: "Bathe the elephant and check its harness sores", at: "shore", label: "the stream", scene: "water", hours: 1 },
      ] },
      { title: "Giving rides", when: { bounds: THAILAND, years: [1990, 10001] }, steps: [
        { name: "feed", task: "Feed the elephant and clean out its shelter", at: "yard", scene: "herd", hours: 2 },
        { name: "rides", task: "Take visitors for rides along the river trail", at: "shore", label: "the river trail", scene: "walk", hours: 4 },
        { name: "bathe", task: "Bathe the elephant at the end of the day", at: "shore", label: "the river", scene: "water", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["falconer"],
    rate: 1.2, rises: 6, paid: "wage", boss: "master falconer", skill: "animals", wiki: ["Falconry", "Mews"],
    day: [
      { title: "Hawking with the household", when: { seasons: ["spring", "autumn", "winter"] }, steps: [
        { name: "feed", task: "Weigh the hawks and decide which is keen enough to fly", at: "yard", label: "the mews", scene: "tend", hours: 1 },
        { name: "fly", task: "Ride out with the hunting party and fly the falcon at herons and ducks", at: "wild", scene: "walk", hours: 4 },
        { name: "lure", task: "Call the hawk back to the lure and feed it on the fist", at: "wild", scene: "tend", hours: 1 },
      ] },
      // Saker falcons were flown at houbara bustards with salukis to run the hares.
      { title: "Hunting bustard", when: { bounds: [25, 12, 75, 42], seasons: ["autumn", "winter", "spring"] }, steps: [
        { name: "hood", task: "Hood the falcons and load them on the perch for the ride", at: "yard", label: "the mews", scene: "tend", hours: 1 },
        { name: "fly", task: "Fly the falcon at bustards while the salukis run the hares", at: "wild", scene: "walk", hours: 4 },
        { name: "camp", task: "Feed the birds and sit with the party by the fire", at: "wild", scene: "warm", hours: 2 },
      ] },
      { title: "Hawking for pheasant", when: { bounds: EAST_ASIA, seasons: ["autumn", "winter", "spring"] }, steps: [
        { name: "carry", task: "Carry the goshawk on the fist through the busy streets to keep it calm with people", at: "market", label: "the busy streets", scene: "walk", hours: 2 },
        { name: "fly", task: "Fly the goshawk at pheasants and hares in the hunting grounds", at: "wild", label: "the hunting grounds", scene: "walk", hours: 3 },
        { name: "mews", task: "Feed the hawk and set it on its block", at: "yard", label: "the mews", scene: "tend", hours: 1 },
      ] },
      // A hawk was put up to moult through the summer and not flown.
      { title: "The moult", when: { seasons: ["summer"] }, steps: [
        { name: "feed", task: "Feed the moulting hawks well and keep the mews quiet", at: "yard", label: "the mews", scene: "tend", hours: 2 },
        { name: "train", task: "Sit up through the night with a new hawk on your fist to tame it", at: "home", scene: "tend", hours: 3 },
        { name: "gear", task: "Make new leg straps, hoods and bells", at: "home", scene: "craft", hours: 2 },
      ] },
    ],
  },
];
