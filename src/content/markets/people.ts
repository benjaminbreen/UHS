import type { SewerPerson } from "../sewers/types";

const ANY = { years: [-600, 2100] as [number, number] };
const alone: readonly [number, number, number] = [0.7, 0.25, 0.05];
const pair: readonly [number, number, number] = [0.35, 0.45, 0.2];
const group: readonly [number, number, number] = [0.2, 0.4, 0.4];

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

const sells = (verb: string, item: string, price: number, text: string) => ({
  verb,
  wants: "coin" as const,
  price,
  gives: { [item]: 1 },
  time: 60,
  text,
});

export const marketPeople: readonly SewerPerson[] = [
  // Islamic Grand Bazaar & Caravanserai (qaysariyya / khan)
  mk("bz-spice", "Spice merchant", "merchant", "Weighing saffron and pepper", "work", [
    "Good saffron from Qaen, crushed green cardamom, and black pepper off the Gulf boats. Smell it before you price it.",
    "Every weight on my bench was stamped by the muhtasib this morning. Check the lead seal yourself.",
    "Prices jumped after the monsoon caravan came in late — stock up while the sacks are open.",
  ], {
    women: 0.1,
    ages: [24, 65],
    deal: sells("Buy a packet of spiced dates (1 coin)", "bazaar-dates", 1, "He scoops glossy dates dusted with sesame and cardamom into a folded paper."),
    note: "Spice and apothecary lanes sat near the central domed crossroads of major Persian, Ottoman and Arab bazaars.",
  }),
  mk("bz-silk", "Silk broker", "merchant", "Unrolling bolts of silk", "work", [
    "Raw silk from the Caspian shore, spun and dyed twice in madder and indigo. Feel the weight of the selvedge.",
    "The qaysariyya doors lock at sunset — only high-value cloth and gold stay inside the vaulted arcade.",
    "A merchant from Aleppo took six bales before noon. If you want brocade, look now.",
  ], { women: 0.15, ages: [26, 62], note: "The qaysariyya was the lockable masonry hall reserved for silk, brocade and precious textiles." }),
  mk("bz-carpet", "Carpet dealer", "weaver", "Laying out knotted rugs", "work", [
    "Wool spun by hand and knotted tight enough to turn rain. Step back toward the dome light to see the border.",
    "Take a seat and have a cup of tea first — nobody buys a carpet in a hurry.",
    "Two years on the loom in Kerman went into that medallion.",
  ], { women: 0.15, ages: [28, 68], note: "Carpet halls and caravanserais formed dedicated bays inside covered bazaars." }),
  mk("bz-copper", "Coppersmith", "smith", "Tinning a hammered ewer", "work", [
    "Listen to the ring — thick red copper, tinned fresh inside so it won't sour a stew.",
    "Everyone complains about the hammering until they need a tray for a wedding.",
    "Bring back any pan whose tin wears thin and I'll wipe it bright while you wait.",
  ], { women: 0.05, ages: [20, 60], note: "Coppersmiths occupied their own noisy vaulted lane set slightly apart from the silk and book trades." }),
  mk("bz-inspector", "Market inspector", "clerk", "Checking scales and prices", "lookout", [
    "My job is honest weights, clear lanes, and clean water in the fountain. Cheat a buyer by a dram and I break the beam.",
    "The bakers and spice sellers all answer to the standard weights on the weighhouse bench.",
    "Keep the caravan bales out of the main dome walk — people have to pass through.",
  ], { women: 0, ages: [32, 65], note: "The muhtasib supervised weights, measures, fair pricing and lane clearance across Islamic markets." }),
  mk("bz-coffee", "Coffeehouse keeper", "cook", "Brewing spiced coffee in hot sand", "work", [
    "Cardamom coffee from Mocha beans, or steeped mint tea if you prefer it sweet. Sit on the carpet and catch your breath.",
    "Half the silk deals in this bazaar are settled over my brazier before a single coin changes hands.",
    "The storyteller starts after midday prayer, right when the sun gets too fierce outside.",
  ], {
    women: 0.1,
    ages: [22, 60],
    deal: sells("Order spiced bazaar coffee (1 coin)", "bazaar-coffee", 1, "He pours dark, cardamom-scented coffee from a long-handled brass cezve into a tiny porcelain cup."),
    note: "Qahwakhaneh coffeehouses inside or adjoining major bazaars served as hubs for trade talk and storytelling.",
  }),
  mk("bz-caravan", "Caravan merchant", "caravaneer", "Unloading bound trade bales", "work", [
    "Thirty days over the passes with raw silk, pistachio sacks and turquoise. My mules know the fountain court better than I do.",
    "We stable the pack animals in the lower khan and sell the loads straight off the flagstones.",
    "North road is dry and clear, though the customs post took half a morning.",
  ], { party: pair, women: 0.05, ages: [20, 55], note: "Caravanserais (khans) opened directly off the covered bazaar lanes." }),
  mk("bz-butcher", "Bazaar butcher", "butcher", "Trimming spiced lamb cuts at the stall", "work", [
    "Fresh highland mutton and lean lamb cut clean on the oak block before the midday heat rises.",
    "Buy a skewer roasted over charcoal if you don't want to cook tonight — spiced with sumac and onion.",
    "The muhtasib checks our hooks and knives every morning at dawn.",
  ], { women: 0.05, ages: [22, 60], note: "Butchers and kebab cooks occupied well-ventilated edge lanes and portals of covered bazaars." }),
  mk("bz-shopper", "Bazaar shopper", "shopkeeper", "Browsing the vaulted lanes", "explore", [
    "You can walk half a mile under these domes without the sun touching your neck once.",
    "I came in for cinnamon and a tin tray, and now I'm pricing a rug I have no business buying.",
    "Meet by the chaharsu fountain if we get separated — every lane leads back to the water.",
  ], { party: pair, women: 0.5, ages: [18, 68], quiet: true, weight: 3, note: "Townspeople and visiting buyers filled covered bazaars from morning to dusk." }),

  // Roman Classical Macellum
  mk("mc-fish", "Fishmonger", "market-seller", "Arranging mullet and oysters on marble", "work", [
    "Red mullet hauled off the coast at dawn, kept cold on wet reeds. Buy before noon or only salt fish is left.",
    "Keep clear of the fountain basin — the aedile fines anyone who scales fish in the tholos water.",
    "Best garum in the portico is two stalls east, sealed in small clay flasks.",
  ], { women: 0.2, ages: [22, 60], note: "Fresh fish and shellfish were the defining luxury trade of the Roman macellum, often cleaned near the central tholos." }),
  mk("mc-butcher", "Macellum butcher", "butcher", "Jointing pork and lamb on a marble slab", "work", [
    "Young pork, Lucanian spiced sausages, and prime lamb shoulder — hung cool under the north marble colonnade.",
    "Half the dinner couches on the Palatine send their stewards straight to this block before noon.",
    "Clean marble and running fountain water keep the meat sweet even in July.",
  ], { women: 0.05, ages: [22, 58], note: "Butchers (lanii) and fishmongers formed the historical core of the Roman macellum." }),
  mk("mc-oil", "Oil and wine merchant", "merchant", "Tapping an olive oil amphora", "work", [
    "First-press Sabina olive oil and sweet Campanian wine — taste a spoon before I seal the jar.",
    "Every amphora carries the estate stamp on its handle so you know it wasn't cut with cheap pressings.",
    "Bring your own jug and I'll measure straight from the dolium.",
  ], {
    women: 0.2,
    ages: [25, 62],
    deal: sells("Buy honeyed figs and bread (1 coin)", "roman-figs", 1, "He wraps warm sesame flatbread and sticky dried figs in a broad fig leaf."),
    note: "Macellum tabernae specialized in oil, wine, garum, meat and delicacies rather than bulk grain.",
  }),
  mk("mc-cloth", "Cloth and dye merchant", "weaver", "Folding dyed woollens", "work", [
    "Fine combed wool dipped in madder and saffron, and one narrow bolt of genuine sea-purple for a senator's stripe.",
    "Step out toward the peristyle light — the portico shadow makes every dye look darker than it is.",
    "Alexandrian linen came up the river yesterday, cool as water in summer.",
  ], { women: 0.35, ages: [22, 58], note: "Fine textiles, glassware and aromatics occupied dry tabernae around the macellum court." }),
  mk("mc-aedile", "Market clerk", "clerk", "Checking bronze standard weights", "lookout", [
    "The aedile's bronze weights sit right on the marble bench. Anyone caught using shaved lead pays triple.",
    "Good order keeps the price of fish down and keeps brawls out of the colonnade.",
    "All tabernae close at dusk when the night watch bolts the street gates.",
  ], { women: 0, ages: [30, 62], note: "Aediles and their clerks policed weights, measures and food freshness inside Roman macella." }),
  mk("mc-shopper", "Roman shopper", "shopkeeper", "Shopping for tonight's dinner", "explore", [
    "My household has six guests for dinner, which means fresh mullet, olives, honey cakes, and no excuses.",
    "The marble colonnade stays ten degrees cooler than the street outside.",
    "Have you seen the price of pepper lately? Still cheaper than last winter, at least.",
  ], { party: pair, women: 0.5, ages: [18, 65], quiet: true, weight: 3, note: "Householders, cooks and stewards shopped daily in the macellum." }),

  // Medieval Timber & Flemish Guild Market Hall
  mk("gh-draper", "Wool draper", "weaver", "Measuring broadcloth by the ell", "work", [
    "Fulled broadcloth, woven thick and sheared smooth. Hold it to the lancet light — not a thin spot in the bolt.",
    "Every bolt carries the guild's lead seal before it crosses this counter.",
    "The Flemish buyers took half our best wool yesterday, so buy while the bench is full.",
  ], { women: 0.25, ages: [24, 62], note: "Drapers' and cloth halls occupied prominent bays inside medieval European covered markets." }),
  mk("gh-spicer", "Spicer and apothecary", "merchant", "Grinding ginger and cloves", "work", [
    "Pepper, cinnamon, saffron, wax candles and sugar loaves — weighed to the pennyweight on brass pans.",
    "A pinch of ginger warms a winter ale better than a whole log on the hearth.",
    "We also sell spiced hippocras by the cup if the wind off the square bit through your cloak.",
  ], {
    women: 0.25,
    ages: [26, 65],
    deal: sells("Buy a spiced honey cake (1 coin)", "guild-cake", 1, "She passes across a warm ginger-and-honey market cake wrapped in linen paper."),
    note: "Spicers, grocers and bakers traded dry high-value goods under the covered shambles roof.",
  }),
  mk("gh-butcher", "Shambles butcher", "butcher", "Cleaving mutton and hanging links under the eaves", "work", [
    "Prime pasture mutton, salt beef and fresh pork links — cut fair on the oak block before the bell rings noon.",
    "Every beast comes past the town bailiff's inspection; no spoiled meat crosses this shambles bench.",
    "Take a marrow bone for the broth pot while the morning cuts are still out.",
  ], { women: 0.1, ages: [20, 58], note: "Covered shambles housed town butchers under timber roofs with stone drainage." }),
  mk("gh-weighmaster", "Town weighmaster", "clerk", "Tallying wool sacks at the weigh-beam", "lookout", [
    "All wholesale wool, wax and tallow comes across the town beam first — one farthing toll to the bailiff.",
    "No forestalling before the market bell rings at sunrise, or the warden takes the whole cartload.",
    "The iron weights are checked against the guild chest every Michaelmas.",
  ], { women: 0, ages: [32, 65], note: "Medieval market halls housed the civic weigh-beam and guild toll clerks." }),
  mk("gh-shopper", "Townsfolk shopper", "shopkeeper", "Comparing loaves and cheeses", "explore", [
    "At least under the shambles roof your basket stays dry when the rain blows sideways.",
    "The baker at the north end gives an extra roll to make up the weight — every housewife knows it.",
    "Mind the step by the fish vault; the flags are slick with meltwater.",
  ], { party: pair, women: 0.55, ages: [18, 68], quiet: true, weight: 3, note: "Townspeople and country villagers crowded medieval market halls on market days." }),

  // East Asian Covered Arcade
  mk("ea-tea", "Tea master", "cook", "Whisking green tea over charcoal", "work", [
    "First-flush leaf from the hills, steamed bright green and sealed in stoneware jars. Let me pour you a warm cup.",
    "Never let the kettle hit a rolling boil or you scorch the sweetness right out of the leaf.",
    "Silk brokers and print buyers stop here all afternoon to settle their accounts over tea.",
  ], {
    women: 0.4,
    ages: [24, 68],
    deal: sells("Order steeped green tea and sweet cake (1 coin)", "arcade-tea", 1, "They slide a celadon cup of fragrant green tea and a sweet red-bean confection across the lacquered counter."),
    note: "Tea houses and tea merchants anchored East Asian merchant arcades and market streets.",
  }),
  mk("ea-silk", "Silk and brocade draper", "weaver", "Displaying dyed brocade bolts", "work", [
    "Indigo-dyed cotton for everyday work, and woven silk damask for festival sleeves. Look at the stencil work.",
    "Our clerks bring out bolts from the fireproof storehouse on request — just name the pattern.",
    "Fixed cash prices on the wooden tags, no haggling needed.",
  ], { women: 0.3, ages: [22, 62], note: "Large covered silk and drapery arcades pioneered fixed cash pricing and browsable galleries in early modern East Asia." }),
  mk("ea-books", "Bookseller and print dealer", "clerk", "Arranging woodblock sheets", "work", [
    "Travel guides, poetry collections, almanacs, and fresh color woodblock prints still smelling of pine-soot ink.",
    "If you don't want to buy the whole set, rent a novel for ten days and bring it back clean.",
    "Fine inksticks and bamboo brushes on the shelf behind the screen.",
  ], { women: 0.2, ages: [24, 65], note: "Bookbinders, woodblock print shops and stationers clustered in urban East Asian arcades." }),
  mk("ea-shopper", "Arcade shopper", "shopkeeper", "Strolling beneath the lanterns", "explore", [
    "The split noren curtains keep the glare out while letting the breeze run straight through the gallery.",
    "Step through to the inner courtyard — there's a cool water basin and shade under the maples.",
    "I only meant to pick up rice paper, and now my sleeves are full of sweets.",
  ], { party: pair, women: 0.5, ages: [18, 66], quiet: true, weight: 3, note: "Townspeople treated covered merchant arcades as both shopping streets and social promenades." }),

  // South Asian Chowk Bazaar
  mk("sa-spice", "Chowk spice merchant", "merchant", "Piling turmeric and cardamom pyramids", "work", [
    "Malabar black pepper, green cardamom, Kashmiri saffron and long pepper — every sack opened fresh this morning.",
    "Smell the cloves — oil still beads when you press a fingernail into them.",
    "Need indigo cake or lac dye? The textile lane is right through the west arch.",
  ], { women: 0.15, ages: [24, 65], note: "Chowk bazaars organized spice, perfume, textile and metal trades around a central sandstone crossroads." }),
  mk("sa-muslin", "Muslin and brocade weaver", "weaver", "Holding gossamer cloth to the light", "work", [
    "Fine woven muslin light as morning mist, and gold-thread brocade from the looms of Benares.",
    "Cool in the hottest month of the year — that is why every court from Delhi to London asks for it.",
    "Step out of the glare and compare the indigo prints on the table.",
  ], { women: 0.25, ages: [22, 62], note: "Cotton muslin, chintz and silk brocade were the centerpiece of South Asian urban bazaars." }),
  mk("sa-chai", "Sherbet and sweetmeat seller", "cook", "Stirring rose sherbet and frying sweets", "work", [
    "Rose, lime and sugar sherbet, cooled in wet clay pots — a fresh cup for a copper!",
    "Take a warm jalebi or cardamom laddu while it's still crisp from the pan.",
    "Everyone from the silver moneychangers to the cart pullers meets at my kettle.",
  ], {
    women: 0.2,
    ages: [20, 60],
    deal: sells("Buy sherbet and sweets (1 coin)", "chowk-chai", 1, "He ladles cold rose sherbet into a fresh terracotta cup and adds a saffron sweet."),
    note: "Sweetmeat sellers (halwai) and sherbet stalls stood in every chowk. Tea came only under British rule, and spiced milk tea was a 20th-century street drink.",
  }),
  mk("sa-sarraf", "Sarraf moneychanger", "money-changer", "Assaying silver rupees", "lookout", [
    "Silver rupees, copper dams, or bills of exchange drawn on Surat — I test every coin on the touchstone.",
    "A merchant can travel light with a written hundi note instead of hauling bags of silver on the road.",
    "Check your parcel on the brass scales before you pay.",
  ], { women: 0.05, ages: [28, 66], note: "Sarrafs (moneychangers and bankers) sat in prominent vaulted bays of Mughal and South Asian bazaars." }),
  mk("sa-caravan", "Caravan trader", "caravaneer", "Checking pack-oxen bales in the shade court", "work", [
    "Indigo cakes from Bayana and black pepper up from the coast — forty days on the road and every bale still dry.",
    "We unload in the shaded court behind the chowk and settle accounts with the sarraf before sundown.",
    "The road guards keep the highway clear, though the river ferries take half an afternoon.",
  ], { party: pair, women: 0.05, ages: [22, 58], note: "Long-distance caravan traders used urban sarais adjoining South Asian chowk bazaars." }),
  mk("sa-shopper", "Chowk shopper", "shopkeeper", "Bargaining under the arches", "explore", [
    "The sandstone arches keep the midday heat at bay while the breeze cuts right through the chowk.",
    "Always price two stalls before you open your purse — and drink the chai they offer either way.",
    "The brassware lane shines like sunlight when the lamps come on.",
  ], { party: pair, women: 0.5, ages: [18, 68], quiet: true, weight: 3, note: "Urban households bought spices, cloth, vessels and sweets daily in the chowk." }),

  // Colonial Portales & Mercado
  mk("cp-cacao", "Cacao and chile merchant", "merchant", "Grinding cacao beans with cinnamon", "work", [
    "Roasted cacao from Soconusco, dried pasilla chiles, vanilla pods and fresh cinnamon sticks — weighed clean.",
    "Grind the cacao warm on the stone with sugar and a touch of spice, and beat it frothy with a wooden whisk.",
    "The mule train from the coast brought in fresh vanilla just before dawn.",
  ], {
    women: 0.45,
    ages: [22, 64],
    deal: sells("Buy frothy spiced hot chocolate (1 coin)", "portales-cacao", 1, "She ladles rich, cinnamon-spiced drinking chocolate crowned with warm foam into a glazed clay mug."),
    note: "Cacao, vanilla, chiles, cochineal and orchard produce anchored colonial Mexican and Iberian-American mercados.",
  }),
  mk("cp-potter", "Talavera potter", "potter", "Stacking blue-and-white glazed jars", "work", [
    "Tin-glazed earthenware painted in cobalt blue and ochre — sturdy enough for water, bright enough for a feast table.",
    "Tap the rim with your knuckle: a clean bell note means no hairline crack in the firing.",
    "Woven cotton rebozos and dyed wool blankets are two arches down.",
  ], { women: 0.35, ages: [22, 60], note: "Glazed pottery, woven textiles and basketry lined the arched portales around colonial plazas." }),
  mk("cp-butcher", "Mercado butcher", "butcher", "Slicing dried beef and spiced chorizo", "work", [
    "Chile-rubbed chorizo, thin-cut tasajo beef, and fresh pork ribs straight off the morning slaughter.",
    "Keep the meat under the cool plaster arches and it stays fresh till market close.",
    "Grab dried pasilla chiles at the next stall and you've dinner for ten.",
  ], { women: 0.15, ages: [22, 60], note: "Butchers and dried-meat vendors traded beneath the shaded stone portales of colonial mercados." }),
  mk("cp-shopper", "Plaza shopper", "shopkeeper", "Crossing the fountain patio", "explore", [
    "Nothing beats the shade under the stone portales when the afternoon sun hits the square.",
    "Follow the smell of roasted cacao and you'll find the chocolate bench straight away.",
    "The fountain patio is the best spot in town to sort your market basket.",
  ], { party: pair, women: 0.55, ages: [18, 68], quiet: true, weight: 3, note: "Townspeople and rancheros met daily under the arched plaza portales." }),

  // African Covered Market Court
  mk("af-indigo", "Indigo cloth dyer", "weaver", "Folding deep-blue glazed cotton", "work", [
    "Strip-woven cotton dipped twelve times in our deep indigo pits and beaten with mallets till it shines like metal.",
    "Fold a cloth like this in a chest and the dye stays true for a lifetime.",
    "Across the arcade they've fresh Saharan salt slabs and baskets of red kola nuts.",
  ], { women: 0.45, ages: [22, 65], note: "Indigo-dyed cottons from Kano and West African dye pits were prized across trans-Saharan and regional trade." }),
  mk("af-salt", "Salt and kola merchant", "merchant", "Splitting white Saharan salt bars", "work", [
    "Clean desert salt bars carried south by camel train, and crisp kola nuts packed damp in broad leaves.",
    "Up north they trade salt for gold dust by the exact grain; here you can buy a wedge for everyday cooking.",
    "Chew half a kola nut if you've a long walk ahead — clears the head better than anything.",
  ], {
    women: 0.4,
    ages: [24, 62],
    deal: sells("Buy roasted groundnuts and spiced cakes (1 coin)", "african-cakes", 1, "She hands you a woven leaf parcel of warm, peppered millet cakes and roasted groundnuts."),
    note: "Salt slabs, kola nuts, cloth, beads and brassware formed the core of major Sahelian and West African market courts.",
  }),
  mk("af-weigher", "Gold-dust weigher", "money-changer", "Balancing cast-brass weights", "lookout", [
    "Every cast-brass weight on this tray matches the town standard — not a seed's weight off.",
    "Disputes get settled right here in the court before anyone leaves the shade.",
    "The caravan elders meet in the brokerage court after midday.",
  ], { women: 0.2, ages: [30, 68], note: "Cast-brass weights and recognized market elders regulated trade and settled disputes." }),
  mk("af-caravan", "Caravan merchant", "caravaneer", "Untying corded Saharan salt and hide bales", "work", [
    "Six weeks across the erg from the salt pits, trading desert rock salt for dyed indigo cotton and kola nuts.",
    "Our pack camels rest outside the town wall while we broker the loads in the inner court.",
    "Every knot on these palm-cord bales holds straight from the northern oasis.",
  ], { party: pair, women: 0.05, ages: [22, 60], note: "Trans-Saharan and Sahelian caravan merchants anchored the trade courts of Kano, Timbuktu and Gao." }),
  mk("af-shopper", "Market shopper", "shopkeeper", "Trading beneath the thatch eaves", "explore", [
    "Thick thatch and mudbrick keep the arcade cool even when the harmattan blows hot outside.",
    "You hear five languages in ten paces between the cloth lane and the salt court.",
    "Come early if you want the finest carved calabashes.",
  ], { party: pair, women: 0.55, ages: [18, 65], quiet: true, weight: 3, note: "Women and men from town and surrounding villages filled covered Sahelian market courts." }),

  // Victorian Cast-Iron & Glass Hall (Les Halles / Covent Garden)
  mk("vh-flower", "Flower seller", "market-seller", "Tying bunches of tulips and violets", "work", [
    "Cut before dawn in the market gardens and carted in while the dew was still on them! Twopence a bunch for violets.",
    "Under this glass vault the blooms stay bright all day, even when London's pouring outside.",
    "The wholesale flower auction starts at five sharp — by eight, only the retail stalls are left.",
  ], { women: 0.75, ages: [16, 62], note: "Flower sellers and nursery growers filled the glazed arcades of Covent Garden and Les Halles." }),
  mk("vh-costermonger", "Fruit and produce seller", "costermonger", "Pyramiding orchard apples and pears", "work", [
    "Kentish apples, hothouse grapes, and early strawberries packed in punnets — best pick in the whole nave!",
    "Keep an eye on the porters hauling crates from the auction floor; they won't stop for a top hat.",
    "Fresh oysters and smoked kippers over in the cold marble wing.",
  ], { women: 0.35, ages: [20, 60], note: "Wholesale fruit, vegetable, meat and fish pavilions each had dedicated iron-and-glass bays." }),
  mk("vh-butcher", "Hall butcher", "butcher", "Trimming prime joints on a marble counter", "work", [
    "Prime Scotch beef, saddle of mutton and streaky bacon — kept cool under the iron pavilion all morning!",
    "Sharp steel, clean marble, and honest weight on the white-enamel dial — step up and pick your Sunday roast.",
    "The wholesale carcases roll in off the early goods train before five.",
  ], { women: 0.05, ages: [22, 60], note: "Victorian covered markets such as Smithfield and Les Halles dedicated entire cast-iron wings to meat and fish." }),
  mk("vh-auctioneer", "Wholesale auctioneer", "clerk", "Calling crate lots from the rostrum", "work", [
    "Three hundred crates of forced rhubarb and cut roses to clear before nine! Step up to the slate if you're bidding.",
    "A sharp eye on the sample crate saves a buyer twenty shillings before breakfast.",
    "Every lot gets chalked up in plain figures — no backroom whispering under my bell.",
  ], { women: 0.05, ages: [28, 64], note: "Wholesale auctions moved huge dawn deliveries of flowers, fish and orchard fruit through Victorian market halls." }),
  mk("vh-coffee", "Market coffee-stall keeper", "cook", "Steaming hot coffee and cocoa", "work", [
    "Scalding hot coffee, thick cocoa, and buttered rolls for the market porters and early buyers!",
    "Porters have been hauling baskets since four in the morning — this urn never cools down.",
    "Take a mug and warm your hands before heading back into the fish hall.",
  ], {
    women: 0.45,
    ages: [22, 62],
    deal: sells("Buy hot market coffee and roll (1 coin)", "victorian-coffee", 1, "She pours a steaming mug of dark coffee and hands over a fresh buttered morning roll."),
    note: "Early-morning coffee and cocoa stalls inside Victorian covered markets fed porters, stallholders and dawn shoppers.",
  }),
  mk("vh-shopper", "Market visitor", "shopkeeper", "Admiring the iron-and-glass nave", "explore", [
    "Look up at those iron arches — they say it's bright as a greenhouse even on a November morning.",
    "You can buy roses, fresh sole, Stilton cheese, and a hot coffee without stepping out into the rain once.",
    "The noise at six in the morning is thunderous, and by noon it's the pleasantest stroll in town.",
  ], { party: pair, women: 0.55, ages: [18, 70], quiet: true, weight: 3, note: "Urban households and visitors flocked to 19th-century iron-and-glass market halls." }),

  // Mid-Century Municipal Mercado & Modern Urban Food Hall
  mk("mh-baker", "Artisan baker", "baker", "Sliding crusty loaves onto shelves", "work", [
    "Country sourdough, seeded rye, and warm cardamom buns straight off the deck oven.",
    "Everything here is milled locally — grab a loaf before the lunch crowd clears the racks.",
    "The cheese counter right beside us cuts samples if you ask nicely.",
  ], {
    women: 0.5,
    ages: [22, 58],
    deal: sells("Buy a warm sourdough pastry (1 coin)", "market-pastry", 1, "They slip a flaky, still-warm market pastry into a brown paper bag."),
    note: "Municipal markets and modern covered food halls anchor their main concourse around bakeries, cheese and produce.",
  }),
  mk("mh-barista", "Specialty coffee roaster", "cook", "Pulling espresso shots at the bar", "work", [
    "Single-origin light roast on pour-over, or a flat white pulled straight off the brass espresso machine.",
    "We roast small batches in the back room every Tuesday — that's what makes the whole skylight hall smell like toasted hazelnuts.",
    "Take a seat out on the courtyard terrace if the sun's out.",
  ], {
    women: 0.5,
    ages: [20, 48],
    deal: sells("Order fresh market espresso (1 coin)", "market-espresso", 1, "The barista slides a velvety, fragrant cup of espresso across the timber bar."),
    note: "Coffee counters and roasteries serve as the social heart of mid-century mercados and contemporary food halls.",
  }),
  mk("mh-grocer", "Market greengrocer", "grocer", "Weighing heirloom tomatoes and herbs", "work", [
    "Heirloom tomatoes, fresh basil, blood oranges and honey from the rooftop hives — weigh what you want on the counter scale.",
    "Half the chefs in the neighborhood walk through here at seven in the morning.",
    "Try the street-food alley on the east wing if you're hungry now.",
  ], { women: 0.5, ages: [22, 62], note: "Fresh produce, flowers, cheese and prepared street-food counters coexist inside modern urban market halls." }),
  mk("mh-butcher", "Market butcher", "butcher", "Wrapping hand-cut steaks and cured sausages", "work", [
    "Dry-aged beef, fennel sausages and smoked ham sliced thin to order — right here behind the chilled glass.",
    "We source whole pasture-raised animals from farms forty miles out and break them down before the hall opens.",
    "Ask for soup bones if you're making stock this week — no sense wasting them.",
  ], { women: 0.25, ages: [22, 58], note: "Independent butchers and charcuterie counters anchor municipal mercados and contemporary food halls." }),
  mk("mh-shopper", "Food-hall regular", "shopkeeper", "Sampling the stalls", "explore", [
    "Best lunch spot in the city — you can get dumplings, sourdough, and fresh berries all under one roof.",
    "I come for the espresso bar and always walk out with half a bag of fruit and flowers.",
    "The skylight hall fills up fast around noon, so grab a table early.",
  ], { party: group, women: 0.5, ages: [18, 68], quiet: true, weight: 3, note: "Neighborhood residents, office workers and travelers gather throughout the day in urban market halls." }),
];
