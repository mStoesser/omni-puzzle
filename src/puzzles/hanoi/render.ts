import { html, svg } from "lit-html";
import { live } from "lit-html/directives/live.js";
import { detailOn, mix } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { canMove, discsOn, topDisc } from "./logic.ts";
import type { HanoiData, HanoiMove, HanoiState, Position } from "./logic.ts";

type Ctx = PlayContext<HanoiData, HanoiState, HanoiMove>;

// Board units: every peg stands in a column COLUMN wide, with room above for a lifted disc.
const COLUMN = 200;
const DISC = 50;
const ABOVE = 90;
const FOOT = 34;

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go.
export const PALETTE: Palette = {
  scope: ".hn",
  vars: {
    "--hn-board": { light: "#f7f2ed", dark: "#221e1b", theme: "board" },
    "--hn-peg": { light: "#8f7b6c", dark: "#8a7768", theme: "wall" },
    "--hn-disc": { light: "#b8693a", dark: "#d9915f", theme: "piece" },
    "--hn-disc2": { light: "#94512b", dark: "#bd7747", theme: (c) => mix(c.piece, "#000000", 0.18) },
    "--hn-number": { light: "#ffffff", dark: "#241409", theme: (c) => detailOn(c.piece) },
  },
};

const BOARD_STYLE = svg`<style>
  ${paletteCss(PALETTE)}
  .hn-back { fill: var(--hn-board); }
  .hn-peg { fill: var(--hn-peg); }
  .hn-disc { fill: var(--hn-disc); }
  .hn-disc.odd { fill: var(--hn-disc2); }
  .hn-number { fill: var(--hn-number); font: 700 30px/1 var(--kk-font-display, system-ui), system-ui; text-anchor: middle; dominant-baseline: central; }
  .hn-column { cursor: pointer; outline: none; stroke: none; }
  .hn-tap { fill: transparent; }
  .hn-column.hn-column:focus-visible .hn-tap { stroke: var(--focus); stroke-width: 6; }
  .hn-top { transition: transform 0.12s; }
  .hn-column[data-up="yes"] .hn-top { transform: translateY(var(--hn-lift)); }
  @media (prefers-reduced-motion: reduce) { .hn-top { transition: none; } }
</style>`;

const STYLE = html`<style>
  .hn-play > svg.hn-main { touch-action: none; user-select: none; -webkit-user-select: none; width: min(100%, 620px); max-height: 46dvh; }
  .hn-goal { margin: 0; display: grid; gap: var(--kk-space-1); justify-items: center; font-weight: 600; width: min(60%, 260px); }
  .hn-goal svg { width: 100%; max-height: 22dvh; height: auto; }
  @media (orientation: landscape) and (max-height: 500px) {
    .hn-play > svg.hn-main { width: auto; flex: 1 1 0; min-width: 0; max-height: calc(100dvh - 90px); }
    .hn-goal { width: 220px; }
    .hn-goal svg { max-height: 40dvh; }
  }
</style>`;

export const viewBox = (data: HanoiData) => [0, 0, data.pegs * COLUMN, ABOVE + data.start.length * DISC + FOOT] as const;

const box = (data: HanoiData) => viewBox(data).join(" ");

function disc(i: number, count: number, x: number, y: number) {
  const w = 62 + ((COLUMN - 20 - 62) * i) / Math.max(1, count - 1);
  return svg`<rect class="hn-disc ${i % 2 ? "odd" : ""}" x=${x - w / 2} y=${y + 2} width=${w} height=${DISC - 4} rx="14"></rect>
    <text class="hn-number" x=${x} y=${y + DISC / 2 + 2}>${i + 1}</text>`;
}

/** Background, pegs and foot. */
function stand(data: HanoiData, theme: PuzzleTheme | undefined, content: unknown) {
  const [, , w, h] = viewBox(data);
  const base = h - FOOT;
  return svg`<g class="hn" style=${paletteStyle(PALETTE, theme)}>${BOARD_STYLE}
    <rect class="hn-back" width=${w} height=${h} rx="16"></rect>
    <rect class="hn-peg" x="10" y=${base} width=${w - 20} height="14" rx="7"></rect>
    ${Array.from({ length: data.pegs }, (_, p) => svg`<rect class="hn-peg" x=${(p + 0.5) * COLUMN - 6} y=${ABOVE - 24} width="12" height=${base - ABOVE + 26} rx="6"></rect>`)}
    ${content}</g>`;
}

const pegDiscs = (data: HanoiData, discs: Position, peg: number, top = true) => {
  const [, , , h] = viewBox(data);
  const list = discsOn(discs, peg);
  return list.map((i, level) => (level === list.length - 1 && !top ? null : disc(i, discs.length, (peg + 0.5) * COLUMN, h - FOOT - (level + 1) * DISC)));
};

/** A position as a picture. */
export const boardLayers = (data: HanoiData, discs: Position, theme: PuzzleTheme | undefined) =>
  stand(data, theme, Array.from({ length: data.pegs }, (_, p) => pegDiscs(data, discs, p)));

