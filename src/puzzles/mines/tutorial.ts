import type { Tutorial } from "../../core/tutorial.ts";
import type { MinesData, MinesMove } from "./logic.ts";

export const tutorial = (): Tutorial<MinesData, MinesMove> => ({
  data: { rows: ["...*.", "...*.", ".....", ".....", "....."], start: 20 },
  steps: [{ text: "tuMines1", moves: 1 }, { text: "tuMines2" }],
});
