import { SHAPES, type Shape } from "./shapes";
import type { Figure, Named } from "./types";

/** The forty-eight figures of the Greek sky, as Greeks, Romans, Arabic writers and later Europeans named them:
 * [shape, Greek, Latin of Roman writers, Arabic after al-Sufi, English, the story, first Greek mention if before Eudoxus]. */
type Row = readonly [Shape, string, string, string, string, string, number?];
const ROWS: readonly Row[] = [
  ["UMa", "Arktos", "Septentriones", "al-Dubb al-Akbar", "Great Bear", "Homer calls it the Bear, 'which men also call the Wagon', and says it alone never bathes in the Ocean. Greek sailors steered by it.", -750],
  ["UMi", "Kynosoura", "Cynosura", "al-Dubb al-Asghar", "Little Bear", "Phoenician pilots steered by this smaller, truer guide to north. The Greeks said Thales of Miletus taught them to use it.", -580],
  ["Dra", "Drakon", "Draco", "al-Tinnin", "Dragon", "It winds between the two Bears. When the pyramids were built its star Thuban stood at the pole."],
  ["Cep", "Kepheus", "Cepheus", "Qiqawus", "Cepheus", "The king of Ethiopia in the story of Perseus, husband of Cassiopeia and father of Andromeda."],
  ["Cas", "Kassiepeia", "Cassiepia", "Dhat al-Kursi", "Cassiopeia", "A queen who boasted of her beauty. She circles the pole on her chair and spends half of each night upside down."],
  ["Boo", "Boötes", "Arctophylax", "al-Awwa", "Ploughman", "He drives the Wagon, or guards the Bear, round the pole. Homer has Odysseus watch him set as he steers for home.", -750],
  ["CrB", "Stephanos", "Corona", "al-Fakka", "Crown", "The crown Dionysus gave Ariadne, set in the sky after her death."],
  ["Her", "Engonasin", "Ingeniculus", "al-Jathi", "Kneeler", "Aratus says nobody knows who the kneeling man is or what he labours at. Later writers decided on Heracles."],
  ["Lyr", "Lyra", "Fidicula", "al-Shalyaq", "Lyre", "The first lyre, made by Hermes from a tortoise shell and played by Orpheus."],
  ["Cyg", "Ornis", "Olor", "al-Dajaja", "Bird", "A great bird flying down the Milky Way. It became a swan in the story of Zeus and Leda; Arabic writers call it the Hen."],
  ["Aql", "Aetos", "Aquila", "al-Uqab", "Eagle", "The eagle of Zeus, which carries his thunderbolt."],
  ["Del", "Delphis", "Delphinus", "al-Dulfin", "Dolphin", "Small but easy to find. It stands for the dolphin that saved the singer Arion from drowning."],
  ["Sge", "Oistos", "Sagitta", "al-Sahm", "Arrow", "An arrow without a bow, between the Eagle and the Bird."],
  ["Peg", "Hippos", "Equus", "al-Faras al-Azam", "Horse", "Only the front half of a horse is drawn. Its body is the great square of autumn evenings."],
  ["And", "Andromeda", "Andromeda", "al-Mara al-Musalsala", "Andromeda", "Chained to a rock for the sea monster, until Perseus came by. The faint smudge by her hip was noted by al-Sufi in 964: it is another galaxy."],
  ["Per", "Perseus", "Perseus", "Hamil Ras al-Ghul", "Perseus", "He holds the Gorgon's head. The star in it, Algol, fades to a third of its light and recovers every three days."],
  ["Aur", "Heniochos", "Auriga", "Mumsik al-Ainna", "Charioteer", "He carries a she-goat and her kids. Sailors took their evening rising in autumn as the start of storms."],
  ["Tri", "Deltoton", "Triangulum", "al-Muthallath", "Triangle", "Named for the letter delta. Others saw the Nile Delta, or Sicily."],
  ["Ari", "Krios", "Aries", "al-Hamal", "Ram", "The ram of the Golden Fleece. In classical times the Sun entered it at the spring equinox."],
  ["Tau", "Tauros", "Taurus", "al-Thawr", "Bull", "The bull that carried Europa over the sea. The red star Aldebaran is its eye."],
  ["Gem", "Didymoi", "Gemini", "al-Tawaman", "Twins", "Castor and Pollux, who look after sailors. Romans swore by them in ordinary talk."],
  ["Cnc", "Karkinos", "Cancer", "al-Saratan", "Crab", "The faint patch at its middle is the Manger, a star cluster. When it cannot be seen in a clear sky, rain is on the way."],
  ["Leo", "Leon", "Leo", "al-Asad", "Lion", "The lion Heracles killed at Nemea. Its brightest star is the Little King, Regulus."],
  ["Vir", "Parthenos", "Virgo", "al-Adhra", "Maiden", "She holds an ear of wheat, the star Spica. Aratus calls her Justice, who left the earth when people grew cruel."],
  ["Lib", "Chelai", "Libra", "al-Mizan", "Scales", "To the Greeks these were the Scorpion's claws. The Romans made them the Scales, which the Babylonians had seen there long before."],
  ["Sco", "Skorpios", "Scorpio", "al-Aqrab", "Scorpion", "It killed Orion, so he sets as it rises. The red star at its heart is Antares, 'rival of Mars'."],
  ["Sgr", "Toxotes", "Sagittarius", "al-Rami", "Archer", "He draws his bow at the Scorpion's heart. The middle of the Milky Way lies just off his arrow."],
  ["Cap", "Aigokeros", "Capricornus", "al-Jady", "Goat-Horned", "Half goat, half fish, a shape taken over from Babylon. Augustus put it on his coins as his own sign."],
  ["Aqr", "Hydrochoos", "Aquarius", "Sakib al-Ma", "Water-Pourer", "The Sun passed through it in the rainy season."],
  ["Psc", "Ichthyes", "Pisces", "al-Hut", "Fishes", "Two fish tied by their tails. Because the sky slowly shifts, the spring equinox now falls here."],
  ["Cet", "Ketos", "Cetus", "Qaytus", "Sea Monster", "The monster sent for Andromeda. One of its stars, Mira, vanishes and comes back about every eleven months."],
  ["Ori", "Orion", "Orion", "al-Jabbar", "Orion", "The great hunter, named by Homer and Hesiod. Hesiod tells farmers to thresh their grain when he first appears before dawn.", -750],
  ["Eri", "Potamos", "Eridanus", "al-Nahr", "River", "It runs from Orion's foot to the southern horizon. Some said it was the Nile, others the Po."],
  ["Lep", "Lagoos", "Lepus", "al-Arnab", "Hare", "It crouches under Orion's feet with the Dog behind it."],
  ["CMa", "Kyon", "Canis", "al-Kalb al-Akbar", "Dog", "Orion's hound. Its star Sirius rises with the Sun in high summer, which gave us the 'dog days'.", -750],
  ["CMi", "Prokyon", "Antecanis", "al-Kalb al-Asghar", "Before-the-Dog", "Named because it rises just ahead of the Dog."],
  ["Argo", "Argo", "Navis", "al-Safina", "Ship Argo", "The ship of Jason. It covers so much sky that eighteenth-century astronomers cut it into three."],
  ["Hya", "Hydra", "Hydra", "al-Shuja", "Water Snake", "The longest figure in the sky. It takes more than six hours to rise."],
  ["Crt", "Krater", "Crater", "al-Batiya", "Cup", "A mixing bowl for wine on the Snake's back."],
  ["Crv", "Korax", "Corvus", "al-Ghurab", "Raven", "Apollo sent it for water and it stopped to wait for figs to ripen. It was put here, always thirsty, beside the Cup."],
  ["Cen", "Kentauros", "Centaurus", "Qinturis", "Centaur", "In classical times it stood well clear of the Greek horizon. The sky's slow shift has since carried it south."],
  ["Lup", "Therion", "Bestia", "al-Sabu", "Beast", "A wild animal speared by the Centaur. It was only later called a wolf."],
  ["Ara", "Thyterion", "Ara", "al-Mijmara", "Altar", "Sailors took it as a storm warning when it stood clear in a cloudy sky."],
  ["CrA", "Notios Stephanos", "Corona Australis", "al-Iklil al-Janubi", "Southern Crown", "A small wreath dropped at the Archer's feet."],
  ["PsA", "Notios Ichthys", "Piscis Notius", "al-Hut al-Janubi", "Southern Fish", "It drinks the water poured by the Water-Pourer. Its one bright star is Fomalhaut, Arabic for 'the fish's mouth'."],
  ["Oph", "Ophiouchos", "Anguitenens", "al-Hawwa", "Snake-Holder", "Often taken for Asclepius, the healer. The Sun passes through him in December, though he is not one of the twelve signs."],
  ["Ser", "Ophis", "Anguis", "al-Hayya", "Snake", "It is held in two halves, on either side of the Snake-Holder."],
];
const TONGUE = { greek: 1, latin: 2, arabic: 3, english: 4 } as const;
export const ptolemaic = (tongue: keyof typeof TONGUE): Figure[] => ROWS.map((r) => ({
  id: r[0], name: r[TONGUE[tongue]], ...(tongue !== "english" && r[TONGUE[tongue]] !== r[4] && { gloss: r[4] }), note: r[5], lines: SHAPES[r[0]],
  ...(tongue === "greek" && { from: r[6] ?? -370 }),
}));

