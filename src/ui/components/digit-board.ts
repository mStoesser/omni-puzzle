import { html, svg } from "lit-html";
import { live } from "lit-html/directives/live.js";
import type { DigitMove, DigitState } from "../../core/digit-grid.ts";
import { CONFLICT_COLOR, fixedOn, mix } from "../../core/puzzle-theme.ts";
import { t, tn } from "../../i18n/t.ts";
import { icon, iconSvg } from "../icons.ts";
import type { PaletteVar } from "../palette.ts";
import { TOOL_ICONS } from "../tool-icons.ts";

// Board with digits, notes and a pad (moved out of Sudoku in M73): choose a cell, then a digit. The puzzle draws its
// lines and marks over the digits and says which cells belong together.

/** Board units per cell. */
export const DIGIT_CELL = 100;
const U = DIGIT_CELL;

/** Colors for the PALETTE of a puzzle with digits; "conflict" needs CONFLICT_COLOR in the rules' themeFixed. */
export const DIGIT_VARS: Record<string, PaletteVar> = {
  "--dg-board": { light: "#f6f3ec", dark: "#1f2228", theme: "board" },
  "--dg-line": { light: "#cfc8b9", dark: "#3f444f", theme: "line" },
  "--dg-given": { light: "#23262c", dark: "#eceef2", theme: "piece" },
  "--dg-own": { light: "#2456b8", dark: "#8db8ff", theme: "figure" },
  "--dg-note": { light: "#5d6b86", dark: "#9aa9c4", theme: (c) => mix(c.figure, c.board, 0.25) },
  "--dg-peer": { light: "#e9e4d8", dark: "#292d35", theme: (c) => mix(c.board, c.piece, 0.08) },
  "--dg-same": { light: "#d3ddef", dark: "#33415c", theme: (c) => mix(c.board, c.figure, 0.2) },
  "--dg-selected": { light: "#b9cdf0", dark: "#41598a", theme: (c) => mix(c.board, c.figure, 0.35) },
  "--dg-conflict": { ...CONFLICT_COLOR, theme: (c) => fixedOn(c.board, CONFLICT_COLOR) },
};

/** The board itself; also for the card preview and the editor. */
export const DIGIT_STYLE = svg`<style>
  .dg-back { fill: var(--dg-board); }
  .dg-line { stroke: var(--dg-line); stroke-width: 3; }
  .dg-line.thick { stroke: var(--dg-given); stroke-width: 6; stroke-linecap: square; }
  .dg-digit { fill: var(--dg-own); font: 600 62px/1 var(--kk-font-display, system-ui), system-ui; text-anchor: middle;
              dominant-baseline: central; pointer-events: none; }
  .dg-digit.given { fill: var(--dg-given); font-weight: 700; }
  .dg-digit.conflict { fill: var(--dg-conflict); text-decoration: underline; }
  .dg-differs { fill: none; stroke: var(--dg-conflict); stroke-width: 6; stroke-dasharray: 14 10; }
</style>`;

