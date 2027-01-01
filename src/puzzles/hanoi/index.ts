import { svg } from "lit-html";
import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import type { HanoiData, HanoiMove, HanoiState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { hanoiRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const hanoi: PuzzleType<HanoiData, HanoiState, HanoiMove> = {
  ...hanoiRules,
  name: "hanoiName",
  description: "hanoiDescription",
  group: "move",
  // A tower of three discs.
  icon: svg`<path d="M12 3v3M2 21h20"/><rect x="9" y="6" width="6" height="5" rx="1.5"/><rect x="6.5" y="11" width="11" height="5" rx="1.5"/><rect x="4" y="16" width="16" height="5" rx="1.5"/>`,
  color: { dark: "#E5B08A", light: "#96552A" },
  problems,
  themeParts: { board: "hnPartBoard", wall: "hnPartWall", piece: "hnPartPiece" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};
