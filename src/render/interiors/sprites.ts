/** Hand-drawn prop sprites. Each letter is a step on a material ramp, so a
 * sprite takes any culture's colours and finish:
 *   wood   q w e r t y   (0–5)     cloth  a s d f g h   (acc 0–5)
 *   cloth  z x c v b n   (acc2)    linen  J j k l       (1, 2, 4, 5)
 *   band   i I           (rope, iron or brass by finish, 2 and 4)
 *   lock   m M           (brass 3, 5)                   stone 0–5
 *   clay   6 7 8 9 +     (1–5)     straw  S D F G H     (1–5)
 *   iron L N R (1,3,5)  leaf T–X (tob 1–5)  glass Y Z E  red B C  paper o p K
 *   liquid A Q * (2,4,5)  delft blue = ~ (2,4)
 *   #      outline                 .      transparent
 * Light comes from the upper left. */
export const SPRITES: Record<string, string[]> = {
  chest: [
    "..qqqqqqqqqqqq..",
    ".qyyyyyyyyyyyyq.",
    ".qytIttttttIteq.",
    ".qttIttttttIreq.",
    ".qrrIrrrrrrIreq.",
    ".qqqqqqqqqqqqqq.",
    ".qtIrrrmmrrrIeq.",
    ".qtIrrmMMmrrIeq.",
    ".qrIrrrmmrrrIeq.",
    ".qrIrrrrrrrrIwq.",
    ".qeIeeeeeeeeIwq.",
    ".qwiwwwwwwwwiwq.",
    ".qqqqqqqqqqqqqq.",
    "..qq........qq..",
  ],
  "chest-open": [
    "..qqqqqqqqqqqq..",
    ".qtIeeeeeeeeIeq.",
    ".qeIwwwwwwwwIwq.",
    ".qeIwwwwwwwwIwq.",
    ".qeIwwwwwwwwIwq.",
    ".qqqqqqqqqqqqqq.",
    ".qyyyyyyyyyyyyq.",
    ".qtqkllkJqMmqeq.",
    ".qtqJkkJqqmqqeq.",
    ".qqqqqqqqqqqqqq.",
    ".qtIrrrmmrrrIeq.",
    ".qtIrrmMMmrrIeq.",
    ".qrIrrrmmrrrIeq.",
    ".qrIrrrrrrrrIwq.",
    ".qeIeeeeeeeeIwq.",
    ".qwiwwwwwwwwiwq.",
    ".qqqqqqqqqqqqqq.",
    "..qq........qq..",
  ],
  crate: [
    ".qqqqqqqqqqqqqq.",
    ".qGFHGFGGHFGFGq.",
    ".qFDFSDFDSFDFDq.",
    ".qyyyyyyyyyyyyq.",
    ".qtttttttttttwq.",
    ".qtrrrrrrrrrrwq.",
    ".qteeeeeeeeeewq.",
    ".qwwwwwwwwwwwwq.",
    ".qtttttttttttwq.",
    ".qtrrrrrrrrrrwq.",
    ".qteeeeeeeeeewq.",
    ".qwwwwwwwwwwwwq.",
    ".qqqqqqqqqqqqqq.",
  ],
  stool: [
    "...qqqqqqqq...",
    "..qyyyyyyyyq..",
    ".qyttttrtttrq.",
    ".qtttrttttttq.",
    "..qrrrrrrrrq..",
    "..qeeeeeeeeq..",
    "..qqqqqqqqqq..",
    "..qtq.qq.qeq..",
    "..qtq....qeq..",
    "..qqq....qqq..",
  ],
  chair: [
    "..qqqqqqqqqq..",
    "..qyyyyyyyyq..",
    "..qtttttttrq..",
    "..qeeeeeeeeq..",
    "..qqqqqqqqqq..",
    "..qteq..qteq..",
    "..qteq..qteq..",
    "..qteqqqqteq..",
    "..qtettttteq..",
    "..qteqqqqteq..",
    "..qteq..qteq..",
    ".qqqqqqqqqqqq.",
    ".qyyyyyyyyyyq.",
    ".qtttttrtttrq.",
    ".qttrttttttrq.",
    ".qrrrrrrrrrrq.",
    ".qeeeeeeeeeeq.",
    ".qqqqqqqqqqqq.",
    "..qtq....qeq..",
    "..qtqqqqqqeq..",
    "..qeq....qwq..",
    "..qqq....qqq..",
  ],
  amphora: [
    "...###...",
    "..#+98#..",
    "...#8#...",
    "..#987#..",
    ".#+9876#.",
    "#+998766#",
    "#+998766#",
    "#99987666",
    "#9998766#",
    "#8998766#",
    ".#98876#.",
    ".#88766#.",
    "..#876#..",
    "...#76#..",
    "....##...",
  ],
  pot: [
    "..#####..",
    ".#+9887#.",
    "..#666#..",
    ".#+9876#.",
    "#+998766#",
    "#9998766#",
    "#8998766#",
    ".#88766#.",
    "..#####..",
  ],
  basket: [
    ".##########.",
    "#HGGGGGGGGF#",
    "#DSSSSSSSSD#",
    "#GFGFGFGFGD#",
    "#FGFGFGFGFD#",
    "#GFGFGFGFGD#",
    "#FDFDFDFDDS#",
    ".#SSSSSSSS#.",
    "..########..",
  ],
  sack: [
    "...HG....",
    "..#SS#...",
    "..#GFD#..",
    ".#HGFFD#.",
    "#HGGFFFD#",
    "#HGFFFFD#",
    "#GGFFFFD#",
    "#GFFFFDD#",
    "#GFFFFDD#",
    "#FFFFDDS#",
    "#FFFDDSS#",
    ".#DDDSS#.",
    "..#####..",
  ],
  bed: [
    "..qq............................",
    ".qqqq...........................",
    "qqqqqq..........................",
    "qyyyyq..........................",
    "qyrreq..........................",
    "qytteq..........................",
    "qytreq..........................",
    "qytreq..........................",
    "qytreq..........................",
    "qytreqqqqqqqqqqqqqqqqqqqqqqqqq..",
    "qytreqllllllllllllllllllllllqqqq",
    "qytreqklllkllllkkkkkkkkkkkkkqyrq",
    "qytreqkllklllllkjgggdbbbxgggqtrq",
    "qytreqklkllllllkjfffdvvvxfffqtrq",
    "qytreqkkllllllkkjddddxxxxdddqtrq",
    "qytreqkllllllklkjvvvxfffdvvvqtrq",
    "qyeeeqklllllkllkjvvvxfffdvvvqtrq",
    "qyrreqkllllklllkjxxxxddddxxxqtrq",
    "qyrreqkkkkkkkkkkjfffdvvvxfffqtrq",
    "qyrreqkkkkkkkkkkjfffdvvvxfffqtrq",
    "qyrreqkjjjjjjjjkjddddxxxxdddqtrq",
    "qyrreqyyyyyyyyyyyyyyyyyyyyyyqtrq",
    "qyrreqrrrrrrrrrrrrrrrrrrrrrrqtrq",
    "qyrreqeeeeeeeeeeeeeeeeeeeeeeqtrq",
    "qtrreqqqqqqqqqqqqqqqqqqqqqqqqtrq",
    ".qq..........................qq.",
  ],
  table: [
    ".qqqqqqqqqqqqqqqqqqqqqqqqqqqqqq.",
    "qyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyq",
    "qytttttttttetrrtttttttttttttttrq",
    "qytttttttttttttrrtttttttttttttrq",
    "qyeeeeeeeeeeeeeeeeeeeeeeeeeeeerq",
    "qytttrrtttttttttttttttttttttttrq",
    "qyttttttttttttrrtettttttttttttrq",
    "qyeeeeeeeeeeeeeeeeeeeeeeeeeeeerq",
    "qytttttttttttttttttrrtttttttttrq",
    "qyttrrttttttttttttttttttttttttrq",
    "qtrrrrrrrrrrrrrrrrrrrrrrrrrrrrrq",
    "qeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeq",
    "qwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwq",
    ".qqqqqqqqqqqqqqqqqqqqqqqqqqqqqq.",
    "..qtreq.qwq.........qwq..qtreq..",
    "..qtreq.qwq.........qwq..qtreq..",
    "..qtreq.qwq.........qwq..qtreq..",
    "..qtreq..................qtreq..",
    "..qtreq..................qtreq..",
    "..qtreq..................qtreq..",
    "..qtreq..................qtreq..",
    "..qqqqq..................qqqqq..",
  ],
  bookcase1: [
    "################",
    "#yyyyyyyyyyyyyy#",
    "#reeeeeeeeeeeee#",
    "#rrrrrrrrrrrrre#",
    "#rqqqqqqqqqqqqe#",
    "#rqqqqqqqqqqqqe#",
    "#rkJ98GFPOqPbve#",
    "#rkj98GFMMqPbve#",
    "#rkj98GFPO7Pbve#",
    "#rkj98GFPO9Pbve#",
    "#rkj98GFPO9Pbve#",
    "#rkj98GFPO9Pbve#",
    "#rkj98GFPO9Pbve#",
    "#rkj98GFPO9Pbve#",
    "#rtttttttttttte#",
    "#reeeeeeeeeeeee#",
    "#rqqqqqqqqqqqqe#",
    "#rqqqqqqqqqqqqe#",
    "#rqqqqqPkJqqJqe#",
    "#rqqqqqPkjqqkqe#",
    "#rqqqqqPkj97kqe#",
    "#rqqqqqPkj98kqe#",
    "#rq777qPkj98kqe#",
    "#rq988qPkj98kqe#",
    "#rq888qPkj98kqe#",
    "#rq888qPkj98kqe#",
    "#rtttttttttttte#",
    "#reeeeeeeeeeeee#",
    "#rqqqqqqqqqqqqe#",
    "#rqqqqqqqqqqqqe#",
    "#r97gfqqqqqGqqe#",
    "#r98gfqqqqqGqqe#",
    "#rMMgfqqqqqGGDe#",
    "#r98gfqqqqqGGFe#",
    "#r98gfq777qGGFe#",
    "#r98gfq988qGGFe#",
    "#r98gfq888qGGFe#",
    "#r98gfq888qGGFe#",
    "#rtttttttttttte#",
    "#reeeeeeeeeeeee#",
    "#rqqqqqqqqqqqqe#",
    "#rqqqqqqqqqqqqe#",
    "#rrrrrrrrrrrrrr#",
    "#eeeeeeeeeeeeee#",
    "#eeeeeeeeeeeeee#",
    "################",
  ],
  bookcase2: [
    "################################",
    "#yyyyyyyyyyyyyyyyyyyyyyyyyyyyyy#",
    "#reeeeeeeeeeeeeeeeeeeeeeeeeeeee#",
    "#rrrrrrrrrrrrrrrrrrrrrrrrrrrrre#",
    "#rqqqqqqqqqqqqqqqqqqqqqqqqqqqqe#",
    "#rqqqqqqqqqqqqqqqqqqqqqqqqqqqqe#",
    "#rqqqqqqqbqqq98gsgsbxq98qq98gqe#",
    "#rqqsqqGDMxbxMMgfgfbvq98kJ98gqe#",
    "#rGDgkJGFbbbv98gfgfbvK98kj98gqe#",
    "#rGFgkjGFbbbv98gfgfbvP98kj98gqe#",
    "#rGFgkjGFbbbv98gfgfbvP98kj98gqe#",
    "#rGFgkjGFbbbv98gfgfbvP98kj98gqe#",
    "#rGFgkjGFbbbv98gfgfbvP98kj98gqe#",
    "#rGFgkjGFbbbv98gfgfbvP98kj98gqe#",
    "#rtttttttttttttttttttttttttttte#",
    "#reeeeeeeeeeeeeeeeeeeeeeeeeeeee#",
    "#rqqqqqqqqqqqqqqqqqqqqqqqqqqqqe#",
    "#rqqqqqqqqqqqqqqqqqqqqqqqqqqqqe#",
    "#rqq9797qqqqqbvqqqqqqqb9qqxq98e#",
    "#rqq9898qqqqqbvqqqqqqqM9PKbJ98e#",
    "#rbx9898qqqqqbvqqqqqbxb9POMk98e#",
    "#rbv9898qqqqqbvqqqqqbvb9PObk98e#",
    "#rbv9898q777qbvq777qbvb9PObk98e#",
    "#rbv9898q988qbvq988qbvb9PObk98e#",
    "#rbv9898q888qbvq888qbvb9PObk98e#",
    "#rbv9898q888qbvq888qbvb9PObk98e#",
    "#rtttttttttttttttttttttttttttte#",
    "#reeeeeeeeeeeeeeeeeeeeeeeeeeeee#",
    "#rqqqqqqqqqqqqqqqqqqqqqqqqqqqqe#",
    "#rqqqqqqqqqqqqqqqqqqqqqqqqqqqqe#",
    "#rkbxgsqq9K97979898qqqq98qqqqqe#",
    "#rkbvgfqq9P98989898bxqq98qqPKqe#",
    "#rkMMgf979P98989898bvPK98bxPOqe#",
    "#rkbvgf989P98989898bvPO98bvPOqe#",
    "#rkbvgf989P98989898bvPO98bvPOqe#",
    "#rkbvgf989P98989898bvPO98bvPOqe#",
    "#rkbvgf989P98989898bvPO98bvPOqe#",
    "#rkbvgf989P98989898bvPO98bvPOqe#",
    "#rtttttttttttttttttttttttttttte#",
    "#reeeeeeeeeeeeeeeeeeeeeeeeeeeee#",
    "#rqqqqqqqqqqqqqqqqqqqqqqqqqqqqe#",
    "#rqqqqqqqqqqqqqqqqqqqqqqqqqqqqe#",
    "#rrrrrrrrrrrrrrrrrrrrrrrrrrrrrr#",
    "#eeeeeeeeeeeeeeeeeeeeeeeeeeeeee#",
    "#eeeeeeeeeeeeeeeeeeeeeeeeeeeeee#",
    "################################",
  ],
  armchair: [
    "....................",
    "......########......",
    ".....#gggggggg#.....",
    ".....dgfffffffd.....",
    ".....dgfffffffd.....",
    ".###.ddsffffdsd.###.",
    "#ggggdgfffffffdgggg#",
    "#gfffdgffdsfffdggff#",
    "#dddddgfffffffddddd#",
    "#fdfddddddddddddfdf#",
    "#dffddddddddddddffd#",
    "#fffdggggggggggdfff#",
    "#fffdffffffffffdfff#",
    "#fffdffffffffffdfff#",
    "#fffdffffffffffdfff#",
    "#fffddddddddddddfff#",
    "#fffdssssssssssdfff#",
    "#fffddddddddddddfff#",
    "#fffddddddddddddfff#",
    "#ssssssssssssssssss#",
    "####################",
    ".qq..............qq.",
    ".wq..............wq.",
    "....................",
  ],
  sofa: [
    "................................................",
    "......##########..##########..############......",
    ".....#gggggggggg##gggggggggg##gggggggggggg#.....",
    ".....dgfffffffffddgfffffffffddgfffffffffffd.....",
    ".....dgfffffffffddgfffffffffddgfffffffffffd.....",
    ".###.dgdsffffdsfddgdsffffdsfddgfdsffffdsffd.###.",
    "#ggggdgfffffffffddgfffffffffddgfffffffffffdgggg#",
    "#gfffdgfffdsffffddgfffdsffffddgffffdsfffffdggff#",
    "#dddddgfffffffffddgfffffffffddgfffffffffffddddd#",
    "#fdfddddddddddddddddddddddddddddddddddddddddfdf#",
    "#dffddddddddddddddddddddddddddddddddddddddddffd#",
    "#fffdggggggggggggdgggggggggggdgggggggggggggdfff#",
    "#fffdffffffffffffdfffffffffffdfffffffffffffdfff#",
    "#fffdffffffffffffdfffffffffffdfffffffffffffdfff#",
    "#fffdffffffffffffdfffffffffffdfffffffffffffdfff#",
    "#fffddddddddddddddddddddddddddddddddddddddddfff#",
    "#fffdssssssssssssdsssssssssssdsssssssssssssdfff#",
    "#fffddddddddddddddddddddddddddddddddddddddddfff#",
    "#fffddddddddddddddddddddddddddddddddddddddddfff#",
    "#ssssssssssssssssssssssssssssssssssssssssssssss#",
    "################################################",
    ".qq..........................................qq.",
    ".wq..........................................wq.",
    "................................................",
  ],
  futon: [
    "................................",
    "................................",
    "################################",
    "#FFGFFDFlkkgggggggggggggggggggg#",
    "#klllllklkkdddddddddddddddddddf#",
    "#lkkkkkjlkkfffffdffffffdfffffff#",
    "#lkkkkkjlkkfffffdffffffdfffffff#",
    "#lkjjjkjlkkfffffdffffffdfffffff#",
    "#lkkkkkjlkkdddddddddddddddddddf#",
    "#lkkkkkjlkkfffffdffffffdfffffff#",
    "#lkkkkkjlkkfffffdffffffdfffffff#",
    "#kjjjjjklkkfffffdffffffdfffffff#",
    "#FFGFFDFjjjssssssssssssssssssss#",
    "################################",
    "................................",
  ],
  pallet: [
    "..######################..",
    ".#FGFFDFGFFDFGFFDFGFFDFGF#",
    "#GklllkFGFFDFFGFFDFGFFDFGF",
    "#FlkkkjGFDFFGFDFGFFDFGFFDF",
    "#GlkkkjFFGFDFFGFDFFGFDFFGF",
    "#FkjjjkGFFDFGFDFGFFDFGFFDF",
    "#GFFDFGFDFFGFFDFFGFFDFGFFD",
    ".#FGFFDFGFFDFGFFDFGFFDFGF#",
    "..######################..",
  ],
  bedroll: [
    ".....................#########..",
    "....................#gggSggSgg#.",
    "####################gfffSffSffd#",
    "#FFGFFDFFGFFDFFGFFDFddddSddSddd#",
    "#klllllkFGFFDFFGFFDFgfssssssffd#",
    "#lkkkkkjFGFFDFFGFFDFgfssssssffd#",
    "#lkkkkkjFGFFDFFGFFDFgfssssssffd#",
    "#lkjjjkjFGFFDFFGFFDFddddSddSddd#",
    "#lkkkkkjFGFFDFFGFFDFgfffSffSffd#",
    "#lkkkkkjFGFFDFFGFFDFgfffSffSffd#",
    "#lkkkkkjFGFFDFFGFFDFgsssSssSssd#",
    "#kjjjjjkFGFFDFFGFFDFFGFFDFFGFFD#",
    "#FFGFFDFFGFFDFFGFFDFFGFFDFFGFFD#",
    "################################",
    "................................",
  ],
  cushion: [
    "M.###########.M",
    ".#ggggggggggg#.",
    "#fffffffffffff#",
    "#fffffffffffff#",
    "#fffffdsdfffff#",
    "#fffffffffffff#",
    "#ddddddddddddd#",
    "#ddddddddddddd#",
    ".#sssssssssss#.",
    "M.###########.M",
  ],
  lowtable: [
    "....##########....",
    "..##rrrrrrrrrr##..",
    "##rrryyrrrrrrrrr##",
    "#errrrrrrrrrrrrre#",
    "##eeeeeeeeeeeeee##",
    "..##eeeeeeeeee##..",
    "....####ee####....",
    "...##...##...##...",
    "...##...##...##...",
    "...##...##...##...",
    "...##...##...##...",
    "..................",
  ],
  trestle: [
    ".qqqqqqqqqqqqqqqqqqqqqqqqqqqqqq.",
    "qyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyq",
    "qytttttttttttttttrrrtettttttttrq",
    "qyeeeeeeeeeeeeeeeeeeeeeeeeeeeerq",
    "qytttttttttttttttrrtttttttttttrq",
    "qyttttttrrrtttttttttttttttttttrq",
    "qyeeeeeeeeeeeeeeeeeeeeeeeeeeeerq",
    "qytttttttttttttttttttttrrtttttrq",
    "qyttttrrrtttttttttttttttttttttrq",
    "qyttttttttttrrttttttttttetttttrq",
    "qteeeeeeeeeeeeeeeeeeeeeeeeeeeeeq",
    ".qqqqqqqqqqqqqqqqqqqqqqqqqqqqqq.",
    ".....qteq..............qteq.....",
    ".....qteq..............qteq.....",
    ".....qteqqqqqqqqqqqqqqqqteq.....",
    ".....qtettttttttttttttttteq.....",
    ".....qteeeeeeeeeeeeeeeeeteq.....",
    ".....qteqqqqqqqqqqqqqqqqteq.....",
    ".....qteq..............qteq.....",
    "...qrrrrrrq..........qrrrrrrq...",
    "..qqqqqqqqqq........qqqqqqqqqq..",
  ],
  quern: [
    "......####......",
    ".....#4444#.....",
    ".....#3333#.....",
    ".####333332####.",
    "#44442222224444#",
    "#33111111111133#",
    "#332222222222k3#",
    "#33lk3333333l33#",
    "#33333333333333#",
    "################",
    "................",
  ],
  barrel: [
    "..########..",
    ".#yyyyyyyyt#",
    ".#ttrrrrrre#",
    "#tyrrrrrreew",
    "#IIIIIIIIIi#",
    "#trrrrrreeew",
    "#trrrrrreeew",
    "#trrrrrreeew",
    "#IIIIIIIIIi#",
    "#treerreeeww",
    ".#teeeeeew#.",
    "..########..",
  ],
  // A tobacconist's: a bank of drawers, jars of leaf, a crock, a tin, an open cigar box, scales, a cutting board, a cup of pipes, a bale of leaf.
  box: [
    "yyyyyyyyyy",
    "ttKKCCKKte",
    "trrrrrrrre",
    "reeeeeeeew",
  ],
  pipe: [
    ".....VW",
    "kkkkkUV",
    ".....UU",
  ],
  drawers: [
    ".qqqqqqqqqqqqqqqqqqqqqqqqqqqqqq.",
    "qyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyq",
    "qttttttttttttttttttttttttttttttq",
    "qwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwq",
    ".qeeeeeeeeeeeeeeeeeeeeeeeeeeeeq.",
    ".qwyttttttrwyttttttrwyttttttrwq.",
    ".qwtrkkkkrewtrkkkkrewtrkkkkrewq.",
    ".qwtrroorrewtrroorrewtrroorrewq.",
    ".qwtrrMMrrewtrrMMrrewtrrMMrrewq.",
    ".qwtrruurrewtrruurrewtrruurrewq.",
    ".qweeeeeeeeweeeeeeeeweeeeeeeewq.",
    ".qwwwwwwwwwwwwwwwwwwwwwwwwwwwwq.",
    ".qwyttttttrwyttttttrwyttttttrwq.",
    ".qwtrkkkkrewtrkkkkrewtrkkkkrewq.",
    ".qwtrroorrewtrroorrewtrroorrewq.",
    ".qwtrrMMrrewtrrMMrrewtrrMMrrewq.",
    ".qwtrruurrewtrruurrewtrruurrewq.",
    ".qweeeeeeeeweeeeeeeeweeeeeeeewq.",
    ".qwwwwwwwwwwwwwwwwwwwwwwwwwwwwq.",
    ".qwyttttttrwyttttttrwyttttttrwq.",
    ".qwtrkkkkrewtrkkkkrewtrkkkkrewq.",
    ".qwtrroorrewtrroorrewtrroorrewq.",
    ".qwtrrMMrrewtrrMMrrewtrrMMrrewq.",
    ".qwtrruurrewtrruurrewtrruurrewq.",
    ".qweeeeeeeeweeeeeeeeweeeeeeeewq.",
    ".qwwwwwwwwwwwwwwwwwwwwwwwwwwwwq.",
    ".qwyttttttrwyttttttrwyttttttrwq.",
    ".qwtrkkkkrewtrkkkkrewtrkkkkrewq.",
    ".qwtrroorrewtrroorrewtrroorrewq.",
    ".qwtrrMMrrewtrrMMrrewtrrMMrrewq.",
    ".qwtrruurrewtrruurrewtrruurrewq.",
    ".qweeeeeeeeweeeeeeeeweeeeeeeewq.",
    ".qwwwwwwwwwwwwwwwwwwwwwwwwwwwwq.",
    ".qwyyyyyyyyyyytwwyyyyyyyyyyytwq.",
    ".qwytwwwwwwwwrewwytwwwwwwwwrewq.",
    ".qwytwrrrrrrtrewwytwrrrrrrtrewq.",
    ".qwytwrrrrrrtrewwytwrrrrrrtrewq.",
    ".qwytwrrrrrrtMewwyMwrrrrrrtrewq.",
    ".qwytwrrrrrrtrewwytwrrrrrrtrewq.",
    ".qwyttttttttrrewwyttttttttrrewq.",
    ".qweeeeeeeeeeeewweeeeeeeeeeeewq.",
    ".qttttttttttttttttttttttttttttq.",
    ".qeeeeeeeeeeeeeeeeeeeeeeeeeeeeq.",
    "..qwq......................qwq..",
    "..qqq......................qqq..",
  ],
  leafjar: [
    "..uMMu..",
    ".ummmmu.",
    ".ZEZZYZ.",
    "ZEVWWVUY",
    "ZEWVUVUY",
    "ZEVUVUTY",
    "ZZUVUTUY",
    "ZZUTUTTY",
    ".YYYYYY.",
  ],
  crock: [
    "...99...",
    ".+99998.",
    ".777776.",
    "8+99988.",
    "9+KKpo87",
    "9+KBBo87",
    "9+KKpo87",
    "8+99887.",
    ".888776.",
  ],
  tin: [
    "LRRRRN",
    "LNNNNL",
    "BCCCBB",
    "BKpKBB",
    "BCCCBB",
    "LNNNLL",
  ],
  cigarbox: [
    "tttttttttt",
    "tKKCCCCKKe",
    "tKpBCCBpKe",
    "tKKKKKKKKe",
    "eeeeeeeeee",
    "yyyyyyyyyy",
    "tVUVUVUVUe",
    "tUCUCUCUCe",
    "tUTUTUTUTe",
    "reeeeeeeew",
  ],
  scales: [
    "......MM......",
    "MMMMMMMMMMMMMM",
    ".m....mu....m.",
    ".m....mu....m.",
    ".m....mu....m.",
    "MMMm..mu..mMMM",
    ".uuu..mu..uuu.",
    "......mu......",
    "......mu......",
    "....MMmmuu....",
    "...uuuuuuuu...",
  ],
  board: [
    "............NL",
    "...........NL.",
    "tyyyyyyyyyRL..",
    "tttWVUWVUNLtte",
    "ttVWUVTUtttttr",
    "reeeeeeeeeeeew",
  ],
  pipecup: [
    ".K..K.K.",
    ".k.Kk.k.",
    "Kk.k..kK",
    ".kk..kk.",
    "ttttttte",
    "tyyyyyre",
    "tyrrrrre",
    "trrrrree",
    ".eeeeee.",
  ],
  bale: [
    "....GwGHGHGHwS....",
    "..HGHeHGHGHGeGHS..",
    ".HGFGeGFGFGFeFGFS.",
    "HGFGFeFGFGFGeGFGFS",
    "GFGFGeGFGFGFeFGFGS",
    "HGFGFeFGFGFGeGFGFS",
    "eeeeeeeeeeeeeeeeee",
    "HGFGFeFGFGFGeGFGFS",
    "GFGFGeGFGFGFeFGFGS",
    "DFDFDeDFDFDFeFDFDS",
    "FDFDFeFDFDFDeDFDFS",
    ".FDFDeDFDFDFeFDFS.",
    "..SSSwSSSSSSwSSS..",
  ],
  // An apothecary's: a delft albarello, a show globe on its foot, a bell-metal mortar and pestle, a stand of phials.
  albarello: [
    "..kKKk..",
    ".=kKKk=.",
    ".=~~~~=.",
    ".KKKKkp.",
    "..K~=p..",
    "..K=~p..",
    ".KKKKkp.",
    ".=~~~~=.",
    ".KKKKkp.",
    "..pppp..",
  ],
  carboy: [
    ".....MM.....",
    ".....mu.....",
    "....YZZY....",
    "....YEZY....",
    "...YZZZZY...",
    "..YZZZZZZY..",
    ".YEZZZZZZZY.",
    "YEQQQQQQQQAY",
    "YE*QQQQQQQAY",
    "YQ*QQQQQQAAY",
    "YQQQQQQQAAAY",
    ".YQQQQQAAAY.",
    "..YAAAAAAY..",
    "...YYYYYY...",
    "...uMMMMu...",
    "..uuuuuuuu..",
  ],
  mortar: [
    "......5...",
    ".....54...",
    "....54....",
    "MMMMMMMMMm",
    "Mmuuuuuumu",
    ".Mmmmmmmu.",
    "..Mmmmmu..",
    ".uMMMMmuu.",
    ".uuuuuuuu.",
  ],
  phials: [
    ".r.......",
    ".Z..r....",
    "ZEZ.Z..r.",
    "ZAZZEZ.Z.",
    "ZAZZBZZEZ",
    "ZQZZCZZXZ",
    "ZQZZCZZWZ",
    ".Y..Y..Y.",
  ],
};

