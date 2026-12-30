import { html, render, svg } from "lit-html";
import { ref } from "lit-html/directives/ref.js";
import { DELTA } from "../../core/grid.ts";
import { mix } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t, tn } from "../../i18n/t.ts";
import { cellBoard, focusCell } from "../../ui/components/cell-board.ts";
import { letterPad, typedLetter } from "../../ui/components/letter-pad.ts";
import { directionKey } from "../../ui/components/swipe.ts";
import { icon } from "../../ui/icons.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { gridOf, isSolved, numbersOf, sizeOf, wordAt, wordCells } from "./logic.ts";
import type { CrosswordData, CrosswordMove, CrosswordState } from "./logic.ts";

type Ctx = PlayContext<CrosswordData, CrosswordState, CrosswordMove>;

const U = 100; // board units per cell
const PAD = 8;

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go.
export const PALETTE: Palette = {
  scope: ".cwb",
  vars: {
    "--cw-back": { light: "#4b5570", dark: "#0c0f17", theme: "wall" },
    "--cw-cell": { light: "#ffffff", dark: "#262c3b", theme: "board" },
    "--cw-line": { light: "#8f9ab5", dark: "#56617c", theme: "line" },
    "--cw-letter": { light: "#1a2236", dark: "#f0f3fb", theme: "figure" },
    "--cw-word": { light: "#d5e2ff", dark: "#33466f", theme: (c) => mix(c.board, c.accent, 0.25) },
    "--cw-chosen": { light: "#ffd95c", dark: "#5f7fd0", theme: (c) => mix(c.board, c.accent, 0.6) },
    "--cw-mark": { light: "#b04a12", dark: "#ffb27a", theme: "target" },
  },
};

const BOARD_STYLE = svg`<style>
  ${paletteCss(PALETTE)}
  .cw-back { fill: var(--cw-back); }
  .cw-cell { fill: var(--cw-cell); stroke: var(--cw-line); stroke-width: 3; }
  .cw-cell.word { fill: var(--cw-word); }
  .cw-cell.chosen { fill: var(--cw-chosen); }
  .cw-ring { fill: none; stroke: var(--cw-mark); stroke-width: 5; }
  .cw-letter { fill: var(--cw-letter); font: 700 58px/1 var(--kk-font-display, system-ui), system-ui; text-anchor: middle; }
  .cw-number { fill: var(--cw-letter); font: 600 32px/1 system-ui, sans-serif; }
  .cw-place { fill: var(--cw-mark); font: 700 28px/1 system-ui, sans-serif; text-anchor: end; }
</style>`;

export type Shown = {
  /** A letter or "." for every cell. */
  letters: string;
  /** The cells of the chosen word, and the chosen cell. */
  word?: readonly number[];
  chosen?: number;
};

export function boardLayers(data: CrosswordData, { letters, word = [], chosen = -1 }: Shown, theme: PuzzleTheme | undefined) {
  const { width, height } = sizeOf(data.words);
  const grid = gridOf(data.words)!;
  const numbers = numbersOf(data.words);
  const starts = new Map(data.words.map((w, i) => [w.y * width + w.x, numbers[i]!]));
  return svg`<g class="cwb" style=${paletteStyle(PALETTE, theme)}>${BOARD_STYLE}
    <rect class="cw-back" x=${-PAD} y=${-PAD} width=${width * U + 2 * PAD} height=${height * U + 2 * PAD} rx="10"></rect>
    ${[...grid].map((c, i) => {
      if (c === ".") return null;
      const [x, y] = [(i % width) * U, Math.floor(i / width) * U];
      const place = data.solution?.cells.indexOf(i) ?? -1;
      return svg`<rect class="cw-cell ${i === chosen ? "chosen" : word.includes(i) ? "word" : ""}" x=${x} y=${y} width=${U} height=${U}></rect>
        ${place < 0 ? null : svg`<circle class="cw-ring" cx=${x + 50} cy=${y + 52} r="42"></circle><text class="cw-place" x=${x + 96} y=${y + 95}>${place + 1}</text>`}
        ${starts.has(i) ? svg`<text class="cw-number" x=${x + 6} y=${y + 29}>${starts.get(i)}</text>` : null}
        <text class="cw-letter" x=${x + 50} y=${y + 76}>${letters[i] === "." ? "" : letters[i]}</text>`;
    })}</g>`;
}

export const viewBoxOf = (data: CrosswordData) => {
  const { width, height } = sizeOf(data.words);
  return [-PAD, -PAD, width * U + 2 * PAD, height * U + 2 * PAD] as const;
};

