import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { loopInfo } from "./info.ts";
import type { LoopData, LoopMove, LoopState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { loopRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const loop: PuzzleType<LoopData, LoopState, LoopMove> = {
  ...loopRules,
  ...loopInfo,
  controls: { moves: false },
  problems,
  themeParts: { board: "lpPartBoard", line: "lpPartLine", figure: "lpPartFigure", piece: "lpPartPiece", fixed: "lpPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { loop as type };
export { loopExamples as examples } from "./examples.ts";
