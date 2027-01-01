import type { Tutorial } from "../../core/tutorial.ts";
import type { PipesData, PipesMove } from "./logic.ts";

export const tutorial = (): Tutorial<PipesData, PipesMove> => ({
  data: { rows: ["160", "080", "000"], source: { x: 0, y: 0 }, fixed: [] },
  steps: [{ text: "tuPipes1", moves: 1 }, { text: "tuPipes2" }],
});