const STYLE = html`<style>
  .dg-play { display: flex; flex-wrap: wrap; gap: var(--kk-space-3, 12px); justify-content: center; align-items: center; width: 100%; }
  .dg-grid { width: min(100%, 560px, 56dvh); height: auto; border-radius: 8px; }
  .dg-cell { cursor: pointer; outline: none; stroke: none; }
  .dg-cell rect { fill: transparent; }
  .dg-cell[data-mark="peer"] rect { fill: var(--dg-peer); }
  .dg-cell[data-mark="same"] rect { fill: var(--dg-same); }
  .dg-cell[data-mark="selected"] rect { fill: var(--dg-selected); }
  .dg-cell:focus-visible rect { stroke: var(--focus); stroke-width: 8; }
  .dg-note { fill: var(--dg-note); font: 600 27px/1 var(--kk-font-display, system-ui), system-ui; text-anchor: middle;
             dominant-baseline: central; pointer-events: none; }
  .dg-over { pointer-events: none; }
  /* Up to six digits in a row; below or beside them notes and eraser. */
  .dg-pad { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); width: min(100%, 400px); gap: var(--kk-space-2, 8px); margin: 0; padding: 0; border: 0; }
  .board .dg-pad button { grid-column: span 2; min-width: 0; min-height: 48px; padding: 0; border: 1px solid var(--kk-line); border-radius: var(--kk-radius-lg, 12px);
                   background: var(--kk-surface-2); color: var(--kk-text); font: 700 22px/1 var(--kk-font-display, system-ui); }
  .board .dg-pad button.wide { grid-column: span 3; display: grid; gap: 2px; place-items: center; align-content: center; font-size: 12px; }
  .board .dg-pad.few button.wide { grid-column: span 6; }
  .board .dg-pad.four button:not(.wide) { grid-column: span 3; }
  .dg-pad.five { grid-template-columns: repeat(10, minmax(0, 1fr)); }
  .board .dg-pad.five button.wide { grid-column: span 5; }
  .board .dg-pad.three button:not(.wide) { grid-column: span 4; }
  .board .dg-pad.eight button:not(.wide) { grid-column: span 3; }
  [inert] .dg-pad { display: none; } /* the solution, played in the editor */
  .dg-pad button.full { opacity: 0.45; }
  .board .dg-pad button[aria-pressed="true"] { border-color: var(--kk-brand); background: var(--kk-brand); color: var(--kk-on-brand, #15171b); }
  /* A phone on its side: the digits beside the board. */
  @media (orientation: landscape) and (max-height: 500px) {
    .dg-play { flex-wrap: nowrap; }
    .dg-grid { width: calc(100dvh - 90px); }
    .dg-pad.dg-pad { grid-template-columns: repeat(6, 28px); width: auto; }
    .board .dg-pad button.dg-key.dg-key { grid-column: span 2; }
    .board .dg-pad.few button.wide { grid-column: span 3; }
    .board .dg-pad button { min-height: 44px; }
  }
</style>`;

const PADS: Record<number, string> = { 3: "few three", 4: "few four", 5: "few five", 6: "few", 7: "few eight", 8: "few eight" };

export type DigitBoardOptions = {
  /** Class and style of the puzzle's palette (scope and paletteStyle). */
  scope: string;
  style: string;
  /** Styles, ground and everything else below the digits. */
  under: unknown;
  /** Lines, marks and sums above the digits; pointers go through. */
  over: unknown;
  width: number;
  height: number;
  /** Free space around the cells in board units. */
  margin: number;
  /** The largest digit. */
  max: number;
  label: string;
  /** Identifies the puzzle: another one starts without a chosen cell. */
  data: object;
  state: DigitState;
  dispatch(move: DigitMove): void;
  given(cell: number): boolean;
  /** Cells without a digit, e.g. those with the sums. */
  skip?(cell: number): boolean;
  /** Cells that are highlighted with the chosen one. */
  peers(cell: number): readonly number[];
  /** Cells whose digit is wrong by the rules. */
  wrong: ReadonlySet<number>;
  /** How often every digit appears in the end; without it, the pad does not count. */
  times?: number;
  /** Space at the top of a cell that belongs to the puzzle, e.g. for "12+". */
  top?: number;
  /** What a screen reader says about a cell besides its digit. */
  describe?(cell: number): string;
};

const place = (cell: number, w: number) => ({ x: cell % w, y: Math.floor(cell / w) });

export function digitText(c: string, cell: number, w: number, kind: string, top = 0) {
  const { x, y } = place(cell, w);
  return svg`<text class="dg-digit ${kind}" x=${(x + 0.5) * U} y=${(y + 0.5) * U + 3 + top / 3}>${c}</text>`;
}

