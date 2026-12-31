import { html, render, svg } from "lit-html";
import { ref } from "lit-html/directives/ref.js";
import { repeat } from "lit-html/directives/repeat.js";
import { CONFLICT_COLOR, fixedOn, mix } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t, tn } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { icon } from "../../ui/icons.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { almost, goalOf, groupsOfTerms, isLost, isSolved, samePick, shownOrder, termsOf } from "./logic.ts";
import type { Mode, SortingData, SortingMove, SortingState } from "./logic.ts";

type Ctx = PlayContext<SortingData, SortingState, SortingMove>;

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go.
export const PALETTE: Palette = {
  scope: ".so",
  vars: {
    "--so-board": { light: "#eef4f2", dark: "#18211f", theme: "board" },
    "--so-tile": { light: "#ffffff", dark: "#273330", theme: (c) => mix(c.board, c.figure, 0.08) },
    "--so-line": { light: "#a9bfb8", dark: "#50655f", theme: "line" },
    "--so-text": { light: "#17302a", dark: "#eaf5f1", theme: "figure" },
    "--so-accent": { light: "#1d5fc4", dark: "#8fbcff", theme: "accent" },
    "--so-chosen": { light: "#d3e3ff", dark: "#2f4a75", theme: (c) => mix(c.board, c.accent, 0.25) },
    "--so-done": { light: "#1d7a4c", dark: "#6fd6a0", theme: "done" },
    "--so-found": { light: "#d8f0e2", dark: "#214634", theme: (c) => mix(c.board, c.done, 0.2) },
    "--so-wrong": { light: CONFLICT_COLOR.light, dark: CONFLICT_COLOR.dark, theme: (c) => fixedOn(c.board, CONFLICT_COLOR) },
  },
};

const STYLE = html`<style>
  ${paletteCss(PALETTE)}
  .so { display: grid; gap: var(--kk-space-3); width: 100%; padding: var(--kk-space-3); border-radius: 10px; background: var(--so-board); color: var(--so-text); }
  .so > * { min-width: 0; margin: 0; }
  .board .so p { color: var(--so-text); }
  .so-task { font-weight: 600; text-align: center; overflow-wrap: anywhere; }
  .so-tiles { display: flex; flex-wrap: wrap; gap: var(--kk-space-2); justify-content: center; }
  .so-columns { display: grid; grid-template-columns: 1fr 1fr; gap: var(--kk-space-2) var(--kk-space-4); }
  .so-columns > div { display: grid; gap: var(--kk-space-2); align-content: start; min-width: 0; }
  .board .so .so-tile.so-tile { display: flex; gap: 6px; align-items: center; justify-content: center; min-width: 0; min-height: 48px; padding: 8px 12px; border: 2px solid var(--so-line); border-radius: 9px;
    background: var(--so-tile); color: var(--so-text); font: 600 1rem/1.25 var(--kk-font-body, system-ui); text-align: center; white-space: normal; overflow-wrap: anywhere; hyphens: auto; opacity: 1; }
  .board .so .so-tile.so-tile[aria-pressed="true"] { border-color: var(--so-accent); background: var(--so-chosen); box-shadow: inset 0 0 0 1px var(--so-accent); }
  .board .so .so-tile.so-tile.wrong { border-color: var(--so-wrong); border-style: dashed; animation: so-shake 0.3s; }
  .so-tile:focus-visible, .so-bin:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
  .so-found { display: grid; gap: 6px; padding: 0; list-style: none; }
  .so-found li { display: flex; gap: 10px; align-items: center; min-height: 40px; padding: 6px 12px; border: 2px solid var(--so-done); border-radius: 9px; background: var(--so-found); overflow-wrap: anywhere; }
  .so-found li > * { min-width: 0; }
  .so-found.pairs li { display: grid; grid-template-columns: 1fr auto 1fr; text-align: center; }
  .so-found.hidden li { display: block; text-align: center; }
  .so-found.order li.open { border-color: var(--so-line); border-style: dashed; background: none; }
  .so-found.order b { flex: none; min-width: 1.6em; text-align: right; }
  .so-found svg { color: var(--so-done); }
  .so-bins { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr)); gap: var(--kk-space-2); }
  .board .so .so-bin.so-bin { display: grid; gap: 6px; align-content: start; justify-items: center; min-height: 84px; padding: 10px; border: 2px dashed var(--so-line); border-radius: 9px;
    background: transparent; color: var(--so-text); font: 400 0.9375rem/1.3 var(--kk-font-body, system-ui); text-align: center; white-space: normal; overflow-wrap: anywhere; opacity: 1; }
  .board .so.ready .so-bin.so-bin { border-color: var(--so-accent); border-style: solid; }
  .board .so .so-bin.so-bin.wrong { border-color: var(--so-wrong); animation: so-shake 0.3s; }
  .so-bin b { font-size: 1rem; }
  .so-bin .in { padding: 2px 8px; border: 1px solid var(--so-done); border-radius: 6px; background: var(--so-found); }
  .so-status { min-height: 1.4em; font-size: 0.9375rem; text-align: center; }
  .board .so p.so-status.wrong { color: var(--so-wrong); font-weight: 600; }
  .so-left { font-size: 0.875rem; text-align: center; }
  .board .so .so-check { justify-self: center; min-height: 48px; padding: 0 var(--kk-space-6, 24px); }
  [inert] .so-check { display: none; }
  @keyframes so-shake { 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
  @media (prefers-reduced-motion: reduce) { .so * { animation: none !important; } }
</style>`;

