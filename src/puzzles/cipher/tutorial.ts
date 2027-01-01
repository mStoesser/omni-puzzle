import type { PuzzleLang } from "../../core/types.ts";
import type { Tutorial } from "../../core/tutorial.ts";
import type { CipherData, CipherMove } from "./logic.ts";

/** The alphabet backwards: no letter stands for itself. */
const KEY = "ZYXWVUTSRQPONMLKJIHGFEDCBA";
const TEXT = { de: { text: "Hallo Welt", given: "AELO" }, en: { text: "Hello World", given: "ELOR" } };

export const tutorial = (lang: PuzzleLang): Tutorial<CipherData, CipherMove> => ({
  data: { kind: "letters", key: KEY, ...TEXT[lang] },
  steps: [{ text: "tuCipher1", moves: 1 }, { text: "tuCipher2" }],
});
