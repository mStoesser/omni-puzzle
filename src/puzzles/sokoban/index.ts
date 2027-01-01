import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { sokobanInfo } from "./info.ts";
import type { SokobanData, SokobanMove, SokobanState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { sokobanRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const sokoban: PuzzleType<SokobanData, SokobanState, SokobanMove> = {
  ...sokobanRules,
  ...sokobanInfo,
  problems,
  themeParts: { board: "skPartBoard", line: "skPartLine", wall: "skPartWall", figure: "skPartFigure", piece: "skPartPiece", target: "skPartTarget", done: "skPartDone" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { sokoban as type };
export { sokobanExamples as examples } from "./examples.ts";
