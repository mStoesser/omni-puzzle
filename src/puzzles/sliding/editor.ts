import { html } from "lit-html";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { stepper } from "../../ui/components/grid-editor.ts";
import { imageField } from "../../ui/components/image-field.ts";
import { resize, setImage, setNumbers, shuffle, slideTile } from "./edit.ts";
import { LIMITS, findProblems } from "./logic.ts";
import type { ProblemCode, SlidingData } from "./logic.ts";
import { slidingBoard } from "./render.ts";

const PROBLEM_TEXT: Record<ProblemCode, MessageKey> = {
  "already-solved": "slProblemSolved",
  unsolvable: "slProblemUnsolvable",
  "image-no-alt": "quizProblemImageNoAlt",
};

export function problems(data: SlidingData): string[] {
  return findProblems(data).map((code) => t(PROBLEM_TEXT[code]));
}

export function renderEditor(ctx: EditorContext<SlidingData>) {
  const { data } = ctx;
  const size = { min: LIMITS.minSize, max: LIMITS.maxSize };
  return html`
    <div class="form-editor">
      <p class="hint">${t("slEditorHint")}</p>
      ${slidingBoard(data, data.start, ctx.theme, ctx.images, (cell) => ctx.update(slideTile(data, cell)))}
      <div class="size-controls">
        ${stepper(t("width"), data.width, size, (w) => ctx.update(resize(data, w, data.height, Math.random)))}
        ${stepper(t("height"), data.height, size, (h) => ctx.update(resize(data, data.width, h, Math.random)))}
      </div>
      <div class="form-actions">
        <button type="button" class="secondary" @click=${() => ctx.update(shuffle(data, Math.random))}>${t("slShuffle")}</button>
        <button type="button" class="secondary" @click=${() => ctx.update(shuffle(data, Math.random, 12))}>${t("slShuffleLittle")}</button>
      </div>
      <section>
        <h2 class="editor-tools-label">${t("slPhoto")}</h2>
        <p class="hint">${t("slPhotoHint")}</p>
        ${imageField(data.image, ctx.images, (image) => ctx.update(setImage(data, image)))}
      </section>
      ${data.image
        ? html`<div class="form-choice"><label><input type="checkbox" .checked=${data.numbers === true} @change=${(e: Event) => ctx.update(setNumbers(data, (e.currentTarget as HTMLInputElement).checked))} />${t("slNumbers")}</label></div>`
        : null}
    </div>
  `;
}
