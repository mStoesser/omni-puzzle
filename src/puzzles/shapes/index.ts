import { svg } from "lit-html";
import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import type { ShapesData, ShapesMove, ShapesState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { shapesRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const shapes: PuzzleType<ShapesData, ShapesState, ShapesMove> = {
  ...shapesRules,
  name: "shapesName",
  description: "shapesDescription",
  group: "pictures",
  // An S and an L that interlock to a rectangle.
  icon: svg`<path d="M3 4h12v5.3H9v5.4H3z"/><path d="M21 20H9v-5.3h6V4h6z"/>`,
  color: { dark: "#E6C08A", light: "#7F5F1E" },
  controls: { moves: false },
  problems,
  themeParts: { board: "shPartBoard", line: "shPartLine", piece: "shPartPiece", accent: "shPartAccent" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};
