import { html, svg } from "lit-html";
import { live } from "lit-html/directives/live.js";
import { CONFLICT_COLOR, detailOn, fixedOn, mix } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t, tn } from "../../i18n/t.ts";
import { cellBoard } from "../../ui/components/cell-board.ts";
import { iconSvg } from "../../ui/icons.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { TOOL_ICONS } from "../../ui/tool-icons.ts";
import { initState, isOver, isSolved, mineCount, numbersOf, widthOf } from "./logic.ts";
import type { MinesData, MinesMove, MinesState } from "./logic.ts";

type Ctx = PlayContext<MinesData, MinesState, MinesMove>;

const U = 100; // board units per cell
const PAD = 5;

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go.
export const PALETTE: Palette = {
  scope: ".mn",
  vars: {
    "--mn-board": { light: "#f6f0f2", dark: "#211c1f", theme: "board" },
    "--mn-line": { light: "#d6c6cd", dark: "#43383e", theme: "line" },
    "--mn-tile": { light: "#a56a85", dark: "#a8738b", theme: "piece" },
    "--mn-shine": { light: "#b98099", dark: "#bb889f", theme: (c) => mix(c.piece, "#ffffff", 0.18) },
    "--mn-flag": { light: "#ffffff", dark: "#1d0f15", theme: (c) => detailOn(c.piece) },
    "--mn-number": { light: "#3b2430", dark: "#f3e2ea", theme: "figure" },
    "--mn-mine": { light: "#4a4046", dark: "#c9bcc2", theme: "wall" },
    "--mn-hit": { ...CONFLICT_COLOR, theme: (c) => fixedOn(c.board, CONFLICT_COLOR) },
  },
};

const BOARD_STYLE = svg`<style>
  ${paletteCss(PALETTE)}
  .mn-back { fill: var(--mn-board); }
  .mn-line { stroke: var(--mn-line); stroke-width: 3; }
  .mn-tile { fill: var(--mn-tile); }
  .mn-shine { fill: none; stroke: var(--mn-shine); stroke-width: 7; stroke-linecap: round; stroke-linejoin: round; }
  .mn-flag { fill: var(--mn-flag); stroke: var(--mn-flag); stroke-width: 6; stroke-linejoin: round; stroke-linecap: round; }
  .mn-number { fill: var(--mn-number); font: 700 58px/1 var(--kk-font-display, system-ui), system-ui; text-anchor: middle; dominant-baseline: central; }
  .mn-number.low { opacity: 0.78; }
  .mn-mine { fill: var(--mn-mine); stroke: var(--mn-mine); stroke-width: 7; stroke-linecap: round; }
  .mn-hit { fill: var(--mn-hit); opacity: 0.45; }
  .mn-start { fill: none; stroke: var(--mn-number); stroke-width: 6; stroke-dasharray: 12 9; }
  .mn-stuck { fill: none; stroke: var(--mn-hit); stroke-width: 6; stroke-dasharray: 12 9; }
</style>`;

const STYLE = html`<style>
  .mn-mode { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--kk-space-2); width: min(100%, 360px); }
  .board .mn-mode button { min-height: 48px; border: 1px solid var(--kk-line); background: var(--kk-surface-2); color: var(--kk-text); font-weight: 600; }
  .board .mn-mode button[aria-pressed="true"] { border-color: var(--kk-brand); background: var(--kk-brand); color: var(--kk-on-brand, #15171b); }
  .mn-side { display: grid; gap: var(--kk-space-2); justify-items: center; width: 100%; }
  .mn-note { margin: 0; font-weight: 600; font-variant-numeric: tabular-nums; text-align: center; }
  .mn-note.over { color: var(--kk-danger); }
  [inert] .mn-mode { display: none; }
  @media (orientation: landscape) and (max-height: 500px) { .mn-side { width: 270px; } }
</style>`;

const MINE = "M50 22v56M22 50h56M30 30l40 40M70 30 30 70";

