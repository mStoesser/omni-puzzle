import { html } from "lit-html";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { gridEditor } from "../../ui/components/grid-editor.ts";
import { randomize, resize, setCell } from "./edit.ts";
import { LIMITS, findProblems, widthOf } from "./logic.ts";
import type { BridgesData, ProblemCode } from "./logic.ts";
import { boardLayers } from "./render.ts";
import { analyze } from "./solver.ts";

const PROBLEM_TEXT: Record<ProblemCode, MessageKey> = {
  "too-few": "brProblemFew",
  touching: "brProblemTouching",
  unsolvable: "brProblemUnsolvable",
  ambiguous: "brProblemAmbiguous",
  "too-hard": "brProblemTooHard",
};

export function problems(data: BridgesData): string[] {
  return findProblems(data).map((code) => t(PROBLEM_TEXT[code]));
}

/** Links that differ between two solutions. */
function open(data: BridgesData): Set<number> {
  if (findProblems(data)[0] !== "ambiguous") return new Set();
  const [a, b] = analyze(data).solutions as [string, string];
  return new Set([...a].flatMap((n, i) => (n === b[i] ? [] : [i])));
}

export function renderEditor(ctx: EditorContext<BridgesData>) {
  const { data } = ctx;
  return html`
    <p class="hint">${t("brEditorHint")}</p>
    ${gridEditor({
      width: widthOf(data),
      height: data.rows.length,
      ring: false,
      size: { min: LIMITS.minSize, max: LIMITS.maxSize, onResize: (width, height) => ctx.update(resize(data, width, height)) },
      palette: [..."12345678"].map((n) => ({ id: n, label: n, big: true })).concat([{ id: ".", label: t("sdErase"), big: false }]),
      board: boardLayers(data, "", ctx.theme, open(data)),
      label: t("brEditorBoard"),
      onTap: (tool, x, y) => {
        const next = setCell(data, tool, x, y);
        if (next !== data) ctx.update(next);
      },
      describe: (x, y) => (data.rows[y]![x] === "." ? "" : data.rows[y]![x]!),
    })}
    <p>
      <button
        type="button"
        class="secondary"
        @click=${() => {
          const next = randomize(data, Math.random);
          if (next) ctx.update(next);
        }}
      >
        ${t("brRandom")}
      </button>
    </p>
  `;
}
