import { html, render, svg } from "lit-html";
import { ref } from "lit-html/directives/ref.js";
import { keyDir } from "../../core/grid.ts";
import { mix } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import { CELL } from "../../ui/components/grid-editor.ts";
import { icon, iconSvg } from "../../ui/icons.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { TOOL_ICONS } from "../../ui/tool-icons.ts";
import { areasOf, fits, isSolved, occupied, shapeOf, sizeOf, turnsOf } from "./logic.ts";
import type { Cell, Placement, ShapesData, ShapesMove, ShapesState } from "./logic.ts";

type Ctx = PlayContext<ShapesData, ShapesState, ShapesMove>;
type Point = { x: number; y: number };

const PAD = 10;
const COLORS = 6;

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go. The outlines tell pieces
// apart; the colors only help.
const PIECES = [["#4a7fd0", "#6b9bea"], ["#c9762a", "#e39a52"], ["#3b8f5d", "#5cb780"], ["#8a5fc4", "#a987e0"], ["#c0507f", "#e07ba6"], ["#2b8b98", "#4db3c0"]] as const;

export const PALETTE: Palette = {
  scope: ".sh",
  vars: {
    "--sh-board": { light: "#efece4", dark: "#23262c", theme: "board" },
    "--sh-line": { light: "#cdc6b6", dark: "#414650", theme: "line" },
    ...Object.fromEntries(PIECES.map(([light, dark], i) => [`--sh-piece-${i}`, { light, dark, theme: (c) => mix(c.piece, c.accent, i / (COLORS - 1)) } satisfies Palette["vars"][string]])),
  },
};

const BOARD_STYLE = svg`<style>
  ${paletteCss(PALETTE)}
  .sh-floor { fill: var(--sh-board); stroke: var(--sh-line); stroke-width: 3; }
  .sh-off { fill: none; stroke: var(--sh-line); stroke-width: 2; stroke-dasharray: 6 10; opacity: 0.6; }
  .sh-loose { fill: none; stroke: var(--sh-line); stroke-width: 6; stroke-linecap: round; }
  .sh-seams { fill: none; stroke: rgba(0, 0, 0, 0.18); stroke-width: 3; }
  .sh-edge { fill: none; stroke: rgba(0, 0, 0, 0.55); stroke-width: 7; stroke-linecap: round; stroke-linejoin: round; }
  .sh-piece.selected .sh-edge { stroke: var(--kk-text); stroke-width: 11; }
  .sh-piece.faded { opacity: 0.25; }
  .sh-piece.floating { opacity: 0.85; pointer-events: none; }
  .sh-piece.floating.bad { opacity: 0.55; }
  .sh-piece.bad .sh-edge { stroke-dasharray: 14 14; }
  .sh-target { fill: var(--kk-text); opacity: 0.22; }
</style>`;

/** A piece as one area with an outline, in board units; `cells` in cells. */
function pieceArt(cells: readonly Cell[], color: number, classes = "", at: Point = { x: 0, y: 0 }) {
  const has = new Set(cells.map(([x, y]) => `${x},${y}`));
  let area = "";
  let seams = "";
  let edge = "";
  for (const [x, y] of cells) {
    area += `M${x * CELL} ${y * CELL}h${CELL}v${CELL}h-${CELL}z`;
    const right = `M${(x + 1) * CELL} ${y * CELL}v${CELL}`;
    const below = `M${x * CELL} ${(y + 1) * CELL}h${CELL}`;
    if (has.has(`${x + 1},${y}`)) seams += right;
    else edge += right;
    if (has.has(`${x},${y + 1}`)) seams += below;
    else edge += below;
    if (!has.has(`${x - 1},${y}`)) edge += `M${x * CELL} ${y * CELL}v${CELL}`;
    if (!has.has(`${x},${y - 1}`)) edge += `M${x * CELL} ${y * CELL}h${CELL}`;
  }
  return svg`<g class="sh-piece ${classes}" transform="translate(${at.x * CELL} ${at.y * CELL})">
    <path d=${area} style="fill: var(--sh-piece-${color % COLORS})"></path><path class="sh-seams" d=${seams}></path><path class="sh-edge" d=${edge}></path>
  </g>`;
}

