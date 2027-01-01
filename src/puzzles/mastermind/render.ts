import { html, render, svg } from "lit-html";
import { ref } from "lit-html/directives/ref.js";
import { CONFLICT_COLOR, fixedOn, mix } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t, tn } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { iconSvg } from "../../ui/icons.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { TOOL_ICONS } from "../../ui/tool-icons.ts";
import { isOut, isSolved, mismatches, signsOf } from "./logic.ts";
import type { Kind, MastermindData, MastermindMove, MastermindState, Try } from "./logic.ts";

type Ctx = PlayContext<MastermindData, MastermindState, MastermindMove>;

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go.
export const PALETTE: Palette = {
  scope: ".mm",
  vars: {
    "--mm-board": { light: "#eef1f6", dark: "#1d2128", theme: "board" },
    "--mm-tile": { light: "#ffffff", dark: "#2d333d", theme: (c) => mix(c.board, c.figure, 0.08) },
    "--mm-line": { light: "#b9c2d0", dark: "#525c6b", theme: "line" },
    "--mm-text": { light: "#1d2a3d", dark: "#eef3fa", theme: "figure" },
    "--mm-soft": { light: "#5a6779", dark: "#b0bac8", theme: (c) => mix(c.figure, c.board, 0.25) },
    "--mm-accent": { light: "#2459b8", dark: "#8db8ff", theme: "accent" },
    "--mm-chosen": { light: "#d5e3fb", dark: "#324a73", theme: (c) => mix(c.board, c.accent, 0.25) },
    "--mm-wrong": { light: CONFLICT_COLOR.light, dark: CONFLICT_COLOR.dark, theme: (c) => fixedOn(c.board, CONFLICT_COLOR) },
  },
};

// The colors of the color lock in escape rooms. Every color also has a shape, so it is never the only difference.
const COLORS: Record<string, { name: MessageKey; hex: string; shape: string }> = {
  R: { name: "roomColorRed", hex: "#d92d20", shape: "M12 6a6 6 0 1 0 .01 0z" },
  B: { name: "roomColorBlue", hex: "#2563eb", shape: "M6.5 6.5h11v11h-11z" },
  G: { name: "roomColorGreen", hex: "#15803d", shape: "M12 5.5l6.8 12H5.2z" },
  Y: { name: "roomLockYellow", hex: "#f2c94c", shape: "M12 4.5l2.2 4.9 5.3.6-4 3.6 1.1 5.2L12 16.1l-4.6 2.7 1.1-5.2-4-3.6 5.3-.6z" },
  O: { name: "roomLockOrange", hex: "#ea7a17", shape: "M12 4.8l7.2 7.2-7.2 7.2L4.8 12z" },
  P: { name: "roomLockPurple", hex: "#8b5cf6", shape: "M10 5h4v5h5v4h-5v5h-4v-5H5v-4h5z" },
};

export const signName = (kind: Kind, sign: string): string => (kind === "colors" ? t(COLORS[sign]!.name) : sign);
export const signColor = (kind: Kind, sign: string): string => (kind === "colors" ? COLORS[sign]!.hex : "");
export const codeText = (kind: Kind, code: string): string => [...code].map((c) => (c === "." ? t("mmOpen") : signName(kind, c))).join(kind === "colors" ? ", " : " ");

const shapeArt = (sign: string) => html`<svg viewBox="0 0 24 24" aria-hidden="true" style="background: ${COLORS[sign]!.hex}"><path d=${COLORS[sign]!.shape} fill=${sign === "Y" ? "#3a2c00" : "#ffffff"}></path></svg>`;

const signArt = (kind: Kind, sign: string) => (sign === "." ? "" : kind === "colors" ? shapeArt(sign) : sign);

export const ratingText = (r: Pick<Try, "right" | "near">): string => t("mmRating", { right: r.right, near: r.near });

/** Full dots for signs in the right place, rings for those in the wrong one, small dots for the rest. */
export const pegs = (r: Pick<Try, "right" | "near">, length: number) => html`<span class="mm-pegs ${length === 4 ? "two" : ""}" role="img" aria-label=${ratingText(r)}>
  ${Array.from({ length }, (_, i) => html`<i class=${i < r.right ? "right" : i < r.right + r.near ? "near" : ""}></i>`)}
</span>`;

