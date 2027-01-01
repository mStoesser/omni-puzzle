import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { bridgesInfo } from "./info.ts";
import type { BridgesData, BridgesMove, BridgesState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { bridgesRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const bridges: PuzzleType<BridgesData, BridgesState, BridgesMove> = {
  ...bridgesRules,
  ...bridgesInfo,
  controls: { moves: false },
  problems,
  themeParts: { board: "brPartBoard", line: "brPartLine", figure: "brPartFigure", piece: "brPartPiece", done: "brPartDone", fixed: "brPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { bridges as type };
export { bridgesExamples as examples } from "./examples.ts";
