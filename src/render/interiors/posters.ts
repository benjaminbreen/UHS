/** Posters and prints for a modern wall, a dozen pixels across. Each letter
 * of a grid is a colour in that poster's own `ink`; `.` is the wall. Ids match
 * `content/interiors/wall-art.ts`. */
type Art = { rows: string[]; ink: Record<string, number> };
const SKIN = 0xf4d0b0, DARK = 0x201818, WHITE = 0xf4f0e4;

export const POSTERS: Record<string, Art> = {
  fu: {
    ink: { R: 0xc8281e, r: 0x9a1c16, g: 0xf4c84a },
    rows: [".....R.....", "....RRR....", "...RRgRR...", "..RRgggRR..", ".RRgRgRgRR.", "RRRgggggRRr", ".RRgRgRgRr.", "..RRgggRr..", "...RRgRr...", "....RRr....", ".....r....."],
  },
  mao: {
    ink: { r: 0xb02a20, c: 0xe8dcb8, h: 0x2a2622, s: 0xe8b890, e: DARK, m: 0xb06050, g: 0x6a7078, w: 0x8a9098 },
    rows: [
      "rrrrrrrrrrrr", "rccccccccccr", "rccchhhhcccr", "rcchhhhhhccr", "rcchsssshccr", "rccssssssccr", "rccsessesccr",
      "rccssssssccr", "rcccsmmscccr", "rccggssggccr", "rcggggggggcr", "rcgggwwgggcr", "rcggggggggcr", "rrrrrrrrrrrr",
    ],
  },
  calendar: {
    ink: { n: 0x8a8a90, R: 0xc83030, w: WHITE, b: 0x78b8e8, y: 0xffe060, g: 0x4a9a4a, d: 0x6a6a72 },
    rows: [
      "..n....n..", "RRRRRRRRRR", "RRwwwwwwRR", "bbbbbbbybb", "bbbbbbyyyb", "bbgbbbbybb", "bgggbbgggb", "gggggggggg",
      "wwwwwwwwww", "wdwdwdwdww", "wwwwwwwwww", "wdwRwdwdww", "wwwwwwwwww", "wdwdwdwwww",
    ],
  },
  bollywood: {
    ink: { y: 0xf8c820, R: 0xd02020, w: WHITE, o: 0xf08828, h: 0x1a1410, s: 0xc88a58, e: 0x1a1410, m: 0x2a1a14, b: 0x2a50a8, H: 0x1a1410, t: 0xe0a878, l: 0xd02040, p: 0xe03a80, P: 0xf8d040, k: 0x1a1820 },
    rows: [
      "yyyyyyyyyyyy", "yRRRRRRRRRRy", "yRwRwwRwRwRy", "yRRRRRRRRRRy", "oohhhoooHHHo", "ohhhhhoHHHHH", "ohsssooHtttH", "ohesesoHeteH",
      "oosssooHtttH", "oosmmsoootlo", "oobssboopppo", "obbbbbbppppp", "obbbbbbpPpPp", "kkkkkkkkkkkk", "kwkwwkwkwwkk", "kkkkkkkkkkkk",
    ],
  },
  deity: {
    ink: { m: 0x8a2a2a, o: 0xf0a030, y: 0xfff0a0, g: 0xf8d040, b: 0x3a78d8, Y: 0xf8d040, f: 0x8a5a2a, p: 0xf070a0, w: WHITE, d: 0x6a6a72, R: 0xc83030 },
    rows: [
      "mmmmmmmmmm", "moooyyooom", "mooyggyoom", "moyybbyyom", "moyybbyyom", "mooybbyoom", "moYYbbYYom", "mofYYYYfom",
      "mopYYYYpom", "moppppppom", "mmmmmmmmmm", "wwwwwwwwww", "wdwdwRwdww", "wdwdwdwdww",
    ],
  },
  idol: {
    ink: { p: 0xf8a0c0, w: WHITE, h: 0x2a1a14, s: SKIN, e: DARK, m: 0xd04060, t: 0x40c8d0, M: 0x30303a, k: 0x703060, y: 0xffe060 },
    rows: [
      "ppppppppppp", "pwpppppppwp", "ppphhhhhppp", "pphhhhhhhpp", "pphssssshpp", "pphseseshpp", "pphssssshpp", "ppphsmshppp",
      "ppppssppppp", "pptttttttpp", "pstttttttsp", "pptttttttMp", "ppwtttttwpp", "kkkkkkkkkkk", "kykykkykyyk",
    ],
  },
  robot: {
    ink: { n: 0x141a40, w: WHITE, y: 0xffd830, Y: 0xfffbe0, b: 0x3858c8, g: 0xb8c0cc, r: 0xd03028, R: 0xc82020 },
    rows: [
      "nnnnnnnnnnn", "nwnnnnnnnwn", "nnynnnnnynn", "nnnynnnynnn", "nnnbbbbbnnn", "nnnbYbYbnnn", "nnnbbbbbnnn", "nggrrrrrggn",
      "nggrryrrggn", "nbbrrrrrbbn", "nbbnbnbnbbn", "nnnnbnbnnnn", "RRRRRRRRRRR", "RwRwwRwRwwR", "RRRRRRRRRRR",
    ],
  },
  band: {
    ink: { k: 0x18141c, R: 0xe03020, h: 0x8a5a2a, s: SKIN, b: 0x3050a0, r: 0xa02828, w: 0xe8e0d0, g: 0xd8a030, j: 0x304878, p: 0x6a2a8a },
    rows: [
      "kkkkkkkkkkkk", "kRRkRkRRkRRk", "kkkkkkkkkkkk", "khkkhkkhkkhk", "kskkskkskksk", "kbkkrkkbkkwk", "kbggrkkbggwk", "kbkkrkkbkkwk",
      "kjkkjkkjkkjk", "kjkkjkkjkkjk", "pppppppppppp", "kkkkkkkkkkkk",
    ],
  },
  psychedelic: {
    ink: { o: 0xf07020, y: 0xf8e030, p: 0xe030a0, b: 0x3060e0, g: 0x40c050, w: WHITE, m: 0x6a20a0 },
    rows: [
      "ooooooooooo", "oyyyyyyyyyo", "oypppppppyo", "oypbbbbbpyo", "oypbgggbpyo", "oypbgwgbpyo", "oypbgggbpyo", "oypbbbbbpyo",
      "oypppppppyo", "oyyyyyyyyyo", "ooooooooooo", "mmmmmmmmmmm", "mwmwmmwmwmm", "mmmmmmmmmmm",
    ],
  },
  pennant: {
    ink: { s: 0x8a6a40, r: 0xc82828, w: WHITE },
    rows: ["ssssss......", "srrrrrrr....", "srrwwrrrrr..", "srwwwwrrrrrr", "srrwwrrrrr..", "srrrrrrr....", "ssssss......"],
  },
  guadalupe: {
    ink: { d: 0x5a3a1c, y: 0xf8d050, g: 0x2a8a80, s: 0xc89868, p: 0xe07a90, k: 0x2a2a3a, r: 0xd03040, w: WHITE },
    rows: [
      "dddddddddd", "dyyyyyyyyd", "dyyyggyyyd", "dyyggggyyd", "dyygssgyyd", "dyygssgyyd", "dyggppggyd", "dyggppggyd",
      "dyggppggyd", "dyggppggyd", "dyygppgyyd", "dyyyggyyyd", "dyyykkyyyd", "drrrwwrrrd", "dddddddddd",
    ],
  },
  icon: {
    ink: { G: 0xc89830, d: 0x4a2a1a, y: 0xe8b840, h: 0xfff0a0, s: 0xb88858, r: 0x8a2a2a, b: 0x2a4a8a },
    rows: [
      "GGGGGGGGGG", "GddddddddG", "GdyyhhyydG", "GdyhsshydG", "GdyhsshydG", "GdyyssyydG", "GdyrrrrydG", "GdrrbbrrdG",
      "GdrrbbrrdG", "GdrrrrrrdG", "GddddddddG", "GGGGGGGGGG",
    ],
  },
  kitten: {
    ink: { b: 0x78b8e0, n: 0x7a4a28, o: 0xe89030, k: 0x303038, P: 0xf080a0, w: WHITE },
    rows: [
      "bbbbbbbbbbb", "nnnnnnnnnnn", "bbbobbbobbb", "bbbobbbobbb", "bbbooooobbb", "bbbokokobbb", "bbbooPoobbb", "bbbbooobbbb",
      "bbbbooobbbb", "bbbbooobbbb", "bbbbobobbbb", "wwwwwwwwwww", "wkwkkwkwkkw", "wwwwwwwwwww",
    ],
  },
  starlet: {
    ink: { t: 0x2a8a90, h: 0xf8d860, s: SKIN, e: DARK, l: 0xd02030, r: 0xd02030, y: 0xf8e8b0, k: 0x30303a },
    rows: [
      "ttttttttttt", "tthhhhhhttt", "thhhhhhhhtt", "thhsssshhtt", "thhseseshtt", "thhsssshhtt", "tthsllshttt", "ttthsshtttt",
      "ttrrrrrrttt", "trrrrrrrrtt", "trrrrrrrrtt", "yyyyyyyyyyy", "ykykkykykky", "yyyyyyyyyyy", "kkkkkkkkkkk",
    ],
  },
  worldmap: {
    ink: { w: 0x8a6a40, b: 0x78b0e0, g: 0x6aa858 },
    rows: [
      "wwwwwwwwwwwwww", "bbbbbbbbbbbbbb", "bggbbbbggggggb", "bgggbbgggggggb", "bbggbbbggbgggb", "bbbgbbbggbbgbb", "bbbggbbbgbbbgb",
      "bbbggbbbbbbggb", "bbbbgbbbbbbbbb", "bbbbbbbbbbbbbb", "wwwwwwwwwwwwww",
    ],
  },
  photos: {
    ink: { f: 0x7a4a28, b: 0xb8d0e0, h: 0x3a2a20, s: SKIN, r: 0xc04848, g: 0xc8a040, w: WHITE, p: 0x4868a8, k: 0x28242c },
    rows: [
      "ffffff.......", "fbbbbf.gggggg", "fbhhbf.gwwwwg", "fbssbf.gwhhwg", "fbrrbf.gwsswg", "ffffff.gwppwg", ".......gggggg",
      "..kkkkkk.....", "..kbbbbk.....", "..khbbhk.....", "..ksbbsk.....", "..kkkkkk.....",
    ],
  },
  space: {
    ink: { n: 0x141a3a, w: 0xe8e8f0, r: 0xd03028, b: 0x58a8e0, y: 0xffd830, o: 0xf08020, m: 0x9a9aa8, R: 0xc82020 },
    rows: [
      "nnnnnnnnnn", "nwnnnnnnnn", "nnnnrrnnwn", "nnnwwwwnnn", "nnnwbbwnnn", "nnnwwwwnnn", "nnnwwwwnnn", "nnrwwwwrnn",
      "nnrnyynrnn", "nwnnyynnnn", "nnnnoonnnn", "mmmmmmmmmm", "RRRRRRRRRR", "RwRwwRwRwR", "RRRRRRRRRR",
    ],
  },
  scifi: {
    ink: { n: 0x10142c, p: 0xd88848, w: WHITE, b: 0x60c8ff, r: 0xff5040, k: 0x4a4a62, y: 0xf8d040, d: 0x30303a },
    rows: [
      "nnnnnnnnnnn", "nnnnnnpppnn", "nnnnnpppppn", "nnwnnpppppn", "nnnnnnpppnn", "nnnnnnnnnnn", "nbnnnnnnnrn", "nnbnnnnnrnn",
      "nnnbnnnrnnn", "nnkkbnrkknn", "nnkknnnkknn", "nnkknnnkknn", "yyyyyyyyyyy", "ydyddydyddy", "yyyyyyyyyyy",
    ],
  },
  kaaba: {
    ink: { g: 0xc8a040, s: 0xbcd8ec, k: 0x1a1a1e, y: 0xf0c840, w: 0xf0ece0, d: 0x8a8a8a },
    rows: [
      "ggggggggggg", "gsssssssssg", "gsskkkkkssg", "gsskkkkkssg", "gssyyyyyssg", "gsskkkkkssg", "gsskkykkssg", "gsskkykkssg",
      "gwwwwwwwwwg", "gwdwdwdwdwg", "gwwwwwwwwwg", "ggggggggggg",
    ],
  },
  ukiyoe: {
    ink: { f: 0x5c3e26, c: 0xecdcb8, b: 0x264878, l: 0x5280b4, w: WHITE, r: 0xb8382a },
    rows: [
      "ffffffffffff", "fcccccccrccf", "fccccccccccf", "fcccwwwccccf", "fccwllwccccf", "fcwlbbwllccf", "fwwbbbbbllcf", "fbbbbwbbblbf",
      "fbwwbbbbbbbf", "fbbbbbbbbbbf", "ffffffffffff",
    ],
  },
  shanshui: {
    ink: { w: 0x5a3a22, s: 0xc4b08c, p: 0xede4ce, g: 0x76827c, k: 0x384240, r: 0xb43028 },
    rows: [
      "wwwwwwwwww", "ssssssssss", "spppppppps", "sppppppprs", "spppggppps", "sppgggkggs", "spggkkggks", "spppppppps",
      "spgkkkppps", "spppppppps", "ssssssssss", "wwwwwwwwww",
    ],
  },
  tughra: {
    ink: { g: 0xd8ad44, d: 0x183834, t: 0x2a6660, y: 0xf4d878 },
    rows: [
      "gggggggggggg", "gddddddddddg", "gdttttyttttg", "gdtgggyggtdg", "gdgyygyyygdg", "gdgygggyggdg", "gdtyyyyyytdg", "gdtggggggtdg",
      "gddddddddddg", "gggggggggggg",
    ],
  },
  miniature: {
    ink: { g: 0xd8a840, b: 0x284e8c, l: 0x568e50, r: 0xc43832, c: 0xf0dc98, w: WHITE },
    rows: [
      "gggggggggg", "gbbbbbbbbg", "gbbccbbbbg", "gblbbblbbg", "glllrllllg", "gllrwllllg", "glllrllllg", "gllbbblllg",
      "gllbbblllg", "gggggggggg",
    ],
  },
  seascape: {
    ink: { f: 0x6c4828, g: 0xc89e48, s: 0x9ec0d8, c: 0xdce8f0, w: WHITE, m: 0x5a3a22, b: 0x2e587c, d: 0x1e3c58 },
    rows: [
      "gggggggggggg", "gfssssssssfg", "gfsccsssssfg", "gfssswssssfg", "gfsswwwsssfg", "gfsswwwmssfg", "gfbmmmmmmbfg", "gfbbbbbbbbfg",
      "gfddbbddbbfg", "gggggggggggg",
    ],
  },
  veduta: {
    ink: { f: 0x6a4424, g: 0xd4a848, s: 0x8eb8dc, o: 0xd89660, r: 0xb64a32, w: WHITE, b: 0x2c6878 },
    rows: [
      "gggggggggggg", "gfssssssssfg", "gfssrrssssfg", "gfssrrssosfg", "gfoowwoooofg", "gfoowwoooofg", "gfbbbbbbbbfg", "gfbwbbbbwbfg",
      "gfbbbbbbbbfg", "gggggggggggg",
    ],
  },
  botanical: {
    ink: { f: 0x5c3c24, p: 0xf0e8d4, g: 0x487a3c, l: 0x72a656, r: 0xc84654, y: 0xecd048 },
    rows: [
      "ffffffffff", "fppppppppf", "fppprrpppf", "fppryrrppf", "fppprrpppf", "fpppggpppf", "fpplgglppf", "fpppgppppf",
      "fpplglpppf", "fppppppppf", "ffffffffff",
    ],
  },
  lubok: {
    ink: { r: 0xc02c24, y: 0xecd048, g: 0x3a7a42, b: 0x2a5496, p: 0xf2e8d2, k: 0x241c18 },
    rows: [
      "rrrrrrrrrrrr", "rppppppppppr", "rpkyykkggkpr", "rpyyyrgggkpr", "rppkrrbbkppr", "rpkbbkrrkppr", "rppppppppppr", "rpkkkkkkkkpr",
      "rppppppppppr", "rrrrrrrrrrrr",
    ],
  },
  retablo: {
    ink: { t: 0x7c848c, g: 0xe0b442, b: 0x2c5698, r: 0xc0322c, s: SKIN, w: WHITE },
    rows: [
      "tttttttttt", "tggggggggt", "tgbbwwbbgt", "tgbwggwbgt", "tgbbssbbgt", "tgbrrrrbgt", "tgbrbbbrgt", "tgbrrrrbgt",
      "tggggggggt", "tttttttttt",
    ],
  },
  "azulejo-plaque": {
    ink: { f: 0x583c24, w: 0xf0ece0, b: 0x264e94, l: 0x5884c4, y: 0xd4a23a },
    rows: [
      "ffffffffffff", "fwwwwwwwwwwf", "fwbbllllbbwf", "fwbwbbbbwbwf", "fwlbbbybblwf", "fwlbbbybblwf", "fwbwbbbbwbwf", "fwbbllllbbwf",
      "fwwwwwwwwwwf", "ffffffffffff",
    ],
  },
};
/** Woven or printed lengths, drawn by rule rather than by hand. */
const CLOTH: Record<string, (i: number, j: number, w: number, h: number) => number> = {
  // A red carpet: a border, a guard stripe, a field with a diamond medallion.
  carpet: (i, j, w, h) => {
    const e = Math.min(i, j, w - 1 - i, h - 1 - j), d = Math.abs(i - (w - 1) / 2) + Math.abs(j - (h - 1) / 2);
    return e === 0 ? 0x3a1414 : e === 1 ? ((i + j) % 2 ? 0xe8d8b0 : 0x2a3a6a) : e === 2 ? 0x3a1414 : d < 2 ? 0xe8d8b0 : d < 4 ? 0x2a3a6a : d < 5 ? 0xe8d8b0 : (i + j) % 4 === 0 ? 0xc87838 : 0xa82a24;
  },
  // Wax print: yellow rings with an orange eye on indigo, under a rod.
  wax: (i, j) => (j === 0 ? 0x8a6a40 : i % 4 === 1 && j % 4 === 2 ? 0xf07820 : i % 4 < 3 && j % 4 > 0 && (i % 4 === 1 || j % 4 === 2) ? 0xf8d030 : 0x24307a),
  // West African Kente strip cloth: alternating woven gold, crimson, emerald & indigo blocks under a timber rod.
  kente: (i, j) => {
    if (j === 0) return 0x6a4826;
    const strip = Math.floor(i / 3) % 4, block = Math.floor((j + strip * 2) / 4) % 4;
    if (j % 4 === 0) return 0x1c181a;
    return [0xe4b22c, 0xb82e24, 0x2a6e44, 0x22386e][(strip + block) % 4];
  },
};
const CLOTH_SIZE: Record<string, [number, number]> = { carpet: [14, 19], wax: [11, 17], kente: [12, 18] };
export const posterIds = [...Object.keys(POSTERS), ...Object.keys(CLOTH)];

/** Draws poster `id` centred on `cx` with its top at `top`. */
export function paintPoster(s: (x: number, y: number, c: number) => void, id: string, cx: number, top: number) {
  const cloth = CLOTH[id];
  if (cloth) {
    const [w, h] = CLOTH_SIZE[id], x0 = cx - (w >> 1);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) s(x0 + i, top + j, cloth(i, j, w, h));
    return;
  }
  const art = POSTERS[id], x0 = cx - (art.rows[0].length >> 1);
  art.rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] !== ".") s(x0 + i, top + j, art.ink[row[i]]);
  });
}
