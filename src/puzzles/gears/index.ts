import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { gearsInfo } from "./info.ts";
import type { GearsData, GearsMove, GearsState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { gearsRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const gears: PuzzleType<GearsData, GearsState, GearsMove> = {
  ...gearsRules,
  ...gearsInfo,
  problems,
  themeParts: { board: "grPartBoard", line: "grPartLine", wall: "grFixed", piece: "grPartPiece", accent: "grDrive", target: "grPartTarget", done: "grPartDone", fixed: "eiPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { gears as type };
export { gearsExamples as examples } from "./examples.ts";
