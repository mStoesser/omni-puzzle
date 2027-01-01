import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { flowInfo } from "./info.ts";
import type { FlowData, FlowMove, FlowState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { flowRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const flow: PuzzleType<FlowData, FlowState, FlowMove> = {
  ...flowRules,
  ...flowInfo,
  problems,
  themeParts: { board: "flPartBoard", line: "flPartLine", wall: "flPartWall", fixed: "flPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { flow as type };
export { flowExamples as examples } from "./examples.ts";
