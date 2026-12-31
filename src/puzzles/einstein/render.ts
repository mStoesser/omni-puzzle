import { html, render, svg } from "lit-html";
import { ref } from "lit-html/directives/ref.js";
import { DELTA, keyDir } from "../../core/grid.ts";
import { CONFLICT_COLOR, fixedOn, mix } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t, tn } from "../../i18n/t.ts";
import { icon } from "../../ui/icons.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { brokenClues, cellMarks, chosenIn, isFull, isSolved } from "./logic.ts";
import type { EinsteinData, EinsteinMove, EinsteinState } from "./logic.ts";
import { clueText, placeText } from "./sentence.ts";

type Ctx = PlayContext<EinsteinData, EinsteinState, EinsteinMove>;

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go.
export const PALETTE: Palette = {
  scope: ".ei",
  vars: {
    "--ei-board": { light: "#f7eff3", dark: "#251d22", theme: "board" },
    "--ei-cell": { light: "#ffffff", dark: "#342a30", theme: (c) => mix(c.board, c.figure, 0.08) },
    "--ei-line": { light: "#cfb4c1", dark: "#65505b", theme: "line" },
    "--ei-text": { light: "#38202c", dark: "#f7eaf0", theme: "figure" },
    "--ei-soft": { light: "#6f5562", dark: "#cbb4bf", theme: (c) => mix(c.figure, c.board, 0.25) },
    "--ei-accent": { light: "#a83268", dark: "#ff9cc4", theme: "accent" },
    "--ei-chosen": { light: "#fbd9e7", dark: "#5f3549", theme: (c) => mix(c.board, c.accent, 0.25) },
    "--ei-wrong": { light: CONFLICT_COLOR.light, dark: CONFLICT_COLOR.dark, theme: (c) => fixedOn(c.board, CONFLICT_COLOR) },
  },
};

const STYLE = html`<style>
  ${paletteCss(PALETTE)}
  .ei { display: grid; gap: var(--kk-space-3); width: 100%; color: var(--ei-text); }
  .ei > * { min-width: 0; margin: 0; }
  .ei-table { display: grid; gap: 4px; padding: 10px; border-radius: 10px; background: var(--ei-board); }
  .ei-table .head { font-size: 0.75rem; font-weight: 700; text-align: center; color: var(--ei-text); overflow-wrap: anywhere; }
  .ei-table .name { grid-column: 1 / -1; margin-top: 4px; font-size: 0.75rem; font-weight: 600; color: var(--ei-soft); }
  .board .ei .ei-cell.ei-cell { display: grid; place-content: center; min-width: 0; min-height: 52px; padding: 3px; border: 1px solid var(--ei-line); border-radius: 7px; background: var(--ei-cell); color: var(--ei-text);
    font: 700 0.875rem/1.15 var(--kk-font-body, system-ui); text-align: center; white-space: normal; overflow-wrap: anywhere; hyphens: auto; opacity: 1; }
  .board .ei .ei-cell.ei-cell.long { font-size: 0.6875rem; }
  .board .ei .ei-cell.ei-cell.maybe { color: var(--ei-soft); font-size: 0.625rem; font-weight: 500; }
  .board .ei .ei-cell.ei-cell[aria-pressed="true"] { outline: 3px solid var(--ei-accent); outline-offset: -1px; background: var(--ei-chosen); }
  .ei-choose { display: grid; gap: 6px; padding: 10px; border-radius: 10px; background: var(--ei-board); }
  .ei-choose p { margin: 0; font-size: 0.875rem; font-weight: 700; }
  .ei-choose .all { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 140px), 1fr)); gap: 6px; }
  .ei-choose .one { display: grid; grid-template-columns: minmax(0, 1fr) 44px; }
  .board .ei .ei-choose .one button { min-width: 0; min-height: 44px; padding: 2px 8px; border: 1px solid var(--ei-line); border-radius: 8px 0 0 8px; background: var(--ei-cell); color: var(--ei-text); font: 600 0.9375rem/1.2 var(--kk-font-body, system-ui); white-space: normal; overflow-wrap: anywhere; }
  .board .ei .ei-choose .one button + button { display: grid; place-items: center; padding: 0; border-left: 0; border-radius: 0 8px 8px 0; color: var(--ei-soft); }
  .board .ei .ei-choose .one button[aria-pressed="true"] { background: var(--ei-chosen); box-shadow: inset 0 0 0 2px var(--ei-accent); color: var(--ei-text); }
  .board .ei .ei-choose .one.out button:first-child { color: var(--ei-soft); text-decoration: line-through; }
  .board .ei .ei-choose .one.used button:first-child { opacity: 0.55; }
  .ei-status { color: var(--ei-wrong); font-weight: 600; text-align: center; }
  .ei-status:empty { display: none; }
  .ei-list { display: grid; gap: 4px; padding: 10px; border-radius: 10px; background: var(--ei-board); }
  .ei-list h3 { margin: 0 0 2px; font-size: 0.9375rem; }
  .board .ei .ei-list button { display: grid; grid-template-columns: 1.7em minmax(0, 1fr); gap: 6px; width: 100%; min-height: 44px; padding: 6px 4px; border: 0; border-top: 1px solid var(--ei-line); border-radius: 0; background: transparent; color: var(--ei-text);
    font: 400 0.9375rem/1.3 var(--kk-font-body, system-ui); text-align: left; align-items: center; white-space: normal; overflow-wrap: anywhere; opacity: 1; }
  .ei-list button b { text-align: right; }
  .board .ei .ei-list button[aria-pressed="true"] span { color: var(--ei-soft); text-decoration: line-through; }
  .board .ei .ei-list button.broken { color: var(--ei-wrong); font-weight: 600; }
  .ei button:focus-visible { outline: 3px solid var(--focus); outline-offset: -1px; }
  [inert] .ei-choose { display: none; }
  @media (min-width: 1000px) and (min-height: 501px) {
    .board:has(> .ei-host) { width: 100%; max-width: 980px; }
    .ei { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); grid-template-rows: auto auto 1fr; column-gap: var(--kk-space-4); align-items: start; }
    .ei > * { grid-column: 1; }
    .ei > .ei-list { grid-column: 2; grid-row: 1 / span 3; }
  }
  @media (orientation: landscape) and (max-height: 500px) {
    .board:has(> .ei-host) { width: 100%; max-width: none; }
    .ei { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-template-rows: auto auto 1fr; align-items: start; }
    .ei > * { grid-column: 1; }
    .ei > .ei-list { grid-column: 2; grid-row: 1 / span 3; }
  }
</style>`;

