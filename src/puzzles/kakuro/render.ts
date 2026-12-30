import { svg } from "lit-html";
import { detailOn, mix } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import { DIGIT_STYLE, DIGIT_VARS, digitBoard, digitText } from "../../ui/components/digit-board.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { isGiven, mistakes, peersOf, runsOf, sumsOf, widthOf } from "./logic.ts";
import type { KakuroData, KakuroMove, KakuroState } from "./logic.ts";

type Ctx = PlayContext<KakuroData, KakuroState, KakuroMove>;

const U = 100; // board units per cell
const PAD = 4;

// Colors per role (M29): those of every board with digits, and the black cells.
export const PALETTE: Palette = {
  scope: ".ka",
  vars: {
    ...DIGIT_VARS,
    "--ka-black": { light: "#5a4a42", dark: "#4d413b", theme: "wall" },
    "--ka-slash": { light: "#8b7a70", dark: "#7b6b62", theme: (c) => mix(c.wall, detailOn(c.wall), 0.3) },
    "--ka-sum": { light: "#ffffff", dark: "#f3ebe6", theme: (c) => detailOn(c.wall) },
  },
};

const COLORS = svg`<style>
  ${paletteCss(PALETTE)}
  .ka-black { fill: var(--ka-black); }
  .ka-slash { stroke: var(--ka-slash); stroke-width: 3; }
  .ka-sum { fill: var(--ka-sum); font: 700 34px/1 var(--kk-font-display, system-ui), system-ui; text-anchor: middle; dominant-baseline: central; }
  .ka-hidden .dg-digit:not(.given) { opacity: 0.55; }
</style>`;

/** White ground, black cells with the sums, lines. */
function ground(data: KakuroData) {
  const w = widthOf(data);
  const h = data.rows.length;
  const sums = sumsOf(data);
  const at = (c: number) => ({ x: (c % w) * U, y: Math.floor(c / w) * U });
  const runs = runsOf(data);
  return svg`${COLORS}<rect class="dg-back" width=${w * U} height=${h * U}></rect>
    ${[...data.rows.join("")].map((c, i) => {
      if (c !== "#") return null;
      const { x, y } = at(i);
      const slash = runs.some((r) => r.clue === i);
      return svg`<rect class="ka-black" x=${x} y=${y} width=${U} height=${U}></rect>${slash ? svg`<path class="ka-slash" d="M${x} ${y}l${U} ${U}"></path>` : null}`;
    })}
    ${runs.map((run, i) => {
      const { x, y } = at(run.clue);
      return svg`<text class="ka-sum" x=${x + (run.down ? 30 : 69)} y=${y + (run.down ? 73 : 30)}>${sums[i]}</text>`;
    })}`;
}

function lines(data: KakuroData) {
  const w = widthOf(data);
  const h = data.rows.length;
  return svg`${Array.from({ length: w + 1 }, (_, x) => svg`<line class="dg-line" x1=${x * U} y1="0" x2=${x * U} y2=${h * U}></line>`)}
    ${Array.from({ length: h + 1 }, (_, y) => svg`<line class="dg-line" x1="0" y1=${y * U} x2=${w * U} y2=${y * U}></line>`)}`;
}

/** The sums that belong to a cell, for screen readers. */
export function describeSums(data: KakuroData, cell: number): string {
  const sums = sumsOf(data);
  return runsOf(data).flatMap((r, i) => (r.cells.includes(cell) ? [t(r.down ? "kaDown" : "kaAcross", { sum: sums[i]!, count: r.cells.length })] : [])).join(", ");
}

export function renderPlay({ data, state, dispatch, theme }: Ctx) {
  const cells = data.rows.join("");
  return digitBoard({
    scope: "ka",
    style: paletteStyle(PALETTE, theme),
    under: ground(data),
    over: lines(data),
    width: widthOf(data),
    height: data.rows.length,
    margin: PAD,
    max: 9,
    label: t("kakuroBoard"),
    data,
    state,
    dispatch,
    given: (cell) => isGiven(data, cell),
    skip: (cell) => cells[cell] === "#",
    peers: (cell) => peersOf(data, cell),
    wrong: mistakes(data, state.cells),
    describe: (cell) => describeSums(data, cell),
  });
}

/** The board without its tap layer; the editor also shows the digits behind the sums. */
export function boardLayers(data: KakuroData, theme: PuzzleTheme | undefined, digits = "", marked: readonly number[] = []) {
  const w = widthOf(data);
  const cells = data.rows.join("");
  return svg`<g class="ka" style=${paletteStyle(PALETTE, theme)}>${ground(data)}${DIGIT_STYLE}
    <g class="ka-hidden">${[...cells].map((c, i) => {
      const shown = c === "." ? digits[i] : c;
      return c === "#" || !shown ? null : digitText(shown, i, w, c === "." ? "" : "given");
    })}</g>
    ${lines(data)}
    ${marked.map((i) => svg`<rect class="dg-differs" x=${(i % w) * U + 12} y=${Math.floor(i / w) * U + 12} width=${U - 24} height=${U - 24} rx="10"></rect>`)}</g>`;
}

// Card preview (M32)
export function renderPreview(data: KakuroData, theme: PuzzleTheme | undefined) {
  return previewSvg([-PAD, -PAD, widthOf(data) * U + 2 * PAD, data.rows.length * U + 2 * PAD], boardLayers(data, theme));
}
