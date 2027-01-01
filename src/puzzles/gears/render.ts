import { html, render, svg } from "lit-html";
import { ref } from "lit-html/directives/ref.js";
import { CONFLICT_COLOR, detailOn, fixedOn, mix } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t, tn } from "../../i18n/t.ts";
import { cellBoard } from "../../ui/components/cell-board.ts";
import { CELL } from "../../ui/components/grid-editor.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { SIZES, gearsOn, hasRoom, initState, isSolved, leftOf, meshes, overlaps, runState } from "./logic.ts";
import type { Gear, GearsData, GearsMove, GearsState, Size, Spin } from "./logic.ts";

type Ctx = PlayContext<GearsData, GearsState, GearsMove>;

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go.
export const PALETTE: Palette = {
  scope: ".gr",
  vars: {
    "--gr-board": { light: "#eeece6", dark: "#22252a", theme: "board" },
    "--gr-line": { light: "#cfcabd", dark: "#41464e", theme: "line" },
    "--gr-fixed": { light: "#77736a", dark: "#8d939d", theme: "wall" },
    "--gr-own": { light: "#9a6a24", dark: "#d9a75a", theme: "piece" },
    "--gr-drive": { light: "#1f62a8", dark: "#6fb1f5", theme: "accent" },
    "--gr-goal": { light: "#a8442a", dark: "#f09a7e", theme: "target" },
    "--gr-done": { light: "#1d7a4c", dark: "#6fd6a0", theme: "done" },
    "--gr-on-drive": { light: "#ffffff", dark: "#0d2338", theme: (c) => detailOn(c.accent) },
    "--gr-on-goal": { light: "#ffffff", dark: "#3a140a", theme: (c) => detailOn(c.target) },
    "--gr-on-done": { light: "#ffffff", dark: "#0c2c1b", theme: (c) => detailOn(c.done) },
    "--gr-on-own": { light: "#ffffff", dark: "#33230a", theme: (c) => detailOn(c.piece) },
    "--gr-peg": { light: "#57534a", dark: "#b4bac4", theme: (c) => mix(c.wall, c.board, 0.1) },
    "--gr-wrong": { light: CONFLICT_COLOR.light, dark: CONFLICT_COLOR.dark, theme: (c) => fixedOn(c.board, CONFLICT_COLOR) },
  },
};

const STYLE = svg`<style>
  ${paletteCss(PALETTE)}
  .gr-back { fill: var(--gr-board); }
  .gr-line { stroke: var(--gr-line); stroke-width: 2; }
  .gr-axle { fill: var(--gr-board); stroke: var(--gr-peg); stroke-width: 8; }
  .gr-axle-dot { fill: var(--gr-peg); }
  .gr-room { fill: none; stroke: var(--gr-drive); stroke-width: 6; stroke-dasharray: 14 10; }
  .gr-gear { --gr-color: var(--gr-fixed); --gr-on: var(--gr-board); }
  .gr-gear.own { --gr-color: var(--gr-own); --gr-on: var(--gr-on-own); }
  .gr-gear.drive { --gr-color: var(--gr-drive); --gr-on: var(--gr-on-drive); }
  .gr-gear.goal { --gr-color: var(--gr-goal); --gr-on: var(--gr-on-goal); }
  .gr-gear.goal.done { --gr-color: var(--gr-done); --gr-on: var(--gr-on-done); }
  .gr-body { fill: var(--gr-color); }
  .gr-hole { fill: var(--gr-board); }
  .gr-mark { fill: none; stroke: var(--gr-on); stroke-width: 9; stroke-linecap: round; stroke-linejoin: round; }
  .gr-mark.full { fill: var(--gr-on); stroke-width: 3; }
  .gr-hint { display: none; }
  .gr-clash { fill: var(--gr-wrong); stroke: var(--gr-board); stroke-width: 6; }
  .gr-clash-mark { fill: none; stroke: var(--gr-board); stroke-width: 9; stroke-linecap: round; }
  .gr-off .gr-body { fill: none; stroke: var(--gr-wrong); stroke-width: 8; stroke-dasharray: 16 12; }
  @keyframes gr-turn { to { transform: rotate(360deg); } }
  .gr-wheel.cw, .gr-wheel.ccw { animation: gr-turn calc(var(--gr-size) * 5s) linear infinite; }
  .gr-wheel.ccw { animation-direction: reverse; }
  @media (prefers-reduced-motion: reduce) {
    .gr-wheel.cw, .gr-wheel.ccw { animation: none; }
    .gr-hint { display: inline; }
  }
</style>`;

