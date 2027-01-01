import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { differencesInfo } from "./info.ts";
import type { DifferencesData, DifferencesMove, DifferencesState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { differencesRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const differences: PuzzleType<DifferencesData, DifferencesState, DifferencesMove> = {
  ...differencesRules,
  ...differencesInfo,
  problems,
  themeParts: { board: "dfPartBoard", line: "dfPartLine", wall: "dfPartWall", accent: "dfPartAccent", done: "dfPartDone", fixed: "dfPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { differences as type };
export { differencesExamples as examples } from "./examples.ts";
