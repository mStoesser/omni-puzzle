import { svg } from "lit-html";
import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import type { KakuroData, KakuroMove, KakuroState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { kakuroRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const kakuro: PuzzleType<KakuroData, KakuroState, KakuroMove> = {
  ...kakuroRules,
  name: "kakuroName",
  description: "kakuroDescription",
  group: "numbers",
  // A black corner with a sum and white cells.
  icon: svg`<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 3v18M3 3l6 6M15 9v12M9 15h12"/>`,
  color: { dark: "#D9B3A0", light: "#87523B" },
  controls: { moves: false },
  problems,
  themeParts: { board: "sdPartBoard", line: "sdPartLine", wall: "kaPartWall", piece: "sdPartPiece", figure: "sdPartFigure", fixed: "kePartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};
