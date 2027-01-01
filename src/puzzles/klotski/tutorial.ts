import type { Tutorial } from "../../core/tutorial.ts";
import type { KlotskiData, KlotskiMove } from "./logic.ts";

export const tutorial = (): Tutorial<KlotskiData, KlotskiMove> => ({
  data: {
    width: 4,
    height: 4,
    blocks: [
      { id: "t", x: 1, y: 0, w: 2, h: 2, target: true },
      { id: "a", x: 1, y: 2, w: 1, h: 1 },
      { id: "b", x: 2, y: 2, w: 1, h: 1 },
    ],
    exit: { side: "S", index: 1 },
  },
  steps: [{ text: "tuKlotski1", moves: 1 }, { text: "tuKlotski2" }],
});
