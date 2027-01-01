import type { Tutorial } from "../../core/tutorial.ts";
import type { SlidingData, SlidingMove } from "./logic.ts";

export const tutorial = (): Tutorial<SlidingData, SlidingMove> => ({
  data: { width: 3, height: 3, start: [1, 2, 3, 4, 0, 5, 7, 8, 6] },
  steps: [{ text: "tuSliding1", moves: 1 }, { text: "tuSliding2" }],
});
