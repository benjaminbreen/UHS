import type { WorldSetting } from "../geography/types";
import { customFor, type HouseholdCustom } from "./scoped";

/**
 * People held in a household who were not free to leave it: bought, born into
 * it, taken in war or pledged for a debt. Lines fill {name}, {as} and the
 * pronouns {she} {her} {him} {She} {Her}.
 */
export type HouseholdBondage = HouseholdCustom & {
  /** Means below which a household held nobody. */
  minMeans: number;
  /** Share of households above it holding someone, rising with means. */
  share: number;
  /** Share of a well-off household's servants who were unfree. */
  servants: number;
  ages: readonly [number, number];
  girls: number;
  /** What a bound member of the house is called: female, male. */
  word: readonly [string, string];
  lines: readonly string[];
};

type Box = readonly [number, number, number, number];
const MEDITERRANEAN: Box = [-10, 30, 37, 46];
const HAITI: Box = [-74.6, 17.9, -71.6, 20.1];
const DC: Box = [-77.15, 38.78, -76.9, 39.0];
const MARYLAND: Box = [-79.5, 38.2, -75.0, 39.73];
const BELIZE: Box = [-89.2, 15.8, -87.5, 18.5];
const BUENOS_AIRES: Box = [-63.5, -35.0, -56.7, -33.3];

const atlantic = (id: string, scope: HouseholdCustom["scope"], source = "https://www.webpages.uidaho.edu/graden/emancipation_timeline.htm"): HouseholdBondage => ({
  id,
  label: "Chattel slavery in the Atlantic world",
  priority: 2,
  scope,
  evidence: "documented",
  minMeans: 0.35,
  share: 0.45,
  servants: 0.9,
  ages: [8, 50],
  girls: 0.5,
  word: ["enslaved woman", "enslaved man"],
  lines: [
    "{name} is enslaved by your household. {She} has family on another farm whom {she} is rarely allowed to see.",
    "{name} was bought at auction and works in your house without wages or any right to leave. Your family can sell {him} again.",
  ],
  note: "Households bought and sold enslaved Africans and their descendants. Where children inherited enslaved status it followed the mother; free birth laws often came years before emancipation.",
  sources: [source, "https://www.slavevoyages.org/"],
});

