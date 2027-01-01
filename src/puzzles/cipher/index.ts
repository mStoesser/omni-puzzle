import { svg } from "lit-html";
import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import type { CipherData, CipherMove, CipherState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { cipherRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const cipher: PuzzleType<CipherData, CipherState, CipherMove> = {
  ...cipherRules,
  name: "cipherName",
  description: "cipherDescription",
  group: "words",
  // A key.
  icon: svg`<circle cx="7.5" cy="15.5" r="5.5"/><path d="m11.4 11.6 9.6-9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>`,
  color: { dark: "#CDBFA0", light: "#6E6038" },
  controls: { moves: false },
  problems,
  themeParts: { board: "cfPartBoard", line: "cfPartLine", piece: "cfPartPiece", figure: "cfPartFigure" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};
