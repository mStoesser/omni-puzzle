import type { Tutorial } from "../../core/tutorial.ts";
import type { GatesData, GatesMove } from "./logic.ts";

export const tutorial = (): Tutorial<GatesData, GatesMove> => ({
  data: { switches: 2, gates: [{ type: "and", from: [0, 1] }], lamps: [{ from: 2, on: true }] },
  steps: [{ text: "tuGates1", moves: 1 }, { text: "tuGates2" }],
});