/** Ramp and step for each letter; the renderer resolves the ramp names. */
export const LETTERS: Record<string, [string, number]> = {
  q: ["wood", 0], w: ["wood", 1], e: ["wood", 2], r: ["wood", 3], t: ["wood", 4], y: ["wood", 5],
  a: ["acc", 0], s: ["acc", 1], d: ["acc", 2], f: ["acc", 3], g: ["acc", 4], h: ["acc", 5],
  z: ["acc2", 0], x: ["acc2", 1], c: ["acc2", 2], v: ["acc2", 3], b: ["acc2", 4], n: ["acc2", 5],
  J: ["linen", 1], j: ["linen", 2], k: ["linen", 4], l: ["linen", 5],
  i: ["band", 2], I: ["band", 4], m: ["brass", 3], M: ["brass", 5],
  0: ["stone", 0], 1: ["stone", 1], 2: ["stone", 2], 3: ["stone", 3], 4: ["stone", 4], 5: ["stone", 5],
  6: ["clay", 1], 7: ["clay", 2], 8: ["clay", 3], 9: ["clay", 4], "+": ["clay", 5],
  S: ["straw", 1], D: ["straw", 2], F: ["straw", 3], G: ["straw", 4], H: ["straw", 5],
  // Book spines and a pale page edge.
  P: ["acc3", 4], O: ["acc3", 2], K: ["paper", 5], o: ["paper", 2], p: ["paper", 3],
  // Iron, cured leaf, glass, label red and dark brass.
  L: ["iron", 1], N: ["iron", 3], R: ["iron", 5], u: ["brass", 1],
  T: ["tob", 1], U: ["tob", 2], V: ["tob", 3], W: ["tob", 4], X: ["tob", 5],
  Y: ["glass", 2], Z: ["glass", 4], E: ["glass", 5], B: ["red", 2], C: ["red", 4],
  A: ["liq", 2], Q: ["liq", 4], "*": ["liq", 5], "=": ["delft", 2], "~": ["delft", 4],
};
/** Ramps that keep their own colour whatever the culture's palette. */
export const FIXED: Record<string, number[]> = {
  tob: [0x2a160a, 0x3a2010, 0x5a3416, 0x7a4a22, 0x9a6430, 0xb88448],
  glass: [0x2a3a40, 0x4a6a70, 0x6a8a90, 0x80a0a6, 0x9ab8bc, 0xe0f0f0],
  red: [0x3a0c08, 0x5a1410, 0x8a2018, 0xa02c20, 0xb83a2a, 0xd86a50],
  liq: [0x0a2a18, 0x1a4a2a, 0x2a7a48, 0x389050, 0x44a860, 0x9ae0a0],
  delft: [0x0c1838, 0x18285a, 0x24448a, 0x2e58a6, 0x3a6ac0, 0x8aa8e0],
};

