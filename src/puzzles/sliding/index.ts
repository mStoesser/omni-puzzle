import { svg } from "lit-html";
import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import type { SlidingData, SlidingMove, SlidingState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { slidingRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const sliding: PuzzleType<SlidingData, SlidingState, SlidingMove> = {
  ...slidingRules,
  name: "slidingName",
  description: "slidingDescription",
  group: "pictures",
  // Three tiles and an arrow into the gap.
  icon: svg`<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><path d="M17 13v7"/><path d="m14.5 17.5 2.5 2.5 2.5-2.5"/>`,
  color: { dark: "#C7A0D8", light: "#7C4A92" },
  problems,
  themeParts: { board: "slPartBoard", line: "slPartLine", piece: "slPartPiece" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};
