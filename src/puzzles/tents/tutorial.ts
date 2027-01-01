import type { Tutorial } from "../../core/tutorial.ts";
import type { TentsData, TentsMove } from "./logic.ts";

export const tutorial = (): Tutorial<TentsData, TentsMove> => ({
  data: { rows: ["T...", "....", "...T", "...."], across: [1, 0, 0, 1], down: [0, 1, 0, 1] },
  steps: [{ text: "tuTents1", moves: 1 }, { text: "tuTents2" }],
});
