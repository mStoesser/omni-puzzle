import { svg } from "lit-html";
import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import type { OneStrokeData, OneStrokeMove, OneStrokeState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { onestrokeRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const onestroke: PuzzleType<OneStrokeData, OneStrokeState, OneStrokeMove> = {
  ...onestrokeRules,
  name: "onestrokeName",
  description: "onestrokeDescription",
  group: "connect",
  // A house in one stroke.
  icon: svg`<path d="M5 21V10l7-7 7 7v11H5l14-11H5l14 11"/>`,
  color: { dark: "#8FC7F0", light: "#2B6A99" },
  controls: { moves: false },
  problems,
  themeParts: { board: "osPartBoard", line: "osPartLine", figure: "osPartFigure", piece: "osPartPiece" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};