// --- Playing: the chosen cell and the clues crossed off are not part of the state, so the board draws itself again. ---

let view: { data: EinsteinData; category: number; place: number; used: ReadonlySet<number> } | null = null;

export function renderPlay(ctx: Ctx) {
  return html`<div class="ei-host" style="width: 100%" ${ref((host) => host && draw(host as HTMLElement, ctx))}></div>`;
}

function draw(host: HTMLElement, ctx: Ctx) {
  const { data, state } = ctx;
  const now = view?.data === data ? view : { data, category: 0, place: 0, used: new Set<number>() };
  const show = (change: Partial<typeof now>) => {
    view = { ...now, ...change };
    draw(host, ctx);
  };
  const { places, categories } = data;
  const all = Array.from({ length: places }, (_, i) => i);
  const solved = isSolved(data, state);
  const broken = isFull(data, state) ? brokenClues(data, state) : [];
  const { category, place } = now;
  const marks = cellMarks(data, state, category, place);
  const mark = (value: number, next: "x" | "o") => ctx.dispatch({ category, place, value, mark: marks[value] === next ? "." : next });

  const key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const dir = e.key.startsWith("Arrow") ? keyDir(e.key) : null;
    if (dir) {
      const next = { place: place + DELTA[dir][0], category: category + DELTA[dir][1] };
      if (next.place >= 0 && next.category >= 0 && next.place < places && next.category < categories.length) {
        show(next);
        host.querySelector<HTMLElement>(`.ei-cell[data-at="${next.category},${next.place}"]`)?.focus();
      }
    } else if (/^[1-5]$/.test(e.key) && Number(e.key) <= places && !solved) mark(Number(e.key) - 1, "o");
    else return;
    e.preventDefault();
  };

  const cell = (c: number, p: number) => {
    const own = cellMarks(data, state, c, p);
    const value = own.indexOf("o");
    const { values } = categories[c]!;
    // Without a choice: what is left, once something has been ruled out.
    const left = all.filter((v) => own[v] !== "x").map((v) => values[v]!);
    const text = value >= 0 ? values[value]! : left.length < places ? left.join(" · ") || "–" : "";
    const chosen = !solved && c === category && p === place;
    const kind = value < 0 ? "maybe" : text.length > 7 ? "long" : "";
    return html`<button type="button" class="ei-cell ${kind}" data-at=${`${c},${p}`} tabindex=${c === category && p === place ? 0 : -1} aria-pressed=${String(chosen)}
      aria-label=${`${placeText(data, p)}, ${categories[c]!.name}: ${value < 0 ? (text ? t("eiMaybe", { values: left.join(", ") }) : t("eiOpen")) : text}`} @click=${() => show({ category: c, place: p })}>${text}</button>`;
  };

  render(
    html`<div class="ei" style=${paletteStyle(PALETTE, ctx.theme)}>
      ${STYLE}
      <div class="ei-table" role="group" aria-label=${t("einsteinBoard")} style="grid-template-columns: repeat(${places}, minmax(0, 1fr))" @keydown=${key}>
        ${all.map((p) => html`<span class="head">${placeText(data, p)}</span>`)}
        ${categories.map((c, i) => html`<span class="name">${c.name}</span>${all.map((p) => cell(i, p))}`)}
      </div>
      ${solved
        ? null
        : html`<div class="ei-choose" role="group" aria-label=${t("eiChoose")}>
            <p>${placeText(data, place)} · ${categories[category]!.name}</p>
            <div class="all">${categories[category]!.values.map((value, v) => {
              const elsewhere = all.some((p) => p !== place && chosenIn(data, state, category, p) === v);
              return html`<div class="one ${marks[v] === "x" ? "out" : ""} ${elsewhere ? "used" : ""}">
                <button type="button" aria-pressed=${String(marks[v] === "o")} @click=${() => mark(v, "o")}>${value}</button>
                <button type="button" aria-pressed=${String(marks[v] === "x")} title=${t("eiRuleOut", { value })} aria-label=${t("eiRuleOut", { value })} @click=${() => mark(v, "x")}>${icon("close", 18)}</button>
              </div>`;
            })}</div>
          </div>`}
      <p class="ei-status" role="status">${broken.length > 0 ? tn("eiBroken", broken.length) : ""}</p>
      <div class="ei-list" role="group" aria-label=${t("eiClues")}>
        <h3>${t("eiClues")}</h3>
        ${data.clues.map((clue, i) => html`<button type="button" class=${broken.includes(i) ? "broken" : ""} aria-pressed=${String(now.used.has(i))} title=${t("eiCrossOff")}
          @click=${() => show({ used: new Set(now.used.has(i) ? [...now.used].filter((n) => n !== i) : [...now.used, i]) })}><b>${i + 1}.</b><span>${clueText(data, clue)}</span></button>`)}
      </div>
    </div>`,
    host,
  );
}

