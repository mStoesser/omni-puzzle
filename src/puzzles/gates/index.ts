import { svg } from "lit-html";
import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import type { GatesData, GatesMove, GatesState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { gatesRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const gates: PuzzleType<GatesData, GatesState, GatesMove> = {
  ...gatesRules,
  name: "gatesName",
  description: "gatesDescription",
  group: "connect",
  // An and-gate with its wires.
  icon: svg`<path d="M7 4h5a8 8 0 0 1 0 16H7zM2 9h5M2 15h5M20 12h2"/>`,
  color: { dark: "#F0A0D0", light: "#A03A7C" },
  problems,
  themeParts: { board: "gtPartBoard", line: "gtPartLine", wall: "gtPartWall", figure: "gtPartFigure", piece: "gtPartPiece", accent: "gtPartAccent", target: "gtPartTarget" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};
