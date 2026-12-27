import type { Recipe } from "./recipes";

const ISLAMIC = [-17, 12, 63, 45] as const;
const EAST_ASIA = [100, 18, 146, 46] as const;

// The days of the trades in characters/foundation-work.ts. "Workplace" is the
// religious house for those who hold a post there, else their own shop.
export const foundationRecipes: Recipe[] = [
  {
    ids: ["fossor"],
    rises: 6, skill: "stonework", wiki: ["Fossor", "Gravedigger", "Catacombs of Rome"],
    day: [
      { title: "Digging a grave", steps: [
        { name: "mark", task: "Mark out the plot and lift the turf", at: "workplace", scene: "craft", hours: 1 },
        { name: "dig", task: "Dig the grave down to depth and shore up the sides", at: "workplace", scene: "haul", hours: 4 },
        { name: "fill", task: "Fill it in after the burial and lay the turf back", at: "workplace", scene: "haul", hours: 2 },
      ] },
      { title: "Cutting graves in the catacombs", when: { years: [150, 500], bounds: [6, 36, 19, 47] }, steps: [
        { name: "lamp", task: "Fill your lamp and sharpen your pick", at: "home", scene: "craft", hours: 1 },
        { name: "cut", task: "Cut a new grave shelf in the gallery wall and carry out the rubble", at: "workplace", scene: "haul", hours: 5 },
        { name: "sell", task: "Agree the price of a grave with a family", at: "client", client: true, scene: "talk", hours: 1 },
      ] },
      // Full churchyards were dug over and the old bones stacked in a charnel house.
      { title: "Clearing old graves", when: { years: [1200, 1850], faith: /Christian|Catholic|Orthodox|Anglican|Protestant/i }, steps: [
        { name: "open", task: "Dig out an old grave so it can be used again", at: "workplace", scene: "haul", hours: 4 },
        { name: "bones", task: "Carry the bones to the charnel house", at: "workplace", scene: "haul", hours: 2 },
        { name: "stack", task: "Stack the skulls and long bones on the charnel shelves", at: "workplace", scene: "craft", hours: 1 },
      ] },
      { title: "Digging a grave toward Mecca", when: { years: [630, 10001], faith: /Islam|Muslim/i }, steps: [
        { name: "mark", task: "Mark out the grave in line with the direction of Mecca", at: "workplace", scene: "craft", hours: 1 },
        { name: "dig", task: "Dig the grave and cut a side niche for the body on the Mecca side", at: "workplace", scene: "haul", hours: 4 },
        { name: "close", task: "Close the niche with bricks and fill the grave after the prayers", at: "workplace", scene: "haul", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["pilgrim"],
    rate: 0, rises: 5, skill: "wayfaring", wiki: ["Pilgrimage"],
    day: [
      // First, so it is also the day anywhere the others do not fit.
      { title: "A day at the holy place", when: { years: [-10000, 300] }, steps: [
        { name: "wash", task: "Wash and put on clean clothes", at: "home", scene: "water", hours: 1 },
        { name: "offer", task: "Go to the holy place and make your offering", at: "shrine", scene: "rest", hours: 3 },
        { name: "token", task: "Buy food and a small token to take home", at: "market", scene: "market", hours: 1 },
      ] },
      { title: "A day at the shrine", when: [{ years: [300, 10001], bounds: [-11, 36, 30, 62] }, { years: [300, 10001], bounds: [34.9, 31.6, 35.4, 32] }], steps: [
        { name: "mass", task: "Hear Mass at dawn", at: "shrine", scene: "rest", hours: 1 },
        { name: "shrine", task: "Wait your turn to kneel at the shrine and leave a coin", at: "shrine", scene: "rest", hours: 3 },
        { name: "badge", task: "Buy a pilgrim's badge from the stalls to pin on your hat", at: "market", scene: "market", hours: 1 },
      ] },
      { title: "A day of the pilgrimage", when: { years: [630, 10001], bounds: [38, 20, 41, 25] }, steps: [
        { name: "circle", task: "Walk seven times round the Kaaba", at: "shrine", scene: "walk", hours: 2 },
        { name: "hills", task: "Walk seven times between the hills of Safa and Marwa", at: "shrine", scene: "walk", hours: 2 },
        { name: "zamzam", task: "Drink from the Zamzam well and fill a flask to take home", at: "well", scene: "water", hours: 1 },
      ] },
      { title: "A day at the river", when: { years: [-500, 10001], bounds: [68, 5, 97, 32] }, steps: [
        { name: "bathe", task: "Bathe in the river at dawn", at: "water", scene: "water", hours: 1 },
        { name: "offer", task: "Offer flowers and water at the temple", at: "shrine", scene: "rest", hours: 2 },
        // The pilgrim priests of Varanasi and Gaya kept registers of the families they served.
        { name: "rites", task: "Pay a pilgrim priest to perform the rites for your dead", at: "shrine", scene: "talk", hours: 2 },
      ] },
      { title: "A day at the Bodhi tree", when: { years: [-250, 1300], bounds: [84.5, 24.3, 85.5, 25.1] }, steps: [
        { name: "circle", task: "Walk round the temple and the Bodhi tree, keeping them on your right", at: "shrine", scene: "walk", hours: 2 },
        { name: "offer", task: "Offer lamps and flowers under the tree", at: "shrine", scene: "rest", hours: 2 },
        { name: "sit", task: "Sit and meditate where the Buddha sat", at: "shrine", scene: "rest", hours: 2 },
      ] },
      { title: "A day at the shrines", when: { years: [900, 10001], bounds: [129, 30, 146, 46] }, steps: [
        { name: "purify", task: "Rinse your hands and mouth at the water basin", at: "shrine", scene: "water", hours: 1 },
        { name: "pray", task: "Climb the steps and pray at each hall", at: "shrine", scene: "walk", hours: 3 },
        { name: "charm", task: "Buy a protective charm from the shrine office", at: "market", scene: "market", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["illuminator"],
    rate: 1.5, rises: 7, skill: "crafting", wiki: ["Illuminated manuscript"], stations: ["desk", "bench"],
    day: [
      { title: "Gilding a page", steps: [
        { name: "gesso", task: "Lay gesso on the big initials and let it set", at: "workplace", scene: "craft", hours: 1 },
        { name: "gild", task: "Lay gold leaf on the raised letters and burnish it with a tooth", at: "workplace", scene: "craft", hours: 3 },
        { name: "paint", task: "Paint the borders and the little pictures in the margins", at: "workplace", scene: "craft", hours: 3 },
      ] },
      { title: "Illuminating a Qur'an", when: { years: [800, 1900], bounds: ISLAMIC }, steps: [
        { name: "colours", task: "Grind lapis and mix gold powder with gum", at: "workplace", scene: "craft", hours: 1 },
        { name: "headings", task: "Draw the chapter headings and the verse markers in gold", at: "workplace", scene: "craft", hours: 4 },
        { name: "border", task: "Paint the border of the opening pages in blue and gold", at: "workplace", scene: "craft", hours: 2 },
      ] },
      { title: "Painting a miniature", when: { years: [1300, 1850], bounds: [26, 20, 90, 42] }, steps: [
        { name: "burnish", task: "Burnish the paper smooth with a stone", at: "workplace", scene: "craft", hours: 1 },
        { name: "draw", task: "Draw the scene from the poem in a fine outline", at: "workplace", scene: "craft", hours: 3 },
        { name: "colour", task: "Fill in the colours with a squirrel-hair brush, the finest last", at: "workplace", scene: "craft", hours: 3 },
      ] },
      { title: "Painting a sutra frontispiece", when: { years: [700, 1600], bounds: [124, 30, 146, 46] }, steps: [
        { name: "paper", task: "Dye the paper deep blue with indigo", at: "workplace", scene: "craft", hours: 1 },
        { name: "draw", task: "Draw the Buddha preaching in gold paint", at: "workplace", scene: "craft", hours: 4 },
        { name: "rule", task: "Rule the columns in silver for the copyist", at: "workplace", scene: "craft", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["bookbinder"],
    rate: 1.2, rises: 7, skill: "crafting", wiki: ["Bookbinding"], stations: ["bench", "workbench"],
    day: [
      { title: "Binding a book", when: { bounds: [-18, -35, 100, 72] }, steps: [
        { name: "fold", task: "Fold the quires and press them flat", at: "workplace", scene: "craft", hours: 2 },
        { name: "sew", task: "Sew the quires onto cords on the sewing frame", at: "workplace", scene: "craft", hours: 3 },
        { name: "cover", task: "Lace on the boards and cover them in leather", at: "workplace", scene: "craft", hours: 2 },
      ] },
      { title: "Binding a Qur'an", when: { years: [800, 1900], bounds: ISLAMIC }, steps: [
        { name: "sew", task: "Sew the quires and glue the spine", at: "workplace", scene: "craft", hours: 2 },
        { name: "cover", task: "Cover the boards in goatskin with a flap to wrap the front edge", at: "workplace", scene: "craft", hours: 3 },
        { name: "stamp", task: "Press a pattern into the leather with heated stamps", at: "workplace", scene: "craft", hours: 2 },
      ] },
      { title: "Finishing in the bindery", when: { years: [1500, 10001], bounds: [-125, 25, 40, 62] }, steps: [
        { name: "pare", task: "Pare the leather thin at the edges", at: "workplace", scene: "craft", hours: 2 },
        { name: "tool", task: "Tool the spine in gold with heated brass tools", at: "workplace", scene: "craft", hours: 3 },
        { name: "deliver", task: "Take the bound books back to the bookseller", at: "market", scene: "haul", hours: 1 },
      ] },
      { title: "Stitching printed books", when: { years: [1400, 1950], bounds: EAST_ASIA }, steps: [
        { name: "fold", task: "Fold the printed sheets in half and stack them in order", at: "workplace", scene: "craft", hours: 3 },
        { name: "stitch", task: "Punch holes down the spine and stitch through the paper covers", at: "workplace", scene: "craft", hours: 3 },
        { name: "trim", task: "Trim the edges and write the title on the cover slip", at: "workplace", scene: "craft", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["astronomer"],
    rate: 1.8, rises: 7, skill: "wayfaring", wiki: ["Astronomy", "Observatory"], stations: ["desk", "bench"],
    day: [
      { title: "Charting the heavens", steps: [
        { name: "check", task: "Check the meridian ring, plumb line and sighting scales", at: "workplace", scene: "craft", hours: 2 },
        { name: "reckon", task: "Compute the solar noon altitude and planetary ephemeris", at: "workplace", scene: "craft", card: "scholar-sky", hours: 3 },
        { name: "log", task: "Enter the corrected lunar tables in the observatory register", at: "workplace", scene: "craft", hours: 2 },
      ] },
      { title: "Working the equatorial dome", when: { years: [1650, 10001] }, steps: [
        { name: "clock", task: "Rate the sidereal regulator clock and log the barometer", at: "workplace", scene: "craft", hours: 1 },
        { name: "plate", task: "Reduce last night's star transit measurements and charts", at: "workplace", scene: "craft", card: "scholar-sky", hours: 4 },
        { name: "dome", task: "Inspect the dome shutter and brass refractor lenses before dusk", at: "workplace", scene: "craft", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["librarian"],
    rate: 1.4, rises: 7, skill: "trade", wiki: ["Library"], stations: ["desk"],
    day: [
      { title: "Keeping the library stacks", steps: [
        { name: "inspect", task: "Air the cases and check the bindings and scroll labels for damp", at: "workplace", scene: "walk", card: "scholar-study", hours: 2 },
        { name: "catalogue", task: "Register new acquisitions and collate damaged folios", at: "workplace", scene: "craft", hours: 3 },
        { name: "readers", task: "Issue volumes to visiting scholars and lock the rare vault", at: "workplace", scene: "talk", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["professor"],
    rate: 2.0, rises: 7, skill: "speech", wiki: ["University", "Madrasa"], stations: ["desk"],
    day: [
      { title: "Lecturing and disputation", steps: [
        { name: "prepare", task: "Annotate your text and mark the authorities for today's lecture", at: "workplace", scene: "craft", card: "scholar-study", hours: 2 },
        { name: "lecture", task: "Deliver the morning lecture and answer students' objections", at: "workplace", scene: "talk", card: "scholar-lecture", hours: 3 },
        { name: "council", task: "Examine candidates and dine with the senior fellows", at: "workplace", scene: "talk", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["student"],
    rate: 0.4, rises: 7, skill: "speech", wiki: ["Student"], stations: ["desk"],
    day: [
      { title: "A day of study", steps: [
        { name: "attend", task: "Attend the master's morning lecture and take down the glosses", at: "workplace", scene: "talk", hours: 2 },
        { name: "copy", task: "Copy passages in the reading hall and verify your citations", at: "workplace", scene: "craft", card: "scholar-study", hours: 3 },
        { name: "debate", task: "Practise disputation with fellow students in the courtyard", at: "market", scene: "talk", card: "scholar-lecture", hours: 2 },
      ] },
    ],
  },
  {
    ids: ["botanist"],
    rate: 1.4, rises: 6, skill: "foraging", wiki: ["Botanical garden", "Physic garden"], stations: ["bench"],
    day: [
      { title: "Tending the physic garden", steps: [
        { name: "beds", task: "Weed, water and label the medicinal and specimen beds", at: "workplace", scene: "tend", hours: 3 },
        { name: "press", task: "Press dried leaves into the herbarium and sketch seed pods", at: "workplace", scene: "craft", card: "scholar-study", hours: 3 },
        { name: "dispense", task: "Deliver dried medicinal herbs to the hospital dispensary and apothecary", at: "market", scene: "talk", card: "apothecary-counter", hours: 1 },
      ] },
    ],
  },
  {
    ids: ["monastic"],
    rate: 0.4, rises: 5, skill: "speech", wiki: ["Monasticism", "Rule of Saint Benedict", "Sangha"], stations: ["desk", "bench"],
    day: [
      { title: "Ora et Labora in the abbey", when: { bounds: [-18, 25, 50, 72] }, steps: [
        { name: "matins", task: "Chant Matins and Lauds in the abbey church and attend morning Chapter", at: "shrine", scene: "rest", card: "monastic-hours", hours: 2 },
        { name: "labour", task: "Copy manuscripts in the scriptorium, tend the physic garden, or nurse the infirmary", at: "workplace", scene: "craft", card: "monastic-labour", hours: 4 },
        { name: "vespers", task: "Distribute bread at the almonry gate and return to choir for Vespers", at: "shrine", scene: "rest", card: "monastic-gate", hours: 2 },
      ] },
      { title: "A day in the Sangha", when: { bounds: [65, -10, 150, 50] }, steps: [
        { name: "alms", task: "Chant at dawn in the main hall and walk the morning alms round", at: "shrine", scene: "walk", card: "monastic-alms", hours: 2 },
        { name: "study", task: "Copy sutras, join the courtyard dharma debate, or tend the monastic infirmary", at: "workplace", scene: "craft", card: "monastic-debate", hours: 4 },
        { name: "lamps", task: "Sweep the stupa court, welcome pilgrims, and light the evening lamps for chanting", at: "shrine", scene: "rest", card: "monastic-hours", hours: 2 },
      ] },
      { title: "A day in the monastery", steps: [
        { name: "office", task: "Attend dawn prayer and morning reading in the cloister", at: "shrine", scene: "rest", card: "monastic-hours", hours: 2 },
        { name: "work", task: "Keep your appointed monastery duty in the scriptorium, garden, or infirmary", at: "workplace", scene: "craft", card: "monastic-labour", hours: 4 },
        { name: "evening", task: "Welcome travellers at the gate and gather for evening chanting", at: "shrine", scene: "rest", card: "monastic-gate", hours: 2 },
      ] },
    ],
  },
];
