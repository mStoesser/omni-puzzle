import { html, svg } from "lit-html";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t, tn } from "../../i18n/t.ts";
import { cellBoard } from "../../ui/components/cell-board.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { drawn, isSolved, nextPoints, usedPoints } from "./logic.ts";
import type { Line, OneStrokeData, OneStrokeMove, OneStrokeState } from "./logic.ts";

type Ctx = PlayContext<OneStrokeData, OneStrokeState, OneStrokeMove>;

const U = 100; // board units from point to point; every point is the center of a cell

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go.
export const PALETTE: Palette = {
  scope: ".os",
  vars: {
    "--os-board": { light: "#f1f5f8", dark: "#1a1f24", theme: "board" },
    "--os-line": { light: "#9fb2c0", dark: "#51626f", theme: "line" },
    "--os-point": { light: "#4d6273", dark: "#a9bccb", theme: "figure" },
    "--os-pen": { light: "#1f7fc4", dark: "#6fbcf5", theme: "piece" },
  },
};

const BOARD_STYLE = svg`<style>
  ${paletteCss(PALETTE)}
  .os-back { fill: var(--os-board); }
  .os-line { stroke: var(--os-line); stroke-width: 9; stroke-linecap: round; }
  .os-pen { stroke: var(--os-pen); stroke-width: 15; stroke-linecap: round; }
  .os-arrow { fill: none; stroke: var(--os-line); stroke-width: 9; stroke-linecap: round; stroke-linejoin: round; }
  .os-arrow.on { stroke: var(--os-pen); }
  .os-point { fill: var(--os-point); }
  .os-point.on { fill: var(--os-pen); }
  .os-end { fill: var(--os-board); stroke: var(--os-pen); stroke-width: 9; }
  .os-next { fill: none; stroke: var(--os-pen); stroke-width: 5; stroke-dasharray: 8 7; }
  .os-grid { fill: var(--os-line); opacity: 0.6; }
  .os-odd { fill: none; stroke: var(--os-point); stroke-width: 6; stroke-dasharray: 9 7; }
  .os .cb-on { fill: none; }
</style>`;

const STYLE = html`<style>
  .os-side { width: 100%; }
  .os-note { margin: 0; font-weight: 600; font-variant-numeric: tabular-nums; text-align: center; }
  @media (orientation: landscape) and (max-height: 500px) { .os-side { width: 200px; } }
</style>`;

const at = (data: OneStrokeData, p: number) => [((p % data.width) + 0.5) * U, (Math.floor(p / data.width) + 0.5) * U] as const;

function lineLayer(data: OneStrokeData, [a, b, oneWay]: Line, on: boolean) {
  const [[x1, y1], [x2, y2]] = [at(data, a), at(data, b)];
  const turn = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return svg`<line class=${on ? "os-pen" : "os-line"} x1=${x1} y1=${y1} x2=${x2} y2=${y2}></line>
    ${oneWay ? svg`<path class="os-arrow ${on ? "on" : ""}" d="M-8-15 9 0-8 15" transform="translate(${(x1 + x2) / 2} ${(y1 + y2) / 2}) rotate(${turn.toFixed(1)})"></path>` : null}`;
}

/** The figure with the drawn lines; in the editor also the free points and the marked ones. */
export function boardLayers(data: OneStrokeData, path: readonly number[], theme: PuzzleTheme | undefined, editor?: { marked: readonly number[] }) {
  const on = new Set(drawn(data, path));
  const order = data.lines.map((line, i) => ({ line, on: on.has(i) })).sort((a, b) => Number(a.on) - Number(b.on));
  const last = path.at(-1);
  const points = usedPoints(data);
  const all = Array.from({ length: data.width * data.height }, (_, p) => p);
  return svg`<g class="os" style=${paletteStyle(PALETTE, theme)}>${BOARD_STYLE}
    <rect class="os-back" width=${data.width * U} height=${data.height * U} rx="16"></rect>
    ${order.map((o) => lineLayer(data, o.line, o.on))}
    ${all.map((p) => {
      const [x, y] = at(data, p);
      if (points.has(p)) return svg`<circle class=${p === last ? "os-end" : path.includes(p) ? "os-point on" : "os-point"} cx=${x} cy=${y} r=${p === last ? 19 : 14}></circle>`;
      return editor ? svg`<circle class="os-grid" cx=${x} cy=${y} r="7"></circle>` : null;
    })}
    ${editor?.marked.map((p) => svg`<circle class="os-odd" cx=${at(data, p)[0]} cy=${at(data, p)[1]} r="30"></circle>`)}</g>`;
}

