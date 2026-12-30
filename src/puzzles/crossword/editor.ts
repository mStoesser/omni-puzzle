import { html } from "lit-html";
import { live } from "lit-html/directives/live.js";
import { lettersOf } from "../../core/letters.ts";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { stepper } from "../../ui/components/grid-editor.ts";
import { icon } from "../../ui/icons.ts";
import { addItem, canMove, draftOf, movePlace, rearrange, removeItem, setItem, setSize, setSolution, wordOn } from "./edit.ts";
import { LIMITS, findProblems, gridOf, numbersOf, sizeOf } from "./logic.ts";
import type { CrosswordData, ProblemCode } from "./logic.ts";
import { boardLayers, viewBoxOf } from "./render.ts";

const PROBLEM_TEXT: Record<ProblemCode, MessageKey> = {
  "too-few-words": "cwProblemTooFew",
  "word-too-short": "cwProblemShort",
  "word-too-long": "cwProblemLong",
  "word-twice": "cwProblemTwice",
  "no-clue": "cwProblemClue",
  "no-room": "cwProblemNoRoom",
  "solution-letters": "cwProblemSolution",
};

export function problems(data: CrosswordData): string[] {
  return findProblems(data).map((p) => t(PROBLEM_TEXT[p.code], { word: p.word ?? "", min: LIMITS.minWord }));
}

export function renderEditor(ctx: EditorContext<CrosswordData>) {
  const { data } = ctx;
  const draft = draftOf(data);
  const update = (next: CrosswordData) => {
    if (next !== data) ctx.update(next);
  };
  const value = (e: Event) => (e.currentTarget as HTMLInputElement).value;
  const numbers = numbersOf(data.words);
  const { width, height } = sizeOf(data.words);
  const tap = (e: MouseEvent) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform((e.currentTarget as SVGSVGElement).getScreenCTM()!.inverse());
    const [x, y] = [Math.floor(p.x / 100), Math.floor(p.y / 100)];
    if (x >= 0 && y >= 0 && x < width && y < height) update(movePlace(data, wordOn(data, y * width + x), Math.random));
  };
  return html`
    <div class="form-editor cw-edit">
      <style>
        .cw-edit .cw-rows { display: grid; gap: var(--kk-space-2); margin: 0; padding: 0; list-style: none; }
        .cw-edit .cw-rows li { display: grid; grid-template-columns: 2.4em minmax(0, 1fr) 44px 44px; gap: var(--kk-space-2); align-items: center; padding: var(--kk-space-2); border: 1px solid var(--kk-line); border-radius: var(--kk-radius-md); }
        .cw-edit .cw-rows input { width: 100%; min-width: 0; min-height: 44px; padding: 0 var(--kk-space-3); border: 1px solid var(--kk-line); border-radius: var(--kk-radius-md); background: var(--kk-surface-2); color: var(--kk-text); font: inherit; }
        .cw-edit .cw-rows input:last-child { grid-column: 1 / -1; }
        .cw-edit .cw-rows b { color: var(--kk-muted); font-size: 0.875rem; text-align: center; }
        .cw-edit .form-board { cursor: pointer; max-height: 60dvh; }
        @media (min-width: 760px) {
          .cw-edit .cw-rows li { grid-template-columns: 2.4em minmax(0, 2fr) 44px 44px minmax(0, 5fr); }
          .cw-edit .cw-rows input:last-child { grid-column: auto; }
        }
      </style>
      <p class="hint">${t("cwEditorHint")}</p>
      <ol class="cw-rows">
        ${draft.items.map((item, i) => {
          const at = data.words.findIndex((w) => lettersOf(w.answer) === lettersOf(item.answer));
          const name = item.answer.trim() || String(i + 1);
          return html`<li>
            <b>${at < 0 ? "–" : `${numbers[at]}${data.words[at]!.down ? "↓" : "→"}`}</b>
            <input type="text" maxlength=${LIMITS.maxAnswer} autocapitalize="characters" autocomplete="off" placeholder=${t("cwAnswer")} aria-label=${t("cwAnswerN", { number: i + 1 })} .value=${live(item.answer)} @change=${(e: Event) => update(setItem(data, i, { answer: value(e) }, Math.random))} />
            <button type="button" class="secondary icon-button" title=${t("cwMove", { word: name })} aria-label=${t("cwMove", { word: name })} ?disabled=${at < 0 || !canMove(data, at)} @click=${() => update(movePlace(data, at, Math.random))}>${icon("refresh", 18)}</button>
            <button type="button" class="secondary icon-button" aria-label=${t("cwRemove", { word: name })} ?disabled=${draft.items.length === 1} @click=${() => update(removeItem(data, i, Math.random))}>${icon("trash", 18)}</button>
            <input type="text" maxlength=${LIMITS.maxClue} autocomplete="off" placeholder=${t("cwClue")} aria-label=${t("cwClueN", { number: i + 1 })} .value=${live(item.clue)} @change=${(e: Event) => update(setItem(data, i, { clue: value(e) }, Math.random))} />
          </li>`;
        })}
      </ol>
      <div class="form-actions"><button type="button" class="secondary" ?disabled=${draft.items.length >= LIMITS.maxWords} @click=${() => update(addItem(data))}>${t("cwAdd")}</button></div>
      ${data.words.length === 0
        ? null
        : html`<svg class="form-board" viewBox=${viewBoxOf(data).join(" ")} role="img" aria-label=${t("cwEditorBoard")} @click=${tap}>${boardLayers(data, { letters: gridOf(data.words)! }, ctx.theme)}</svg>
            <p class="hint">${t("cwMoveHint")}</p>
            <div class="form-actions"><button type="button" class="secondary" @click=${() => update(rearrange(data, Math.random))}>${t("cwAgain")}</button></div>`}
      <div class="size-controls">${stepper(t("cwSize"), draft.size, { min: LIMITS.minSize, max: LIMITS.maxSize }, (n) => update(setSize(data, n, Math.random)))}</div>
      <label class="field">
        <span>${t("cwSolutionField")}</span>
        <input type="text" maxlength=${LIMITS.maxSolution} autocomplete="off" .value=${live(draft.solution)} @change=${(e: Event) => update(setSolution(data, value(e), Math.random))} />
        <span class="hint">${t("cwSolutionHint")}</span>
      </label>
    </div>
  `;
}
