import type { Tutorial } from "../../core/tutorial.ts";
import type { BinairoData, BinairoMove } from "./logic.ts";

export const tutorial = (): Tutorial<BinairoData, BinairoMove> => ({
  data: { rows: ["0.11", "11..", "0110", "1.01"] },
  steps: [{ text: "tuBinairo1", moves: 1 }, { text: "tuBinairo2" }],
});
