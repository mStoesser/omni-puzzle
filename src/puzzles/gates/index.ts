import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { gatesInfo } from "./info.ts";
import type { GatesData, GatesMove, GatesState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { gatesRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const gates: PuzzleType<GatesData, GatesState, GatesMove> = {
  ...gatesRules,
  ...gatesInfo,
  problems,
  themeParts: { board: "gtPartBoard", line: "gtPartLine", wall: "gtPartWall", figure: "gtPartFigure", piece: "gtPartPiece", accent: "gtPartAccent", target: "gtPartTarget" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { gates as type };
export { gatesExamples as examples } from "./examples.ts";
