import type { Tutorial } from "../../core/tutorial.ts";
import type { WaterData, WaterMove } from "./logic.ts";

export const tutorial = (): Tutorial<WaterData, WaterMove> => ({
  data: { size: 3, glasses: ["aab", "bba", ""] },
  steps: [{ text: "tuWater1", moves: 1 }, { text: "tuWater2" }],
});
