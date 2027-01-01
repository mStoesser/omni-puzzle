import type { Tutorial } from "../../core/tutorial.ts";
import type { SudokuData, SudokuMove } from "./logic.ts";

export const tutorial = (): Tutorial<SudokuData, SudokuMove> => ({
  data: { rows: ["12.4", "3.12", "21.3", "4321"] },
  steps: [{ text: "tuSudoku1", moves: 1 }, { text: "tuSudoku2" }],
});
