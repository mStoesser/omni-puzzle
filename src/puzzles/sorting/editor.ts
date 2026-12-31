import { html } from "lit-html";
import { live } from "lit-html/directives/live.js";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { stepper } from "../../ui/components/grid-editor.ts";
import { icon } from "../../ui/icons.ts";
import { addGroup, addItem, addPair, moveItem, removeGroup, removeItem, removePair, setGroupItems, setGroupName, setItem, setMistakes, setMode, setPair, setTask } from "./edit.ts";
import { LIMITS, MODES, findProblems } from "./logic.ts";
import type { Mode, ProblemCode, SortingData } from "./logic.ts";

const PROBLEM_TEXT: Record<ProblemCode, MessageKey> = {
  empty: "soProblemEmpty",
  twice: "soProblemTwice",
  "too-few": "soProblemTooFew",
  "no-task": "soProblemTask",
  "no-name": "soProblemName",
  "no-items": "soProblemItems",
  "hidden-size": "soProblemHidden",
  "too-many": "soProblemTooMany",
};

const MODE_NAME: Record<Mode, MessageKey> = { pairs: "soModePairs", order: "soModeOrder", groups: "soModeGroups", hidden: "soModeHidden" };
const MODE_HINT: Record<Mode, MessageKey> = { pairs: "soHintPairs", order: "soHintOrder", groups: "soHintGroups", hidden: "soHintHidden" };
const EXAMPLE_TASK: Record<Mode, MessageKey> = { pairs: "soTaskPairs", order: "soTaskOrder", groups: "soTaskGroups", hidden: "soTaskHidden" };

const MIN: Record<Mode, number> = { pairs: LIMITS.minPairs, order: LIMITS.minOrder, groups: LIMITS.minGroups, hidden: LIMITS.minGroups };

export function problems(data: SortingData): string[] {
  return findProblems(data).map((p) => t(PROBLEM_TEXT[p.code], { text: p.text ?? "", min: MIN[data.mode], max: LIMITS.maxTerms }));
}

export function renderEditor(ctx: EditorContext<SortingData>) {
  const { data } = ctx;
  const update = (next: SortingData) => {
    if (next !== data) ctx.update(next);
  };
  return html`
    <div class="form-editor so-edit">
      <style>
        .so-edit .so-rows { display: grid; gap: var(--kk-space-2); margin: 0; padding: 0; list-style: none; }
        .so-edit .so-rows > li { display: grid; gap: var(--kk-space-2); align-items: center; }
        .so-edit .so-rows.pairs > li { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 44px; }
        .so-edit .so-rows.order > li { grid-template-columns: 1.6em minmax(0, 1fr) 44px 44px 44px; }
        .so-edit .so-rows.groups > li { grid-template-columns: minmax(0, 1fr) 44px; padding: var(--kk-space-3); border: 1px solid var(--kk-line); border-radius: var(--kk-radius-md); }
        .so-edit .so-rows.groups textarea { grid-column: 1 / -1; }
        .so-edit .so-rows b { color: var(--kk-muted); text-align: right; }
        .so-edit .so-rows :is(input, textarea) { width: 100%; min-width: 0; min-height: 44px; padding: 0 var(--kk-space-3); border: 1px solid var(--kk-line); border-radius: var(--kk-radius-md); background: var(--kk-surface-2); color: var(--kk-text); font: inherit; }
        .so-edit .so-rows textarea { padding: var(--kk-space-2) var(--kk-space-3); line-height: 1.5; }
        @media (min-width: 760px) { .so-edit .so-rows.groups { grid-template-columns: 1fr 1fr; } }
      </style>
      <fieldset class="form-choice">
        <legend>${t("soMode")}</legend>
        ${MODES.map((mode) => html`<label><input type="radio" name="so-mode" .checked=${live(mode === data.mode)} @change=${() => update(setMode(data, mode))} />${t(MODE_NAME[mode])}</label>`)}
      </fieldset>
      <p class="hint">${t(MODE_HINT[data.mode])}</p>
      <label class="field">
        <span>${t(data.mode === "order" ? "soTask" : "soTaskOptional")}</span>
        <input type="text" maxlength=${LIMITS.maxTask} autocomplete="off" placeholder=${t(EXAMPLE_TASK[data.mode])} .value=${live(data.task)} @change=${(e: Event) => update(setTask(data, valueOf(e)))} />
      </label>
      ${entries(data, update)}
      <div class="size-controls">${stepper(t("soMistakes"), data.mistakes ?? 0, { min: 0, max: LIMITS.maxMistakes }, (n) => update(setMistakes(data, n)))}</div>
      <p class="hint">${t(data.mistakes === undefined ? "soMistakesAny" : "soMistakesHint")}</p>
    </div>
  `;
}

