import { html } from "lit-html";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { gridEditor } from "../../ui/components/grid-editor.ts";
import type { PaletteItem } from "../../ui/components/grid-editor.ts";
import { changeSize, complete, emptyBoard, randomize, setGiven } from "./edit.ts";
import { SIZES, conflicts, findProblems } from "./logic.ts";
import type { ProblemCode, SudokuData } from "./logic.ts";
import { editorLayers } from "./render.ts";
import { analyze } from "./solver.ts";

const PROBLEM_TEXT: Record<ProblemCode, MessageKey> = {
  conflict: "sdProblemConflict",
  "already-solved": "sdProblemAlreadySolved",
  unsolvable: "sdProblemUnsolvable",
  ambiguous: "sdProblemAmbiguous",
  "too-hard": "sdProblemTooHard",
};

export function problems(data: SudokuData): string[] {
  return findProblems(data).map((p) => t(PROBLEM_TEXT[p.code], p.digit ? { digit: p.digit } : undefined));
}

const palette = (n: number): readonly PaletteItem[] => [
  ...Array.from({ length: n }, (_, i) => ({ id: String(i + 1), label: String(i + 1), big: true })),
  { id: ".", label: t("sdErase"), icon: "erase" },
];

/** With a few solutions left: the cells where two of them differ, a good place for another digit. */
function differing(data: SudokuData): Set<number> {
  const out = new Set<number>();
  const cells = data.rows.join("");
  if (conflicts(cells, data.rows.length).size > 0) return out;
  const { status, solutions } = analyze(data);
  if (status !== "multiple") return out;
  for (let i = 0; i < cells.length; i++) if (solutions[0]![i] !== solutions[1]![i]) out.add(i);
  // On a nearly empty board that would be almost every cell.
  return out.size <= cells.length / 4 ? out : new Set();
}

export function renderEditor(ctx: EditorContext<SudokuData>) {
  const { data } = ctx;
  const n = data.rows.length;
  const filled = data.rows.join("").replaceAll(".", "");
  const completed = () => {
    const next = complete(data, Math.random);
    if (next) ctx.update(next);
  };
  return html`
    <p class="hint">${t("sdEditorHint")}</p>
    ${gridEditor({
      width: n,
      height: n,
      ring: false,
      settings: [{ label: t("sdSize"), value: n, min: SIZES[0], max: SIZES.at(-1)!, set: (v) => ctx.update(changeSize(data, v > n ? 1 : -1)) }],
      palette: palette(n),
      board: editorLayers(data, differing(data), ctx.theme),
      label: t("sdEditorBoard"),
      onTap: (tool, x, y) => ctx.update(setGiven(data, tool, x, y)),
      describe: (x, y) => (data.rows[y]![x] === "." ? "" : data.rows[y]![x]!),
    })}
    <p class="sd-actions">
      <button type="button" class="secondary" ?disabled=${filled === "" || conflicts(data.rows.join(""), n).size > 0} @click=${completed}>${t("sdComplete")}</button>
      <button type="button" class="secondary" @click=${() => ctx.update(randomize(data, Math.random))}>${t("sdRandom")}</button>
      <button type="button" class="secondary" ?disabled=${filled === ""} @click=${() => ctx.update(emptyBoard(n))}>${t("sdClear")}</button>
    </p>
  `;
}