/** The small digits, each at its own place: three in a row. */
function noteDigits(bits: number, cell: number, o: DigitBoardOptions) {
  const { x, y } = place(cell, o.width);
  const rows = Math.ceil(o.max / 3);
  const top = o.top ?? 0;
  return Array.from({ length: o.max }, (_, i) => i).filter((i) => (bits & (1 << (i + 1))) !== 0).map(
    (i) => svg`<text class="dg-note" x=${x * U + 20 + (i % 3) * 30} y=${y * U + top + (Math.floor(i / 3) + 0.5) * ((92 - top) / rows) + 5}>${i + 1}</text>`,
  );
}

/** The chosen cell is not part of the state, it only belongs to this puzzle. */
let selected: { data: object; cell: number } | null = null;
/** Small digits instead of real ones; stays on until switched off. */
let noting = false;

/** What was drawn last, to notice digits that did not come from the pad: a hint, undo and redo choose their cell. */
let drawn: { data: object; cells: string } | null = null;

function followChange({ data, state }: DigitBoardOptions) {
  if (drawn?.data === data && drawn.cells !== state.cells) {
    const changed = [...state.cells].flatMap((c, i) => (c === drawn!.cells[i] ? [] : [i]));
    if (changed.length === 1) selected = { data, cell: changed[0]! };
  }
  drawn = { data, cells: state.cells };
}

const selectedIn = (data: object) => (selected?.data === data ? selected.cell : null);

/** How a cell is highlighted: the chosen one, the same digit elsewhere, or one that belongs to it. */
function markOf(o: DigitBoardOptions, cell: number): string {
  const { cells } = o.state;
  const chosen = selectedIn(o.data);
  if (chosen === null) return "none";
  if (cell === chosen) return "selected";
  if (o.times !== undefined && cells[chosen] !== "." && cells[cell] === cells[chosen]) return "same";
  return o.peers(chosen).includes(cell) ? "peer" : "none";
}

function select(root: Element, o: DigitBoardOptions, cell: number, focus: boolean) {
  selected = { data: o.data, cell };
  for (const element of root.querySelectorAll<SVGElement>(".dg-cell")) {
    const i = Number(element.getAttribute("data-i"));
    element.setAttribute("data-mark", markOf(o, i));
    element.setAttribute("tabindex", i === cell ? "0" : "-1");
    if (focus && i === cell) element.focus({ preventScroll: true });
  }
}

