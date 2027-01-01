import type { PuzzleLang } from "../../core/types.ts";
import type { Tutorial } from "../../core/tutorial.ts";
import type { CrosswordData, CrosswordMove, Word } from "./logic.ts";

const WORDS: Record<PuzzleLang, Word[]> = {
  de: [
    { answer: "Hund", clue: "Bellt und wedelt mit dem Schwanz", x: 0, y: 0 },
    { answer: "Uhu", clue: "Große Eule", x: 1, y: 0, down: true },
  ],
  en: [
    { answer: "Dog", clue: "Barks and wags its tail", x: 0, y: 0 },
    { answer: "Owl", clue: "Bird that hunts at night", x: 1, y: 0, down: true },
  ],
};

export const tutorial = (lang: PuzzleLang): Tutorial<CrosswordData, CrosswordMove> => ({
  data: { words: WORDS[lang] },
  steps: [{ text: "tuCrossword1", moves: 1 }, { text: "tuCrossword2" }],
});
