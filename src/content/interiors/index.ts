import { australia } from "./australia";
import { eastAsia } from "./east-asia";
import { europe } from "./europe";
import { mediterranean } from "./mediterranean";
import { modern } from "./modern";
import { northAfrica } from "./north-africa";
import { baths, gaming, gatherings, moreTaverns, taverns } from "./public";
import { worship } from "./worship";
import { assemblies, civic } from "./civic";
import { factoryFor } from "./factories";
import { officeFor } from "./offices";
import { theatres } from "./theatres";
import { overlookHotel } from "./overlook";
import { prehistoric } from "./prehistoric";
import { southAsia } from "./south-asia";
import { tents } from "./tents";
import { forms } from "./forms";
import { africa } from "./africa";
import { americas } from "./americas";
import { southeastAsia } from "./southeast-asia";
import type { InteriorProfile } from "./types";

export const interiorGroups: { label: string; profiles: InteriorProfile[] }[] = [
  { label: "Neolithic and prehistoric", profiles: prehistoric },
  { label: "Mediterranean", profiles: mediterranean },
  { label: "North Africa", profiles: northAfrica },
  { label: "Europe", profiles: europe },
  { label: "South Asia", profiles: southAsia },
  { label: "East Asia", profiles: eastAsia },
  { label: "Australia", profiles: australia },
  { label: "Africa", profiles: africa },
  { label: "The Americas", profiles: americas },
  { label: "Southeast Asia", profiles: southeastAsia },
  { label: "Tents and portable dwellings", profiles: tents },
  { label: "Huts and shelters, by their building", profiles: forms },
  { label: "Twentieth century", profiles: modern },
];
/** Buildings people go to rather than live in, by what they are for. */
export const publicInteriorGroups: { label: string; profiles: InteriorProfile[] }[] = [
  { label: "Drink and talk", profiles: [...taverns, ...moreTaverns] },
  { label: "Gaming", profiles: gaming },
  { label: "Gathering", profiles: gatherings },
  { label: "Baths", profiles: baths },
  { label: "Worship", profiles: worship },
  { label: "Civic and schools", profiles: civic },
  { label: "Assembly houses", profiles: assemblies },
  { label: "Theatres", profiles: theatres },
  { label: "Hotels", profiles: [overlookHotel] },
  { label: "Offices and stores", profiles: [["Offices", 1880], ["Offices", 1930], ["Offices", 1990], ["Bank", 1900], ["Department store", 1910]].map(([name, year]) => officeFor(name as string, year as number)!) },
  { label: "Works", profiles: ["Turbine hall", "Oil refinery", "Town gasworks", "Cement works", "Weaving shed", "Spinning room", "Machine shop", "Foundry", "Printing works"].map((name) => factoryFor(name, 1950, 0)) },
];
export const interiorProfiles = [...interiorGroups, ...publicInteriorGroups].flatMap((g) => g.profiles);
export const interiorProfile = (id: string) => interiorProfiles.find((p) => p.id === id);
export { resolveRoom, type RoomChoice } from "./resolve";
export type { InteriorProfile } from "./types";