export const bondages: HouseholdBondage[] = [
  {
    id: "greek-slaves",
    label: "Household slaves in the Greek cities",
    priority: 2,
    scope: { years: [-700, -146], cultures: ["european"], bounds: [19, 34, 30, 42] },
    evidence: "documented",
    minMeans: 0.3,
    share: 0.5,
    servants: 0.9,
    ages: [10, 45],
    girls: 0.5,
    word: ["slave", "slave"],
    lines: [
      "You bought {name}, a foreigner, in the market by the harbour. {She} cooks, fetches water and goes with you on errands.",
      "{name} is your slave, bought from a dealer. Even a modest household here keeps one or two.",
    ],
    note: "Most Athenian households of any means held slaves, typically foreigners bought from dealers; even craftsmen and small farmers might own one or two.",
    sources: ["https://en.wikipedia.org/wiki/Slavery_in_ancient_Greece"],
  },
  {
    id: "roman-slaves",
    label: "Household slaves in the Roman world",
    priority: 2,
    scope: { years: [-300, 500], cultures: ["european", "north-african-west-asian"], bounds: MEDITERRANEAN },
    evidence: "documented",
    minMeans: 0.3,
    share: 0.5,
    servants: 0.85,
    ages: [8, 45],
    girls: 0.5,
    word: ["slave", "slave"],
    lines: [
      "{name} was born a slave in your house, as {her} mother was. If you free {him} one day, {she} will take your family name and still owe you respect and service.",
      "You bought {name} in the market. Freeing a good slave in your will is common, and {she} knows it.",
    ],
    note: "Roman households of every rank above the poor held slaves, many born in the house (vernae). Freed slaves took their former owner's family name and owed him continuing duties as patron.",
    sources: ["https://en.wikipedia.org/wiki/Slavery_in_ancient_Rome"],
  },
  {
    id: "debt-pledge-mesopotamia",
    label: "Pledged for a debt in Mesopotamia",
    priority: 2,
    scope: { years: [-2400, -500], cultures: ["north-african-west-asian"], bounds: [38, 29, 50, 38] },
    evidence: "documented",
    minMeans: 0.35,
    share: 0.2,
    servants: 0.5,
    ages: [10, 30],
    girls: 0.5,
    word: ["pledged servant", "pledged servant"],
    lines: [
      "{name}'s father pledged {him} to you against a debt. By law {she} goes free in the fourth year, whether or not the debt is paid.",
      "{name} works in your house to pay off {her} family's debt to you. The law says you must release {him} after three years of service.",
    ],
    note: "Hammurabi's laws (§117) say a wife, son or daughter given into debt service must be released in the fourth year; slaves bought outright had no such limit.",
    sources: ["https://en.wikipedia.org/wiki/Code_of_Hammurabi", "https://en.wikipedia.org/wiki/Debt_bondage"],
  },
  {
    id: "islamic-household-slaves",
    label: "Household slaves in the Islamic world",
    priority: 2,
    scope: { years: [650, 1900], cultures: ["north-african-west-asian", "inner-eurasian"] },
    evidence: "documented",
    minMeans: 0.5,
    share: 0.25,
    servants: 0.7,
    ages: [10, 40],
    girls: 0.6,
    word: ["slave", "slave"],
    lines: [
      "{name} was bought from traders and works in your house. Freeing a slave counts as an act of piety, and many are freed after years of service.",
      "{name} is your slave, and the law gives {him} rights: you must feed and clothe {him} as you would yourself, and {she} may buy {her} freedom by contract.",
    ],
    note: "Islamic law required owners to feed and clothe slaves decently, encouraged manumission as a pious act, and allowed a slave to buy freedom by contract (mukataba); a slave woman who bore her owner's child could not be sold and was freed at his death.",
    sources: ["https://en.wikipedia.org/wiki/Islamic_views_on_slavery"],
  },
  {
    id: "chinese-bondservants",
    label: "Bondservants bought from poor families in China",
    priority: 2,
    scope: { years: [-200, 1911], cultures: ["east-asian"], bounds: [97, 18, 123, 45] },
    evidence: "documented",
    minMeans: 0.6,
    share: 0.2,
    servants: 0.5,
    ages: [8, 30],
    girls: 0.7,
    word: ["bondservant", "bondservant"],
    lines: [
      "{name} was sold to your family as a child by parents who could not feed {him}, and has worked in the house ever since.",
      "{name} is a bondservant, bought from {her} parents in a famine year. When {she} is grown you are expected to find {him} a match.",
    ],
    note: "Poor families sold children into bondservice in wealthier households; girls bought this way (later called mui tsai) were expected to be married off by the owner when grown.",
    sources: ["https://en.wikipedia.org/wiki/Mui_tsai", "https://en.wikipedia.org/wiki/Slavery_in_China"],
  },
  {
    id: "nobi",
    label: "Hereditary nobi in Korea",
    priority: 3,
    scope: { years: [900, 1894], cultures: ["east-asian"], bounds: [124, 33, 131, 43.5] },
    evidence: "documented",
    minMeans: 0.4,
    share: 0.5,
    servants: 0.9,
    ages: [8, 50],
    girls: 0.5,
    word: ["nobi", "nobi"],
    lines: [
      "{name} is a nobi, a hereditary bondservant owned by your family, as {her} parents were before {him}.",
      "{name} is one of your family's nobi, born into bondage. A nobi can be bought, sold or given away with the rest of the estate.",
    ],
    note: "Nobi were hereditary unfree people who could be bought, sold and inherited; at times in the Joseon period they made up perhaps a third of the population.",
    sources: ["https://en.wikipedia.org/wiki/Nobi"],
  },
  {
    id: "debt-bondage-southeast-asia",
    label: "Debt bondage in Southeast Asia",
    priority: 2,
    scope: { years: [800, 1905], cultures: ["southeast-asian"] },
    evidence: "documented",
    minMeans: 0.4,
    share: 0.3,
    servants: 0.7,
    ages: [10, 45],
    girls: 0.5,
    word: ["bondservant", "bondservant"],
    lines: [
      "{name} came to work for you to pay off a debt. If {her} family can raise the money, they can buy {him} back.",
      "{name} is bound to your household for a debt and works without wages until it is paid. Most people in {her} position never manage it.",
    ],
    note: "Across the region, people owing money entered the creditor's household as bondsmen (the Siamese that, the Malay hamba) and could in principle be redeemed by repaying the sum.",
    sources: ["https://en.wikipedia.org/wiki/Debt_bondage", "https://en.wikipedia.org/wiki/Slavery_in_Thailand"],
  },
  {
    id: "lineage-slavery-africa",
    label: "Captives absorbed into West and Central African lineages",
    priority: 2,
    scope: { years: [800, 1900], cultures: ["west-central-african"], bounds: [-26, -35, 40, 38] },
    evidence: "documented",
    minMeans: 0.4,
    share: 0.35,
    servants: 0.8,
    ages: [8, 45],
    girls: 0.6,
    word: ["captive", "captive"],
    lines: [
      "{name} was captured in war as a child and brought into your household. {Her} children, if {she} has any here, will count as members of your family, though everyone will remember where they came from.",
      "{name} was bought from traders and works your fields and runs your errands. Over the years {she} has become part of the household, but {she} is not free to leave it.",
    ],
    note: "Captives were absorbed into the households and lineages that held them, working as dependants; over generations their descendants might become kin, though their origin was not forgotten.",
    sources: ["https://en.wikipedia.org/wiki/Slavery_in_Africa"],
  },
  {
    id: "swahili-slaves",
    label: "Household slaves on the Swahili coast",
    priority: 3,
    scope: { years: [800, 1900], cultures: ["east-southern-african"], bounds: [38, -12, 45, 0] },
    evidence: "documented",
    minMeans: 0.5,
    share: 0.35,
    servants: 0.8,
    ages: [10, 45],
    girls: 0.5,
    word: ["slave", "slave"],
    lines: [
      "{name} was bought from caravan traders from the interior and works in your house. Many town households here keep one.",
    ],
    note: "Stone-town households on the Swahili coast held slaves from the interior as domestic servants and field hands; the trade grew sharply in the nineteenth century.",
    sources: ["https://en.wikipedia.org/wiki/Slavery_in_Africa"],
  },
  {
    id: "tlacotli",
    label: "Tlacotin, people who had sold themselves, in central Mexico",
    priority: 2,
    scope: { years: [1200, 1521], cultures: ["mesoamerican"] },
    evidence: "documented",
    minMeans: 0.5,
    share: 0.2,
    servants: 0.5,
    ages: [14, 45],
    girls: 0.4,
    word: ["bondservant", "bondservant"],
    lines: [
      "{name} sold {him}self to you in a hungry year, for a price in cloaks. {She} keeps {her} own property, and any children {she} has are born free.",
      "{name} gambled away {her} freedom and now works for you. {She} can buy it back by paying what {she} owes.",
    ],
    note: "A Nahua tlacotli had usually sold themselves for debt or hunger; they could own property, marry, and buy their freedom, and their children were born free.",
    sources: ["https://en.wikipedia.org/wiki/Slavery_among_the_indigenous_peoples_of_the_Americas"],
  },
  {
    id: "northwest-coast-captives",
    label: "Captives held by Northwest Coast houses",
    priority: 3,
    scope: { years: [500, 1880], cultures: ["other-indigenous-american"], bounds: [-138, 46, -121, 60] },
    evidence: "documented",
    minMeans: 0.4,
    share: 0.3,
    servants: 0.8,
    ages: [8, 45],
    girls: 0.5,
    word: ["captive", "captive"],
    lines: [
      "{name} was taken captive in a raid and works for your house. Captives here are property, and so are their children.",
    ],
    note: "The great houses of the Northwest Coast held captives taken in raids as hereditary slaves; their numbers added to a house's wealth and standing.",
    sources: ["https://en.wikipedia.org/wiki/Slavery_among_the_indigenous_peoples_of_the_Americas"],
  },
  {
    id: "thralls",
    label: "Thralls in the Norse world",
    priority: 2,
    scope: { years: [500, 1200], cultures: ["european"], bounds: [-25, 50, 32, 71] },
    evidence: "documented",
    minMeans: 0.4,
    share: 0.3,
    servants: 0.85,
    ages: [10, 45],
    girls: 0.5,
    word: ["thrall", "thrall"],
    lines: [
      "{name} is your thrall, an unfree servant you own. {She} was taken in a raid across the sea and sold to you.",
      "{name} is a thrall, born to unfree parents on your farm. {She} does the dirtiest work and wears {her} hair cropped short to show it.",
    ],
    note: "Norse farms kept thralls (þrælar), many captured in raids on Ireland, Britain and the Baltic; laws set them apart, and the sagas describe their cropped hair.",
    sources: ["https://en.wikipedia.org/wiki/Thrall"],
  },
  atlantic("atlantic-slavery", { years: [1550, 1793], bounds: [-98, -35, -34, 40] },
    "https://history.as.uky.edu/haitian-revolution-1791-1804-different-route-emancipation"),
  atlantic("us-slavery", { years: [1793, 1865], bounds: [-98, 24.5, -75, 39.5], except: [
    [-79.5, 24.5, -72.5, 27.5], // Bahamas
    [-98, 24.5, -86.0, 26.0], // Mexico / Gulf south of Texas
    [-90.15, 38.5, -80.5, 39.8], // Northwest Territory free states
    [-98, 37.0, -94.65, 39.8], // Kansas
    DC,
    [-77.4, 38.2, -75.0, 39.73], // Maryland
    [-79.5, 39.2, -77.4, 39.73], // Western Maryland
  ] }, "https://www.archives.gov/milestone-documents/13th-amendment"),
  atlantic("dc-slavery", { years: [1793, 1862], bounds: DC },
    "https://www.nps.gov/articles/000/emancipation-and-juneteenth-in-the-greater-washington-area.htm"),
  atlantic("maryland-slavery", { years: [1793, 1864], bounds: MARYLAND, except: [DC, [-79.5, 38.2, -77.4, 39.2]] },
    "https://msa.maryland.gov/msa/speccol/sc2600/sc2685/html/conv1864.html"),
  atlantic("santo-domingo-slavery", { years: [1793, 1801], bounds: [-71.6, 17.5, -68.2, 20.1], except: [HAITI] },
    "https://islandluminous.fiu.edu/part02-slide08.html"),
  atlantic("santo-domingo-restored", { years: [1802, 1822], bounds: [-71.6, 17.5, -68.2, 20.1], except: [HAITI] },
    "https://islandluminous.fiu.edu/part02-slide08.html"),
  atlantic("jamaica-slavery", { years: [1793, 1834], bounds: [-78.5, 17.6, -76.0, 18.6] },
    "https://www.nationalarchives.gov.uk/help-with-your-research/research-guides/british-transatlantic-slave-trade-records/"),
  atlantic("bahamas-slavery", { years: [1793, 1834], bounds: [-79.5, 20.8, -72.5, 27.5], except: [[-79.5, 20.8, -74.0, 23.5]] },
    "https://www.nationalarchives.gov.uk/help-with-your-research/research-guides/british-transatlantic-slave-trade-records/"),
  atlantic("belize-slavery", { years: [1793, 1834], bounds: BELIZE },
    "https://www.nationalarchives.gov.uk/help-with-your-research/research-guides/british-transatlantic-slave-trade-records/"),
  atlantic("lesser-antilles-slavery", { years: [1793, 1834], bounds: [-65.2, 10.0, -59.0, 18.6], except: [
    [-65.2, 10.0, -61.9, 12.2], // Venezuelan coast
    [-65.2, 17.8, -65.2, 18.6], // Puerto Rico east edge
  ] }, "https://www.nationalarchives.gov.uk/help-with-your-research/research-guides/british-transatlantic-slave-trade-records/"),
  atlantic("british-guiana-slavery", { years: [1793, 1834], bounds: [-61.4, 1.2, -56.5, 8.6], except: [
    [-61.4, 1.2, -59.7, 5.2], // Brazilian Roraima
    [-61.4, 5.2, -60.5, 8.6], // Venezuelan Guayana
  ] }, "https://www.nationalarchives.gov.uk/help-with-your-research/research-guides/british-transatlantic-slave-trade-records/"),
  atlantic("puerto-rico-slavery", { years: [1793, 1873], bounds: [-67.4, 17.8, -65.2, 18.6] },
    "https://guides.loc.gov/world-of-1898/abolition-slavery-puerto-rico"),
  atlantic("cuba-slavery", { years: [1793, 1880], bounds: [-85.0, 19.7, -74.0, 23.5], except: [HAITI] },
    "https://digitalcollections.library.miami.edu/digital/collection/chc5298"),
  atlantic("mexico-slavery", { years: [1793, 1829], bounds: [-98, 15.5, -86, 26.0], except: [[-91.8, 15.5, -86, 17.9], BELIZE] }),
  atlantic("central-america-slavery", { years: [1793, 1824], bounds: [-92.3, 8.0, -82.6, 17.9], except: [BELIZE, [-92.3, 15.5, -91.8, 17.9]] }),
  atlantic("new-granada-slavery", { years: [1793, 1852], bounds: [-82.6, 0.5, -67.8, 12.5], except: [
    [-82.6, 8.0, -82.6, 12.5], // Central America edge
    [-72.5, 6.8, -67.8, 12.5], // Venezuela
    [-73.3, 9.5, -72.5, 12.5], // Zulia
  ] }, "https://www.archivogeneral.gov.co/exposicion_esclavitud_colombia"),
  atlantic("venezuela-slavery", { years: [1793, 1854], bounds: [-73.3, 0.7, -59.8, 12.2], except: [
    [-73.3, 0.7, -67.8, 6.8], // Colombia
    [-67.8, 0.7, -61.4, 4.5], // Northern Brazil
    [-61.4, 0.7, -59.8, 8.6], // Roraima / British Guiana
    [-73.3, 6.8, -72.5, 9.5], // Colombian Santander
    [-61.9, 10.0, -59.8, 12.2], // Trinidad / Grenada
  ] }),
  atlantic("suriname-slavery", { years: [1793, 1863], bounds: [-56.5, 1.8, -54.0, 6.2], except: [[-56.5, 1.8, -56.5, 6.2]] }),
  atlantic("french-guiana-slavery", { years: [1793, 1794], bounds: [-54.0, 2.1, -51.5, 5.8], except: [[-54.0, 2.1, -54.0, 5.8]] }),
  atlantic("french-guiana-restored", { years: [1802, 1848], bounds: [-54.0, 2.1, -51.5, 5.8], except: [[-54.0, 2.1, -54.0, 5.8]] }),
  atlantic("ecuador-slavery", { years: [1793, 1851], bounds: [-81.2, -4.9, -75.2, 0.5], except: [[-81.2, 0.5, -75.2, 0.5]] }),
  atlantic("peru-slavery", { years: [1793, 1854], bounds: [-81.5, -21.0, -69.5, 0.5], except: [
    [-81.5, -4.9, -75.2, 0.5], // Ecuador
    [-75.2, 0.5, -69.5, 0.5], // Colombia edge
    [-74.0, -10.5, -69.5, -5.5], // Acre (Bolivian until 1903)
  ] }),
  atlantic("bolivia-slavery", { years: [1793, 1851], bounds: [-73.5, -24.0, -58.0, -6.5], except: [
    [-73.5, -21.0, -69.5, -10.5], // Southern Peru
    [-67.5, -10.5, -58.0, -6.5], // Amazonas / Rondônia
    [-64.5, -13.5, -58.0, -10.5], // Rondônia / Mato Grosso
    [-62.0, -16.5, -58.0, -13.5], // Mato Grosso
    [-60.5, -24.0, -58.0, -16.5], // Pantanal
    [-66.5, -24.0, -58.0, -22.2], // Northern Argentina
    [-73.5, -24.0, -69.5, -24.0], // Chile edge
    [-73.5, -21.0, -69.5, -21.0], // Peru edge
    [-62.6, -24.0, -58.0, -19.3], // Paraguayan Chaco
  ] }, "https://www.lexivox.org/norms/BO-L-18510923-5.xhtml"),
  atlantic("chile-slavery", { years: [1793, 1823], bounds: [-74.0, -35.0, -69.5, -24.0] }),
  atlantic("paraguay-slavery", { years: [1793, 1869], bounds: [-62.6, -27.6, -54.2, -19.3], except: [
    [-58.0, -22.0, -54.2, -19.3], // Mato Grosso do Sul
    [-62.6, -27.6, -57.9, -25.6], // Argentine Formosa
    [-57.9, -27.6, -54.2, -26.8], // Argentine Misiones
    [-55.0, -25.0, -54.2, -22.0], // Brazilian Paraná
  ] }, "https://www.abc.com.py/edicion-impresa/suplementos/abc-revista/enterese-1706369.html"),
  atlantic("argentina-slavery", { years: [1793, 1853], bounds: [-69.5, -35.0, -55.0, -22.2], except: [
    [-69.5, -35.0, -69.5, -22.2], // Chile edge
    [-69.5, -24.0, -66.5, -22.2], // Bolivia / Atacama
    [-62.6, -25.6, -55.0, -22.2], // Paraguay
    [-57.9, -26.8, -55.0, -25.6], // Eastern Paraguay
    [-58.3, -35.0, -55.0, -30.1], // Uruguay
    BUENOS_AIRES,
  ] }, "https://www.argentina.gob.ar/normativa/nacional/constituci%C3%B3n-1853-804/texto"),
  atlantic("buenos-aires-slavery", { years: [1793, 1860], bounds: BUENOS_AIRES },
    "https://www.journals.uchicago.edu/doi/10.1086/738580"),
  atlantic("uruguay-slavery", { years: [1793, 1842], bounds: [-58.3, -35.0, -53.2, -30.1], except: [BUENOS_AIRES] }),
  atlantic("brazil-slavery", { years: [1793, 1888], bounds: [-74.0, -33.8, -34.0, 5.3], except: [
    [-74.0, 0.5, -67.8, 5.3], // Colombia
    [-67.8, 4.5, -61.4, 5.3], // Venezuela
    [-61.4, 5.2, -59.7, 5.3], // Guyana / Venezuela
    [-59.7, 1.2, -56.5, 5.3], // British Guiana
    [-56.5, 1.8, -54.0, 5.3], // Suriname
    [-54.0, 2.1, -51.5, 5.3], // French Guiana
    [-74.0, -24.0, -69.5, 0.5], // Peru / Acre / Antofagasta
    [-69.5, -24.0, -67.5, -6.5], // Western Bolivia / Acre
    [-67.5, -24.0, -64.5, -10.5], // Bolivia
    [-64.5, -24.0, -62.0, -13.5], // Santa Cruz
    [-62.0, -24.0, -58.0, -16.5], // Eastern Bolivia / Chaco
    [-62.6, -26.8, -55.0, -22.0], // Paraguay
    [-58.0, -26.8, -54.2, -25.0], // Eastern Paraguay
    [-74.0, -33.8, -55.0, -24.0], // Chile / Argentina
    [-58.3, -33.8, -53.2, -30.1], // Uruguay
  ] }, "https://planalto.gov.br/ccivil_03/leis/lim/lim3353.htm"),
];

export const bondageFor = (setting?: WorldSetting) => customFor(bondages, setting);