/** A grid with some of its letters exchanged: the same tin in another label. */
export const recolor = (rows: string[], map: Record<string, string>) => rows.map((row) => row.replace(/./g, (c) => map[c] ?? c));
/** Grids laid onto one another at [x, y], later over earlier: a group drawn from its parts. */
export function compose(w: number, h: number, parts: [string[], number, number][]) {
  const out = Array.from({ length: h }, () => Array<string>(w).fill("."));
  for (const [rows, x, y] of parts)
    rows.forEach((row, j) => [...row].forEach((c, i) => { if (c !== "." && out[y + j]?.[x + i]) out[y + j][x + i] = c; }));
  return out.map((row) => row.join(""));
}
/** A grid with a one-pixel line of `ch` drawn round it, so a pale piece keeps its shape against a pale floor. */
export function outlined(rows: string[], ch: string) {
  const g = ["", ...rows, ""].map((row) => "." + row.padEnd(rows[0].length, ".") + ".");
  return g.map((row, j) => [...row].map((c, i) => (c === "." && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => (g[j + dy]?.[i + dx] ?? ".") !== ".") ? ch : c)).join(""));
}

const span = (l: string, mid: string, r: string, n: number) => l + mid.repeat(n) + r;
const door = (wd: number, knob: number, tall = 8) => [
  span("y", "t", "e", wd - 2),
  span("y", "r", "e", wd - 2),
  span("yr", "w", "re", wd - 4),
  ...Array.from({ length: tall }, (_, j) => {
    const row = span("yrw", "r", "tre", wd - 6);
    return j === (tall >> 1) - 1 || j === tall >> 1 ? row.slice(0, knob) + "M" + row.slice(knob + 1) : row;
  }),
  span("yrw", "t", "ree", wd - 6),
  span("y", "r", "e", wd - 2),
  span("y", "e", "", wd - 1),
];
/** Cupboard doors for the base of a `cabinet`: a pair for a unit two tiles wide, one for a narrow unit. */
export const cupboard = (w: number) => (w >= 32 ? door(14, 11).map((a, j) => a + door(14, 2)[j]) : door(w - 4, w - 7));
/** A wall unit: a cornice, open bays of the given heights with a board under
 * each, a ledge, a base and feet. Goods stand in a bay on row 4 + its height,
 * plus two rows for each board above it. */
