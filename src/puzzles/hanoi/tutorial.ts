import type { Tutorial } from "../../core/tutorial.ts";
import type { HanoiData, HanoiMove } from "./logic.ts";

export const tutorial = (): Tutorial<HanoiData, HanoiMove> => ({
  data: { pegs: 3, start: "00", goal: "22" },
  steps: [{ text: "tuHanoi1", moves: 1 }, { text: "tuHanoi2" }],
});
