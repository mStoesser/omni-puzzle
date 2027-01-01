import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { laserInfo } from "./info.ts";
import type { LaserData, LaserMove, LaserState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { laserRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const laser: PuzzleType<LaserData, LaserState, LaserMove> = {
  ...laserRules,
  ...laserInfo,
  problems,
  themeParts: { board: "lsPartBoard", line: "lsPartLine", wall: "lsPartWall", figure: "lsPartFigure", piece: "lsPartPiece", target: "lsPartTarget", done: "lsPartDone", fixed: "lsPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { laser as type };
export { laserExamples as examples } from "./examples.ts";