const floor = (rows: readonly string[]) =>
  rows.flatMap((r, y) => [...r].map((c, x) => (c === "." ? null : svg`<rect class="sh-floor" x=${x * CELL} y=${y * CELL} width=${CELL} height=${CELL}></rect>`)));

const scoped = (theme: PuzzleTheme | undefined, content: unknown) => svg`<g class="sh" style=${paletteStyle(PALETTE, theme)}>${BOARD_STYLE}${content}</g>`;

/** The editor's board: the figure with its cut; cells without a piece have a dot. */
export function cutLayers(cut: readonly string[], theme: PuzzleTheme | undefined) {
  const width = cut[0]!.length;
  return scoped(theme, svg`
    ${cut.flatMap((r, y) => [...r].map((c, x) => (c === "." ? svg`<rect class="sh-off" x=${x * CELL + 6} y=${y * CELL + 6} width=${CELL - 12} height=${CELL - 12} rx="8"></rect>` : null)))}
    ${floor(cut)}
    ${cut.flatMap((r, y) => [...r].map((c, x) => (c === "#" ? svg`<path class="sh-loose" d="M${(x + 0.4) * CELL} ${(y + 0.5) * CELL}h${CELL / 5}"></path>` : null)))}
    ${areasOf(cut).map((cells, i) => pieceArt(cells.map((c): Cell => [c % width, Math.floor(c / width)]), i))}`);
}

const STYLE = html`<style>
  .sh-play { touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .sh-play > .sh-board { position: relative; z-index: 1; overflow: visible; width: min(100%, 520px); height: auto; max-height: 44dvh; cursor: pointer; }
  .sh-board:focus:not(:focus-visible) { outline: none; }
  .sh-side { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--kk-space-2); flex: 1 1 100%; min-width: 0; max-width: 460px; }
  .sh-tray { display: grid; grid-template-columns: repeat(auto-fill, minmax(72px, 1fr)); gap: 6px; }
  .board .sh-tray .sh-slot.sh-slot { min-width: 0; min-height: 0; aspect-ratio: 1; max-height: 92px; width: 100%; padding: 4px; border: 2px solid transparent; border-radius: var(--kk-radius-md); background: var(--kk-surface-2); touch-action: none; cursor: grab; opacity: 1; }
  .board .sh-tray .sh-slot.sh-slot.selected { border-color: var(--kk-brand); }
  .board .sh-tray .sh-slot.sh-slot.used { border-style: dashed; border-color: var(--kk-line); background: transparent; }
  .board .sh-tray .sh-slot.sh-slot.used.selected { border-color: var(--kk-brand); }
  .sh-slot svg { display: block; width: 100%; height: 100%; pointer-events: none; }
  .sh-slot.used svg { opacity: 0.3; }
  .sh-tools { display: flex; gap: 6px; }
  .board .sh-tools .sh-tool.sh-tool { flex: 1 1 0; min-width: 0; min-height: 48px; padding: 4px; display: flex; gap: 6px; align-items: center; justify-content: center; border: 1px solid var(--kk-line); border-radius: var(--kk-radius-md); background: var(--kk-surface-2); color: var(--kk-text); font-size: 0.875rem; font-weight: 600; }
  [inert] .sh-tools { display: none; }
  @media (orientation: landscape) and (max-height: 500px) {
    .sh-play > .sh-board { flex: 0 1 auto; width: 50%; max-height: calc(100dvh - 90px); }
    .sh-side { flex: 1 1 0; }
    .sh-tray { grid-template-columns: repeat(auto-fill, minmax(48px, 1fr)); }
    .board .sh-tools .sh-tool.sh-tool { min-height: 44px; font-size: 0.75rem; gap: 4px; }
  }
</style>`;

