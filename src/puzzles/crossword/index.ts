import { svg } from "lit-html";
import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import type { CrosswordData, CrosswordMove, CrosswordState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { crosswordRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const crossword: PuzzleType<CrosswordData, CrosswordState, CrosswordMove> = {
  ...crosswordRules,
  name: "crosswordName",
  description: "crosswordDescription",
  group: "words",
  // Two words that cross.
  icon: svg`<path d="M3 8h18v5.5H3zM8.5 2.5h5.5v19H8.5zM8.5 8v5.5M14 8v5.5M8.5 17.5H14"/>`,
  color: { dark: "#AFC3F5", light: "#3F5CA8" },
  controls: { moves: false },
  problems,
  themeParts: { board: "cwPartBoard", line: "cwPartLine", wall: "cwPartWall", figure: "cwPartFigure", accent: "cwPartAccent", target: "cwPartTarget" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};
