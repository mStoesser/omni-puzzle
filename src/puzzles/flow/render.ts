import { html, svg } from "lit-html";
import { fixedOn, isDark } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t, tn } from "../../i18n/t.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { applyMove, dots, extendStroke, height, initState, isColor, isComplete, missingCells, neighbours, openCells, startStroke, strokeMove, strokeTowards, width } from "./logic.ts";
import type { FlowData, FlowMove, FlowState } from "./logic.ts";
import { FLOW_COLORS } from "./rules.ts";

type Ctx = PlayContext<FlowData, FlowState, FlowMove>;

const U = 100; // board units per cell
const PAD = 8;

// Colors per role (M29). The colors to connect belong to the rules (FLOW_COLORS): a theme only decides between their
// light and dark variant through the board's brightness.
export const PALETTE: Palette = {
  scope: ".fl",
  vars: {
    "--fl-board": { light: "#f6f3ec", dark: "#1f2228", theme: "board" },
    "--fl-line": { light: "#d3ccbd", dark: "#3c414b", theme: "line" },
    "--fl-wall": { light: "#7b756a", dark: "#7c8494", theme: "wall" },
    "--fl-letter": { light: "#ffffff", dark: "#15171b", theme: (c) => (isDark(c.board) ? "#15171b" : "#ffffff") },
    ...Object.fromEntries(
      Object.entries(FLOW_COLORS).map(([id, color]) => [`--fl-${id}`, { ...color, theme: (c: { board: string }) => fixedOn(c.board, color) }]),
    ),
  },
};

const STYLE = svg`<style>
  ${paletteCss(PALETTE)}
  .fl-board { fill: var(--fl-board); }
  .fl-line { stroke: var(--fl-line); stroke-width: 3; }
  .fl-wall { fill: var(--fl-wall); }
  .fl-path { fill: none; stroke-width: 30; stroke-linecap: round; stroke-linejoin: round; }
  /* The same path as wide as the cells: shows which cells are covered. */
  .fl-cover { fill: none; stroke-width: ${U}; stroke-linecap: square; stroke-linejoin: miter; opacity: 0.2; }
  .fl-letter { fill: var(--fl-letter); font: 700 38px/1 var(--kk-font-display, system-ui), system-ui; text-anchor: middle;
               dominant-baseline: central; }
  /* Cells still empty when all colors are connected. */
  .fl-missing { fill: none; stroke: var(--fl-wall); stroke-width: 7; stroke-dasharray: 14 10; }
  .fl-path, .fl-cover, .fl-dot, .fl-letter, .fl-missing { pointer-events: none; }
  .fl-cell { fill: transparent; cursor: pointer; }
</style>`;

const center = (cell: number, w: number) => `${((cell % w) + 0.5) * U} ${(Math.floor(cell / w) + 0.5) * U}`;

function pathD(path: readonly number[] | undefined, w: number): string {
  return path && path.length > 1 ? `M ${path.map((cell) => center(cell, w)).join(" L ")}` : "";
}

/** The board without its tap layer: ground, walls, lines, paths and dots. */
export function boardLayers(data: FlowData, state: FlowState = initState(data)) {
  const w = width(data);
  const h = height(data);
  const cells = [...data.rows.join("")];
  const colors = [...dots(data).keys()];
  const lines = [];
  for (let x = 0; x <= w; x++) lines.push(svg`<line class="fl-line" x1=${x * U} y1="0" x2=${x * U} y2=${h * U}></line>`);
  for (let y = 0; y <= h; y++) lines.push(svg`<line class="fl-line" x1="0" y1=${y * U} x2=${w * U} y2=${y * U}></line>`);
  return svg`
    <rect class="fl-board" width=${w * U} height=${h * U}></rect>
    ${colors.map((c) => svg`<path class="fl-cover" data-color=${c} stroke="var(--fl-${c})" d=${pathD(state.paths[c], w)}></path>`)}
    ${lines}
    ${cells.map((ch, i) => (ch === "#" ? svg`<rect class="fl-wall" x=${(i % w) * U} y=${Math.floor(i / w) * U} width=${U} height=${U}></rect>` : null))}
    ${colors.map((c) => svg`<path class="fl-path" data-color=${c} stroke="var(--fl-${c})" d=${pathD(state.paths[c], w)}></path>`)}
    ${cells.map((ch, i) => (isColor(ch) ? dot(ch, i, w) : null))}`;
}