export function cabinet(w: number, bays: number[], base: string[], back = "q") {
  const n = w - 4;
  return [
    span(".q", "q", "q.", n), span("qy", "y", "yq", n), span("qt", "t", "rq", n), span(".q", "w", "q.", n),
    ...bays.flatMap((h, k) => [...(k ? [span(".q", "y", "q.", n), span(".q", "e", "q.", n)] : []), ...Array<string>(h).fill(span(".qt", back, "eq.", n - 2))]),
    span("qy", "y", "yq", n), span("qt", "t", "tq", n), span(".q", "w", "q.", n),
    ...base.map((row) => ".q" + row + "q."),
    span(".q", "t", "q.", n), span(".q", "e", "q.", n), span("..qq", ".", "qq..", n - 4),
  ];
}

// What a household keeps on its dresser and sets on its table.
Object.assign(SPRITES, {
  dresser: cabinet(32, [12, 12], cupboard(32)),
  dresser1: cabinet(16, [12, 12], cupboard(16)),
  wardrobe: cabinet(32, [], door(14, 11, 30).map((a, j) => a + door(14, 2, 30)[j])),
  wardrobe1: cabinet(16, [], door(12, 9, 30)),
  plate: [
    "..KKKK..",
    ".KffffK.",
    "KfKKKKfp",
    "KfKKKKfp",
    "KfKKKKfp",
    "KfKKKKfp",
    ".pffffp.",
    "..pppp..",
  ],
  jug: [
    ".+99...",
    "..9877.",
    "..98.7.",
    ".+99877",
    "+999876",
    "+998876",
    "+998876",
    ".99876.",
    "..876..",
    ".98876.",
  ],
  mug: [
    "RRRRN.",
    "RNNNLN",
    "RNNNLN",
    "RNNNLN",
    "RNNNL.",
    "NLLLL.",
  ],
  bowl: [
    "tyyyyyyr",
    ".trrrre.",
    "..weew..",
  ],
  loaf: [
    "..GHHHG..",
    ".GHDHDHF.",
    "GHHHDHHFD",
    "FGGGDGGFD",
    ".DFFFFFD.",
  ],
  // Worshippers' statues as at Tell Asmar: gypsum, bitumen hair and beard, wide inlaid eyes, hands clasped at the chest, a fleece skirt.
  "votive-man": [
    "..LLL..",
    ".LLLLL.",
    ".LkkkL.",
    ".lLkLl.",
    ".LkkkL.",
    ".LLLLL.",
    ".LLLLL.",
    "..LLL..",
    "kkkkkkk",
    "klJJJjk",
    ".kJlJj.",
    ".kkkkj.",
    ".jjjjj.",
    ".lkjkj.",
    ".kjkjJ.",
    ".lkjkj.",
    ".kjkjJ.",
    "..k.j..",
  ],
  "votive-woman": [
    "..LLL..",
    ".LLLLL.",
    "LLkkkLL",
    "LlLkLlL",
    "LLkkkLL",
    ".LkkkL.",
    "..kkj..",
    ".kkkkj.",
    "klJJJjk",
    ".kJlJj.",
    ".lkkkj.",
    ".lkkjj.",
    ".lkkjj.",
    ".kkkjJ.",
    ".kjkjJ.",
    "..k.j..",
  ],
  // A seated lion guarding a door, front on, in fired clay; stone by swapping the clay letters.
  "guardian-lion": [
    "...6777776...",
    "..678888876..",
    ".67889998876.",
    ".6789+++9876.",
    "6789+L9L+9876",
    "6789+++++9876",
    ".6789+7+9876.",
    ".67789L98776.",
    "..677999776..",
    "...6799976...",
    "...679+976...",
    "..6789+9876..",
    "..6798+8976..",
    "..6798+8976..",
    "..6798+8976..",
    ".66798.89766.",
    ".99999999999.",
    ".88888888888.",
    ".66666666666.",
  ],
  // Gods' emblems in bronze, for the tops of standards.
  "emblem-crescent": [
    "M.......u",
    "Mm.....mu",
    ".Mm...mu.",
    ".MMm.mmu.",
    "..MMmmu..",
    "...muu...",
  ],
  "emblem-star": [
    "....M....",
    ".M..M..m.",
    "..M.M.m..",
    "...MMm...",
    "MMMMMmmmu",
    "...mmu...",
    "..m.u.u..",
    ".m..u..u.",
    "....u....",
  ],
  "emblem-sun": [
    "..MMMmu..",
    ".MM.M.mu.",
    "MM..M..mu",
    "M.M.M.m.u",
    "MMMMMmmmu",
    "m.m.m.u.u",
    "mm..m..uu",
    ".mm.u.uu.",
    "..muuuu..",
  ],
  "emblem-spade": [
    "....M....",
    "...MMm...",
    "...MMm...",
    "..MMMmm..",
    "..MMmmu..",
    ".MMMmmuu.",
    "...mmu...",
  ],
  "emblem-stylus": [
    "..MMmmu..",
    "..MMmmu..",
    "...Mmu...",
    "...Mmu...",
    "...Mmu...",
    "....m....",
  ],
  "emblem-crown": [
    "....M....",
    "...MMm...",
    "M.MMMmu.u",
    "MMMMmmmuu",
    "M.MMmmu.u",
    "MMMMmmmuu",
    ".MMMmmuu.",
  ],
  "emblem-goatfish": [
    "M.M......",
    "MMMM.....",
    ".MMMMm...",
    "..MMmmmu.",
    "...mmmuuu",
    "......u.u",
  ],
  "emblem-anzu": [
    "....M....",
    "...MMm...",
    "MMM.M.mmu",
    "MMMMMmmmu",
    ".MMMMmmu.",
    "..M.m.u..",
    "..M...u..",
  ],
  "emblem-disc": [
    "....M....",
    "...MMm...",
    "MMMMMmmmu",
    ".MMM.mmu.",
    "...Mmu...",
    "..M.m.u..",
  ],
  "emblem-falcon": [
    "...MM....",
    "..MMMu...",
    "..MLMmu..",
    "...MMmu..",
    "..MMMmmu.",
    ".MMMmmmu.",
    "..MMmmu..",
    "...m.u...",
  ],
  "emblem-ram": [
    "MM.....uu",
    "M.M...u.u",
    ".MMMmmuu.",
    "..MmLmu..",
    "..MmmMu..",
    "...mmu...",
    "...mu....",
  ],
  "emblem-djed": [
    "MMMMmmmuu",
    "..MMmmu..",
    "MMMMmmmuu",
    "..MMmmu..",
    "MMMMmmmuu",
    "..MMmmu..",
    "..MMmmu..",
    "..MMmmu..",
  ],
  // Statues that stand in a god's house, one per tradition.
  "votive-saint": [
    ".MMMMM.",
    "M.qqq.M",
    "M.kkk.M",
    ".M.k.M.",
    "..~~~..",
    ".~=l=~.",
    ".~=l=~.",
    ".~===~.",
    ".~=B=~.",
    ".~=C=~.",
    ".~=B=~.",
    ".~===~.",
    "..=B=..",
    "..BBB..",
    ".44444.",
    ".22222.",
  ],
  "votive-arhat": [
    "..kkk..",
    ".kJkJk.",
    "..kkk..",
    ".CCkCC.",
    "CCCkCCB",
    "CCkkkCB",
    "CCCCCCB",
    "CCCCCBB",
    "BCCCCCB",
    "BBBBBBB",
    ".rrrrr.",
    ".wwwww.",
  ],
  "votive-egypt": [
    "..LLL..",
    ".LL3LL.",
    ".L353L.",
    "..333..",
    ".44444.",
    "4344434",
    "4323424",
    "4343434",
    "4322434",
    "3333333",
    "2222222",
  ],
  "votive-kii": [
    ".r.r.r.",
    ".rrrrr.",
    ".ttttt.",
    "rtqtqtr",
    ".ttttt.",
    "rqqqqqr",
    "rqlllqr",
    ".rqqqr.",
    "..rtr..",
    ".rtttr.",
    "rtrtrtr",
    "r.rtr.r",
    "..rtr..",
    "..rtr..",
    ".rr.rr.",
    ".r...r.",
    "rr...rr",
    ".eeeee.",
  ],
  "votive-carved": [
    "..www..",
    ".wweww.",
    ".wrerw.",
    ".wqeqw.",
    "..www..",
    ".BCBCB.",
    ".wweww.",
    "wwrerww",
    "ww.e.ww",
    ".wrerw.",
    ".weeew.",
    "..w.w..",
    "..w.w..",
    ".ww.ww.",
    ".rrrrr.",
  ],
  "votive-gold": [
    "..M....",
    "..Mm...",
    "..Mm...",
    "..MmMMm",
    "..MmmmM",
    "..mmmmm",
    "..m.m.m",
    "..u.u.u",
    ".44444.",
  ],
  "votive-terracotta": [
    ".8+8.",
    ".989.",
    "..9..",
    ".999.",
    "98+89",
    ".989.",
    ".989.",
    ".888.",
    ".888.",
    "..8..",
    "66666",
  ],
  "votive-icon": [
    "uuuuuuu",
    "uMMMMMu",
    "uMkkkMu",
    "uMkJkMu",
    "uCCkCCu",
    "uCCCCCu",
    "uBCCCBu",
    "uuuuuuu",
    ".rtttr.",
    "..rtr..",
    "..rtr..",
    "..rtr..",
    "..rtr..",
    ".rrrrr.",
  ],
  // A Hindu door guardian with his club, in dark stone.
  "guardian-dvarapala": [
    "....M....",
    "...MMM...",
    "...MmM...",
    "..34443..",
    "..43234..",
    "...444...",
    "..M444M..",
    ".3444443.",
    "34.444.30",
    "34.444.30",
    "3.43334.0",
    "..44434.0",
    "..4.4.4.0",
    "..44444.1",
    "..43.34.1",
    "..43.34..",
    "..43.34..",
    ".344.443.",
    ".1111111.",
    ".0000000.",
  ],
  "emblem-bull": [
    "M......u.",
    ".MM..mu..",
    "..MMMmu..",
    ".MMMMmmuu",
    ".M.M.m.u.",
  ],
  candlestick: [
    "..l..",
    "..l..",
    "..k..",
    "..k..",
    "..k..",
    ".MMM.",
    "..m..",
    "..m..",
    "..m..",
    ".mMm.",
    "MMmuu",
  ],
  candlestand: [
    "....l....",
    "...kl....",
    "...kk....",
    "..NRRRN..",
    "...NNL...",
    ...Array<string>(13).fill("....NL..."),
    "...NNLL..",
    "..NN.NLL.",
    ".NN..N.LL",
    "LL...L..L",
  ],
});
// A bed seen from its foot, the head to the wall: headboard, pillows on the sheet, a patchwork quilt, the footboard.
// Three tiles long, so whoever lies in it fits; a single is two tiles wide, a double three.
const pillow = [".llllllllll.", "llllllllllll", "lllllllllllk", "lkllllllllkk", "kkkkkkkkkkkj", ".jjjjjjjjjj."];
const bedstead = (w: number, pillows: number[]) => compose(w, 52, [
  [[
    // Turned posts with a knob, an arched head between them with one carved line.
    span(".y.", ".", ".y.", w - 6), span("ytr...", "q", "...ytr", w - 12), span("ytr.q", "y", "q.ytr", w - 10), span("qtrqy", "t", "rqqre", w - 10),
    span("qtryt", "r", "reqre", w - 10), span("qtrytr", "w", "rreqre", w - 12), span("qtryt", "r", "reqre", w - 10), span("qtree", "e", "eeqre", w - 10),
    ...Array<string>(7).fill(span(".qt", "k", "eq.", w - 6)),
    span(".qt", "l", "eq.", w - 6), span(".qt", "j", "eq.", w - 6),
    // Patchwork in two colours: each square lit along its top, the quilt darker down its right side and at the foot.
    ...Array.from({ length: 30 }, (_, j) => ".qt" + Array.from({ length: w - 6 }, (_, i) => {
      const a = (Math.floor(i / 6) + Math.floor(j / 6)) % 2 === 0, dim = i >= w - 9 || j >= 27;
      return dim ? (a ? "d" : "x") : j % 6 === 0 ? (a ? "g" : "b") : a ? "f" : "v";
    }).join("") + "eq."),
    span(".y.", "y", ".y.", w - 6), span("ytr", "t", "ytr", w - 6), span("qtr", "r", "qre", w - 6), span("qre", "e", "qre", w - 6), span(".q.", ".", ".q.", w - 6),
  ], 0, 0],
  ...pillows.map((x): [string[], number, number] => [pillow, x, 8]),
]);
SPRITES["bed-double"] = bedstead(48, [8, 28]);
SPRITES["bed-single"] = bedstead(32, [10]);
// A cupboard stood end-on against a side wall: its top going back two tiles, the end panel below, the doors a strip down the room side.
const endOn = (tall: number) => [
  span("q", "q", "q", 14),
  ...Array.from({ length: 20 }, (_, j) => span("qy", j % 7 === 6 ? "r" : "t", "ewq", 11)),
  span("q", "e", "q", 14),
  span("qy", "t", "wq", 12),
  ...Array.from({ length: tall }, (_, j) => (j === 0 || j === tall - 1 ? span("qt", "w", "wq", 12) : "qtw" + "r".repeat(9) + (j === tall >> 1 ? "M" : "t") + "ewq")),
  span("q", "e", "q", 14),
  "qq" + ".".repeat(12) + "qq",
];
const mirror = (rows: string[]) => rows.map((row) => [...row].reverse().join(""));
SPRITES["press-w"] = endOn(30);
SPRITES["press-e"] = mirror(endOn(30));
SPRITES["cupboard-w"] = endOn(16);
SPRITES["cupboard-e"] = mirror(endOn(16));
// An electric standard lamp: a fringed shade on a turned post.
SPRITES.floorlamp = [
  "...kkkkk...",
  "..kllllkj..",
  ".kllllllkj.",
  "klllllllkjj",
  "jjjjjjjjjjj",
  ".j.j.j.j.j.",
  ...Array<string>(13).fill(".....m....."),
  "....mMm....",
  "..uMMMMmu..",
  "..uuuuuuu..",
];
// A floor lamp of the later twentieth century: a drum shade on a thin steel stem.
SPRITES["floorlamp-modern"] = [
  "..jkkkkkj..",
  ".klllllllk.",
  ".kllllllkj.",
  ".kllllllkj.",
  ".kllllllkj.",
  ".kllllllkj.",
  ".jkkkkkkjj.",
  "..jjjjjjj..",
  ...Array<string>(13).fill(".....N....."),
  "....LNL....",
  "..LNRRRNL..",
  "...LLLLL...",
];
// Compact modern square-armed seat on tapered wooden legs (3x1 sofa / 1x1 club armchair), proportioned to seated figures.
const modernSeat = (w: number, cushions: number, h: number, armW: number) => Array.from({ length: h }, (_, j) => Array.from({ length: w }, (_, i) => {
  const arm = i < armW || i >= w - armW, edge = i === 0 || i === w - 1;
  const innerW = w - armW * 2, cw = innerW / cushions, lx = i - armW, ci = lx % cw;
  const seam = !arm && (ci < 0.8 || ci >= cw - 0.8);
  const legTop = h - 3, plinth = h - 4, skirt = h - 6, seatBot = h - 8, seatTop = h - 16, armTop = h - 22;
  // Tapered wooden legs under the dark plinth.
  if (j >= legTop) {
    const legL = i >= 2 && i <= 4 - (j - legTop === 2 ? 1 : 0);
    const legR = i >= w - 5 + (j - legTop === 2 ? 1 : 0) && i <= w - 3;
    if (!legL && !legR) return ".";
    return j === legTop ? "q" : (i === 2 || i === w - 5 + (j - legTop === 2 ? 1 : 0)) ? "t" : "w";
  }
  if (j === plinth) return i === 0 || i === w - 1 ? "." : "q";
  // Rounded top edge of the tall plush backrest.
  if (j === 0) return arm || lx < 2 || lx >= innerW - 2 || seam ? "." : "#";
  if (j === 1) return arm ? "." : lx === 0 || lx === innerW - 1 ? "#" : seam ? "a" : "h";
  if (arm) {
    if (j < armTop) return ".";
    if (j === armTop) return edge || i === armW - 1 || i === w - armW ? "." : "#";
    if (j === armTop + 1) return edge ? "#" : i === armW - 1 || i === w - armW ? "s" : "h";
    if (edge) return "#";
    if (j === plinth - 1) return "a";
    if (j >= skirt) return j === skirt ? "d" : "s";
    if (i === armW - 1 || i === w - armW) return "d";
    if (i === 1 || i === w - armW + 1) return j === armTop + 2 ? "h" : "g";
    return j === armTop + 2 ? "g" : j > seatBot ? "d" : "f";
  }
  // Upper plush back cushions with soft lighting and subtle button tufts.
  if (j < seatTop) {
    // Contrasting accent throw pillow tucked into the left corner.
    const pilW = Math.min(8, Math.floor(innerW * 0.42)), pilTop = seatTop - 7;
    if (lx >= 1 && lx < 1 + pilW && j >= pilTop && j < seatTop) {
      const px = lx - 1, py = j - pilTop, pe = px === 0 || px === pilW - 1 || py === 0 || py === 6;
      if ((px === 0 || px === pilW - 1) && (py === 0 || py === 6)) return "d";
      return pe ? "x" : py === 1 || px === 1 ? "n" : (px + py) % 3 === 0 ? "b" : "v";
    }
    if (seam) return j === 2 ? "s" : "d";
    const midC = Math.abs(ci - cw / 2) < 0.9 && j === Math.floor(seatTop * 0.55);
    if (midC) return "s";
    return j === 2 ? "h" : j === 3 || ci < 2 ? "g" : j >= seatTop - 2 ? "d" : "f";
  }
  // Deep seat cushions: bright front-top bevel, shadowed crease against the backrest.
  if (j <= seatBot) {
    if (seam) return "s";
    if (j === seatTop) return "d";
    if (j === seatTop + 1) return "g";
    if (j === seatBot - 1) return "h";
    if (j === seatBot) return "d";
    return ci < 2 ? "g" : "f";
  }
  // Front upholstered apron and welt seam.
  if (j === seatBot + 1) return "a";
  if (j < skirt) return "d";
  return j === skirt ? "s" : "a";
}).join(""));

