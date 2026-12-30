import { html, svg } from "lit-html";
import { CONFLICT_COLOR, fixedOn } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import { DELTA } from "../../core/grid.ts";
import type { ImageSource, PlayContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import { pictureView } from "../../ui/components/image-field.ts";
import { directionKey } from "../../ui/components/swipe.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { HORIZON } from "./edit.ts";
import { FORMATS, isScene, spotsOf } from "./logic.ts";
import type { DifferencesData, DifferencesMove, DifferencesState, Spot } from "./logic.ts";
import { SCENE_STYLE, sceneView } from "./scene.ts";

type Ctx = PlayContext<DifferencesData, DifferencesState, DifferencesMove>;
export type Side = "left" | "right";
export type Marks = { spots: readonly Spot[]; miss?: readonly [number, number] | undefined };

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go.
export const PALETTE: Palette = {
  scope: ".df",
  vars: {
    "--df-sky": { light: "#dcecf7", dark: "#22303d", theme: "board" },
    "--df-frame": { light: "#a9b3a0", dark: "#55604c", theme: "line" },
    "--df-ground": { light: "#cfe0b4", dark: "#2e3d2b", theme: "wall" },
    "--df-cursor": { light: "#1c4fb8", dark: "#ffd34d", theme: "accent" },
    "--df-found": { light: "#1c7a35", dark: "#6fe08a", theme: "done" },
    "--df-miss": { ...CONFLICT_COLOR, theme: (c) => fixedOn(c.board, CONFLICT_COLOR) },
  },
};

const BOARD_STYLE = svg`<style>
  ${paletteCss(PALETTE)}
  .df-sky { fill: var(--df-sky); }
  .df-ground { fill: var(--df-ground); }
  .df-frame { fill: none; stroke: var(--df-frame); stroke-width: 8; }
  .df-halo { fill: none; stroke: #000000; stroke-opacity: 0.45; stroke-width: 18; }
  .df-found { fill: none; stroke: var(--df-found); stroke-width: 10; }
  .df-miss { fill: none; stroke: var(--df-miss); stroke-width: 12; stroke-linecap: round; }
  .df-cursor { fill: none; stroke: var(--df-cursor); stroke-width: 8; visibility: hidden; }
  .df-board:focus-visible .df-cursor { visibility: visible; }
</style>`;

export const STYLE = html`<style>
  .df-play { display: grid; gap: var(--kk-space-2); justify-items: center; width: 100%; }
  .df-pair { display: flex; flex-wrap: wrap; gap: var(--kk-space-2); justify-content: center; width: 100%; }
  .df-pair > * { flex: 0 0 auto; width: min(100%, calc(25dvh * var(--df-ratio))); height: auto; margin: 0; }
  .df-pair.portrait { flex-wrap: nowrap; }
  .df-pair.portrait > * { width: min(calc(50% - var(--kk-space-1)), calc(56dvh * var(--df-ratio))); }
  .df-board { cursor: crosshair; touch-action: manipulation; user-select: none; -webkit-user-select: none; border-radius: 6px; }
  .df-board:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
  .df-count { margin: 0; font-weight: 600; font-variant-numeric: tabular-nums; }
  @media (min-width: 760px) {
    .board:has(> .df-play) { width: 100%; max-width: 1000px; }
    .df-pair { flex-wrap: nowrap; }
    .df-pair > *, .df-pair.portrait > * { width: min(calc(50% - var(--kk-space-1)), calc((100dvh - 130px) * var(--df-ratio)), calc(60dvh * var(--df-ratio))); }
  }
  @media (orientation: landscape) and (max-height: 500px) {
    .df-pair { flex-wrap: nowrap; }
    .df-pair > *, .df-pair.portrait > * { width: min(calc(50% - var(--kk-space-1)), calc((100dvh - 120px) * var(--df-ratio))); }
  }
</style>`;

/** One picture; a photo only if its address is known. */
function pictureLayers(data: DifferencesData, side: Side, theme: PuzzleTheme | undefined, photo: string | null, { spots, miss }: Marks) {
  const [width, height] = FORMATS[data.format];
  const ring = ({ x, y, r }: Spot) => svg`<circle class="df-halo" cx=${x} cy=${y} r=${Math.max(r, 40)}></circle><circle class="df-found" cx=${x} cy=${y} r=${Math.max(r, 40)}></circle>`;
  return svg`<g class="df" style=${paletteStyle(PALETTE, theme)}>${BOARD_STYLE}
    <rect class="df-sky" width=${width} height=${height}></rect>
    ${isScene(data)
      ? svg`${SCENE_STYLE}<rect class="df-ground" y=${height * HORIZON} width=${width} height=${height * (1 - HORIZON)}></rect>${sceneView(data.scene, side)}`
      : photo ? svg`<image href=${photo} width=${width} height=${height} preserveAspectRatio="xMidYMid slice"></image>` : null}
    <rect class="df-frame" width=${width} height=${height}></rect>
    ${spots.map(ring)}
    ${miss ? svg`<path class="df-miss" d="M${miss[0] - 24} ${miss[1] - 24}l48 48m0-48-48 48"></path>` : null}
    <g class="df-cursor" transform="translate(${width / 2} ${height / 2})"><circle r="34"></circle><path d="M0-52v30M0 52V22M-52 0h30M52 0H22"></path></g></g>`;
}

const STEP = 25;

/** Both pictures; a tap in either (or arrow keys and Enter) reports the place. The editor uses this too. */
export function picturePair(data: DifferencesData, theme: PuzzleTheme | undefined, images: ImageSource, marks: Marks, onTap: (x: number, y: number) => void) {
  const [width, height] = FORMATS[data.format];
  const tap = (e: MouseEvent) => {
    if (e.detail === 0) return; // not from a pointer
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform((e.currentTarget as SVGSVGElement).getScreenCTM()!.inverse());
    onTap(Math.max(0, Math.min(width, Math.round(p.x))), Math.max(0, Math.min(height, Math.round(p.y))));
  };
  const key = (e: KeyboardEvent) => {
    const board = e.currentTarget as SVGSVGElement;
    // The cursor only lives in the DOM: it is no part of the puzzle's state.
    const cursor = board.querySelector<SVGGElement>(".df-cursor")!;
    const at = cursor.transform.baseVal.getItem(0).matrix;
    const dir = directionKey(e);
    if (dir) {
      const step = e.shiftKey ? 4 * STEP : STEP;
      const [x, y] = [at.e + DELTA[dir][0] * step, at.f + DELTA[dir][1] * step];
      cursor.setAttribute("transform", `translate(${Math.max(0, Math.min(width, x))} ${Math.max(0, Math.min(height, y))})`);
    } else if (e.key === "Enter" || e.key === " ") onTap(at.e, at.f);
    else return;
    e.preventDefault();
  };
  const picture = (side: Side) => {
    const image = isScene(data) ? undefined : data[side];
    const url = image ? images.url(image.key) : null;
    // Without the photo there is nothing to compare; say what it would show.
    if (image && (url === null || url === "loading")) return pictureView(image, images);
    return html`<svg class="df-board" viewBox="0 0 ${width} ${height}" role="group" tabindex="0" aria-label=${`${t(side === "left" ? "dfLeft" : "dfRight")}. ${image?.alt ?? ""} ${t("dfKeys")}`} @click=${tap} @keydown=${key}>
      ${pictureLayers(data, side, theme, url, marks)}
    </svg>`;
  };
  return html`<div class="df-pair ${data.format}" style="--df-ratio: ${width / height}">${picture("left")}${picture("right")}</div>`;
}

export function renderPlay(ctx: Ctx) {
  const { data, state } = ctx;
  const spots = spotsOf(data);
  const status = t("dfFound", { found: state.found.length, total: spots.length });
  return html`<div class="df-play">
    ${STYLE}${picturePair(data, ctx.theme, ctx.images, { spots: state.found.map((i) => spots[i]!), miss: state.miss }, (x, y) => ctx.dispatch({ x, y }))}
    <p class="df-count" aria-live="polite">${status}${state.miss ? html`<span class="visually-hidden"> ${t("dfMiss")}</span>` : null}</p>
  </div>`;
}

// Card preview (M32): the left picture. Photos are not part of the document, so they stay empty frames.
export function renderPreview(data: DifferencesData, theme: PuzzleTheme | undefined) {
  const [width, height] = FORMATS[data.format];
  const empty = isScene(data) ? null : svg`<g fill="none" stroke="#8a937c" stroke-width="16" stroke-linejoin="round"><rect x=${width * 0.12} y=${height * 0.3} width=${width * 0.34} height=${height * 0.4} rx="20"></rect><rect x=${width * 0.54} y=${height * 0.3} width=${width * 0.34} height=${height * 0.4} rx="20"></rect><circle cx=${width * 0.71} cy=${height * 0.5} r="50"></circle></g>`;
  return previewSvg([0, 0, width, height], svg`${pictureLayers(data, "left", theme, null, { spots: [] })}${empty}`);
}
