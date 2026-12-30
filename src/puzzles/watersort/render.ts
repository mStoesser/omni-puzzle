import { html, svg } from "lit-html";
import { live } from "lit-html/directives/live.js";
import { fixedOn, isDark } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { hasMove, initState, isDone, pourable } from "./logic.ts";
import type { WaterData, WaterMove, WaterState } from "./logic.ts";
import { WATER_COLORS } from "./rules.ts";

type Ctx = PlayContext<WaterData, WaterState, WaterMove>;

// Board units: a glass stands in a column COLUMN wide; every row has room above for a lifted glass.
const COLUMN = 120;
const GLASS = 80;
const PORTION = 62;
const ABOVE = 56;
const BELOW = 16;
const ONE_ROW = 5; // up to this many glasses stand in one row

// Colors per role (M29). The colors of the water belong to the rules (WATER_COLORS).
export const PALETTE: Palette = {
  scope: ".ws",
  vars: {
    "--ws-board": { light: "#f6f3ec", dark: "#1f2228", theme: "board" },
    "--ws-glass": { light: "#7b756a", dark: "#8b93a3", theme: "wall" },
    "--ws-letter": { light: "#ffffff", dark: "#15171b", theme: (c) => (isDark(c.board) ? "#15171b" : "#ffffff") },
    ...Object.fromEntries(
      Object.entries(WATER_COLORS).map(([id, color]) => [`--ws-${id}`, { ...color, theme: (c: { board: string }) => fixedOn(c.board, color) }]),
    ),
  },
};

const STYLE = svg`<style>
  ${paletteCss(PALETTE)}
  .ws-board { fill: var(--ws-board); }
  .ws-glass { fill: none; stroke: var(--ws-glass); stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
  .ws-water { transition: fill-opacity 0.25s; }
  .ws-letter { fill: var(--ws-letter); font: 700 30px/1 var(--kk-font-display, system-ui), system-ui; text-anchor: middle;
               dominant-baseline: central; }
  .ws-cork { fill: var(--ws-glass); }
  .ws-tap { fill: transparent; }
  .ws-column { cursor: pointer; outline: none; stroke: none; }
  .ws-column:focus-visible .ws-tap { stroke: var(--focus); stroke-width: 5; }
  .ws-lift { transition: transform 0.12s; }
  .ws-column[data-up="yes"] .ws-lift { transform: translateY(-30px); }
  @media (prefers-reduced-motion: reduce) { .ws-water, .ws-lift { transition: none; } }
</style>`;

/** A glass with its content; (x, y) is its top left corner, `u` the height of a portion. */
function glassDrawing(glass: string, size: number, x: number, y: number, w: number, u: number) {
  const h = size * u;
  const r = w * 0.3;
  const portion = (i: number) => {
    const color = glass[i];
    const top = y + h - (i + 1) * u;
    // The lowest portion has the round bottom of the glass.
    const d = i === 0
      ? `M ${x} ${top} h ${w} v ${u - r} a ${r} ${r} 0 0 1 ${-r} ${r} h ${2 * r - w} a ${r} ${r} 0 0 1 ${-r} ${-r} z`
      : `M ${x} ${top} h ${w} v ${u} h ${-w} z`;
    return svg`<path class="ws-water" d=${d} fill=${color ? `var(--ws-${color})` : "transparent"} fill-opacity=${color ? 1 : 0}></path>
      <text class="ws-letter" x=${x + w / 2} y=${top + u / 2 + 2}>${color?.toUpperCase() ?? ""}</text>`;
  };
  return svg`
    ${Array.from({ length: size }, (_, i) => portion(i))}
    <path class="ws-glass" d="M ${x} ${y - 12} V ${y + h - r} a ${r} ${r} 0 0 0 ${r} ${r} h ${w - 2 * r} a ${r} ${r} 0 0 0 ${r} ${-r} V ${y - 12}"></path>
    ${isDone(glass, size) ? svg`<rect class="ws-cork" x=${x + 8} y=${y - 28} width=${w - 16} height="24" rx="6"></rect>` : null}`;
}

type Layout = { columns: number; width: number; height: number; rowHeight: number };

