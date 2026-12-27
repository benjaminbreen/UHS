// Each place: a label, then lowercase ASCII aliases for matching free text.
const PLACES: Record<string, string[]> = {
  boston: ["Boston", "boston", "south boston", "southie", "dorchester", "charlestown", "east boston", "roxbury", "cambridge", "somerville", "brookline", "quincy", "massachusetts", "new england"],
  "new-england-mills": ["the New England mill towns", "new england", "massachusetts", "lowell", "lawrence", "fall river", "new bedford", "worcester", "holyoke", "manchester nh", "woonsocket", "providence", "rhode island", "lewiston", "biddeford", "maine", "new hampshire", "connecticut", "waterbury", "vermont"],
  "new-york": ["New York", "new york", "new york city", "nyc", "brooklyn", "manhattan", "the bronx", "bronx", "queens", "harlem", "staten island", "lower east side", "long island", "buffalo", "rochester"],
  philadelphia: ["Philadelphia", "philadelphia", "philly", "camden", "pennsylvania", "south philadelphia", "delaware", "wilmington de"],
  "new-jersey": ["New Jersey", "new jersey", "newark", "jersey city", "paterson", "passaic", "trenton", "hoboken", "bayonne", "perth amboy", "elizabeth nj", "camden"],
  pittsburgh: ["Pittsburgh", "pittsburgh", "allegheny", "homestead", "steel valley", "pennsylvania", "braddock", "johnstown"],
  baltimore: ["Baltimore", "baltimore", "maryland", "annapolis"],
  "washington-dc": ["Washington, DC", "washington dc", "washington d c", "dc", "district of columbia", "georgetown dc"],
  chicago: ["Chicago", "chicago", "cicero", "gary", "illinois", "south side", "bronzeville", "pilsen", "hyde park"],
  detroit: ["Detroit", "detroit", "dearborn", "hamtramck", "flint", "michigan", "pontiac"],
  cleveland: ["Cleveland", "cleveland", "ohio", "akron", "youngstown", "toledo"],
  milwaukee: ["Milwaukee", "milwaukee", "wisconsin", "racine", "kenosha"],
  minneapolis: ["Minneapolis", "minneapolis", "st paul", "saint paul", "twin cities", "minnesota", "duluth"],
  "midwest-farms": ["the Midwest farm country", "midwest", "iowa", "nebraska", "kansas", "south dakota", "north dakota", "minnesota", "wisconsin", "illinois", "indiana", "ohio", "michigan", "missouri", "grand rapids", "holland michigan", "prairie", "upper peninsula", "calumet", "marquette"],
  "st-louis": ["St. Louis", "st louis", "saint louis", "missouri", "kansas city", "belleville"],
  cincinnati: ["Cincinnati", "cincinnati", "ohio", "covington", "over the rhine", "dayton", "columbus"],
  "new-orleans": ["New Orleans", "new orleans", "nola", "louisiana", "storyville", "tremé", "treme", "algiers"],
  "louisiana-acadiana": ["Acadiana", "acadiana", "louisiana", "lafayette", "cajun", "cajun country", "bayou", "south louisiana", "lake charles", "st martinville", "new iberia", "opelousas", "houma", "thibodaux"],
  "mississippi-delta": ["the Mississippi Delta", "mississippi", "mississippi delta", "the delta", "delta", "greenville ms", "clarksdale", "memphis", "vicksburg", "cleveland ms", "tunica", "yazoo"],
  alabama: ["Alabama", "alabama", "birmingham", "mobile", "montgomery", "huntsville", "tuskegee", "black belt", "selma al", "deep south", "the south"],
  georgia: ["Georgia", "georgia", "atlanta", "savannah", "macon", "augusta", "athens ga", "columbus ga", "deep south", "the south", "sea islands"],
  "carolinas-lowcountry": ["the Carolina lowcountry", "carolina", "carolinas", "south carolina", "north carolina", "charleston", "lowcountry", "low country", "sea islands", "beaufort", "georgetown sc", "savannah", "hilton head", "st helena island", "wilmington nc", "columbia sc", "the south"],
  appalachia: ["Appalachia", "appalachia", "appalachian", "appalachians", "west virginia", "kentucky", "tennessee", "great smoky mountains", "smokies", "knoxville", "asheville", "blue ridge", "eastern kentucky", "north carolina", "ozarks", "backcountry", "the south"],
  virginia: ["Virginia", "virginia", "richmond", "norfolk va", "norfolk virginia", "shenandoah", "tidewater", "roanoke", "piedmont", "williamsburg", "jamestown", "the south"],
  texas: ["Texas", "texas", "houston", "dallas", "austin", "fort worth", "el paso", "waco", "east texas", "west texas", "panhandle", "lubbock", "amarillo"],
  "south-texas": ["South Texas", "south texas", "texas", "san antonio", "laredo", "brownsville", "rio grande valley", "rio grande", "corpus christi", "mcallen", "edinburg", "harlingen", "eagle pass", "victoria tx"],
  "new-mexico": ["New Mexico", "new mexico", "santa fe", "albuquerque", "taos", "rio arriba", "las vegas nm", "las cruces", "four corners", "gallup", "colorado", "southern colorado", "san luis valley"],
  arizona: ["Arizona", "arizona", "phoenix", "tucson", "flagstaff", "navajo nation", "navajo", "window rock", "chinle", "four corners", "yuma", "mesa az"],
  colorado: ["Colorado", "colorado", "denver", "pueblo", "trinidad", "four corners", "san luis valley", "colorado springs", "leadville"],
  utah: ["Utah", "utah", "salt lake city", "salt lake", "provo", "ogden", "four corners", "carbon county utah", "bingham canyon"],
  oklahoma: ["Oklahoma", "oklahoma", "oklahoma city", "tulsa", "indian territory", "okmulgee", "tahlequah", "muskogee", "dust bowl", "cherokee nation"],
  arkansas: ["Arkansas", "arkansas", "little rock", "fort smith", "fayetteville ar", "ozarks", "pine bluff", "jonesboro"],
  "los-angeles": ["Los Angeles", "los angeles", "hollywood", "long beach", "pasadena", "san pedro", "boyle heights", "watts", "compton", "orange county", "santa monica", "east la", "southern california", "san diego", "san fernando valley", "anaheim"],
  "san-francisco": ["San Francisco", "san francisco", "oakland", "berkeley", "east bay", "san leandro", "hayward", "bay area", "san jose", "north beach", "chinatown", "sausalito", "santa clara", "sacramento", "northern california", "alameda"],
  fresno: ["Fresno", "fresno", "clovis", "selma", "fowler", "sanger", "reedley", "kingsburg", "parlier", "kerman", "dinuba", "orange cove", "fresno county", "san joaquin valley", "central valley"],
  "central-valley": ["the Central Valley", "central valley", "san joaquin valley", "san joaquin", "bakersfield", "modesto", "stockton", "visalia", "tulare", "kern county", "merced", "madera", "kings county", "lodi", "turlock", "livingston", "yuba city", "marysville", "atwater", "gustine", "los banos", "manteca", "fresno", "clovis", "selma", "fowler", "sanger", "reedley", "kingsburg", "parlier", "dinuba", "delano", "lindsay", "porterville", "hanford", "sacramento valley"],
  "mountain-west": ["the Mountain West", "mountain west", "nevada", "idaho", "montana", "wyoming", "boise", "reno", "butte", "elko", "winnemucca", "cheyenne", "missoula", "anaconda", "rock springs"],
  seattle: ["Seattle", "seattle", "tacoma", "washington state", "puget sound", "everett", "bainbridge island", "yakima", "portland", "pacific northwest", "oregon", "alaska"],
  honolulu: ["Honolulu", "honolulu", "oahu", "waikiki", "pearl harbor", "hawaii"],
  "hawaii-plantations": ["the Hawaii plantations", "hawaii", "hawaiian islands", "maui", "kauai", "big island", "hilo", "plantation", "sugar plantation", "waipahu", "lahaina", "kohala", "kona"],
  miami: ["Miami", "miami", "florida", "little havana", "key west", "hialeah", "coral gables"],
  tampa: ["Tampa", "tampa", "ybor city", "ybor", "florida", "st petersburg fl"],
  "pennsylvania-coal": ["the Pennsylvania coal towns", "pennsylvania", "scranton", "wilkes barre", "hazleton", "pottsville", "anthracite", "coal region", "shenandoah pa", "mahanoy city", "shamokin", "carbondale", "nanticoke", "lackawanna"],
  "canada-maritimes": ["the Canadian Maritimes", "canada", "maritimes", "nova scotia", "new brunswick", "acadia", "acadian", "acadians", "prince edward island", "halifax", "cape breton", "grand pre", "newfoundland"],
  quebec: ["Quebec", "quebec", "canada", "canadian", "french canadian", "french canadians", "montreal", "quebec city", "trois rivieres", "saguenay", "ontario", "ottawa", "lac saint jean"],
  ireland: ["Ireland", "ireland", "irish", "county cork", "cork", "kerry", "limerick", "clare", "tipperary", "waterford", "mayo", "galway", "sligo", "roscommon", "leitrim", "donegal", "tyrone", "derry", "londonderry", "armagh", "fermanagh", "cavan", "monaghan", "wexford", "wicklow", "kilkenny", "carlow", "kildare", "offaly", "dublin", "munster", "leinster", "connacht", "connaught", "ulster", "northern ireland", "belfast", "skibbereen", "connemara", "gaelic", "eire"],
  england: ["England", "england", "english", "britain", "british", "great britain", "uk", "united kingdom", "lancashire", "yorkshire", "london", "manchester", "liverpool", "leeds", "sheffield", "birmingham england", "cornwall", "devon", "kent", "suffolk", "essex", "lincolnshire", "northumberland", "durham", "bradford", "east anglia", "midlands", "sussex"],
  scotland: ["Scotland", "scotland", "scottish", "scots", "scot", "glasgow", "edinburgh", "highlands", "lowlands", "dundee", "aberdeen", "paisley", "lanarkshire", "ayrshire", "inverness", "hebrides", "britain", "british", "great britain", "uk", "united kingdom", "northern ireland", "ulster"],
  wales: ["Wales", "wales", "welsh", "cardiff", "swansea", "rhondda", "merthyr tydfil", "snowdonia", "gwynedd", "newport wales", "anglesey", "britain", "british", "great britain", "uk", "united kingdom"],
  germany: ["Germany", "germany", "german", "germans", "berlin", "bavaria", "prussia", "saxony", "hesse", "hamburg", "baden", "wurttemberg", "rhineland", "westphalia", "hanover", "palatinate", "pomerania", "silesia", "mecklenburg", "schleswig holstein", "oldenburg", "bremen", "cologne", "munich", "frankfurt"],
  italy: ["Italy", "italy", "italian", "italians", "naples", "calabria", "campania", "basilicata", "piedmont", "liguria", "genoa", "tuscany", "florence", "rome", "lombardy", "milan", "turin", "apulia", "puglia", "abruzzo", "molise", "northern italy", "southern italy", "lucca", "veneto", "venice"],
  sicily: ["Sicily", "sicily", "sicilian", "sicilians", "palermo", "catania", "messina", "agrigento", "trapani", "syracuse sicily"],
  poland: ["Poland", "poland", "polish", "poles", "warsaw", "krakow", "cracow", "poznan", "lodz", "gdansk", "silesia", "galicia", "prussian poland", "congress poland", "lublin", "bialystok"],
  russia: ["Russia", "russia", "russian", "russians", "moscow", "st petersburg", "saint petersburg", "pale of settlement", "pale", "molokan", "molokans", "belarus", "minsk", "odessa", "russian empire", "soviet union", "ussr", "volga"],
  ukraine: ["Ukraine", "ukraine", "ukrainian", "ukrainians", "kiev", "kyiv", "lviv", "lemberg", "carpathians", "subcarpathia", "carpathian rus", "rusyn", "rusyns", "ruthenian", "lemko", "galicia", "transcarpathia", "austria hungary", "hungary", "slovakia", "pale of settlement", "pale", "kharkiv", "volhynia", "podolia"],
  lithuania: ["Lithuania", "lithuania", "lithuanian", "lithuanians", "vilnius", "vilna", "kaunas", "kovno", "samogitia", "klaipeda", "memel", "baltic", "pale of settlement", "pale"],
  sweden: ["Sweden", "sweden", "swedish", "swede", "swedes", "smaland", "stockholm", "goteborg", "gothenburg", "varmland", "ostergotland", "skane", "malmo", "uppsala", "scandinavia", "scandinavian"],
  norway: ["Norway", "norway", "norwegian", "norwegians", "bergen", "oslo", "christiania", "stavanger", "fjords", "hardanger", "sogn", "trondheim", "telemark", "valdres", "hallingdal", "scandinavia", "scandinavian"],
  greece: ["Greece", "greece", "greek", "greeks", "athens", "sparta", "crete", "peloponnese", "smyrna", "izmir", "asia minor", "thessaloniki", "salonika", "corinth", "patras", "ionian islands", "aegean", "chios", "lesbos", "cyprus"],
  armenia: ["Armenia", "armenia", "armenian", "armenians", "kharpert", "harput", "kharput", "elazig", "turkey", "ottoman empire", "ottoman", "anatolia", "van", "erzurum", "bitlis", "sivas", "marash", "aintab", "yerevan", "trebizond", "constantinople", "istanbul"],
  lebanon: ["Lebanon", "lebanon", "lebanese", "syria", "syrian", "syrians", "beirut", "mount lebanon", "damascus", "zahle", "tripoli lebanon", "aleppo", "levant", "palestine", "ottoman syria"],
  portugal: ["Portugal", "portugal", "portuguese", "lisbon", "porto", "madeira", "algarve", "coimbra", "braga", "alentejo", "cape verde"],
  azores: ["the Azores", "azores", "azorean", "azoreans", "sao miguel", "terceira", "faial", "pico", "ponta delgada", "horta", "angra", "flores", "graciosa", "sao jorge"],
  mexico: ["Mexico", "mexico", "mexican", "mexicans", "jalisco", "michoacan", "guanajuato", "zacatecas", "mexico city", "nuevo leon", "coahuila", "tamaulipas", "chihuahua", "sonora", "guadalajara", "monterrey", "durango", "sinaloa", "oaxaca", "puebla", "veracruz", "aguascalientes", "san luis potosi", "baja california", "tijuana"],
  "puerto-rico": ["Puerto Rico", "puerto rico", "puerto rican", "puerto ricans", "san juan", "ponce", "mayaguez", "borinquen", "caribbean", "spanish harlem", "el barrio"],
  cuba: ["Cuba", "cuba", "cuban", "cubans", "havana", "santiago de cuba", "matanzas", "camaguey", "caribbean"],
  philippines: ["the Philippines", "philippines", "filipino", "filipinos", "filipina", "manila", "ilocos", "ilocos norte", "ilocos sur", "la union", "luzon", "cebu", "pangasinan", "visayas", "ilocano", "ilocanos", "vigan", "laoag"],
  japan: ["Japan", "japan", "japanese", "tokyo", "hiroshima", "yamaguchi", "kumamoto", "fukuoka", "wakayama", "osaka", "kyoto", "nagasaki", "kagoshima", "okayama", "nippon", "issei", "nisei", "nikkei", "japantown", "little tokyo", "kobe", "yokohama"],
  okinawa: ["Okinawa", "okinawa", "okinawan", "okinawans", "naha", "ryukyu", "ryukyus", "uchinanchu", "uchinaa", "shuri", "nago"],
  china: ["China", "china", "chinese", "canton", "guangdong", "kwangtung", "taishan", "toisan", "zhongshan", "pearl river delta", "hong kong", "siyi", "sze yup", "guangzhou", "chinatown", "toishan", "kaiping", "xinhui", "fujian"],
  korea: ["Korea", "korea", "korean", "koreans", "seoul", "pyongyang", "busan", "incheon", "joseon", "picture bride", "picture brides", "koreatown"],
  punjab: ["Punjab", "punjab", "punjabi", "punjabis", "sikh", "sikhs", "india", "indian", "amritsar", "jalandhar", "lahore", "ludhiana", "hoshiarpur", "yuba city", "stockton", "imperial valley", "brawley", "el centro", "south asian", "pakistan"],
  "finland": ["Finland", "finland", "finnish", "finns", "ostrobothnia", "vaasa", "helsinki", "karelia"],
  "hungary": ["Hungary", "hungary", "hungarian", "hungarians", "magyar", "budapest", "miskolc"],
  "slovakia": ["Slovakia", "slovakia", "slovak", "slovaks", "bratislava", "kosice", "presov"],
  "croatia": ["Croatia", "croatia", "croatian", "croats", "slovenia", "slovenian", "dalmatia", "zagreb", "ljubljana", "istria", "yugoslavia"],
  "denmark": ["Denmark", "denmark", "danish", "danes", "jutland", "copenhagen", "scandinavia", "scandinavian"],
  "basque-country": ["the Basque country", "basque country", "basque", "basques", "navarre", "navarra", "bizkaia", "vizcaya", "gipuzkoa", "bilbao"],
  "iran": ["Iran", "iran", "persia", "urmia", "assyrian", "assyrians"],
  "jamaica": ["Jamaica", "jamaica", "jamaican", "jamaicans", "barbados", "barbadian", "west indies", "west indian", "caribbean"],
  "haiti": ["Haiti", "haiti", "haitian", "haitians", "port au prince", "caribbean"],
  "dominican-republic": ["the Dominican Republic", "dominican republic", "dominican", "dominicans", "santo domingo", "santiago de los caballeros", "la vega"],
  "el-salvador": ["El Salvador", "el salvador", "salvadoran", "salvadorans", "salvadorean", "san salvador"],
  "vietnam": ["Vietnam", "vietnam", "viet nam", "vietnamese", "saigon", "hanoi", "mekong delta"],
  "laos": ["Laos", "laos", "hmong", "xieng khouang"],
  "india": ["India", "india", "gujarat", "gujarati", "bombay", "mumbai", "ahmedabad"],
  netherlands: ["the Netherlands", "netherlands", "holland", "dutch", "amsterdam", "zeeland", "friesland", "groningen", "gelderland", "overijssel", "rotterdam", "utrecht", "drenthe", "limburg"],
  bohemia: ["Bohemia", "bohemia", "bohemian", "czech", "czechs", "czechoslovakia", "moravia", "moravian", "prague", "brno", "pilsen", "praha", "plzen", "ceske budejovice"],
};

const fold = (s: string) =>
  ` ${s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;

const ALIASES = Object.entries(PLACES).map(([key, [label, ...aliases]]) => ({
  key,
  aliases: [label, ...aliases].map((a) => fold(a).trim()),
}));

const CALIFORNIA = ["los-angeles", "san-francisco", "central-valley"];

export const placeLabel = (key: string): string => PLACES[key]?.[0] ?? key;

export function placeKeys(text: string): string[] {
  const t = fold(text);
  const found: [string, number][] = [];
  for (const { key, aliases } of ALIASES) {
    const hit = Math.max(0, ...aliases.filter((a) => t.includes(` ${a} `)).map((a) => a.length));
    if (hit) found.push([key, hit]);
  }
  const keys = found.sort((x, y) => y[1] - x[1]).map(([key]) => key);
  // A state alone means all its places; beside a town in it, it adds nothing.
  if (t.includes(" california ") && !CALIFORNIA.some((k) => keys.includes(k))) keys.push(...CALIFORNIA);
  return keys;
}
