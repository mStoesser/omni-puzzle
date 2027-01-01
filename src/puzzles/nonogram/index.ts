import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { nonogramInfo } from "./info.ts";
import type { NonogramData, NonogramMove, NonogramState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { nonogramRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const nonogram: PuzzleType<NonogramData, NonogramState, NonogramMove> = {
  ...nonogramRules,
  ...nonogramInfo,
  controls: { moves: false },
  problems,
  themeParts: { board: "ngPartBoard", line: "ngPartLine", piece: "ngPartPiece", done: "ngPartDone" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { nonogram as type };
export { nonogramExamples as examples } from "./examples.ts";