const HOW: Record<Mode, MessageKey> = { pairs: "soHowPairs", order: "soHowOrder", groups: "soHowGroups", hidden: "soHowHidden" };

// --- Playing: the chosen terms are not part of the state, so the board draws itself again when they change. ---

/** pairs: [left, right], one of them -1; groups: [term]; hidden: up to a whole group. */
let choice: { data: SortingData; pick: number[] } | null = null;

export function renderPlay(ctx: Ctx) {
  return html`<div class="so-host" style="width: 100%" ${ref((host) => host && draw(host as HTMLElement, ctx))}></div>`;
}

function draw(host: HTMLElement, ctx: Ctx) {
  const { data, state } = ctx;
  const { done, wrong = [] } = state;
  const solved = isSolved(data, state);
  const lost = isLost(data, state);
  const over = solved || lost;
  const pick = choice?.data === data && !over ? choice.pick : [];

  const choose = (next: number[]) => {
    choice = { data, pick: next };
    draw(host, ctx);
  };
  const send = (move: number[]) => {
    const focused = host.contains(document.activeElement);
    choice = null;
    ctx.dispatch({ pick: move });
    // A term that is done has no button any more: the keyboard goes on with the next one.
    if (focused) requestAnimationFrame(() => host.contains(document.activeElement) || host.querySelector<HTMLElement>(".so-tile:not(:disabled)")?.focus());
  };
  const tile = (text: string, pressed: boolean | null, bad: boolean, tap: () => void) =>
    html`<button type="button" class="so-tile ${bad && pick.length === 0 ? "wrong" : ""}" aria-pressed=${pressed === null ? "false" : String(pressed)} ?disabled=${over} @click=${tap}>${text}</button>`;

  render(
    html`<div class="so ${data.mode === "groups" && pick.length > 0 ? "ready" : ""}" style=${paletteStyle(PALETTE, ctx.theme)} role="group" aria-label=${t("sortingBoard")}>
      ${STYLE}
      <p class="so-task">${data.task.trim() || t(HOW[data.mode])}</p>
      ${body()}
      <p class="so-status ${lost || (state.wrong && pick.length === 0) ? "wrong" : ""}" role="status">${status()}</p>
      ${data.mistakes === undefined || over ? null : html`<p class="so-left">${tn("soMistakesLeft", data.mistakes - state.mistakes)}</p>`}
    </div>`,
    host,
  );

  function status(): string {
    if (solved) return t("soSolved");
    if (lost) return t("soLost");
    if (state.wrong && pick.length === 0) return t(almost(data, state) ? "soAlmost" : "soWrong");
    return data.task.trim() ? t(HOW[data.mode]) : "";
  }

  function body() {
    const shown = shownOrder(data);
    switch (data.mode) {
      case "pairs": {
        const { pairs } = data;
        const side = (which: 0 | 1, order: readonly number[]) =>
          html`<div role="group" aria-label=${t(which === 0 ? "soLeftSide" : "soRightSide")}>${repeat(order.filter((i) => !done.includes(i)), (i) => i, (i) =>
            tile(pairs[i]![which], pick[which] === i, wrong[which] === i, () => {
              const next = [pick[0] ?? -1, pick[1] ?? -1];
              next[which] = next[which] === i ? -1 : i;
              if (next.includes(-1)) choose(next[0] === next[1] ? [] : next);
              else send(next);
            }))}</div>`;
        return html`${found(done.map((i) => html`<li><span>${pairs[i]![0]}</span>${icon("link", 16)}<span>${pairs[i]![1]}</span></li>`))}
          ${solved ? null : html`<div class="so-columns">${side(0, pairs.map((_, i) => i))}${side(1, shown)}</div>`}`;
      }
      case "order": {
        const { items } = data;
        return html`${found(items.map((_, place) => (place < done.length ? html`<li><b>${place + 1}.</b><span>${items[done[place]!]}</span></li>` : place === done.length ? html`<li class="open"><b>${place + 1}.</b><span>${t("soNext")}</span></li>` : null)))}
          ${solved ? null : html`<div class="so-tiles">${repeat(shown.filter((i) => !done.includes(i)), (i) => i, (i) => tile(items[i]!, null, wrong[0] === i, () => send([i])))}</div>`}`;
      }
      case "groups": {
        const terms = termsOf(data.groups);
        const groups = groupsOfTerms(data.groups);
        return html`${solved ? null : html`<div class="so-tiles">${repeat(shown.filter((i) => !done.includes(i)), (i) => i, (i) => tile(terms[i]!, pick[0] === i, wrong[0] === i, () => choose(pick[0] === i ? [] : [i])))}</div>`}
          <div class="so-bins">${data.groups.map((group, g) => html`<button type="button" class="so-bin ${state.wrong && wrong[1] === g && pick.length === 0 ? "wrong" : ""}" ?disabled=${over || pick.length === 0} @click=${() => send([pick[0]!, g])}>
            <b>${group.name}</b>${done.filter((i) => groups[i] === g).map((i) => html`<span class="in">${terms[i]}</span>`)}
          </button>`)}</div>`;
      }
      case "hidden": {
        const terms = termsOf(data.groups);
        const groups = groupsOfTerms(data.groups);
        const size = data.groups[0]!.items.length;
        const toggle = (i: number) => {
          if (pick.includes(i)) choose(pick.filter((p) => p !== i));
          else if (pick.length < size) choose([...pick, i]);
        };
        return html`${found(done.map((g) => html`<li><b>${data.groups[g]!.name}</b><div>${data.groups[g]!.items.join(", ")}</div></li>`))}
          ${solved ? null : html`<div class="so-tiles">${repeat(shown.filter((i) => !done.includes(groups[i]!)), (i) => i, (i) => tile(terms[i]!, pick.includes(i), wrong.includes(i), () => toggle(i)))}</div>
            <button type="button" class="so-check" ?disabled=${over || pick.length < size || samePick(pick, state.wrong)} @click=${() => send(pick)}>${t("soCheck", { count: pick.length, size })}</button>`}`;
      }
    }
  }

  function found(entries: unknown[]) {
    return entries.length === 0 ? null : html`<ol class="so-found ${data.mode}">${entries}</ol>`;
  }
}

