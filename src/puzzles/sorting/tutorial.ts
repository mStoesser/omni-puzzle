import type { PuzzleLang } from "../../core/types.ts";
import type { Tutorial } from "../../core/tutorial.ts";
import type { SortingData, SortingMove } from "./logic.ts";

const PAIRS: Record<PuzzleLang, SortingData> = {
  de: { mode: "pairs", task: "Wer wohnt wo?", pairs: [["Vogel", "Nest"], ["Biene", "Bienenstock"], ["Fuchs", "Bau"]] },
  en: { mode: "pairs", task: "Who lives where?", pairs: [["Bird", "Nest"], ["Bee", "Hive"], ["Fox", "Den"]] },
};

export const tutorial = (lang: PuzzleLang): Tutorial<SortingData, SortingMove> => ({
  data: PAIRS[lang],
  steps: [{ text: "tuSorting1", moves: 1 }, { text: "tuSorting2" }],
});
