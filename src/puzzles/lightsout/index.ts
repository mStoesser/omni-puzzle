import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { lightsOutInfo } from "./info.ts";
import type { LightsOutData, LightsOutMove, LightsOutState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { lightsOutRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const lightsOut: PuzzleType<LightsOutData, LightsOutState, LightsOutMove> = {
  ...lightsOutRules,
  ...lightsOutInfo,
  problems,
  themeParts: { board: "loPartBoard", line: "loPartLine", piece: "loPartPiece", done: "loPartDone" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { lightsOut as type };
export { lightsOutExamples as examples } from "./examples.ts";
