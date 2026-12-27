import type { WorksiteProfile } from "./types";

export const HOSPITAL_ROLES = [
  "physician",
  "surgeon",
  "nurse",
  "pharmacist",
  "hospital-attendant",
  "hospital-orderly",
  "healer",
  "herbalist",
  "midwife",
] as const;

export const wardDuties = [
  { label: "Getting the ward supplies ready", minutes: 35, supplies: true },
  { label: "Taking water round the ward", minutes: 115, supplies: false },
  { label: "Changing the bedding", minutes: 150, supplies: false },
];

export const clinicalDuties = [
  { label: "Making ward rounds", minutes: 90, supplies: false },
  { label: "Examining a patient", minutes: 80, supplies: false },
  { label: "Reviewing the ward register", minutes: 50, supplies: true },
];

export const dispensaryDuties = [
  { label: "Compounding ward remedies", minutes: 90, supplies: true },
  { label: "Weighing out doses for the ward", minutes: 70, supplies: true },
  { label: "Delivering draughts to the beds", minutes: 60, supplies: false },
];

export const allHospitalDuties = [...wardDuties, ...clinicalDuties, ...dispensaryDuties];

export function hospitalDutyFor(role: string, hour: number, index: number) {
  const r = role.toLowerCase();
  const list = /pharmacist|apothecary|herbalist/.test(r)
    ? dispensaryDuties
    : /physician|doctor|surgeon|barber-surgeon|bone-setter|jarrah|healer|midwife/.test(r)
      ? clinicalDuties
      : wardDuties;
  return list[(index + hour) % list.length];
}

