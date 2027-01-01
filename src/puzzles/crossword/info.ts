import { svg } from "lit-html";
import type { PuzzleTypeInfo } from "../../core/types.ts";

export const crosswordInfo: PuzzleTypeInfo = {
  id: "crossword",
  name: "crosswordName",
  description: "crosswordDescription",
  group: "words",
  // Two words that cross.
  icon: svg`<path d="M3 8h18v5.5H3zM8.5 2.5h5.5v19H8.5zM8.5 8v5.5M14 8v5.5M8.5 17.5H14"/>`,
  color: { dark: "#AFC3F5", light: "#3F5CA8" },
};
