import type { NameKit } from "../context-types";

/**
 * Given names and surnames of immigrant families in the United States and Hawaii,
 * mostly 1840–1940: old-country names beside the American forms they took.
 */
const kit = (key: string, label: string, masculine: string, feminine: string, familyNames: string): NameKit => ({
  id: `names-us-${key}`,
  label,
  scope: { years: [1840, 10001], bounds: [-161, 18, -66, 52], communities: [`us-${key}`] },
  format: "personal-family",
  masculine: masculine.split(", "),
  feminine: feminine.split(", "),
  familyNames: familyNames.split(", "),
  sources: [],
});

export const usImmigrantNameKits: NameKit[] = [
  kit("irish", "Irish-American names",
    "Patrick, John, Michael, James, Thomas, Timothy, Daniel, Jeremiah, Cornelius, Dennis, Francis, Martin, Owen, Bartholomew",
    "Mary, Bridget, Catherine, Margaret, Ellen, Johanna, Honora, Nora, Annie, Julia, Kathleen, Delia, Winifred, Teresa",
    "Sullivan, Murphy, Kelly, O'Brien, McCarthy, Gallagher, Doherty, Walsh, Byrne, O'Connor, Ryan, Donovan, Flaherty, Kavanagh"),
  kit("italian", "Italian-American names",
    "Giuseppe, Giovanni, Antonio, Salvatore, Francesco, Vincenzo, Michele, Pasquale, Angelo, Domenico, Rocco, Joseph, Frank, Tony",
    "Maria, Rosa, Giuseppina, Concetta, Carmela, Angelina, Filomena, Assunta, Lucia, Teresa, Rose, Mary, Anna, Josephine",
    "Russo, Esposito, Romano, Ferrara, Marino, Greco, Bruno, De Luca, Rizzo, Caruso, Lombardi, Ghiglieri, Parodi, Molinari"),
  kit("polish", "Polish-American names",
    "Jan, Józef, Stanisław, Wojciech, Franciszek, Władysław, Kazimierz, Piotr, Andrzej, Michał, Stanley, Joseph, Frank, Chester",
    "Maria, Anna, Marianna, Zofia, Józefa, Katarzyna, Agnieszka, Helena, Stanisława, Bronisława, Stella, Mary, Sophie, Genevieve",
    "Nowak, Kowalski, Wiśniewski, Wójcik, Kaminski, Lewandowski, Zielinski, Szymanski, Mazur, Kaczmarek, Dudek, Wrobel, Piotrowski, Jankowski"),
  kit("jewish", "American Ashkenazi Jewish names",
    "Abraham, Isaac, Jacob, Moses, Samuel, Hyman, Morris, Louis, Max, Meyer, Harry, Nathan, Mendel, Isidore",
    "Sarah, Rivka, Rachel, Leah, Esther, Chana, Gittel, Fannie, Rose, Ida, Bessie, Minnie, Yetta, Dora",
    "Cohen, Levy, Goldberg, Friedman, Rosen, Shapiro, Katz, Kaplan, Epstein, Horowitz, Rabinowitz, Weiss, Greenberg, Lipschitz"),
  kit("armenian", "Armenian-American names",
    "Aram, Sarkis, Garabed, Hovsep, Mardiros, Vartan, Haig, Krikor, Hagop, Khachig, Dikran, Manoog, Levon, Nishan",
    "Anoush, Araxie, Vartouhi, Siranoush, Zabel, Takouhi, Maritsa, Arpi, Lucine, Azniv, Satenig, Shnorhig, Nevart, Aghavni",
    "Kazarian, Hagopian, Sarkisian, Garabedian, Bedrosian, Arakelian, Kasparian, Mardirosian, Nahigian, Boyajian, Der Manuelian, Avakian, Saroyan, Kaprielian"),
  kit("portuguese", "Portuguese-American names",
    "Manuel, José, António, João, Francisco, Joaquim, Frank, Joseph, John, Luís, Augusto, Alfredo, Jacinto, Gil",
    "Maria, Mary, Rosa, Ana, Conceição, Filomena, Lúcia, Isabel, Hortense, Alice, Evangelina, Beatriz, Olívia, Gloria",
    "Silva, Souza, Medeiros, Pacheco, Raposo, Amaral, Furtado, Cabral, Botelho, Arruda, Machado, Rezendes, Correia, Freitas"),
  kit("japanese", "Japanese-American names",
    "Kenji, Hiroshi, Takeo, Masao, Shigeru, Isamu, Yoshio, Kiyoshi, Minoru, Susumu, Tadashi, George, Harry, Tom",
    "Haruko, Fumiko, Shizue, Yoshiko, Kimiko, Chiyoko, Sumiko, Hisako, Misao, Kiyo, Toshiko, Mary, Alice, Grace",
    "Tanaka, Yamamoto, Nakamura, Watanabe, Fujimoto, Hayashi, Okamoto, Matsumoto, Kimura, Nishimura, Shimizu, Hamada, Kawamoto, Murakami"),
];
