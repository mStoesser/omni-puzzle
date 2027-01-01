import { svg } from "lit-html";
import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import type { MastermindData, MastermindMove, MastermindState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { mastermindRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const mastermind: PuzzleType<MastermindData, MastermindState, MastermindMove> = {
  ...mastermindRules,
  name: "mastermindName",
  description: "mastermindDescription",
  group: "logic",
  // A padlock with three places for signs.
  icon: svg`<rect width="20" height="11" x="2" y="10" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/><path d="M7 15.5h.01M12 15.5h.01M17 15.5h.01"/>`,
  color: { dark: "#9FB6E8", light: "#3A5596" },
  controls: { moves: false },
  problems,
  themeParts: { board: "eiPartBoard", line: "eiPartLine", figure: "mmPartFigure", accent: "mmPartAccent", fixed: "eiPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};