/** What is on a peg from top to bottom, for screen readers. */
export function describePeg(discs: Position, peg: number): string {
  const list = discsOn(discs, peg).reverse();
  return `${t("hnPeg", { n: peg + 1 })}: ${list.length === 0 ? t("hnEmpty") : t("hnDiscs", { list: list.map((i) => i + 1).join(", ") })}`;
}

// --- Playing: the first tap lifts the top disc, the second one puts it down; dragging works too. ---

/** The lifted disc belongs to one state: after a move, undo or restart nothing is lifted. */
let lifted: { state: HanoiState; peg: number } | null = null;
/** The press that lifted the disc: letting go over the same peg keeps it lifted. */
let lifting: number | null = null;

function lift(board: Element, ctx: Ctx, peg: number | null) {
  lifted = peg !== null && topDisc(ctx.state.discs, peg) >= 0 ? { state: ctx.state, peg } : null;
  for (const column of board.querySelectorAll<SVGElement>(".hn-column")) column.dataset.up = lifted && Number(column.dataset.i) === lifted.peg ? "yes" : "no";
}

/** Puts the lifted disc down here; if it does not fit, it stays up. */
function drop(board: Element, ctx: Ctx, peg: number) {
  const from = lifted!.peg;
  if (peg === from) return lift(board, ctx, null);
  if (!canMove(ctx.state.discs, from, peg)) return;
  lift(board, ctx, null);
  ctx.dispatch({ from, to: peg });
}

function pegUnder(e: PointerEvent, pegs: number): number | null {
  const r = (e.currentTarget as Element).getBoundingClientRect();
  const peg = Math.floor(((e.clientX - r.left) / r.width) * pegs);
  return peg < 0 || peg >= pegs || e.clientY < r.top || e.clientY > r.bottom ? null : peg;
}

function keydown(e: KeyboardEvent, ctx: Ctx, peg: number) {
  const column = e.currentTarget as SVGElement;
  const board = column.closest("svg")!;
  const up = lifted?.state === ctx.state;
  const step = ({ ArrowLeft: -1, ArrowRight: 1 } as Record<string, number>)[e.key];
  if (e.key === "Enter" || e.key === " ") {
    if (up) drop(board, ctx, peg);
    else lift(board, ctx, peg);
  } else if (e.key === "Escape" && up) {
    e.stopPropagation();
    lift(board, ctx, null);
  } else if (step !== undefined) {
    const next = board.querySelector<SVGElement>(`.hn-column[data-i="${peg + step}"]`);
    if (next) {
      column.setAttribute("tabindex", "-1");
      next.setAttribute("tabindex", "0");
      next.focus();
    }
  } else return;
  e.preventDefault();
}

export function renderPlay(ctx: Ctx) {
  const { data, state } = ctx;
  const { discs } = state;
  const [, , , h] = viewBox(data);
  if (lifted?.state !== state) lifted = null;
  return html`<div class="wrap-board hn-play">
    ${STYLE}
    <svg
      class="hn-main"
      viewBox=${box(data)}
      role="group"
      aria-label=${t("hanoiBoard")}
      @pointerdown=${(e: PointerEvent) => {
        if (!e.isPrimary || e.button !== 0) return;
        const peg = pegUnder(e, data.pegs);
        lifting = null;
        if (peg === null || lifted?.state === state) return; // put down when released
        lift(e.currentTarget as Element, ctx, peg);
        if (lifted) lifting = e.pointerId;
      }}
      @pointerup=${(e: PointerEvent) => {
        const peg = pegUnder(e, data.pegs);
        const first = lifting === e.pointerId;
        lifting = null;
        if (!e.isPrimary || peg === null || lifted?.state !== state || (first && peg === lifted.peg)) return;
        drop(e.currentTarget as Element, ctx, peg);
      }}
    >
      ${stand(
        data,
        ctx.theme,
        Array.from({ length: data.pegs }, (_, p) => {
          const list = discsOn(discs, p);
          const top = list.at(-1);
          const y = h - FOOT - list.length * DISC;
          return svg`<g class="hn-column" data-i=${p} data-up=${live(lifted?.peg === p ? "yes" : "no")} role="button" tabindex=${p === 0 ? 0 : -1} aria-label=${describePeg(discs, p)}
            @keydown=${(e: KeyboardEvent) => keydown(e, ctx, p)}>
            <rect class="hn-tap" x=${p * COLUMN + 5} y="5" width=${COLUMN - 10} height=${h - 10} rx="14"></rect>
            ${pegDiscs(data, discs, p, false)}
            <g class="hn-top" style="--hn-lift:${8 - y}px">${top === undefined ? null : disc(top, discs.length, (p + 0.5) * COLUMN, y)}</g></g>`;
        }),
      )}
    </svg>
    <figure class="hn-goal">
      <figcaption>${t("hnGoal")}</figcaption>
      <svg viewBox=${box(data)} role="img" aria-label=${Array.from({ length: data.pegs }, (_, p) => describePeg(data.goal, p)).join("; ")}>${boardLayers(data, data.goal, ctx.theme)}</svg>
    </figure>
  </div>`;
}

// Card preview (M32)
export function renderPreview(data: HanoiData, theme: PuzzleTheme | undefined) {
  return previewSvg(viewBox(data), boardLayers(data, data.start, theme));
}
