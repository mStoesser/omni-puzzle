import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { kakuroInfo } from "./info.ts";
import type { KakuroData, KakuroMove, KakuroState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { kakuroRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const kakuro: PuzzleType<KakuroData, KakuroState, KakuroMove> = {
  ...kakuroRules,
  ...kakuroInfo,
  controls: { moves: false },
  problems,
  themeParts: { board: "sdPartBoard", line: "sdPartLine", wall: "kaPartWall", piece: "sdPartPiece", figure: "sdPartFigure", fixed: "kePartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { kakuro as type };
export { kakuroExamples as examples } from "./examples.ts";
