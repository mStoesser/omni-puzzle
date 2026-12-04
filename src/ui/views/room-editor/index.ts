// The escape room editor (M45, redesigned in M50 after docs/escape-editor-handoff/). The stage is always visible; there
// is exactly one selection and one properties panel for it; a structure tree instead of tabs; the check as a status in
// the head. Desktop: structure · stage · panel. Tablet and phone: see the styles (structure as a rail or drawer, the
// panel on the right or as a sheet from below).

import { html, nothing } from "lit-html";
import { t } from "../../../i18n/t.ts";
import { sheet } from "../../components/ui.ts";
import { publishDialog } from "../../components/publish-dialog.ts";
import { shareDialog } from "../../components/share-dialog.ts";
import { checkPanel } from "./check-panel.ts";
import { inspector } from "./inspector.ts";
import { outline } from "./outline.ts";
import { stage } from "./stage.ts";
import { topbar } from "./topbar.ts";
import type { PickablePuzzle, RoomEditorActions, RoomEditorModel } from "./types.ts";

export type { PickablePuzzle, PictureTab, RoomEditorActions, RoomEditorModel } from "./types.ts";

export function roomEditorView(model: RoomEditorModel, actions: RoomEditorActions) {
  const hasSelection = model.sel !== null;
  return html`<div class="ree ${model.outlineOpen ? "outline-open" : ""} ${model.panelOpen ? "panel-open" : ""} ${hasSelection ? "has-selection" : ""}">
    ${topbar(model, actions)}
    <div class="ree-body">
      <div class="ree-scrim" aria-hidden="true" @click=${() => actions.setOutlineOpen(false)}></div>
      ${outline(model, actions)}
      ${stage(model, actions)}
      ${inspector(model, actions)}
    </div>
    <p id="ree-live" class="visually-hidden" aria-live="polite"></p>
    ${model.checkOpen ? checkPanel(model, actions) : nothing}
    ${model.picker ? pickerSheet(model.picker, actions) : nothing}
    ${model.share ? shareDialog(model.share, actions.share, model.sharePublish) : nothing}
    ${model.publish ? publishDialog(model.publish, actions.publish) : nothing}
  </div>`;
}

function pickerSheet(items: readonly PickablePuzzle[], actions: RoomEditorActions) {
  return sheet(
    "room-picker-title",
    actions.closePicker,
    html`<h2 id="room-picker-title" class="sheet-title">${t("roomEdPickTitle")}</h2>
      <p class="hint">${t("roomEdPickHint")}</p>
      ${items.length === 0
        ? html`<p class="empty">${t("roomEdPickEmpty")}</p>`
        : html`<ul class="room-picker">
            ${items.map(
              (item) => html`<li>
                <button type="button" class="secondary block" @click=${() => actions.pickPuzzle(item.id)}>
                  <span>${item.title || t("untitled")}</span><span class="hint">${t(item.typeName)}</span>
                </button>
              </li>`,
            )}
          </ul>`}
      <div class="dialog-actions"><button type="button" class="secondary" @click=${actions.closePicker}>${t("close")}</button></div>`,
  );
}
