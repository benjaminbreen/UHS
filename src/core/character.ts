import type { Material } from "../content/characters/wardrobe/cloth";
import { random } from "./random";
export const hairStyles = [
  "original",
  "cropped",
  "curls",
  "bob",
  "long",
  "braid",
  "topknot",
  "bald",
] as const;
export type FacialHair = "sparse" | "average" | "full";

/**
 * How often each is actually worn. A flat list put a goatee, a handlebar and
 * a forked beard each on one man in twelve, which is why every other face in
 * the street had one. Rare styles have to be rare by weight, not by being one
 * entry among many.
 */
export const beardWeights = {
  none: 30,
  stubble: 20,
  short: 14,
  long: 6,
  moustache: 5,
  sideburns: 2,
  chinstrap: 1,
  goatee: 0.6,
  handlebar: 0.6,
  forked: 0.4,
} as const;

/** Populations differ in how much facial hair grows, so the kits carry it. */
const facialHairScale: Record<FacialHair, Record<string, number>> = {
  sparse: { none: 3.2, stubble: 1.4, moustache: 0.9, short: 0.35, long: 0.15, forked: 0.1, sideburns: 0.3, chinstrap: 0.3 },
  average: {},
  full: { none: 0.6, stubble: 0.9, short: 1.5, long: 1.8, forked: 1.4 },
};

export function pickBeard(r: number, density: FacialHair = "average") {
  const scale = facialHairScale[density];
  const entries = (
    Object.entries(beardWeights) as [keyof typeof beardWeights, number][]
  ).map(([k, w]) => [k, w * (scale[k] ?? 1)] as const);
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let x = r * total;
  for (const [style, w] of entries) {
    x -= w;
    if (x < 0) return style;
  }
  return "none" as const;
}

export const beardStyles = [
  "none",
  "stubble",
  "moustache",
  "handlebar",
  "goatee",
  "sideburns",
  "chinstrap",
  "short",
  "long",
  "forked",
] as const;
export const garments = [
  "tunic",
  "long-tunic",
  "skirt",
  "robe",
  "dress",
  "shirt",
  "coat",
  "wrap",
  /** Bare above the waist. Ordinary in hot climates and at hard labour for
   * most of human history; the slot is empty, not missing. */
  "none",
  /** An over-layer that hangs open on a contrasting inner one: kaftan, kimono,
   * boubou, sherwani, surcoat. The most widespread form the shipped set could
   * not draw. */
  "open-robe",
  /** A rectangle with a slit for the head: square shoulders, straight sides,
   * no sleeve. */
  "poncho",
  /** A panel hung front and back from a waist cord. */
  "loincloth",
  /** A wide skirted court dress over a stiffened underskirt. */
  "gown",
  /** A sealed one-piece: pressure suit, flight suit, coverall. */
  "suit",
  "tee",
] as const;
/** Appended, never reordered. */
/** Appended, never reordered — see the note on `garments`. */
export const headwear = [
  "none",
  "band",
  "cap",
  "hood",
  "wrap",
  /** A stiff crown with a brim: the nineteenth-century townsman's hat. */
  "bowler",
  /** Soft crown pulled forward over a short peak; the newsboy cap. */
  "flat-cap",
  /** Tall crown, long curved peak. */
  "ball-cap",
  /** Wide brim against sun or rain, straw or felt. */
  "brimmed",
  /** A cone of straw or reed, from a single woven piece. */
  "conical",
  /** Cloth wound in bulk around the head. */
  "turban",
  /** Cloth over the hair, falling to the shoulders. */
  "headscarf",
  /** A short brimless cylinder. */
  "fez",
  /** Cloth over the head and past the shoulder, sometimes across the face. */
  "veil",
  /** A ring sitting proud of the brow: circlet, diadem, head-ring. */
  "fillet",
  /** Feathers or fibre standing above the crown. */
  "plume",
  /** A powdered court wig, rolled at the sides. */
  "wig",
  /** A hard military helmet. */
  "helmet",
  /** A sealed bubble helmet with a visor across it. */
  "visor",
  "top-hat",
  /** A conical iron cap with a bar down over the nose: Norman, steppe, Islamic. */
  "nasal",
  /** An iron hat with a brim: the medieval kettle hat and the morion after it. */
  "kettle",
  /** The Japanese helmet: a low bowl over a flared neck guard, a crest at the brow. */
  "kabuto",
  /** Mexica warrior orders' helmets: the face looks out of the animal's open jaws. */
  "jaguar",
  "eagle",
  /** The Chinese official's black gauze cap with a wing either side. */
  "official-cap",
  /** Soft felt, the crown creased and pinched at the front, a snap brim: 1910s–1960s. */
  "fedora",
  /** Stiff straw, flat crown, flat brim, a ribbon round it: 1880s–1930s summer. */
  "boater",
  /** A felt bell pulled down to the brows: women, 1920s–early 1930s. */
  "cloche",
  /** A soft round of felt worn tipped to one side. */
  "beret",
  /** A square folded and knotted under the chin, the front of the hair showing. */
  "kerchief",
  /** A small brimless drum set back on the head: women, 1930s–1960s. */
  "pillbox",
  /** A stiff flat crown over a band and a short black peak: soldiers, police, railwaymen. */
  "peaked-cap",
  /** Cork or pith under khaki cloth, a dome with a brim longer front and back: the tropics, 1870s–1950s. */
  "pith-helmet",
  /** A gold circlet with points: European, Byzantine, Persian and Indian kings. */
  "crown",
  /** The pharaoh's striped headcloth, its lappets falling to the chest. */
  "nemes",
  /** The Chinese emperor's flat-topped crown, bead strings at front and back. */
  "mian",
  /** The Japanese court cap of black lacquered gauze, its tail standing up behind. */
  "kanmuri",
  /** Black felt cocked up on three sides: Europe and its colonies, about 1690 to 1800. */
  "tricorne",
  /** Cocked on two sides and worn crosswise: officers and gentlemen, about 1790 to 1820. */
  "bicorne",
  /** The Joseon man's black horsehair hat: a tall narrow crown on a wide flat brim. */
  "gat",
  /** White linen round the face, chin and throat under a veil: married women and nuns, about 1150 to 1350. */
  "wimple",
  /** The tall cone with a gauze veil off its point: Burgundian and French ladies, about 1430 to 1490. */
  "hennin",
  /** The tall black crown and flat brim of the 1590s to 1650s; the Puritan's hat. */
  "capotain",
  /** The janissary's tall white felt cap, its back folded down behind the neck. */
  "bork",
  /** The Sikh turban, tied to a peak over the brow. */
  "dastar",
  /** The linen cap with a frilled edge that European women wore indoors and out, about 1600 to 1850. */
  "mobcap",
  /** The soldier's tall peaked cap, about 1800 to 1870. */
  "shako",
  /** The grenadier's tall fur cap. */
  "bearskin",
  /** A big slouched knit cap, room for locks inside: the Rastafarian tam. */
  "tam",
  /** Roman and Greek: a bowl with a brow band and cheek guards; a hat trim gives it a crest. */
  "galea",
  /** The Spanish steel cap: a comb over the crown and a brim swept up to a point fore and aft. */
  "morion",
  /** A soft cap with its point flopped forward: Phrygia, Thrace, freedmen, and 1790s France. */
  "phrygian",
  /** The stiff brim round the face, tied under the chin: 1800 to 1870. */
  "bonnet",
  /** A deep band of fur round a cloth crown: the steppe, Russia, the far north. */
  "fur-hat",
  /** A square of cloth over the head and shoulders, held by a cord round the crown. */
  "keffiyeh",
  /** A small round cap on the crown: taqiyah, kippah, the Qing melon cap, the Central Asian doppa. */
  "skullcap",
  /** A stiff cloth tied up tall and wide above the brow: West African and Caribbean women. */
  "headtie",
  /** The Andean knitted cap with a point and ear flaps. */
  "chullo",
  /** The Japanese man's tall black cap of stiffened gauze, tied under the chin. */
  "eboshi",
] as const;
/** How the garment is patterned. `auto` keeps the hashed default. */
export const motifs = [
  "auto",
  "plain",
  "placket",
  "band",
  "yoke",
  "stitch",
  /** Horizontal bands the width of the body: the Andean and Mesoamerican
   * signature, and the one pattern that reads at this size. */
  "stripes",
  /** Two-way check: flannel, madras, tartan. */
  "plaid",
  /** Contrast shoulders and a chest number: the sports jersey. */
  "jersey",
  /** A white turned-down collar and a short button front: the shirtwaist and
   * the house dress. */
  "collar",
  /** Roman clavi: a purple stripe down each side of the tunic from the
   * shoulder. Narrow for an eques, broad (`laticlave`) for a senator. */
  "clavi",
  "laticlave",
  /** White crossbelts over a coat with facings: the line soldier, about 1690 to 1870. */
  "regimental",
  /** Metal studs across the shoulders: the biker's and the punk's leather jacket. */
  "studs",
  /** A zip down the front and a stripe down each side. */
  "tracksuit",
  /** Rings of dye from the chest outward. */
  "tie-dye",
  /** A screen print across the chest. */
  "graphic",
  /** A small all-over print: the cotton frock and the printed shirt. */
  "floral",
] as const;
/** What covers the leg between hem and ankle. */
export const leggings = [
  "none",
  "hose",
  "trousers",
  "wrapped",
  /** A sheet wound round the lower body: sarong, lungi, dhoti, kanga, izaar. */
  "sarong",
  /** Cut wide and falling straight to the ankle: hakama, salwar, sarouel. */
  "wide",
  /** Black net tights under a short skirt. */
  "fishnet",
  /** Buttoned at the knee over stockings: European men, about 1600 to 1820. */
  "breeches",
  /** Blue denim, faded at the thigh: work wear from the 1870s, everyone's from the 1960s. */
  "jeans",
  /** Cut off above the knee. */
  "shorts",
] as const;
export const footwear = [
  "none",
  "sandals",
  "shoes",
  "boots",
  /** Rubber-soled canvas or leather trainers; white sole. */
  "sneakers",
  /** Carved from one block of wood: the Low Countries, northern France, Lancashire. */
  "clogs",
  /** A wooden board on two teeth, held by a thong: Japan. */
  "geta",
  /** Soft smoked hide, often beaded on the vamp: North America. */
  "moccasins",
  /** Coloured leather with a pointed, turned-up toe: the Ottoman, Persian and Mughal worlds. */
  "slippers",
  /** A wooden sole gripped by a knob between the toes: South Asia. */
  "paduka",
] as const;
export const eyewear = ["none", "glasses", "sunglasses"] as const;
/** Worn over the garment at work: linen for the kitchen and the shop, leather
 * where sparks and blades fly. */
