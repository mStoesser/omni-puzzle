import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { klotskiInfo } from "./info.ts";
import type { KlotskiData, KlotskiMove, KlotskiState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { klotskiRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const klotski: PuzzleType<KlotskiData, KlotskiState, KlotskiMove> = {
  ...klotskiRules,
  ...klotskiInfo,
  problems,
  themeParts: { board: "klPartBoard", line: "klPartLine", piece: "klPartPiece", accent: "klPartAccent", target: "klPartTarget" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { klotski as type };
export { klotskiExamples as examples } from "./examples.ts";