const TEETH = 8; // per cell of the radius, so all gears have teeth of the same width
const outlines = new Map<Size, string>();

/** A gear around 0,0 whose first tooth points to the right; its teeth reach a bit over the radius. */
function outline(size: Size): string {
  let d = outlines.get(size);
  if (!d) {
    const count = TEETH * size;
    const pitch = (2 * Math.PI) / count;
    const point = (radius: number, angle: number) => `${(radius * Math.cos(angle)).toFixed(1)} ${(radius * Math.sin(angle)).toFixed(1)}`;
    const [inner, outer] = [size * CELL - 15, size * CELL + 11];
    d = Array.from({ length: count }, (_, i) => {
      const a = i * pitch;
      return `${i === 0 ? "M" : "L"}${point(inner, a - pitch * 0.3)}L${point(outer, a - pitch * 0.13)}L${point(outer, a + pitch * 0.13)}L${point(inner, a + pitch * 0.3)}`;
    }).join("") + "z";
    outlines.set(size, d);
  }
  return d;
}

/** How far each gear is turned (degrees) at the start, so that teeth meet gaps: from the drive outwards. */
function phases(gears: readonly Gear[]): number[] {
  const out: (number | undefined)[] = gears.map(() => undefined);
  const first = gears.findIndex((g) => (g as { kind?: string }).kind === "drive");
  for (const start of [first, ...gears.keys()]) {
    if (start < 0 || out[start] !== undefined) continue;
    out[start] = 0;
    const queue = [start];
    for (const i of queue) {
      const a = gears[i]!;
      gears.forEach((b, j) => {
        if (out[j] !== undefined || !meshes(a, b)) return;
        const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
        const [pitchA, pitchB] = [360 / (TEETH * a.size), 360 / (TEETH * b.size)];
        out[j] = (angle + 180 - pitchB * (0.5 - (angle - out[i]!) / pitchA)) % 360;
        queue.push(j);
      });
    }
  }
  return out as number[];
}

/** An arrow over the top of a gear: clockwise, or mirrored. */
const arrow = (radius: number, spin: Spin) => {
  const [x, y] = [radius * Math.cos(Math.PI / 9), radius * Math.sin(Math.PI / 9)];
  return svg`<path class="gr-mark" transform=${spin === 1 ? "" : "scale(-1 1)"} d="M${-x} ${-y}A${radius} ${radius} 0 0 1 ${x} ${-y}M${x - 21} ${-y - 5}L${x + 2} ${-y}L${x + 7} ${-y - 24}"></path>`;
};

type Look = { kind: "own" | "drive" | "goal" | "fixed"; spin?: Spin; turns?: Spin | 0; moving?: boolean; phase?: number };

/** A gear around 0,0. The symbols stand still while it turns. */
function gearArt(size: Size, { kind, spin, turns = 0, moving = false, phase = 0 }: Look) {
  const done = kind === "goal" && turns !== 0 && turns === spin;
  const radius = size === 1 ? 56 : size * CELL * 0.62;
  const holes = size === 1 ? [] : Array.from({ length: size + 2 }, (_, i) => ((i + 0.5) * 2 * Math.PI) / (size + 2));
  return svg`<g class="gr-gear ${kind} ${done ? "done" : ""}">
    <g class="gr-wheel ${moving && turns !== 0 ? (turns === 1 ? "cw" : "ccw") : ""}" style="--gr-size: ${size}">
      <g transform="rotate(${phase.toFixed(2)})">
        <path class="gr-body" d=${outline(size)}></path>
        ${kind === "own" || kind === "fixed" ? holes.map((a) => svg`<circle class="gr-hole" cx=${(size * 56 * Math.cos(a)).toFixed(1)} cy=${(size * 56 * Math.sin(a)).toFixed(1)} r=${size * 11 + 6}></circle>`) : null}
      </g>
    </g>
    ${kind === "drive" ? svg`<path class="gr-mark full" d="M6 -26L-17 5H-2L-6 28L17 -3H2z"></path>` : null}
    ${kind === "goal" ? (done ? svg`<path class="gr-mark" d="M-17 4l12 13 22 -26"></path>` : svg`<path class="gr-mark" d="M-10 26V-22L16 -11L-10 0"></path>`) : null}
    ${kind === "own" || kind === "fixed" ? svg`<circle class="gr-hole" r="13"></circle>` : null}
    ${spin ? arrow(radius, spin) : turns !== 0 ? svg`<g class="gr-hint">${arrow(radius, turns)}</g>` : null}
  </g>`;
}

