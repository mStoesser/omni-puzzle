import { html, svg } from "lit-html";
import { detailOn, mix } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { layout } from "./layout.ts";
import type { Layout, Place } from "./layout.ts";
import { GATE_TYPES, evaluate, initState, lampsRight, nameOf } from "./logic.ts";
import type { GateType, GatesData, GatesMove, GatesState } from "./logic.ts";

type Ctx = PlayContext<GatesData, GatesState, GatesMove>;

// Board units of a column and a row, and half the height of the parts.
const W = 130;
const H = 150;
const GATE = 30;
const PAD = 14;
/** How much of a wire below a switch lights up in a dark circuit. */
const STUB = 24;

export const GATE_NAMES: Record<GateType, MessageKey> = { and: "gtAnd", or: "gtOr", xor: "gtXor", nand: "gtNand", nor: "gtNor", not: "gtNot" };
const GATE_HELP: Record<GateType, MessageKey> = { and: "gtAndHelp", or: "gtOrHelp", xor: "gtXorHelp", nand: "gtNandHelp", nor: "gtNorHelp", not: "gtNotHelp" };

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go.
export const PALETTE: Palette = {
  scope: ".gt",
  vars: {
    "--gt-board": { light: "#f7f1f5", dark: "#1f1a1d", theme: "board" },
    "--gt-wire": { light: "#b3a3ad", dark: "#5c4f57", theme: "line" },
    "--gt-gate": { light: "#ecdde6", dark: "#3a2f35", theme: "wall" },
    "--gt-edge": { light: "#8a6f7e", dark: "#8d7682", theme: (c) => mix(c.wall, detailOn(c.wall), 0.45) },
    "--gt-text": { light: "#3b2632", dark: "#f3e4ec", theme: "figure" },
    "--gt-switch": { light: "#a03a7c", dark: "#d784b8", theme: "piece" },
    "--gt-switch-text": { light: "#ffffff", dark: "#260f1d", theme: (c) => detailOn(c.piece) },
    "--gt-on": { light: "#e08a00", dark: "#ffc94d", theme: "accent" },
    "--gt-on-text": { light: "#241600", dark: "#241600", theme: (c) => detailOn(c.accent) },
    "--gt-lamp": { light: "#7a5a6b", dark: "#c3a6b5", theme: "target" },
  },
};

const BOARD_STYLE = svg`<style>
  ${paletteCss(PALETTE)}
  .gt-back { fill: var(--gt-board); }
  .gt-wire { fill: none; stroke: var(--gt-board); stroke-width: 17; }
  .gt-wire.core { stroke: var(--gt-wire); stroke-width: 7; }
  .gt-wire.core.on { stroke: var(--gt-on); }
  .gt-gate { fill: var(--gt-gate); stroke: var(--gt-edge); stroke-width: 4; }
  .gt-gate.on { stroke: var(--gt-on); stroke-width: 6; }
  .gt-name { fill: var(--gt-text); font: 700 25px/1 var(--kk-font-display, system-ui), system-ui; text-anchor: middle; dominant-baseline: central; }
  .gt-letter { fill: var(--gt-text); opacity: 0.75; font: 600 20px/1 var(--kk-font-display, system-ui), system-ui; }
  .gt-switch { fill: var(--gt-board); stroke: var(--gt-switch); stroke-width: 6; }
  .gt-switch.on { fill: var(--gt-switch); }
  .gt-knob { fill: var(--gt-switch); }
  .gt-knob.on { fill: var(--gt-switch-text); }
  .gt-lamp { fill: var(--gt-board); stroke: var(--gt-lamp); stroke-width: 6; }
  .gt-lamp.on { fill: var(--gt-on); }
  .gt-ray { stroke: var(--gt-on); stroke-width: 7; stroke-linecap: round; }
  .gt-off { stroke: var(--gt-lamp); stroke-width: 6; stroke-linecap: round; }
  .gt-off.on { stroke: var(--gt-on-text); }
</style>`;

