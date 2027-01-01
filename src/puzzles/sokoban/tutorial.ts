import type { Tutorial } from "../../core/tutorial.ts";
import type { SokobanData, SokobanMove } from "./logic.ts";

export const tutorial = (): Tutorial<SokobanData, SokobanMove> => ({
  data: { rows: ["######", "#@   #", "# $  #", "#  . #", "######"] },
  steps: [{ text: "tuSokoban1", moves: 1 }, { text: "tuSokoban2" }],
});
