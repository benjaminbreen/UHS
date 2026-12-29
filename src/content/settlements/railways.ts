import type { WorldSetting } from "../geography/types";
import { kmBetween } from "../geography/distance";

/** When the railway reached a town.
 *
 * `networks` gives each country its first public line and the year most of its
 * towns were on the network; `towns` gives the ones whose own date is known or
 * that the country's rule would get wrong. The trunk lines in
 * `geography/routes.ts` carry their own dates and are drawn whatever this says.
 *
 * Documented: the opening years, to a year or two. Inferred: where between a
 * country's two dates an unlisted town falls. */

/** Name, west, south, east, north, first line, general, and when it closed.
 * `never` is a country with no public railway. The first box holding a place
 * wins, so small ones come first. */
const networks = `
iceland -25,63,-13,67 never
faroes -8,61,-6,63 never
malta 14.1,35.7,14.7,36.2 1883 1883 1931
crete 23.4,34.8,26.4,35.7 never
cyprus 32.2,34.5,34.7,35.8 1905 1915 1951
canaries-madeira -18.5,27.5,-13.3,33.2 never
ireland -10.7,51.3,-5.4,55.5 1834 1860
britain -8,49.8,2,59 1830 1850
sardinia-corsica 8,38.8,9.9,43.1 1871 1895
sicily 12.3,36.6,15.7,38.35 1863 1890
italy 6.7,37.8,14,46.6 1839 1880
italy-south 14,37.8,18.6,43 1839 1885
iberia -10,35.9,3.4,42.9 1848 1890
albania 19.2,39.6,21,42.7 1947 1965
greece 19.5,36,27,41.2 1869 1905
balkans 14,41,30,48.3 1846 1890
scandinavia 4,54.5,20,71.2 1847 1890
finland 20,59.7,31.6,70 1862 1900
central-europe 5,45.7,24.5,55 1835 1865
france -5,42.3,8.3,51.2 1832 1865
russia 24,44,60,69 1837 1895
siberia 60,49,180,73 1891 1950

caucasus 37,38.4,51,44 1872 1905
turkey 26,35.9,44.8,42.2 1860 1935
syria-lebanon 35.1,33,42.4,37.3 1895 1915
palestine-jordan 34.2,29.1,39,33.3 1892 1915
iraq 38.8,29.9,48.6,37.4 1914 1940
iran 44,26.5,61.2,39.8 1927 1975
arabia 34.5,12,60,30 never
afghanistan 60.5,31.4,69.3,38.5 never
tarim 73.8,35.5,96.4,41 1979 2011
central-asia 50,35.1,80,50 1885 1935

nepal 80.05,27.5,88.2,30.5 never
bhutan 88.8,26.9,92.1,28.4 never
tibet 78.4,27.5,99,36.5 2006 2014
karakoram 71.5,34.9,78,37 never
himalaya 74.5,32.4,79.8,36 never
assam-hills 91.8,21.9,95.4,25.4 never
ceylon 79.5,5.8,82,9.9 1865 1905
burma 92.2,9.5,98.7,28.4 1877 1905
india 60.8,6,97.4,37 1853 1900

laos 100.1,17.8,105.6,22.5 2021 2021
laos-south 104.7,13.9,107.6,17.8 never
cambodia 102.3,10.4,107.6,14.6 1932 1935
guangxi 106.7,22.2,112,26 1939 1960
vietnam 102.1,8.5,109.5,23.4 1885 1936
siam 97.3,6.4,105.6,20.5 1893 1935
malaya 99.6,1.2,104.4,6.8 1885 1915
java 105,-8.9,114.6,-5.8 1867 1895
sumatra 95,-5.9,106,6 1876 1914
luzon 119.8,12.5,124.3,18.7 1892 1920 1990
east-indies 105,-11,155,12 never
yunnan-guizhou 97.5,21.2,109.6,29 1910 1970
sichuan 97.3,26,108.5,34 1952 1965
xinjiang 73.5,35.5,96.4,49.2 1962 2000
mongolia 87.8,41.6,119.9,52.1 1949 1960
gansu 92.8,32.6,107,42.8 1945 1960
taiwan 119.3,21.8,122.1,25.4 1891 1908
hainan 108.6,18.1,111.1,20.2 1942 2004
manchuria 119,38.7,135.1,53.6 1899 1915
korea 124.5,33.9,130,43 1899 1920
china 97,18,127,54 1888 1937
hokkaido 139.4,41.4,145.9,45.6 1880 1905
okinawa 122.9,24,131.4,28.9 1914 1914 1945
japan 128.5,30.9,142.1,41.6 1872 1905

morocco -13.2,27.6,-1.7,36 1911 1934
algeria -8.7,19,8.5,37.2 1862 1895
tunisia 7.5,30.2,11.7,37.4 1872 1905
libya 9.3,19.5,25,33.2 1912 1915 1965
egypt 25,22,35.8,31.8 1854 1890
sudan 21.8,9,38.6,22 1897 1930
eritrea 36.4,12.4,43.2,18 1888 1911
ethiopia 33,3.4,48,14.9 1901 1917
somalia 41,-1.7,51.5,12 never
senegal -17.6,13.7,-11.4,16.7 1885 1923
gambia-guinea-bissau -17,10.9,-13.6,13.7 never
mauritania -17,16.7,-4.8,27.3 never
guinea -15.1,7.2,-7.7,12.7 1904 1914
sierra-leone -13.3,6.9,-10.3,10 1899 1914 1974
liberia -11.5,4.3,-7.4,8.6 never
mali -12.2,11,-5.5,15.3 1904 1924
sahara -5.5,14.5,24,23.5 never
ivory-coast -8.6,4.3,-2.5,10.7 1904 1912
upper-volta -5.5,9.4,1.9,15.1 1934 1954
gold-coast -3.3,4.7,1.2,11.2 1901 1923
togo-dahomey -0.1,6.1,2.7,9.5 1905 1936
niger 0.2,11.7,15,17 never
nigeria 2.7,4.2,14.6,13.9 1898 1930
chad-ubangi 14,2.2,27.5,16 never
cameroon 8.5,1.7,14,7.5 1911 1930
gabon 8.7,-4,14.4,2.3 1978 1986
rwanda-burundi 28.8,-4.5,30.9,-1 never
congo 11.1,-13.4,30.8,3.7 1898 1930
angola 11.7,-18,24.1,-5.9 1888 1930
uganda 29.6,-1.5,35,4.2 1912 1931
kenya 34,-4.7,41.9,4 1899 1925
tanganyika 29.6,-11.7,40.4,-1 1896 1930
nyasaland 32.7,-17.1,35.9,-9.4 1908 1935
mozambique 32,-26.8,40.8,-10.5 1890 1930
rhodesia 22,-22.4,33.1,-8.2 1897 1915
south-west-africa 11.7,-29,20,-17 1897 1914
bechuanaland 20,-26.9,29.4,-17.8 1897 1897
south-africa 16.4,-34.9,32.9,-22.1 1860 1900
madagascar 43.2,-25.6,50.5,-12 1909 1936
mauritius 57.3,-20.6,57.8,-19.9 1864 1880 1964

tasmania 144.5,-43.7,148.5,-40.6 1871 1895
australia-north 122,-19,142,-10.6 never
australia 113,-39.2,153.7,-19 1854 1895
queensland 138,-29,153.7,-10.6 1865 1900
new-zealand 166.4,-47.3,178.6,-34.4 1863 1900
pacific 130,-50,180,30 never
pacific-east -180,-50,-125,25 never

greenland -73,59.7,-11,83.7 never
alaska -170,54.5,-141,71.5 never
newfoundland -59.5,46.6,-52.6,51.7 1884 1898 1988
canada-north -141,55.3,-60,72 never
canada-west -140,49,-95,55.3 1882 1910
canada -95,41.6,-52,55.3 1836 1885
usa-west -125,31.3,-97,49 1863 1890
usa -97,24.4,-66.9,49 1830 1870
mexico-north-west -117.2,22.8,-108,32.7 1882 1910
yucatan -92.5,17.8,-86.7,21.7 1881 1900
mexico -117.2,14.5,-86.7,32.7 1873 1900
belize -89.3,15.8,-87.7,18.5 never
guatemala -92.3,13.7,-88.2,17.9 1880 1908
el-salvador -90.2,13.1,-87.7,14.5 1882 1925 2002
honduras -89.4,12.9,-83.1,16.1 never
nicaragua -87.7,10.7,-83.1,15.1 1880 1905 1994
costa-rica -86,8,-82.5,11.3 1873 1910
panama -83.1,7.1,-77.1,9.7 1855 1855
cuba -85,19.7,-74.1,23.3 1837 1880
jamaica -78.4,17.6,-76.1,18.6 1845 1896 1992
haiti -74.5,18,-71.8,20.1 1878 1910 1950
dominican-republic -71.8,17.5,-68.3,20 1887 1910 1951
puerto-rico -67.3,17.8,-65.2,18.6 1891 1907 1953
barbados -59.7,13,-59.4,13.4 1881 1881 1937
trinidad -61.95,10,-60.8,10.9 1876 1914 1968
antilles -65.2,11.9,-59,18.8 never
colombia-east -73.4,-4.3,-66.8,7.5 never
colombia -79.1,0,-71,12.5 1871 1925
ecuador -81.1,-5,-75.2,1.5 1873 1915
venezuela -73.4,7.5,-59.8,12.3 1877 1895 1960
amazon -74,-13,-51.5,5.3 never
guyana -61.4,5.3,-56.5,8.6 1848 1900 1974
guianas -61.4,1.1,-51.5,6.1 never
peru -81.4,-18.4,-68.6,0 1851 1910
bolivia -69.7,-22.9,-57.4,-9.6 1889 1920
chile-south -76,-56,-71,-41.6 never
chile -75.7,-41.6,-68.5,-17.5 1851 1890
patagonia -73.6,-55.2,-62,-41.2 never
paraguay -62.7,-27.7,-54.2,-19.2 1861 1911
uruguay -58.5,-35,-53,-30 1869 1900
argentina -73.6,-41.2,-53.6,-21.7 1857 1890
brazil -57.7,-33.8,-34.7,5.3 1854 1900
`;

