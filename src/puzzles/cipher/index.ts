import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { cipherInfo } from "./info.ts";
import type { CipherData, CipherMove, CipherState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { cipherRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const cipher: PuzzleType<CipherData, CipherState, CipherMove> = {
  ...cipherRules,
  ...cipherInfo,
  controls: { moves: false },
  problems,
  themeParts: { board: "cfPartBoard", line: "cfPartLine", piece: "cfPartPiece", figure: "cfPartFigure" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { cipher as type };
export { cipherExamples as examples } from "./examples.ts";