type Options = { theme?: PuzzleTheme | undefined; moving?: boolean; room?: ReadonlySet<number>; grid?: boolean; problems?: ReadonlySet<string>; box?: readonly [number, number, number, number] };

/** Board units from the cells' top left; gears at the edge reach out of the grid, see frame(). */
export function boardLayers(data: GearsData, state: GearsState, { theme, moving = false, room, grid = false, problems, box = frame(data) }: Options) {
  const { width, height } = data;
  const gears = gearsOn(data, state);
  const { spins, jams } = runState(data, state);
  const turned = phases(gears);
  const at = (p: { x: number; y: number }) => `translate(${(p.x + 0.5) * CELL} ${(p.y + 0.5) * CELL})`;
  const [left, top, w, h] = grid ? [0, 0, width * CELL, height * CELL] : box;
  return svg`<g class="gr" style=${paletteStyle(PALETTE, theme)}>${STYLE}
    <rect class="gr-back" x=${left} y=${top} width=${w} height=${h} rx="14"></rect>
    ${grid ? [
      ...Array.from({ length: width - 1 }, (_, i) => svg`<line class="gr-line" x1=${(i + 1) * CELL} y1="0" x2=${(i + 1) * CELL} y2=${height * CELL}></line>`),
      ...Array.from({ length: height - 1 }, (_, i) => svg`<line class="gr-line" x1="0" y1=${(i + 1) * CELL} x2=${width * CELL} y2=${(i + 1) * CELL}></line>`),
    ] : null}
    ${data.axles.map((p, i) => svg`<g transform=${at(p)}>${room?.has(i) ? svg`<circle class="gr-room" r="38"></circle>` : null}<circle class="gr-axle" r="18"></circle><circle class="gr-axle-dot" r="6"></circle></g>`)}
    ${gears.map((g, i) => {
      const own = data.gears[i];
      const look: Look = own ? { kind: own.kind, ...(own.kind !== "fixed" && { spin: own.spin }) } : { kind: "own" };
      return svg`<g transform=${at(g)} class=${problems?.has(`${g.x},${g.y}`) ? "gr-off" : ""}>${gearArt(g.size, { ...look, turns: jams.length > 0 ? 0 : spins[i]!, moving, phase: turned[i]! })}</g>`;
    })}
    ${jams.map(([i, j]) => {
      const [a, b] = [gears[i]!, gears[j]!];
      const part = a.size / (a.size + b.size);
      return svg`<g transform=${at({ x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part })}><circle class="gr-clash" r="27"></circle><path class="gr-clash-mark" d="M0 -12V3M0 13V13.1"></path></g>`;
    })}
    ${problems ? data.axles.filter((p) => problems.has(`${p.x},${p.y}`)).map((p) => svg`<g transform=${at(p)}><circle class="gr-clash" r="27"></circle><path class="gr-clash-mark" d="M0 -12V3M0 13V13.1"></path></g>`) : null}
  </g>`;
}

/** The room gears of these sizes can need, as x, y, width, height in board units. */
function frame(data: GearsData, sizes: readonly Size[] = SIZES): [number, number, number, number] {
  let [left, top, right, bottom] = [0, 0, data.width, data.height];
  const reach = (g: Gear) => {
    left = Math.min(left, g.x + 0.5 - g.size);
    top = Math.min(top, g.y + 0.5 - g.size);
    right = Math.max(right, g.x + 0.5 + g.size);
    bottom = Math.max(bottom, g.y + 0.5 + g.size);
  };
  data.gears.forEach(reach);
  for (const p of data.axles) for (const size of sizes) if (data.stock[size - 1]! > 0 && !data.gears.some((g) => overlaps(g, { ...p, size }))) reach({ ...p, size });
  const pad = 18;
  return [left * CELL - pad, top * CELL - pad, (right - left) * CELL + 2 * pad, (bottom - top) * CELL + 2 * pad];
}