// Full-scale modern 3-seater plush sofa (4x2 tiles = 64x38px): sculpted cushions, twin throw pillows, draped blanket, walnut legs.
const largeModernSofa = () => {
  const w = 64, h = 38, armW = 8, innerW = w - armW * 2, cw = innerW / 3;
  return Array.from({ length: h }, (_, j) => Array.from({ length: w }, (_, i) => {
    const arm = i < armW || i >= w - armW, edge = i === 0 || i === w - 1;
    const lx = i - armW, ci = lx % cw;
    const seam = !arm && (ci < 0.9 || ci >= cw - 0.9);
    // Four solid tapered walnut legs beneath a recessed plinth.
    if (j >= 35) {
      const k = j - 35;
      const inLeg = (i >= 4 && i <= 7 - (k === 2 ? 1 : 0)) || (i >= w - 8 + (k === 2 ? 1 : 0) && i <= w - 5);
      if (!inLeg) return ".";
      return k === 0 ? "q" : (i === 4 || i === w - 8 + (k === 2 ? 1 : 0)) ? "t" : i === 5 || i === w - 7 + (k === 2 ? 1 : 0) ? "r" : "w";
    }
    if (j === 34) return i < 2 || i >= w - 2 ? "." : i === 2 || i === w - 3 ? "q" : "w";
    if (j === 33) return i < 1 || i >= w - 1 ? "." : "#";
    // Rounded sculpted crest of the three back cushions.
    if (j === 0) return arm || lx < 2 || lx >= innerW - 2 || seam ? "." : "#";
    if (j === 1) return arm ? "." : lx === 0 || lx === innerW - 1 ? "#" : seam ? "a" : "h";
    if (arm) {
      // Draped woven knit throw blanket over the right armrest (cols 55..62, rows 10..27).
      if (i >= w - armW && i <= w - 2 && j >= 10 && j <= 27) {
        const bx = i - (w - armW), by = j - 10;
        if (j === 27) return bx % 2 === 0 ? "l" : "k";
        if (j === 10) return bx === 0 || bx === 6 ? "x" : "n";
        if (bx === 0 || bx === 6) return "z";
        if (by === 4 || by === 12) return "l";
        if (by === 5 || by === 13) return "k";
        return by === 1 || bx === 1 ? "n" : (bx + by) % 2 === 0 ? "b" : "v";
      }
      if (j < 9) return ".";
      if (j === 9) return edge || i === armW - 1 || i === w - armW ? "." : "#";
      if (j === 10) return edge ? "#" : i === armW - 1 || i === w - armW ? "s" : "h";
      if (edge) return "#";
      if (j === 32) return "a";
      if (j >= 29) return j === 29 ? "d" : "s";
      if (i === armW - 1 || i === w - armW) return "d";
      if (i === 1 || i === w - armW + 1) return j === 11 ? "h" : "g";
      return j === 11 || j === 12 ? "g" : j >= 25 ? "d" : "f";
    }
    // Tall plush back cushions (rows 2..16) with accent pillows at left & right corners.
    if (j < 17) {
      // Left corner accent pillow (acc2 woven cushion).
      if (lx >= 1 && lx <= 10 && j >= 8 && j <= 16) {
        const px = lx - 1, py = j - 8;
        if ((px === 0 || px === 9) && (py === 0 || py === 8)) return "d";
        if (px === 0 || px === 9 || py === 0 || py === 8) return "x";
        return py === 1 || px === 1 ? "n" : (px + py) % 4 === 0 ? "b" : "v";
      }
      // Right corner cream linen diamond-stitched pillow.
      if (lx >= innerW - 10 && lx <= innerW - 2 && j >= 9 && j <= 16) {
        const px = lx - (innerW - 10), py = j - 9;
        if ((px === 0 || px === 8) && (py === 0 || py === 7)) return "d";
        if (px === 0 || px === 8 || py === 0 || py === 7) return "j";
        return py === 1 || px === 1 ? "l" : Math.abs(px - 4) + Math.abs(py - 3.5) <= 2 ? "l" : "k";
      }
      if (seam) return j === 2 ? "s" : "d";
      const tuft = Math.abs(ci - cw / 2) < 1.0 && j === 9;
      if (tuft) return "s";
      const halo = Math.abs(ci - cw / 2) < 1.8 && j === 8;
      if (halo) return "g";
      return j === 2 ? "h" : j <= 4 || ci < 2.2 ? "g" : j >= 15 ? "d" : "f";
    }
    // Deep three-cushion plush seat deck (rows 17..28).
    if (j <= 28) {
      if (seam) return j === 17 || j === 28 ? "a" : "s";
      if (j === 17) return "s";
      if (j === 18) return "d";
      if (j === 19) return "g";
      if (j === 26) return "h";
      if (j === 27) return "g";
      if (j === 28) return "d";
      return ci < 2.2 ? "g" : "f";
    }
    // Front upholstered base and piping (rows 29..32).
    if (j === 29) return "a";
    if (j === 30) return "d";
    if (j === 31) return "s";
    return "a";
  }).join(""));
};
SPRITES["sofa-modern"] = modernSeat(48, 2, 28, 6);
SPRITES["sofa-large"] = largeModernSofa();
SPRITES["armchair-modern"] = modernSeat(24, 1, 30, 5);
SPRITES["plate-pewter"] = recolor(SPRITES.plate, { K: "R", f: "N", p: "L" });
// Outlined in dark wood, so they keep their shape on a table top of the same brown.
// A modern kitchen's shelf and table: a mug, a tin, a cereal box, a jar, a bottle, a bowl of fruit.
Object.assign(SPRITES, {
  mugm: ["nnnn.", "bvvcx", "bvvcx", "bvvc.", "cccc."],
  can: ["RRRR", "BCCB", "KKKo", "BCCB", "BCCB", "NLLL"],
  cereal: ["hhhhg", "hggfd", "hKKfd", "hKofd", "hggfd", "hggfd", "hggfd", "ddddd"],
  jarm: ["BCCB", "ZEZY", "AQQA", "AQQA", "AQQA", "ZZZY"],
  bottlem: [".Z.", ".Z.", "ZEZ", "A*Q", "AQQ", "AQQ", "AQQ", "ZZY"],
  fruitbowl: ["..BC.GH..", ".BCCBGGH.", "lllkkkkkj", ".lkkkkkj.", "..kkkkj..", "..jjjjj.."],
});
for (const name of ["plate", "plate-pewter", "jug", "mug", "bowl", "loaf", "candlestick", "mugm", "can", "cereal", "jarm", "bottlem", "fruitbowl"]) SPRITES[name] = outlined(SPRITES[name], "q");

