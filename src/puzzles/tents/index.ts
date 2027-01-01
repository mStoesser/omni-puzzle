import { svg } from "lit-html";
import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import type { TentsData, TentsMove, TentsState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { tentsRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const tents: PuzzleType<TentsData, TentsState, TentsMove> = {
  ...tentsRules,
  name: "tentsName",
  description: "tentsDescription",
  group: "logic",
  // A tent.
  icon: svg`<path d="M12 4 2 20h20z"/><path d="m12 11-5 9"/><path d="m12 11 5 9"/>`,
  color: { dark: "#A8C98A", light: "#4F7031" },
  controls: { moves: false },
  problems,
  themeParts: { board: "tnPartBoard", line: "tnPartLine", wall: "tnPartWall", figure: "tnPartFigure", piece: "tnPartPiece", accent: "tnPartAccent", fixed: "tnPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};
