import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { tentsInfo } from "./info.ts";
import type { TentsData, TentsMove, TentsState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { tentsRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const tents: PuzzleType<TentsData, TentsState, TentsMove> = {
  ...tentsRules,
  ...tentsInfo,
  controls: { moves: false },
  problems,
  themeParts: { board: "tnPartBoard", line: "tnPartLine", wall: "tnPartWall", figure: "tnPartFigure", piece: "tnPartPiece", accent: "tnPartAccent", fixed: "tnPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { tents as type };
export { tentsExamples as examples } from "./examples.ts";
