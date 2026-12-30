import { html, svg } from "lit-html";
import { live } from "lit-html/directives/live.js";
import { lettersOf } from "../../core/letters.ts";
import { mix } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t, tn } from "../../i18n/t.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { isSolved, lineBetween, restCells, snap, wordCells, wordOnLine } from "./logic.ts";
import type { WordSearchData, WordSearchMove, WordSearchState } from "./logic.ts";

type Ctx = PlayContext<WordSearchData, WordSearchState, WordSearchMove>;

const U = 100; // board units per cell

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go.
export const PALETTE: Palette = {
  scope: ".wf",
  vars: {
    "--wf-board": { light: "#f3f6f4", dark: "#1c2424", theme: "board" },
    "--wf-letter": { light: "#22302f", dark: "#e6efed", theme: "figure" },
    "--wf-found": { light: "#bfe3df", dark: "#2f5f5c", theme: (c) => mix(c.board, c.accent, 0.35) },
    "--wf-line": { light: "#2f7f7a", dark: "#7fd0c9", theme: "accent" },
  },
};

const BOARD_STYLE = svg`<style>
  ${paletteCss(PALETTE)}
  .wf-back { fill: var(--wf-board); }
  .wf-letter { fill: var(--wf-letter); font: 600 58px/1 var(--kk-font-display, system-ui), system-ui; text-anchor: middle; dominant-baseline: central; pointer-events: none; }
  .wf-mark { fill: none; stroke: var(--wf-found); stroke-width: 74; stroke-linecap: round; }
</style>`;

const STYLE = html`<style>
  .wf-grid { touch-action: none; user-select: none; -webkit-user-select: none; border-radius: 8px; cursor: pointer; }
  .wf-cell { outline: none; stroke: none; }
  .wf-cell rect { fill: transparent; }
  .wf-cell:focus-visible rect { stroke: var(--focus); stroke-width: 8; }
  .wf-current { fill: none; stroke: var(--wf-line); stroke-width: 74; stroke-linecap: round; opacity: 0.55; }
  .wf-letter.rest { font-weight: 800; fill: var(--wf-line); }
  .wf-letter.faded { opacity: 0.35; }
  .wf-words { display: flex; flex-wrap: wrap; gap: 6px 14px; justify-content: center; width: 100%; margin: 0; padding: 0; list-style: none; font-weight: 600; }
  .wf-words .found { color: var(--kk-muted); text-decoration: line-through; }
  .wf-note { width: 100%; min-height: 1.4em; margin: 0; text-align: center; font-size: 0.875rem; color: var(--kk-muted); }
  .wf-note strong { color: var(--kk-text); font-size: 1.0625rem; }
  @media (orientation: landscape) and (max-height: 500px) {
    .wf-side { flex: 1 1 40%; max-height: calc(100dvh - 90px); overflow: auto; }
  }
  .wf-side { display: grid; gap: var(--kk-space-2); width: min(100%, 560px); }
</style>`;

const mid = (cell: number, w: number) => ({ x: ((cell % w) + 0.5) * U, y: (Math.floor(cell / w) + 0.5) * U });

/** A line through two cells, as a path; a single cell gives a dot. */
function linePath(from: number, to: number, w: number): string {
  const [a, b] = [mid(from, w), mid(to, w)];
  return `M${a.x} ${a.y}L${b.x} ${b.y + (from === to ? 0.1 : 0)}`;
}

const letterAt = (c: string, cell: number, w: number, kind = "") =>
  c === "." ? null : svg`<text class="wf-letter ${kind}" x=${mid(cell, w).x} y=${mid(cell, w).y + 3}>${c}</text>`;

// --- Playing: draw a line over a word, or tap its first and last letter. The line is not part of the state. ---

type Line = { data: WordSearchData; from: number; to: number; pointer: number | null; moved: boolean };
let line: Line | null = null;
/** The last line hit no word; said below the board until the next one starts. */
let missed: WordSearchData | null = null;

