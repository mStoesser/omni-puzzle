import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { kenkenInfo } from "./info.ts";
import type { KenKenData, KenKenMove, KenKenState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { kenkenRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const kenken: PuzzleType<KenKenData, KenKenState, KenKenMove> = {
  ...kenkenRules,
  ...kenkenInfo,
  controls: { moves: false },
  problems,
  themeParts: { board: "sdPartBoard", line: "sdPartLine", piece: "kePartPiece", figure: "sdPartFigure", fixed: "kePartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { kenken as type };
export { kenkenExamples as examples } from "./examples.ts";