function dot(color: string, cell: number, w: number) {
  const cx = ((cell % w) + 0.5) * U;
  const cy = (Math.floor(cell / w) + 0.5) * U;
  return svg`<circle class="fl-dot" cx=${cx} cy=${cy} r="33" fill="var(--fl-${color})"></circle>
    <text class="fl-letter" x=${cx} y=${cy + 2}>${color.toUpperCase()}</text>`;
}

const viewBox = (data: FlowData) => [-PAD, -PAD, width(data) * U + 2 * PAD, height(data) * U + 2 * PAD] as const;

export function renderPlay(ctx: Ctx) {
  const { data, state } = ctx;
  const colors = [...dots(data).keys()];
  const connected = colors.filter((c) => isComplete(data, state.paths[c])).length;
  const covered = Object.values(state.paths).reduce((sum, path) => sum + path.length, 0);
  const missing = missingCells(data, state);
  if (focused >= width(data) * height(data)) focused = 0;
  return html`
    <svg
      class="fl board"
      viewBox=${viewBox(data).join(" ")}
      style=${paletteStyle(PALETTE, ctx.theme)}
      role="group"
      aria-label=${t("flowBoard")}
      @pointerdown=${(e: PointerEvent) => startDrag(e, ctx)}
      @pointermove=${(e: PointerEvent) => moveDrag(e, ctx)}
      @pointerup=${(e: PointerEvent) => endDrag(e, ctx)}
      @pointercancel=${cancelDrag}
      @focusout=${(e: FocusEvent) => leave(e)}
    >
      ${STYLE} ${boardLayers(data, state)}
      ${missing.map((i) => svg`<rect class="fl-missing" x=${(i % width(data)) * U + 14} y=${Math.floor(i / width(data)) * U + 14} width=${U - 28} height=${U - 28} rx="12"></rect>`)}
      ${[...data.rows.join("")].map((_, i) => cellButton(ctx, i))}
    </svg>
    <p class=${missing.length > 0 ? "notice fl-notice" : "hint"} aria-live="polite">
      ${missing.length > 0 ? tn("flMissing", missing.length) : t("flProgress", { done: connected, total: colors.length, covered, cells: openCells(data) })}
    </p>
    <p class="visually-hidden fl-status" aria-live="polite"></p>
  `;
}

// Roving tabindex: only one cell is in the tab order; arrow keys move the focus.
let focused = 0;

function cellButton(ctx: Ctx, i: number) {
  const w = width(ctx.data);
  const x = i % w;
  const y = Math.floor(i / w);
  return svg`<rect
    class="fl-cell"
    data-i=${i}
    role="button"
    tabindex=${i === focused ? 0 : -1}
    aria-label=${`${t("flPosition", { column: x + 1, row: y + 1 })}: ${describeCell(ctx.data, i, ctx.state)}`}
    x=${x * U} y=${y * U} width=${U} height=${U}
    @keydown=${(e: KeyboardEvent) => keydown(e, ctx, i)}
  ></rect>`;
}

/** What is on a cell, for screen readers. */
export function describeCell(data: FlowData, cell: number, state?: FlowState): string {
  const ch = data.rows.join("")[cell]!;
  if (ch === "#") return t("flWall");
  if (isColor(ch)) return t("flDot", { color: ch.toUpperCase() });
  const on = Object.entries(state?.paths ?? {}).find(([, path]) => path.includes(cell));
  return on ? t("flPath", { color: on[0].toUpperCase() }) : t("flEmpty");
}

// --- The stroke being drawn, by pointer or keyboard. It is shown by changing the paths in place; before it becomes a
// move they are put back, so lit-html finds what it rendered. ---

type Pen = { pointerId: number | null; stroke: FlowMove; board: SVGSVGElement; before: Map<Element, string> };

let pen: Pen | null = null;

function pickUp(board: SVGSVGElement, ctx: Ctx, cell: number, pointerId: number | null): boolean {
  const stroke = startStroke(ctx.data, ctx.state, cell);
  if (!stroke) return false;
  const before = new Map([...board.querySelectorAll("path[data-color]")].map((e) => [e, e.getAttribute("d") ?? ""]));
  pen = { pointerId, stroke, board, before };
  show(ctx);
  return true;
}

function show(ctx: Ctx) {
  if (!pen) return;
  const { stroke } = pen;
  const shown = applyMove(ctx.data, ctx.state, strokeMove(stroke)) ?? ctx.state;
  for (const element of pen.before.keys()) element.setAttribute("d", pathD(shown.paths[element.getAttribute("data-color")!], width(ctx.data)));
}

function putBack() {
  for (const [element, d] of pen?.before ?? []) element.setAttribute("d", d);
  pen = null;
}

