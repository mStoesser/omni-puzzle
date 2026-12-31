import { html } from "lit-html";
import { live } from "lit-html/directives/live.js";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { stepper } from "../../ui/components/grid-editor.ts";
import { icon } from "../../ui/icons.ts";
import { addClue, arrange, drawClues, dropNeedless, makeUnique, removeClue, setCategories, setCategoryName, setClue, setClueText, setPlaceName, setPlaces, setValue } from "./edit.ts";
import { CLUE_KINDS, LIMITS, findProblems, holds } from "./logic.ts";
import type { Clue, ClueKind, EinsteinData, Item, ProblemCode } from "./logic.ts";
import { clueText, placeText, valueText } from "./sentence.ts";

const PROBLEM_TEXT: Record<ProblemCode, MessageKey> = { empty: "eiProblemEmpty", twice: "eiProblemTwice", "wrong-clue": "eiProblemWrong", ambiguous: "eiProblemAmbiguous", impossible: "eiProblemImpossible" };
const KIND_NAME: Record<ClueKind, MessageKey> = { same: "eiKindSame", apart: "eiKindApart", next: "eiKindNext", left: "eiKindLeft", before: "eiKindBefore", at: "eiKindAt", "not-at": "eiKindNotAt" };

export function problems(data: EinsteinData): string[] {
  return findProblems(data).map((p) => t(PROBLEM_TEXT[p.code], { text: p.text ?? "", number: (p.clue ?? 0) + 1 }));
}

const valueOf = (e: Event) => (e.currentTarget as HTMLInputElement | HTMLSelectElement).value;

