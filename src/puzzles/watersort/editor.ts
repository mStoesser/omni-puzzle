import { html } from "lit-html";
import type { EditorContext } from "../../core/types.ts";
import { t, tn } from "../../i18n/t.ts";
import { gridEditor } from "../../ui/components/grid-editor.ts";
import type { PaletteItem } from "../../ui/components/grid-editor.ts";
import { applyTool, randomize, setGlasses, setSize } from "./edit.ts";
import { COLOR_IDS, LIMITS, findProblems, portions } from "./logic.ts";
import type { WaterData } from "./logic.ts";
import { editorLayers } from "./render.ts";
import { WATER_COLORS } from "./rules.ts";

/** The colors with the number of portions so far; the letters are those on the board. */
function palette(data: WaterData): readonly PaletteItem[] {
  const count = portions(data.glasses);
  return [
    ...[...COLOR_IDS].map((color) => ({ id: color, label: `${color.toUpperCase()} · ${count.get(color) ?? 0}`, swatch: WATER_COLORS[color]!.dark })),
    { id: "erase", label: t("wsToolErase"), icon: "erase" as const },
  ];
}

export function problems(data: WaterData): string[] {
  return findProblems(data).map((p) => {
    if (p.code === "no-water") return t("wsProblemNoWater");
    if (p.code === "already-solved") return t("wsProblemAlreadySolved");
    if (p.code === "no-space") return t("wsProblemNoSpace");
    return tn("wsProblemColorCount", p.missing!, { color: p.color!.toUpperCase() });
  });
}

export function renderEditor(ctx: EditorContext<WaterData>) {
  const { data } = ctx;
  return html`
    <p class="hint">${t("wsEditorHint")}</p>
    ${gridEditor({
      width: data.glasses.length,
      height: data.size,
      ring: false,
      settings: [
        { label: t("wsGlasses"), value: data.glasses.length, min: LIMITS.minGlasses, max: LIMITS.maxGlasses, set: (n) => ctx.update(setGlasses(data, n)) },
        { label: t("wsSize"), value: data.size, min: LIMITS.minSize, max: LIMITS.maxSize, set: (n) => ctx.update(setSize(data, n)) },
      ],
      palette: palette(data),
      board: editorLayers(data, ctx.theme),
      label: t("wsEditorBoard"),
      onTap: (tool, x, y) => ctx.update(applyTool(data, tool, x, data.size - 1 - y)),
      describe: (x, y) => data.glasses[x]?.[data.size - 1 - y]?.toUpperCase() ?? "",
    })}
    <p>
      <button type="button" class="secondary" @click=${() => ctx.update(randomize(data, Math.random))}>${t("wsRandom")}</button>
    </p>
  `;
}
