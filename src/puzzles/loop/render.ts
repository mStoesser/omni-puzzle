import { html, svg } from "lit-html";
import { CONFLICT_COLOR, fixedOn } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t, tn } from "../../i18n/t.ts";
import { cellBoard } from "../../ui/components/cell-board.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { initState, isLoop, isSolved, linesAround, shapeFor, widthOf } from "./logic.ts";
import type { LoopData, LoopMove, LoopState, Shape } from "./logic.ts";

type Ctx = PlayContext<LoopData, LoopState, LoopMove>;

const U = 100; // board units per cell
const PAD = 32;

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go.
export const PALETTE: Palette = {
  scope: ".lp",
  vars: {
    "--lp-board": { light: "#f1f6f2", dark: "#1a211d", theme: "board" },
    "--lp-line": { light: "#9db5a6", dark: "#56695d", theme: "line" },
    "--lp-number": { light: "#1f3a2a", dark: "#dcebe1", theme: "figure" },
    "--lp-loop": { light: "#2b8a55", dark: "#79d49c", theme: "piece" },
    "--lp-wrong": { ...CONFLICT_COLOR, theme: (c) => fixedOn(c.board, CONFLICT_COLOR) },
  },
};

const BOARD_STYLE = svg`<style>
  ${paletteCss(PALETTE)}
  .lp-back { fill: var(--lp-board); }
  .lp-dot { fill: var(--lp-line); }
  .lp-open { stroke: var(--lp-line); stroke-width: 3; stroke-dasharray: 3 11; stroke-linecap: round; opacity: 0.8; }
  .lp-on { stroke: var(--lp-loop); stroke-width: 13; stroke-linecap: round; }
  .lp-maybe { stroke: var(--lp-wrong); stroke-width: 11; stroke-dasharray: 16 10; }
  .lp-cross { stroke: var(--lp-line); stroke-width: 6; stroke-linecap: round; }
  .lp-area { fill: var(--lp-loop); opacity: 0.28; }
  .lp-number { fill: var(--lp-number); font: 700 54px/1 var(--kk-font-display, system-ui), system-ui; text-anchor: middle; dominant-baseline: central; }
  .lp-number.met { opacity: 0.45; }
  .lp-number.over { fill: var(--lp-wrong); }
</style>`;

const STYLE = html`<style>
  .lp-side { width: 100%; }
  .lp-note { margin: 0; font-weight: 600; font-variant-numeric: tabular-nums; text-align: center; }
  .lp-play .cell-board { pointer-events: none; }
  .lp-play svg { touch-action: none; user-select: none; -webkit-user-select: none; cursor: pointer; }
  @media (orientation: landscape) and (max-height: 500px) { .lp-side { width: 200px; } }
</style>`;

const corner = (shape: Shape, c: number) => [(c % (shape.width + 1)) * U, Math.floor(c / (shape.width + 1)) * U] as const;

/** Numbers and lines; `maybe`: edges that differ between two solutions (editor). */
export function boardLayers(data: LoopData, edges: string, theme: PuzzleTheme | undefined, maybe: ReadonlySet<number> = new Set()) {
  const shape = shapeFor(data);
  const cells = data.rows.join("");
  const w = widthOf(data);
  const around = linesAround(shape, edges);
  const center = (i: number) => [((i % w) + 0.5) * U, (Math.floor(i / w) + 0.5) * U] as const;
  return svg`<g class="lp" style=${paletteStyle(PALETTE, theme)}>${BOARD_STYLE}
    <rect class="lp-back" x=${-PAD} y=${-PAD} width=${w * U + 2 * PAD} height=${data.rows.length * U + 2 * PAD} rx="16"></rect>
    ${data.area ? [...data.area.join("")].map((c, i) => (c === "#" ? svg`<rect class="lp-area" x=${(i % w) * U} y=${Math.floor(i / w) * U} width=${U} height=${U}></rect>` : null)) : null}
    ${shape.ends.map(([a, b], e) => {
      const [[x1, y1], [x2, y2]] = [corner(shape, a), corner(shape, b)];
      const [x, y] = [(x1 + x2) / 2, (y1 + y2) / 2];
      if (edges[e] === "x") return svg`<path class="lp-cross" d="M${x - 9} ${y - 9}l18 18m0-18-18 18"></path>`;
      return svg`<line class=${maybe.has(e) ? "lp-maybe" : edges[e] === "-" ? "lp-on" : "lp-open"} x1=${x1} y1=${y1} x2=${x2} y2=${y2}></line>`;
    })}
    ${shape.ofCorner.map((_, c) => svg`<circle class="lp-dot" cx=${corner(shape, c)[0]} cy=${corner(shape, c)[1]} r="6"></circle>`)}
    ${[...cells].map((c, i) => {
      if (c === ".") return null;
      const n = Number(c);
      const possible = shape.ofCell[i]!.filter((e) => edges[e] !== "x").length;
      const state = around[i]! > n || possible < n ? "over" : around[i] === n && edges.includes("-") && !data.area ? "met" : "";
      return svg`<text class="lp-number ${state}" x=${center(i)[0]} y=${center(i)[1] + 3}>${c}</text>`;
    })}</g>`;
}

const viewBox = (data: LoopData) => [-PAD, -PAD, widthOf(data) * U + 2 * PAD, data.rows.length * U + 2 * PAD] as const;

// Drawing: a tap changes the nearest edge; dragging along edges draws them all.
type Press = { pointerId: number; edge: number; drawing: boolean };
let press: Press | null = null;

