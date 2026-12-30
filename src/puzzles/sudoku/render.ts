import { html, svg } from "lit-html";
import type { SVGTemplateResult } from "lit-html";
import { live } from "lit-html/directives/live.js";
import { fixedOn, mix } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t, tn } from "../../i18n/t.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { icon, iconSvg } from "../../ui/icons.ts";
import { previewSvg } from "../../ui/preview.ts";
import { TOOL_ICONS } from "../../ui/tool-icons.ts";
import { BOXES, conflicts, geometry, isGiven } from "./logic.ts";
import type { SudokuData, SudokuMove, SudokuState } from "./logic.ts";
import { CONFLICT_COLOR } from "./rules.ts";

type Ctx = PlayContext<SudokuData, SudokuState, SudokuMove>;

const U = 100; // board units per cell

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go.
export const PALETTE: Palette = {
  scope: ".sd",
  vars: {
    "--sd-board": { light: "#f6f3ec", dark: "#1f2228", theme: "board" },
    "--sd-line": { light: "#cfc8b9", dark: "#3f444f", theme: "line" },
    "--sd-given": { light: "#23262c", dark: "#eceef2", theme: "piece" },
    "--sd-own": { light: "#2456b8", dark: "#8db8ff", theme: "figure" },
    "--sd-note": { light: "#5d6b86", dark: "#9aa9c4", theme: (c) => mix(c.figure, c.board, 0.25) },
    "--sd-peer": { light: "#e9e4d8", dark: "#292d35", theme: (c) => mix(c.board, c.piece, 0.08) },
    "--sd-same": { light: "#d3ddef", dark: "#33415c", theme: (c) => mix(c.board, c.figure, 0.2) },
    "--sd-selected": { light: "#b9cdf0", dark: "#41598a", theme: (c) => mix(c.board, c.figure, 0.35) },
    "--sd-conflict": { ...CONFLICT_COLOR, theme: (c) => fixedOn(c.board, CONFLICT_COLOR) },
  },
};

// The board itself; also used in the card preview and the editor.
const BOARD_STYLE = svg`<style>
  ${paletteCss(PALETTE)}
  .sd-back { fill: var(--sd-board); }
  .sd-line { stroke: var(--sd-line); stroke-width: 3; }
  .sd-line.box { stroke: var(--sd-given); stroke-width: 6; stroke-linecap: square; }
  .sd-digit { fill: var(--sd-own); font: 600 62px/1 var(--kk-font-display, system-ui), system-ui; text-anchor: middle;
              dominant-baseline: central; pointer-events: none; }
  .sd-digit.given { fill: var(--sd-given); font-weight: 700; }
  .sd-digit.conflict { fill: var(--sd-conflict); text-decoration: underline; }
</style>`;

const STYLE = html`<style>
  .sd.play { display: flex; flex-wrap: wrap; gap: var(--kk-space-3, 12px); justify-content: center; align-items: center; width: 100%; }
  .sd-grid { width: min(100%, 560px, 56dvh); height: auto; border-radius: 8px; }
  .sd-cell { cursor: pointer; outline: none; stroke: none; }
  .sd-cell rect { fill: transparent; }
  .sd-cell[data-mark="peer"] rect { fill: var(--sd-peer); }
  .sd-cell[data-mark="same"] rect { fill: var(--sd-same); }
  .sd-cell[data-mark="selected"] rect { fill: var(--sd-selected); }
  .sd-cell:focus-visible rect { stroke: var(--focus); stroke-width: 8; }
  .sd-note { fill: var(--sd-note); font: 600 27px/1 var(--kk-font-display, system-ui), system-ui; text-anchor: middle;
             dominant-baseline: central; pointer-events: none; }
  .sd-lines { pointer-events: none; }
  /* Up to six digits in a row; below or beside them notes and eraser. */
  .sd-pad { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); width: min(100%, 400px); gap: var(--kk-space-2, 8px); margin: 0; padding: 0; border: 0; }
  .board .sd-pad button { grid-column: span 2; min-width: 0; min-height: 48px; padding: 0; border: 1px solid var(--kk-line); border-radius: var(--kk-radius-lg, 12px);
                   background: var(--kk-surface-2); color: var(--kk-text); font: 700 22px/1 var(--kk-font-display, system-ui); }
  .board .sd-pad button.wide { grid-column: span 3; display: grid; gap: 2px; place-items: center; align-content: center; font-size: 12px; }
  .board .sd-pad.few button.wide { grid-column: span 6; }
  .board .sd-pad.four button:not(.wide) { grid-column: span 3; }
  [inert] .sd-pad { display: none; } /* the solution, played in the editor */
  .sd-pad button.full { opacity: 0.45; }
  .board .sd-pad button[aria-pressed="true"] { border-color: var(--kk-brand); background: var(--kk-brand); color: var(--kk-on-brand, #15171b); }
  /* A phone on its side: the digits beside the board. */
  @media (orientation: landscape) and (max-height: 500px) {
    .sd.play { flex-wrap: nowrap; }
    .sd-grid { width: calc(100dvh - 90px); }
    .sd-pad { grid-template-columns: repeat(6, 28px); width: auto; }
    .board .sd-pad.few button.wide { grid-column: span 3; }
    .board .sd-pad button { min-height: 44px; }
  }
</style>`;