function show(root: Element, data: WordSearchData) {
  const now = line?.data === data ? line : null;
  root.querySelector(".wf-current")!.setAttribute("d", now ? linePath(now.from, now.to, data.rows[0]!.length) : "");
  const note = root.querySelector(".wf-miss");
  if (note) note.textContent = missed === data ? t("wfNoWord") : "";
}

/** The place under the pointer in cells, not rounded. */
function pointerAt(e: PointerEvent): { x: number; y: number } {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform((e.currentTarget as SVGSVGElement).getScreenCTM()!.inverse());
  return { x: p.x / U, y: p.y / U };
}

function finish(root: Element, ctx: Ctx) {
  const done = line;
  line = null;
  if (done && done.from !== done.to) {
    missed = wordOnLine(ctx.data, ctx.state, done) < 0 ? ctx.data : null;
    show(root, ctx.data);
    if (!missed) ctx.dispatch({ from: done.from, to: done.to });
  } else show(root, ctx.data);
}

export function renderPlay(ctx: Ctx) {
  const { data, state } = ctx;
  const w = data.rows[0]!.length;
  const h = data.rows.length;
  const cells = data.rows.join("");
  const solved = isSolved(data, state);
  const rest = solved && data.secret !== undefined ? new Set(restCells(data)) : null;
  const left = state.found.filter((f) => f === null).length;
  const cellAt = (e: PointerEvent) => {
    const { x, y } = pointerAt(e);
    return x < 0 || y < 0 || x >= w || y >= h ? null : Math.floor(y) * w + Math.floor(x);
  };
  const root = (e: Event) => (e.currentTarget as Element).closest(".wf")!;
  const down = (e: PointerEvent) => {
    const cell = cellAt(e);
    if (!e.isPrimary || e.button !== 0 || cell === null || solved) return;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    missed = null;
    // The second tap ends a line that a first one began, if the two are in one direction.
    if (line?.data === data && line.pointer === null && cell !== line.from && lineBetween(line.from, cell, w)) line = { ...line, to: cell, pointer: e.pointerId, moved: true };
    else line = { data, from: cell, to: cell, pointer: e.pointerId, moved: false };
    show(root(e), data);
  };
  const move = (e: PointerEvent) => {
    if (line?.data !== data || line.pointer !== e.pointerId) return;
    const { x, y } = pointerAt(e);
    const to = snap(line.from, x - 0.5 - (line.from % w), y - 0.5 - Math.floor(line.from / w), w, h);
    if (to === line.to) return;
    line = { ...line, to, moved: true };
    show(root(e), data);
  };
  const up = (e: PointerEvent) => {
    if (line?.data !== data || line.pointer !== e.pointerId) return;
    if (line.moved) finish(root(e), ctx);
    else line.pointer = null; // a tap: the line waits for its end
  };
  const cancel = (e: PointerEvent) => {
    if (line?.pointer !== e.pointerId) return;
    line = null;
    show(root(e), data);
  };
  const now = line?.data === data ? line : null;
  return html`
    <div class="wf wrap-board" style=${paletteStyle(PALETTE, ctx.theme)}>
      ${STYLE}
      <svg class="wf-grid" viewBox="0 0 ${w * U} ${h * U}" role="group" aria-label=${t("wordsearchBoard")} @pointerdown=${down} @pointermove=${move} @pointerup=${up} @pointercancel=${cancel}>
        ${BOARD_STYLE}<rect class="wf-back" width=${w * U} height=${h * U}></rect>
        ${state.found.map((f) => (f ? svg`<path class="wf-mark" d=${linePath(f[0], f[1], w)}></path>` : null))}
        <path class="wf-current" d=${live(now ? linePath(now.from, now.to, w) : "")}></path>
        ${[...cells].map((c, i) => svg`<g class="wf-cell" data-i=${i} role="button" tabindex=${i === 0 ? "0" : "-1"} aria-label=${`${t("geCell", { column: (i % w) + 1, row: Math.floor(i / w) + 1 })}: ${c === "." ? t("wfEmpty") : c}`} @keydown=${(e: KeyboardEvent) => keydown(e, ctx, i)}
          ><rect x=${(i % w) * U} y=${Math.floor(i / w) * U} width=${U} height=${U}></rect>${letterAt(c, i, w, rest === null ? "" : rest.has(i) ? "rest" : "faded")}</g>`)}
      </svg>
      <div class="wf-side">
        ${rest
          ? html`<p class="wf-note" role="status">${t("wfSecret")} <strong>${data.secret}</strong></p>`
          : html`<p class="wf-note"><span class="wf-miss" role="status" .textContent=${live(missed === data ? t("wfNoWord") : "")}></span></p>`}
        <ul class="wf-words" aria-label=${tn("wfLeft", left)}>${data.words.map((word, i) => html`<li class=${state.found[i] ? "found" : ""}>${asWritten(word.text)}${state.found[i] ? html`<span class="visually-hidden">, ${t("wfFound")}</span>` : null}</li>`)}</ul>
      </div>
    </div>
  `;
}

