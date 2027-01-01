import { svg } from "lit-html";
import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import type { BridgesData, BridgesMove, BridgesState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { bridgesRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const bridges: PuzzleType<BridgesData, BridgesState, BridgesMove> = {
  ...bridgesRules,
  name: "bridgesName",
  description: "bridgesDescription",
  group: "logic",
  // Three islands with bridges.
  icon: svg`<circle cx="5.5" cy="5.5" r="3.5"/><circle cx="18.5" cy="5.5" r="3.5"/><circle cx="5.5" cy="18.5" r="3.5"/><path d="M9 5.5h6M4.2 9v6M6.8 9v6"/>`,
  color: { dark: "#88BFD0", light: "#2E6A7C" },
  controls: { moves: false },
  problems,
  themeParts: { board: "brPartBoard", line: "brPartLine", figure: "brPartFigure", piece: "brPartPiece", done: "brPartDone", fixed: "brPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};