/** Card preview (M32): the empty table. */
export function renderPreview(data: EinsteinData, theme: PuzzleTheme | undefined) {
  const [columns, rows] = [data.places, data.categories.length];
  const size = [columns * 40 + 12, rows * 28 + 30] as const;
  return previewSvg(
    [0, 0, ...size],
    svg`<g class="ei" style=${paletteStyle(PALETTE, theme)}><style>${paletteCss(PALETTE)}
      .eip-back { fill: var(--ei-board); } .eip-cell { fill: var(--ei-cell); stroke: var(--ei-line); stroke-width: 1.5; } .eip-cell.first { fill: var(--ei-chosen); stroke: var(--ei-accent); }
      .eip-roof { fill: none; stroke: var(--ei-text); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }</style>
      <rect class="eip-back" width=${size[0]} height=${size[1]} rx="6"></rect>
      ${Array.from({ length: columns }, (_, x) => svg`<path class="eip-roof" d="M${x * 40 + 14} 19l12 -10 12 10"></path>
        ${Array.from({ length: rows }, (_, y) => svg`<rect class=${x + y === 0 ? "eip-cell first" : "eip-cell"} x=${x * 40 + 8} y=${y * 28 + 24} width="36" height="24" rx="4"></rect>`)}`)}</g>`,
  );
}