const valueOf = (e: Event) => (e.currentTarget as HTMLInputElement | HTMLTextAreaElement).value;

function entries(data: SortingData, update: (next: SortingData) => void) {
  const remove = (number: number, disabled: boolean, next: () => SortingData) =>
    html`<button type="button" class="secondary icon-button" aria-label=${t("soRemove", { number })} ?disabled=${disabled} @click=${() => update(next())}>${icon("trash", 18)}</button>`;
  const add = (label: MessageKey, disabled: boolean, next: () => SortingData) =>
    html`<div class="form-actions"><button type="button" class="secondary" ?disabled=${disabled} @click=${() => update(next())}>${t(label)}</button></div>`;

  if (data.mode === "pairs") {
    return html`<ol class="so-rows pairs">
        ${data.pairs.map((pair, i) => html`<li>
          ${([0, 1] as const).map((side) => html`<input type="text" maxlength=${LIMITS.maxText} autocomplete="off" placeholder=${t(side === 0 ? "soLeft" : "soRight")} aria-label=${t(side === 0 ? "soLeftN" : "soRightN", { number: i + 1 })} .value=${live(pair[side])} @change=${(e: Event) => update(setPair(data, i, side, valueOf(e)))} />`)}
          ${remove(i + 1, data.pairs.length <= LIMITS.minPairs, () => removePair(data, i))}
        </li>`)}
      </ol>
      ${add("soAddPair", data.pairs.length >= LIMITS.maxPairs, () => addPair(data))}`;
  }
  if (data.mode === "order") {
    return html`<ol class="so-rows order">
        ${data.items.map((item, i) => html`<li>
          <b aria-hidden="true">${i + 1}.</b>
          <input type="text" maxlength=${LIMITS.maxText} autocomplete="off" placeholder=${t("soTerm")} aria-label=${t("soTermN", { number: i + 1 })} .value=${live(item)} @change=${(e: Event) => update(setItem(data, i, valueOf(e)))} />
          <button type="button" class="secondary icon-button" aria-label=${t("soUp", { number: i + 1 })} ?disabled=${i === 0} @click=${() => update(moveItem(data, i, -1))}>${icon("chevronUp", 18)}</button>
          <button type="button" class="secondary icon-button" aria-label=${t("soDown", { number: i + 1 })} ?disabled=${i === data.items.length - 1} @click=${() => update(moveItem(data, i, 1))}>${icon("chevronDown", 18)}</button>
          ${remove(i + 1, data.items.length <= LIMITS.minOrder, () => removeItem(data, i))}
        </li>`)}
      </ol>
      ${add("soAddTerm", data.items.length >= LIMITS.maxOrder, () => addItem(data))}`;
  }
  return html`<ol class="so-rows groups">
      ${data.groups.map((group, i) => html`<li>
        <input type="text" maxlength=${LIMITS.maxText} autocomplete="off" placeholder=${t("soGroupName")} aria-label=${t("soGroupNameN", { number: i + 1 })} .value=${live(group.name)} @change=${(e: Event) => update(setGroupName(data, i, valueOf(e)))} />
        ${remove(i + 1, data.groups.length <= LIMITS.minGroups, () => removeGroup(data, i))}
        <textarea rows=${Math.max(4, group.items.length + 1)} placeholder=${t("soGroupItems")} aria-label=${t("soGroupItemsN", { number: i + 1 })} .value=${live(group.items.join("\n"))} @change=${(e: Event) => {
          update(setGroupItems(data, i, valueOf(e)));
        }}></textarea>
      </li>`)}
    </ol>
    ${add("soAddGroup", data.groups.length >= LIMITS.maxGroups, () => addGroup(data))}`;
}
