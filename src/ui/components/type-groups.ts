import { html } from "lit-html";
import { ref } from "lit-html/directives/ref.js";
import { PUZZLE_GROUPS } from "../../core/puzzle-groups.ts";
import type { PuzzleGroup } from "../../core/puzzle-groups.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { chip } from "./ui.ts";

export const GROUP_NAMES: Record<PuzzleGroup, MessageKey> = {
  move: "groupTypeMove",
  connect: "groupTypeConnect",
  logic: "groupTypeLogic",
  numbers: "groupTypeNumbers",
  words: "groupTypeWords",
  pictures: "groupTypePictures",
};

/** For a row of chips that scrolls sideways (phones): brings the pressed chip into view when the row appears. */
export function showPressedChip(row: Element | undefined) {
  if (!row) return;
  requestAnimationFrame(() => {
    const pressed = row.querySelector<HTMLElement>('[aria-pressed="true"]');
    // Not scrollIntoView: that could also scroll the page.
    if (pressed) row.scrollLeft = pressed.offsetLeft - (row.clientWidth - pressed.offsetWidth) / 2;
  });
}

/** One chip per group of puzzle types (M84), led by "all" (null). */
export function groupChips(active: PuzzleGroup | null, select: (group: PuzzleGroup | null) => void) {
  return html`<div class="chips" role="group" aria-label=${t("typeGroups")} ${ref(showPressedChip)}>
    ${chip(t("galleryChipAll"), active === null, () => select(null))}
    ${PUZZLE_GROUPS.map((group) => chip(t(GROUP_NAMES[group]), active === group, () => select(group)))}
  </div>`;
}