const place = (cell: number, n: number) => ({ x: cell % n, y: Math.floor(cell / n) });

function gridLines(n: number) {
  const { w, h } = BOXES[n]!;
  const thin: SVGTemplateResult[] = [];
  const thick: SVGTemplateResult[] = [];
  for (let i = 0; i <= n; i++) {
    (i % w === 0 ? thick : thin).push(svg`<line class="sd-line ${i % w === 0 ? "box" : ""}" x1=${i * U} y1="0" x2=${i * U} y2=${n * U}></line>`);
    (i % h === 0 ? thick : thin).push(svg`<line class="sd-line ${i % h === 0 ? "box" : ""}" x1="0" y1=${i * U} x2=${n * U} y2=${i * U}></line>`);
  }
  return svg`<g class="sd-lines">${thin}${thick}</g>`;
}

function digit(c: string, cell: number, n: number, kind: string) {
  const { x, y } = place(cell, n);
  return svg`<text class="sd-digit ${kind}" x=${(x + 0.5) * U} y=${(y + 0.5) * U + 3}>${c}</text>`;
}

/** The small digits, each at its own place: three in a row. */
function noteDigits(bits: number, cell: number, n: number) {
  const { x, y } = place(cell, n);
  const rows = Math.ceil(n / 3);
  return Array.from({ length: n }, (_, i) => i).filter((i) => (bits & (1 << (i + 1))) !== 0).map(
    (i) => svg`<text class="sd-note" x=${x * U + 20 + (i % 3) * 30} y=${y * U + (Math.floor(i / 3) + 0.5) * (92 / rows) + 5}>${i + 1}</text>`,
  );
}

const PAD = 4;
const viewBox = (n: number) => [-PAD, -PAD, n * U + 2 * PAD, n * U + 2 * PAD] as const;

// --- Playing: choose a cell, then a digit. The chosen cell is not part of the state, it only belongs to this puzzle. ---

let selected: { data: SudokuData; cell: number } | null = null;
/** Small digits instead of real ones; stays on until switched off. */
let noting = false;

/** What was drawn last, to notice digits that did not come from the pad: a hint, undo and redo choose their cell. */
let drawn: { data: SudokuData; cells: string } | null = null;

function followChange({ data, state }: Ctx) {
  if (drawn?.data === data && drawn.cells !== state.cells) {
    const changed = [...state.cells].flatMap((c, i) => (c === drawn!.cells[i] ? [] : [i]));
    if (changed.length === 1) selected = { data, cell: changed[0]! };
  }
  drawn = { data, cells: state.cells };
}

const selectedIn = (data: SudokuData) => (selected?.data === data ? selected.cell : null);

