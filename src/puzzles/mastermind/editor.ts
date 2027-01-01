import { html } from "lit-html";
import { live } from "lit-html/directives/live.js";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { stepper } from "../../ui/components/grid-editor.ts";
import { icon } from "../../ui/icons.ts";
import { addTry, codeOf, drawTries, dropNeedless, makeUnique, otherCode, removeTry, setCodeSign, setKind, setLength, setRepeats, setSigns, setTrySign } from "./edit.ts";
import { KINDS, LIMITS, findProblems, maxSigns, minSigns, signsOf } from "./logic.ts";
import type { Kind, MastermindData, ProblemCode } from "./logic.ts";
import { PEG_STYLE, legend, pegs, signColor, signName } from "./render.ts";

const PROBLEM_TEXT: Record<ProblemCode, MessageKey> = { "no-tries": "mmProblemNone", "given-away": "mmProblemGiven", ambiguous: "mmProblemAmbiguous", impossible: "mmProblemImpossible" };
const KIND_NAME: Record<Kind, MessageKey> = { digits: "mmDigits", letters: "mmLetters", colors: "mmColors" };

export function problems(data: MastermindData): string[] {
  return findProblems(data).map((p) => t(PROBLEM_TEXT[p.code], { number: p.number ?? 0 }));
}

export function renderEditor(ctx: EditorContext<MastermindData>) {
  const { data } = ctx;
  const { kind } = data;
  const all = [...signsOf(data)];
  const update = (next: MastermindData) => {
    if (next !== data) ctx.update(next);
  };
  // One choice per place: opens the phone's own list and works with the keyboard.
  const tiles = (code: string, label: (place: number) => string, set: (at: number, sign: string) => MastermindData) => html`<span class="mm-tiles">${[...code].map((c, at) => {
    const color = signColor(kind, c);
    return html`<select class=${color ? "color" : ""} aria-label=${label(at + 1)} style=${color ? `background-color: ${color}; color: ${c === "Y" ? "#3a2c00" : "#ffffff"}` : ""} @change=${(e: Event) => update(set(at, (e.currentTarget as HTMLSelectElement).value))}>
      ${all.map((sign) => html`<option value=${sign} .selected=${live(sign === c)}>${signName(kind, sign)}</option>`)}
    </select>`;
  })}</span>`;

  return html`
    <div class="form-editor mm-edit">
      ${PEG_STYLE}
      <style>
        .mm-edit .mm-list { display: grid; gap: var(--kk-space-2); }
        .mm-edit h3 { margin: 0; font-size: 1rem; }
        .mm-tiles { display: flex; gap: 5px; min-width: 0; }
        .mm-tiles select { appearance: none; flex: 0 1 56px; min-width: 0; height: 48px; padding: 0 2px; border: 1px solid var(--kk-line); border-radius: 8px; background: var(--kk-surface-2); color: var(--kk-text); font: 700 1.25rem/1 var(--kk-font-display, system-ui); text-align: center; text-align-last: center; cursor: pointer; }
        .mm-tiles select.color { font: 600 0.6875rem/1 var(--kk-font-body, system-ui); }
        .mm-tiles option { background: var(--kk-surface); color: var(--kk-text); font-size: 1rem; }
        .mm-edit ol { display: grid; gap: var(--kk-space-2); margin: 0; padding: 0; list-style: none; }
        .mm-edit li { display: grid; grid-template-columns: minmax(0, 1fr) 50px 44px; gap: var(--kk-space-2); align-items: center; padding: var(--kk-space-2); border: 1px solid var(--kk-line); border-radius: var(--kk-radius-md); }
        .mm-edit .mm-legend { justify-content: flex-start; color: var(--kk-muted); }
      </style>
      <p class="hint">${t("mmEditorHint")}</p>
      <fieldset class="form-choice">
        <legend>${t("mmKind")}</legend>
        ${KINDS.map((k) => html`<label><input type="radio" name="mm-kind" .checked=${live(k === kind)} @change=${() => update(setKind(data, k))} />${t(KIND_NAME[k])}</label>`)}
      </fieldset>
      <div class="size-controls">
        ${stepper(t("mmLength"), data.length, { min: LIMITS.minLength, max: LIMITS.maxLength }, (n) => update(setLength(data, n)))}
        ${stepper(t("mmSigns"), data.signs, { min: minSigns(data), max: maxSigns(kind) }, (n) => update(setSigns(data, n)))}
      </div>
      <div class="form-choice"><label><input type="checkbox" .checked=${live(data.repeats)} @change=${(e: Event) => update(setRepeats(data, (e.currentTarget as HTMLInputElement).checked))} />${t("mmRepeats")}</label></div>
      <h3>${t("mmCode")}</h3>
      ${tiles(codeOf(data), (number) => t("mmCodePlace", { number }), (at, sign) => setCodeSign(data, at, sign))}
      <div class="form-actions"><button type="button" class="secondary" @click=${() => update(otherCode(data, Math.random))}>${t("mmOtherCode")}</button></div>
      <h3>${t("mmTries")}</h3>
      <div class="form-actions">
        <button type="button" class="secondary" @click=${() => update(drawTries(data, Math.random))}>${t("mmDraw")}</button>
        <button type="button" class="secondary" ?disabled=${data.tries.length === 0} @click=${() => update(makeUnique(data, Math.random))}>${t("mmComplete")}</button>
        <button type="button" class="secondary" ?disabled=${data.tries.length === 0} @click=${() => update(dropNeedless(data))}>${t("mmDrop")}</button>
      </div>
      <div class="mm mm-list">
        ${data.tries.length > 0 ? legend() : null}
        <ol>${data.tries.map((row, i) => html`<li>
          ${tiles(row.code, (number) => t("mmTryPlace", { try: i + 1, number }), (at, sign) => setTrySign(data, i, at, sign))}
          ${pegs(row, data.length)}
          <button type="button" class="secondary icon-button" aria-label=${t("mmRemoveTry", { number: i + 1 })} @click=${() => update(removeTry(data, i))}>${icon("trash", 18)}</button>
        </li>`)}</ol>
      </div>
      <div class="form-actions"><button type="button" class="secondary" ?disabled=${data.tries.length >= LIMITS.maxTries} @click=${() => update(addTry(data))}>${t("mmAddTry")}</button></div>
    </div>
  `;
}
