import { html } from "lit-html";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { stepper } from "../../ui/components/grid-editor.ts";
import { change, draftOf } from "./edit.ts";
import type { Change } from "./edit.ts";
import { LIMITS, findProblems } from "./logic.ts";
import type { DirectionLevel, ProblemCode, WordSearchData } from "./logic.ts";
import { boardLayers } from "./render.ts";

const PROBLEM_TEXT: Record<ProblemCode, MessageKey> = {
  "too-few-words": "wfProblemTooFew",
  "too-many-words": "wfProblemTooMany",
  "word-too-short": "wfProblemShort",
  "word-twice": "wfProblemTwice",
  "word-inside": "wfProblemInside",
  "word-no-room": "wfProblemNoRoom",
  "secret-no-room": "wfProblemSecret",
};

const LEVEL_NAME: Record<DirectionLevel, MessageKey> = { 1: "wfLevel1", 2: "wfLevel2", 3: "wfLevel3" };

export function problems(data: WordSearchData): string[] {
  return findProblems(data).map((p) => t(PROBLEM_TEXT[p.code], { word: p.word ?? "", max: LIMITS.maxWords, min: LIMITS.minWord }));
}

export function renderEditor(ctx: EditorContext<WordSearchData>) {
  const { data } = ctx;
  const draft = draftOf(data);
  const [w, h] = [data.rows[0]!.length, data.rows.length];
  const set = (next: Change) => ctx.update(change(data, next, Math.random));
  const value = (e: Event) => (e.currentTarget as HTMLInputElement | HTMLTextAreaElement).value;
  const size = { min: LIMITS.minSize, max: LIMITS.maxSize };
  return html`
    <div class="form-editor">
      <p class="hint">${t("wfEditorHint")}</p>
      <label class="field">
        <span>${t("wfWords")}</span>
        <textarea rows="6" maxlength=${LIMITS.maxList} .value=${draft.list} @change=${(e: Event) => set({ list: value(e) })}></textarea>
      </label>
      <label class="field">
        <span>${t("wfSecretField")}</span>
        <input type="text" maxlength=${LIMITS.maxSecret} .value=${data.secret ?? ""} @change=${(e: Event) => set({ secret: value(e) })} />
        <span class="hint">${t("wfSecretHint")}</span>
      </label>
      <fieldset class="form-choice">
        <legend>${t("wfDirections")}</legend>
        ${([1, 2, 3] as const).map((level) => html`<label><input type="radio" name="wf-level" .checked=${draft.level === level} @change=${() => set({ level })} />${t(LEVEL_NAME[level])}</label>`)}
      </fieldset>
      <div class="size-controls">
        ${stepper(t("width"), w, size, (width) => set({ width }))} ${stepper(t("height"), h, size, (height) => set({ height }))}
      </div>
      <div class="form-actions"><button type="button" class="secondary" ?disabled=${data.words.length === 0} @click=${() => set({})}>${t("wfAgain")}</button></div>
      ${data.words.length === 0
        ? null
        : html`<svg class="form-board" viewBox="0 0 ${w * 100} ${h * 100}" role="img" aria-label=${t("wfEditorBoard")}>${boardLayers(data, ctx.theme, true)}</svg>`}
    </div>
  `;
}
