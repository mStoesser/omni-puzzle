import { html } from "lit-html";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { cellBoard } from "../../ui/components/cell-board.ts";
import { stepper } from "../../ui/components/grid-editor.ts";
import { drawLine, randomize, resize } from "./edit.ts";
import { LIMITS, findProblems, oddPoints, usedPoints } from "./logic.ts";
import type { OneStrokeData, Problem } from "./logic.ts";
import { boardLayers } from "./render.ts";

const PROBLEM_TEXT: Record<Problem["code"], MessageKey> = {
  "too-few-lines": "osProblemFew",
  "too-many-lines": "osProblemMany",
  disconnected: "osProblemParts",
  "odd-points": "osProblemOdd",
  "one-way": "osProblemOneWay",
  "too-hard": "osProblemTooHard",
};

export function problems(data: OneStrokeData): string[] {
  return findProblems(data).map((p) => t(PROBLEM_TEXT[p.code], { count: p.count ?? 0, min: LIMITS.minLines, max: LIMITS.maxLines }));
}

/** Tapping point after point: the first one waits here until the second comes. Marked in the page only. */
function tap(root: Element, point: number): number | null {
  const waiting = root.querySelector<SVGElement>(".cb-cell.cb-from");
  waiting?.classList.remove("cb-from");
  if (waiting) return Number(waiting.dataset.i);
  root.querySelector(`.cb-cell[data-i="${point}"]`)?.classList.add("cb-from");
  return null;
}

export function renderEditor(ctx: EditorContext<OneStrokeData>) {
  const { data } = ctx;
  const size = { min: LIMITS.minSize, max: LIMITS.maxSize };
  const odd = oddPoints(data);
  const points = usedPoints(data);
  const root = () => document.querySelector(".os-edit")!;
  /** Changes by the buttons also forget a waiting point. */
  const change = (next: OneStrokeData) => {
    root().querySelector(".cb-from")?.classList.remove("cb-from");
    ctx.update(next);
  };
  const draw = (from: number, to: number) => {
    const oneWay = root().querySelector<HTMLInputElement>('input[value="arrow"]')!.checked;
    const next = drawLine(data, from, to, oneWay);
    if (next !== data) ctx.update(next);
  };
  return html`
    <div class="form-editor os-edit">
      <style>
        .os-edit .cb-cell.cb-from { fill: var(--focus); fill-opacity: 0.35; }
      </style>
      <p class="hint">${t("osEditorHint")}</p>
      <fieldset class="form-choice">
        <legend class="visually-hidden">${t("tool")}</legend>
        <label><input type="radio" name="os-tool" value="line" checked />${t("osLine")}</label>
        <label><input type="radio" name="os-tool" value="arrow" />${t("osArrow")}</label>
      </fieldset>
      <svg class="form-board" viewBox="0 0 ${data.width * 100} ${data.height * 100}" role="group" aria-label=${t("osEditorBoard")}>
        ${boardLayers(data, [], ctx.theme, { marked: odd.length > 2 ? odd : [] })}
        ${cellBoard({
          width: data.width,
          height: data.height,
          unit: 100,
          describe: (p) => `${t("geCell", { column: (p % data.width) + 1, row: Math.floor(p / data.width) + 1 })}${points.has(p) ? `: ${t("osPoint")}` : ""}`,
          onTap: (p) => {
            const from = tap(root(), p);
            if (from !== null) draw(from, p);
          },
          onStroke: (cells) => draw(cells[0]!, cells.at(-1)!),
        })}
      </svg>
      <div class="size-controls">
        ${stepper(t("width"), data.width, size, (width) => change(resize(data, width, data.height)))}
        ${stepper(t("height"), data.height, size, (height) => change(resize(data, data.width, height)))}
      </div>
      <div class="form-actions">
        <button type="button" class="secondary" @click=${() => change(randomize(data, Math.random))}>${t("osRandom")}</button>
        <button type="button" class="secondary" ?disabled=${data.lines.length === 0} @click=${() => change({ ...data, lines: [] })}>${t("sdClear")}</button>
      </div>
    </div>
  `;
}