const FLIP_ICON = svg`<path d="M12 3v18" stroke-dasharray="2 3"/><path d="M8 7v10H2z"/><path d="M16 7v10h6z"/>`;

// --- Playing: which piece is chosen, how the pieces in the tray are turned and what is being dragged are not part of
// the state (only a piece laid down is a move), so the board draws itself again. ---

type Drag = {
  piece: number;
  pointerId: number;
  fromBoard: boolean;
  startX: number; // screen
  startY: number;
  grab: Point; // from the piece's top left to the pointer, in cells
  moving: boolean;
  at: Point; // top left of the piece, in cells, not rounded
  snap: Placement | null;
};

type View = { data: ShapesData; selected: number; turns: number[]; ghost: Point | null; drag: Drag | null };

let view: View | null = null;
/** The pointer went up after dragging: the click that follows is none. */
let dragged = false;

export function renderPlay(ctx: Ctx) {
  return html`<div class="sh-host" style="width: 100%" ${ref((host) => host && draw(host as HTMLElement, ctx))}></div>`;
}

/** The nearest place where the piece fits, at most `reach` cells away. */
function nearest({ data, state }: Ctx, piece: number, turn: number, at: Point, reach: number): Placement | null {
  let best: Placement | null = null;
  let distance = reach;
  for (let y = Math.floor(at.y - reach); y <= Math.ceil(at.y + reach); y++) {
    for (let x = Math.floor(at.x - reach); x <= Math.ceil(at.x + reach); x++) {
      const d = Math.hypot(x - at.x, y - at.y);
      if (d <= distance && fits(data, state, piece, { x, y, turn })) [best, distance] = [{ x, y, turn }, d];
    }
  }
  return best;
}

const sameForm = (piece: string, a: number, b: number) => JSON.stringify(shapeOf(piece, a)) === JSON.stringify(shapeOf(piece, b));

/** Quarter turn clockwise of what one sees. */
const turnOn = (turn: number) => (turn & 4) | ((turn + 1) & 3);
/** Mirrored left to right, as one sees it: a flip after k quarter turns is one before them and k turns back. */
const mirrored = (turn: number) => (turn < 4 ? 4 : 0) + ((4 - (turn & 3)) & 3);