/** Figures charted by Europeans once ships went south. */
export const southern: Figure[] = [
  { id: "Cru", name: "Southern Cross", lines: SHAPES.Cru, from: 1503, note: "Greeks knew these stars as the Centaur's hind feet. European sailors sent home the first descriptions of a cross around 1500. The long arm points to the south pole of the sky." },
  { id: "Gru", name: "Crane", lines: SHAPES.Gru, from: 1598, note: "Charted by the Dutch pilots Keyser and de Houtman on the first voyage to Java, and put on a globe by Plancius." },
  { id: "Pav", name: "Peacock", lines: SHAPES.Pav, from: 1598, note: "One of twelve southern figures from the first Dutch voyage to the East Indies." },
  { id: "Phe", name: "Phoenix", lines: SHAPES.Phe, from: 1598, note: "One of twelve southern figures from the first Dutch voyage to the East Indies." },
  { id: "Tuc", name: "Toucan", lines: SHAPES.Tuc, from: 1598, note: "Beside it is the Small Magellanic Cloud, a neighbouring galaxy that looks like a torn-off piece of the Milky Way." },
  { id: "Hyi", name: "Water Snake", lines: SHAPES.Hyi, from: 1598, note: "The nearest bright figure to the south pole, which has no good star of its own." },
  { id: "TrA", name: "Southern Triangle", lines: SHAPES.TrA, from: 1598, note: "A plain triangle of three stars, useful for finding south when the Cross is low." },
  { id: "Col", name: "Dove", lines: SHAPES.Col, from: 1592, note: "Noah's dove. Plancius added it beside the Ship, which some chart-makers wanted to call the Ark." },
];

