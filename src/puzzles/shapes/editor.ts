import { html } from "lit-html";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { gridEditor } from "../../ui/components/grid-editor.ts";
import { addCell, clear, cutOf, eraseCell, joinPiece, randomCut, resize, setFlip, startPiece } from "./edit.ts";
import { LIMITS, findProblems } from "./logic.ts";
import type { ProblemCode, ShapesData } from "./logic.ts";
import { cutLayers } from "./render.ts";

const PROBLEM_TEXT: Record<ProblemCode, MessageKey> = {
  "too-small": "shProblemSmall",
  "too-large": "shProblemLarge",
  loose: "shProblemLoose",
  "too-few": "shProblemFew",
  "too-many": "shProblemMany",
};

export function problems(data: ShapesData): string[] {
  return findProblems(data).map((code) => t(PROBLEM_TEXT[code], { cells: LIMITS.maxCells, pieces: LIMITS.maxPieces }));
}

/** The first cell of the stroke that draws a piece right now. */
let stroke: { group: number; cell: number } | null = null;

export function renderEditor(ctx: EditorContext<ShapesData>) {
  const { data } = ctx;
  const cut = cutOf(data);
  const cells = cut.join("");
  const width = cut[0]!.length;
  const update = (next: ShapesData, group?: number) => {
    if (next !== data) ctx.update(next, group);
  };
  return html`
    <p class="hint">${t("shEditorHint", { max: LIMITS.maxPiece })}</p>
    ${gridEditor({
      width,
      height: cut.length,
      ring: false,
      margin: 8,
      size: { min: 1, max: LIMITS.maxSize, onResize: (w, h) => update(resize(data, w, h)) },
      palette: [
        { id: "figure", label: t("shToolFigure"), icon: "fill", paint: true },
        { id: "piece", label: t("shToolPiece"), icon: "block3", paint: true },
        { id: "erase", label: t("shToolErase"), icon: "erase", paint: true },
      ],
      board: cutLayers(cut, ctx.theme),
      label: t("shEditorBoard"),
      // With the keyboard, a single cell joins the piece before it: first to the left, then above.
      onTap: (tool, x, y) => {
        const cell = y * width + x;
        if (tool === "figure") return update(addCell(data, cell));
        if (tool === "erase") return update(eraseCell(data, cell));
        const letter = cells[cell]!;
        const alone = letter !== "." && letter !== "#" && [...cells].filter((c) => c === letter).length === 1;
        const joined = [x > 0 ? cell - 1 : -1, y > 0 ? cell - width : -1].filter((c) => c >= 0).map((c) => joinPiece(data, c, cell)).find((d) => d !== data);
        update(alone && joined ? joined : startPiece(data, cell));
      },
      onPaint: (tool, points, group) => {
        let next = data;
        for (const { x, y } of points) {
          const cell = y * width + x;
          if (tool === "figure") next = addCell(next, cell);
          else if (tool === "erase") next = eraseCell(next, cell);
          else if (stroke?.group !== group) {
            stroke = { group, cell };
            next = startPiece(next, cell);
          } else next = joinPiece(next, stroke.cell, cell);
        }
        update(next, group);
      },
      describe: (x, y) => {
        const c = cells[y * width + x]!;
        if (c === ".") return "";
        return c === "#" ? t("shLoose") : t("shPieceCell", { number: [...new Set(cells.replaceAll(/[.#]/g, ""))].indexOf(c) + 1, size: [...cells].filter((d) => d === c).length });
      },
    })}
    <p class="form-actions">
      <button type="button" class="secondary" ?disabled=${!/[^.]/.test(cells)} @click=${() => update(randomCut(data, Math.random))}>${t("shCutAll")}</button>
      <button type="button" class="secondary" ?disabled=${!cells.includes("#")} @click=${() => update(randomCut(data, Math.random, true))}>${t("shCutRest")}</button>
      <button type="button" class="secondary" ?disabled=${!/[^.]/.test(cells)} @click=${() => update(clear(data))}>${t("sdClear")}</button>
    </p>
    <div class="form-choice"><label><input type="checkbox" .checked=${data.flip} @change=${(e: Event) => update(setFlip(data, (e.currentTarget as HTMLInputElement).checked))} />${t("shAllowFlip")}</label></div>
  `;
}