const STYLE = html`<style>
  .cw { display: grid; gap: var(--kk-space-2); justify-items: center; width: 100%; }
  .cw > * { min-width: 0; }
  .cw > svg { width: auto; max-width: 100%; height: auto; max-height: 38dvh; }
  .cw-bar { display: grid; grid-template-columns: 44px minmax(0, 1fr) 44px; gap: var(--kk-space-2); align-items: center; width: min(100%, 420px); }
  .cw-bar p { display: grid; align-content: center; min-height: 48px; max-height: 5.4em; margin: 0; overflow: auto; font-size: 0.9375rem; line-height: 1.3; text-align: center; }
  .board .cw-bar button { width: 44px; min-width: 0; min-height: 44px; padding: 0; }
  .cw .cw-bar.cw-bar button.secondary, .cw .letter-pad.letter-pad button.wide.wide { padding: 0; }
  .cw-word { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; justify-content: center; margin: 0; font-size: 0.875rem; }
  .cw-word b { display: grid; place-items: center; width: 20px; height: 26px; border-bottom: 2px solid var(--kk-text); font-size: 1rem; }
  .cw-status { margin: 0; font-size: 0.875rem; font-weight: 600; text-align: center; }
  .cw-clues { width: 100%; text-align: left; }
  .cw-clues summary { padding: 10px 0; font-weight: 600; cursor: pointer; }
  .cw-clues h3 { margin: var(--kk-space-2) 0 0; font-size: 0.9375rem; }
  .board .cw-clues button { display: flex; gap: var(--kk-space-2); justify-content: flex-start; width: 100%; min-height: 44px; padding: 6px var(--kk-space-2); border: 0; border-radius: var(--kk-radius-md);
    background: transparent; color: var(--kk-text); font-size: 0.9375rem; font-weight: 400; line-height: 1.3; text-align: left; white-space: normal; }
  .board .cw-clues button b { flex: 0 0 1.6em; text-align: right; }
  .board .cw-clues button.full { color: var(--kk-muted); }
  .board .cw-clues button[aria-current="true"] { background: var(--kk-surface-2); box-shadow: inset 3px 0 0 var(--kk-brand); }
  [inert] .cw-bar, [inert] .cw-clues { display: none; }
  @media (min-width: 1000px) and (min-height: 501px) {
    .board:has(> .cw-host) { width: 100%; max-width: 980px; }
    .cw { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); grid-template-rows: repeat(4, auto) 1fr; column-gap: var(--kk-space-4); align-items: start; }
    .cw > * { grid-column: 1; }
    .cw > svg { max-height: 46dvh; }
    .cw > .cw-clues { grid-column: 2; grid-row: 1 / span 5; max-height: 74dvh; overflow: auto; }
  }
  @media (orientation: landscape) and (max-height: 500px) {
    .cw { grid-template-columns: minmax(0, 1fr) 340px; grid-template-rows: auto auto auto 1fr; }
    .cw > svg { grid-column: 1; grid-row: 1 / span 4; max-height: calc(100dvh - 90px); }
    .cw > .cw-bar, .cw > .letter-pad, .cw > .cw-word, .cw > .cw-status { grid-column: 2; width: 100%; }
    .cw > .cw-clues { display: none; } /* no room; tapping and the arrows reach every question */
    .cw .letter-pad { grid-template-columns: repeat(9, minmax(0, 1fr)); gap: 4px; }
    .cw .letter-pad button.wide { grid-column: span 1; }
  }
</style>`;

// --- Playing: the chosen cell and direction are not part of the state, so the board draws itself again when they change. ---

type Choice = { data: CrosswordData; cell: number; down: boolean };
let choice: Choice | null = null;

/** Words in the order of their numbers, across before down. */
function inReadingOrder(data: CrosswordData): number[] {
  const numbers = numbersOf(data.words);
  const rank = (i: number) => (data.words[i]!.down ? 1000 : 0) + numbers[i]!;
  return data.words.map((_, i) => i).sort((a, b) => rank(a) - rank(b));
}

function choiceIn(data: CrosswordData): Choice {
  if (choice?.data === data) return choice;
  const word = data.words[inReadingOrder(data)[0]!]!;
  return { data, cell: word.y * sizeOf(data.words).width + word.x, down: word.down === true };
}

export function renderPlay(ctx: Ctx) {
  return html`<div class="cw-host" style="width: 100%" ${ref((host) => host && draw(host as HTMLElement, ctx))}></div>`;
}