function draw(host: HTMLElement, ctx: Ctx) {
  const { data, state } = ctx;
  const width = data.figure[0]!.length;
  const height = data.figure.length;
  if (view?.data !== data) view = { data, selected: 0, turns: data.pieces.map(() => 0), ghost: null, drag: null };
  const ui = view;
  state.placed.forEach((at, i) => {
    if (at) ui.turns[i] = at.turn;
  });
  const solved = isSolved(data, state);
  if (solved) [ui.ghost, ui.drag] = [null, null];
  const { selected, drag } = ui;
  const place = state.placed[selected]!;
  const taken = occupied(data, state);
  const again = () => draw(host, ctx);

  const select = (piece: number) => {
    ui.selected = piece;
    ui.ghost = null;
    again();
  };
  /** Another turn; a piece on the board stays there if it fits near its place, else it goes back to the tray. */
  const change = (next: (turn: number) => number) => {
    if (solved) return;
    const form = data.pieces[selected]!;
    const before = ui.turns[selected]!;
    const turn = next(before);
    if (sameForm(form, before, turn)) return;
    ui.turns[selected] = turn;
    if (!place) return again();
    const [a, b] = [shapeOf(form, before), shapeOf(form, turn)];
    const at = { x: place.x + (a.width - b.width) / 2, y: place.y + (a.height - b.height) / 2 };
    ctx.dispatch({ piece: selected, to: nearest(ctx, selected, turn, at, 1.2) });
  };
  const putBack = () => {
    ui.ghost = null;
    if (place && !solved) ctx.dispatch({ piece: selected, to: null });
  };
  const lay = (piece: number, to: Placement) => {
    const now = state.placed[piece];
    ui.ghost = null;
    if (now?.x === to.x && now.y === to.y && now.turn === to.turn) again();
    else ctx.dispatch({ piece, to });
  };

  /** Screen → cells; also right outside the board, over the tray. */
  const cellAt = (e: PointerEvent): Point | null => {
    const matrix = host.querySelector<SVGSVGElement>(".sh-board")?.getScreenCTM();
    if (!matrix) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    return { x: p.x / CELL, y: p.y / CELL };
  };
  const down = (e: PointerEvent, trayPiece: number | null) => {
    dragged = false;
    if (solved || ui.drag || !e.isPrimary || e.button !== 0) return;
    const p = cellAt(e);
    if (!p) return;
    const onBoard = p.x >= 0 && p.x < width ? (taken[Math.floor(p.y) * width + Math.floor(p.x)] ?? -1) : -1;
    const piece = trayPiece ?? onBoard;
    if (piece < 0) return;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const at = state.placed[piece];
    const shape = shapeOf(data.pieces[piece]!, ui.turns[piece]!);
    const fromBoard = trayPiece === null && at !== null && at !== undefined;
    // From the tray a piece hangs on the pointer by its middle; above a finger, which would hide it.
    const grab = fromBoard ? { x: p.x - at.x, y: p.y - at.y } : { x: shape.width / 2, y: e.pointerType === "touch" ? shape.height + 0.4 : shape.height / 2 };
    ui.drag = { piece, pointerId: e.pointerId, fromBoard, startX: e.clientX, startY: e.clientY, grab, moving: false, at: p, snap: null };
  };
  const move = (e: PointerEvent) => {
    const d = ui.drag;
    if (!d || d.pointerId !== e.pointerId) return;
    if (!d.moving && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 8) return;
    const p = cellAt(e);
    if (!p) return;
    if (!d.moving) [ui.selected, ui.ghost] = [d.piece, null];
    d.moving = true;
    d.at = { x: p.x - d.grab.x, y: p.y - d.grab.y };
    d.snap = nearest(ctx, d.piece, ui.turns[d.piece]!, d.at, 0.85);
    again();
  };
  const up = (e: PointerEvent) => {
    const d = ui.drag;
    if (!d || d.pointerId !== e.pointerId) return;
    ui.drag = null;
    if (!d.moving) return; // a tap: the click follows
    dragged = true;
    setTimeout(() => (dragged = false)); // after a finger no click follows
    if (d.snap) return lay(d.piece, d.snap);
    const { cells } = shapeOf(data.pieces[d.piece]!, ui.turns[d.piece]!);
    const away = cells.every(([x, y]) => data.figure[Math.round(d.at.y + y)]?.[Math.round(d.at.x + x)] !== "#");
    if (away && state.placed[d.piece]) ctx.dispatch({ piece: d.piece, to: null });
    else again();
  };
  const cancel = () => {
    if (!ui.drag) return;
    ui.drag = null;
    again();
  };

  /** Tap on the board: choose the piece there, or lay the chosen one over the empty cell. */
  const tapBoard = (e: MouseEvent) => {
    if (dragged || solved) return void (dragged = false);
    const p = cellAt(e as PointerEvent);
    const [x, y] = p ? [Math.floor(p.x), Math.floor(p.y)] : [-1, -1];
    if (!p || data.figure[y]?.[x] !== "#") return;
    const there = taken[y * width + x]!;
    if (there >= 0) return select(there);
    const turn = ui.turns[selected]!;
    const shape = shapeOf(data.pieces[selected]!, turn);
    const middle = { x: p.x - shape.width / 2, y: p.y - shape.height / 2 };
    const to = shape.cells
      .map(([dx, dy]): Placement => ({ x: x - dx, y: y - dy, turn }))
      .filter((at) => fits(data, state, selected, at))
      .sort((a, b) => Math.hypot(a.x - middle.x, a.y - middle.y) - Math.hypot(b.x - middle.x, b.y - middle.y))[0];
    if (to) lay(selected, to);
  };
  const tapTray = (piece: number) => {
    if (dragged) return void (dragged = false);
    if (piece === selected && !state.placed[piece]) change(turnOn);
    else select(piece);
  };

  const form = shapeOf(data.pieces[selected]!, ui.turns[selected]!);
  const ghostAt: Placement | null = ui.ghost && { ...ui.ghost, turn: ui.turns[selected]! };
  const ghostFits = ghostAt !== null && fits(data, state, selected, ghostAt);
  const key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || solved || ui.drag) return;
    const dir = e.key.startsWith("Arrow") ? keyDir(e.key) : null;
    const onButton = (e.target as Element).closest("button") !== null;
    if (dir) {
      const at = ui.ghost ?? (place ? { x: place.x, y: place.y } : null);
      const [dx, dy] = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] }[dir] as [number, number];
      const clamp = (value: number, max: number) => Math.max(0, Math.min(value, max));
      ui.ghost = at ? { x: clamp(at.x + dx, width - form.width), y: clamp(at.y + dy, height - form.height) } : { x: 0, y: 0 };
      again();
    } else if (e.key === "Enter" && ghostAt) {
      if (ghostFits) lay(selected, ghostAt);
    } else if (e.key === " " && !onButton) change(turnOn);
    else if (e.key.toLowerCase() === "x" && data.flip) change(mirrored);
    else if (e.key === "Delete" || e.key === "Backspace") putBack();
    else if (e.key === "Escape" && ui.ghost) {
      ui.ghost = null;
      again();
    } else return;
    e.preventDefault();
  };

  const box = Math.max(3, ...data.pieces.map((p) => Math.max(shapeOf(p, 0).width, shapeOf(p, 0).height))) * CELL + 2 * PAD;
  const floating = drag?.moving ? drag : null;
  const hidden = floating?.piece ?? (ui.ghost ? selected : -1);
  const label = (piece: number) => {
    const shape = shapeOf(data.pieces[piece]!, ui.turns[piece]!);
    const at = state.placed[piece];
    const text = t("shPiece", { number: piece + 1, size: sizeOf(data.pieces[piece]!), width: shape.width, height: shape.height });
    return at ? `${text}, ${t("shLiesAt", { column: at.x + 1, row: at.y + 1 })}` : text;
  };

  render(
    html`<div class="sh-play wrap-board" @keydown=${key}>
      ${STYLE}
      <svg class="sh-board" viewBox=${viewBoxOf(data).join(" ")} role="group" tabindex="0" aria-label=${t("shapesBoard")}
        @pointerdown=${(e: PointerEvent) => down(e, null)} @pointermove=${move} @pointerup=${up} @pointercancel=${cancel} @click=${tapBoard}>
        ${scoped(ctx.theme, svg`
          ${floor(data.figure)}
          ${[...data.pieces.keys()].sort((a, b) => Number(a === selected) - Number(b === selected)).map((i) => {
            const at = state.placed[i]; // the chosen one on top, for its outline
            return at ? pieceArt(shapeOf(data.pieces[i]!, at.turn).cells, i, i === hidden ? "faded" : i === selected && !solved ? "selected" : "", at) : null;
          })}
          ${floating?.snap ? svg`<g transform="translate(${floating.snap.x * CELL} ${floating.snap.y * CELL})">${shapeOf(data.pieces[floating.piece]!, floating.snap.turn).cells.map(([x, y]) => svg`<rect class="sh-target" x=${x * CELL} y=${y * CELL} width=${CELL} height=${CELL}></rect>`)}</g>` : null}
          ${floating ? pieceArt(shapeOf(data.pieces[floating.piece]!, ui.turns[floating.piece]!).cells, floating.piece, "floating", floating.at) : null}
          ${ghostAt ? pieceArt(form.cells, selected, `floating selected ${ghostFits ? "" : "bad"}`, ghostAt) : null}`)}
      </svg>
      <div class="sh-side">
        <div class="sh-tray" role="group" aria-label=${t("shTray")}>
          ${data.pieces.map((piece, i) => {
            const shape = shapeOf(piece, ui.turns[i]!);
            const away = state.placed[i] !== null || floating?.piece === i;
            const [x, y] = [(box - shape.width * CELL) / 2, (box - shape.height * CELL) / 2];
            return html`<button type="button" class="sh-slot ${away ? "used" : ""} ${i === selected && !solved ? "selected" : ""}" aria-pressed=${i === selected} aria-label=${label(i)} ?disabled=${solved}
              @pointerdown=${(e: PointerEvent) => down(e, i)} @pointermove=${move} @pointerup=${up} @pointercancel=${cancel} @click=${() => tapTray(i)}>
              <svg viewBox="0 0 ${box} ${box}" aria-hidden="true">${scoped(ctx.theme, svg`<g transform="translate(${x} ${y})">${pieceArt(shape.cells, i)}</g>`)}</svg>
            </button>`;
          })}
        </div>
        <div class="sh-tools" role="group" aria-label=${t("shTools")}>
          <button type="button" class="sh-tool" ?disabled=${solved || turnsOf(data.pieces[selected]!, false).length === 1} @click=${() => change(turnOn)}>${iconSvg(TOOL_ICONS.turn, 20)} ${t("shTurn")}</button>
          ${data.flip ? html`<button type="button" class="sh-tool" ?disabled=${solved} @click=${() => change(mirrored)}>${iconSvg(FLIP_ICON, 20)} ${t("shFlip")}</button>` : null}
          <button type="button" class="sh-tool" ?disabled=${solved || !place} @click=${putBack}>${icon("undo", 20)} ${t("shPutBack")}</button>
        </div>
        <p class="visually-hidden" role="status">${ui.ghost ? t(ghostFits ? "shFits" : "shFitsNot", { column: ui.ghost.x + 1, row: ui.ghost.y + 1 }) : ""}</p>
      </div>
    </div>`,
    host,
  );
}

