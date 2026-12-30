import { html, svg } from "lit-html";
import { detailOn, mix } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { ImageSource, PlayContext } from "../../core/types.ts";
import { DELTA } from "../../core/grid.ts";
import { t } from "../../i18n/t.ts";
import { pictureView } from "../../ui/components/image-field.ts";
import { directionKey } from "../../ui/components/swipe.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { isSolved, slide } from "./logic.ts";
import type { SlidingData, SlidingMove, SlidingState } from "./logic.ts";

type Ctx = PlayContext<SlidingData, SlidingState, SlidingMove>;

const U = 100; // board units per cell
const PAD = 10;

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go.
export const PALETTE: Palette = {
  scope: ".sl",
  vars: {
    "--sl-board": { light: "#ece4ee", dark: "#262029", theme: "board" },
    "--sl-frame": { light: "#c9b9cf", dark: "#4a3d50", theme: "line" },
    "--sl-tile": { light: "#8b5aa0", dark: "#c9a4d9", theme: "piece" },
    "--sl-edge": { light: "#6b4080", dark: "#9a76aa", theme: (c) => mix(c.piece, "#000000", 0.25) },
    "--sl-number": { light: "#ffffff", dark: "#2a1c30", theme: (c) => detailOn(c.piece) },
  },
};

const BOARD_STYLE = svg`<style>
  ${paletteCss(PALETTE)}
  .sl-back { fill: var(--sl-board); stroke: var(--sl-frame); stroke-width: 6; }
  .sl-tile { transition: transform 130ms ease-out; }
  .sl-face { fill: var(--sl-tile); stroke: var(--sl-edge); stroke-width: 3; }
  .sl-number { fill: var(--sl-number); font: 700 48px/1 var(--kk-font-display, system-ui), system-ui; text-anchor: middle; dominant-baseline: central; }
  .sl-badge { fill: var(--sl-tile); }
  .sl-badge + .sl-number { font-size: 22px; }
  .sl-cut { fill: none; stroke: var(--sl-board); stroke-width: 3; }
  @media (prefers-reduced-motion: reduce) { .sl-tile { transition: none; } }
</style>`;

const STYLE = html`<style>
  .sl-board { cursor: pointer; touch-action: none; user-select: none; -webkit-user-select: none; border-radius: 10px; }
  .sl-board:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
  .sl-goal { width: min(30%, 130px); }
  .sl-goal .quiz-image { margin: 0; aspect-ratio: var(--sl-ratio); object-fit: cover; max-height: none; }
  .sl-goal summary { min-height: 44px; display: grid; place-items: center; cursor: pointer; font-size: 0.875rem; font-weight: 600; }
  .sl-goal[open] { width: min(60%, 260px); }
  [inert] .sl-goal { display: none; }
</style>`;

/** The board; `images` gives the photo, if there is one and it is available (otherwise the tiles show numbers). */
export function boardLayers(data: SlidingData, tiles: readonly number[], theme: PuzzleTheme | undefined, images?: ImageSource) {
  const { width, height } = data;
  const count = tiles.length;
  const url = data.image && images ? images.url(data.image.key) : null;
  const photo = url === "loading" ? null : url;
  const solved = tiles.every((tile, i) => tile === (i + 1) % count);
  // In the order of the tiles, not of the cells: so every tile keeps its element and glides to its new place.
  const tile = (n: number) => {
    const at = tiles.indexOf(n % count);
    const home = n - 1;
    const face = photo
      ? svg`<svg x="1" y="1" width=${U - 2} height=${U - 2} viewBox="${(home % width) * U} ${Math.floor(home / width) * U} ${U} ${U}"><image href=${photo} width=${width * U} height=${height * U} preserveAspectRatio="xMidYMid slice"></image></svg>
          <rect class="sl-cut" x="1" y="1" width=${U - 2} height=${U - 2} rx="6"></rect>
          ${data.numbers && n < count ? svg`<rect class="sl-badge" x="6" y="6" width="34" height="30" rx="8"></rect><text class="sl-number" x="23" y="22">${n}</text>` : null}`
      : svg`<rect class="sl-face" x="4" y="4" width=${U - 8} height=${U - 8} rx="12"></rect><text class="sl-number" x=${U / 2} y=${U / 2 + 3}>${n}</text>`;
    return svg`<g class="sl-tile" style="transform: translate(${(at % width) * U}px, ${Math.floor(at / width) * U}px)">${face}</g>`;
  };
  return svg`<g class="sl" style=${paletteStyle(PALETTE, theme)}>${BOARD_STYLE}
    <rect class="sl-back" x=${-PAD + 3} y=${-PAD + 3} width=${width * U + 2 * PAD - 6} height=${height * U + 2 * PAD - 6} rx="14"></rect>
    ${Array.from({ length: count - 1 }, (_, i) => tile(i + 1))}
    ${photo && solved ? tile(count) : null}</g>`;
}