/** Also used by the editor. */
export const PEG_STYLE = html`<style>
  ${paletteCss(PALETTE)}
  .mm-pegs { display: grid; grid-template-columns: repeat(3, 14px); gap: 4px; place-items: center; width: 50px; }
  .mm-pegs.two { grid-template-columns: repeat(2, 14px); }
  .mm-pegs i { box-sizing: border-box; width: 5px; height: 5px; border-radius: 50%; background: var(--mm-line); }
  .mm-pegs i.right { width: 14px; height: 14px; background: var(--mm-accent); }
  .mm-pegs i.near { width: 14px; height: 14px; border: 3px solid var(--mm-accent); background: transparent; }
  .mm-legend { display: flex; flex-wrap: wrap; gap: 4px 14px; justify-content: center; margin: 0; font-size: 0.8125rem; color: var(--mm-soft); }
  .mm-legend span { display: inline-flex; gap: 6px; align-items: center; }
  .mm-legend .mm-pegs { display: inline-flex; width: auto; }
</style>`;

export const legend = () => html`<p class="mm-legend" aria-hidden="true">
  <span><span class="mm-pegs"><i class="right"></i></span>${t("mmRight")}</span>
  <span><span class="mm-pegs"><i class="near"></i></span>${t("mmNear")}</span>
</p>`;

const STYLE = html`${PEG_STYLE}<style>
  .mm { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--kk-space-3); width: 100%; max-width: 440px; margin: 0 auto; color: var(--mm-text); }
  .mm > * { min-width: 0; margin: 0; }
  .mm-tries { display: grid; gap: 6px; padding: 10px; border-radius: 10px; background: var(--mm-board); list-style: none; }
  .mm-tries li { display: grid; grid-template-columns: 1.4em minmax(0, auto) 50px; gap: 10px; align-items: center; justify-content: center; }
  .mm-tries b { font-size: 0.8125rem; text-align: right; color: var(--mm-soft); }
  .mm-tries li.broken b { color: var(--mm-wrong); }
  .mm-tries li.broken .mm-row { outline: 2px solid var(--mm-wrong); outline-offset: 2px; border-radius: 8px; }
  .mm-row { max-width: 100%; display: flex; gap: 5px; }
  .mm-sign { position: relative; box-sizing: border-box; display: grid; place-items: center; flex: 0 1 42px; aspect-ratio: 1; border: 1px solid var(--mm-line); border-radius: 8px; background: var(--mm-tile); font: 700 1.25rem/1 var(--kk-font-display, system-ui); overflow: hidden; }
  .mm svg { display: block; width: 100%; height: 100%; }
  .mm-sign.out { opacity: 0.38; }
  .mm-sign.out::after, .board .mm .mm-key.out::after { content: ""; position: absolute; inset: 0; background: linear-gradient(to top right, transparent calc(50% - 1.5px), var(--mm-text) 0, var(--mm-text) calc(50% + 1.5px), transparent 0); }
  .mm-panel { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; padding: 10px; border-radius: 10px; background: var(--mm-board); }
  .mm-entry { display: flex; gap: 8px; justify-content: center; }
  .board .mm .mm-slot.mm-slot { display: grid; place-items: center; flex: 0 1 58px; min-width: 0; min-height: 0; aspect-ratio: 1; padding: 0; border: 2px solid var(--mm-line); border-radius: 10px; background: var(--mm-tile); color: var(--mm-text); font: 700 1.75rem/1 var(--kk-font-display, system-ui); overflow: hidden; opacity: 1; }
  .board .mm .mm-slot.mm-slot[aria-pressed="true"] { border-color: var(--mm-accent); background: var(--mm-chosen); box-shadow: 0 0 0 2px var(--mm-accent); }
  .mm-modes { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .board .mm .mm-modes button.mm-mode { min-width: 0; min-height: 44px; padding: 2px 4px; border: 1px solid var(--mm-line); border-radius: 0; background: transparent; color: var(--mm-soft); font-size: 0.875rem; font-weight: 600; }
  .board .mm .mm-modes button.mm-mode + button { border-left: 0; }
  .board .mm .mm-modes button.mm-mode:first-child { border-radius: 8px 0 0 8px; }
  .board .mm .mm-modes button.mm-mode:last-child { border-radius: 0 8px 8px 0; }
  .board .mm .mm-modes button.mm-mode[aria-pressed="true"] { background: var(--mm-chosen); color: var(--mm-text); box-shadow: inset 0 0 0 2px var(--mm-accent); }
  .mm-pad { display: grid; gap: 6px; justify-content: center; }
  .board .mm .mm-key.mm-key { position: relative; display: grid; place-items: center; width: 100%; min-width: 0; min-height: 48px; height: 48px; padding: 0; border: 1px solid var(--mm-line); border-radius: 8px; background: var(--mm-tile); color: var(--mm-text); font: 700 1.25rem/1 var(--kk-font-display, system-ui); overflow: hidden; }
  .board .mm .mm-key.mm-key:is(.out, .used) { opacity: 0.45; }
  .board .mm .mm-key.erase svg { width: 24px; height: 24px; }
  .mm button:focus-visible { outline: 3px solid var(--focus); outline-offset: 1px; }
  .mm-status { color: var(--mm-wrong); font-weight: 600; text-align: center; }
  .mm-status:empty { display: none; }
  [inert] .mm-modes, [inert] .mm-pad { display: none; }
  @media (orientation: landscape) and (max-height: 500px) {
    .board:has(> .mm-host) { width: 100%; max-width: none; }
    .mm { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); max-width: none; align-items: start; }
    .mm > * { grid-column: 2; }
    .mm > .mm-tries { grid-column: 1; grid-row: 1 / span 4; }
  }
</style>`;