/** The edge nearest to the pointer and how far it is from it; edges count from their middle, so corners belong to none. */
function edgeUnder(e: PointerEvent, shape: Shape): { edge: number; far: number } | null {
  const matrix = (e.currentTarget as SVGSVGElement).getScreenCTM();
  if (!matrix) return null;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
  let best = { edge: 0, far: Infinity };
  shape.ends.forEach(([a, b], edge) => {
    const [[x1, y1], [x2, y2]] = [corner(shape, a), corner(shape, b)];
    const far = Math.hypot(p.x - (x1 + x2) / 2, p.y - (y1 + y2) / 2);
    if (far < best.far) best = { edge, far };
  });
  return best;
}

const NEXT = { ".": "-", "-": "x", x: "." } as const;

export function renderPlay(ctx: Ctx) {
  const { data, state } = ctx;
  const { edges } = state;
  const shape = shapeFor(data);
  const w = widthOf(data);
  const cells = data.rows.join("");
  const around = linesAround(shape, edges);
  const left = [...cells].filter((c, i) => c !== "." && Number(c) !== around[i]).length;
  const at = (edge: number) => edges[edge] as LoopMove["to"];
  const set = (edge: number, to: LoopMove["to"]) => {
    if (at(edge) !== to) ctx.dispatch({ edge, to });
  };
  // Keyboard: a lattice of cells, edges and corners; corners are jumped over.
  const [lw, lh] = [2 * w + 1, 2 * data.rows.length + 1];
  const place = (p: number) => [p % lw, Math.floor(p / lw)] as const;
  const edgeAt = (p: number): number | null => {
    const [x, y] = place(p);
    if (x % 2 === y % 2) return null;
    const cell = (cx: number, cy: number) => shape.ofCell[cy * w + cx]!;
    if (y % 2 === 0) return y > 0 ? cell((x - 1) / 2, y / 2 - 1)[1]! : cell((x - 1) / 2, 0)[0]!;
    return x > 0 ? cell(x / 2 - 1, (y - 1) / 2)[3]! : cell(0, (y - 1) / 2)[2]!;
  };
  const describe = (p: number) => {
    const [x, y] = place(p);
    const edge = edgeAt(p);
    const where = { column: Math.min(w, Math.floor(x / 2) + 1), row: Math.min(data.rows.length, Math.floor(y / 2) + 1) };
    if (edge === null) {
      const i = Math.floor(y / 2) * w + Math.floor(x / 2);
      return `${t("geCell", where)}: ${cells[i] === "." ? t("lpNoNumber") : tn("lpNumber", Number(cells[i]), { have: around[i]! })}`;
    }
    const side = y % 2 === 0 ? (y / 2 === data.rows.length ? "lpBelow" : "lpAbove") : x / 2 === w ? "lpRight" : "lpLeft";
    return `${t(side, where)}: ${t(at(edge) === "-" ? "lpLine" : at(edge) === "x" ? "lpEmpty" : "lpOpen")}`;
  };
  return html`<div class="wrap-board lp-play">
    ${STYLE}
    <svg
      viewBox=${viewBox(data).join(" ")}
      role="group"
      aria-label=${t("loopBoard")}
      @pointerdown=${(e: PointerEvent) => {
        press = null;
        const hit = edgeUnder(e, shape);
        if (!e.isPrimary || !hit || hit.far > U * 0.72) return;
        if (e.button === 2) set(hit.edge, at(hit.edge) === "x" ? "." : "x");
        if (e.button !== 0) return;
        press = { pointerId: e.pointerId, edge: hit.edge, drawing: false };
        (e.currentTarget as Element).setPointerCapture(e.pointerId);
      }}
      @pointermove=${(e: PointerEvent) => {
        if (press?.pointerId !== e.pointerId) return;
        const hit = edgeUnder(e, shape);
        if (!hit || hit.edge === press.edge || hit.far > U * 0.36) return;
        // The first edge only counts once the finger has left it: until then it may be a tap.
        if (!press.drawing) set(press.edge, "-");
        press = { ...press, edge: hit.edge, drawing: true };
        set(hit.edge, "-");
      }}
      @pointerup=${(e: PointerEvent) => {
        if (press?.pointerId !== e.pointerId) return;
        const { edge, drawing } = press;
        press = null;
        if (!drawing) set(edge, NEXT[at(edge)]);
      }}
      @pointercancel=${() => (press = null)}
      @contextmenu=${(e: Event) => e.preventDefault()}
    >
      ${boardLayers(data, edges, ctx.theme)}
      <g transform="translate(-25 -25)">
        ${cellBoard({
          width: lw,
          height: lh,
          unit: U / 2,
          describe,
          skip: (p) => place(p)[0] % 2 === 0 && place(p)[1] % 2 === 0,
          onTap: () => {}, // the pointer is handled above
          onKey: (e, p) => {
            const edge = edgeAt(p);
            if (e.key !== "Enter" && e.key !== " " && e.key.toLowerCase() !== "x") return false;
            if (edge !== null) set(edge, e.key.toLowerCase() === "x" ? (at(edge) === "x" ? "." : "x") : at(edge) === "-" ? "." : "-");
            return true;
          },
        })}
      </g>
    </svg>
    <div class="lp-side">
      <p class="lp-note" role="status">
        ${isSolved(data, state) ? t("lpDone") : isLoop(shape, edges) ? t("lpTooEarly") : left > 0 ? tn("lpOpenNumbers", left) : t("lpNotClosed")}
      </p>
    </div>
  </div>`;
}

// Card preview (M32)
export function renderPreview(data: LoopData, theme: PuzzleTheme | undefined) {
  return previewSvg(viewBox(data), boardLayers(data, initState(data).edges, theme));
}