export const aprons = ["none", "cloth", "leather",
  /** A bibbed wrap apron over the whole front, ties at the back: the house and the laundry, 1880s–1960s. */
  "pinafore",
  /** Bib-and-brace denim over the shirt, in the trouser cloth. */
  "overalls",
  /** Blue-and-white striped linen: the butcher's, from about 1800. */
  "striped"] as const;
/** Carried at the hip: a purse on the belt, a satchel on a strap. */
export const bags = ["none", "purse", "satchel",
  /** A wicker basket carried on the back by shoulder straps: the fishwife's creel. */
  "creel",
  /** A nylon pack on two straps: school and the commute, from the 1970s. */
  "backpack"] as const;
export const wristwear = ["none", "bangles",
  /** Black cotton sleeves from wrist to elbow, to keep ink and dust off the shirt: clerks, 1850s to 1950s. */
  "sleeve-guards",
  /** A coat sleeve turned back deep in the facing colour: 1680s to 1790s. */
  "cuffs",
  /** Lace or linen frills at the end of the sleeve. */
  "ruffles"] as const;
/** Round the neck above the garment: a working neckerchief, a starched ruff,
 * a gentleman's cravat. */
export const neckwear = ["none", "neckerchief", "ruff", "cravat", "necktie", "bow-tie",
  /** The flat white collar laid over the shoulders that replaced the ruff, about 1620 to 1680. */
  "falling-band"] as const;
/** Patterns worked into the trim: embroidered, woven in, or block-printed.
 * The drawing is a small repeating tile; which tile a place used is in the
 * wardrobe kits. */
/** Worn in the hair: a comb, pins through a knot, a flower behind the ear,
 * a net over the hair, a ribbon in a braid. */
export const hairOrnaments = ["none", "comb", "pins", "flower", "net", "ribbon",
  /** A fan of long tortoiseshell pins and combs through a great swept-up knot: the Edo oiran. */
  "kanzashi",
  /** One or two upright feathers tied at the back of the head. */
  "feather",
  /** A band of metal across the top of the forehead with a pendant at the parting. */
  "diadem"] as const;
/** On a hat: a feather, a cockade, a ribbon band. */
export const hatTrims = ["none", "feather", "cockade", "ribbon"] as const;
/** A sleeveless layer over the shirt: plain cloth, or figured silk and brocade.
 * A cardigan is the knitted one with sleeves. */
export const waistcoats = ["none", "plain", "figured", "cardigan",
  /** A waist-length zipped jacket over the shirt: denim, leather, nylon. */
  "jacket"] as const;
/** A square of cloth worn over the shoulders and crossed or knotted at the front. */
export const shawls = ["none", "plain", "fringed", "patterned"] as const;
/** Hair as the law or the rule required it, over whatever the person would
 * have worn: the Qing queue, the Latin tonsure, the Buddhist monk's shaved head, the chonmage. */
export const hairdresses = ["none", "queue", "tonsure", "shaven",
  /** The Edo man's shaved pate and oiled topknot. */
  "chonmage",
  /** Women's hair as the period wore it: a knot at the back (Roman, Chinese
   * and Korean married women, the Victorian), the Edo shimada, Heian hair to
   * the floor, the Fulani crest with side braids, the 1920s bob, the 1960s
   * beehive, the powdered pouf of the 1770s. */
  "bun", "shimada", "heian", "crest", "bob", "beehive", "pouf",
  /** The Western man's queue tied with a ribbon, plain or powdered: about 1700 to 1800. */
  "tied", "powdered",
  /** Europe's dressed hair and wigs, 1650s to 1790s. The full-bottomed wig of curls to
   * the chest (1660s to 1715). Ringlets massed at the sides over a flat crown (1650s to
   * 1670s). Curls piled over the forehead under a tower of pleated lace (1680s to 1710).
   * Small curls close to the head (1715 to 1760s). The wide frizzed halo (1780s). */
  "periwig", "ringlets", "fontange", "close-curls", "hedgehog",
  /** A child's shaved head with a forelock and tufts left: China and Japan. */
  "tufts",
  /** Late twentieth-century cuts: the punk's mohawk and spikes, the quiff of
   * the teddy boy and rocker, the afro, locks, and hair simply grown long. */
  "mohawk", "spikes", "quiff", "afro", "locs", "long",
  /** Two plaits hanging forward over the shoulders. */
  "braids",
  /** The Mongol man's cut: the crown shaved, a fringe over the brow, the rest plaited into a loop behind each ear. */
  "braid-loops",
  /** A shaved head with one plait left at the side: the Egyptian child. */
  "sidelock",
  /** Hair swept up full and soft over the forehead to a knot on the crown: about 1890 to 1912. */
  "pompadour",
  /** Rolls pinned up over the forehead, the rest in curls to the shoulder: the 1940s. */
  "rolls",
  /** A thick plait wound round the head like a crown. */
  "crown-braid",
  /** A coil of hair over each ear: Hopi girls' whorls, the plaits coiled at a medieval lady's temples, a Chinese girl's two knots. */
  "side-buns",
  /** Two bound plaits crossed over the head with their ends standing up above the brow: the Mexica married woman. */
  "horns"] as const;
