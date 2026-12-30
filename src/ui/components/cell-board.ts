import { svg } from "lit-html";
import type { SVGTemplateResult } from "lit-html";
import { lineCells } from "../../core/grid.ts";

// Tap layer for boards made of cells (since M65): one transparent field per cell with tap, optional dragging, right
// click and keyboard. The puzzle draws its board below it in the same units and listens to nothing itself.

export type CellBoardOptions = {
  width: number;
  height: number;
  /** Board units per cell. */
  unit: number;
  /** What a screen reader says about a cell. */
  describe(cell: number): string;
  /** Cells that cannot be chosen at all, e.g. outside the shape. */
  skip?(cell: number): boolean;
  /** Tap, Enter or Space. */
  onTap(cell: number): void;
  /** Right click or a long press. */
  onAlt?(cell: number): void;
  /** Dragging over cells: called once at the end with all of them, in order. While dragging they are tinted. */
  onStroke?(cells: readonly number[]): void;
  /** Further keys on a cell; true = handled. */
  onKey?(e: KeyboardEvent, cell: number): boolean;
};

const LONG_PRESS = 450;

type Press = { pointerId: number; root: Element; cells: number[]; timer: ReturnType<typeof setTimeout> | null; done: boolean };
let press: Press | null = null;

const cellOf = (root: Element, i: number) => root.querySelector<SVGElement>(`.cb-cell[data-i="${i}"]`);

function release() {
  if (press?.timer) clearTimeout(press.timer);
  if (press) for (const i of press.cells) cellOf(press.root, i)?.classList.remove("cb-on");
  press = null;
}

/** The cell under a pointer; null outside. */
function hit(e: PointerEvent, o: CellBoardOptions): number | null {
  const matrix = (e.currentTarget as SVGGElement).getScreenCTM();
  if (!matrix) return null;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
  const [x, y] = [Math.floor(p.x / o.unit), Math.floor(p.y / o.unit)];
  return x < 0 || y < 0 || x >= o.width || y >= o.height ? null : y * o.width + x;
}

function down(e: PointerEvent, o: CellBoardOptions) {
  release();
  const cell = hit(e, o);
  if (!e.isPrimary || cell === null || o.skip?.(cell) || (e.button !== 0 && !(e.button === 2 && o.onAlt))) return;
  const root = e.currentTarget as Element;
  if (e.button === 2) {
    o.onAlt!(cell);
    return;
  }
  // On touch, a board without strokes lets the page scroll; that cancels the press.
  if (o.onStroke) root.setPointerCapture(e.pointerId);
  press = { pointerId: e.pointerId, root, cells: [cell], timer: null, done: false };
  const now = press;
  if (o.onAlt && e.pointerType !== "mouse") {
    press.timer = setTimeout(() => {
      if (press !== now || now.cells.length > 1) return;
      now.done = true;
      navigator.vibrate?.(15);
      o.onAlt!(cell);
    }, LONG_PRESS);
  }
}

function move(e: PointerEvent, o: CellBoardOptions) {
  if (press?.pointerId !== e.pointerId || press.done || !o.onStroke) return;
  const cell = hit(e, o);
  const last = press.cells.at(-1)!;
  if (cell === null || cell === last) return;
  const at = (i: number) => ({ x: i % o.width, y: Math.floor(i / o.width) });
  for (const { x, y } of lineCells(at(last), at(cell))) if (!press.cells.includes(y * o.width + x)) press.cells.push(y * o.width + x);
  for (const i of press.cells) cellOf(press.root, i)?.classList.add("cb-on");
}

function up(e: PointerEvent, o: CellBoardOptions) {
  if (press?.pointerId !== e.pointerId) return;
  const { cells, done } = press;
  const end = hit(e, o);
  release();
  if (done) return;
  if (cells.length > 1) o.onStroke?.(cells);
  else if (end === cells[0]) o.onTap(end!);
}

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Moves the focus (and the place in the tab order) to a cell. */
export function focusCell(root: Element, cell: number) {
  const next = cellOf(root, cell);
  if (!next) return;
  root.querySelector('.cb-cell[tabindex="0"]')?.setAttribute("tabindex", "-1");
  next.setAttribute("tabindex", "0");
  next.focus({ preventScroll: true });
}

function keydown(e: KeyboardEvent, o: CellBoardOptions, cell: number) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const root = (e.currentTarget as Element).closest(".cell-board")!;
  const arrow = ARROWS[e.key];
  if (o.onKey?.(e, cell)) {
    // handled by the puzzle
  } else if (arrow) {
    // Skipped cells are jumped over.
    let [x, y] = [cell % o.width, Math.floor(cell / o.width)];
    do {
      x += arrow[0];
      y += arrow[1];
    } while (x >= 0 && y >= 0 && x < o.width && y < o.height && o.skip?.(y * o.width + x));
    if (x >= 0 && y >= 0 && x < o.width && y < o.height) focusCell(root, y * o.width + x);
  } else if (e.key === "Enter" || e.key === " ") o.onTap(cell);
  else return;
  e.preventDefault();
}

/** The tap layer, to be placed last in the puzzle's <svg>. Styles: `.cell-board` in styles.css. */
export function cellBoard(o: CellBoardOptions): SVGTemplateResult {
  const cells = Array.from({ length: o.width * o.height }, (_, i) => i).filter((i) => !o.skip?.(i));
  return svg`<g class="cell-board ${o.onStroke ? "strokes" : ""}" @pointerdown=${(e: PointerEvent) => down(e, o)} @pointermove=${(e: PointerEvent) => move(e, o)} @pointerup=${(e: PointerEvent) => up(e, o)}
    @pointercancel=${release} @contextmenu=${(e: Event) => o.onAlt && e.preventDefault()}>${cells.map(
      (i) => svg`<rect class="cb-cell" data-i=${i} role="button" tabindex=${i === cells[0] ? "0" : "-1"} aria-label=${o.describe(i)}
        x=${(i % o.width) * o.unit} y=${Math.floor(i / o.width) * o.unit} width=${o.unit} height=${o.unit} @keydown=${(e: KeyboardEvent) => keydown(e, o, i)}></rect>`,
    )}</g>`;
}
