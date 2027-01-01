import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { binairoInfo } from "./info.ts";
import type { BinairoData, BinairoMove, BinairoState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { binairoRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const binairo: PuzzleType<BinairoData, BinairoState, BinairoMove> = {
  ...binairoRules,
  ...binairoInfo,
  controls: { moves: false },
  problems,
  themeParts: { board: "bnPartBoard", line: "bnPartLine", wall: "bnPartWall", figure: "bnPartFigure", accent: "bnPartAccent", fixed: "bnPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { binairo as type };
export { binairoExamples as examples } from "./examples.ts";
