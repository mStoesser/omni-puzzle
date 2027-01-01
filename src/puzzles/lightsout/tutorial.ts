import type { Tutorial } from "../../core/tutorial.ts";
import type { LightsOutData, LightsOutMove } from "./logic.ts";

export const tutorial = (): Tutorial<LightsOutData, LightsOutMove> => ({
  data: { rows: ["**.", "*.*", ".**"] },
  steps: [{ text: "tuLightsOut1", moves: 1 }, { text: "tuLightsOut2" }],
});
