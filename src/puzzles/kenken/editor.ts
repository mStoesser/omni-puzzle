import { html } from "lit-html";
import type { Op } from "../../core/digit-solver.ts";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { gridEditor } from "../../ui/components/grid-editor.ts";
import { complete, emptyBoard, joinCage, randomize, setOp, shuffleDigits, solutionOf, startCage } from "./edit.ts";
import { LIMITS, findProblems } from "./logic.ts";
import type { KenKenData, ProblemCode } from "./logic.ts";
import { boardLayers, clueText } from "./render.ts";
import { analyze } from "./solver.ts";

const PROBLEM_TEXT: Record<ProblemCode, MessageKey> = {
  "no-cage": "keProblemNoCage",
  unsolvable: "sdProblemUnsolvable",
  ambiguous: "keProblemAmbiguous",
  "too-hard": "keProblemTooHard",
};

export function problems(data: KenKenData): string[] {
  return findProblems(data).map((code) => t(PROBLEM_TEXT[code]));
}

/** Cells where another solution has a different digit. */
function differing(data: KenKenData, solution: string): Set<number> {
  const { status, solutions } = analyze(data);
  const other = status === "ambiguous" ? solutions.find((s) => s !== solution) : undefined;
  return new Set(other ? [...other].flatMap((c, i) => (c === solution[i] ? [] : [i])) : []);
}

/** The first cell of the stroke that draws a cage right now. */
let stroke: { group: number; cell: number } | null = null;

export function renderEditor(ctx: EditorContext<KenKenData>) {
  const { data } = ctx;
  const n = data.cages.length;
  const solution = solutionOf(data);
  const cells = data.cages.join("");
  const update = (next: KenKenData, group?: number) => {
    if (next !== data) ctx.update(next, group);
  };
  return html`
    <p class="hint">${t("keEditorHint")}</p>
    ${gridEditor({
      width: n,
      height: n,
      ring: false,
      margin: 4,
      settings: [{ label: t("sdSize"), value: n, min: LIMITS.minSize, max: LIMITS.maxSize, set: (v) => ctx.update(emptyBoard(v, Math.random)) }],
      palette: [
        { id: "cage", label: t("keDraw"), icon: "fill", paint: true },
        { id: "+", label: "+", big: true },
        { id: "-", label: "−", big: true },
        { id: "*", label: "×", big: true },
        { id: "/", label: "÷", big: true },
      ],
      board: boardLayers(data, ctx.theme, solution, differing(data, solution)),
      label: t("keEditorBoard"),
      // With the keyboard, a cell joins the cage before it: first to the left, then above.
      onTap: (tool, x, y) => {
        const cell = y * n + x;
        if (tool !== "cage") return update(setOp(data, cell, tool as Op));
        const alone = [...cells].filter((c) => c === cells[cell]).length === 1;
        const joined = [x > 0 ? cell - 1 : -1, y > 0 ? cell - n : -1].filter((c) => c >= 0).map((c) => joinCage(data, c, cell)).find((d) => d !== data);
        update(alone && joined ? joined : startCage(data, cell));
      },
      onPaint: (_tool, points, group) => {
        let next = data;
        for (const { x, y } of points) {
          const cell = y * n + x;
          if (stroke?.group !== group) {
            stroke = { group, cell };
            next = startCage(next, cell);
          } else next = joinCage(next, stroke.cell, cell);
        }
        update(next, group);
      },
      describe: (x, y) => `${solution[y * n + x]}, ${t("keCage", { clue: clueText(data.clues[[...new Set(cells)].indexOf(cells[y * n + x]!)]!), count: [...cells].filter((c) => c === cells[y * n + x]).length })}`,
    })}
    <p class="form-actions">
      <button type="button" class="secondary" ?disabled=${analyze(data).status === "unique"} @click=${() => update(complete(data))}>${t("keComplete")}</button>
      <button type="button" class="secondary" @click=${() => ctx.update(shuffleDigits(data, Math.random))}>${t("keOtherDigits")}</button>
      <button type="button" class="secondary" @click=${() => ctx.update(randomize(n, Math.random))}>${t("keRandom")}</button>
      <button type="button" class="secondary" @click=${() => ctx.update(emptyBoard(n, Math.random))}>${t("sdClear")}</button>
    </p>
  `;
}
