import type { Tutorial } from "../../core/tutorial.ts";
import type { BridgesData, BridgesMove } from "./logic.ts";

export const tutorial = (): Tutorial<BridgesData, BridgesMove> => ({
  data: { rows: ["2...3", ".....", ".....", ".....", "....1"] },
  steps: [{ text: "tuBridges1", moves: 1 }, { text: "tuBridges2" }],
});
