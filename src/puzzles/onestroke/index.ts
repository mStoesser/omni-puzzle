import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { onestrokeInfo } from "./info.ts";
import type { OneStrokeData, OneStrokeMove, OneStrokeState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { onestrokeRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const onestroke: PuzzleType<OneStrokeData, OneStrokeState, OneStrokeMove> = {
  ...onestrokeRules,
  ...onestrokeInfo,
  controls: { moves: false },
  problems,
  themeParts: { board: "osPartBoard", line: "osPartLine", figure: "osPartFigure", piece: "osPartPiece" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { onestroke as type };
export { onestrokeExamples as examples } from "./examples.ts";