// Card preview (M32): the kind of puzzle and its size, without the terms.
export function renderPreview(data: SortingData, theme: PuzzleTheme | undefined) {
  const box = (x: number, y: number, width: number, chosen = false) => svg`<rect class=${chosen ? "sop-tile chosen" : "sop-tile"} x=${x} y=${y} width=${width} height="14" rx="4"></rect>`;
  const count = goalOf(data);
  let content: unknown;
  if (data.mode === "pairs") {
    const rows = Math.min(count, 5);
    const top = 50 - rows * 9 + 2;
    const y = (i: number) => top + i * 18;
    // Lines to the next row: a pattern, not the answer.
    content = Array.from({ length: rows }, (_, i) => svg`<path class="sop-link" d="M46 ${y(i) + 7}L82 ${y((i + 1) % rows) + 7}"></path>${box(8, y(i), 38, i === 0)}${box(82, y(i), 38, i === 1)}`);
  } else if (data.mode === "order") {
    const rows = Math.min(count, 5);
    content = Array.from({ length: rows }, (_, i) => box(12, 50 - rows * 9 + 2 + i * 18, 34 + i * 17, i === 0));
  } else if (data.mode === "groups") {
    const columns = Math.min(data.groups.length, 4);
    const width = 116 / columns;
    content = Array.from({ length: columns }, (_, g) => svg`<rect class="sop-bin" x=${8 + g * width} y="8" width=${width - 5} height="84" rx="6"></rect>
      ${Array.from({ length: Math.min(3, data.groups[g]!.items.length) }, (_, i) => box(12 + g * width, 72 - i * 18, width - 13, i === 0))}`);
  } else {
    content = Array.from({ length: 16 }, (_, i) => box(8 + (i % 4) * 29, 16 + Math.floor(i / 4) * 18, 25, [1, 4, 11, 14].includes(i)));
  }
  return previewSvg(
    [0, 0, 128, 100],
    svg`<g class="so" style=${paletteStyle(PALETTE, theme)}><style>${paletteCss(PALETTE)}
      .sop-back { fill: var(--so-board); } .sop-tile { fill: var(--so-tile); stroke: var(--so-line); stroke-width: 1.5; } .sop-tile.chosen { fill: var(--so-chosen); stroke: var(--so-accent); }
      .sop-link { stroke: var(--so-line); stroke-width: 2; } .sop-bin { fill: none; stroke: var(--so-line); stroke-width: 1.5; stroke-dasharray: 5 3; }</style>
      <rect class="sop-back" width="128" height="100" rx="4"></rect>${content}</g>`,
  );
}