const viewBoxOf = (data: ShapesData) => [-PAD, -PAD, data.figure[0]!.length * CELL + 2 * PAD, data.figure.length * CELL + 2 * PAD] as const;

/** Card preview (M32): the empty figure and below it the pieces, half as large. */
export function renderPreview(data: ShapesData, theme: PuzzleTheme | undefined) {
  const width = Math.max(data.figure[0]!.length, 5);
  const rows: { height: number; pieces: { index: number; x: number }[] }[] = [];
  let x = Infinity;
  data.pieces.forEach((piece, index) => {
    const shape = shapeOf(piece, 0);
    if (x + shape.width > width * 2) {
      rows.push({ height: 0, pieces: [] });
      x = 0;
    }
    const row = rows.at(-1)!;
    row.pieces.push({ index, x });
    row.height = Math.max(row.height, shape.height);
    x += shape.width + 0.6;
  });
  let y = (data.figure.length + 0.4) * 2;
  const tray = rows.map((row) => {
    const top = y;
    y += row.height + 0.6;
    return row.pieces.map((p) => pieceArt(shapeOf(data.pieces[p.index]!, 0).cells, p.index, "", { x: p.x, y: top }));
  });
  const shift = ((width - data.figure[0]!.length) / 2) * CELL;
  return previewSvg([-PAD, -PAD, width * CELL + 2 * PAD, (y / 2) * CELL + PAD], scoped(theme, svg`<g transform="translate(${shift} 0)">${floor(data.figure)}</g><g transform="scale(0.5)">${tray}</g>`));
}