/** How a cell is highlighted: the chosen one, the same digit elsewhere, or the same row, column and box. */
function markOf(ctx: Ctx, cell: number): string {
  const { cells } = ctx.state;
  const chosen = selectedIn(ctx.data);
  if (chosen === null) return "none";
  if (cell === chosen) return "selected";
  if (cells[chosen] !== "." && cells[cell] === cells[chosen]) return "same";
  return geometry(ctx.data.rows.length).peers[chosen]!.includes(cell) ? "peer" : "none";
}

function select(root: Element, ctx: Ctx, cell: number, focus: boolean) {
  selected = { data: ctx.data, cell };
  for (const element of root.querySelectorAll<SVGElement>(".sd-cell")) {
    const i = Number(element.getAttribute("data-i"));
    element.setAttribute("data-mark", markOf(ctx, i));
    element.setAttribute("tabindex", i === cell ? "0" : "-1");
    if (focus && i === cell) element.focus({ preventScroll: true });
  }
}

export function renderPlay(ctx: Ctx) {
  const { data, state } = ctx;
  const n = data.rows.length;
  followChange(ctx);
  const wrong = conflicts(state.cells, n);
  const open = [...state.cells].filter((c) => c === ".").length;
  const inTabOrder = selectedIn(data) ?? 0;
  const enter = (move: Omit<SudokuMove, "cell">) => {
    const cell = selectedIn(data);
    if (cell !== null) ctx.dispatch({ cell, ...move });
  };
  const press = (d: number) => {
    const cell = selectedIn(data);
    if (cell === null) return;
    if (noting) enter({ digit: d, note: true });
    else enter({ digit: state.cells[cell] === String(d) ? 0 : d }); // the same digit again clears the cell
  };
  // Keeps the focus on the cell, so the arrow keys go on working after a click on a digit.
  const keepFocus = (e: Event) => e.preventDefault();
  return html`
    <div class="sd play" style=${paletteStyle(PALETTE, ctx.theme)} @keydown=${(e: KeyboardEvent) => keydown(e, ctx, press)}>
      ${STYLE}
      <svg class="sd-grid" viewBox=${viewBox(n).join(" ")} role="group" aria-label=${t("sudokuBoard")}>
        ${BOARD_STYLE}<rect class="sd-back" width=${n * U} height=${n * U}></rect>
        ${[...state.cells].map((c, i) => {
          const given = isGiven(data, i);
          const { x, y } = place(i, n);
          return svg`<g
            class="sd-cell"
            data-i=${i}
            data-mark=${live(markOf(ctx, i))}
            role="button"
            tabindex=${live(i === inTabOrder ? "0" : "-1")}
            aria-label=${`${t("sdCell", { column: x + 1, row: y + 1 })}: ${describe(ctx, i, given, wrong.has(i))}`}
            @pointerdown=${(e: PointerEvent) => e.isPrimary && e.button === 0 && select(rootOf(e), ctx, i, false)}
            @focus=${(e: FocusEvent) => selectedIn(data) !== i && select(rootOf(e), ctx, i, false)}
          ><rect x=${x * U} y=${y * U} width=${U} height=${U}></rect>
            ${c === "." ? noteDigits(state.notes[i]!, i, n) : digit(c, i, n, `${given ? "given" : ""} ${wrong.has(i) ? "conflict" : ""}`)}</g>`;
        })}
        ${gridLines(n)}
      </svg>
      <div class="sd-pad ${n < 9 ? "few" : ""} ${n === 4 ? "four" : ""}" role="group" aria-label=${t("sdDigits")} @pointerdown=${keepFocus} @mousedown=${keepFocus}>
        ${Array.from({ length: n }, (_, i) => {
          const left = n - [...state.cells].filter((c) => c === String(i + 1)).length;
          return html`<button type="button" class=${left <= 0 ? "full" : ""} aria-label=${left <= 0 ? t("sdDigitDone", { digit: i + 1 }) : tn("sdDigitLeft", left, { digit: i + 1 })} @click=${() => press(i + 1)}>${i + 1}</button>`;
        })}
        <button type="button" class="wide sd-notes" aria-pressed=${live(noting ? "true" : "false")} @click=${(e: Event) => toggleNotes(rootOf(e))}>${icon("pencil", 20)}${t("sdNotes")}</button>
        <button type="button" class="wide" @click=${() => enter({ digit: 0 })}>${iconSvg(TOOL_ICONS.erase, 20)}${t("sdErase")}</button>
      </div>
      <p class="visually-hidden" aria-live="polite">${wrong.size > 0 ? t("sdConflict") : tn("sdOpen", open)}</p>
    </div>
  `;
}

