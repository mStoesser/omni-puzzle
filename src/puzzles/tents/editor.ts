import { html } from "lit-html";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { gridEditor } from "../../ui/components/grid-editor.ts";
import { draftOf, randomize, resize, setCell } from "./edit.ts";
import { LIMITS, findProblems, widthOf } from "./logic.ts";
import type { ProblemCode, TentsData } from "./logic.ts";
import { EDGE, boardLayers } from "./render.ts";

const PROBLEM_TEXT: Record<ProblemCode, MessageKey> = {
  "no-trees": "tnProblemNoTrees",
  "tents-missing": "tnProblemTents",
  unsolvable: "tnProblemUnsolvable",
  ambiguous: "tnProblemAmbiguous",
  "too-hard": "tnProblemTooHard",
};

export function problems(data: TentsData): string[] {
  return findProblems(data).map((p) => t(PROBLEM_TEXT[p.code], { trees: p.trees ?? 0, tents: p.tents ?? 0 }));
}

export function renderEditor(ctx: EditorContext<TentsData>) {
  const { data } = ctx;
  const board = draftOf(data);
  const [w, h] = [widthOf(data), data.rows.length];
  const random = () => {
    const next = randomize(w, h, Math.random);
    if (next) ctx.update(next);
  };
  return html`
    <p class="hint">${t("tnEditorHint")}</p>
    ${gridEditor({
      width: w,
      height: h,
      ring: false,
      margin: EDGE,
      size: { min: LIMITS.minSize, max: LIMITS.maxSize, onResize: (width, height) => ctx.update(resize(data, width, height)) },
      palette: [
        { id: "T", label: t("tnToolTree"), icon: "tree" },
        { id: "A", label: t("tnToolTent"), icon: "tent" },
        { id: ".", label: t("tnToolErase"), icon: "erase" },
      ],
      board: boardLayers(board, board.rows.join(""), ctx.theme),
      label: t("tnEditorBoard"),
      onTap: (tool, x, y) => ctx.update(setCell(data, tool, x, y)),
      describe: (x, y) => ({ T: t("tnTree"), A: t("tnTent") })[board.rows[y]![x]!] ?? "",
    })}
    <p><button type="button" class="secondary" @click=${random}>${t("tnRandom")}</button></p>
  `;
}