function layout(data: WaterData): Layout {
  const n = data.glasses.length;
  const columns = n <= ONE_ROW ? n : Math.ceil(n / 2);
  const rowHeight = ABOVE + data.size * PORTION + BELOW;
  return { columns, width: columns * COLUMN, height: rowHeight * Math.ceil(n / columns), rowHeight };
}

const viewBox = (l: Layout) => [0, 0, l.width, l.height] as const;

/** Column and row of a glass; a shorter second row stands in the middle. */
function place(i: number, count: number, l: Layout): { x: number; y: number } {
  const row = Math.floor(i / l.columns);
  const inRow = Math.min(l.columns, count - row * l.columns);
  return { x: (i % l.columns) * COLUMN + ((l.columns - inRow) * COLUMN) / 2, y: row * l.rowHeight };
}

function glassAt(glass: string, size: number, at: { x: number; y: number }) {
  return glassDrawing(glass, size, at.x + (COLUMN - GLASS) / 2, at.y + ABOVE, GLASS, PORTION);
}

// --- Playing: the first tap lifts a glass, the second one pours. Dragging from glass to glass works too. ---

/** The lifted glass belongs to one state: after a move, undo or restart nothing is lifted. */
let lifted: { state: WaterState; glass: number } | null = null;
/** The press that lifted the glass, so letting go over it keeps it lifted. */
let lifting: number | null = null;

// Roving tabindex: only one glass is in the tab order; arrow keys move the focus.
let focused = 0;

export function renderPlay(ctx: Ctx) {
  const { data, state } = ctx;
  const l = layout(data);
  const { glasses } = state;
  if (lifted?.state !== state) lifted = null;
  if (focused >= glasses.length) focused = 0;
  const water = glasses.filter((g) => g !== "").length;
  const stuck = water > 0 && !glasses.every((g) => g === "" || isDone(g, data.size)) && !hasMove(data, state);
  return html`
    <svg
      class="ws board"
      viewBox=${viewBox(l).join(" ")}
      style=${paletteStyle(PALETTE, ctx.theme)}
      role="group"
      aria-label=${t("watersortBoard")}
      @pointerdown=${(e: PointerEvent) => press(e, ctx)}
      @pointerup=${(e: PointerEvent) => release(e, ctx)}
      @pointercancel=${(e: PointerEvent) => lift(e.currentTarget as Element, ctx, null)}
    >
      ${STYLE}<rect class="ws-board" width=${l.width} height=${l.height} rx="16"></rect>
      ${glasses.map((glass, i) => {
        const at = place(i, glasses.length, l);
        return svg`<g
          class="ws-column"
          data-i=${i}
          data-up=${live(lifted?.glass === i ? "yes" : "no")}
          role="button"
          tabindex=${i === focused ? 0 : -1}
          aria-label=${`${t("wsGlass", { n: i + 1 })}: ${describeGlass(glass, data.size)}`}
          @keydown=${(e: KeyboardEvent) => keydown(e, ctx, i)}
        ><rect class="ws-tap" x=${at.x + 4} y=${at.y + 4} width=${COLUMN - 8} height=${l.rowHeight - 8} rx="14"></rect>
          <g class="ws-lift">${glassAt(glass, data.size, at)}</g></g>`;
      })}
    </svg>
    <p class=${stuck ? "notice ws-notice" : "hint"} aria-live="polite">
      ${stuck ? t("wsStuck") : t("wsProgress", { done: glasses.filter((g) => isDone(g, data.size)).length, total: data.glasses.join("").length / data.size })}
    </p>
    <p class="visually-hidden ws-status" aria-live="polite"></p>
  `;
}

/** What is in a glass from bottom to top, for screen readers. */
export function describeGlass(glass: string, size: number): string {
  if (glass === "") return t("wsEmpty");
  if (isDone(glass, size)) return t("wsDone", { color: glass[0]!.toUpperCase() });
  return t("wsContent", { colors: [...glass.toUpperCase()].join(", "), free: size - glass.length });
}

