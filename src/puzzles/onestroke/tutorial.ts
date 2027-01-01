import type { Tutorial } from "../../core/tutorial.ts";
import type { OneStrokeData, OneStrokeMove } from "./logic.ts";

export const tutorial = (): Tutorial<OneStrokeData, OneStrokeMove> => ({
  data: { width: 2, height: 2, lines: [[0, 1], [1, 3], [2, 3], [0, 2], [0, 3]] },
  steps: [{ text: "tuOneStroke1", moves: 2 }, { text: "tuOneStroke2" }],
});
