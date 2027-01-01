import { html, nothing } from "lit-html";
import { canUndo, currentState } from "../../core/session.ts";
import type { TutorialRun } from "../../core/tutorial.ts";
import type { ImageSource } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import { guarded, markPress } from "../components/press-guard.ts";
import { iconButton, typeVars } from "../components/ui.ts";
import { icon } from "../icons.ts";
import type { IconName } from "../icons.ts";

export type TutorialActions = {
  dispatch(move: unknown): void;
  show(): void;
  undo(): void;
  restart(): void;
  close(): void;
};

/** A type's tutorial (M85), laid out like the play view it stands in for: what to do, the tiny board, the controls. */
export function tutorialView(run: TutorialRun, images: ImageSource, actions: TutorialActions) {
  const { session, step, tutorial } = run;
  const { type } = session;
  const { steps } = tutorial;
  const undo = type.controls?.undo !== false;
  return html`
    <header class="play-head">
      ${iconButton({ label: t("tutorialSkip"), icon: "close", onClick: actions.close })}
      <div class="play-title typed" style=${typeVars(type)}>
        <span class="play-kicker">${t(type.name)}</span>
        <h1>${t("tutorialTitle")}</h1>
      </div>
      <span class="play-head-spacer"></span>
    </header>
    <div class="tutorial">
      <p class="tutorial-goal">${t(type.description)}</p>
      <div class="box tutorial-step" role="status">
        ${session.solved
          ? html`<p class="tutorial-done">${icon("check", 20)}${t("tutorialDone")}</p>`
          : html`<p class="label">${t("tutorialStep", { step: step + 1, total: steps.length })}</p>
              <p>${t(steps[step]!.text)}</p>`}
      </div>
      <div class="board">${type.renderPlay({ data: session.data, state: currentState(session), dispatch: actions.dispatch, images })}</div>
      ${session.solved
        ? html`<button class="large block" @pointerdown=${markPress} @click=${guarded(actions.close)}>${t("tutorialStart")}${icon("chevronRight", 18)}</button>`
        : html`<nav class="play-controls ${undo ? "with-hint" : ""}" aria-label=${t("playControls")}>
            ${undo ? control("undo", t("undo"), actions.undo, !canUndo(session)) : nothing}
            ${control("restart", t("restart"), actions.restart, session.history.length === 1)}
            ${control("bulb", t("tutorialShow"), actions.show)} ${control("chevronRight", t("tutorialSkip"), actions.close)}
          </nav>`}
    </div>
  `;
}

function control(name: IconName, text: string, onClick: () => void, disabled = false) {
  return html`<button class="play-control" ?disabled=${disabled} @click=${onClick}>${icon(name, 22)}<span>${text}</span></button>`;
}
