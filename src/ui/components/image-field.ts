import { html } from "lit-html";
import { IMAGE_LIMITS } from "../../core/images.ts";
import type { ImageRef } from "../../core/images.ts";
import type { EditorContext, ImageSource } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { iconSvg } from "../icons.ts";
import { TOOL_ICONS } from "../tool-icons.ts";

// Pictures of a puzzle and choosing them in the editor; written for the quiz (M14), shared since M66.

/** The picture, or its alt text where the picture is not available (e.g. in a share link). */
export function pictureView(image: ImageRef, images: ImageSource) {
  const url = images.url(image.key);
  if (url === "loading") return html`<div class="quiz-image quiz-image-placeholder" role="status">${t("quizImageLoading")}</div>`;
  if (url === null) {
    return html`<div class="quiz-image quiz-image-placeholder" role="img" aria-label=${image.alt}>
      ${iconSvg(TOOL_ICONS.image, 20)}<span>${t("quizImageMissing", { alt: image.alt })}</span>
    </div>`;
  }
  return html`<img class="quiz-image" src=${url} alt=${image.alt} loading="lazy" />`;
}

/** Picks, describes, replaces or removes a picture. `set(null)` removes it. */
export function imageField(image: ImageRef | undefined, images: EditorContext<unknown>["images"], set: (image: ImageRef | null) => void) {
  // The core scales, encodes and stores the picture; on failure it shows the reason itself.
  const pick = (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (file) images.add(file).then((key) => set({ key, alt: image?.alt ?? "" }), () => {});
  };
  const fileButton = (label: MessageKey) => html`<label class="button secondary quiz-image-pick">
    ${iconSvg(TOOL_ICONS.image, 18)}${t(label)}
    <input type="file" accept="image/*" class="visually-hidden" @change=${pick} />
  </label>`;
  if (!image) return html`<div class="quiz-image-actions">${fileButton("quizImageAdd")}</div>`;
  return html`
    <div class="quiz-image-edit">
      ${pictureView(image, images)}
      <label class="field">
        <span>${t("quizImageAlt")}</span>
        <input
          type="text"
          required
          maxlength=${IMAGE_LIMITS.maxAlt}
          .value=${image.alt}
          @change=${(e: Event) => set({ key: image.key, alt: (e.currentTarget as HTMLInputElement).value.slice(0, IMAGE_LIMITS.maxAlt) })}
        />
        <span class="hint">${t("quizImageAltHint")}</span>
      </label>
      <div class="quiz-image-actions">
        ${fileButton("quizImageReplace")}
        <button type="button" class="secondary danger" @click=${() => set(null)}>${t("quizImageRemove")}</button>
      </div>
    </div>
  `;
}
