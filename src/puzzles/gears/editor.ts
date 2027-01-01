import { html } from "lit-html";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { gridEditor } from "../../ui/components/grid-editor.ts";
import type { PaletteItem } from "../../ui/components/grid-editor.ts";
import { applyTool, clear, isTool, randomize, resize, setStock } from "./edit.ts";
import { LIMITS, SIZES, findProblems, initState } from "./logic.ts";
import type { GearsData, ProblemCode } from "./logic.ts";
import { boardLayers, gearText, marginOf, sizeName } from "./render.ts";

const palette = (): readonly PaletteItem[] => [
  { id: "axle", label: t("grAxle"), icon: "goal" },
  { id: "drive", label: t("grDrive"), icon: "press" },
  { id: "goal", label: t("grGoal"), icon: "flag" },
  { id: "fixed", label: t("grFixed"), icon: "fixed" },
  { id: "size", label: t("grToolSize"), icon: "zoom" },
  { id: "erase", label: t("grToolErase"), icon: "erase" },
];

const PROBLEM_TEXT: Record<ProblemCode, MessageKey> = {
  "no-drive": "grProblemDrive",
  "no-goal": "grProblemGoal",
  "no-axle": "grProblemAxle",
  "no-stock": "grProblemStock",
  overlap: "grProblemOverlap",
  blocked: "grProblemBlocked",
  solved: "grProblemSolved",
  jammed: "grProblemJammed",
};

export const problems = (data: GearsData): string[] => findProblems(data).map((p) => t(PROBLEM_TEXT[p.code]));

export function renderEditor(ctx: EditorContext<GearsData>) {
  const { data } = ctx;
  const update = (next: GearsData | null) => {
    if (next && next !== data) ctx.update(next);
  };
  const marked = new Set(findProblems(data).flatMap((p) => p.at.map((c) => `${c.x},${c.y}`)));
  return html`
    <p class="hint">${t("grEditorHint")}</p>
    ${gridEditor({
      width: data.width,
      height: data.height,
      ring: false,
      margin: marginOf(data),
      size: { min: LIMITS.minSize, max: LIMITS.maxSize, onResize: (width, height) => update(resize(data, width, height)) },
      settings: SIZES.map((size) => ({ label: t("grStockOf", { size: sizeName(size) }), value: data.stock[size - 1]!, min: 0, max: LIMITS.maxStock, set: (count: number) => update(setStock(data, size, count)) })),
      palette: palette(),
      board: boardLayers(data, initState(data), { theme: ctx.theme, grid: true, problems: marked }),
      label: t("grEditorBoard"),
      onTap: (tool, x, y) => {
        if (isTool(tool)) update(applyTool(data, tool, { x, y }));
      },
      describe: (x, y) => {
        const gear = data.gears.find((g) => g.x === x && g.y === y);
        return gear ? gearText(gear) : data.axles.some((p) => p.x === x && p.y === y) ? t("grAxle") : "";
      },
    })}
    <p class="form-actions">
      <button type="button" class="secondary" @click=${() => update(randomize(data.width, data.height, Math.random))}>${t("grRandom")}</button>
      <button type="button" class="secondary" @click=${() => update(clear(data))}>${t("sdClear")}</button>
    </p>
    <p class="hint">${t("grMeshHint")}</p>
  `;
}
