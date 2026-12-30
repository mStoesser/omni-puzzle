import { html } from "lit-html";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import { gridEditor } from "../../ui/components/grid-editor.ts";
import type { PaletteItem } from "../../ui/components/grid-editor.ts";
import { applyTool, isTool, randomize, resize } from "./edit.ts";
import { LIMITS, findProblems, height, width } from "./logic.ts";
import type { FlowData } from "./logic.ts";
import { describeCell, editorLayers } from "./render.ts";

// A function, so labels follow the language chosen at runtime (module constants were translated on import).
const palette = (): readonly PaletteItem[] => [
  { id: "dot", label: t("flToolDot"), icon: "goal" },
  { id: "wall", label: t("flToolWall"), icon: "wall", paint: true },
  { id: "erase", label: t("flToolErase"), icon: "erase", paint: true },
];

export function problems(data: FlowData): string[] {
  return findProblems(data).map((p) => {
    if (p.code === "no-dots") return t("flProblemNoDots");
    return t(p.code === "single-dot" ? "flProblemSingleDot" : "flProblemTooManyDots", { color: p.color!.toUpperCase() });
  });
}

export function renderEditor(ctx: EditorContext<FlowData>) {
  const { data } = ctx;
  return html`
    <p class="hint">${t("flEditorHint")}</p>
    ${gridEditor({
      width: width(data),
      height: height(data),
      ring: false,
      size: {
        min: LIMITS.minSize,
        max: LIMITS.maxSize,
        onResize: (w, h) => ctx.update(resize(data, w, h)),
      },
      palette: palette(),
      board: editorLayers(data, ctx.theme),
      label: t("flEditorBoard"),
      onTap: (tool, x, y) => {
        if (isTool(tool)) ctx.update(applyTool(data, tool, x, y, true));
      },
      onPaint: (tool, cells, group) => {
        if (isTool(tool)) ctx.update(cells.reduce((d, c) => applyTool(d, tool, c.x, c.y), data), group);
      },
      describe: (x, y) => (data.rows[y]![x] === "." ? "" : describeCell(data, y * width(data) + x)),
    })}
    <p>
      <button type="button" class="secondary" @click=${() => ctx.update(randomize(data, Math.random))}>${t("flRandom")}</button>
    </p>
  `;
}