/** How far gears on the grid's edge reach over it; for the editor, which has the same margin on all sides. */
export function marginOf(data: GearsData): number {
  const over = data.gears.map((g) => g.size - 0.5 - Math.min(g.x, g.y, data.width - 1 - g.x, data.height - 1 - g.y));
  return Math.max(0, ...over) * CELL + 14;
}

const PLAY_STYLE = html`<style>
  .gr-play > svg { width: min(100%, 560px); max-height: 54dvh; }
  .gr-side { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--kk-space-2); flex: 1 1 100%; min-width: 0; max-width: 420px; }
  .gr-tray { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .board .gr-tray .gr-pick.gr-pick { min-width: 0; min-height: 76px; padding: 4px 8px; display: flex; gap: 8px; align-items: center; justify-content: center; border: 2px solid transparent; border-radius: var(--kk-radius-md); background: var(--kk-surface-2); color: var(--kk-text); font: 700 1.125rem/1 var(--kk-font-display, system-ui); }
  .board .gr-tray .gr-pick.gr-pick[aria-pressed="true"] { border-color: var(--kk-brand); }
  .board .gr-tray .gr-pick.gr-pick.none { opacity: 0.5; }
  .gr-pick svg { flex: 0 1 62px; min-width: 0; height: 62px; }
  .gr-status { min-height: 1.4em; margin: 0; font-size: 0.9375rem; text-align: center; }
  .gr-status.wrong { color: var(--danger, #c6362f); font-weight: 600; }
  [inert] .gr-tray { display: none; }
  @media (orientation: landscape) and (max-height: 500px) {
    .gr-play > svg { flex: 0 1 auto; width: 62%; max-height: calc(100dvh - 90px); }
    .gr-side { flex: 1 1 0; }
    .gr-tray { grid-template-columns: minmax(0, 1fr); }
    .board .gr-tray .gr-pick.gr-pick { min-height: 56px; }
    .gr-pick svg { height: 46px; }
  }
</style>`;

// --- Playing: the chosen size and the last message are not part of the state, so the board draws itself again. ---

type View = { data: GearsData; size: Size; message: { state: GearsState; text: string } | null };
let view: View | null = null;

export function renderPlay(ctx: Ctx) {
  return html`<div class="gr-host" style="width: 100%" ${ref((host) => host && draw(host as HTMLElement, ctx))}></div>`;
}

const SIZE_NAME = { 1: "grSmall", 2: "grMiddle", 3: "grLarge" } as const;
export const sizeName = (size: Size) => t(SIZE_NAME[size]);
export const spinName = (spin: Spin) => t(spin === 1 ? "grClockwise" : "grCounter");