export const hospitalProfiles: readonly WorksiteProfile[] = [
  { id: "roman-xenodochium", ward: { plan: "hall", bedding: "bed", wall: "stone", floor: "flag" }, kind: "hospital", siting: "urban", label: "Charitable infirmary", urban: true, scope: { years: [350, 1150], bounds: [-10, 26, 48, 54] }, frame: "worksite-infirmary", outbuilding: { frame: "worksite-masonry-store", label: "Infirmary kitchen and herb store" }, capacity: 6, hires: HOSPITAL_ROLES, basis: "reconstructed", sources: ["https://www.english-heritage.org.uk/visit/places/wenlock-priory/"], note: "A late antique and Byzantine charitable xenodochium hall where physicians and attendants tend sick travellers and townspeople." },
  { id: "sri-lankan-infirmary", ward: { plan: "court", cells: 4, bedding: "bed", wall: "stone", floor: "flag" }, kind: "hospital", siting: "fringe", scope: { years: [900, 1300], bounds: [80.35, 7.8, 81.2, 8.7] }, label: "Monastic hospital", frame: "worksite-sri-lankan-infirmary", outbuilding: { frame: "worksite-masonry-store", label: "Medicine preparation and stores" }, capacity: 6, hires: HOSPITAL_ROLES, basis: "reconstructed", sources: ["https://www.archaeology.lk/wp-content/uploads/2013/09/intenational_conference_on_asian_art_culture_and_heritage_colombo_sri_lanka_2013_august_final.pdf"], note: "Rooms and treatment spaces around a court, after excavated medieval Sri Lankan monastic hospitals. The surviving foundations inform the arrangement; the roof and elevations are reconstructed." },
  { id: "modern-ward", ward: { plan: "passage", bedding: "bed", wall: "plaster", floor: "linoleum" }, kind: "hospital", siting: "urban", label: "Hospital ward", urban: true, scope: { years: [1945, 10001] }, frame: "worksite-modern-ward", outbuilding: { frame: "worksite-brick-store", label: "Hospital laundry and kitchen" }, capacity: 8, hires: HOSPITAL_ROLES, basis: "reconstructed", sources: ["https://www.florence-nightingale.co.uk/online-exhibition-healing-spaces/"], note: "A modest hospital ward block with a flat roof, large windows and separate services. This is an inferred example of international modern hospital architecture, not evidence that a particular hospital stood here." },
  { id: "european-infirmary", ward: { plan: "hall", bedding: "bed", wall: "plaster", floor: "flag" }, kind: "hospital", siting: "urban", label: "Charitable hospital", urban: true, scope: { years: [1150, 1860], bounds: [-11, 36, 30, 61] }, frame: "worksite-infirmary", outbuilding: { frame: "worksite-masonry-store", label: "Hospital kitchen and linen store" }, capacity: 6, hires: HOSPITAL_ROLES, basis: "reconstructed", sources: ["https://www.english-heritage.org.uk/visit/places/wenlock-priory/"], note: "A charitable infirmary hall with beds and a service building. Its form draws on medieval religious care, rather than assuming a modern clinical institution." },
  { id: "bimaristan", ward: { plan: "court", bedding: "bed", wall: "taqcheh", floor: "tile" }, kind: "hospital", siting: "urban", label: "Bimaristan (hospital)", urban: true, scope: { years: [1154, 1900], bounds: [-10, 20, 66, 42] }, frame: "worksite-bimaristan", outbuilding: { frame: "worksite-masonry-store", label: "Dispensary and hospital stores" }, capacity: 7, hires: HOSPITAL_ROLES, basis: "reconstructed", sources: ["https://islamicart.museumwnf.org/database_item.php?id=monument%3BISL%3Bsy%3BMon01%3B15%3Ben"], note: "Wards around an open courtyard, following the hospital architecture exemplified by the Nur al-Din bimaristan at Damascus (1154). Placement elsewhere in the region is an inference." },
  { id: "colonial-hospital", ward: { plan: "court", bedding: "bed", wall: "plaster", floor: "tile" }, kind: "hospital", siting: "urban", label: "Charitable hospital", urban: true, scope: { years: [1550, 1900], bounds: [-110, -40, -34, 30] }, frame: "worksite-colonial-hospital", outbuilding: { frame: "worksite-adobe-store", label: "Hospital kitchen and linen store" }, capacity: 6, hires: HOSPITAL_ROLES, basis: "reconstructed", sources: ["https://catalogonacionalmhi.inah.gob.mx/consulta_publica/detalle/12046"], note: "A hospital arranged around a patio with arcaded ranges, after colonial Mexican hospitals. The local building is inferred; it is not the Hospital de Jesús transplanted into every town." },
  { id: "edo-infirmary", ward: { plan: "hall", bedding: "mat", wall: "shoji", floor: "mat" }, kind: "hospital", siting: "urban", label: "Charitable infirmary", urban: true, scope: { years: [1723, 1868], bounds: [129, 30, 146, 46] }, frame: "worksite-japanese-infirmary", outbuilding: { frame: "worksite-eastasian-store", label: "Dispensary and linen store" }, capacity: 6, hires: HOSPITAL_ROLES, basis: "reconstructed", sources: ["https://koishikawa-bg.jp/en/"], note: "A timber infirmary compound with tiled roofs and sleeping mats, prompted by the Koishikawa Yōjōsho opened in Edo in 1723. The buildings are a reconstruction, not its surveyed plan." },
  { id: "east-asian-infirmary", ward: { plan: "court", bedding: "bed", wall: "plaster", floor: "tile" }, kind: "hospital", siting: "urban", label: "Charitable infirmary", urban: true, scope: { years: [1000, 1912], bounds: [100, 18, 130, 44] }, frame: "worksite-japanese-infirmary", outbuilding: { frame: "worksite-eastasian-store", label: "Herbal dispensary and linen store" }, capacity: 6, hires: HOSPITAL_ROLES, basis: "reconstructed", sources: ["https://koishikawa-bg.jp/en/"], note: "A Song-to-Qing charitable relief infirmary (anjifang or yangjiyuan) arranged round a courtyard with a herbal dispensary and patient rooms." },
  { id: "pavilion-hospital", ward: { plan: "passage", bedding: "bed", wall: "plaster", floor: "plank" }, kind: "hospital", siting: "urban", label: "Pavilion hospital", urban: true, scope: { years: [1860, 1945] }, frame: "worksite-pavilion-hospital", outbuilding: { frame: "worksite-brick-store", label: "Hospital laundry and kitchen" }, capacity: 8, hires: HOSPITAL_ROLES, basis: "reconstructed", sources: ["https://www.florence-nightingale.co.uk/online-exhibition-healing-spaces/"], note: "A ventilated ward pavilion and detached services, drawing on nineteenth-century hospital planning. No red-cross emblem is used as a universal hospital sign." },
];
