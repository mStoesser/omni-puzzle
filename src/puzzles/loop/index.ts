import { svg } from "lit-html";
import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import type { LoopData, LoopMove, LoopState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { loopRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const loop: PuzzleType<LoopData, LoopState, LoopMove> = {
  ...loopRules,
  name: "loopName",
  description: "loopDescription",
  group: "logic",
  // A closed line along a grid.
  icon: svg`<path d="M3 3h12v6h6v12H9v-6H3z"/><path d="M15 15h.01M9 9h.01"/>`,
  color: { dark: "#A3D9B5", light: "#35704C" },
  controls: { moves: false },
  problems,
  themeParts: { board: "lpPartBoard", line: "lpPartLine", figure: "lpPartFigure", piece: "lpPartPiece", fixed: "lpPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};