// --- Playing: the chosen place and what a tap on a sign does are not part of the state, so the board draws itself again. ---

const MODES = ["enter", "out", "nowhere"] as const;
type Mode = (typeof MODES)[number];
const MODE_NAME: Record<Mode, MessageKey> = { enter: "mmModeEnter", out: "mmModeOut", nowhere: "mmModeNowhere" };

let view: { data: MastermindData; at: number; mode: Mode } | null = null;

export function renderPlay(ctx: Ctx) {
  return html`<div class="mm-host" style="width: 100%" ${ref((host) => host && draw(host as HTMLElement, ctx))}></div>`;
}

function draw(host: HTMLElement, ctx: Ctx) {
  const { data, state } = ctx;
  const { kind, length } = data;
  const now = view?.data === data ? view : { data, at: 0, mode: "enter" as Mode };
  const show = (next: Partial<typeof now>) => {
    view = { ...now, ...next };
    draw(host, ctx);
  };
  const { at, mode } = now;
  const all = [...signsOf(data)];
  const columns = all.length < 6 ? all.length + 1 : Math.ceil((all.length + 1) / 2); // with the eraser
  const solved = isSolved(data, state);
  const wrong = mismatches(data, state);
  const everywhere = (sign: string) => Array.from({ length }, (_, p) => p).every((p) => isOut(data, state, p, sign));

  const press = (sign: string) => {
    if (solved) return;
    if (mode !== "enter") return ctx.dispatch({ at: mode === "out" ? at : null, out: sign });
    if (state.entry[at] === sign) return ctx.dispatch({ at, sign: "" });
    // On to the next open place, so a code can be typed at one go.
    const entry = [...state.entry].map((c, i) => (i === at ? sign : !data.repeats && c === sign ? "." : c));
    const open = [...Array(length).keys()].map((i) => (at + 1 + i) % length).find((i) => entry[i] === ".");
    view = { ...now, at: open ?? at };
    ctx.dispatch({ at, sign });
  };
  const erase = () => {
    if (!solved && state.entry[at] !== ".") ctx.dispatch({ at, sign: "" });
    else if (!solved && at > 0) show({ at: at - 1 });
  };
  const key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || solved) return;
    const typed = kind === "colors" ? all[Number(e.key) - 1] : all.find((s) => s === e.key.toUpperCase());
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) {
      const next = Math.max(0, Math.min(at + step, length - 1));
      show({ at: next });
      if ((e.target as Element).classList.contains("mm-slot")) host.querySelectorAll<HTMLElement>(".mm-slot")[next]?.focus();
    } else if (typed) press(typed);
    else if (e.key === "Backspace" || e.key === "Delete") erase();
    else return;
    e.preventDefault();
  };

  render(
    html`<div class="mm" style=${paletteStyle(PALETTE, ctx.theme)} @keydown=${key}>
      ${STYLE}
      <ol class="mm-tries" aria-label=${t("mmTries")}>
        ${data.tries.map((row, i) => html`<li class=${wrong.includes(i) ? "broken" : ""}>
          <b aria-hidden="true">${i + 1}</b>
          <span class="mm-row" style="width: ${length * 47 - 5}px" role="img" aria-label=${codeText(kind, row.code)}>${[...row.code].map((c, p) => html`<span class="mm-sign ${isOut(data, state, p, c) ? "out" : ""}">${signArt(kind, c)}</span>`)}</span>
          ${pegs(row, length)}
        </li>`)}
      </ol>
      ${legend()}
      <div class="mm-panel" role="group" aria-label=${t("mastermindBoard")}>
        <div class="mm-entry">
          ${[...state.entry].map((c, i) => html`<button type="button" class="mm-slot" aria-pressed=${String(!solved && i === at)} aria-label=${t("mmPlace", { number: i + 1, sign: codeText(kind, c) })} @click=${() => solved || show({ at: i })}>${signArt(kind, c)}</button>`)}
        </div>
        ${solved
          ? null
          : html`<div class="mm-modes" role="group" aria-label=${t("mmModes")}>
              ${MODES.map((m) => html`<button type="button" class="mm-mode" aria-pressed=${String(m === mode)} @click=${() => show({ mode: m })}>${t(MODE_NAME[m])}</button>`)}
            </div>
            <div class="mm-pad" style="grid-template-columns: repeat(${columns}, minmax(0, 48px))">
              ${all.map((sign) => {
                const out = mode === "nowhere" ? everywhere(sign) : isOut(data, state, at, sign);
                const used = !data.repeats && state.entry.includes(sign);
                const name = signName(kind, sign);
                return html`<button type="button" class="mm-key ${out ? "out" : used ? "used" : ""}" title=${kind === "colors" ? name : ""} aria-label=${out ? t("mmIsOut", { sign: name }) : name} @click=${() => press(sign)}>${signArt(kind, sign)}</button>`;
              })}
              <button type="button" class="mm-key erase" title=${t("mmErase")} aria-label=${t("mmErase")} @click=${erase}>${iconSvg(TOOL_ICONS.erase, 24)}</button>
            </div>`}
      </div>
      <p class="mm-status" role="status">${wrong.length > 0 ? tn("mmBroken", wrong.length) : ""}</p>
    </div>`,
    host,
  );
}

