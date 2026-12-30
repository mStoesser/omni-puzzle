import { html } from "lit-html";
import { ALPHABET } from "../../core/letters.ts";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { newKey, setKind, setShift, setText, toggleGiven } from "./edit.ts";
import { KINDS, MAX_TEXT, MIN_LETTERS, cipherText, encode, findProblems, usedLetters } from "./logic.ts";
import type { CipherData, CipherKind, ProblemCode } from "./logic.ts";
import { sign } from "./render.ts";

const PROBLEM_TEXT: Record<ProblemCode, MessageKey> = {
  "too-short": "cfProblemTooShort",
  "not-encrypted": "cfProblemNotEncrypted",
  "all-given": "cfProblemAllGiven",
};

const KIND_NAME: Record<CipherKind, MessageKey> = { shift: "cfKindShift", letters: "cfKindLetters", signs: "cfKindSigns" };

export function problems(data: CipherData): string[] {
  return findProblems(data).map((code) => t(PROBLEM_TEXT[code], { min: MIN_LETTERS }));
}

export function renderEditor(ctx: EditorContext<CipherData>) {
  const { data } = ctx;
  const by = ALPHABET.indexOf(data.key[0]!);
  const used = usedLetters(data);
  return html`
    <div class="form-editor">
      <style>
        .cf-result { padding: var(--kk-space-3); border: 1px dashed var(--kk-line); border-radius: var(--kk-radius-md); font: 600 1.0625rem/1.6 var(--kk-font-display); overflow-wrap: anywhere; white-space: pre-wrap; }
        .cf-result svg { display: inline-block; width: 19px; height: 19px; margin: 0 2px; vertical-align: -4px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
        .cf-result svg circle { fill: currentColor; stroke: none; }
      </style>
      <p class="hint">${t("cfEditorHint")}</p>
      <label class="field">
        <span>${t("cfText")}</span>
        <textarea rows="4" maxlength=${MAX_TEXT} .value=${data.text} @change=${(e: Event) => ctx.update(setText(data, (e.currentTarget as HTMLTextAreaElement).value))}></textarea>
      </label>
      <fieldset class="form-choice">
        <legend>${t("cfKind")}</legend>
        ${KINDS.map((kind) => html`<label><input type="radio" name="cf-kind" value=${kind} .checked=${data.kind === kind} @change=${() => ctx.update(setKind(data, kind, Math.random))} />${t(KIND_NAME[kind])}</label>`)}
      </fieldset>
      ${data.kind === "shift"
        ? html`<label class="field">
            <span>${t("cfShiftBy", { from: "A", to: ALPHABET[by]! })}</span>
            <input type="range" min="1" max="25" .value=${String(by)} @change=${(e: Event) => ctx.update(setShift(data, Number((e.currentTarget as HTMLInputElement).value)))} />
          </label>`
        : html`
            <div class="form-actions"><button type="button" class="secondary" @click=${() => ctx.update(newKey(data, Math.random))}>${t("cfNewKey")}</button></div>
            ${used === ""
              ? null
              : html`<fieldset class="form-choice">
                  <legend>${t("cfGiven")}</legend>
                  ${[...used].map((c) => html`<label><input type="checkbox" .checked=${data.given.includes(c)} @change=${() => ctx.update(toggleGiven(data, c))} />${c}</label>`)}
                </fieldset>`}
          `}
      ${used === ""
        ? null
        : html`<section>
            <h2 class="editor-tools-label">${t("cfResult")}</h2>
            <p class="cf-result">${data.kind === "signs"
              ? [...cipherText(data)].map((c) => (ALPHABET.includes(c) ? html`<svg viewBox="0 0 20 20" role="img" aria-label=${t("cfSign", { number: ALPHABET.indexOf(c) + 1 })}>${sign(c)}</svg>` : c))
              : cipherText(data)}</p>
            ${data.given === "" ? null : html`<p class="hint">${t("cfGivenList", { list: [...data.given].map((c) => (data.kind === "signs" ? c : `${encode(data.key, c)} = ${c}`)).join(", ") })}</p>`}
          </section>`}
    </div>
  `;
}
