import type { Tutorial } from "../../core/tutorial.ts";
import type { GearsData, GearsMove } from "./logic.ts";

export const tutorial = (): Tutorial<GearsData, GearsMove> => ({
  data: {
    width: 7,
    height: 3,
    gears: [
      { x: 0, y: 1, size: 1, kind: "drive", spin: 1 },
      { x: 6, y: 1, size: 1, kind: "goal", spin: -1 },
    ],
    axles: [{ x: 2, y: 1 }, { x: 4, y: 1 }],
    stock: [2, 0, 0],
  },
  steps: [{ text: "tuGears1", moves: 1 }, { text: "tuGears2" }],
});