const STYLE = html`<style>
  .gt-play > svg { width: auto; max-width: 100%; height: auto; max-height: 48dvh; }
  .gt-side { display: grid; gap: var(--kk-space-3); width: 100%; justify-items: center; }
  .gt-switches { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--kk-space-2); width: min(100%, 420px); }
  .gt-switches.few { grid-auto-flow: column; grid-template-columns: none; grid-auto-columns: minmax(0, 1fr); }
  .board .gt-switches button { min-width: 0; min-height: 48px; padding: 0; border: 1px solid var(--kk-line); background: var(--kk-surface-2); color: var(--kk-text); font-weight: 700; }
  .board .gt-switches button[aria-pressed="true"] { border-color: var(--kk-brand); background: var(--kk-brand); color: var(--kk-on-brand, #15171b); }
  .gt-dark { margin: 0; width: min(100%, 420px); font-size: 0.9375rem; }
  .gt-help { width: min(100%, 420px); text-align: left; font-size: 0.9375rem; }
  .gt-help summary { padding: 10px 0; cursor: pointer; font-weight: 600; }
  .gt-help ul { margin: 0; padding-left: 1.2em; }
  .gt-tap { cursor: pointer; fill: transparent; }
  [inert] .gt-switches, [inert] .gt-dark, [inert] .gt-help { display: none; }
  @media (orientation: landscape) and (max-height: 500px) {
    .gt-play > svg { flex: 1 1 0; min-width: 0; width: 100%; max-height: calc(100dvh - 90px); }
    .gt-side { flex: 0 0 260px; }
    .gt-switches.few { grid-auto-flow: row; grid-template-columns: repeat(4, minmax(0, 1fr)); }
  }
</style>`;

const px = (p: Place) => [(p.x) * W, (p.y + 0.5) * H] as const;
const viewBox = (l: Layout) => [-PAD, 0, l.columns * W + 2 * PAD, l.rows * H] as const;

/** A smooth wire through its places; it leaves at the bottom and arrives at the top, `shift` beside the middle. */
function wirePath(points: readonly Place[], shift: number): string {
  let [x, y] = px(points[0]!);
  y += GATE;
  let d = `M${x} ${y}`;
  points.slice(1).forEach((p, i) => {
    const last = i === points.length - 2;
    const [nx, middle] = px(p);
    const [ex, ey] = last ? [nx + shift, middle - GATE] : [nx, middle];
    const bend = (ey - y) / 2;
    d += `C${x} ${y + bend} ${ex} ${ey - bend} ${ex} ${ey}`;
    [x, y] = [ex, ey];
  });
  return d;
}

export function boardLayers(data: GatesData, on: string, theme: PuzzleTheme | undefined, l: Layout = layout(data), names = false) {
  const current = evaluate(data, on);
  const gatesFrom = data.switches;
  const lampsFrom = data.switches + data.gates.length;
  const [, , width, height] = viewBox(l);
  const lit = (node: number) => !data.dark && current[node]!;
  const wires = l.wires.map((wire) => {
    // Two wires into one gate arrive side by side, the left one on the left.
    const others = l.wires.filter((w) => w.to === wire.to && w !== wire);
    const before = (w: typeof wire) => w.points.at(-2)!.x;
    const shift = others.length === 0 ? 0 : before(wire) < before(others[0]!) || (before(wire) === before(others[0]!) && wire.from < others[0]!.from) ? -22 : 22;
    return { d: wirePath(wire.points, shift), on: lit(wire.from), stub: data.dark && wire.from < gatesFrom && current[wire.from] };
  });
  return svg`<g class="gt" style=${paletteStyle(PALETTE, theme)}>${BOARD_STYLE}
    <rect class="gt-back" x=${-PAD} width=${width} height=${height} rx="16"></rect>
    ${[...wires].sort((a, b) => Number(a.on) - Number(b.on)).map((w) => svg`<path class="gt-wire" d=${w.d}></path><path class="gt-wire core ${w.on ? "on" : ""}" d=${w.d}></path>`)}
    ${wires.filter((w) => w.stub).map((w) => svg`<path class="gt-wire core on" d=${w.d} stroke-dasharray="${STUB} 9999"></path>`)}
    ${data.gates.map((gate, i) => {
      const [x, y] = px(l.places[gatesFrom + i]!);
      return svg`<rect class="gt-gate ${lit(gatesFrom + i) ? "on" : ""}" x=${x - 54} y=${y - GATE} width="108" height=${2 * GATE} rx="12"></rect><text class="gt-name" x=${x} y=${y + 2}>${t(GATE_NAMES[gate.type])}</text>${names ? svg`<text class="gt-letter" x=${x + 60} y=${y - 14}>${nameOf(data, gatesFrom + i)}</text>` : null}`;
    })}
    ${[...on].map((c, i) => {
      const [x, y] = px(l.places[i]!);
      const up = c === "1" ? "on" : "";
      return svg`<rect class="gt-switch ${up}" x=${x - 26} y=${y - GATE - 12} width="52" height=${2 * GATE + 12} rx="26"></rect><circle class="gt-knob ${up}" cx=${x} cy=${y + (up ? 12 : -24)} r="16"></circle>
        <text class="gt-letter" x=${x + 32} y=${y - 22}>${i + 1}</text>`;
    })}
    ${data.lamps.map((lamp, i) => {
      const [x, y] = px(l.places[lampsFrom + i]!);
      const now = current[lamp.from]!;
      // A lamp that has to stay dark is crossed out.
      return svg`${now ? [-60, 0, 60, 120, 180, 240].map((a) => svg`<path class="gt-ray" d="M41 0h9" transform="translate(${x} ${y}) rotate(${a + 30})"></path>`) : null}
        <circle class="gt-lamp ${now ? "on" : ""}" cx=${x} cy=${y} r="30"></circle>${lamp.on ? null : svg`<path class="gt-off ${now ? "on" : ""}" d="M${x - 15} ${y - 15}l30 30m0-30-30 30"></path>`}`;
    })}</g>`;
}

