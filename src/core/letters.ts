// Letters for puzzles made of words (cipher, word search, crossword): only A–Z, so every keyboard and every font has them.
// Umlauts are written out as in crosswords (Ä = AE), other accents are dropped (É = E).

export const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const WRITTEN_OUT: Readonly<Record<string, string>> = { Ä: "AE", Ö: "OE", Ü: "UE", ẞ: "SS", Æ: "AE", Œ: "OE", Ø: "OE", Å: "AA" };

/** The text in capitals with A–Z for every letter that has such a form; everything else (spaces, digits, signs) stays. */
export function plainLetters(text: string): string {
  // Composed first, so an "a" with a separate diaeresis is an Ä too.
  return [...text.normalize("NFC").replaceAll("ß", "ẞ")]
    .map((c) => {
      const upper = c.toUpperCase();
      return WRITTEN_OUT[upper] ?? upper.normalize("NFD").replace(/\p{M}/gu, "");
    })
    .join("");
}

export const isLetter = (c: string) => c.length === 1 && c >= "A" && c <= "Z";

/** Only the letters A–Z of a text, e.g. a word for a grid. */
export const lettersOf = (text: string) => plainLetters(text).replace(/[^A-Z]/g, "");
