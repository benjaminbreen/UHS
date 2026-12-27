import type { Recipe } from "./recipes";

const MED = [-10, 24, 45, 48] as const;
const EUROPE = [-10, 36, 30, 60] as const;
const ISLAMIC = [-17, 12, 70, 44] as const;
const CHINA = [100, 20, 125, 42] as const;
const SOUTH_ASIA = [60, 5, 97, 37] as const;
const JAPAN = [129, 30, 146, 46] as const;
const RUSSIA = [27, 44, 60, 66] as const;

// The professions, the service jobs of hotels, offices and hospitals, and a
// few town trades that had no day of their own. A step at "workplace" with no
// employer falls back to wherever the trade's work spot is.
export const officeRecipes: Recipe[] = [
  {
    ids: ["physician"],
    rate: 3, rises: 7, paid: "fee", skill: "foraging", wiki: ["Physician", "History of medicine"],
    day: [
      { title: "Visiting the sick", when: { years: [-600, 700], bounds: MED }, steps: [
        { name: "ask", task: "Ask the patient how they sleep, eat and pass water", at: "sick", scene: "talk", card: "heal-visit", hours: 2 },
        { name: "treat", task: "Prescribe a diet and a purge, or bleed them", at: "sick", scene: "craft", card: "heal-fee", hours: 2 },
        { name: "callers", task: "See callers at home and make up their remedies", at: "home", scene: "craft", hours: 3 },
      ] },
      { title: "Patients at the door", when: { years: [750, 1800], bounds: ISLAMIC }, steps: [
        { name: "consult", task: "Feel the pulse and look at the urine of the patients who come to your door", at: "home", scene: "talk", card: "heal-visit", hours: 3 },
        { name: "write", task: "Write out prescriptions for the apothecary to make up", at: "home", scene: "craft", hours: 1 },
        { name: "visit", task: "Ride out to a household that sent for you", at: "sick", scene: "talk", card: "heal-fee", hours: 3 },
      ] },
      { title: "Feeling the pulses", when: { years: [-200, 1950], bounds: CHINA }, steps: [
        { name: "pulse", task: "Take the pulses at both wrists and look at the tongue", at: "sick", scene: "talk", card: "heal-visit", hours: 2 },
        { name: "prescribe", task: "Write a prescription of roots and herbs for the family to fill", at: "sick", scene: "craft", card: "heal-fee", hours: 1 },
        { name: "counter", task: "Sit at the herb shop's counter and see whoever comes in", at: "home", scene: "talk", hours: 4 },
      ] },
      { title: "Reading the pulse", when: { years: [-500, 1950], bounds: SOUTH_ASIA }, steps: [
        { name: "pulse", task: "Read the patient's pulse and ask what they have been eating", at: "sick", scene: "talk", card: "heal-visit", hours: 2 },
        { name: "diet", task: "Set them a diet and tell the family what to keep from them", at: "sick", scene: "talk", card: "heal-fee", hours: 1 },
        { name: "medicine", task: "Grind powders and cook medicated oil at home", at: "home", scene: "cook", hours: 4 },
      ] },
      { title: "Calling on patients", when: { years: [1500, 1850], bounds: EUROPE }, steps: [
        { name: "call", task: "Call on a patient who can pay your fee", at: "sick", scene: "walk", card: "heal-visit", hours: 3 },
        { name: "bleed", task: "Bleed them and order a purge and a cordial", at: "sick", scene: "craft", card: "heal-fee", hours: 2 },
        { name: "write", task: "Write the prescriptions for the apothecary", at: "home", scene: "craft", hours: 2 },
      ] },
      { title: "Surgery hours and house calls", when: { years: [1850, 1950] }, steps: [
        { name: "surgery", task: "Hold morning surgery in your front room", at: "home", scene: "talk", card: "heal-visit", hours: 3 },
        { name: "rounds", task: "Make your house calls", at: "sick", scene: "walk", card: "heal-fee", hours: 3 },
        { name: "evening", task: "Hold evening surgery and write up your notes", at: "home", scene: "craft", hours: 2 },
      ] },
      { title: "The morning list", when: { years: [1950, 10001] }, steps: [
        { name: "list", task: "See the morning's booked patients", at: "home", scene: "talk", card: "heal-visit", hours: 4 },
        { name: "visit", task: "Visit a patient too ill to come in", at: "sick", scene: "walk", card: "heal-fee", hours: 2 },
        { name: "letters", task: "Sign prescriptions and write referral letters", at: "home", scene: "craft", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["surgeon"],
    rate: 2.5, rises: 7, paid: "fee", skill: "crafting", wiki: ["Surgery", "Barber surgeon"],
    day: [
      { title: "Setting bones and dressing wounds", when: { years: [-500, 1850] }, steps: [
        { name: "kit", task: "Sharpen your lancets and roll fresh linen bandages", at: "home", scene: "craft", hours: 1 },
        { name: "wounds", task: "Dress cuts, pull bad teeth and set broken limbs", at: "sick", scene: "craft", card: "surgeon-case", hours: 4 },
        { name: "salve", task: "Boil wound salve and settle accounts with families", at: "home", scene: "cook", card: "heal-fee", hours: 2 },
      ] },
      { title: "Antiseptic operating room", when: { years: [1850, 1950] }, steps: [
        { name: "scrub", task: "Boil the instruments and prepare carbolic wash", at: "home", scene: "water", hours: 1 },
        { name: "operate", task: "Splint fractures and stitch serious wounds", at: "sick", scene: "craft", card: "surgeon-case", hours: 4 },
        { name: "follow", task: "Check yesterday's dressings for signs of fever", at: "sick", scene: "talk", card: "heal-visit", hours: 2 },
      ] },
      { title: "Surgical clinic and trauma", when: { years: [1950, 10001] }, steps: [
        { name: "prep", task: "Review X-rays and surgical case notes", at: "home", scene: "craft", hours: 1 },
        { name: "operate", task: "Perform scheduled procedures and emergency repairs", at: "sick", scene: "craft", card: "surgeon-case", hours: 4 },
        { name: "rounds", task: "Check recovery charts and wound healing", at: "sick", scene: "talk", card: "heal-visit", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["pharmacist"],
    rate: 1.8, rises: 7, paid: "takings", skill: "crafting", wiki: ["Apothecary", "Pharmacist"],
    day: [
      { title: "At the apothecary's", when: { years: [1200, 1850], bounds: EUROPE }, steps: [
        { name: "compound", task: "Grind and mix the doctors' prescriptions in the mortar", at: "home", scene: "craft", hours: 3 },
        { name: "make", task: "Make up pills, syrups and plasters", at: "home", scene: "cook", hours: 2 },
        { name: "sell", task: "Sell remedies and advice over the counter", at: "door", label: "your counter", scene: "market", card: "apothecary-counter", hours: 3 },
      ] },
      { title: "Weighing the drugs", when: { years: [800, 1900], bounds: ISLAMIC }, steps: [
        { name: "weigh", task: "Weigh out the drugs on the doctors' prescriptions", at: "home", scene: "craft", hours: 3 },
        { name: "syrup", task: "Boil syrups and roll pills", at: "home", scene: "cook", hours: 2 },
        { name: "sell", task: "Sell rosewater, spices and remedies to passers-by", at: "door", label: "your counter", scene: "market", card: "apothecary-counter", hours: 3 },
      ] },
      { title: "Filling prescriptions", when: { years: [-200, 10001], bounds: CHINA }, steps: [
        { name: "slice", task: "Slice and dry the roots and bark", at: "home", scene: "craft", hours: 2 },
        { name: "fill", task: "Weigh each dose on the steelyard and wrap it in paper", at: "door", label: "your counter", scene: "market", card: "apothecary-counter", hours: 4 },
        { name: "drawers", task: "Refill the hundred drawers from the sacks", at: "home", scene: "haul", hours: 1 },
      ] },
      { title: "At the chemist's", when: { years: [1850, 10001] }, steps: [
        { name: "dispense", task: "Check and make up the doctors' prescriptions", at: "home", scene: "craft", hours: 3 },
        { name: "counter", task: "Sell patent medicines and soap, and advise on coughs and rashes", at: "door", label: "your counter", scene: "market", card: "apothecary-counter", hours: 4 },
        { name: "poisons", task: "Write the day's sales of poisons in the register", at: "home", scene: "craft", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["dentist"],
    rate: 2.5, rises: 8, paid: "fee", skill: "crafting", wiki: ["Dentistry", "History of dentistry", "Dentures"],
    day: [
      { title: "Teeth pulled and filled", when: { years: [1840, 1920] }, steps: [
        { name: "pull", task: "Pull the teeth that are past saving", at: "home", scene: "craft", hours: 3 },
        { name: "fill", task: "Fill cavities with gold foil or amalgam", at: "home", scene: "craft", hours: 3 },
        { name: "plates", task: "Take wax impressions and fit a set of false teeth", at: "home", scene: "craft", hours: 2 },
      ] },
      { title: "At the chair", when: { years: [1920, 10001] }, steps: [
        { name: "check", task: "Check the morning's patients and take X-rays", at: "home", scene: "talk", hours: 2 },
        { name: "drill", task: "Drill and fill the bad teeth", at: "home", scene: "craft", hours: 4 },
        { name: "scale", task: "Scale and polish, and tell the children to brush", at: "home", scene: "talk", hours: 2 },
      ] },
    ],
  },
  {
    // A hospital employer gives these the ward shift in recipes.ts instead.
    ids: ["hospital-attendant", "hospital-orderly"],
    rate: 0.8, rises: 6, paid: "wage", skill: "speech", wiki: ["Orderly", "Hospital"],
    day: { title: "Fetching and carrying", steps: [
      { name: "lift", task: "Lift patients and carry them where the doctors want them", at: "workplace", scene: "haul", hours: 3 },
      { name: "scrub", task: "Empty the pails and scrub the floor", at: "workplace", scene: "water", hours: 3 },
      { name: "linen", task: "Carry the soiled linen to the laundry", at: "workplace", scene: "haul", hours: 2 },
    ] },
  },
  {
    ids: ["cleaner"],
    rate: 0.8, rises: 5, paid: "wage", skill: "crafting", wiki: ["Charwoman", "Janitor"],
    day: { title: "Cleaning before and after hours", steps: [
      { name: "early", task: "Clean the offices before anyone comes in", at: "workplace", scene: "water", hours: 3 },
      { name: "house", task: "Clean a house for a family", at: "client", client: true, scene: "craft", hours: 3 },
      { name: "late", task: "Empty the bins and mop the floors after the offices close", at: "workplace", scene: "water", hours: 2 },
    ] },
  },
  {
    ids: ["kitchen-porter"],
    rate: 0.8, rises: 7, paid: "wage", boss: "chef", skill: "crafting", wiki: ["Kitchen porter"],
    day: { title: "In the kitchen", steps: [
      { name: "pots", task: "Scrub the pots and pans from breakfast", at: "workplace", scene: "water", hours: 2 },
      { name: "prep", task: "Peel potatoes and carry the deliveries to the stores", at: "workplace", scene: "haul", hours: 3 },
      { name: "service", task: "Wash up through the evening service while the {boss} shouts", at: "workplace", scene: "water", hours: 3 },
    ] },
  },
  {
    ids: ["chambermaid"],
    rate: 0.8, rises: 6, paid: "wage", boss: "housekeeper", skill: "speech", wiki: ["Maid", "Hotel"],
    day: [
      { title: "Hot water and fires", when: { years: [1850, 1930] }, steps: [
        { name: "water", task: "Carry hot water to the rooms and empty the washstands", at: "workplace", scene: "haul", hours: 2 },
        { name: "rooms", task: "Make the beds, lay the fires and dust the rooms", at: "workplace", scene: "craft", hours: 4 },
        { name: "linen", task: "Count the sheets out to the laundry for the {boss}", at: "workplace", scene: "haul", hours: 1 },
      ] },
      { title: "Turning the rooms", when: { years: [1930, 10001] }, steps: [
        { name: "strip", task: "Strip and remake the beds in the rooms on your list", at: "workplace", scene: "craft", hours: 4 },
        { name: "baths", task: "Clean the bathrooms", at: "workplace", scene: "water", hours: 2 },
        { name: "stock", task: "Restock the towels and soap from the linen cupboard", at: "workplace", scene: "haul", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["bellhop"],
    rate: 0.8, rises: 7, paid: "wage", boss: "head porter", skill: "speech", wiki: ["Bellhop"],
    day: { title: "On the door", steps: [
      { name: "bags", task: "Meet guests at the door and carry their luggage up", at: "workplace", scene: "haul", hours: 3 },
      { name: "errands", task: "Run errands for guests: telegrams, tickets, newspapers", at: "market", scene: "walk", hours: 2 },
      { name: "bench", task: "Wait on the bench by the desk for the {boss}'s bell", at: "workplace", scene: "rest", hours: 3 },
    ] },
  },
  {
    ids: ["hairdresser"],
    rate: 1.2, rises: 8, paid: "takings", skill: "crafting", wiki: ["Hairdresser", "Permanent wave"],
    day: [
      { title: "Waves and sets", when: { years: [1900, 1965] }, steps: [
        { name: "tongs", task: "Heat the tongs and set out the curlers", at: "home", scene: "warm", hours: 1 },
        { name: "set", task: "Wash, set and wave the clients' hair, and give a permanent wave under the machine", at: "home", scene: "talk", hours: 5 },
        { name: "call", task: "Do a bride's hair at her house", at: "client", client: true, scene: "craft", hours: 2 },
      ] },
      { title: "Cut and colour", when: { years: [1965, 10001] }, steps: [
        { name: "book", task: "Go through the appointment book", at: "home", scene: "talk", hours: 1 },
        { name: "cut", task: "Cut, colour and blow-dry the day's clients", at: "home", scene: "talk", hours: 6 },
        { name: "sweep", task: "Sweep up the hair and wash the brushes", at: "home", scene: "craft", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["telephone-operator"],
    rises: 7, paid: "wage", boss: "supervisor", skill: "speech", wiki: ["Switchboard operator", "Telephone exchange"],
    day: { title: "At the switchboard", steps: [
      { name: "board", task: "Take your seat at the switchboard and put on the headset", at: "workplace", scene: "rest", hours: 1 },
      { name: "connect", task: "Ask \"Number, please?\" and plug each call through", at: "workplace", scene: "talk", hours: 6 },
      { name: "handover", task: "Hand the board to the night operator and sign out with the {boss}", at: "workplace", scene: "talk", hours: 1 },
    ] },
  },
  {
    ids: ["office-boy"],
    rate: 0.5, rises: 8, paid: "wage", boss: "chief clerk", skill: "wayfaring", wiki: ["Messenger", "Clerk"],
    day: { title: "Running for the office", steps: [
      { name: "open", task: "Sweep the office, light the fire and fill the inkwells", at: "workplace", scene: "craft", hours: 1 },
      { name: "copy", task: "Copy the day's letters in the letter press for the {boss}", at: "workplace", scene: "craft", hours: 3 },
      { name: "run", task: "Run letters and parcels round town and to the post", at: "client", client: true, scene: "walk", hours: 3 },
    ] },
  },
  {
    ids: ["engineer"],
    rate: 2.5, rises: 6, paid: "wage", boss: "works manager", skill: "crafting", wiki: ["Mechanical engineering", "Steam engine"],
    day: [
      { title: "Keeping the engines running", when: { years: [1820, 1900] }, steps: [
        { name: "boiler", task: "Check the boiler, the valves and the engine bearings before the shift", at: "workplace", scene: "warm", hours: 2 },
        { name: "fitters", task: "Oversee the fitters at the lathes", at: "workplace", scene: "craft", hours: 4 },
        { name: "plans", task: "Draw plans for a new engine at home", at: "home", scene: "craft", hours: 2 },
      ] },
      { title: "In the drawing office", when: { years: [1900, 10001] }, steps: [
        { name: "drawings", task: "Check the drawings for the next job", at: "workplace", scene: "craft", hours: 3 },
        { name: "floor", task: "Go down to the floor and sort out a machine that keeps failing", at: "workplace", scene: "craft", hours: 3 },
        { name: "report", task: "Write a report for the {boss}", at: "workplace", scene: "craft", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["scientist"],
    rate: 2.5, rises: 8, paid: "wage", boss: "laboratory director", skill: "crafting", wiki: ["Research and development", "Laboratory"],
    day: [
      { title: "Experiments in natural philosophy", when: { years: [-500, 1860] }, steps: [
        { name: "apparatus", task: "Calibrate the brass balances, lenses and glassware", at: "workplace", scene: "craft", hours: 2 },
        { name: "trial", task: "Run the day's trial and enter careful measurements in the notebook", at: "workplace", scene: "craft", card: "scholar-study", hours: 4 },
        { name: "correspond", task: "Write up your findings for the academy and check the meridian tables", at: "workplace", scene: "craft", card: "scholar-sky", hours: 2 },
      ] },
      { title: "A day in the laboratory", when: { years: [1860, 10001] }, steps: [
        { name: "set up", task: "Clean the glassware and calibrate the laboratory apparatus", at: "workplace", scene: "craft", hours: 2 },
        { name: "run", task: "Run the trial and log the readings cleanly", at: "workplace", scene: "craft", card: "scholar-study", hours: 4 },
        { name: "write", task: "Write up the results and review proofs for the {boss}", at: "workplace", scene: "craft", card: "scholar-lecture", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["lawyer"],
    rate: 3, rises: 8, paid: "fee", skill: "speech", wiki: ["Lawyer"],
    day: [
      { title: "Deeds and pleadings", when: { years: [1200, 1900], bounds: EUROPE }, steps: [
        { name: "draft", task: "Draft a deed and a will in your chambers", at: "home", scene: "craft", hours: 3 },
        { name: "client", task: "Take instructions from a client about a debt", at: "client", client: true, scene: "talk", hours: 2 },
        { name: "court", task: "Argue a case before the judge", at: "workplace", scene: "talk", hours: 2 },
      ] },
      { title: "Clients at dawn", when: { years: [-200, 500], bounds: MED }, steps: [
        { name: "callers", task: "Receive clients in your hall at dawn", at: "home", scene: "talk", hours: 2 },
        { name: "plead", task: "Plead a case in the forum", at: "market", label: "the forum", scene: "talk", hours: 3 },
        { name: "draft", task: "Draw up a contract and have it witnessed", at: "home", scene: "craft", hours: 2 },
      ] },
      { title: "Before the qadi", when: { years: [750, 1900], bounds: ISLAMIC }, steps: [
        { name: "contract", task: "Draw up a contract of sale for witnesses to sign", at: "home", scene: "craft", hours: 3 },
        { name: "qadi", task: "Go with a client to the qadi and speak for them", at: "client", client: true, scene: "talk", hours: 3 },
        { name: "fee", task: "Collect your fee", at: "home", scene: "market", hours: 1 },
      ] },
      { title: "Petitions at the court", when: { years: [1600, 1950], bounds: SOUTH_ASIA }, steps: [
        { name: "petition", task: "Write petitions for clients waiting on your veranda", at: "home", scene: "craft", hours: 3 },
        { name: "wait", task: "Wait at the court for your case to be called", at: "workplace", scene: "rest", hours: 3 },
        { name: "argue", task: "Argue the case when it comes on", at: "workplace", scene: "talk", hours: 1 },
      ] },
      { title: "Office and court", when: { years: [1900, 10001] }, steps: [
        { name: "papers", task: "Read the papers for this afternoon's case", at: "home", scene: "craft", hours: 2 },
        { name: "clients", task: "See clients about wills, leases and divorces", at: "home", scene: "talk", hours: 3 },
        { name: "court", task: "Appear in court", at: "workplace", scene: "talk", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["magistrate"],
    rate: 3, rises: 8, paid: "wage", skill: "speech", wiki: ["Magistrate"],
    day: [
      { title: "Hearing disputes", when: { years: [-600, 500], bounds: MED }, steps: [
        { name: "market", task: "Check the weights and the prices in the market", at: "market", scene: "market", hours: 2 },
        { name: "hear", task: "Hear the disputes brought to you", at: "market", scene: "talk", hours: 4 },
        { name: "streets", task: "See that the streets are clear and the drains run", at: "market", label: "the streets", scene: "walk", hours: 1 },
      ] },
      { title: "In the yamen", when: { years: [-200, 1912], bounds: CHINA }, steps: [
        { name: "hear", task: "Hear cases in the hall while plaintiffs kneel before you", at: "workplace", scene: "talk", hours: 3 },
        { name: "registers", task: "Read the tax registers and the clerks' reports", at: "workplace", scene: "craft", hours: 3 },
        { name: "inquest", task: "Go out to view a body and question the neighbours", at: "client", client: true, scene: "talk", hours: 2 },
      ] },
      { title: "The qadi's court", when: { years: [700, 1900], bounds: ISLAMIC }, steps: [
        { name: "hear", task: "Hear disputes over debts, marriages and inheritances", at: "workplace", scene: "talk", hours: 4 },
        { name: "contracts", task: "Check the contracts the notaries bring for your seal", at: "workplace", scene: "craft", hours: 2 },
        { name: "orphans", task: "Go over the accounts of orphans' property and endowments", at: "home", scene: "craft", hours: 1 },
      ] },
      { title: "Justice of the peace", when: { years: [1350, 1900], bounds: EUROPE }, steps: [
        { name: "complaints", task: "Hear complaints in your parlour and sign warrants", at: "home", scene: "talk", hours: 3 },
        { name: "depositions", task: "Take sworn statements about a theft", at: "home", scene: "craft", hours: 2 },
        { name: "sessions", task: "Sit with the other justices at the sessions", at: "workplace", scene: "talk", hours: 3 },
      ] },
      { title: "The morning list", when: { years: [1900, 10001] }, steps: [
        { name: "list", task: "Hear the morning list: drunkenness, theft and unpaid fines", at: "workplace", scene: "talk", hours: 4 },
        { name: "warrants", task: "Sign warrants and summonses", at: "workplace", scene: "craft", hours: 1 },
        { name: "reports", task: "Read the probation reports for tomorrow", at: "home", scene: "craft", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["army-officer"],
    rate: 2.5, rises: 6, paid: "wage", boss: "colonel", skill: "arms", wiki: ["Military officer", "Drill"],
    day: [
      { title: "Drilling the men", when: { years: [-3000, 1500] }, steps: [
        { name: "drill", task: "Drill the men in keeping their line with spear and shield", at: "market", label: "the square", scene: "walk", hours: 3 },
        { name: "inspect", task: "Inspect their weapons and the rations", at: "market", label: "the square", scene: "craft", hours: 2 },
        { name: "report", task: "Report to your commander", at: "home", scene: "talk", hours: 1 },
      ] },
      { title: "Loading and firing", when: { years: [1500, 1870] }, steps: [
        { name: "drill", task: "Drill the company in loading and firing by numbers", at: "market", label: "the square", scene: "walk", hours: 3 },
        { name: "inspect", task: "Inspect the muskets, the flints and the men's coats", at: "market", label: "the square", scene: "craft", hours: 2 },
        { name: "mess", task: "Dine with the other officers and hear what the {boss} wants", at: "home", scene: "talk", hours: 2 },
      ] },
      { title: "Parade and paperwork", when: { years: [1870, 10001] }, steps: [
        { name: "parade", task: "Take the morning parade and inspection", at: "market", label: "the square", scene: "walk", hours: 2 },
        { name: "range", task: "Take the platoon through rifle practice", at: "wild", scene: "walk", hours: 3 },
        { name: "returns", task: "Deal with leave, punishments and the returns for the {boss}", at: "home", scene: "craft", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["mill-owner"],
    rate: 5, rises: 6, paid: "takings", skill: "trade", wiki: ["Cotton mill", "Textile manufacturing"],
    day: [
      { title: "Minding the mill", when: { years: [1780, 1900] }, steps: [
        { name: "floor", task: "Walk the mill floor when the bell rings and see who is late", at: "workplace", scene: "walk", hours: 2 },
        { name: "books", task: "Go over the wages book and the orders with the manager", at: "workplace", scene: "craft", hours: 3 },
        { name: "exchange", task: "Buy raw cotton and sell cloth on the exchange", at: "market", scene: "market", hours: 3 },
      ] },
      { title: "Orders and unions", when: { years: [1900, 10001] }, steps: [
        { name: "orders", task: "Go through the orders and the accounts", at: "workplace", scene: "craft", hours: 3 },
        { name: "union", task: "Meet the union about the new rates", at: "workplace", scene: "talk", hours: 2 },
        { name: "buyers", task: "Take a buyer to lunch", at: "market", scene: "talk", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["tobacconist"],
    rate: 1.5, rises: 7, paid: "takings", skill: "trade", wiki: ["Tobacconist", "Snuff (tobacco)"],
    day: [
      { title: "Leaf, twist and snuff", when: { years: [1600, 1900] }, steps: [
        { name: "cut", task: "Cut the leaf and weigh out twist and snuff", at: "home", scene: "craft", hours: 3 },
        { name: "sell", task: "Sell tobacco, snuff and clay pipes over the counter", at: "door", label: "your counter", scene: "market", hours: 4 },
        { name: "buy", task: "Buy leaf from the importer", at: "market", scene: "market", hours: 1 },
      ] },
      { title: "Shredding the leaf", when: { years: [1600, 10001], bounds: ISLAMIC }, steps: [
        { name: "shred", task: "Shred the leaf fine with the long knife", at: "home", scene: "craft", hours: 3 },
        { name: "sell", task: "Sell tobacco for pipes and water pipes", at: "door", label: "your counter", scene: "market", hours: 4 },
        { name: "buy", task: "Buy bales of leaf in the market", at: "market", scene: "market", hours: 1 },
      ] },
      { title: "Behind the counter", when: { years: [1900, 10001] }, steps: [
        { name: "papers", task: "Unpack the newspapers and the cigarettes", at: "home", scene: "haul", hours: 1 },
        { name: "sell", task: "Sell cigarettes, cigars, papers and sweets", at: "door", label: "your counter", scene: "market", hours: 6 },
        { name: "pay", task: "Pay the wholesaler", at: "market", scene: "market", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["paan-seller"],
    rate: 0.9, rises: 9, paid: "takings", skill: "trade", wiki: ["Paan", "Betel"],
    day: { title: "At the paan stall", steps: [
      { name: "leaves", task: "Wash the betel leaves and wrap them in a wet cloth", at: "home", scene: "craft", hours: 1 },
      { name: "fold", task: "Spread lime and catechu, add areca nut and spices, and fold each paan to order", at: "door", label: "your stall", scene: "market", hours: 5 },
      { name: "evening", task: "Sell to the evening crowd", at: "market", scene: "market", hours: 2 },
    ] },
  },
  {
    ids: ["stagehand"],
    rate: 0.9, rises: 10, paid: "wage", boss: "stage manager", skill: "crafting", wiki: ["Stagehand"],
    day: [
      { title: "Behind the scenes", when: [{ bounds: [-180, -90, 129, 90] }, { bounds: [146, -90, 180, 90] }], steps: [
        { name: "set", task: "Set the scenery and check the ropes", at: "workplace", scene: "craft", hours: 3 },
        { name: "change", task: "Change the scenes in the dark on the {boss}'s word", at: "workplace", scene: "haul", hours: 3 },
        { name: "strike", task: "Clear the stage and sweep it", at: "workplace", scene: "craft", hours: 1 },
      ] },
      { title: "Dressed in black", when: { years: [1650, 10001], bounds: JAPAN }, steps: [
        { name: "props", task: "Lay out the props in the order the play needs them", at: "workplace", scene: "craft", hours: 2 },
        { name: "onstage", task: "Dress in black and hand the actors their props on stage", at: "workplace", scene: "talk", hours: 4 },
        { name: "strike", task: "Put the props away and sweep the stage", at: "workplace", scene: "craft", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["car-thief"],
    rate: 1.5, rises: 21, paid: "takings", skill: "trade", wiki: ["Motor vehicle theft"],
    day: { title: "A night after cars", steps: [
      { name: "look", task: "Walk the streets looking for a car worth taking", at: "market", label: "the streets", scene: "walk", hours: 3 },
      { name: "take", task: "Start it without the key and drive it away", at: "market", label: "the streets", scene: "craft", hours: 1 },
      { name: "hide", task: "Hide it, change the plates and wait for the buyer", at: "yard", scene: "craft", hours: 3 },
    ] },
  },
  {
    ids: ["bicycle-thief"],
    rate: 0.8, rises: 9, paid: "takings", skill: "trade", wiki: ["Bicycle theft"],
    day: { title: "A day after bicycles", steps: [
      { name: "watch", task: "Watch the bicycles left outside shops and offices", at: "market", scene: "rest", hours: 3 },
      { name: "take", task: "Ride off on one while its owner is inside", at: "market", scene: "walk", hours: 1 },
      { name: "sell", task: "Repaint it, swap the parts and sell it at the market", at: "yard", scene: "craft", hours: 3 },
    ] },
  },
  {
    ids: ["envoy"],
    rate: 3, rises: 8, paid: "wage", skill: "speech", wiki: ["Diplomacy", "Ambassador"],
    day: [
      { title: "Waiting for an audience", when: { years: [-3000, 1500] }, steps: [
        { name: "gifts", task: "Check the gifts and the letters you carry from your ruler", at: "home", scene: "craft", hours: 1 },
        { name: "wait", task: "Wait to be called before the lord of this place", at: "client", client: true, scene: "rest", hours: 4 },
        { name: "news", task: "Find out in the market what people say about the war", at: "market", scene: "talk", hours: 2 },
      ] },
      { title: "Dispatches", when: { years: [1500, 10001] }, steps: [
        { name: "call", task: "Call on a minister and press your government's case", at: "client", client: true, scene: "talk", hours: 3 },
        { name: "dine", task: "Dine with the town's notables and listen", at: "client", client: true, scene: "talk", hours: 2 },
        { name: "dispatch", task: "Write the day's dispatch home in cipher", at: "home", scene: "craft", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["rat-catcher"],
    rate: 0.8, rises: 7, paid: "fee", skill: "hunting", wiki: ["Rat-catcher", "Ratting"],
    day: [
      { title: "Rats or mice", when: { years: [1500, 1830] }, steps: [
        { name: "bait", task: "Mix arsenic into meal for the baits", at: "home", scene: "craft", hours: 1 },
        { name: "cry", task: "Walk the streets crying \"Rats or mice!\" with your traps on a pole", at: "market", label: "the streets", scene: "walk", hours: 2 },
        { name: "clear", task: "Set traps and lay baits in a house's cellar and barn", at: "client", client: true, scene: "craft", hours: 4 },
      ] },
      { title: "Ferrets and terriers", when: { years: [1830, 1920] }, steps: [
        { name: "feed", task: "Feed the ferrets and the terriers", at: "home", scene: "tend", hours: 1 },
        { name: "clear", task: "Clear a stable or a warehouse with the ferrets and the dogs", at: "client", client: true, scene: "gather", hours: 5 },
        { name: "pit", task: "Sell the live rats to a publican for his rat pit", at: "market", scene: "market", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["bath-attendant"],
    rate: 0.7, rises: 5, paid: "wage", boss: "bath keeper", skill: "speech", wiki: ["Public bathing"],
    day: [
      { title: "At the baths", when: { years: [1200, 1850], bounds: [-10, 43, 30, 60] }, steps: [
        { name: "heat", task: "Fetch water and help stoke the fire before the bathers come", at: "well", scene: "water", hours: 2 },
        { name: "wash", task: "Wash and shave the bathers, and cup the ones who ask", at: "workplace", scene: "talk", hours: 5 },
        { name: "tubs", task: "Scour the tubs and hang the cloths to dry", at: "workplace", scene: "craft", hours: 1 },
      ] },
      { title: "At the Turkish baths", when: { years: [1850, 10001], bounds: [-10, 43, 30, 60] }, steps: [
        { name: "towels", task: "Lay out towels and sheets in the cooling room", at: "workplace", scene: "craft", hours: 1 },
        { name: "shampoo", task: "Soap and massage bathers on the slab in the hot room", at: "workplace", scene: "craft", hours: 5 },
        { name: "laundry", task: "Bundle the wet towels for the laundry", at: "workplace", scene: "haul", hours: 1 },
      ] },
      { title: "In the thermae", when: { years: [-300, 640], bounds: MED }, steps: [
        { name: "clothes", task: "Mind the bathers' clothes in the changing room", at: "workplace", scene: "rest", hours: 3 },
        { name: "scrape", task: "Oil the bathers and scrape them down with the strigil", at: "workplace", scene: "craft", hours: 4 },
        { name: "sweep", task: "Sweep out the oil and dirt from the hot room", at: "workplace", scene: "craft", hours: 1 },
      ] },
      { title: "In the hammam", when: { years: [700, 10001], bounds: ISLAMIC }, steps: [
        { name: "basins", task: "Fill the basins and lay out towels and wooden clogs", at: "workplace", scene: "water", hours: 1 },
        { name: "scrub", task: "Scrub the bathers with a rough mitt on the hot stone, then soap them", at: "workplace", scene: "craft", hours: 5 },
        { name: "towels", task: "Wring out the towels and hang them on the roof", at: "workplace", scene: "craft", hours: 1 },
      ] },
      { title: "At the sento", when: { years: [1590, 10001], bounds: JAPAN }, steps: [
        { name: "fire", task: "Feed scrap wood into the boiler", at: "workplace", scene: "warm", hours: 2 },
        { name: "backs", task: "Scrub customers' backs for a tip", at: "workplace", scene: "craft", hours: 4 },
        { name: "clean", task: "Drain and scrub the bath after closing", at: "workplace", scene: "water", hours: 2 },
      ] },
      { title: "In the banya", when: { years: [1000, 10001], bounds: RUSSIA }, steps: [
        { name: "stove", task: "Heat the stones and bring in the water", at: "workplace", scene: "warm", hours: 2 },
        { name: "steam", task: "Throw water on the stones and beat the bathers with birch switches", at: "workplace", scene: "craft", hours: 4 },
        { name: "sweep", task: "Sweep the leaves out and air the steam room", at: "workplace", scene: "craft", hours: 1 },
      ] },
    ],
  },
];