export function renderPlay(ctx: Ctx) {
  const { data, state } = ctx;
  const l = layout(data);
  const right = lampsRight(data, state.on);
  const current = evaluate(data, state.on);
  const types = GATE_TYPES.filter((type) => data.gates.some((g) => g.type === type));
  const wires = data.gates.map((g, i) => t("gtWired", { name: nameOf(data, data.switches + i), type: t(GATE_NAMES[g.type]), from: g.from.map((s) => nameOf(data, s)).join(", ") }));
  const lamps = data.lamps.map((lamp, i) => t(lamp.on ? "gtLampOn" : "gtLampOff", { n: i + 1, from: nameOf(data, lamp.from), now: t(current[lamp.from] ? "gtIsOn" : "gtIsOff") }));
  return html`<div class="wrap-board gt-play">
    ${STYLE}
    <svg viewBox=${viewBox(l).join(" ")} role="img" aria-label=${`${t("gatesBoard")} ${wires.join("; ")}. ${lamps.join("; ")}`}>
      ${boardLayers(data, state.on, ctx.theme, l)}
      ${[...state.on].map((_, i) => {
        const [x, y] = px(l.places[i]!);
        return svg`<rect class="gt-tap" data-i=${i} x=${x - W / 2} y=${y - H / 2} width=${W} height=${H * 0.85} @click=${() => ctx.dispatch({ switch: i })}></rect>`;
      })}
    </svg>
    <div class="gt-side">
      <div class="gt-switches ${data.switches <= 6 ? "few" : ""}" role="group" aria-label=${t("gtSwitches")}>
        ${[...state.on].map((c, i) => html`<button type="button" aria-pressed=${c === "1" ? "true" : "false"} aria-label=${t("gtSwitch", { n: i + 1 })} @click=${() => ctx.dispatch({ switch: i })}>${i + 1}</button>`)}
      </div>
      <p class="visually-hidden" aria-live="polite">${lamps.join("; ")}. ${t("gtRight", { done: right.filter(Boolean).length, total: right.length })}</p>
      ${data.dark ? html`<p class="gt-dark">${t("gtDarkHint")}</p>` : null}
      <details class="gt-help">
        <summary>${t("gtHelp")}</summary>
        <ul>
          ${types.map((type) => html`<li><b>${t(GATE_NAMES[type])}</b>: ${t(GATE_HELP[type])}</li>`)}
          ${data.lamps.some((lamp) => !lamp.on) ? html`<li>${t("gtCrossed")}</li>` : null}
        </ul>
      </details>
    </div>
  </div>`;
}

// Card preview (M32)
export function renderPreview(data: GatesData, theme: PuzzleTheme | undefined) {
  const l = layout(data);
  return previewSvg(viewBox(l), boardLayers(data, initState(data).on, theme, l));
}

export const boardBox = (data: GatesData) => viewBox(layout(data)).join(" ");
