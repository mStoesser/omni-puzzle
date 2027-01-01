import type { PuzzleLang } from "../../core/types.ts";
import type { Tutorial } from "../../core/tutorial.ts";
import type { WordSearchData, WordSearchMove } from "./logic.ts";

const PUZZLES: Record<PuzzleLang, WordSearchData> = {
  de: {
    rows: ["HUNDK", "RAQWU", "TSOXH", "ZEYPS", "LBIMG"],
    words: [{ text: "Hund", x: 0, y: 0, dir: 0 }, { text: "Kuh", x: 4, y: 0, dir: 1 }],
  },
  en: {
    rows: ["HORSE", "RAQWC", "TSOXO", "ZEYPW", "LBIMG"],
    words: [{ text: "Horse", x: 0, y: 0, dir: 0 }, { text: "Cow", x: 4, y: 1, dir: 1 }],
  },
};

export const tutorial = (lang: PuzzleLang): Tutorial<WordSearchData, WordSearchMove> => ({
  data: PUZZLES[lang],
  steps: [{ text: "tuWordSearch1", moves: 1 }, { text: "tuWordSearch2" }],
});
