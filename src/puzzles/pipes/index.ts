import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { pipesInfo } from "./info.ts";
import type { PipesData, PipesMove, PipesState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { pipesRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const pipes: PuzzleType<PipesData, PipesState, PipesMove> = {
  ...pipesRules,
  ...pipesInfo,
  problems,
  themeParts: { board: "ppPartBoard", line: "ppPartLine", wall: "ppPartWall", figure: "ppPartFigure", piece: "ppPartPiece", done: "ppPartDone" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { pipes as type };
export { pipesExamples as examples } from "./examples.ts";