/** Card preview (M32): the first tries and the open code. */
export function renderPreview(data: MastermindData, theme: PuzzleTheme | undefined) {
  const { kind, length } = data;
  const rows = data.tries.slice(0, 4);
  const width = length * 34 + 62;
  const height = rows.length * 34 + 54;
  const tile = (x: number, y: number, sign: string) => svg`<rect class="mmp-tile" x=${x} y=${y} width="30" height="30" rx="6" style=${kind === "colors" && sign ? `fill: ${COLORS[sign]!.hex}` : ""}></rect>
    ${sign === "" ? null : kind === "colors" ? svg`<path transform="translate(${x + 3} ${y + 3})" d=${COLORS[sign]!.shape} fill=${sign === "Y" ? "#3a2c00" : "#ffffff"}></path>` : svg`<text class="mmp-sign" x=${x + 15} y=${y + 16}>${sign}</text>`}`;
  return previewSvg(
    [0, 0, width, height],
    svg`<g class="mm" style=${paletteStyle(PALETTE, theme)}><style>${paletteCss(PALETTE)}
      .mmp-back { fill: var(--mm-board); } .mmp-tile { fill: var(--mm-tile); stroke: var(--mm-line); stroke-width: 1.2; }
      .mmp-sign { fill: var(--mm-text); font: 700 18px/1 var(--kk-font-display, system-ui), system-ui; text-anchor: middle; dominant-baseline: central; }
      .mmp-right { fill: var(--mm-accent); } .mmp-near { fill: none; stroke: var(--mm-accent); stroke-width: 2.5; } .mmp-none { fill: var(--mm-line); }
      .mmp-open { fill: var(--mm-chosen); stroke: var(--mm-accent); stroke-width: 2; }</style>
      <rect class="mmp-back" width=${width} height=${height} rx="6"></rect>
      ${rows.map((row, y) => svg`${[...row.code].map((c, x) => tile(8 + x * 34, 8 + y * 34, c))}
        ${Array.from({ length }, (_, i) => {
          const [cx, cy] = [length * 34 + 18 + (i % 3) * 14, 16 + y * 34 + Math.floor(i / 3) * 14];
          const peg = i < row.right ? "right" : i < row.right + row.near ? "near" : "none";
          return svg`<circle class=${`mmp-${peg}`} cx=${cx} cy=${cy} r=${peg === "right" ? 5.5 : peg === "near" ? 4.3 : 2}></circle>`;
        })}`)}
      ${Array.from({ length }, (_, x) => svg`<rect class="mmp-open" x=${8 + x * 34} y=${height - 40} width="30" height="30" rx="6"></rect>`)}</g>`,
  );
}
