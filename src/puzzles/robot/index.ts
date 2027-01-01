import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { robotInfo } from "./info.ts";
import type { RobotData, RobotMove, RobotState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { robotRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const robot: PuzzleType<RobotData, RobotState, RobotMove> = {
  ...robotRules,
  ...robotInfo,
  problems,
  themeParts: { board: "rbPartBoard", line: "rbPartLine", wall: "rbPartWall", figure: "rbPartFigure", accent: "rbPartAccent", target: "rbPartTarget", done: "rbPartDone" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { robot as type };
export { robotExamples as examples } from "./examples.ts";
