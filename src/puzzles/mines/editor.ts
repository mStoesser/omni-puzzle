import { html } from "lit-html";
import type { EditorContext } from "../../core/types.ts";
import { t, tn } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { gridEditor } from "../../ui/components/grid-editor.ts";
import { randomize, resize, setCell, usualMines } from "./edit.ts";
import { LIMITS, findProblems, mineCount, numbersOf, widthOf } from "./logic.ts";
import type { MinesData, ProblemCode } from "./logic.ts";
import { boardLayers } from "./render.ts";
import { analyze } from "./solver.ts";

const PROBLEM_TEXT: Record<ProblemCode, MessageKey> = {
  "no-mines": "mnProblemNoMines",
  "start-on-mine": "mnProblemStart",
  "too-many-mines": "mnProblemTooMany",
  "needs-guess": "mnProblemGuess",
  "too-hard": "mnProblemTooHard",
};

export function problems(data: MinesData): string[] {
  return findProblems(data).map((code) => t(PROBLEM_TEXT[code]));
}

/** Where the player would have to guess: free cells nothing leads to. */
function unreachable(data: MinesData): Set<number> {
  if (!findProblems(data).includes("needs-guess")) return new Set();
  const { cells } = analyze(data);
  const mines = data.rows.join("");
  return new Set([...cells].flatMap((c, i) => (c !== "o" && mines[i] !== "*" ? [i] : [])));
}

export function renderEditor(ctx: EditorContext<MinesData>) {
  const { data } = ctx;
  const [w, h] = [widthOf(data), data.rows.length];
  const numbers = numbersOf(data);
  const mines = mineCount(data);
  const random = (count: number) => {
    const next = randomize(data, Math.random, count);
    if (next) ctx.update(next);
  };
  return html`
    <p class="hint">${t("mnEditorHint")}</p>
    ${gridEditor({
      width: w,
      height: h,
      ring: false,
      margin: 5,
      size: { min: LIMITS.minSize, max: LIMITS.maxSize, onResize: (width, height) => ctx.update(resize(data, width, height)) },
      palette: [
        { id: "*", label: t("mnMine"), icon: "mine" },
        { id: "start", label: t("mnStart"), icon: "flag" },
        { id: ".", label: t("sdErase"), icon: "erase" },
      ],
      board: boardLayers(data, ".".repeat(w * h), ctx.theme, true, unreachable(data)),
      label: t("mnEditorBoard"),
      onTap: (tool, x, y) => ctx.update(setCell(data, tool, x, y)),
      describe: (x, y) => {
        const i = y * w + x;
        const what = data.rows[y]![x] === "*" ? t("mnMine") : numbers[i] === 0 ? "" : tn("mnNear", numbers[i]!);
        return i === data.start ? `${t("mnStart")}, ${what}` : what;
      },
    })}
    <p class="form-actions">
      <button type="button" class="secondary" @click=${() => random(usualMines(w * h))}>${t("mnRandom")}</button>
      <button type="button" class="secondary" ?disabled=${mines === 0} @click=${() => random(mines)}>${t("mnAgain")}</button>
    </p>
  `;
}
