import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { iceInfo } from "./info.ts";
import type { IceData, IceMove, IceState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { iceRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const ice: PuzzleType<IceData, IceState, IceMove> = {
  ...iceRules,
  ...iceInfo,
  problems,
  themeParts: { board: "icePartBoard", line: "icePartLine", wall: "icePartWall", figure: "icePartFigure", accent: "icePartAccent", target: "icePartTarget", done: "icePartDone" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { ice as type };
export { iceExamples as examples } from "./examples.ts";
