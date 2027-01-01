import { svg } from "lit-html";
import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import type { MinesData, MinesMove, MinesState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { minesRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const mines: PuzzleType<MinesData, MinesState, MinesMove> = {
  ...minesRules,
  name: "minesName",
  description: "minesDescription",
  group: "logic",
  // A mine.
  icon: svg`<circle cx="12" cy="12" r="5.5"/><path d="M12 2v4.5M12 17.5V22M2 12h4.5M17.5 12H22M4.9 4.9l3.2 3.2M15.9 15.9l3.2 3.2M19.1 4.9l-3.2 3.2M8.1 15.9l-3.2 3.2"/>`,
  color: { dark: "#D8A0B8", light: "#8F4468" },
  controls: { moves: false },
  problems,
  themeParts: { board: "mnPartBoard", line: "mnPartLine", wall: "mnPartWall", figure: "mnPartFigure", piece: "mnPartPiece", fixed: "mnPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};