/** Paint on the face as a look, not a cosmetic: the goth's pale face and dark
 * lips, the ganguro's deep tan and white lips. */
export const makeups = ["none", "goth", "ganguro",
  /** Cosmetics a period wore openly. Red on the cheeks and lips over a
   * powdered face, often with a black patch (the eighteenth-century court). A face painted white with a
   * small red mouth (Japanese oshiroi, Elizabethan ceruse). Red lips alone
   * (from the 1920s). Pale thanaka paste in patches on the cheeks (Burma).
   * Red ochre and fat over skin and hair (Himba). */
  "rouge", "whitened", "lipstick", "thanaka", "ochre"] as const;
/** Fashion's word on the beard: shaved clean, or grown. "none" leaves it to the person. */
export const shaves = ["none", "clean", "full"] as const;
/** Wool wound round the body over the tunic: the plain toga, the
 * purple-bordered toga praetexta of magistrates and boys, the woman's palla. */
export const drapes = ["none", "toga", "praetexta", "palla",
  /** A length of dyed cloth worn the same way, with no tunic needed under it:
   * the Greek himation, the Akan man's cloth, the Ethiopian shamma, the
   * Buddhist monk's robe, the end of a sari. */
  "cloth"] as const;
/** What holds a skirt out: the cone of the Spanish farthingale (about 1550 to 1620),
 * the dome of the crinoline (1856 to 1868), the bustle at the back (1870 to 1889). */
export const silhouettes = ["none", "farthingale", "crinoline", "bustle",
  /** The waist raised under the bust, the skirt falling straight: 1795 to 1822. */
  "empire",
  /** Side hoops: wide across the hips, flat front and back, the gown open over a petticoat: 1720s to 1780s. */
  "pannier"] as const;
/** Over the face: the plague doctor's beak (1619 on), the Venetian bauta, and
 * women's street veils: the Ottoman yaşmak (white, below the eyes), the
 * Egyptian burqu' (black, hanging to the chest), the haik drawn across all
 * but one eye, and the burqa's grille. */
export const masks = ["none", "beak", "bauta", "ruband", "yashmak", "niqab", "haik", "grille",
  /** The end of a man's turban drawn across the nose and mouth: Tuareg and Sanhaja. */
  "litham"] as const;
/** Carried on the head on a cloth pad: a water jar, a basket, a bundle. */
export const headLoads = ["none", "jar", "basket", "bundle"] as const;
/** Work done walking: the distaff under the arm and the spindle turning below the hand. */
export const handwork = ["none", "distaff"] as const;
/** A hood lying back on the shoulders; worn up, it is the `hood` headwear. */
export const hoods = ["none", "down"] as const;
/** Worn at the hip or in the sash: a straight sword, a curved sabre, a
 * Japanese pair, a dagger, a kris. */
export const sidearms = ["none", "dagger", "sword", "sabre", "katana", "kris"] as const;
/** Worn over the garment on the torso. Quilted is cloth: gambeson, linothorax, ichcahuipilli. */
export const armours = ["none", "mail", "lamellar", "cuirass", "quilted"] as const;
/** Carried on the arm that does not hold the weapon. Tall covers kite, scutum and hide shields. */
export const shields = ["none", "round", "tall"] as const;
/** What is painted on the face of a shield. Cowhide is the hair left on; a
 * lambda is Sparta's; the tiger face is the Chinese rattan shield's. */
export const shieldMarks = ["none", "cowhide", "lambda", "cross", "chevron", "tiger", "bands", "rim"] as const;
export const trimPatterns = ["none", "cross-stitch", "meander", "chevron", "diamond", "step", "dots", "strip", "cloud"] as const;
/** `collar` is the broad beaded collar of Egypt and the East African herders, `torc` a rigid ring open
 * at the throat, `pendant` one piece on a cord, `strings` several rows of beads. */
export const neckStyles = ["beads", "chain", "collar", "torc", "pendant", "strings",
  /** Metal rings stacked from the collarbone to the jaw. */
  "rings"] as const;
export const beltStyles = ["none", "cord", "sash", "leather", "wide", "obi"] as const;
export const headShapes = [
  "original",
  "round",
  "long",
  "broad",
  "oval",
] as const;
export const jawShapes = [
  "original",
  "square",
  "soft",
  "pointed",
  "small",
] as const;
export const eyeSizes = ["small", "medium", "large"] as const;
export const headSizes = ["small", "medium", "large"] as const;
export const eyeShapes = ["round", "almond", "narrow"] as const;
/**
 * The upper lid. A crease folds well above the lash line; a low crease sits
 * close to it and is partly hidden by it; a monolid has none. All three occur
 * everywhere, in proportions that differ by population — which is why the
 * regional kits carry the proportions rather than the drawing carrying one.
 */
export const eyelidFolds = ["crease", "low-crease", "monolid"] as const;
export type EyelidFold = (typeof eyelidFolds)[number];
export const eyeSpacings = ["close", "average", "wide"] as const;
export const eyeAlignments = ["inward", "aligned", "outward"] as const;
export function generateEyeAlignment(seed: string, index: number | string = 0): (typeof eyeAlignments)[number] {
  const r = random(seed, "eye-alignment-v1", index);
  return r < 0.1 ? "inward" : r < 0.99 ? "aligned" : "outward";
}
export type EyeDetail = { irisSize: "default" | "large"; pupilSize: "default" | "large"; lowerLashes: boolean };
export function generateEyeDetail(seed: string, index: number | string, sex: CharacterPhysique["sex"]): EyeDetail {
  const combined = random(seed, "eye-detail-v1", index, "combined") < (sex === "female" ? 0.6 : 0.4);
  // The seven other combinations keep the combined share at the chosen rate.
  const variant = combined ? 7 : Math.floor(random(seed, "eye-detail-v1", index, "variation") * 7);
  return {
    irisSize: variant & 1 ? "large" : "default",
    pupilSize: variant & 2 ? "large" : "default",
    lowerLashes: !!(variant & 4),
  };
}
export const browShapes = ["straight", "arched", "heavy"] as const;
export const browConnections = ["none", "partial", "joined"] as const;
export function generateBrowConnection(seed: string, index: number | string, sex: CharacterPhysique["sex"], joinedRate = 0.0075): (typeof browConnections)[number] {
  const rate = joinedRate * (sex === "female" ? 2 : 1);
  const r = random(seed, "brow-connection-v1", index);
  return r < rate ? "joined" : r < rate * 3 ? "partial" : "none";
}
/**
 * Profile shapes. `short`, `straight`, `broad` and `aquiline` are the original
 * four; the rest were added because four nose types over a whole world meant
 * every fourth face shared a profile.
 */