const viewBox = ({ width, height }: SlidingData) => [-PAD, -PAD, width * U + 2 * PAD, height * U + 2 * PAD] as const;

/** The board with tapping and arrow keys; the editor uses it too. */
export function slidingBoard(data: SlidingData, tiles: readonly number[], theme: PuzzleTheme | undefined, images: ImageSource, onSlide: (cell: number) => void) {
  const { width } = data;
  const go = (cell: number) => slide(tiles, width, cell) && onSlide(cell);
  const down = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform((e.currentTarget as SVGSVGElement).getScreenCTM()!.inverse());
    const [x, y] = [Math.floor(p.x / U), Math.floor(p.y / U)];
    if (x >= 0 && y >= 0 && x < width && y < data.height) go(y * width + x);
  };
  const key = (e: KeyboardEvent) => {
    const dir = directionKey(e);
    if (!dir) return;
    // The tile moves in the direction of the key, so it comes from the other side of the gap.
    const gap = tiles.indexOf(0);
    const [x, y] = [(gap % width) - DELTA[dir][0], Math.floor(gap / width) - DELTA[dir][1]];
    if (x >= 0 && y >= 0 && x < width && y < data.height) go(y * width + x);
  };
  return html`<svg class="sl-board form-board" viewBox=${viewBox(data).join(" ")} role="group" tabindex="0" aria-label="${t("slidingBoard")} ${rowsText(data, tiles)}" @pointerdown=${down} @keydown=${key}>
    ${boardLayers(data, tiles, theme, images)}
  </svg>`;
}

/** The tiles row by row, for screen readers. */
function rowsText({ width, height }: SlidingData, tiles: readonly number[]): string {
  return Array.from({ length: height }, (_, y) => t("slRow", { row: y + 1, tiles: tiles.slice(y * width, (y + 1) * width).map((n) => n || t("slGap")).join(", ") })).join(" ");
}

export function renderPlay(ctx: Ctx) {
  const { data, state } = ctx;
  const inPlace = state.tiles.filter((n, i) => n === i + 1).length;
  return html`<div class="wrap-board sl-play" style="--sl-ratio: ${data.width} / ${data.height}">
    ${STYLE}${slidingBoard(data, state.tiles, ctx.theme, ctx.images, (cell) => ctx.dispatch({ cell }))}
    ${data.image && !isSolved(data, state) ? html`<details class="sl-goal"><summary>${t("slShowPhoto")}</summary>${pictureView(data.image, ctx.images)}</details>` : null}
    <p class="visually-hidden" aria-live="polite">${t("slInPlace", { count: inPlace, total: state.tiles.length - 1 })}</p>
  </div>`;
}

// Card preview (M32): always with numbers; the pictures are not part of the document.
export function renderPreview(data: SlidingData, theme: PuzzleTheme | undefined) {
  return previewSvg(viewBox(data), boardLayers(data, data.start, theme));
}