export function renderEditor(ctx: EditorContext<EinsteinData>) {
  const data = arrange(ctx.data);
  const update = (next: EinsteinData) => {
    if (next !== data) ctx.update(next);
  };
  const places = Array.from({ length: data.places }, (_, i) => i);
  const input = (value: string, label: string, max: number, set: (text: string) => EinsteinData, placeholder = "") =>
    html`<input type="text" maxlength=${max} autocomplete="off" placeholder=${placeholder} aria-label=${label} .value=${live(value)} @change=${(e: Event) => update(set(valueOf(e)))} />`;

  const itemSelect = (chosen: Item, other: Item | null, label: string, set: (item: Item) => EinsteinData) => html`<select aria-label=${label} @change=${(e: Event) => {
    const [c, v] = valueOf(e).split(",").map(Number);
    update(set([c!, v!]));
  }}>
    ${data.categories.map((category, c) => html`<optgroup label=${category.name || t("eiCategoryN", { number: c + 1 })}>
      ${places.map((v) => html`<option value=${`${c},${v}`} .selected=${live(chosen[0] === c && chosen[1] === v)} ?disabled=${other?.[0] === c && other[1] === v}>${valueText(data, [c, v])}</option>`)}
    </optgroup>`)}
  </select>`;

  const clueRow = (clue: Clue, i: number) => html`<li class=${holds(clue, (item) => item[1]) ? "" : "wrong"}>
    <b>${i + 1}.</b>
    <div class="ei-clue">
      ${itemSelect(clue.a, "b" in clue ? clue.b : null, t("eiClueFirst", { number: i + 1 }), (a) => setClue(data, i, { a }))}
      <select aria-label=${t("eiClueKind", { number: i + 1 })} @change=${(e: Event) => update(setClue(data, i, { kind: valueOf(e) as ClueKind }))}>
        ${CLUE_KINDS.map((kind) => html`<option value=${kind} .selected=${live(kind === clue.kind)}>${t(KIND_NAME[kind])}</option>`)}
      </select>
      ${"b" in clue
        ? itemSelect(clue.b, clue.a, t("eiClueSecond", { number: i + 1 }), (b) => setClue(data, i, { b }))
        : html`<select aria-label=${t("eiClueSecond", { number: i + 1 })} @change=${(e: Event) => update(setClue(data, i, { place: Number(valueOf(e)) }))}>
            ${places.map((p) => html`<option value=${p} .selected=${live(p === clue.place)}>${placeText(data, p)}</option>`)}
          </select>`}
      ${input(clue.text ?? "", t("eiClueText", { number: i + 1 }), LIMITS.maxText, (text) => setClueText(data, i, text), clueText(data, clue, false))}
    </div>
    <button type="button" class="secondary icon-button" aria-label=${t("eiRemoveClue", { number: i + 1 })} @click=${() => update(removeClue(data, i))}>${icon("trash", 18)}</button>
  </li>`;

  return html`
    <div class="form-editor ei-edit">
      <style>
        .ei-edit :is(.ei-values, .ei-clues) :is(input, select) { width: 100%; min-width: 0; min-height: 44px; padding: 0 var(--kk-space-2); border: 1px solid var(--kk-line); border-radius: var(--kk-radius-md); background: var(--kk-surface-2); color: var(--kk-text); font: inherit; }
        .ei-edit h3 { margin: 0; font-size: 1rem; }
        .ei-edit .ei-values { display: grid; gap: var(--kk-space-2); padding: var(--kk-space-3); border: 1px solid var(--kk-line); border-radius: var(--kk-radius-md); }
        .ei-edit .ei-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: var(--kk-space-2); }
        .ei-edit .ei-row label { display: grid; gap: 2px; font-size: 0.8125rem; color: var(--kk-muted); }
        .ei-edit .ei-row input { font-size: 1rem; }
        .ei-edit .ei-clues { display: grid; gap: var(--kk-space-2); margin: 0; padding: 0; list-style: none; }
        .ei-edit .ei-clues li { display: grid; grid-template-columns: 1.8em minmax(0, 1fr) 44px; gap: var(--kk-space-2); align-items: center; padding: var(--kk-space-2); border: 1px solid var(--kk-line); border-radius: var(--kk-radius-md); }
        .ei-edit .ei-clues li.wrong { border-color: var(--danger, #c6362f); }
        .ei-edit .ei-clues b { color: var(--kk-muted); text-align: right; }
        .ei-edit .ei-clue { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; min-width: 0; }
        .ei-edit .ei-clue select:nth-of-type(2) { grid-column: 1 / -1; grid-row: 2; }
        .ei-edit .ei-clue select:nth-of-type(3) { grid-column: 2; grid-row: 1; }
        .ei-edit .ei-clue input { grid-column: 1 / -1; }
        @media (min-width: 760px) {
          .ei-edit .ei-clue { grid-template-columns: 1fr 1.3fr 1fr; }
          .ei-edit .ei-clue select:nth-of-type(2) { grid-column: 2; grid-row: 1; }
          .ei-edit .ei-clue select:nth-of-type(3) { grid-column: 3; }
        }
      </style>
      <p class="hint">${t("eiEditorHint")}</p>
      <label class="field"><span>${t("eiPlaceName")}</span>${input(data.place, t("eiPlaceName"), LIMITS.maxName, (text) => setPlaceName(data, text), t("eiPlaceExample"))}</label>
      <div class="size-controls">
        ${stepper(t("eiPlaces"), data.places, { min: LIMITS.minPlaces, max: LIMITS.maxPlaces }, (n) => update(setPlaces(data, n)))}
        ${stepper(t("eiCategories"), data.categories.length, { min: LIMITS.minCategories, max: LIMITS.maxCategories }, (n) => update(setCategories(data, n)))}
      </div>
      <h3>${t("eiSolution")}</h3>
      ${data.categories.map((category, c) => html`<div class="ei-values" role="group" aria-label=${category.name || t("eiCategoryN", { number: c + 1 })}>
        ${input(category.name, t("eiCategoryN", { number: c + 1 }), LIMITS.maxName, (text) => setCategoryName(data, c, text), t("eiCategoryExample"))}
        <div class="ei-row">${category.values.map((value, v) => html`<label>${placeText(data, v)}${input(value, `${category.name} ${placeText(data, v)}`, LIMITS.maxName, (text) => setValue(data, [c, v], text))}</label>`)}</div>
      </div>`)}
      <h3>${t("eiClues")}</h3>
      <div class="form-actions">
        <button type="button" class="secondary" @click=${() => update(drawClues(data, Math.random))}>${t("eiDraw")}</button>
        <button type="button" class="secondary" ?disabled=${data.clues.length === 0} @click=${() => update(makeUnique(data, Math.random))}>${t("eiComplete")}</button>
        <button type="button" class="secondary" ?disabled=${data.clues.length === 0} @click=${() => update(dropNeedless(data))}>${t("eiDrop")}</button>
      </div>
      <p class="hint">${t("eiCluesHint")}</p>
      <ol class="ei-clues">${data.clues.map(clueRow)}</ol>
      <div class="form-actions"><button type="button" class="secondary" ?disabled=${data.clues.length >= LIMITS.maxClues} @click=${() => update(addClue(data))}>${t("eiAddClue")}</button></div>
    </div>
  `;
}