function drop(ctx: Ctx) {
  if (!pen) return;
  const move = strokeMove(pen.stroke);
  putBack();
  // A stroke that changes nothing (e.g. a tap on the end of a path) is no move.
  if (applyMove(ctx.data, ctx.state, move)) ctx.dispatch(move);
}

function pointerCell(e: PointerEvent, data: FlowData): number | null {
  const matrix = (e.currentTarget as SVGSVGElement).getScreenCTM();
  if (!matrix) return null;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
  const clamp = (v: number, max: number) => Math.min(max - 1, Math.max(0, Math.floor(v / U)));
  return clamp(p.y, height(data)) * width(data) + clamp(p.x, width(data));
}

function startDrag(e: PointerEvent, ctx: Ctx) {
  if (pen?.pointerId != null || !e.isPrimary || e.button !== 0) return;
  putBack(); // a stroke begun with the keyboard
  const board = e.currentTarget as SVGSVGElement;
  const cell = pointerCell(e, ctx.data);
  if (cell === null || !pickUp(board, ctx, cell, e.pointerId)) return;
  focused = cell;
  board.setPointerCapture(e.pointerId);
  e.preventDefault();
}

function moveDrag(e: PointerEvent, ctx: Ctx) {
  if (!pen || pen.pointerId !== e.pointerId) return;
  const cell = pointerCell(e, ctx.data);
  if (cell === null || cell === pen.stroke.path.at(-1)) return;
  pen.stroke = strokeTowards(ctx.data, pen.stroke, cell);
  show(ctx);
}

function endDrag(e: PointerEvent, ctx: Ctx) {
  if (pen?.pointerId === e.pointerId) drop(ctx);
}

function cancelDrag(e: PointerEvent) {
  if (pen?.pointerId === e.pointerId) putBack();
}

// --- Keyboard: Enter picks up a dot or path, arrow keys draw, Enter again sets it down; Escape cancels. ---

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

function say(board: Element, text: string) {
  const status = board.parentElement?.querySelector(".fl-status");
  if (status) status.textContent = text;
}

function keydown(e: KeyboardEvent, ctx: Ctx, i: number) {
  const { data } = ctx;
  const element = e.currentTarget as SVGElement;
  const board = element.ownerSVGElement!;
  const drawing = pen !== null && pen.pointerId === null;
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    if (pen && !drawing) return;
    focused = i;
    if (drawing) drop(ctx);
    else if (pickUp(board, ctx, i, null)) say(board, t("flDrawing", { color: pen!.stroke.color.toUpperCase() }));
    return;
  }
  if (e.key === "Escape" && drawing) {
    e.preventDefault();
    e.stopPropagation();
    putBack();
    say(board, t("flCanceled"));
    return;
  }
  const arrow = ARROWS[e.key];
  if (!arrow) return;
  e.preventDefault();
  if (pen && !drawing) return;
  const w = width(data);
  const x = (i % w) + arrow[0];
  const y = Math.floor(i / w) + arrow[1];
  if (x < 0 || y < 0 || x >= w || y >= height(data)) return;
  const next = y * w + x;
  if (pen) {
    if (!neighbours(data, pen.stroke.path.at(-1)!).includes(next)) return;
    const stroke = extendStroke(data, pen.stroke, next);
    if (stroke === pen.stroke) return; // blocked: the focus stays at the end of the path
    pen.stroke = stroke;
    show(ctx);
  }
  const cell = board.querySelector<SVGElement>(`.fl-cell[data-i="${next}"]`);
  if (!cell) return;
  element.setAttribute("tabindex", "-1");
  cell.setAttribute("tabindex", "0");
  focused = next;
  moving = true;
  cell.focus();
  moving = false;
  if (pen && isComplete(data, pen.stroke.path)) drop(ctx);
}

let moving = false;

/** Leaving the board with the keyboard gives up the stroke. */
function leave(e: FocusEvent) {
  if (!moving && pen?.pointerId === null && !(e.currentTarget as Element).contains(e.relatedTarget as Node | null)) putBack();
}

// Card preview (M32)
export function renderPreview(data: FlowData, theme: PuzzleTheme | undefined) {
  return previewSvg(viewBox(data), svg`<g class="fl" style=${paletteStyle(PALETTE, theme)}>${STYLE}${boardLayers(data)}</g>`);
}

/** The board in the grid editor (same units: 100 per cell). */
export function editorLayers(data: FlowData, theme: PuzzleTheme | undefined) {
  return svg`<g class="fl" style=${paletteStyle(PALETTE, theme)}>${STYLE}${boardLayers(data)}</g>`;
}
