import { html, svg } from "lit-html";
import { CONFLICT_COLOR, detailOn, fixedOn } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t, tn } from "../../i18n/t.ts";
import { cellBoard } from "../../ui/components/cell-board.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { blocked, bridgesAt, isSolved, islandsOf, linkAlong, linkAt, linksOf, widthOf } from "./logic.ts";
import type { BridgesData, BridgesMove, BridgesState } from "./logic.ts";

type Ctx = PlayContext<BridgesData, BridgesState, BridgesMove>;

const U = 100; // board units per cell

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go.
export const PALETTE: Palette = {
  scope: ".br",
  vars: {
    "--br-board": { light: "#e8f2f5", dark: "#17232a", theme: "board" },
    "--br-line": { light: "#c3d9e0", dark: "#2c414b", theme: "line" },
    "--br-island": { light: "#ffffff", dark: "#d5e6ec", theme: "figure" },
    "--br-number": { light: "#17333d", dark: "#14262e", theme: (c) => detailOn(c.figure) },
    "--br-bridge": { light: "#2f7b92", dark: "#7cc3d9", theme: "piece" },
    "--br-done": { light: "#8fd0a8", dark: "#6fbf8f", theme: "done" },
    "--br-done-number": { light: "#10301e", dark: "#0c2517", theme: (c) => detailOn(c.done) },
    "--br-wrong": { ...CONFLICT_COLOR, theme: (c) => fixedOn(c.board, CONFLICT_COLOR) },
  },
};

const BOARD_STYLE = svg`<style>
  ${paletteCss(PALETTE)}
  .br-back { fill: var(--br-board); }
  .br-way { stroke: var(--br-line); stroke-width: 4; stroke-dasharray: 3 12; stroke-linecap: round; }
  .br-bridge { stroke: var(--br-bridge); stroke-width: 9; }
  .br-maybe { stroke: var(--br-wrong); stroke-width: 9; stroke-dasharray: 16 10; }
  .br-island { fill: var(--br-island); stroke: var(--br-bridge); stroke-width: 6; }
  .br-island.done { fill: var(--br-done); }
  .br-island.over { stroke: var(--br-wrong); stroke-width: 10; }
  .br-number { fill: var(--br-number); font: 700 50px/1 var(--kk-font-display, system-ui), system-ui; text-anchor: middle; dominant-baseline: central; }
  .br-number.done { fill: var(--br-done-number); }
</style>`;

const STYLE = html`<style>
  .br-side { width: 100%; }
  .br-note { margin: 0; font-weight: 600; font-variant-numeric: tabular-nums; text-align: center; }
  @media (orientation: landscape) and (max-height: 500px) { .br-side { width: 200px; } }
</style>`;

/** Islands and bridges; `maybe`: links that differ between two solutions (editor). */
export function boardLayers(data: BridgesData, bridges: string, theme: PuzzleTheme | undefined, maybe: ReadonlySet<number> = new Set()) {
  const w = widthOf(data);
  const h = data.rows.length;
  const cells = data.rows.join("");
  const count = bridgesAt(data, bridges);
  const at = (p: number) => [((p % w) + 0.5) * U, (Math.floor(p / w) + 0.5) * U] as const;
  return svg`<g class="br" style=${paletteStyle(PALETTE, theme)}>${BOARD_STYLE}
    <rect class="br-back" width=${w * U} height=${h * U} rx="16"></rect>
    ${linksOf(data).map((l, i) => {
      const [[x1, y1], [x2, y2]] = [at(l.a), at(l.b)];
      const n = Number(bridges[i] ?? 0);
      const line = (kind: string, d: number) => svg`<line class=${kind} x1=${x1 + (l.vertical ? d : 0)} y1=${y1 + (l.vertical ? 0 : d)} x2=${x2 + (l.vertical ? d : 0)} y2=${y2 + (l.vertical ? 0 : d)}></line>`;
      if (maybe.has(i)) return line("br-maybe", 0);
      return n === 0 ? line("br-way", 0) : n === 1 ? line("br-bridge", 0) : [line("br-bridge", -10), line("br-bridge", 10)];
    })}
    ${islandsOf(data).map((p) => {
      const [x, y] = at(p);
      const [have, want] = [count.get(p) ?? 0, Number(cells[p])];
      const state = have === want ? "done" : have > want ? "over" : "";
      return svg`<circle class="br-island ${state}" cx=${x} cy=${y} r="38"></circle><text class="br-number ${state}" x=${x} y=${y + 3}>${cells[p]}</text>`;
    })}</g>`;
}

const viewBox = (data: BridgesData) => [0, 0, widthOf(data) * U, data.rows.length * U] as const;

export function renderPlay(ctx: Ctx) {
  const { data, state } = ctx;
  const { bridges } = state;
  const w = widthOf(data);
  const cells = data.rows.join("");
  const count = bridgesAt(data, bridges);
  const links = linksOf(data);
  const left = islandsOf(data).filter((p) => count.get(p) !== Number(cells[p])).length;
  const build = (link: number | null) => {
    if (link !== null && !blocked(data, bridges, link)) ctx.dispatch({ link });
  };
  const describe = (p: number) => {
    const place = t("geCell", { column: (p % w) + 1, row: Math.floor(p / w) + 1 });
    if (cells[p] !== ".") return `${place}: ${t("brIsland", { want: cells[p]!, have: count.get(p) ?? 0 })}`;
    const on = links.findIndex((l, i) => bridges[i] !== "0" && l.between.includes(p));
    return `${place}: ${on < 0 ? t("brWater") : tn("brBridges", Number(bridges[on]))}`;
  };
  return html`<div class="wrap-board">
    ${STYLE}
    <svg viewBox=${viewBox(data).join(" ")} role="group" aria-label=${t("bridgesBoard")}>
      ${boardLayers(data, bridges, ctx.theme)}
      ${cellBoard({
        width: w,
        height: data.rows.length,
        unit: U,
        describe,
        onTap: (p) => build(linkAt(data, bridges, p)),
        onStroke: (path) => build(linkAlong(data, path[0]!, path.at(-1)!)),
        onKey: (e, p) => {
          const key = e.key.toLowerCase();
          if (key !== "h" && key !== "v") return false;
          build(linkAt(data, bridges, p, key === "v"));
          return true;
        },
      })}
    </svg>
    <div class="br-side">
      <p class="br-note" role="status">${left > 0 ? tn("brLeft", left) : isSolved(data, state) ? t("brDone") : t("brApart")}</p>
    </div>
  </div>`;
}

// Card preview (M32)
export function renderPreview(data: BridgesData, theme: PuzzleTheme | undefined) {
  return previewSvg(viewBox(data), boardLayers(data, "", theme));
}
