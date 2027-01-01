import type { Tutorial } from "../../core/tutorial.ts";
import type { LoopData, LoopMove } from "./logic.ts";

export const tutorial = (): Tutorial<LoopData, LoopMove> => ({
  data: { rows: ["0110", "1331", "0110", "0000"] },
  steps: [{ text: "tuLoop1", moves: 1 }, { text: "tuLoop2" }],
});
