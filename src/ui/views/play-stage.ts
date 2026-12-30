import { html, nothing } from "lit-html";
import { canRedo, canUndo, currentState } from "../../core/session.ts";
import { t } from "../../i18n/t.ts";
import { icon } from "../icons.ts";
import type { IconName } from "../icons.ts";
import { buttonShortcut } from "../keyboard.ts";
import type { PlayViewActions, PlayViewModel } from "./play.ts";
import { canHint } from "./play.ts";

/** What the stage needs from the play actions: moves and the history controls. */
export type StageActions = Pick<PlayViewActions, "dispatch" | "undo" | "redo" | "restart"> & Partial<Pick<PlayViewActions, "hint">>;

/**
 * The stage (M40): the playable puzzle without anything around it – the chain story, the board and, unless a hull
 * brings its own, the control bar (undo, redo, restart). Hulls (the standard view, later full screen and escape mode)
 * put it into their layout and decide what else to show and what happens when the puzzle is solved.
 */
export function playStage(model: PlayViewModel, actions: StageActions, options: { controls?: boolean } = {}) {
  const { session } = model;
  const { type } = session;
  const showUndo = type.controls?.undo !== false;
  const hint = actions.hint && canHint(model) ? actions.hint : null;
  return html`<div class="play-stage">
    <div class="play-main">
      ${model.chain?.story ? html`<p class="box chain-story play-story">${model.chain.story}</p>` : nothing}
      <div class="board">
        ${type.renderPlay({ data: session.data, state: currentState(session), dispatch: actions.dispatch, images: model.images, theme: model.theme })}
      </div>
      ${hint ? html`<p class="play-hint-line" role="status">${hintLine(model)}</p>` : nothing}
    </div>
    ${options.controls === false
      ? nothing
      : html`<nav class="play-controls ${showUndo ? "" : "single"} ${hint ? "with-hint" : ""}" aria-label=${t("playControls")}>
          ${showUndo
            ? html`
                ${control("undo", t("undo"), actions.undo, !canUndo(session), "undo")}
                ${control("redo", t("redo"), actions.redo, !canRedo(session), "redo")}
              `
            : nothing}
          ${hint ? control("bulb", t("hint"), hint, hintButtonState(model), "hint") : nothing}
          ${control("restart", t("restart"), actions.restart, session.history.length === 1, "restart")}
        </nav>`}
  </div>`;
}

/** Disabled while the solver searches and once solved. */
export function hintButtonState(model: PlayViewModel): boolean {
  return model.session.solved || model.hint?.busy === true;
}

/** Why there was no hint, or that this attempt no longer counts for the leaderboard. */
function hintLine(model: PlayViewModel) {
  if (model.hint?.busy) return t("hintBusy");
  if (model.hint?.message) return t(model.hint.message);
  return model.hinted && model.published?.leaderboard ? t("hintNotRanked") : nothing;
}

function control(name: IconName, text: string, onClick: () => void, disabled: boolean, shortcut: "undo" | "redo" | "restart" | "hint") {
  const keys = buttonShortcut(shortcut);
  return html`<button class="play-control" title="${text} (${keys.hint})" aria-keyshortcuts=${keys.aria} ?disabled=${disabled} @click=${onClick}>
    ${icon(name, 22)}<span>${text}</span>
  </button>`;
}
