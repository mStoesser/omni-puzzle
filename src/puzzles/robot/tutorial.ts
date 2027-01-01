import type { Tutorial } from "../../core/tutorial.ts";
import type { RobotData, RobotMove } from "./logic.ts";

export const tutorial = (): Tutorial<RobotData, RobotMove> => ({
  data: { width: 3, height: 3, cells: "...#G....", start: { x: 1, y: 2, dir: "E" }, slots: [5, 0, 0] },
  steps: [{ text: "tuRobot1", moves: 1 }, { text: "tuRobot2" }],
});
