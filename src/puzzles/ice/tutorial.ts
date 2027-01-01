import type { Tutorial } from "../../core/tutorial.ts";
import type { IceData, IceMove } from "./logic.ts";

export const tutorial = (): Tutorial<IceData, IceMove> => ({
  data: {
    width: 5,
    height: 5,
    cells: [
      { x: 0, y: 0, kind: "wall" },
      { x: 4, y: 0, kind: "goal" },
      { x: 4, y: 2, kind: "wall" },
      { x: 0, y: 4, kind: "start" },
    ],
  },
  steps: [{ text: "tuIce1", moves: 1 }, { text: "tuIce2" }],
});
