import { html } from "lit-html";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { gridEditor } from "../../ui/components/grid-editor.ts";
import { changeSize, complete, emptyBoard, randomize, setGiven } from "./edit.ts";
import { SIZES, conflicts, findProblems } from "./logic.ts";
import type { BinairoData, ProblemCode } from "./logic.ts";
import { boardLayers, signName } from "./render.ts";

const PROBLEM_TEXT: Record<ProblemCode, MessageKey> = {
  conflict: "bnConflict",
  "already-solved": "sdProblemAlreadySolved",
  unsolvable: "sdProblemUnsolvable",
  ambiguous: "bnProblemAmbiguous",
  "too-hard": "bnProblemTooHard",
};

export function problems(data: BinairoData): string[] {
  return findProblems(data).map((code) => t(PROBLEM_TEXT[code]));
}

export function renderEditor(ctx: EditorContext<BinairoData>) {
  const { data } = ctx;
  const n = data.rows.length;
  const cells = data.rows.join("");
  const empty = !/[01]/.test(cells);
  const completed = () => {
    const next = complete(data, Math.random);
    if (next) ctx.update(next);
  };
  return html`
    <p class="hint">${t("bnEditorHint")}</p>
    ${gridEditor({
      width: n,
      height: n,
      ring: false,
      margin: 5,
      settings: [{ label: t("sdSize"), value: n, min: SIZES[0], max: SIZES.at(-1)!, set: (v) => ctx.update(changeSize(data, v > n ? 1 : -1)) }],
      palette: [
        { id: "0", label: t("bnSun"), icon: "sun" },
        { id: "1", label: t("bnMoon"), icon: "moon" },
        { id: ".", label: t("sdErase"), icon: "erase" },
      ],
      board: boardLayers(data, cells, ctx.theme),
      label: t("bnEditorBoard"),
      onTap: (tool, x, y) => ctx.update(setGiven(data, tool, x, y)),
      describe: (x, y) => (data.rows[y]![x] === "." ? "" : signName(data.rows[y]![x]!)),
    })}
    <p class="form-actions">
      <button type="button" class="secondary" ?disabled=${empty || conflicts(cells, n).size > 0} @click=${completed}>${t("sdComplete")}</button>
      <button type="button" class="secondary" @click=${() => ctx.update(randomize(data, Math.random))}>${t("bnRandom")}</button>
      <button type="button" class="secondary" ?disabled=${empty} @click=${() => ctx.update(emptyBoard(n))}>${t("sdClear")}</button>
    </p>
  `;
}
