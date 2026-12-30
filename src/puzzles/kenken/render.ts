import { svg } from "lit-html";
import type { SVGTemplateResult } from "lit-html";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import { DIGIT_STYLE, DIGIT_VARS, digitBoard, digitText } from "../../ui/components/digit-board.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { cagesOf, mistakes, peersOf } from "./logic.ts";
import type { KenKenData, KenKenMove, KenKenState } from "./logic.ts";

type Ctx = PlayContext<KenKenData, KenKenState, KenKenMove>;

const U = 100; // board units per cell
const PAD = 4;
const TOP = 28; // height of the results in the corner

// Colors per role (M29): those of every board with digits.
export const PALETTE: Palette = { scope: ".ke", vars: DIGIT_VARS };

const COLORS = svg`<style>
  ${paletteCss(PALETTE)}
  .ke-clue { fill: var(--dg-given); font: 700 25px/1 var(--kk-font-display, system-ui), system-ui; dominant-baseline: central; }
  .ke-hidden .dg-digit { opacity: 0.55; }
</style>`;

const SIGNS: Record<string, string> = { "+": "+", "-": "−", "*": "×", "/": "÷" };

export const clueText = (clue: string) => clue.replace(/[-+*/]$/, (op) => SIGNS[op]!);

/** Thin lines everywhere, thick ones around the cages, and the results. */
function cageLayer(data: KenKenData) {
  const n = data.cages.length;
  const cells = data.cages.join("");
  const thin: SVGTemplateResult[] = [];
  const thick: SVGTemplateResult[] = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const c = cells[y * n + x];
      const line = (same: boolean, x2: number, y2: number, x1: number, y1: number) =>
        (same ? thin : thick).push(svg`<line class="dg-line ${same ? "" : "thick"}" x1=${x1 * U} y1=${y1 * U} x2=${x2 * U} y2=${y2 * U}></line>`);
      if (x > 0) line(cells[y * n + x - 1] === c, x, y + 1, x, y);
      if (y > 0) line(cells[(y - 1) * n + x] === c, x + 1, y, x, y);
    }
  }
  return svg`${thin}${thick}
    <rect class="dg-line thick" fill="none" width=${n * U} height=${n * U}></rect>
    ${cagesOf(data).map(({ cells: [first] }, i) => svg`<text class="ke-clue" x=${(first! % n) * U + 9} y=${Math.floor(first! / n) * U + 21}>${clueText(data.clues[i]!)}</text>`)}`;
}

const ground = (n: number) => svg`${COLORS}<rect class="dg-back" width=${n * U} height=${n * U}></rect>`;

export function renderPlay({ data, state, dispatch, theme }: Ctx) {
  const n = data.cages.length;
  const cages = cagesOf(data);
  return digitBoard({
    scope: "ke",
    style: paletteStyle(PALETTE, theme),
    under: ground(n),
    over: cageLayer(data),
    width: n,
    height: n,
    margin: PAD,
    max: n,
    label: t("kenkenBoard"),
    data,
    state,
    dispatch,
    given: () => false,
    peers: (cell) => peersOf(cell, n),
    wrong: mistakes(data, state.cells),
    times: n,
    top: TOP,
    describe: (cell) => {
      const i = cages.findIndex((c) => c.cells.includes(cell));
      return t("keCage", { clue: clueText(data.clues[i]!), count: cages[i]!.cells.length });
    },
  });
}

/** The board without its tap layer; the editor also shows the digits behind the results. */
export function boardLayers(data: KenKenData, theme: PuzzleTheme | undefined, digits = "", marked: ReadonlySet<number> = new Set()) {
  const n = data.cages.length;
  return svg`<g class="ke" style=${paletteStyle(PALETTE, theme)}>${ground(n)}${DIGIT_STYLE}
    <g class="ke-hidden">${[...digits].map((c, i) => digitText(c, i, n, "", TOP))}</g>
    ${cageLayer(data)}
    ${[...marked].map((i) => svg`<rect class="dg-differs" x=${(i % n) * U + 12} y=${Math.floor(i / n) * U + 12} width=${U - 24} height=${U - 24} rx="10"></rect>`)}</g>`;
}

// Card preview (M32)
export function renderPreview(data: KenKenData, theme: PuzzleTheme | undefined) {
  const n = data.cages.length;
  return previewSvg([-PAD, -PAD, n * U + 2 * PAD, n * U + 2 * PAD], boardLayers(data, theme));
}