export const PLEIADES: Record<"greek" | "latin" | "arabic" | "english", Named> = {
  greek: { name: "Pleiades", note: "The seven daughters of Atlas. Hesiod's farming year hangs on them: reap when they rise before the Sun, plough when they set." },
  latin: { name: "Vergiliae", gloss: "the Spring Ones", note: "Their morning rising in May opened the season for sailing." },
  arabic: { name: "al-Thurayya", gloss: "the Many Little Ones", note: "The best loved of all star groups in Arabic verse. Its dawn rising meant the plague of fruit blight was over." },
  english: { name: "Pleiades", note: "A real cluster of young stars. Most people count six; under a dark sky some count nine or more." },
};
export const HYADES: Record<"greek" | "latin", Named> = {
  greek: { name: "Hyades", gloss: "the Rainers", note: "Their setting before dawn in November brought the rains." },
  latin: { name: "Suculae", gloss: "the Piglets", note: "Cicero thought this was a mistake: the Greek name comes from rain, and Romans heard the word for pig." },
};
/** Star names in general use among European astronomers, most of them worn-down Arabic. */
export const STAR_NAMES: Record<string, Named> = {
  "Alp UMi": { name: "Polaris", note: "It stands almost at the north pole of the sky today. In Roman times the pole was twelve degrees away and there was no pole star." },
  "Alp CMa": { name: "Sirius", note: "The brightest star in the night sky, and one of the nearest." },
  "Alp Car": { name: "Canopus", note: "Second only to Sirius. It never rises for anyone north of about 37 degrees." },
  "Alp Boo": { name: "Arcturus", gloss: "Bear-guard", note: "Follow the curve of the Bear's tail to find it." },
  "Alp Lyr": { name: "Vega", note: "From the Arabic for 'the swooping eagle'. It was the pole star twelve thousand years before our era, and will be again." },
  "Alp Aur": { name: "Capella", gloss: "the Little She-Goat" },
  "Bet Ori": { name: "Rigel", note: "From the Arabic for 'foot'." },
  "Alp Ori": { name: "Betelgeuse", note: "From the Arabic for 'the hand of the middle one', with a letter misread along the way. A dying red giant." },
  "Alp CMi": { name: "Procyon" }, "Alp Eri": { name: "Achernar", note: "From the Arabic for 'the river's end'." }, "Bet Cen": { name: "Hadar" },
  "Alp Cen": { name: "Rigil Kentaurus", note: "The nearest bright star, a little over four light-years away." },
  "Alp Aql": { name: "Altair" }, "Alp Tau": { name: "Aldebaran", gloss: "the Follower", note: "It follows the Pleiades up the sky." },
  "Alp Vir": { name: "Spica", gloss: "the Ear of Wheat", note: "Hipparchus compared its place with older records and found that the whole sky slowly shifts." },
  "Alp Sco": { name: "Antares", gloss: "Rival of Mars" }, "Bet Gem": { name: "Pollux" }, "Alp Gem": { name: "Castor" }, "Alp PsA": { name: "Fomalhaut" },
  "Alp Cyg": { name: "Deneb", note: "It looks a little fainter than Vega but is about a hundred times farther away." },
  "Alp Leo": { name: "Regulus", gloss: "the Little King" }, "Bet Per": { name: "Algol", gloss: "the Ghoul" }, "Alp Dra": { name: "Thuban", note: "The pole star when the pyramids were built." },
  "Zet UMa": { name: "Mizar", note: "It has a faint companion, Alcor, long used as a test of eyesight." }, "Alp Cru": { name: "Acrux" }, "Alp And": { name: "Alpheratz" }, "Bet Leo": { name: "Denebola" },
};
