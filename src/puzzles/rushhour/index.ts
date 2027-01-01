import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { rushHourInfo } from "./info.ts";
import type { RushHourData, RushHourMove, RushHourState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { rushHourRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const rushHour: PuzzleType<RushHourData, RushHourState, RushHourMove> = {
  ...rushHourRules,
  ...rushHourInfo,
  problems,
  themeParts: { board: "rhPartBoard", line: "rhPartLine", piece: "rhPartPiece", accent: "rhPartAccent", target: "rhPartTarget" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { rushHour as type };
export { rushHourExamples as examples } from "./examples.ts";