/** Name, longitude, latitude, the years it had a railway. */
const towns = `
Bombay 72.84,18.95 1853-
Poona 73.86,18.52 1858-
Nasik 73.79,20.00 1861-
Surat 72.83,21.17 1860-
Baroda 73.20,22.31 1861-
Ahmedabad 72.58,23.03 1863-
Rajkot 70.80,22.30 1893-
Bhuj 69.67,23.25 1908-
Nagpur 79.09,21.15 1867-
Sholapur 75.92,17.68 1860-
Kolhapur 74.24,16.70 1891-
Aurangabad 75.34,19.88 1900-
Goa 73.83,15.49 1887-
Hubli 75.12,15.36 1886-
Bijapur 75.71,16.83 1884-
Mangalore 74.85,12.88 1907-
Cannanore 75.37,11.87 1903-
Calicut 75.78,11.25 1888-
Cochin 76.27,9.97 1902-
Quilon 76.60,8.88 1904-
Trivandrum 76.95,8.50 1918-
Coimbatore 76.96,11.01 1873-
Ootacamund 76.70,11.41 1908-
Mysore 76.64,12.30 1882-
Bangalore 77.59,12.97 1864-
Madras 80.28,13.09 1856-
Pondicherry 79.83,11.93 1879-
Trichinopoly 78.70,10.80 1862-
Tanjore 79.14,10.78 1861-
Madurai 78.12,9.93 1875-
Tuticorin 78.13,8.76 1876-
Hyderabad 78.47,17.38 1874-
Bezwada 80.65,16.51 1888-
Vizagapatam 83.30,17.69 1893-
Cuttack 85.88,20.46 1899-
Puri 85.83,19.81 1897-
Calcutta 88.36,22.57 1854-
Darjeeling 88.26,27.04 1881-
Dacca 90.41,23.81 1885-
Chittagong 91.80,22.34 1895-
Gauhati 91.75,26.18 1900-
Silchar 92.78,24.83 1899-
Shillong 91.88,25.57 never
Gangtok 88.61,27.33 never
Patna 85.14,25.61 1862-
Benares 83.00,25.32 1862-
Allahabad 81.85,25.44 1859-
Kanpur 80.35,26.46 1859-
Lucknow 80.95,26.85 1867-
Agra 78.02,27.18 1862-
Delhi 77.23,28.65 1867-
Gwalior 78.18,26.22 1881-
Bhopal 77.41,23.26 1882-
Indore 75.86,22.72 1877-
Jaipur 75.79,26.92 1874-
Ajmer 74.64,26.45 1875-
Jodhpur 73.02,26.29 1885-
Bikaner 73.31,28.02 1891-
Udaipur 73.71,24.58 1899-
Jaisalmer 70.91,26.91 1968-
Lahore 74.34,31.55 1860-
Amritsar 74.87,31.63 1862-
Multan 71.47,30.20 1865-
Karachi 67.01,24.86 1861-
Rawalpindi 73.05,33.60 1881-
Peshawar 71.58,34.01 1882-
Quetta 67.00,30.18 1887-
Simla 77.17,31.10 1903-
Jammu 74.86,32.73 1890-1947,1972-
Srinagar 74.80,34.08 2009-
Colombo 79.86,6.93 1865-
Kandy 80.64,7.29 1867-
Galle 80.22,6.03 1894-
Jaffna 80.01,9.66 1905-
Rangoon 96.16,16.78 1877-
Mandalay 96.08,21.98 1889-

Bangkok 100.50,13.75 1893-
Chiang Mai 98.99,18.79 1921-
Singapore 103.85,1.29 1903-2011
Penang 100.33,5.42 1899-
Medan 98.67,3.59 1886-
Palembang 104.76,-2.99 1914-
Makassar 119.42,-5.14 1923-1930
Manila 120.98,14.59 1892-
Cebu 123.89,10.30 1911-1942
Hanoi 105.85,21.03 1902-
Da Nang 108.21,16.06 1906-
Saigon 106.70,10.78 1885-
Kunming 102.72,25.04 1910-
Guiyang 106.63,26.65 1959-
Chongqing 106.55,29.56 1952-
Chengdu 104.07,30.67 1952-
Lanzhou 103.83,36.06 1952-
Haikou 110.33,20.03 2004-
Xi'an 108.94,34.34 1934-
Taiyuan 112.55,37.87 1907-
Shanghai 121.48,31.23 1898-
Beijing 116.40,39.90 1897-
Tianjin 117.20,39.13 1888-
Hankou 114.27,30.59 1905-
Guangzhou 113.26,23.13 1904-
Hong Kong 114.17,22.30 1910-
Macau 113.54,22.19 never
Fuzhou 119.30,26.08 1959-
Xiamen 118.09,24.48 1957-
Wenzhou 120.70,28.00 1998-
Naha 127.68,26.21 1914-1945,2003-

Istanbul 28.97,41.02 1872-
Izmir 27.14,38.42 1866-
Ankara 32.86,39.93 1892-
Trabzon 39.72,41.00 never
Beirut 35.50,33.89 1895-1976
Damascus 36.30,33.51 1895-
Aleppo 37.16,36.20 1906-
Jerusalem 35.22,31.78 1892-
Medina 39.61,24.47 1908-1920,2018-
Mecca 39.83,21.42 2018-
Riyadh 46.72,24.63 1951-
Aden 45.03,12.79 1916-1929
Kuwait 47.98,29.37 never
Baghdad 44.38,33.34 1914-
Tehran 51.42,35.69 1927-
Tabriz 46.29,38.08 1916-
Isfahan 51.67,32.65 1971-
Shiraz 52.53,29.61 2009-
Mashhad 59.61,36.30 1957-

Alexandria 29.92,31.20 1854-
Cairo 31.24,30.04 1856-
Aswan 32.90,24.09 1898-
Khartoum 32.53,15.60 1899-
Asmara 38.93,15.34 1911-1975
Addis Ababa 38.75,9.02 1917-
Djibouti 43.15,11.59 1901-
Mombasa 39.67,-4.05 1897-
Nairobi 36.82,-1.29 1899-
Kampala 32.58,0.32 1931-
Dar es Salaam 39.28,-6.82 1907-
Zanzibar 39.19,-6.16 never
Lagos 3.39,6.45 1898-
Kano 8.52,12.00 1911-
Accra -0.19,5.56 1910-
Kumasi -1.62,6.69 1903-
Dakar -17.44,14.69 1885-
Bamako -8.00,12.64 1904-
Timbuktu -3.01,16.77 never
Ouagadougou -1.53,12.37 1954-
Leopoldville 15.31,-4.32 1898-
Brazzaville 15.28,-4.27 1934-
Luanda 13.23,-8.81 1889-
Antananarivo 47.51,-18.91 1909-

Venice 12.34,45.44 1846-
Honolulu -157.86,21.31 1889-1947
Anchorage -149.90,61.22 1918-
Fairbanks -147.72,64.84 1923-
Juneau -134.42,58.30 never
Key West -81.78,24.56 1912-1935
Nantucket -70.10,41.28 1881-1917
Santa Fe -105.94,35.69 1880-
Belem -48.50,-1.45 1884-1964
Bogota -74.08,4.61 1889-
Medellin -75.56,6.25 1914-1961,1995-
Cali -76.53,3.44 1915-
Cartagena -75.51,10.39 1894-1951
Tunja -73.36,5.54 1931-
Quito -78.51,-0.22 1908-
Cusco -71.98,-13.53 1908-
Arequipa -71.54,-16.40 1871-
La Paz -68.15,-16.50 1903-
Tegucigalpa -87.21,14.09 never
San Pedro Sula -88.03,15.50 1870-
Caracas -66.92,10.51 1883-1954
`;

