// Escape room editor (M50): the head (spec 4.1). Close, type label and title, undo/redo, build | test play, the status
// button of the check and share. On phones: close, title, undo, compact status and a play button.

import { html, nothing } from "lit-html";
import { t, tn } from "../../../i18n/t.ts";
import { ROOM_LIMITS } from "../../../rooms/logic.ts";
import { icon } from "../../icons.ts";
import { isMac } from "../../keyboard.ts";
import type { RoomEditorActions, RoomEditorModel } from "./types.ts";

export function topbar(model: RoomEditorModel, actions: RoomEditorActions) {
  const { doc, status } = model;
  const errors = model.issues.filter((i) => i.level === "error").length;
  const canTest = model.problems.length === 0;
  const mod = isMac() ? "⌘" : t("keyCtrl");
  const statusLabel = status === "problems" ? tn("roomEdStatusProblems", errors) : status === "playable" ? t("roomEdStatusPlayable") : t("roomEdStatusVerified");
  const statusMark = status === "problems" ? "!" : status === "playable" ? "▶" : "✓";
  return html`<header class="ree-top">
    <a class="ree-icon ree-close" href="#/library" aria-label=${t("editorClose")} title=${t("editorClose")}>${icon("close", 20)}</a>
    <div class="ree-title">
      <p class="ree-kicker"><span class="ree-type">${t("roomEdKicker")}</span><span class="ree-saved"> · ${t("editorAutosaved")}</span></p>
      <label class="ree-title-input">
        <span class="visually-hidden">${t("editorTitleLabel")}</span>
        <input type="text" maxlength=${ROOM_LIMITS.title} .value=${doc.meta.title} @input=${(e: Event) => actions.setMeta({ title: (e.target as HTMLInputElement).value }, "meta:title")} />
        ${icon("pencil", 14)}
      </label>
    </div>
    <div class="ree-history">
      <button type="button" class="ree-icon quiet" aria-label=${t("undo")} title="${t("undo")} (${mod}+Z)" aria-keyshortcuts=${isMac() ? "Meta+Z" : "Control+Z"} ?disabled=${!model.canUndo} @click=${actions.undo}>
        ${icon("undo", 18)}
      </button>
      <button type="button" class="ree-icon quiet ree-redo" aria-label=${t("redo")} title="${t("redo")} (${mod}+⇧+Z)" aria-keyshortcuts=${isMac() ? "Meta+Shift+Z" : "Control+Shift+Z"} ?disabled=${!model.canRedo} @click=${actions.redo}>
        ${icon("redo", 18)}
      </button>
    </div>
    <div class="ree-mode ${status === "playable" ? "primary-test" : ""}" role="radiogroup" aria-label=${t("editorMode")}>
      <button type="button" role="radio" aria-checked="true" tabindex="0">${icon("pencil", 15)}${t("editorBuild")}</button>
      <button type="button" role="radio" aria-checked="false" tabindex="-1" aria-keyshortcuts="P" ?disabled=${!canTest} @click=${() => actions.testPlay(null)}>${icon("play", 13)}${t("testPlay")}</button>
    </div>
    <button
      type="button"
      class="ree-status ${status}"
      aria-haspopup="dialog"
      aria-expanded=${model.checkOpen ? "true" : "false"}
      @click=${() => actions.setCheckOpen(!model.checkOpen)}
    >
      <span class="ree-status-dot" aria-hidden="true">${statusMark}</span>
      <span class="ree-status-label" aria-live="polite">${statusLabel}</span>
      <span class="ree-status-short" aria-hidden="true">${status === "problems" ? errors : ""}</span>
      ${icon("chevronDown", 14)}
    </button>
    <button type="button" class="ree-play-compact ree-icon" aria-label=${t("testPlay")} ?disabled=${!canTest} @click=${() => actions.testPlay(null)}>${icon("play", 16)}</button>
    <button type="button" class="ree-share ${model.verified ? "ready" : ""}" ?disabled=${!model.verified} title=${model.verified ? nothing : t("roomEdShareLocked")} @click=${actions.openShare}>
      ${icon("share", 16)}${t("roomEdShare")}
    </button>
  </header>`;
}
