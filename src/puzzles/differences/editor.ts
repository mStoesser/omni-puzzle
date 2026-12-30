import { html } from "lit-html";
import { live } from "lit-html/directives/live.js";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { stepper } from "../../ui/components/grid-editor.ts";
import { imageField } from "../../ui/components/image-field.ts";
import { CROWDS, cycleChange, randomScene, setCount, setFormat, setKind, setPhoto, tapSpot } from "./edit.ts";
import { FORMATS, LIMITS, findProblems, isScene, spotsOf } from "./logic.ts";
import type { DifferencesData, Format, ProblemCode } from "./logic.ts";
import { STYLE, picturePair } from "./render.ts";

const PROBLEM_TEXT: Record<ProblemCode, MessageKey> = {
  "no-photos": "dfProblemPhotos",
  "same-photo": "dfProblemSame",
  "image-no-alt": "quizProblemImageNoAlt",
  "no-spots": "dfProblemSpots",
};

const FORMAT_TEXT: Record<Format, MessageKey> = { landscape: "dfLandscape", square: "dfSquare", portrait: "dfPortrait" };
const CROWD_TEXT: readonly MessageKey[] = ["dfFew", "dfSome", "dfMany"];

export function problems(data: DifferencesData): string[] {
  return findProblems(data).map((code) => t(PROBLEM_TEXT[code]));
}

export function renderEditor(ctx: EditorContext<DifferencesData>) {
  const { data } = ctx;
  const update = (next: DifferencesData) => {
    if (next !== data) ctx.update(next);
  };
  const choice = <T extends string>(name: string, legend: MessageKey, options: readonly (readonly [T, MessageKey])[], now: T, set: (value: T) => void) => html`<fieldset class="form-choice">
    <legend>${t(legend)}</legend>
    ${options.map(([value, text]) => html`<label><input type="radio" name=${name} .checked=${live(value === now)} @change=${() => set(value)} />${t(text)}</label>`)}
  </fieldset>`;
  const spots = spotsOf(data);
  const tap = (x: number, y: number) => update(isScene(data) ? cycleChange(data, x, y) : tapSpot(data, x, y));
  const formats = (Object.keys(FORMATS) as Format[]).map((format) => [format, FORMAT_TEXT[format]] as const);
  return html`
    <div class="form-editor">
      ${STYLE}
      ${choice("df-kind", "dfKind", [["scene", "dfScene"], ["photos", "dfPhotos"]], isScene(data) ? "scene" : "photos", (kind) => update(setKind(data, kind)))}
      <p class="hint">${t(isScene(data) ? "dfSceneHint" : "dfPhotosHint")}</p>
      ${isScene(data)
        ? null
        : (["left", "right"] as const).map((side) => html`<section>
            <h2 class="form-title">${t(side === "left" ? "dfLeft" : "dfRight")}</h2>
            ${imageField(data[side], ctx.images, (image) => update(setPhoto(data, side, image)))}
          </section>`)}
      ${isScene(data) || (data.left && data.right) ? html`${picturePair(data, ctx.theme, ctx.images, { spots }, tap)}<p class="df-count" aria-live="polite">${t("dfCount", { count: spots.length, max: LIMITS.maxSpots })}</p>` : null}
      ${choice("df-format", "dfFormat", formats, data.format, (format) => update(setFormat(data, format)))}
      ${isScene(data)
        ? html`<div class="size-controls">${stepper(t("dfDifferences"), spots.length, { min: 1, max: LIMITS.maxSpots }, (n) => update(setCount(data, n, Math.random)))}</div>
            <h2 class="form-title">${t("dfNew")}</h2>
            <div class="form-actions">${CROWDS.map((cell, i) => html`<button type="button" class="secondary" @click=${() => update(randomScene(data, cell, Math.random))}>${t(CROWD_TEXT[i]!)}</button>`)}</div>`
        : null}
    </div>
  `;
}
