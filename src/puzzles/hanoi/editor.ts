import { html, svg } from "lit-html";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import { tapCancel, tapEnd, tapStart } from "../../ui/components/tap.ts";
import { stepper } from "../../ui/components/grid-editor.ts";
import { classic, putDisc, randomize, setDiscs, setPegs } from "./edit.ts";
import type { Side } from "./edit.ts";
import { LIMITS, findProblems } from "./logic.ts";
import type { HanoiData } from "./logic.ts";
import { boardLayers, describePeg, viewBox } from "./render.ts";

export const problems = (data: HanoiData): string[] => findProblems(data).map(() => t("hnProblemSame"));

export function renderEditor(ctx: EditorContext<HanoiData>) {
  const { data } = ctx;
  const count = data.start.length;
  const [, , width, height] = viewBox(data);
  const column = width / data.pegs;
  const put = (e: Event, side: Side, peg: number) => {
    const chosen = (e.currentTarget as Element).closest(".hn-edit")!.querySelector<HTMLInputElement>('input[name="hn-disc"]:checked');
    const next = putDisc(data, side, Math.min(count - 1, Number(chosen?.value ?? 0)), peg);
    if (next !== data) ctx.update(next);
  };
  const board = (side: Side, title: string) => html`<figure class="hn-side">
    <figcaption>${title}</figcaption>
    <svg viewBox=${viewBox(data).join(" ")} role="group" aria-label=${title}>
      ${boardLayers(data, data[side], ctx.theme)}
      <g class="hn">${Array.from(
        { length: data.pegs },
        (_, p) => svg`<g class="hn-column" role="button" tabindex="0" aria-label=${describePeg(data[side], p)}
          @pointerdown=${tapStart} @pointerup=${(e: PointerEvent) => tapEnd(e) && put(e, side, p)} @pointercancel=${tapCancel}
          @keydown=${(e: KeyboardEvent) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            put(e, side, p);
          }}><rect class="hn-tap" x=${p * column + 5} y="5" width=${column - 10} height=${height - 10} rx="14"></rect></g>`,
      )}</g>
    </svg>
  </figure>`;
  return html`
    <div class="form-editor hn-edit">
      <style>
        .hn-side { margin: 0; display: grid; gap: var(--kk-space-2); font-weight: 600; }
        .hn-side svg { width: min(100%, 480px); height: auto; }
      </style>
      <p class="hint">${t("hnEditorHint")}</p>
      <fieldset class="form-choice">
        <legend>${t("hnDisc")}</legend>
        ${Array.from({ length: count }, (_, i) => html`<label><input type="radio" name="hn-disc" value=${i} ?checked=${i === 0} />${i + 1}</label>`)}
      </fieldset>
      ${board("start", t("hnStart"))} ${board("goal", t("hnGoal"))}
      <div class="size-controls">
        ${stepper(t("hnDiscCount"), count, { min: LIMITS.minDiscs, max: LIMITS.maxDiscs }, (n) => ctx.update(setDiscs(data, n)))}
        ${stepper(t("hnPegCount"), data.pegs, { min: LIMITS.minPegs, max: LIMITS.maxPegs }, (n) => ctx.update(setPegs(data, n)))}
      </div>
      <div class="form-actions">
        <button type="button" class="secondary" @click=${() => ctx.update(randomize(data, Math.random))}>${t("hnRandom")}</button>
        <button type="button" class="secondary" @click=${() => ctx.update(classic(data))}>${t("hnClassic")}</button>
      </div>
    </div>
  `;
}