/** The word, and how it stands in the grid if that differs: "Tür (TUER)". */
const asWritten = (text: string) => (lettersOf(text) === text.toUpperCase() ? text : `${text} (${lettersOf(text)})`);

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Arrow keys choose a cell; Enter begins a line and ends it, Escape drops it. */
function keydown(e: KeyboardEvent, ctx: Ctx, cell: number) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const { data } = ctx;
  const w = data.rows[0]!.length;
  const root = (e.currentTarget as Element).closest(".wf")!;
  const arrow = ARROWS[e.key];
  if (arrow) {
    const [x, y] = [(cell % w) + arrow[0], Math.floor(cell / w) + arrow[1]];
    if (x >= 0 && y >= 0 && x < w && y < data.rows.length) {
      const next = root.querySelector<SVGElement>(`.wf-cell[data-i="${y * w + x}"]`)!;
      root.querySelector('.wf-cell[tabindex="0"]')?.setAttribute("tabindex", "-1");
      next.setAttribute("tabindex", "0");
      next.focus({ preventScroll: true });
      if (line?.data === data && lineBetween(line.from, y * w + x, w)) line.to = y * w + x;
      show(root, data);
    }
  } else if (e.key === "Enter" || e.key === " ") {
    if (line?.data === data && line.from !== cell) {
      line.to = lineBetween(line.from, cell, w) ? cell : line.from;
      finish(root, ctx);
    } else {
      missed = null;
      line = line?.data === data ? null : { data, from: cell, to: cell, pointer: null, moved: false };
      show(root, data);
    }
  } else if (e.key === "Escape" && line?.data === data) {
    line = null;
    show(root, data);
  } else return;
  e.preventDefault();
}

/** The board for the editor (`marked`: shows where the words are) and the card preview. */
export function boardLayers(data: WordSearchData, theme: PuzzleTheme | undefined, marked: boolean) {
  const w = data.rows[0]!.length;
  const cells = data.rows.join("");
  const lines = marked ? data.words.map((word) => ({ from: word.y * w + word.x, word })) : [];
  return svg`<g class="wf" style=${paletteStyle(PALETTE, theme)}>${BOARD_STYLE}<rect class="wf-back" width=${w * U} height=${data.rows.length * U} rx="12"></rect>
    ${lines.map(({ from, word }) => svg`<path class="wf-mark" d=${linePath(from, endOf(data, word), w)}></path>`)}
    ${[...cells].map((c, i) => letterAt(c, i, w))}</g>`;
}

function endOf(data: WordSearchData, word: WordSearchData["words"][number]): number {
  return wordCells(word, data.rows[0]!.length, data.rows.length)!.at(-1)!;
}

// Card preview (M32): only the letters, never the solution.
export function renderPreview(data: WordSearchData, theme: PuzzleTheme | undefined) {
  return previewSvg([0, 0, data.rows[0]!.length * U, data.rows.length * U], boardLayers(data, theme, false));
}
