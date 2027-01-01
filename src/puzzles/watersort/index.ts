import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { watersortInfo } from "./info.ts";
import type { WaterData, WaterMove, WaterState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { watersortRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const watersort: PuzzleType<WaterData, WaterState, WaterMove> = {
  ...watersortRules,
  ...watersortInfo,
  problems,
  themeParts: { board: "wsPartBoard", wall: "wsPartWall", fixed: "wsPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { watersort as type };
export { watersortExamples as examples } from "./examples.ts";
