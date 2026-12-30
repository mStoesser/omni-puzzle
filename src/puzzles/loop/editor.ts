import { html } from "lit-html";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { gridEditor } from "../../ui/components/grid-editor.ts";
import { borderOf, numbersFor, paintArea, randomize, resize, setCell } from "./edit.ts";
import { LIMITS, findProblems, initState, widthOf } from "./logic.ts";
import type { LoopData, ProblemCode } from "./logic.ts";
import { boardLayers } from "./render.ts";
import { analyze } from "./solver.ts";

const PROBLEM_TEXT: Record<ProblemCode, MessageKey> = {
  "no-numbers": "lpProblemEmpty",
  unsolvable: "lpProblemUnsolvable",
  ambiguous: "lpProblemAmbiguous",
  "too-hard": "lpProblemTooHard",
};

export function problems(data: LoopData): string[] {
  return findProblems(data).map((code) => t(PROBLEM_TEXT[code]));
}

/** Edges that differ between two solutions. */
function open(data: LoopData): Set<number> {
  if (findProblems(data)[0] !== "ambiguous") return new Set();
  const [a, b] = analyze(data).solutions as [string, string];
  return new Set([...a].flatMap((c, e) => (c === b[e] ? [] : [e])));
}

export function renderEditor(ctx: EditorContext<LoopData>) {
  const { data } = ctx;
  const update = (next: LoopData | null, group?: number) => {
    if (next && next !== data) ctx.update(next, group);
  };
  const border = data.area ? borderOf(data.area) : null;
  const painted = data.area?.some((r) => r.includes("#")) ?? false;
  return html`
    <p class="hint">${t("lpEditorHint")}</p>
    ${gridEditor({
      width: widthOf(data),
      height: data.rows.length,
      ring: false,
      margin: 32,
      size: { min: LIMITS.minSize, max: LIMITS.maxSize, onResize: (width, height) => update(resize(data, width, height)) },
      palette: [
        { id: "#", label: t("lpInside"), icon: "fill", paint: true, group: t("lpShape") },
        { id: "o", label: t("lpOutside"), icon: "hole", paint: true, group: t("lpShape") },
        ...[..."0123"].map((n) => ({ id: n, label: n, big: true, group: t("lpNumbers") })),
        { id: ".", label: t("sdErase"), icon: "erase", group: t("lpNumbers") },
      ],
      board: boardLayers(data, border ?? initState(data).edges, ctx.theme, open(data)),
      label: t("lpEditorBoard"),
      onTap: (tool, x, y) => update(tool === "#" || tool === "o" ? paintArea(data, [{ x, y }], tool === "#") : setCell(data, tool, x, y)),
      onPaint: (tool, cells, group) => update(paintArea(data, cells, tool === "#"), group),
      describe: (x, y) => [data.rows[y]![x] === "." ? "" : data.rows[y]![x]!, data.area?.[y]![x] === "#" ? t("lpInside") : ""].filter((s) => s !== "").join(", "),
    })}
    ${painted && !border ? html`<p class="hint">${t("lpShapeWrong")}</p>` : null}
    <p class="form-actions">
      <button
        type="button"
        class="secondary"
        ?disabled=${!border}
        @click=${() => {
          const next = numbersFor(data.area!, Math.random);
          // Not every shape can be told by its numbers alone; then the numbers show where.
          update(next && { ...next, area: data.area! });
        }}
      >
        ${t("lpFromShape")}
      </button>
      <button type="button" class="secondary" @click=${() => update(randomize(data, Math.random))}>${t("lpRandom")}</button>
    </p>
  `;
}
