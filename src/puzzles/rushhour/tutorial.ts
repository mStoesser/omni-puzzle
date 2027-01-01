import type { Tutorial } from "../../core/tutorial.ts";
import type { RushHourData, RushHourMove } from "./logic.ts";

export const tutorial = (): Tutorial<RushHourData, RushHourMove> => ({
  data: {
    width: 6,
    height: 6,
    blocks: [
      { id: "t", x: 0, y: 2, length: 2, axis: "h", target: true },
      { id: "a", x: 3, y: 1, length: 3, axis: "v" },
      { id: "b", x: 5, y: 2, length: 2, axis: "v" },
    ],
    exit: { side: "E", index: 2 },
  },
  steps: [{ text: "tuRushHour1", moves: 1 }, { text: "tuRushHour2" }],
});