const rootOf = (e: Event) => (e.currentTarget as Element).closest(".sd")!;

function toggleNotes(root: Element) {
  noting = !noting;
  root.querySelector(".sd-notes")?.setAttribute("aria-pressed", noting ? "true" : "false");
}

/** What is in a cell, for screen readers. */
function describe(ctx: Ctx, cell: number, given: boolean, wrong: boolean): string {
  const c = ctx.state.cells[cell]!;
  if (c !== ".") return t(given ? "sdGiven" : wrong ? "sdOwnConflict" : "sdOwn", { digit: c });
  const notes = Array.from({ length: ctx.data.rows.length }, (_, i) => i + 1).filter((d) => (ctx.state.notes[cell]! & (1 << d)) !== 0);
  return notes.length > 0 ? t("sdNoted", { digits: notes.join(", ") }) : t("sdEmpty");
}

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Arrow keys choose a cell, digits fill it (with Shift: a note), Backspace, Delete or 0 clear it, N switches notes. */
function keydown(e: KeyboardEvent, ctx: Ctx, press: (digit: number) => void) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const n = ctx.data.rows.length;
  const root = e.currentTarget as Element;
  const cell = selectedIn(ctx.data);
  const arrow = ARROWS[e.key];
  // With Shift the key is "!" or similar, so look at the key's place.
  const typed = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1] ?? (/^\d$/.test(e.key) ? e.key : null);
  if (arrow) {
    const from = place(cell ?? 0, n);
    const x = from.x + (cell === null ? 0 : arrow[0]);
    const y = from.y + (cell === null ? 0 : arrow[1]);
    if (x >= 0 && y >= 0 && x < n && y < n) select(root, ctx, y * n + x, true);
  } else if (typed !== null && Number(typed) >= 1 && Number(typed) <= n) {
    if (e.shiftKey && cell !== null) ctx.dispatch({ cell, digit: Number(typed), note: true });
    else press(Number(typed));
  } else if (typed === "0" || e.key === "Backspace" || e.key === "Delete") {
    if (cell !== null) ctx.dispatch({ cell, digit: 0 });
  } else if (e.key.toLowerCase() === "n") {
    toggleNotes(root);
  } else {
    return;
  }
  e.preventDefault();
}

/** The board without its tap layer, for the editor; `marked` cells get a dashed frame. */
export function editorLayers(data: SudokuData, marked: ReadonlySet<number>, theme: PuzzleTheme | undefined) {
  const n = data.rows.length;
  const cells = data.rows.join("");
  const wrong = conflicts(cells, n);
  return svg`<g class="sd" style=${paletteStyle(PALETTE, theme)}>${BOARD_STYLE}
    <style>.sd-differs { fill: none; stroke: var(--sd-conflict); stroke-width: 6; stroke-dasharray: 14 10; }</style>
    <rect class="sd-back" width=${n * U} height=${n * U}></rect>
    ${[...cells].map((c, i) => (c === "." ? null : digit(c, i, n, `given ${wrong.has(i) ? "conflict" : ""}`)))}
    ${gridLines(n)}
    ${[...marked].map((i) => svg`<rect class="sd-differs" x=${place(i, n).x * U + 12} y=${place(i, n).y * U + 12} width=${U - 24} height=${U - 24} rx="10"></rect>`)}</g>`;
}

// Card preview (M32)
export function renderPreview(data: SudokuData, theme: PuzzleTheme | undefined) {
  const n = data.rows.length;
  return previewSvg(viewBox(n), editorLayers(data, new Set(), theme));
}
