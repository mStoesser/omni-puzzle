import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { minesInfo } from "./info.ts";
import type { MinesData, MinesMove, MinesState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { minesRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const mines: PuzzleType<MinesData, MinesState, MinesMove> = {
  ...minesRules,
  ...minesInfo,
  controls: { moves: false },
  problems,
  themeParts: { board: "mnPartBoard", line: "mnPartLine", wall: "mnPartWall", figure: "mnPartFigure", piece: "mnPartPiece", fixed: "mnPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { mines as type };
export { minesExamples as examples } from "./examples.ts";