function lift(board: Element, ctx: Ctx, glass: number | null) {
  const can = glass !== null && ctx.state.glasses[glass] !== "" && !isDone(ctx.state.glasses[glass]!, ctx.data.size);
  lifted = can ? { state: ctx.state, glass } : null;
  if (!can) lifting = null;
  for (const column of board.querySelectorAll(".ws-column")) column.setAttribute("data-up", can && Number(column.getAttribute("data-i")) === glass ? "yes" : "no");
}

/** Pours from the lifted glass into this one, or lifts this one instead if that is not possible. */
function pourInto(board: Element, ctx: Ctx, glass: number, otherwise: number | null) {
  const from = lifted!.glass;
  const { glasses } = ctx.state;
  if (pourable(glasses[from]!, glasses[glass]!, ctx.data.size) === 0) return lift(board, ctx, otherwise);
  lift(board, ctx, null);
  ctx.dispatch({ from, to: glass });
}

function glassUnder(e: PointerEvent): number | null {
  // The pointer may be captured by the element where it went down.
  const column = document.elementFromPoint(e.clientX, e.clientY)?.closest(".ws-column");
  return column && (e.currentTarget as Element).contains(column) ? Number(column.getAttribute("data-i")) : null;
}

function press(e: PointerEvent, ctx: Ctx) {
  if (!e.isPrimary || e.button !== 0) return;
  const glass = glassUnder(e);
  if (glass === null) return;
  focused = glass;
  if (lifted?.state === ctx.state) return; // pours or puts down when released
  lift(e.currentTarget as Element, ctx, glass);
  if (lifted) lifting = e.pointerId;
}

function release(e: PointerEvent, ctx: Ctx) {
  if (!e.isPrimary || lifted?.state !== ctx.state) return;
  const board = e.currentTarget as Element;
  const glass = glassUnder(e);
  const dragged = lifting === e.pointerId;
  lifting = null;
  if (glass === null) return dragged ? undefined : lift(board, ctx, null);
  if (glass === lifted.glass) return dragged ? undefined : lift(board, ctx, null);
  pourInto(board, ctx, glass, dragged ? null : glass);
}

// Keyboard: arrow keys move, Enter lifts and pours, Escape puts the glass down.
function keydown(e: KeyboardEvent, ctx: Ctx, i: number) {
  const element = e.currentTarget as SVGElement;
  const board = element.ownerSVGElement!;
  const status = board.parentElement?.querySelector(".ws-status");
  const up = lifted?.state === ctx.state;
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    focused = i;
    if (!up) lift(board, ctx, i);
    else if (lifted!.glass === i) lift(board, ctx, null);
    else pourInto(board, ctx, i, i);
    if (status) status.textContent = lifted ? t("wsLifted", { n: lifted.glass + 1 }) : "";
    return;
  }
  if (e.key === "Escape" && up) {
    e.preventDefault();
    e.stopPropagation();
    lift(board, ctx, null);
    return;
  }
  const { columns } = layout(ctx.data);
  const step = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns } as Record<string, number>)[e.key];
  if (step === undefined) return;
  e.preventDefault();
  const next = board.querySelector<SVGElement>(`.ws-column[data-i="${i + step}"]`);
  if (!next) return;
  element.setAttribute("tabindex", "-1");
  next.setAttribute("tabindex", "0");
  focused = i + step;
  next.focus();
}

// Card preview (M32)
export function renderPreview(data: WaterData, theme: PuzzleTheme | undefined) {
  const l = layout(data);
  return previewSvg(
    viewBox(l),
    svg`<g class="ws" style=${paletteStyle(PALETTE, theme)}>${STYLE}<rect class="ws-board" width=${l.width} height=${l.height}></rect>
      ${initState(data).glasses.map((glass, i) => glassAt(glass, data.size, place(i, data.glasses.length, l)))}</g>`,
  );
}

/** The glasses side by side in the grid editor (100 units per portion). */
export function editorLayers(data: WaterData, theme: PuzzleTheme | undefined) {
  return svg`<g class="ws" style=${paletteStyle(PALETTE, theme)}>${STYLE}
    <rect class="ws-board" width=${data.glasses.length * 100} height=${data.size * 100}></rect>
    ${data.glasses.map((glass, i) => glassDrawing(glass, data.size, i * 100 + 12, 0, 76, 100))}</g>`;
}