function draw(host: HTMLElement, ctx: Ctx) {
  const { data, state } = ctx;
  const { width, height } = sizeOf(data.words);
  const grid = gridOf(data.words)!;
  const numbers = numbersOf(data.words);
  const order = inReadingOrder(data);
  const now = choiceIn(data);
  const current = wordAt(data.words, width, now.cell, now.down);
  const word = data.words[current]!;
  const cells = wordCells(word, width);
  const solved = isSolved(data, state);

  /** Chooses a cell; keeps the direction if there is a word in it. */
  const choose = (cell: number, down = now.down, focus = host.contains(document.activeElement) && document.activeElement!.closest(".cell-board") !== null) => {
    choice = { data, cell, down: wordAt(data.words, width, cell, down) >= 0 ? down : !down };
    draw(host, ctx);
    if (focus) focusCell(host, cell);
  };
  const chooseWord = (index: number) => {
    const next = data.words[index]!;
    const own = wordCells(next, width);
    choose(own.find((c) => state.cells[c] === ".") ?? own[0]!, next.down === true);
  };
  const step = (by: number) => chooseWord(order[(order.indexOf(current) + by + order.length) % order.length]!);
  const enter = (letter: string) => {
    if (solved) return;
    const at = cells.indexOf(now.cell);
    const empty = state.cells[now.cell] === ".";
    // Backspace on an empty cell clears the one before it.
    const target = letter === "" && empty ? cells[at - 1] : now.cell;
    if (target === undefined) return;
    choose(letter === "" ? target : (cells[at + 1] ?? target));
    ctx.dispatch({ cell: target, letter });
  };
  const key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const dir = directionKey(e);
    const letter = typedLetter(e);
    if (letter) enter(letter);
    else if (e.key === "Backspace" || e.key === "Delete") enter("");
    else if (dir && /^Arrow/.test(e.key)) {
      let [x, y] = [now.cell % width, Math.floor(now.cell / width)];
      do {
        x += DELTA[dir][0];
        y += DELTA[dir][1];
      } while (x >= 0 && y >= 0 && x < width && y < height && grid[y * width + x] === ".");
      if (x >= 0 && y >= 0 && x < width && y < height) choose(y * width + x, DELTA[dir][1] !== 0, true);
    } else return;
    e.preventDefault();
  };

  const nameOf = (i: number) => t(data.words[i]!.down ? "cwDownNumber" : "cwAcrossNumber", { number: numbers[i]! });
  const describe = (cell: number) => {
    const at = [false, true].map((down) => wordAt(data.words, width, cell, down)).filter((i) => i >= 0).map(nameOf);
    return t("cwCell", { row: Math.floor(cell / width) + 1, column: (cell % width) + 1, words: at.join(", "), letter: state.cells[cell] === "." ? t("cwEmpty") : state.cells[cell]! });
  };
  const open = [...grid].filter((c, i) => c !== "." && state.cells[i] === ".").length;
  const wrong = [...grid].filter((c, i) => c !== state.cells[i]).length;
  const list = (down: boolean) => {
    const own = order.filter((i) => Boolean(data.words[i]!.down) === down);
    return own.length === 0
      ? null
      : html`<h3>${t(down ? "cwDown" : "cwAcross")}</h3>
          ${own.map((i) => html`<button type="button" class=${wordCells(data.words[i]!, width).every((c) => state.cells[c] !== ".") ? "full" : ""} aria-current=${i === current ? "true" : "false"} @click=${() => chooseWord(i)}><b>${numbers[i]}</b><span>${data.words[i]!.clue} ${lengthOf(wordCells(data.words[i]!, width).length)}</span></button>`)}`;
  };

  render(
    html`<div class="cw" @keydown=${key}>
      ${STYLE}
      <svg viewBox=${viewBoxOf(data).join(" ")} role="group" aria-label=${t("crosswordBoard")}>
        ${boardLayers(data, solved ? { letters: state.cells } : { letters: state.cells, word: cells, chosen: now.cell }, ctx.theme)}
        ${cellBoard({
          width,
          height,
          unit: U,
          describe,
          skip: (cell) => grid[cell] === ".",
          onTap: (cell) => choose(cell, cell === now.cell ? !now.down : now.down, true),
          onKey: (e) => /^Arrow/.test(e.key), // handled above
        })}
      </svg>
      <div class="cw-bar">
        <button type="button" class="secondary" aria-label=${t("cwPrevious")} @click=${() => step(-1)}>${icon("chevronLeft", 26)}</button>
        <p aria-live="polite"><span><b>${nameOf(current)}:</b> ${word.clue} ${lengthOf(cells.length)}</span></p>
        <button type="button" class="secondary" aria-label=${t("cwNext")} @click=${() => step(1)}>${icon("chevronRight", 26)}</button>
      </div>
      ${letterPad({ onLetter: enter, onErase: () => enter("") })}
      ${data.solution
        ? html`<p class="cw-word"><span>${t("cwSolution")}:</span> ${data.solution.cells.map((c) => html`<b>${state.cells[c] === "." ? "" : state.cells[c]}</b>`)}</p>`
        : null}
      ${open === 0 && !solved ? html`<p class="cw-status" role="status">${tn("cwWrong", wrong)}</p>` : null}
      <details class="cw-clues" ?open=${matchMedia("(min-width: 1000px)").matches}>
        <summary>${t("cwAllClues")}</summary>
        ${list(false)}${list(true)}
      </details>
    </div>`,
    host,
  );
}

const lengthOf = (count: number) => `(${count})`;

// Card preview (M32): the empty grid.
export function renderPreview(data: CrosswordData, theme: PuzzleTheme | undefined) {
  return previewSvg(viewBoxOf(data), boardLayers(data, { letters: gridOf(data.words)!.replace(/./g, ".") }, theme));
}