export const noseShapes = [
  "short",
  "straight",
  "broad",
  "aquiline",
  /** A convex bridge that drops past the base: the tip points down. */
  "hooked",
  /** Short, concave, tip turned up. */
  "snub",
  /** Narrow bridge, wide fleshy tip. */
  "bulbous",
  /** Thin bridge and small wings all the way down. */
  "narrow",
  /** Low flat bridge with wide wings and little projection. */
  "flat",
] as const;
export type NoseShape = (typeof noseShapes)[number];
export const mouthShapes = ["narrow", "soft", "full", "wide"] as const;
// Two in sixteen narrow, eleven the ordinary width (plain or with a lower lip), three wide.
const mouthOdds = [2, 6, 5, 3].flatMap((n, i) => Array<(typeof mouthShapes)[number]>(n).fill(mouthShapes[i]));
export const chinShapes = ["short", "average", "long"] as const;
export const hairTextures = ["straight", "wavy", "curly", "coiled"] as const;
export type HairTexture = (typeof hairTextures)[number];
/** Height of the nasal bridge at the root, between the eyes. */
export const noseBridges = ["low", "average", "high"] as const;
export type NoseBridge = (typeof noseBridges)[number];
/**
 * Small worn ornament and body modification drawn on the head. Which of these
 * occur, and how often, is regional content carried by the appearance kit —
 * this file only names the shapes the painter knows how to draw.
 */
export const earOrnaments = [
  "none",
  /** A single point at the lobe. */
  "stud",
  /** A ring hanging clear of the lobe. */
  "hoop",
  /** A stud with something hanging from it. */
  "drop",
  /** A plug or flare filling a stretched lobe. */
  "spool",
  /** A band clipped to the upper helix. */
  "cuff",
] as const;
export type EarOrnament = (typeof earOrnaments)[number];
export const noseOrnaments = ["none", "stud", "ring", "septum",
  /** A pin of bone or shell through the septum. */
  "pin"] as const;
export type NoseOrnament = (typeof noseOrnaments)[number];
/** Through the lip: a plug below the lower lip, or a disc set into it. */
export const lipOrnaments = ["none", "labret", "plate"] as const;
export type LipOrnament = (typeof lipOrnaments)[number];
/** Where a face mark sits. The pattern is schematic, never a specific design. */
export const faceMarks = [
  "none",
  "cheek-lines",
  "cheek-dots",
  "chin-lines",
  "temple-rays",
  "brow-band",
  "forehead-mark",
  "nose-bar",
  "cheek-block",
  /** Curved lines over the cheeks, brow and chin: the Māori man's moko. */
  "moko",
  /** The lips and a band down the chin: moko kauae, the Ainu woman's mouth, the chin tattoos of North Africa and Arabia. */
  "lip-chin",
  /** Level lines across the forehead: Nuer and Dinka scars, Igbo ichi, ash lines. */
  "forehead-lines",
  /** A row of raised dots along the brow: Shilluk. */
  "brow-dots",
  /** Dark lines round the eyes drawn out to the temple. */
  "kohl",
] as const;
export type FaceMark = (typeof faceMarks)[number];
/** Ink sits in the skin, a scar stands off it, paint covers it. */
export const markStyles = ["ink", "scar", "paint"] as const;
export type MarkStyle = (typeof markStyles)[number];
export const ornamentMetals = [
  "gold",
  "silver",
  "copper",
  "bone",
  "shell",
  "jet",
] as const;
export type OrnamentMetal = (typeof ornamentMetals)[number];
export type FaceAdornment = {
  ears?: EarOrnament;
  nose?: NoseOrnament;
  lip?: LipOrnament;
  marks?: FaceMark;
  markStyle?: MarkStyle;
  /** Ink or paint colour. Scarification ignores it and uses the skin's tones. */
  markColor?: string;
  metal?: OrnamentMetal;
};
export const injuryScarKinds = ["none", "brow", "cheek", "temple", "lip", "burn"] as const;
export type InjuryScar = { kind: (typeof injuryScarKinds)[number]; side: -1 | 1 };

export function generateInjuryScar(seed: string, index: number | string, age: number, sex: CharacterPhysique["sex"]): InjuryScar {
  // Art-direction probabilities, not historical prevalence estimates; independent of ornament and disease streams.
  const chance = age < 18 ? 0 : sex === "male" ? 0.2 : sex === "female" ? 0.05 : 0;
  if (random(seed, "injury-scar-v1", index, "present") >= chance) return { kind: "none", side: -1 };
  const shapes = ["brow", "brow", "brow", "cheek", "cheek", "cheek", "temple", "temple", "lip", "burn"] as const;
  return {
    kind: shapes[Math.floor(random(seed, "injury-scar-v1", index, "kind") * shapes.length)],
    side: random(seed, "injury-scar-v1", index, "side") < 0.5 ? -1 : 1,
  };
}
export const hairlines = ["low", "average", "high", "widows-peak"] as const;
export const faceDetails = ["clear", "freckles", "lines", "weathered"] as const;
export const bodyShapes = ["straight", "tapered", "rounded"] as const;
/** Preferred walking rhythm. Speed, terrain, injuries and loads still govern movement. */
export const walkingStyles = ["easy", "brisk", "measured", "springy", "grounded", "loping"] as const;
export type WalkingStyle = (typeof walkingStyles)[number];
export const postures = [
  "upright",
  "relaxed",
  "hands-together",
  "hand-on-hip",
  "stooped",
  "attentive",
] as const;
export const sleeveStyles = ["short", "long", "loose", "none"] as const;
/** Where a wearable item sits. Composed in this order, later slots on top. */
export const wearSlots = [
  "body",
  "layer",
  "over",
  "belt",
  "head",
  "neck",
  "ears",
  "legs",
  "feet",
  "eyes",
  "face",
  "nose",
  "lip",
  "neckwear",
] as const;
export type WearSlot = (typeof wearSlots)[number];
/** `calf` is the twentieth century's: a dress or skirt stopping below the knee over stockings. */
export const hemStyles = ["plain", "split", "slanted", "calf"] as const;
export type CharacterPhysique = {
  strength: number;
  sex: "unspecified" | "male" | "female";
  /** 0 lean to 100 heavy. Width and belly are drawn from it, so a life that
   * feeds a body well can widen it. Absent on appearances saved before it. */
  mass?: number;
};
/** Width and belly from mass and strength. Most people are the narrow default;
 * a strong body tapers rather than rounds. */
