import { html } from "lit-html";
import type { Dir } from "../../core/grid.ts";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { gridEditor } from "../../ui/components/grid-editor.ts";
import type { PaletteItem } from "../../ui/components/grid-editor.ts";
import { applyTool, isTool, resize, setSlots } from "./edit.ts";
import { LIMITS, cellOf, findProblems } from "./logic.ts";
import type { ProblemCode, RobotData } from "./logic.ts";
import { boardLayers } from "./render.ts";

const palette = (): readonly PaletteItem[] => [
  { id: "wall", label: t("rbToolWall"), icon: "wall", paint: true },
  { id: "goal", label: t("rbToolGoal"), icon: "goal" },
  { id: "start", label: t("rbToolStart"), icon: "player" },
  { id: "erase", label: t("rbToolErase"), icon: "erase", paint: true },
];

const PROBLEM_TEXT: Record<ProblemCode, MessageKey> = { "no-start": "rbProblemStart", "no-goal": "rbProblemGoal", "too-many-goals": "rbProblemGoals" };

export const DIR_TEXT: Record<Dir, MessageKey> = { N: "rbNorth", E: "rbEast", S: "rbSouth", W: "rbWest" };

export function problems(data: RobotData): string[] {
  return findProblems(data).map((code) => t(PROBLEM_TEXT[code], { max: LIMITS.maxGoals }));
}

export function renderEditor(ctx: EditorContext<RobotData>) {
  const { data } = ctx;
  const slots = (part: 0 | 1 | 2, label: MessageKey) => ({
    label: t(label),
    value: data.slots[part],
    min: part === 0 ? LIMITS.minMain : 0,
    max: part === 0 ? LIMITS.maxMain : LIMITS.maxFunction,
    set: (value: number) => ctx.update(setSlots(data, part, value)),
  });
  return html`
    <p class="hint">${t("rbEditorHint")}</p>
    ${gridEditor({
      width: data.width,
      height: data.height,
      ring: false,
      size: { min: LIMITS.minSize, max: LIMITS.maxSize, onResize: (width, height) => ctx.update(resize(data, width, height)) },
      settings: [slots(0, "rbSlotsMain"), slots(1, "rbSlotsP1"), slots(2, "rbSlotsP2")],
      palette: palette(),
      board: boardLayers(data, {}, ctx.theme),
      label: t("rbEditorBoard"),
      onTap: (tool, x, y) => {
        if (isTool(tool)) ctx.update(applyTool(data, tool, x, y));
      },
      onPaint: (tool, cells, group) => {
        if (isTool(tool)) ctx.update(cells.reduce((d, c) => applyTool(d, tool, c.x, c.y), data), group);
      },
      describe: (x, y) => {
        const cell = cellOf(data, { x, y });
        if (data.start?.x === x && data.start.y === y) return t("rbStartAt", { dir: t(DIR_TEXT[data.start.dir]) });
        return cell === "#" ? t("rbToolWall") : cell === "G" ? t("rbToolGoal") : "";
      },
    })}
    <p class="hint">${t("rbSlotsHint")}</p>
  `;
}
