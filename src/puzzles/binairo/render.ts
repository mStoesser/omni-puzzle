import { html, svg } from "lit-html";
import { CONFLICT_COLOR, fixedOn, mix } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t, tn } from "../../i18n/t.ts";
import { cellBoard } from "../../ui/components/cell-board.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { conflicts, isGiven } from "./logic.ts";
import type { BinairoData, BinairoMove, BinairoState, Sign } from "./logic.ts";

type Ctx = PlayContext<BinairoData, BinairoState, BinairoMove>;

const U = 100; // board units per cell
const PAD = 5;

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go.
export const PALETTE: Palette = {
  scope: ".bn",
  vars: {
    "--bn-board": { light: "#f4f3ee", dark: "#1e2128", theme: "board" },
    "--bn-line": { light: "#cbc8bd", dark: "#3d424d", theme: "line" },
    "--bn-frame": { light: "#6c7280", dark: "#8d94a3", theme: "wall" },
    "--bn-given": { light: "#e3e1d8", dark: "#2d323c", theme: (c) => mix(c.board, c.wall, 0.16) },
    "--bn-sun": { light: "#b86a00", dark: "#ffc65c", theme: "accent" },
    "--bn-moon": { light: "#274a9e", dark: "#9dbcff", theme: "figure" },
    "--bn-conflict": { ...CONFLICT_COLOR, theme: (c) => fixedOn(c.board, CONFLICT_COLOR) },
  },
};

const BOARD_STYLE = svg`<style>
  ${paletteCss(PALETTE)}
  .bn-back { fill: var(--bn-board); stroke: var(--bn-frame); stroke-width: 6; }
  .bn-given { fill: var(--bn-given); }
  .bn-line { stroke: var(--bn-line); stroke-width: 3; }
  .bn-sun circle { fill: var(--bn-sun); }
  .bn-sun path { stroke: var(--bn-sun); stroke-width: 7; stroke-linecap: round; }
  .bn-moon { fill: var(--bn-moon); }
  .bn-wrong { stroke: var(--bn-conflict); stroke-width: 7; stroke-linecap: round; }
</style>`;

const STYLE = html`<style>
  .board .bn-svg { width: min(100%, 560px, 60dvh); height: auto; }
  .play-full .board .bn-svg { max-height: 100%; }
</style>`;

const RAYS = Array.from({ length: 8 }, (_, i) => {
  const [c, s] = [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)];
  return `M${(50 + 28 * c).toFixed(1)} ${(50 + 28 * s).toFixed(1)}L${(50 + 36 * c).toFixed(1)} ${(50 + 36 * s).toFixed(1)}`;
}).join("");

/** A sign on a 100×100 field. */
function sign(c: string, x: number, y: number) {
  const at = `translate(${x} ${y})`;
  if (c === "0") return svg`<g class="bn-sun" transform=${at}><circle cx="50" cy="50" r="19"></circle><path d=${RAYS}></path></g>`;
  if (c === "1") return svg`<path class="bn-moon" transform=${at} d="M80 59A32 32 0 1 1 41 20a26 26 0 0 0 39 39z"></path>`;
  return null;
}

/** The board without its tap layer; also for the editor and the card preview. */
export function boardLayers(data: BinairoData, cells: string, theme: PuzzleTheme | undefined) {
  const n = data.rows.length;
  const at = (i: number) => ({ x: (i % n) * U, y: Math.floor(i / n) * U });
  const inner = Array.from({ length: n - 1 }, (_, i) => (i + 1) * U);
  return svg`<g class="bn" style=${paletteStyle(PALETTE, theme)}>${BOARD_STYLE}
    <rect class="bn-back" width=${n * U} height=${n * U} rx="10"></rect>
    ${[...cells].map((_, i) => (isGiven(data, i) ? svg`<rect class="bn-given" x=${at(i).x + 4} y=${at(i).y + 4} width=${U - 8} height=${U - 8} rx="8"></rect>` : null))}
    ${inner.map((p) => svg`<line class="bn-line" x1=${p} y1="4" x2=${p} y2=${n * U - 4}></line><line class="bn-line" x1="4" y1=${p} x2=${n * U - 4} y2=${p}></line>`)}
    ${[...cells].map((c, i) => sign(c, at(i).x, at(i).y))}
    ${[...conflicts(cells, n)].map((i) => svg`<line class="bn-wrong" x1=${at(i).x + 26} y1=${at(i).y + 91} x2=${at(i).x + 74} y2=${at(i).y + 91}></line>`)}</g>`;
}

const viewBox = (data: BinairoData) => [-PAD, -PAD, data.rows.length * U + 2 * PAD, data.rows.length * U + 2 * PAD] as const;

const NEXT: Record<string, Sign> = { ".": "0", "0": "1", "1": "." };
const NAMES = { ".": "bnEmpty", "0": "bnSun", "1": "bnMoon" } as const;
export const signName = (c: string) => t(NAMES[c as Sign]);

const KEYS: Record<string, Sign> = { "1": "0", s: "0", "2": "1", m: "1", "0": ".", Backspace: ".", Delete: "." };

export function renderPlay(ctx: Ctx) {
  const { data, state } = ctx;
  const n = data.rows.length;
  const { cells } = state;
  const wrong = conflicts(cells, n);
  const open = [...cells].filter((c) => c === ".").length;
  const enter = (cell: number, to: Sign) => {
    if (!isGiven(data, cell) && cells[cell] !== to) ctx.dispatch({ cell, sign: to });
  };
  return html`${STYLE}<svg class="bn-svg" viewBox=${viewBox(data).join(" ")} role="group" aria-label=${t("binairoBoard")}>
      ${boardLayers(data, cells, ctx.theme)}
      ${cellBoard({
        width: n,
        height: n,
        unit: U,
        describe: (i) =>
          `${t("geCell", { column: (i % n) + 1, row: Math.floor(i / n) + 1 })}: ${signName(cells[i]!)}${isGiven(data, i) ? `, ${t("bnGiven")}` : ""}${wrong.has(i) ? `, ${t("bnWrong")}` : ""}`,
        onTap: (i) => enter(i, NEXT[cells[i]!]!),
        onAlt: (i) => enter(i, cells[i] === "1" ? "." : "1"),
        onKey: (e, i) => {
          const to = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
          if (to !== undefined) enter(i, to);
          return to !== undefined;
        },
      })}
    </svg>
    <p class="visually-hidden" aria-live="polite">${wrong.size > 0 ? t("bnConflict") : tn("sdOpen", open)}</p>`;
}

// Card preview (M32)
export function renderPreview(data: BinairoData, theme: PuzzleTheme | undefined) {
  return previewSvg(viewBox(data), boardLayers(data, data.rows.join(""), theme));
}
