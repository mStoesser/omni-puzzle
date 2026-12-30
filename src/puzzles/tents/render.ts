import { html, svg } from "lit-html";
import { CONFLICT_COLOR, fixedOn, mix } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t, tn } from "../../i18n/t.ts";
import { cellBoard } from "../../ui/components/cell-board.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { conflicts, counts, widthOf } from "./logic.ts";
import type { Mark, TentsData, TentsMove, TentsState } from "./logic.ts";

type Ctx = PlayContext<TentsData, TentsState, TentsMove>;

const U = 100; // board units per cell
/** Room for the numbers left of and above the board. */
export const EDGE = 70;

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go.
export const PALETTE: Palette = {
  scope: ".tn",
  vars: {
    "--tn-board": { light: "#eef5e2", dark: "#20291d", theme: "board" },
    "--tn-line": { light: "#c3d3ab", dark: "#3d4b36", theme: "line" },
    "--tn-tree": { light: "#3f7a35", dark: "#7fbf6c", theme: "wall" },
    "--tn-trunk": { light: "#7a5633", dark: "#a98055", theme: (c) => mix(c.wall, c.board, 0.35) },
    "--tn-tent": { light: "#c2562a", dark: "#ff9d6e", theme: "piece" },
    "--tn-door": { light: "#7f3413", dark: "#7a3a1c", theme: (c) => mix(c.piece, c.board, 0.6) },
    "--tn-number": { light: "#26331f", dark: "#e9f2e2", theme: "figure" },
    "--tn-meadow": { light: "#6f9447", dark: "#8fb86a", theme: "accent" },
    "--tn-conflict": { ...CONFLICT_COLOR, theme: (c) => fixedOn(c.board, CONFLICT_COLOR) },
  },
};

const BOARD_STYLE = svg`<style>
  ${paletteCss(PALETTE)}
  .tn-back { fill: var(--tn-board); }
  .tn-line { stroke: var(--tn-line); stroke-width: 3; }
  .tn-crown { fill: var(--tn-tree); }
  .tn-trunk { fill: var(--tn-trunk); }
  .tn-tent { fill: var(--tn-tent); }
  .tn-door { fill: var(--tn-door); }
  .tn-meadow { stroke: var(--tn-meadow); stroke-width: 7; stroke-linecap: round; fill: none; }
  .tn-wrong { fill: none; stroke: var(--tn-conflict); stroke-width: 7; stroke-dasharray: 14 9; }
  .tn-number { font: 700 46px/1 var(--kk-font-display, system-ui), system-ui; text-anchor: middle; dominant-baseline: central; fill: var(--tn-number); }
  .tn-number.done { opacity: 0.4; }
  .tn-number.over { fill: var(--tn-conflict); text-decoration: underline; }
</style>`;

const STYLE = html`<style>
  .board .tn-svg { width: min(100%, 560px, 60dvh); height: auto; }
  .play-full .board .tn-svg { max-height: 100%; }
</style>`;

function piece(c: string, cell: number, width: number) {
  if (c === ".") return null;
  const at = `translate(${(cell % width) * U} ${Math.floor(cell / width) * U})`;
  if (c === "T") {
    return svg`<g transform=${at}><path class="tn-trunk" d="M44 62h12v26H44z"></path><path class="tn-crown" d="M50 10a22 22 0 0 0-20 31A20 20 0 0 0 36 72h28a20 20 0 0 0 6-31A22 22 0 0 0 50 10z"></path></g>`;
  }
  if (c === "A") return svg`<g transform=${at}><path class="tn-tent" d="M50 16 12 84h76z"></path><path class="tn-door" d="M50 42 34 84h32z"></path></g>`;
  return svg`<path class="tn-meadow" transform=${at} d="M36 60q4-10 2-16M50 60V40M64 60q-4-10-2-16"></path>`;
}