/** The board; `cells` as in the state. With `bare`, mines and numbers show everywhere (editor). */
export function boardLayers(data: MinesData, cells: string, theme: PuzzleTheme | undefined, bare = false, stuck: ReadonlySet<number> = new Set()) {
  const w = widthOf(data);
  const h = data.rows.length;
  const numbers = numbersOf(data);
  const mines = data.rows.join("");
  const over = cells.includes("x");
  const content = (c: string, i: number) => {
    const at = `translate(${(i % w) * U} ${Math.floor(i / w) * U})`;
    const mine = mines[i] === "*";
    if (bare ? mine : over && mine && c !== "f") {
      return svg`<g transform=${at}>${c === "x" ? svg`<rect class="mn-hit" x="4" y="4" width="92" height="92" rx="8"></rect>` : null}<circle class="mn-mine" cx="50" cy="50" r="17"></circle><path class="mn-mine" d=${MINE}></path></g>`;
    }
    if (c === "o" || bare) return numbers[i] === 0 ? null : svg`<text class="mn-number ${numbers[i]! < 3 ? "low" : ""}" x=${((i % w) + 0.5) * U} y=${(Math.floor(i / w) + 0.5) * U + 4}>${numbers[i]}</text>`;
    return svg`<g transform=${at}><rect class="mn-tile" x="5" y="5" width="90" height="90" rx="12"></rect><path class="mn-shine" d="M14 72V24q0-10 10-10h48"></path>
      ${c === "f" ? svg`<path class="mn-flag" d="M38 78V26l32 14-32 14"></path>` : null}</g>`;
  };
  const inner = (n: number) => Array.from({ length: n + 1 }, (_, i) => i * U);
  return svg`<g class="mn" style=${paletteStyle(PALETTE, theme)}>${BOARD_STYLE}
    <rect class="mn-back" x=${-PAD} y=${-PAD} width=${w * U + 2 * PAD} height=${h * U + 2 * PAD} rx="10"></rect>
    ${inner(w).map((x) => svg`<line class="mn-line" x1=${x} y1="0" x2=${x} y2=${h * U}></line>`)}${inner(h).map((y) => svg`<line class="mn-line" x1="0" y1=${y} x2=${w * U} y2=${y}></line>`)}
    ${[...cells].map(content)}
    ${bare ? svg`<rect class="mn-start" x=${(data.start % w) * U + 8} y=${Math.floor(data.start / w) * U + 8} width="84" height="84" rx="10"></rect>` : null}
    ${[...stuck].map((i) => svg`<rect class="mn-stuck" x=${(i % w) * U + 8} y=${Math.floor(i / w) * U + 8} width="84" height="84" rx="10"></rect>`)}</g>`;
}

const viewBox = (data: MinesData) => [-PAD, -PAD, widthOf(data) * U + 2 * PAD, data.rows.length * U + 2 * PAD] as const;

/** Whether a tap puts up flags instead of opening; stays on until switched off. Not part of the state. */
let flagging = false;

function setMode(root: Element, on: boolean) {
  flagging = on;
  for (const button of root.querySelectorAll<HTMLElement>(".mn-mode button")) button.setAttribute("aria-pressed", String((button.dataset.act === "flag") === on));
}

export function renderPlay(ctx: Ctx) {
  const { data, state } = ctx;
  const w = widthOf(data);
  const { cells } = state;
  const numbers = numbersOf(data);
  const over = isOver(state);
  const left = mineCount(data) - [...cells].filter((c) => c === "f").length;
  const act = (cell: number, what: MinesMove["act"]) => {
    if (over || (what === "open" && cells[cell] === "f") || (what === "flag" && cells[cell] === "o")) return;
    ctx.dispatch({ cell, act: what });
  };
  const describe = (i: number) => {
    const c = cells[i]!;
    const text = c === "o" ? (numbers[i] === 0 ? t("mnZero") : tn("mnNear", numbers[i]!)) : t(c === "f" ? "mnFlagged" : c === "x" ? "mnMine" : "mnCovered");
    return `${t("geCell", { column: (i % w) + 1, row: Math.floor(i / w) + 1 })}: ${text}`;
  };
  const mode = (what: MinesMove["act"], label: string, icon: "press" | "flag") =>
    html`<button type="button" data-act=${what} aria-pressed=${live(String((what === "flag") === flagging))} @click=${(e: Event) => setMode((e.currentTarget as Element).closest(".mn-play")!, what === "flag")}>${iconSvg(TOOL_ICONS[icon], 20)}${label}</button>`;
  return html`<div class="wrap-board mn-play">
    ${STYLE}
    <svg viewBox=${viewBox(data).join(" ")} role="group" aria-label=${t("minesBoard")}>
      ${boardLayers(data, cells, ctx.theme)}
      ${cellBoard({
        width: w,
        height: data.rows.length,
        unit: U,
        describe,
        // An open number always opens its neighbors; it cannot get a flag.
        onTap: (i) => act(i, flagging && cells[i] !== "o" ? "flag" : "open"),
        onAlt: (i) => act(i, "flag"),
        onKey: (e, i) => {
          if (e.key === "Enter") act(i, "open");
          else if (e.key === " " || e.key.toLowerCase() === "m") act(i, "flag");
          else return false;
          return true;
        },
      })}
    </svg>
    <div class="mn-side">
      <p class="mn-note ${over ? "over" : ""}" role="status">${over ? t("mnOver") : isSolved(data, state) ? t("mnClear") : t("mnLeft", { count: left })}</p>
      <div class="mn-mode" role="group" aria-label=${t("mnMode")}>${mode("open", t("mnOpen"), "press")}${mode("flag", t("mnFlag"), "flag")}</div>
    </div>
  </div>`;
}

// Card preview (M32)
export function renderPreview(data: MinesData, theme: PuzzleTheme | undefined) {
  return previewSvg(viewBox(data), boardLayers(data, initState(data).cells, theme));
}
