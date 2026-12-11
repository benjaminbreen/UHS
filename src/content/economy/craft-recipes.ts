import type { Recipe } from "./recipes";

const MEDITERRANEAN = [-10, 28, 45, 46] as const;
const EUROPE = [-12, 34, 36, 62] as const;
const SOUTH_ASIA = [60, 5, 97, 37] as const;
const EAST_ASIA = [95, 18, 146, 46] as const;
const JAPAN = [129, 30, 146, 46] as const;
const ISLAMIC = [-17, 12, 70, 44] as const;
const WEST_AFRICA = [-18, -10, 30, 15] as const;
const AFRICA = [-18, -35, 52, 15] as const;
const CARIBBEAN_AND_AMERICAS = [-120, -40, -30, 40] as const;
/** The Americas, Europe, Africa and the Near East. */
const WEST = { bounds: [-170, -56, 55, 72] } as const;
const LEVANT = [25, 28, 50, 40] as const;

// The workshop trades. A trade's first day is also its day wherever none fits.
export const craftRecipes: Recipe[] = [
  {
    ids: ["oil-presser"],
    rate: 0.9, rises: 5, paid: "wage", skill: "crafting", wiki: ["Olive oil extraction", "Sesame oil", "Palm oil"],
    stations: ["lever-press", "storage-jar", "pithos", "amphora"],
    day: [
      { title: "At the olive press", when: { bounds: MEDITERRANEAN }, steps: [
        { name: "crush", task: "Tip the olives into the basin and keep the mule turning the stone", at: "workplace", scene: "herd", hours: 3 },
        { name: "press", task: "Stack the mats of paste under the press and bear down on it", at: "workplace", scene: "haul", hours: 3 },
        { name: "settle", task: "Skim the oil off the water in the settling jars", at: "workplace", scene: "craft", hours: 2 },
      ] },
      { title: "Turning the ghani", when: { bounds: SOUTH_ASIA }, steps: [
        { name: "yoke", task: "Yoke the bullock to the ghani and keep it walking", at: "workplace", scene: "herd", hours: 4 },
        { name: "feed", task: "Feed sesame or mustard seed into the mortar and scrape down the cake", at: "workplace", scene: "craft", hours: 2 },
        { name: "sell", task: "Strain the oil and sell it by the measure", at: "market", scene: "market", hours: 2 },
      ] },
      { title: "At the wedge press", when: { bounds: EAST_ASIA }, steps: [
        { name: "roast", task: "Roast and steam the rapeseed and pack it into straw-bound cakes", at: "workplace", scene: "warm", hours: 2 },
        { name: "wedge", task: "Swing the ram to drive the wedges into the press", at: "workplace", scene: "haul", hours: 4 },
        { name: "jar", task: "Fill the oil jars and stack the spent cakes for fodder", at: "workplace", scene: "craft", hours: 2 },
      ] },
      { title: "Making palm oil", when: { bounds: WEST_AFRICA }, steps: [
        { name: "boil", task: "Boil the palm fruit until it softens", at: "workplace", scene: "cook", hours: 2 },
        { name: "pound", task: "Pound the fruit in the mortar and wring the oil out in water", at: "workplace", scene: "craft", hours: 4 },
        { name: "sell", task: "Skim the red oil into pots and take it to market", at: "market", scene: "market", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["cooper"],
    rate: 1.2, paid: "fee", skill: "woodcraft", wiki: ["Cooper (profession)", "Barrel", "Taru"],
    day: [
      { title: "Raising a cask", when: WEST, steps: [
        { name: "staves", task: "Shave the staves and plane their edges to fit", at: "home", scene: "craft", hours: 3 },
        { name: "raise", task: "Raise the staves in a hoop and bend them over a fire", scene: "warm", hours: 3 },
        { name: "deliver", task: "Drive the hoops home and roll the casks to the customer", at: "client", client: true, scene: "haul", hours: 2 },
      ] },
      { title: "Hooping sake tubs", when: { bounds: JAPAN, years: [1300, 10001] }, steps: [
        { name: "split", task: "Split cedar staves and plane them smooth", at: "home", scene: "craft", hours: 3 },
        { name: "hoop", task: "Plait bamboo hoops and bind the tubs tight", scene: "craft", hours: 3 },
        { name: "deliver", task: "Carry the tubs to the brewery", at: "client", client: true, scene: "haul", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["cobbler"],
    paid: "fee", skill: "crafting", wiki: ["Shoemaking", "Last (shoemaking)"],
    day: [
      { title: "At the last", steps: [
        { name: "cut", task: "Cut uppers and soles from the hide", at: "home", scene: "craft", hours: 2 },
        { name: "stitch", task: "Stitch the uppers to the soles over the last", at: "home", scene: "craft", hours: 4 },
        { name: "mend", task: "Mend the shoes people bring to the door", at: "door", scene: "talk", hours: 2 },
      ] },
      { title: "Soles and heels", when: { years: [1900, 10001] }, steps: [
        { name: "take in", task: "Take in worn shoes over the counter and write the tickets", at: "door", scene: "talk", hours: 1 },
        { name: "resole", task: "Strip the old soles and stitch or glue on new ones", at: "home", scene: "craft", hours: 5 },
        { name: "polish", task: "Polish the finished pairs and hand them back", at: "door", scene: "market", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["candle-maker"],
    paid: "takings", skill: "crafting", wiki: ["Candle", "Tallow", "Japan wax"],
    day: [
      { title: "Dipping tallow candles", when: WEST, steps: [
        { name: "render", task: "Render the tallow and strain out the scraps", at: "home", scene: "cook", hours: 2 },
        { name: "dip", task: "Dip the wicks again and again, letting each coat set", at: "home", scene: "craft", hours: 4 },
        { name: "sell", task: "Sell candles by the pound", at: "door", scene: "market", hours: 2 },
      ] },
      { title: "Rolling wax candles", when: { bounds: EAST_ASIA, years: [1000, 1950] }, steps: [
        { name: "melt", task: "Melt the plant wax in the pan", at: "home", scene: "cook", hours: 1 },
        { name: "roll", task: "Coat the paper-and-rush wicks by hand, layer by layer", at: "home", scene: "craft", hours: 5 },
        { name: "sell", task: "Sell candles to the temples and the shops", at: "market", scene: "market", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["soap-boiler"],
    rate: 0.8, paid: "wage", skill: "crafting", wiki: ["Soap", "Aleppo soap", "Nabulsi soap"],
    day: [
      { title: "Boiling a pan of soap", when: [{ years: [-10000, 900] }, { bounds: [-170, -56, LEVANT[0], 72] }, { bounds: [LEVANT[2], -56, 180, 72] }], steps: [
        { name: "lye", task: "Run water through the ashes to draw off the lye", at: "workplace", scene: "water", hours: 2 },
        { name: "boil", task: "Boil the fat and lye in the copper, stirring until it thickens", at: "workplace", scene: "warm", hours: 4 },
        { name: "cut", task: "Cut the set soap into bars and stack them to dry", at: "workplace", scene: "craft", hours: 2 },
      ] },
      { title: "Olive oil soap", when: { bounds: LEVANT, years: [900, 10001] }, steps: [
        { name: "lye", task: "Draw lye from saltwort ash and lime", at: "workplace", scene: "water", hours: 2 },
        { name: "boil", task: "Boil olive oil and lye in the great vat for days on end", at: "workplace", scene: "warm", hours: 3 },
        { name: "stamp", task: "Spread the soap on the floor, cut it, stamp each bar and stack them in towers", at: "workplace", scene: "craft", hours: 3 },
      ] },
    ],
  },
  {
    ids: ["glassblower"],
    rate: 1.3, rises: 5, paid: "wage", skill: "crafting", wiki: ["Glassblowing", "Annealing (glass)"],
    stations: ["kiln", "bench"],
    day: { title: "At the glass furnace", steps: [
      { name: "stoke", task: "Stoke the furnace and check the melt", at: "workplace", scene: "warm", hours: 2 },
      { name: "blow", task: "Gather glass on the pipe and blow the day's pieces", at: "workplace", scene: "craft", hours: 4 },
      { name: "anneal", task: "Set the new pieces to cool slowly and sort yesterday's", at: "workplace", scene: "craft", hours: 2 },
    ] },
  },
  {
    ids: ["watchmaker"],
    rate: 1.6, rises: 7, paid: "fee", skill: "crafting", wiki: ["Watchmaker", "Clockmaker"], bench: ["workbench"],
    day: [
      { title: "At the watch bench", steps: [
        { name: "take in", task: "Take in watches that have stopped and ask how they stopped", at: "door", scene: "talk", hours: 1 },
        { name: "clean", task: "Take the movements apart, clean and oil them", at: "home", scene: "craft", hours: 4 },
        { name: "repair", task: "Cut a new wheel or fit a new spring", at: "home", scene: "craft", hours: 3 },
      ] },
      // In the Swiss Jura, families made parts at home for the shops that assembled the watches.
      { title: "Parts for the assembler", when: { bounds: [5, 45.5, 8, 47.5], years: [1700, 1900] }, steps: [
        { name: "file", task: "File and finish a batch of wheels and pinions", at: "home", scene: "craft", hours: 5 },
        { name: "check", task: "Check every piece against the gauge", at: "home", scene: "craft", hours: 1 },
        { name: "deliver", task: "Take the finished parts to the assembler in town", at: "market", label: "the assembler's shop", scene: "walk", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["confectioner"],
    rate: 1.2, rises: 5, paid: "takings", skill: "crafting", wiki: ["Confectionery", "Mithai", "Turkish delight", "Wagashi"],
    bench: ["stove", "cooking-pot", "hearth"],
    day: [
      { title: "Boiling sugar for the shop", when: WEST, steps: [
        { name: "boil", task: "Boil the sugar to the hard crack and pull it", at: "home", scene: "cook", hours: 3 },
        { name: "shape", task: "Cut, shape and wrap the sweets", at: "home", scene: "craft", hours: 2 },
        { name: "sell", task: "Serve customers in the shop", at: "door", label: "your shop", scene: "market", hours: 3 },
      ] },
      { title: "At the sweet pans", when: { bounds: SOUTH_ASIA }, steps: [
        { name: "milk", task: "Boil down milk in the wide iron pan", at: "home", scene: "cook", hours: 3 },
        { name: "fry", task: "Fry jalebis and roll the milk sweets", at: "home", scene: "cook", hours: 2 },
        { name: "sell", task: "Sell from the trays at the front of the shop", at: "door", label: "your shop", scene: "market", hours: 3 },
      ] },
      { title: "Stirring Turkish delight", when: { bounds: [20, 30, 50, 45], years: [1770, 10001] }, steps: [
        { name: "stir", task: "Boil sugar and starch in the copper, stirring for hours", at: "home", scene: "cook", hours: 4 },
        { name: "cut", task: "Cut the set slab into cubes and roll them in sugar", at: "home", scene: "craft", hours: 1 },
        { name: "sell", task: "Sell by weight in the shop", at: "door", label: "your shop", scene: "market", hours: 3 },
      ] },
      { title: "Making sweets for the season", when: { bounds: JAPAN }, steps: [
        { name: "paste", task: "Cook the bean paste and steam the rice dough", at: "home", scene: "cook", hours: 3 },
        { name: "shape", task: "Shape the sweets to match the season", at: "home", scene: "craft", hours: 2 },
        { name: "sell", task: "Sell them in the shop and to tea houses", at: "door", label: "your shop", scene: "market", hours: 3 },
      ] },
    ],
  },
  {
    ids: ["sugar-boiler"],
    rate: 0.9, rises: 4, skill: "crafting", wiki: ["Sugarcane mill", "Jaggery", "Sugar"],
    day: [
      // Before the vacuum pan, juice was ladled down a row of open coppers, each hotter than the last.
      { title: "In the boiling house", when: { bounds: CARIBBEAN_AND_AMERICAS, years: [1500, 1880] }, steps: [
        { name: "juice", task: "Take the cane juice from the mill and lime it", at: "workplace", scene: "haul", hours: 1 },
        { name: "boil", task: "Skim the scum and ladle the juice down the line of boiling coppers", at: "workplace", scene: "warm", hours: 6 },
        { name: "strike", task: "Judge when the syrup is ready and pour it out to cool", at: "workplace", scene: "craft", hours: 1 },
      ] },
      { title: "Boiling jaggery", when: { bounds: SOUTH_ASIA, years: [-10000, 1950] }, steps: [
        { name: "crush", task: "Keep the bullocks turning the cane crusher", at: "workplace", scene: "herd", hours: 2 },
        { name: "boil", task: "Boil the juice down in the open pan, feeding the fire with dry cane", at: "workplace", scene: "warm", hours: 5 },
        { name: "mould", task: "Pour the thick syrup into moulds to set", at: "workplace", scene: "craft", hours: 1 },
      ] },
      { title: "At the vacuum pans", when: { years: [1880, 10001] }, steps: [
        { name: "check", task: "Check the juice coming through from the mills", at: "workplace", scene: "talk", hours: 1 },
        { name: "boil", task: "Watch the gauges and boil the syrup until the sugar grains", at: "workplace", scene: "warm", hours: 6 },
        { name: "drop", task: "Drop the pan into the centrifuges", at: "workplace", scene: "craft", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["net-maker"],
    rate: 0.9, paid: "fee", skill: "crafting", wiki: ["Fishing net"], stations: ["fishing-nets", "drying-rack"],
    day: { title: "Knotting and mending nets", steps: [
      { name: "twine", task: "Twist the twine and fill the netting needle", at: "home", scene: "craft", hours: 2 },
      { name: "knot", task: "Knot new mesh over the gauge stick", at: "home", scene: "craft", hours: 4 },
      { name: "mend", task: "Mend the torn nets spread out on the shore", at: "shore", scene: "craft", hours: 2 },
    ] },
  },
  {
    ids: ["hide-worker"],
    skill: "crafting", wiki: ["Brain tanning", "Hide (skin)"],
    day: { title: "Working a hide", steps: [
      { name: "scrape", task: "Scrape the flesh and fat from the hide on the frame", scene: "craft", hours: 3 },
      { name: "soften", task: "Rub in brains and fat and work the hide until it goes soft", scene: "craft", hours: 3 },
      { name: "smoke", task: "Smoke the hide over a slow fire so it stays soft after rain", at: "yard", scene: "warm", hours: 2 },
    ] },
  },
  {
    ids: ["match-worker"],
    rate: 0.5, paid: "wage", skill: "crafting", wiki: ["Match", "Phossy jaw"],
    day: { title: "In the match factory", steps: [
      { name: "frames", task: "Fill the dipping frames with splints", at: "workplace", scene: "craft", hours: 2 },
      { name: "box", task: "Cut the dried matches from the frames and fill the boxes", at: "workplace", scene: "craft", hours: 5 },
      { name: "count", task: "Have your boxes counted and hear what fines are docked", at: "workplace", scene: "talk", hours: 1 },
    ] },
  },
  {
    ids: ["garment-worker"],
    rate: 0.6, paid: "wage", skill: "crafting", wiki: ["Sweatshop", "Piece work", "Sewing machine"],
    day: [
      { title: "Piecework at the machine", when: { years: [1860, 1950] }, steps: [
        { name: "collect", task: "Collect a bundle of cut pieces from the contractor", at: "market", label: "the contractor's shop", scene: "haul", hours: 1 },
        { name: "sew", task: "Machine the seams, piece after piece", at: "home", scene: "craft", hours: 6 },
        { name: "return", task: "Return the finished garments and be paid by the piece", at: "market", label: "the contractor's shop", scene: "talk", hours: 1 },
      ] },
      { title: "On the sewing floor", when: { years: [1950, 10001] }, steps: [
        { name: "clock in", task: "Clock in and take your place at your machine", at: "workplace", scene: "talk", hours: 0.5 },
        { name: "sew", task: "Sew the same seam on bundle after bundle to make the target", at: "workplace", scene: "craft", hours: 7 },
        { name: "tickets", task: "Hand in your bundle tickets to be counted", at: "workplace", scene: "talk", hours: 0.5 },
      ] },
    ],
  },
  {
    ids: ["factory-hand"],
    rate: 0.8, rises: 5, paid: "wage", skill: "crafting", wiki: ["Factory", "Factory system"],
    day: [
      { title: "A shift at the mill", when: { years: [1780, 1910] }, steps: [
        { name: "gate", task: "Get through the gate before the bell stops", at: "workplace", scene: "walk", hours: 0.5 },
        { name: "mind", task: "Mind the machines, keep them fed and keep your hands clear of the belts", at: "workplace", scene: "craft", hours: 7 },
        { name: "clean", task: "Clean down the machines when the engine stops", at: "workplace", scene: "craft", hours: 1 },
      ] },
      { title: "A shift on the line", when: { years: [1910, 10001] }, steps: [
        { name: "clock in", task: "Clock in and take your place", at: "workplace", scene: "walk", hours: 0.5 },
        { name: "work", task: "Do your part on each piece as the line brings it", at: "workplace", scene: "craft", hours: 7 },
        { name: "clock out", task: "Clear your station and clock out", at: "workplace", scene: "craft", hours: 0.5 },
      ] },
    ],
  },
  {
    ids: ["machine-operator"],
    rate: 1.1, paid: "wage", skill: "crafting", wiki: ["Machine tool", "Machinist"],
    day: { title: "Running the machine", steps: [
      { name: "set up", task: "Check the setting and load the stock", at: "workplace", scene: "craft", hours: 1 },
      { name: "run", task: "Run the machine and measure every tenth piece", at: "workplace", scene: "craft", hours: 6 },
      { name: "clean", task: "Sweep up the shavings and write up your count", at: "workplace", scene: "craft", hours: 1 },
    ] },
  },
  {
    ids: ["craftsperson"],
    paid: "takings", skill: "crafting", wiki: ["Handicraft"],
    pieces: [
      { names: ["rope", "woven mats", "carved bowls"] },
      { when: { bounds: EUROPE }, names: ["a besom broom", "wooden spoons", "a rush-seated stool"] },
      { when: { bounds: EAST_ASIA }, names: ["bamboo baskets", "straw sandals", "a lacquered box"] },
      { when: { bounds: SOUTH_ASIA }, names: ["palm-leaf mats", "cane baskets", "a string bed"] },
      { when: { bounds: AFRICA }, names: ["calabash bowls", "palm mats", "a carved stool"] },
      { when: { bounds: [-118, -56, -34, 33] }, names: ["gourd bowls", "palm mats", "a carrying net"] },
    ],
    day: [
      { title: "Making {piece}", steps: [
        { name: "gather", task: "Get together the materials you need", at: "yard", scene: "haul", hours: 2 },
        { name: "make", task: "Make {piece}", at: "home", scene: "craft", hours: 5 },
        { name: "sell", task: "Sell what's finished", barter: "Trade what's finished with a neighbour", at: "market", scene: "market", hours: 1 },
      ] },
      { title: "Selling your work", steps: [
        { name: "pack", task: "Pack up what you've made", at: "home", scene: "haul", hours: 1 },
        { name: "sell", task: "Sell it at the market", barter: "Trade it with the neighbours", at: "market", scene: "market", hours: 5 },
        { name: "mend", task: "Mend something for a neighbour", at: "client", client: true, scene: "craft", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["instrument-maker"],
    rate: 1.4, rises: 7, paid: "fee", skill: "crafting", wiki: ["Luthier", "Piano tuning"], bench: ["workbench"],
    day: [
      { title: "At the instrument bench", when: { bounds: EUROPE }, steps: [
        { name: "wood", task: "Choose seasoned spruce and maple and split out the pieces", at: "home", scene: "craft", hours: 2 },
        { name: "build", task: "Bend the ribs, carve the plates and glue up the body", at: "home", scene: "craft", hours: 4 },
        { name: "adjust", task: "String and adjust an instrument for a customer", at: "door", scene: "talk", hours: 2 },
      ] },
      { title: "Tuning pianos", when: { years: [1840, 10001] }, steps: [
        { name: "pack", task: "Pack your tuning hammer and forks", at: "home", scene: "craft", hours: 0.5 },
        { name: "tune", task: "Tune pianos in customers' front rooms", at: "client", client: true, scene: "craft", hours: 5 },
        { name: "regulate", task: "Regulate the action on a piano in the workshop", at: "home", scene: "craft", hours: 2 },
      ] },
      { title: "Making a zither", when: { bounds: EAST_ASIA }, steps: [
        { name: "hollow", task: "Hollow out the paulownia board for the body", at: "home", scene: "craft", hours: 3 },
        { name: "lacquer", task: "Lacquer and polish the body", at: "home", scene: "craft", hours: 3 },
        { name: "string", task: "Fit the strings and bridges and try the tone", at: "home", scene: "craft", hours: 2 },
      ] },
      { title: "Making an oud", when: { bounds: ISLAMIC }, steps: [
        { name: "ribs", task: "Bend the thin ribs and glue them over the mould", at: "home", scene: "craft", hours: 3 },
        { name: "top", task: "Fit the soundboard and cut the rose", at: "home", scene: "craft", hours: 3 },
        { name: "try", task: "String it and play it for a customer", at: "door", scene: "talk", hours: 2 },
      ] },
      { title: "Making a sitar", when: { bounds: SOUTH_ASIA, years: [1700, 10001] }, steps: [
        { name: "gourd", task: "Cut and dry the gourd for the body", at: "home", scene: "craft", hours: 2 },
        { name: "neck", task: "Join the neck to the gourd and set the frets", at: "home", scene: "craft", hours: 4 },
        { name: "bridge", task: "Shape the bone bridge until the strings buzz right", at: "home", scene: "craft", hours: 2 },
      ] },
    ],
  },
  {
    // No theatre employer exists yet, so the wardrobe is wherever the trade's work spot is.
    ids: ["costume-maker"],
    paid: "wage", skill: "crafting", wiki: ["Costume design"],
    day: [
      { title: "Dressing the company", when: { years: [1570, 1880] }, steps: [
        { name: "mend", task: "Mend and press the costumes from last night", at: "workplace", label: "the wardrobe", scene: "craft", hours: 3 },
        { name: "sew", task: "Cut and sew a costume for the next play", at: "workplace", label: "the wardrobe", scene: "craft", hours: 3 },
        { name: "dress", task: "Dress the actors before the performance", at: "workplace", label: "the dressing rooms", scene: "talk", hours: 2 },
      ] },
      { title: "Fittings for the new production", when: { years: [1880, 10001] }, steps: [
        { name: "design", task: "Draw the designs and choose the cloth", at: "workplace", label: "the wardrobe", scene: "craft", hours: 2 },
        { name: "fit", task: "Fit the actors and pin the alterations", at: "workplace", label: "the wardrobe", scene: "talk", hours: 4 },
        { name: "dress", task: "Check the dressers have everything ready for tonight", at: "workplace", label: "the dressing rooms", scene: "talk", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["firekeeper"],
    rises: 5, skill: "woodcraft", wiki: ["Control of fire by early humans", "Fire making"],
    day: { title: "Keeping the fire", steps: [
      { name: "wood", task: "Bring in dry wood and tinder", at: "wild", scene: "gather", hours: 3 },
      { name: "feed", task: "Feed the fire and keep the embers alive", scene: "warm", hours: 4 },
      { name: "embers", task: "Carry embers to a household whose fire has gone out", at: "client", client: true, scene: "walk", hours: 1 },
    ] },
  },
  {
    ids: ["charcoal-burner"],
    rate: 0.8, rises: 5, paid: "takings", skill: "woodcraft", wiki: ["Charcoal burner", "Charcoal"],
    day: [
      { title: "Building a clamp", steps: [
        { name: "cut", task: "Cut and stack billets of wood", at: "wild", scene: "haul", hours: 3 },
        { name: "build", task: "Build the wood into a mound and cover it with turf and earth", scene: "craft", hours: 3 },
        { name: "light", task: "Drop embers down the chimney and seal it", scene: "warm", hours: 2 },
      ] },
      { title: "Watching the burn", steps: [
        { name: "watch", task: "Walk round the clamp and plug any hole where flame breaks through", scene: "warm", hours: 4 },
        { name: "sleep", task: "Sleep in snatches in your hut beside it", at: "home", scene: "rest", hours: 2 },
        { name: "rake", task: "Rake out the cooled charcoal and bag it", scene: "haul", hours: 2 },
      ] },
      { title: "At the charcoal kiln", when: { bounds: JAPAN }, steps: [
        { name: "load", task: "Stand the oak billets upright in the kiln", scene: "haul", hours: 3 },
        { name: "fire", task: "Fire the mouth and judge the burn by the colour of the smoke", scene: "warm", hours: 4 },
        { name: "smother", task: "Pull out the glowing charcoal and smother it in ash and sand", scene: "craft", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["motor-mechanic"],
    rate: 1.2, rises: 7, paid: "fee", skill: "crafting", wiki: ["Auto mechanic", "Automobile repair shop"], bench: ["workbench"],
    day: [
      { title: "In the garage", steps: [
        { name: "listen", task: "Ask what the car is doing and listen to the engine", at: "door", scene: "talk", hours: 1 },
        { name: "fix", task: "Strip down the fault and fix it", at: "home", scene: "craft", hours: 5 },
        { name: "test", task: "Take it round the block and settle the bill", at: "door", scene: "market", hours: 1 },
      ] },
      { title: "Servicing", steps: [
        { name: "oil", task: "Drain the oil and change the filters", at: "home", scene: "craft", hours: 3 },
        { name: "brakes", task: "Check the brakes, the tyres and the lights", at: "home", scene: "craft", hours: 3 },
        { name: "bill", task: "Write up the bill and hand back the keys", at: "door", scene: "talk", hours: 1 },
      ] },
      { title: "Roadside repairs", when: [{ bounds: AFRICA, years: [1950, 10001] }, { bounds: SOUTH_ASIA, years: [1950, 10001] }], steps: [
        { name: "lay out", task: "Spread your tools on a sack by the road", at: "door", scene: "craft", hours: 1 },
        { name: "strip", task: "Strip a gearbox and make a worn part fit again", at: "door", scene: "craft", hours: 5 },
        { name: "scrap", task: "Hunt the scrap dealers for a spare", at: "market", scene: "market", hours: 1 },
      ] },
    ],
  },
];