export function bodyFromPhysique(
  physique: CharacterPhysique,
  age: number,
  roll: number,
): Pick<CharacterAppearance, "build" | "bodyShape"> {
  const mass = physique.mass ?? 50;
  return {
    // Slight, the narrow default, solid, stocky, heavy. Age thins the old who were never heavy.
    build: age < 16 ? -1 : mass < (age >= 68 ? 45 : 15) ? -2 : mass < 70 ? -1 : mass < 86 ? 0 : mass < 96 ? 1 : 2,
    bodyShape:
      physique.strength > 70
        ? "tapered"
        : mass >= 80
          ? "rounded"
          : bodyShapes[Math.floor(roll * bodyShapes.length)],
  };
}
export type CharacterFace = {
  revision: 1;
  eyeSize: (typeof eyeSizes)[number];
  eyeShape: (typeof eyeShapes)[number];
  eyeSpacing: (typeof eyeSpacings)[number];
  /** Optional: faces recorded before the lid was described read as "crease". */
  eyelid?: EyelidFold;
  /** A fold of the upper lid covering the inner corner of the eye. */
  epicanthus?: boolean;
  brows: (typeof browShapes)[number];
  nose: (typeof noseShapes)[number];
  mouth: (typeof mouthShapes)[number];
  chin: (typeof chinShapes)[number];
  hairTexture: (typeof hairTextures)[number];
  /** Optional: faces recorded before the bridge was described read as average. */
  noseBridge?: NoseBridge;
  hairline: (typeof hairlines)[number];
  detail: (typeof faceDetails)[number];
};
export function generateFace(seed: string, index = 0, age = 30): CharacterFace {
  const pick = <T>(key: string, values: readonly T[]) =>
    values[
      Math.floor(random(seed, "portrait-face-v1", index, key) * values.length)
    ];
  return {
    revision: 1,
    eyeSize: pick("eye-size", eyeSizes),
    eyeShape: pick("eye-shape", eyeShapes),
    // Weighted toward average. An even third each put wide-set eyes on a
    // third of everyone, which is not what a third of faces look like.
    eyeSpacing: pick("eye-spacing", [
      "average",
      "average",
      "average",
      "average",
      "close",
      "close",
      "wide",
    ] as const),
    // The unplaced default. A regional kit overrides both of these.
    eyelid: pick("eyelid", ["crease", "crease", "low-crease"] as const),
    epicanthus: random(seed, "portrait-face-v1", index, "epicanthus") < 0.12,
    brows: pick("brows", browShapes),
    // Weighted: the four common profiles stay common, so the five added
    // shapes read as variation rather than as a nose lottery.
    nose: pick("nose", [
      "straight",
      "straight",
      "short",
      "broad",
      "broad",
      "broad",
      "aquiline",
      "hooked",
      "snub",
      "bulbous",
      "narrow",
      "flat",
    ] as const),
    mouth: pick("mouth", mouthOdds),
    chin: pick("chin", chinShapes),
    hairTexture: pick("hair-texture", hairTextures),
    noseBridge: pick("nose-bridge", ["average", "average", "high", "low"] as const),
    hairline: pick("hairline", hairlines),
    detail:
      age >= 55
        ? pick("older-detail", ["lines", "weathered"] as const)
        : pick("detail", ["clear", "clear", "clear", "freckles"] as const),
  };
}
/**
 * Which ornaments and marks a population uses, and how often. Weighted by
 * repetition, the way the appearance kit's other pools are. Absent pools fall
 * back to a deliberately thin worldwide spread: mostly nothing, a few ears.
 */
/** One mark a population uses. `sex` keeps it to the men or the women who wore it. */
export type MarkOption = { shape: Exclude<FaceMark, "none">; style: MarkStyle; color?: string; sex?: CharacterPhysique["sex"]; /** The age it was given; 12 unless said. */ from?: number };
export type AdornmentPools = {
  ears?: readonly EarOrnament[];
  nose?: readonly NoseOrnament[];
  /** Where a nose ornament is one sex's convention, not everyone's. */
  noseSex?: CharacterPhysique["sex"];
  marks?: readonly ("none" | MarkOption)[];
  lips?: readonly ("none" | LipOption)[];
  metals?: readonly OrnamentMetal[];
};
export type LipOption = { shape: Exclude<LipOrnament, "none">; sex?: CharacterPhysique["sex"]; /** The age it was given; 14 unless said. */ from?: number };
const worldwideEars: readonly EarOrnament[] = [
  "none",
  "none",
  "none",
  "none",
  "none",
  "none",
  "stud",
  "hoop",
  "hoop",
  "drop",
];
const worldwideMetals: readonly OrnamentMetal[] = [
  "gold",
  "silver",
  "copper",
  "copper",
  "bone",
  "shell",
];
/**
 * Roughly what an ornament in this material is worth. Not a price: enough of
 * an ordering that a person in worn cloth is not drawn in gold.
 */
const METAL_RANK: Record<OrnamentMetal, number> = {
  bone: 0,
  shell: 0,
  copper: 1,
  jet: 1,
  silver: 2,
  gold: 3,
};
/**
 * The metal a person's ornaments are actually made of. The kit still decides
 * which metals exist where; means only chooses within that, so an ornament
 * says something about the wearer rather than only about the region. Falls
 * back to the drawn metal where the kit's pool has nothing in range.
 */
export function metalForMeans(
  pool: readonly OrnamentMetal[] | undefined,
  chosen: OrnamentMetal,
  /** Cloth quality: -1 worn, 0 ordinary, 1..3 the fine tiers. */
  quality: number,
  seed: string,
  id: string,
): OrnamentMetal {
  const want = quality <= -1 ? 0 : quality === 0 ? 1 : quality === 1 ? 2 : 3;
  const options = (pool ?? [chosen]).filter(
    (metal) => Math.abs(METAL_RANK[metal] - want) <= 1,
  );
  if (!options.length) return chosen;
  return options[
    Math.floor(random(seed, "adornment-metal", 0, id) * options.length)
  ];
}
export function generateAdornment(
  seed: string,
  index: number,
  age: number,
  sex: CharacterPhysique["sex"],
  pools: AdornmentPools = {},
): FaceAdornment {
  const pick = <T>(key: string, values: readonly T[]) =>
    values[
      Math.floor(random(seed, "adornment-v1", index, key) * values.length)
    ];
  const ears = pick("ears", pools.ears ?? worldwideEars);
  // A stretched lobe or a heavy hoop is not a small child's.
  const child = age < 10;
  const nosePool = pools.nose ?? (["none"] as const);
  const wrongSex =
    pools.noseSex !== undefined &&
    pools.noseSex !== "unspecified" &&
    sex !== pools.noseSex;
  const rolled = pick("marks", pools.marks ?? ["none"] as const);
  const mark = rolled === "none" || age < (rolled.from ?? 12) || (rolled.sex && rolled.sex !== sex) ? "none" : rolled;
  const lip = pick("lips", pools.lips ?? ["none"] as const);
  return {
    ears: child && (ears === "spool" || ears === "hoop") ? "stud" : ears,
    nose: child || wrongSex ? "none" : pick("nose", nosePool),
    ...(lip === "none" || age < (lip.from ?? 14) || (lip.sex && lip.sex !== sex) ? {} : { lip: lip.shape }),
    ...(mark === "none" ? { marks: mark } : { marks: mark.shape, markStyle: mark.style, markColor: mark.color }),
    metal: pick("metal", pools.metals ?? worldwideMetals),
  };
}
/** What a person is wearing on the face and what is worked into the skin. */
export type AdornmentNote = {
  kind: "ear" | "nose" | "lip" | "neck" | "mark";
  label: string;
};
const METAL_WORD: Record<OrnamentMetal, string> = {
  gold: "gold",
  silver: "silver",
  copper: "copper",
  bone: "bone",
  shell: "shell",
  jet: "jet",
};
const EAR_WORD: Record<Exclude<EarOrnament, "none">, string> = {
  stud: "stud in the ear",
  hoop: "hoop through the lobe",
  drop: "drop earring",
  spool: "spool in a stretched lobe",
  cuff: "cuff on the ear",
};
const NOSE_WORD: Record<Exclude<NoseOrnament, "none">, string> = {
  stud: "stud in the nose",
  ring: "ring through the nostril",
  septum: "ring through the septum",
  pin: "pin through the septum",
};
const MARK_WORD: Record<Exclude<FaceMark, "none">, string> = {
  "cheek-lines": "Lines across both cheeks",
  "cheek-dots": "Rows of dots on the cheeks",
  "chin-lines": "Lines down the chin",
  "temple-rays": "Rays at the temples",
  "brow-band": "A band across the forehead",
  "forehead-mark": "A mark on the forehead",
  "nose-bar": "A bar across the cheekbones",
  "cheek-block": "A block of colour on the cheek",
  moko: "Curved lines over the cheeks, brow and chin",
  "lip-chin": "Darkened lips and a band down the chin",
  "forehead-lines": "Lines across the forehead",
  "brow-dots": "A row of dots along the brow",
  kohl: "Dark lines round the eyes",
};
const MARK_STYLE_WORD: Record<MarkStyle, string> = {
  ink: "inked into the skin",
  scar: "cut into the skin",
  paint: "painted on",
};
/**
 * Says what the portrait is showing, in plain words. Description only: the
 * drawn patterns are schematic, so nothing here names a design, a people or
 * what a mark might mean to the person wearing it.
 */
