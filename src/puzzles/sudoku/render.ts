import { svg } from "lit-html";
import type { SVGTemplateResult } from "lit-html";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import { DIGIT_STYLE, DIGIT_VARS, digitBoard, digitText } from "../../ui/components/digit-board.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { BOXES, conflicts, geometry, isGiven } from "./logic.ts";
import type { SudokuData, SudokuMove, SudokuState } from "./logic.ts";

type Ctx = PlayContext<SudokuData, SudokuState, SudokuMove>;

const U = 100; // board units per cell
const PAD = 4;

// Colors per role (M29): those of every board with digits.
export const PALETTE: Palette = { scope: ".sd", vars: DIGIT_VARS };

const COLORS = svg`<style>${paletteCss(PALETTE)}</style>`;

function gridLines(n: number) {
  const { w, h } = BOXES[n]!;
  const thin: SVGTemplateResult[] = [];
  const thick: SVGTemplateResult[] = [];
  for (let i = 0; i <= n; i++) {
    (i % w === 0 ? thick : thin).push(svg`<line class="dg-line ${i % w === 0 ? "thick" : ""}" x1=${i * U} y1="0" x2=${i * U} y2=${n * U}></line>`);
    (i % h === 0 ? thick : thin).push(svg`<line class="dg-line ${i % h === 0 ? "thick" : ""}" x1="0" y1=${i * U} x2=${n * U} y2=${i * U}></line>`);
  }
  return svg`${thin}${thick}`;
}

export function renderPlay({ data, state, dispatch, theme }: Ctx) {
  const n = data.rows.length;
  return digitBoard({
    scope: "sd",
    style: paletteStyle(PALETTE, theme),
    under: svg`${COLORS}<rect class="dg-back" width=${n * U} height=${n * U}></rect>`,
    over: gridLines(n),
    width: n,
    height: n,
    margin: PAD,
    max: n,
    label: t("sudokuBoard"),
    data,
    state,
    dispatch,
    given: (cell) => isGiven(data, cell),
    peers: (cell) => geometry(n).peers[cell]!,
    wrong: conflicts(state.cells, n),
    times: n,
  });
}

/** The board without its tap layer, for the editor; `marked` cells get a dashed frame. */
export function editorLayers(data: SudokuData, marked: ReadonlySet<number>, theme: PuzzleTheme | undefined) {
  const n = data.rows.length;
  const cells = data.rows.join("");
  const wrong = conflicts(cells, n);
  return svg`<g class="sd" style=${paletteStyle(PALETTE, theme)}>${COLORS}${DIGIT_STYLE}
    <rect class="dg-back" width=${n * U} height=${n * U}></rect>
    ${[...cells].map((c, i) => (c === "." ? null : digitText(c, i, n, `given ${wrong.has(i) ? "conflict" : ""}`)))}
    ${gridLines(n)}
    ${[...marked].map((i) => svg`<rect class="dg-differs" x=${(i % n) * U + 12} y=${Math.floor(i / n) * U + 12} width=${U - 24} height=${U - 24} rx="10"></rect>`)}</g>`;
}

// Card preview (M32)
export function renderPreview(data: SudokuData, theme: PuzzleTheme | undefined) {
  const n = data.rows.length;
  return previewSvg([-PAD, -PAD, n * U + 2 * PAD, n * U + 2 * PAD], editorLayers(data, new Set(), theme));
}
