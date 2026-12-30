import { html } from "lit-html";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { gridEditor } from "../../ui/components/grid-editor.ts";
import { complete, differing, emptyBoard, paint, randomize, resize, shuffleDigits, solutionOf, toggleGiven } from "./edit.ts";
import { LIMITS, findProblems, widthOf } from "./logic.ts";
import type { KakuroData, ProblemCode } from "./logic.ts";
import { boardLayers, describeSums } from "./render.ts";

const PROBLEM_TEXT: Record<ProblemCode, MessageKey> = {
  "no-cells": "kaProblemEmpty",
  lonely: "kaProblemLonely",
  unsolvable: "sdProblemUnsolvable",
  ambiguous: "kaProblemAmbiguous",
  "too-hard": "kaProblemTooHard",
};

export function problems(data: KakuroData): string[] {
  return findProblems(data).map((code) => t(PROBLEM_TEXT[code]));
}

export function renderEditor(ctx: EditorContext<KakuroData>) {
  const { data } = ctx;
  const [w, h] = [widthOf(data), data.rows.length];
  const solution = solutionOf(data);
  const cells = data.rows.join("");
  const [problem] = findProblems(data);
  const update = (next: KakuroData | null, group?: number) => {
    if (next && next !== data) ctx.update(next, group);
  };
  const apply = (tool: string, points: readonly { x: number; y: number }[], group?: number) => {
    if (tool === "given") for (const { x, y } of points) update(toggleGiven(data, x, y), group);
    else update(paint(data, points, tool === "#" ? "#" : ".", Math.random), group);
  };
  return html`
    <p class="hint">${t("kaEditorHint")}</p>
    ${gridEditor({
      width: w,
      height: h,
      ring: false,
      margin: 4,
      size: { min: LIMITS.minSize, max: LIMITS.maxSize, onResize: (width, height) => update(resize(data, width, height, Math.random)) },
      palette: [
        { id: ".", label: t("kaWhite"), icon: "hole", paint: true },
        { id: "#", label: t("kaBlack"), icon: "fill", paint: true },
        { id: "given", label: t("kaGiven"), icon: "fixed" },
      ],
      board: boardLayers(data, ctx.theme, solution, problem === "ambiguous" ? differing(data) : []),
      label: t("kaEditorBoard"),
      onTap: (tool, x, y) => apply(tool, [{ x, y }]),
      onPaint: apply,
      describe: (x, y) => (cells[y * w + x] === "#" ? t("kaBlack") : `${solution[y * w + x]}; ${describeSums(data, y * w + x)}`),
    })}
    <p class="form-actions">
      <button type="button" class="secondary" ?disabled=${problem !== "ambiguous" && problem !== "too-hard"} @click=${() => update(complete(data, Math.random))}>${t("keComplete")}</button>
      <button type="button" class="secondary" ?disabled=${problem === "no-cells"} @click=${() => update(shuffleDigits(data, Math.random))}>${t("keOtherDigits")}</button>
      <button type="button" class="secondary" @click=${() => update(randomize(w, h, Math.random))}>${t("keRandom")}</button>
      <button type="button" class="secondary" @click=${() => update(emptyBoard(w, h))}>${t("sdClear")}</button>
    </p>
  `;
}
