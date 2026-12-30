import { html } from "lit-html";
import { canRedo, canUndo, currentState, moveCount } from "../../core/session.ts";
import type { Solution, SolutionStep } from "../../core/solution.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { ImageSource } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import { icon } from "../icons.ts";
import type { IconName } from "../icons.ts";
import { iconButton, sheet } from "./ui.ts";

export type SolutionActions = { step(step: SolutionStep): void; toggle(): void; close(): void };

/** M52: the solver's solution on the board, played automatically or step by step. The board takes no input (inert). */
export function solutionDialog(solution: Solution, view: { theme?: PuzzleTheme; images: ImageSource }, actions: SolutionActions) {
  const { session, playing } = solution;
  const atEnd = !canRedo(session);
  const text = atEnd ? t("solutionDone") : t("solutionStep", { index: moveCount(session), total: session.moves.length });
  return sheet(
    "solution-title",
    actions.close,
    html`<div class="sheet-head">
        <h2 id="solution-title" class="sheet-title">${t("solutionTitle")}</h2>
        ${iconButton({ label: t("close"), icon: "close", onClick: actions.close })}
      </div>
      <div class="board solution-board" inert>
        ${session.type.renderPlay({ data: session.data, state: currentState(session), dispatch: () => {}, images: view.images, theme: view.theme })}
      </div>
      <p class="solution-step" aria-live=${playing ? "off" : "polite"}>${text}</p>
      <div class="play-controls solution-controls" role="group" aria-label=${t("solutionTitle")}>
        ${control("restart", t("solutionFirst"), () => actions.step("first"), !canUndo(session))}
        ${control("chevronLeft", t("solutionBack"), () => actions.step("back"), !canUndo(session))}
        ${control(playing ? "pause" : "play", t(playing ? "solutionPause" : "solutionPlay"), actions.toggle, false)}
        ${control("chevronRight", t("solutionForward"), () => actions.step("forward"), atEnd)}
      </div>`,
    "solution-sheet",
  );
}

function control(name: IconName, text: string, onClick: () => void, disabled: boolean) {
  return html`<button type="button" class="play-control" ?disabled=${disabled} @click=${onClick}>${icon(name, 22)}<span>${text}</span></button>`;
}
