import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { slidingInfo } from "./info.ts";
import type { SlidingData, SlidingMove, SlidingState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { slidingRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const sliding: PuzzleType<SlidingData, SlidingState, SlidingMove> = {
  ...slidingRules,
  ...slidingInfo,
  problems,
  themeParts: { board: "slPartBoard", line: "slPartLine", piece: "slPartPiece" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { sliding as type };
export { slidingExamples as examples } from "./examples.ts";