export function digitBoard(o: DigitBoardOptions) {
  const { data, state, width, height, margin, max } = o;
  followChange(o);
  const cells = [...state.cells].flatMap((c, i) => (o.skip?.(i) ? [] : [{ c, i }]));
  const open = cells.filter(({ c }) => c === ".").length;
  const inTabOrder = selectedIn(data) ?? cells[0]?.i;
  const enter = (move: Omit<DigitMove, "cell">) => {
    const cell = selectedIn(data);
    if (cell !== null) o.dispatch({ cell, ...move });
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
    <div class="dg-play ${o.scope}" style=${o.style} @keydown=${(e: KeyboardEvent) => keydown(e, o, press)}>
      ${STYLE}
      <svg class="dg-grid" viewBox="${-margin} ${-margin} ${width * U + 2 * margin} ${height * U + 2 * margin}" role="group" aria-label=${o.label}>
        ${DIGIT_STYLE}${o.under}
        ${cells.map(({ c, i }) => {
          const given = o.given(i);
          const { x, y } = place(i, width);
          return svg`<g
            class="dg-cell"
            data-i=${i}
            data-mark=${live(markOf(o, i))}
            role="button"
            tabindex=${live(i === inTabOrder ? "0" : "-1")}
            aria-label=${`${t("sdCell", { column: x + 1, row: y + 1 })}: ${[describe(o, i, given), o.describe?.(i)].filter((s) => s).join("; ")}`}
            @pointerdown=${(e: PointerEvent) => e.isPrimary && e.button === 0 && select(rootOf(e), o, i, false)}
            @focus=${(e: FocusEvent) => selectedIn(data) !== i && select(rootOf(e), o, i, false)}
          ><rect x=${x * U} y=${y * U} width=${U} height=${U}></rect>
            ${c === "." ? noteDigits(state.notes[i]!, i, o) : digitText(c, i, width, `${given ? "given" : ""} ${o.wrong.has(i) ? "conflict" : ""}`, o.top)}</g>`;
        })}
        <g class="dg-over">${o.over}</g>
      </svg>
      <div class="dg-pad ${PADS[max] ?? ""}" role="group" aria-label=${t("sdDigits")} @pointerdown=${keepFocus} @mousedown=${keepFocus}>
        ${Array.from({ length: max }, (_, i) => {
          const left = o.times === undefined ? null : o.times - cells.filter(({ c }) => c === String(i + 1)).length;
          const name = left === null ? String(i + 1) : left <= 0 ? t("sdDigitDone", { digit: i + 1 }) : tn("sdDigitLeft", left, { digit: i + 1 });
          return html`<button type="button" class="dg-key ${left !== null && left <= 0 ? "full" : ""}" aria-label=${name} @click=${() => press(i + 1)}>${i + 1}</button>`;
        })}
        <button type="button" class="wide dg-notes" aria-pressed=${live(noting ? "true" : "false")} @click=${(e: Event) => toggleNotes(rootOf(e))}>${icon("pencil", 20)}${t("sdNotes")}</button>
        <button type="button" class="wide" @click=${() => enter({ digit: 0 })}>${iconSvg(TOOL_ICONS.erase, 20)}${t("sdErase")}</button>
      </div>
      <p class="visually-hidden" aria-live="polite">${o.wrong.size > 0 ? t("dgWrong") : tn("sdOpen", open)}</p>
    </div>
  `;
}

const rootOf = (e: Event) => (e.currentTarget as Element).closest(".dg-play")!;

function toggleNotes(root: Element) {
  noting = !noting;
  root.querySelector(".dg-notes")?.setAttribute("aria-pressed", noting ? "true" : "false");
}

/** What is in a cell, for screen readers. */
function describe(o: DigitBoardOptions, cell: number, given: boolean): string {
  const c = o.state.cells[cell]!;
  if (c !== ".") return t(given ? "sdGiven" : o.wrong.has(cell) ? "dgOwnWrong" : "sdOwn", { digit: c });
  const notes = Array.from({ length: o.max }, (_, i) => i + 1).filter((d) => (o.state.notes[cell]! & (1 << d)) !== 0);
  return notes.length > 0 ? t("sdNoted", { digits: notes.join(", ") }) : t("sdEmpty");
}

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Arrow keys choose a cell, digits fill it (with Shift: a note), Backspace, Delete or 0 clear it, N switches notes. */
function keydown(e: KeyboardEvent, o: DigitBoardOptions, press: (digit: number) => void) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const { width: w, height: h, max } = o;
  const root = e.currentTarget as Element;
  const cell = selectedIn(o.data);
  const arrow = ARROWS[e.key];
  // With Shift the key is "!" or similar, so look at the key's place.
  const typed = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1] ?? (/^\d$/.test(e.key) ? e.key : null);
  if (arrow) {
    if (cell === null) {
      const first = root.querySelector('.dg-cell[tabindex="0"]');
      if (first) select(root, o, Number(first.getAttribute("data-i")), true);
    } else {
      // Skipped cells are jumped over.
      let { x, y } = place(cell, w);
      do {
        x += arrow[0];
        y += arrow[1];
      } while (x >= 0 && y >= 0 && x < w && y < h && o.skip?.(y * w + x));
      if (x >= 0 && y >= 0 && x < w && y < h) select(root, o, y * w + x, true);
    }
  } else if (typed !== null && Number(typed) >= 1 && Number(typed) <= max) {
    if (e.shiftKey && cell !== null) o.dispatch({ cell, digit: Number(typed), note: true });
    else press(Number(typed));
  } else if (typed === "0" || e.key === "Backspace" || e.key === "Delete") {
    if (cell !== null) o.dispatch({ cell, digit: 0 });
  } else if (e.key.toLowerCase() === "n") {
    toggleNotes(root);
  } else {
    return;
  }
  e.preventDefault();
}
