import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { hanoiInfo } from "./info.ts";
import type { HanoiData, HanoiMove, HanoiState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { hanoiRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const hanoi: PuzzleType<HanoiData, HanoiState, HanoiMove> = {
  ...hanoiRules,
  ...hanoiInfo,
  problems,
  themeParts: { board: "hnPartBoard", wall: "hnPartWall", piece: "hnPartPiece" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { hanoi as type };
export { hanoiExamples as examples } from "./examples.ts";