type Span = [from: number, to: number];

const box = /^(\S+) (-?[\d.]+),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+) (?:never|(\d+) (\d+)(?: (\d+))?)$/;
const boxes = networks.split("\n").filter(Boolean).map((row) => {
  const m = box.exec(row);
  if (!m) throw Error(`Bad railway row: ${row}`);
  const [w, s, e, n] = m.slice(2, 6).map(Number);
  return { w, s, e, n, line: m[6] ? { first: +m[6], general: +m[7], to: m[8] ? +m[8] : Infinity } : undefined };
});

const town = /^(.+) (-?[\d.]+),(-?[\d.]+) (\S+)$/;
const dated = towns.split("\n").filter(Boolean).map((row) => {
  const m = town.exec(row);
  if (!m) throw Error(`Bad railway row: ${row}`);
  return {
    lon: +m[2],
    lat: +m[3],
    spans: m[4] === "never" ? [] : m[4].split(",").map((span): Span => {
      const [from, to] = span.split("-");
      return [+from, to ? +to : Infinity];
    }),
  };
});

/** A listed town's dates hold this many km from its centre. */
const REACH = 12;

function spans(s: Pick<WorldSetting, "lon" | "lat" | "population">): Span[] {
  const near = dated.map((t) => ({ t, d: kmBetween(s, t) })).filter(({ d }) => d < REACH).sort((a, b) => a.d - b.d)[0];
  if (near) return near.t.spans;
  const line = boxes.find((b) => s.lon >= b.w && s.lon <= b.e && s.lat >= b.s && s.lat <= b.n)?.line;
  if (!line) return [];
  // The big towns were joined up first, though only listed ones had the first line itself.
  const rank = s.population ? Math.max(0, Math.min(0.75, Math.log10(s.population / 1e4) / 2)) : 0.5;
  return [[Math.round(line.general - (line.general - line.first) * rank), line.to]];
}

/** Whether trains ran to this town in this year. */
export const onRailway = (s: Pick<WorldSetting, "lon" | "lat" | "year" | "population">) =>
  spans(s).some(([from, to]) => s.year >= from && s.year < to);