export function describeAdornment(a: CharacterAppearance): AdornmentNote[] {
  const notes: AdornmentNote[] = [];
  if (a.record?.powder) notes.push({ kind: "mark", label: "Festival powder on the cheeks" });
  const metal = METAL_WORD[a.adornment?.metal ?? "gold"];
  const worn = a.adornment?.ears;
  // A worn pair of earrings with no style recorded draws as a drop.
  const ears: EarOrnament =
    worn && worn !== "none" ? worn : a.wearing.earrings ? "drop" : "none";
  if (ears !== "none")
    notes.push({ kind: "ear", label: capital(`${metal} ${EAR_WORD[ears]}`) });
  const nose = a.adornment?.nose ?? "none";
  if (nose !== "none")
    notes.push({ kind: "nose", label: capital(`${nose === "pin" ? "bone" : metal} ${NOSE_WORD[nose]}`) });
  const lip = a.adornment?.lip ?? "none";
  if (lip !== "none")
    notes.push({ kind: "lip", label: lip === "plate" ? "Disc set in the lower lip" : "Plug below the lower lip" });
  if (a.wearing.necklace)
    notes.push({
      kind: "neck",
      label: capital(
        a.wearing.neckStyle === "chain" ? `${metal} chain`
          : a.wearing.neckStyle === "collar" ? "Broad beaded collar"
          : a.wearing.neckStyle === "torc" ? `${metal} neck ring`
          : a.wearing.neckStyle === "pendant" ? `${metal} pendant on a cord`
          : a.wearing.neckStyle === "strings" ? "Strings of beads"
          : a.wearing.neckStyle === "rings" ? `Stacked ${metal === "gold" ? "brass" : metal} neck rings`
          : `${metal} bead necklace`,
      ),
    });
  const marks = a.adornment?.marks ?? "none";
  if (marks !== "none")
    notes.push({
      kind: "mark",
      label: `${MARK_WORD[marks]}, ${MARK_STYLE_WORD[a.adornment?.markStyle ?? "ink"]}`,
    });
  return notes;
}
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
/** Weighted art direction, not a biological rule or an inference of personality. */
export function faceFromTraits(
  seed: string,
  index: number,
  age: number,
  physique: CharacterPhysique,
) {
  const r = random(seed, "face-defaults", index),
    h = random(seed, "head-defaults", index);
  const head: (typeof headShapes)[number] =
    age < 13 && h < 0.6
      ? "round"
      : h < 0.35
        ? "original"
        : h < 0.55
          ? "oval"
          : h < 0.72
            ? "long"
            : h < 0.88
              ? "broad"
              : "round";
  const jaw: (typeof jawShapes)[number] =
    age < 13
      ? r < 0.7
        ? "soft"
        : "small"
      : physique.strength > 70 &&
          age >= 25 &&
          age <= 60 &&
          r < (physique.sex === "male" ? 0.7 : 0.5)
        ? "square"
        : age >= 65 && physique.sex === "female" && r < 0.65
          ? "small"
          : r < 0.4
            ? "original"
            : r < 0.58
              ? "soft"
              : r < 0.75
                ? "square"
                : r < 0.9
                  ? "pointed"
                  : "small";
  const s = random(seed, "head-size", index);
  // Children keep the large head; it is what reads as a child at this size.
  const headSize: (typeof headSizes)[number] =
    age < 13 ? "large" : s < 0.2 ? "large" : s < 0.75 ? "medium" : "small";
  return { head, jaw, headSize };
}
/**
 * What a life has done to the body, read off the actor's state when the
 * appearance is resolved. Coarse on purpose: it keys portrait caches.
 */
export type BodyRecord = {
  /** 1 hungry, 2 hungry in a poor house. */
  gaunt?: 1 | 2;
  tired?: boolean;
  pale?: boolean;
  /** An illness at its worst, by how it shows. */
  sick?: "fever" | "rash" | "pallor";
  /** The injury still healing, by the engine's name for it. */
  injury?: string;
  /** Injuries that healed and left a mark. */
  scars?: string[];
  /** Years of outdoor work: 1 some, 2 a lifetime. */
  sun?: 1 | 2;
  soot?: boolean;
  powder?: string;
};
/** How an injury shows on the walking figure (`hurtLook` in injuries.ts). */
export type HurtLook = "sling" | "crutch" | "splint" | "head" | "face" | "hand" | "arm" | "ribs" | "stick" | "blind" | "peg" | "empty-sleeve" | "leper" | "trolley" | "wheelchair";