/** The board with its numbers, without tap layer; also for the editor and the card preview. */
export function boardLayers(data: TentsData, cells: string, theme: PuzzleTheme | undefined) {
  const w = widthOf(data);
  const h = data.rows.length;
  const now = counts(cells, w);
  const number = (wanted: number, have: number, x: number, y: number) =>
    svg`<text class="tn-number ${have > wanted ? "over" : have === wanted ? "done" : ""}" x=${x} y=${y}>${wanted}</text>`;
  return svg`<g class="tn" style=${paletteStyle(PALETTE, theme)}>${BOARD_STYLE}
    <rect class="tn-back" x=${-EDGE} y=${-EDGE} width=${w * U + EDGE + 6} height=${h * U + EDGE + 6} rx="12"></rect>
    ${Array.from({ length: w + 1 }, (_, i) => svg`<line class="tn-line" x1=${i * U} y1="0" x2=${i * U} y2=${h * U}></line>`)}
    ${Array.from({ length: h + 1 }, (_, i) => svg`<line class="tn-line" x1="0" y1=${i * U} x2=${w * U} y2=${i * U}></line>`)}
    ${data.down.map((n, x) => number(n, now.down[x]!, (x + 0.5) * U, -EDGE / 2 + 4))}
    ${data.across.map((n, y) => number(n, now.across[y]!, -EDGE / 2, (y + 0.5) * U + 4))}
    ${[...cells].map((c, i) => piece(c, i, w))}
    ${[...conflicts(cells, w)].map((i) => svg`<rect class="tn-wrong" x=${(i % w) * U + 7} y=${Math.floor(i / w) * U + 7} width=${U - 14} height=${U - 14} rx="10"></rect>`)}</g>`;
}

const viewBox = (data: TentsData) => [-EDGE, -EDGE, widthOf(data) * U + EDGE + 6, data.rows.length * U + EDGE + 6] as const;

const NEXT: Record<string, Mark> = { ".": "A", A: "x", x: "." };

const NAMES = { ".": "tnOpen", A: "tnTent", x: "tnMeadow", T: "tnTree" } as const;

export function describeCell(cells: string, cell: number, width: number): string {
  return `${t("geCell", { column: (cell % width) + 1, row: Math.floor(cell / width) + 1 })}: ${t(NAMES[cells[cell] as keyof typeof NAMES])}`;
}

export function renderPlay(ctx: Ctx) {
  const { data, state } = ctx;
  const w = widthOf(data);
  const { cells } = state;
  const left = data.across.reduce((a, b) => a + b, 0) - [...cells].filter((c) => c === "A").length;
  const mark = (list: readonly number[], to: Mark) => ctx.dispatch({ cells: [...list], mark: to });
  return html`${STYLE}<svg class="tn-svg" viewBox=${viewBox(data).join(" ")} role="group" aria-label=${t("tentsBoard")}>
      ${boardLayers(data, cells, ctx.theme)}
      ${cellBoard({
        width: w,
        height: data.rows.length,
        unit: U,
        describe: (i) => `${describeCell(cells, i, w)}. ${t("tnNumbers", { row: data.across[Math.floor(i / w)]!, column: data.down[i % w]! })}`,
        onTap: (i) => cells[i] !== "T" && mark([i], NEXT[cells[i]!]!),
        onAlt: (i) => cells[i] !== "T" && mark([i], cells[i] === "x" ? "." : "x"),
        // Dragging marks meadow; begun on a marked cell it clears the marks again.
        onStroke: (list) => {
          const to = cells[list[0]!] === "x" ? "." : "x";
          const from = to === "x" ? "." : "x";
          const hit = list.filter((i) => cells[i] === from);
          if (hit.length > 0) mark(hit, to);
        },
        onKey: (e, i) => {
          const to = { a: "A", t: "A", z: "A", x: "x", Backspace: ".", Delete: "." }[e.key.length === 1 ? e.key.toLowerCase() : e.key] as Mark | undefined;
          if (to === undefined) return false;
          if (cells[i] !== "T" && cells[i] !== to) mark([i], to);
          return true;
        },
      })}
    </svg>
    <p class="visually-hidden" aria-live="polite">${conflicts(cells, w).size > 0 ? t("tnConflict") : tn("tnLeft", Math.max(0, left))}</p>`;
}

// Card preview (M32)
export function renderPreview(data: TentsData, theme: PuzzleTheme | undefined) {
  return previewSvg(viewBox(data), boardLayers(data, data.rows.join("").replaceAll("A", "."), theme));
}