// Drawing: pressing a point begins or draws there, dragging draws on to every point the pointer reaches.
let pointer: number | null = null;

function pointUnder(e: PointerEvent, data: OneStrokeData, radius: number): number | null {
  const matrix = (e.currentTarget as SVGSVGElement).getScreenCTM();
  if (!matrix) return null;
  const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
  const [cx, cy] = [Math.floor(x / U), Math.floor(y / U)];
  if (cx < 0 || cy < 0 || cx >= data.width || cy >= data.height) return null;
  return Math.hypot(x - (cx + 0.5) * U, y - (cy + 0.5) * U) <= radius ? cy * data.width + cx : null;
}

export function renderPlay(ctx: Ctx) {
  const { data, state } = ctx;
  const { path } = state;
  const points = usedPoints(data);
  const next = nextPoints(data, state);
  const left = data.lines.length - Math.max(0, path.length - 1);
  const go = (p: number | null) => {
    if (p !== null && points.has(p)) ctx.dispatch({ to: p });
  };
  const describe = (p: number) => {
    const place = t("geCell", { column: (p % data.width) + 1, row: Math.floor(p / data.width) + 1 });
    return `${place}: ${t(p === path.at(-1) ? "osHere" : next.includes(p) ? "osReachable" : path.at(-2) === p ? "osBack" : "osPoint")}`;
  };
  return html`<div class="wrap-board">
    ${STYLE}
    <svg
      viewBox="0 0 ${data.width * U} ${data.height * U}"
      role="group"
      aria-label=${t("onestrokeBoard")}
      @pointerdown=${(e: PointerEvent) => {
        if (!e.isPrimary || e.button !== 0) return;
        pointer = e.pointerId;
        const p = pointUnder(e, data, 48);
        // The end of the line is where one goes on; pressing it is no move.
        if (p !== path.at(-1)) go(p);
      }}
      @pointermove=${(e: PointerEvent) => {
        if (pointer !== e.pointerId || path.length === 0) return;
        const p = pointUnder(e, data, 34);
        if (p !== null && (next.includes(p) || p === path.at(-2))) go(p);
      }}
      @pointerup=${() => (pointer = null)}
      @pointercancel=${() => (pointer = null)}
    >
      ${boardLayers(data, path, ctx.theme)}
      <g class="os" style=${paletteStyle(PALETTE, ctx.theme)}>${next.map((p) => svg`<circle class="os-next" cx=${at(data, p)[0]} cy=${at(data, p)[1]} r="27"></circle>`)}
      ${cellBoard({
        width: data.width,
        height: data.height,
        unit: U,
        describe,
        skip: (p) => !points.has(p),
        onTap: () => {}, // the pointer draws above
        onStroke: () => {},
        onKey: (e, p) => {
          if (e.key !== "Enter" && e.key !== " ") return false;
          go(p);
          return true;
        },
      })}</g>
    </svg>
    <div class="os-side">
      <p class="os-note" role="status">
        ${path.length === 0 ? t("osBegin") : isSolved(data, state) ? t("osDone") : next.length === 0 ? t("osStuck") : tn("osLeft", left)}
      </p>
    </div>
  </div>`;
}

// Card preview (M32)
export function renderPreview(data: OneStrokeData, theme: PuzzleTheme | undefined) {
  return previewSvg([0, 0, data.width * U, data.height * U], boardLayers(data, [], theme));
}