function draw(host: HTMLElement, ctx: Ctx) {
  const { data, state } = ctx;
  if (view?.data !== data) view = { data, size: SIZES.find((s) => data.stock[s - 1]! > 0) ?? 1, message: null };
  const ui = view;
  const { size } = ui;
  const { spins, jams } = runState(data, state);
  const solved = isSolved(data, state);
  const again = () => draw(host, ctx);
  const say = (text: string) => {
    ui.message = { state, text };
    again();
  };
  const choose = (next: Size) => {
    ui.size = next;
    ui.message = null;
    again();
  };
  const room = new Set(solved || leftOf(data, state, size) <= 0 ? [] : data.axles.flatMap((_, i) => (state.placed[i] === "0" && hasRoom(data, state, i, size) ? [i] : [])));

  /** The axle whose gear lies over a cell; the nearest one. */
  const gearOver = (cell: number): number => {
    const [x, y] = [cell % data.width, Math.floor(cell / data.width)];
    const far = (i: number) => Math.hypot(data.axles[i]!.x - x, data.axles[i]!.y - y);
    return data.axles.flatMap((_, i) => (state.placed[i] !== "0" && far(i) < Number(state.placed[i]) ? [i] : [])).sort((a, b) => far(a) - far(b))[0] ?? -1;
  };
  const axleAt = (cell: number) => data.axles.findIndex((p) => p.y * data.width + p.x === cell);

  const tap = (cell: number) => {
    if (solved) return;
    const over = gearOver(cell);
    if (over >= 0) return ctx.dispatch({ axle: over, size: 0 });
    const axle = axleAt(cell);
    if (axle < 0) return;
    if (leftOf(data, state, size) <= 0) return say(t("grNoneLeft"));
    if (!hasRoom(data, state, axle, size)) return say(t("grNoRoom"));
    ctx.dispatch({ axle, size });
  };
  const turningText = (spin: Spin | 0) => (spin === 0 || jams.length > 0 ? t("grStill") : spinName(spin));
  const describe = (cell: number): string => {
    const index = data.gears.findIndex((g) => g.y * data.width + g.x === cell);
    const gear = data.gears[index];
    if (gear) return gearText(gear) + `, ${turningText(spins[index]!)}`;
    const axle = axleAt(cell);
    if (axle < 0) return "";
    if (state.placed[axle] === "0") return gearOver(cell) >= 0 ? t("grCovered") : room.has(axle) ? t("grAxleFree") : t("grAxle");
    const own = data.gears.length + [...state.placed.slice(0, axle)].filter((s) => s !== "0").length;
    return `${sizeName(Number(state.placed[axle]) as Size)}, ${turningText(spins[own]!)}`;
  };

  const wrong = data.gears.filter((g, i) => g.kind === "goal" && spins[i] !== 0 && spins[i] !== g.spin).length;
  const open = data.gears.filter((g, i) => g.kind === "goal" && spins[i] !== g.spin).length;
  const message = ui.message?.state === state ? ui.message.text : null;
  const status = message ?? (jams.length > 0 ? t("grJammed") : wrong > 0 ? tn("grWrongWay", wrong) : solved ? t("grAllTurn") : tn("grOpen", open));

  render(
    html`<div class="gr-play wrap-board">
      ${PLAY_STYLE}
      <svg viewBox=${frame(data).join(" ")} role="group" aria-label=${t("gearsBoard")}>
        ${boardLayers(data, state, { theme: ctx.theme, moving: true, room })}
        ${cellBoard({
          width: data.width,
          height: data.height,
          unit: CELL,
          describe,
          onTap: tap,
          onKey: (e) => {
            if (!/^[123]$/.test(e.key)) return false;
            choose(Number(e.key) as Size);
            return true;
          },
        })}
      </svg>
      <div class="gr-side">
        <p class="gr-status ${message || jams.length > 0 || wrong > 0 ? "wrong" : ""}" role="status">${status}</p>
        ${solved ? null : html`<div class="gr-tray" role="group" aria-label=${t("grStock")}>
          ${SIZES.map((s) => {
            const left = leftOf(data, state, s);
            const box = (s * CELL + 14) * { 1: 1.8, 2: 1.3, 3: 1 }[s]; // closer in size than on the board, but still told apart
            return data.stock[s - 1] === 0 ? null : html`<button type="button" class="gr-pick ${left <= 0 ? "none" : ""}" aria-pressed=${String(s === size)} aria-label=${`${sizeName(s)}: ${t("grLeft", { count: left })}`} @click=${() => choose(s)}>
              <svg viewBox="${-box} ${-box} ${2 * box} ${2 * box}" aria-hidden="true"><g class="gr" style=${paletteStyle(PALETTE, ctx.theme)}>${gearArt(s, { kind: "own" })}</g></svg><span>${left}×</span>
            </button>`;
          })}
        </div>`}
      </div>
    </div>`,
    host,
  );
  // All gears turn by the same clock, also those put in later: otherwise teeth would run into each other.
  for (const animation of host.getAnimations({ subtree: true })) if ((animation as CSSAnimation).animationName === "gr-turn") animation.startTime = 0;
}

const KIND_NAME = { drive: "grDrive", goal: "grGoal", fixed: "grFixed" } as const;

export function gearText(gear: GearsData["gears"][number]): string {
  const text = `${t(KIND_NAME[gear.kind])} (${sizeName(gear.size)})`;
  return gear.kind === "fixed" ? text : `${text}: ${spinName(gear.spin)}`;
}

/** Card preview (M32): the board at the start. */
export function renderPreview(data: GearsData, theme: PuzzleTheme | undefined) {
  const box = frame(data, []);
  return previewSvg(box, boardLayers(data, initState(data), { theme, box }));
}