// A fireplace of dressed stone under a timber mantel: coursed blocks each lit along its top and left, the jambs
// standing a step proud of the breast, an arched mouth ringed with voussoirs and a keystone, a slab at its foot.
SPRITES.fireplace = [
  span(".q", "y", "q.", 32), span("qy", "t", "rq", 32), span("qt", "r", "eq", 32), span(".q", "e", "q.", 32),
  ...Array.from({ length: 40 }, (_, j) => ".." + Array.from({ length: 32 }, (_, i) => {
    if (i === 0 || i === 31 || j === 39) return "0";
    // The mouth: 18 wide from row 16, its head an arch four rows high.
    const dx = Math.abs(i - 15.5), inMouth = j >= 16 && j < 38 && dx < 9 && !(j < 20 && dx > 9 - (20 - j) * 1.4);
    if (inMouth) return "L";
    const ring = j >= 14 && j < 38 && dx < 11 && !(j < 18 && dx > 11 - (18 - j) * 1.5);
    if (ring) return j < 17 && dx < 1.5 ? "5" : (Math.floor(j / 3) + Math.floor(i / 3)) % 2 ? "4" : "5";
    if (j >= 38) return i % 8 === 0 ? "1" : j === 38 ? "4" : "2";
    const course = Math.floor(j / 5), row = j % 5, col = (i + (course % 2) * 4) % 8, proud = i < 7 || i > 24;
    if (row === 4 || col === 0) return proud ? "2" : "1";
    if (row === 0 || col === 1) return proud ? "5" : "4";
    return proud ? "4" : (course * 3 + Math.floor((i + (course % 2) * 4) / 8)) % 4 === 0 ? "2" : "3";
  }).join("") + ".."),
];
// A writing desk: a top with rounded corners and a little grain, two drawers under it, square legs.
SPRITES.writingdesk = [
  span("..", "q", "..", 26), span(".q", "y", "q.", 26),
  ...Array.from({ length: 9 }, (_, j) => "qy" + Array.from({ length: 26 }, (_, i) => ((j === 3 && i > 3 && i < 10) || (j === 6 && i > 15 && i < 23) ? "r" : "t")).join("") + "rq"),
  span("qt", "r", "eq", 26), span(".q", "w", "q.", 26),
  ".qt" + "yttttttttttetyttttttttte".slice(0, 24) + "eq.",
  ".qt" + "trrrrMMrrrretrrrrMMrrrre".slice(0, 24) + "eq.",
  ".qt" + "teeeeeeeeeeeteeeeeeeeeee".slice(0, 24) + "eq.",
  span(".q", "w", "q.", 26),
  ...Array<string>(8).fill(span(".qtq", ".", "qeq.", 22)),
  span(".qqq", ".", "qqq.", 22),
];
// Open shelves on two posts, the wall showing between the boards.
const rack = (w: number) => [
  ...Array.from({ length: 42 }, (_, j) => (j % 14 === 12 ? span("qy", "y", "yq", w - 4) : j % 14 === 13 ? span("qe", "e", "eq", w - 4) : span("qt", ".", "eq", w - 4))),
  ...Array<string>(4).fill(span("qt", ".", "eq", w - 4)),
];
SPRITES.rack = rack(32);
SPRITES.rack1 = rack(16);
// Split logs stacked end-on, the rings showing.
const log = [".qqq.", "qtttq", "qtytq", "qrrrq", ".qqq."];
SPRITES.logs = compose(15, 13, [[log, 0, 8], [log, 5, 8], [log, 10, 8], [log, 3, 4], [log, 8, 4], [log, 5, 0]]);
// A besom leant on the wall: a hazel handle, the twigs bound with a red tie.
SPRITES.besom = [
  ...Array<string>(18).fill("..tr..."),
  ".qBCq..",
  ".GHGF..",
  ".GHGFD.",
  "GHGFGD.",
  "GHGFGFD",
  "GHFGFGD",
  "DGFDGFD",
  ".D.D.D.",
];