export type CharacterAppearance = {
  /** An injury being worn: a sling, a crutch, a bandage. */
  hurt?: HurtLook;
  /** How an illness shows on the body today: pallor, a fever's flush, a pox. Set by the scene, never stored. */
  ill?: "pale" | "fever" | "pox";
  physique?: CharacterPhysique;
  face?: CharacterFace;
  /** Shared by a family line, so kin share the small proportions that no face field names. */
  lineage?: string;
  faceSeed?: string;
  record?: BodyRecord;
  injuryScar?: InjuryScar;
  eyeAlignment?: (typeof eyeAlignments)[number];
  eyeDetail?: EyeDetail;
  browConnection?: (typeof browConnections)[number];
  /** Iris colour, from the community's kit. Absent, it is guessed from skin tone. */
  eyeColor?: string;
  /** Derived for display from the actor's stats; never part of their generated anatomy. */
  restingPose?: { inner: number; outer: number; corners: [number, number] };
  /** Absent on saves written before ornaments and marks existed. */
  adornment?: FaceAdornment;
  head?: (typeof headShapes)[number];
  jaw?: (typeof jawShapes)[number];
  /** Absent reads as medium. Large is the original head. */
  headSize?: (typeof headSizes)[number];
  bodyShape?: (typeof bodyShapes)[number];
  posture?: (typeof postures)[number];
  walkStyle?: WalkingStyle;
  height: -2 | -1 | 0 | 1 | 2;
  build: -2 | -1 | 0 | 1 | 2;
  /** Not yet grown: a toddler under six, a teenager still narrow in the shoulder. Absent for children of six to
   * twelve (height -2) and for adults. */
  growth?: "toddler" | "teen";
  skin: string;
  hairColor: string;
  hair: (typeof hairStyles)[number];
  beard: (typeof beardStyles)[number];
  wearing: {
    sleeves?: (typeof sleeveStyles)[number];
    hem?: (typeof hemStyles)[number];
    /** The colour of a draped cloth; a toga is always undyed wool. */
    drapeColor?: string;
    shoulderCloth?: boolean;
    cut?: "straight" | "fitted" | "full";
    front?: "closed" | "open" | "cross";
    garment: (typeof garments)[number];
    belt?: (typeof beltStyles)[number];
    color: string;
    lowerColor: string;
    headColor?: string;
    innerColor?: string;
    trim: string;
    cloak: boolean;
    cloakColor: string;
    headwear: (typeof headwear)[number];
    /** A short cape over the shoulders, stopping at the elbow. Distinct from
     * `cloak`, which falls to the hem. */
    mantle?: boolean;
    motif?: (typeof motifs)[number];
    /** Optional, like sleeves and hem: saves written before legs and feet had
     * slots read as bare. */
    leggings?: (typeof leggings)[number];
    footwear?: (typeof footwear)[number];
    necklace: boolean;
    /** Absent reads as beads, the older default. */
    neckStyle?: (typeof neckStyles)[number];
    eyewear?: (typeof eyewear)[number];
    earrings: boolean;
    /** Optional, like eyewear: looks made before these slots existed have none. */
    apron?: (typeof aprons)[number];
    bag?: (typeof bags)[number];
    wrist?: (typeof wristwear)[number];
    neckwear?: (typeof neckwear)[number];
    trimPattern?: (typeof trimPatterns)[number];
    hairOrnament?: (typeof hairOrnaments)[number];
    hatTrim?: (typeof hatTrims)[number];
    waistcoat?: (typeof waistcoats)[number];
    vestColor?: string;
    shawl?: (typeof shawls)[number];
    drape?: (typeof drapes)[number];
    hairdress?: (typeof hairdresses)[number];
    shave?: (typeof shaves)[number];
    makeup?: (typeof makeups)[number];
    /** Hair dyed or bleached, as a hex colour. */
    hairDye?: string;
    silhouette?: (typeof silhouettes)[number];
    mask?: (typeof masks)[number];
    /** The kamishimo's stiff winged shoulder piece, over the kimono. */
    kataginu?: boolean;
    /** A woman's street wrap from head to ankle: chador, haik, ferace, çarşaf, burqa. */
    shroud?: boolean;
    headLoad?: (typeof headLoads)[number];
    handwork?: (typeof handwork)[number];
    hood?: (typeof hoods)[number];
    sidearm?: (typeof sidearms)[number];
    /** A baby tied on the back in a cloth. Set from the household, not rolled. */
    infant?: boolean;
    infantMood?: "asleep" | "watching" | "fussing" | "crying";
    infantCarry?: "back" | "board" | "hip" | "arms" | "pram";
    armour?: (typeof armours)[number];
    /** Iron, bronze, lacquer or the quilt's cloth. */
    armourColor?: string;
    shield?: (typeof shields)[number];
    shieldColor?: string;
    shieldMark?: (typeof shieldMarks)[number];
    /** A small flag on a pole at the back: the samurai and ashigaru sashimono. */
    backFlag?: string;
    /** What the body garment is made of and how well, carried through from the
     * worn item's id so the drawn cloth and the item's name agree. Absent on
     * saves written before cloth had a material, and on authored looks. */
    material?: Material;
    /** -1 worn, 0 ordinary, 1..3 the fine tiers. */
    quality?: number;
  };
};
export const skinColors = [
  "#c18a54",
  "#a97143",
  "#d3a16a",
  "#70472f",
  "#8c5d40",
  "#b78464",
  "#e4b994",
  "#f0ceb0",
];
export const clothColors = [
  "#e4d6af",
  "#ab5a36",
  "#38798b",
  "#738245",
  "#b89343",
  "#75628b",
  "#743f45",
  "#424f62",
  "#59483d",
  "#b4b6a4",
  "#2f625b",
  "#d59a76",
];
export const heightLabels: Record<CharacterAppearance["height"], string> = {
  [-2]: "Child",
  [-1]: "Youth / short adult",
  0: "Medium · default adult",
  1: "Tall",
  2: "Tallest",
};
export function allowedHeights(age = 30): CharacterAppearance["height"][] {
  return age < 13 ? [-2, -1] : age < 16 ? [-1, 0] : [-1, 0, 1, 2];
}
/** Art distribution, not a claim about historical population measurements. */
export function heightForAge(
  seed: string,
  index = 0,
  age = 30,
): CharacterAppearance["height"] {
  if (age < 13) return -2;
  const roll = random(seed, "character-art", index, "height");
  if (age < 16) return roll < 0.7 ? -1 : 0;
  // Adults: 18% short, 60% original, 18% tall, 4% tallest.
  return roll < 0.18 ? -1 : roll < 0.78 ? 0 : roll < 0.96 ? 1 : 2;
}
const blendHex = (a: string, b: string, t: number) =>
  `#${[1, 3, 5]
    .map((i) =>
      Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
const INHERITED = ["eyeShape", "eyeSpacing", "eyelid", "epicanthus", "brows", "nose", "noseBridge", "mouth", "chin", "hairTexture", "hairline", "detail"] as const;

/**
 * A child's looks drawn from their parents: skin between the two, hair and
 * each feature from one or the other (now and then their own), and the
 * family's lineage for everything finer. Sex, age, hair style and dress stay
 * the child's own.
 */
export function inheritLikeness(
  own: CharacterAppearance,
  parents: readonly CharacterAppearance[],
  seed: string,
  id: string,
): CharacterAppearance {
  const from = parents.filter((p) => p.face);
  if (!from.length || !own.face) return own;
  const r = (key: string) => random(seed, "likeness-v1", id, key);
  const pick = (key: string) => from[Math.floor(r(key) * from.length)];
  const face = { ...own.face } as Record<string, unknown>;
  for (const key of INHERITED)
    if (r(key) < 0.8) face[key] = (pick(key).face as Record<string, unknown>)[key] ?? face[key];
  const hairParent = pick("hair-color");
  // A grey parent's hair was not grey when the child was born.
  const hairColor = hairParent.hairColor === "#aaa699" ? own.hairColor : hairParent.hairColor;
  return {
    ...own,
    face: face as CharacterFace,
    skin:
      from.length > 1
        ? blendHex(from[0].skin, from[1].skin, 0.25 + r("skin") * 0.5)
        : blendHex(own.skin, from[0].skin, 0.7),
    hairColor,
    head: pick("head").head ?? own.head,
    jaw: pick("jaw").jaw ?? own.jaw,
    lineage: from.find((p) => p.lineage)?.lineage ?? own.lineage,
  };
}
export const growthForAge = (age: number): CharacterAppearance["growth"] => (age < 6 ? "toddler" : age >= 13 && age < 18 ? "teen" : undefined);
export function appearanceForAge(
  appearance: CharacterAppearance,
  age = 30,
): CharacterAppearance {
  const growth = growthForAge(age);
  if (allowedHeights(age).includes(appearance.height)) return appearance.growth === growth ? appearance : { ...appearance, growth };
  return { ...appearance, growth, height: age < 13 ? -2 : age < 16 ? -1 : 0 };
}
export function generateAppearance(
  seed: string,
  index = 0,
  age = 30,
  traits?: Partial<CharacterPhysique>,
): CharacterAppearance {
  const n = (key: string, max: number) =>
    Math.floor(random(seed, "character-art", index, key) * max);
  // Every drawn body has a sex; "unspecified" from a caller means "draw one".
  const sex =
    traits?.sex && traits.sex !== "unspecified"
      ? traits.sex
      : n("sex", 2)
        ? "female"
        : "male";
  const physique: CharacterPhysique = {
    strength:
      age < 13
        ? 15 + n("strength", 20)
        : age >= 65
          ? 25 + n("strength", 40)
          : 30 + n("strength", 65),
    // Middle age thickens a body; the young are drawn lean.
    mass: Math.min(
      100,
      n("mass", 100) + Math.max(0, Math.min(15, (age - 30) * 0.5)),
    ),
    ...traits,
    sex,
  };
  return {
    physique,
    faceSeed: `${seed}:${index}`,
    face: generateFace(seed, index, age),
    adornment: generateAdornment(seed, index, age, sex),
    injuryScar: generateInjuryScar(seed, index, age, sex),
    eyeAlignment: generateEyeAlignment(seed, index),
    eyeDetail: generateEyeDetail(seed, index, sex),
    browConnection: generateBrowConnection(seed, index, sex),
    ...faceFromTraits(seed, index, age, physique),
    posture:
      age >= 65 && n("elder-posture", 3) === 0
        ? "stooped"
        : (
            [
              "upright",
              "upright",
              "relaxed",
              "hands-together",
              "hand-on-hip",
              "attentive",
            ] as const
          )[n("posture", 6)],
    walkStyle: walkingStyles[n("walking-style", walkingStyles.length)],
    height: heightForAge(seed, index, age),
    growth: growthForAge(age),
    ...bodyFromPhysique(physique, age, n("body-shape", 3) / 3),
    skin: skinColors[n("skin", skinColors.length)],
    hairColor: [
      "#292823",
      "#493627",
      "#795039",
      "#a88850",
      "#aaa699",
      "#a35432",
    ][n("hair-color", 6)],
    hair: hairStyles[n("hair", hairStyles.length)],
    beard:
      age < 16 || sex !== "male"
        ? "none"
        : pickBeard(random(seed, "character-art", index, "beard")),
    wearing: {
      sleeves: sleeveStyles[n("sleeves", sleeveStyles.length)],
      hem: hemStyles[n("hem", hemStyles.length)],
      shoulderCloth: n("shoulder-cloth", 4) === 0,
      // The base roll stays on the eight shipped garments and the five
      // shipped hats. Era-specific dress is the wardrobe's job, not a random
      // draw: a bowler has no business in the Neolithic.
      garment: garments[n("garment", 8)],
      belt: (
        ["leather", "leather", "none", "none", "cord", "sash", "wide"] as const
      )[n("belt", 7)],
      color: clothColors[n("cloth", clothColors.length)],
      lowerColor: clothColors[n("lower", clothColors.length)],
      trim: clothColors[n("trim", clothColors.length)],
      cloak: n("cloak", 4) === 0,
      cloakColor: clothColors[n("cloak-color", clothColors.length)],
      headwear: headwear[n("headwear", 5)],
      leggings: (["none", "none", "hose", "trousers"] as const)[n("legs", 4)],
      footwear: (["none", "shoes", "shoes", "sandals"] as const)[n("feet", 4)],
      necklace: n("necklace", 3) === 0,
      earrings: n("earrings", 4) === 0,
    },
  };
}
/** Legacy sprite is the wardrobe source until explicit appearance data exists.
 * No historical garment is guessed from a person's complexion or name. */
/**
 * The complexion and hair range a scene draws from. Supplied by the caller,
 * because the art palette is researched content and this module is not allowed
 * to know about it. Without one, an actor who never went through
 * `generateCharacter` fell back to the unrestricted lab palette, which is how a
 * Song-dynasty street ended up with blond and auburn hair in it.
 */
export type AppearancePalette = {
  skin: readonly string[];
  hairColors: readonly string[];
  hairStyles: readonly CharacterAppearance["hair"][];
};
export function actorAppearance(
  actor: {
    id: string;
    sprite: string;
    appearance?: CharacterAppearance;
    age?: number;
  },
  palette?: AppearancePalette,
): CharacterAppearance {
  const age = actor.age ?? 30;
  if (actor.appearance) {
    const a = appearanceForAge(actor.appearance, age);
    if (a.injuryScar) return a;
    const injuryScar = generateInjuryScar(`${actor.id}:${actor.sprite}`, 0, age, a.physique?.sex ?? "unspecified");
    return injuryScar.kind === "none" ? a : { ...a, injuryScar };
  }
  const [, skin = "0", cloth = "0"] = actor.sprite.split("-");
  const seed = `${actor.id}:${actor.sprite}`;
  const a = generateAppearance(seed, 0, age);
  const from = <T>(list: readonly T[], key: string) =>
    list[Math.floor(random(seed, "character-palette", key) * list.length)];
  return {
    ...a,
    height: actor.id === "player" && age >= 16 ? 0 : a.height,
    skin: palette
      ? from(palette.skin, "skin")
      : (skinColors[Number(skin) % 3] ?? skinColors[0]),
    ...(palette && {
      hairColor:
        age >= 60 && random(seed, "character-palette", "grey") < 0.5
          ? "#aaa699"
          : from(palette.hairColors, "hair-color"),
      hair: pickHair(
        random(seed, "character-palette", "hair"),
        random(seed, "character-palette", "balding"),
        a.physique?.sex ?? "unspecified",
        age,
        palette.hairStyles,
      ),
    }),
    wearing: {
      ...a.wearing,
      garment: "tunic",
      color: clothColors[Number(cloth) % 6] ?? clothColors[0],
      lowerColor: "#c3b28a",
      cloak: false,
      headwear: "none",
      necklace: false,
      earrings: false,
    },
  };
}
export const originalAppearance: CharacterAppearance = {
  height: 0,
  build: -1,
  skin: skinColors[0],
  hairColor: "#292823",
  hair: "original",
  beard: "none",
  wearing: {
    sleeves: "short",
    hem: "plain",
    shoulderCloth: false,
    garment: "tunic",
    color: clothColors[4],
    lowerColor: "#a5784a",
    trim: "#c3a366",
    cloak: false,
    cloakColor: "#59483d",
    headwear: "none",
    necklace: false,
    earrings: false,
  },
};

type HairStyle = CharacterAppearance["hair"];
export type HairWeights = Partial<Record<HairStyle, number>>;

/**
 * How often each style is worn, by sex. A flat pick from a kit's list gave
 * five men in seven hair to the shoulders, since only "cropped" is short.
 * The kit still decides which styles occur; these decide how often.
 */
export const hairWeights: Record<"male" | "female", HairWeights> = {
  male: { cropped: 50, curls: 20, long: 8, topknot: 5, braid: 3, bob: 2 },
  female: { long: 30, braid: 25, bob: 15, topknot: 15, curls: 10, cropped: 3 },
};

/** Manual work favours hair cut short or tied out of the way. */
const labourScale: Record<"male" | "female", HairWeights> = {
  male: { cropped: 1.5, long: 0.5, bob: 0.5 },
  female: { braid: 1.4, topknot: 1.4, long: 0.6, bob: 0.8 },
};

/**
 * Baldness is gated separately: it is overwhelmingly male and late-onset, so
 * "bald" in a kit's list means only that shaving or balding occurs there.
 */
export function pickHair(
  roll: number,
  baldRoll: number,
  sex: CharacterPhysique["sex"],
  age: number,
  pool: readonly HairStyle[],
  options: {
    scale?: Partial<Record<"male" | "female", HairWeights>>;
    labouring?: boolean;
  } = {},
): HairStyle {
  const baldChance =
    sex !== "male"
      ? 0.01
      : age < 30
        ? 0.01
        : age < 45
          ? 0.06
          : age < 60
            ? 0.18
            : 0.32;
  if (pool.includes("bald") && baldRoll < baldChance) return "bald";
  const sexes: ("male" | "female")[] =
    sex === "unspecified" ? ["male", "female"] : [sex];
  const weight = (h: HairStyle) =>
    sexes.reduce(
      (sum, x) =>
        sum +
        (hairWeights[x][h] ?? 0) *
          (options.scale?.[x]?.[h] ?? 1) *
          (options.labouring ? (labourScale[x][h] ?? 1) : 1),
      0,
    );
  const entries = pool
    .filter((h) => h !== "bald" && h !== "original")
    .map((h) => [h, weight(h)] as const);
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  if (!total) return "cropped";
  let x = roll * total;
  for (const [h, w] of entries) {
    x -= w;
    if (x < 0) return h;
  }
  return entries[entries.length - 1]![0];
}
