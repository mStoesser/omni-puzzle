// Escape room editor (M50): the check panel (spec section 7). A popover on the desktop, a full-height sheet on phones:
// four stages, what must be fixed, quiet hints, "Zeigen" for each, test play and (when verified) share.

import { html, nothing } from "lit-html";
import { t, tn } from "../../../i18n/t.ts";
import type { MessageKey } from "../../../i18n/t.ts";
import type { Issue } from "../../../rooms/issues.ts";
import type { EscapeRoomData } from "../../../rooms/logic.ts";
import { icon } from "../../icons.ts";
import { sheet } from "../../components/ui.ts";
import { objectName, sceneName, spotName } from "./names.ts";
import type { RoomEditorActions, RoomEditorModel } from "./types.ts";

const camel = (code: string) => code.replace(/(^|-)([a-z])/g, (_, __, c: string) => c.toUpperCase());

/** Title and second line of an issue in plain words. */
export function issueText(data: EscapeRoomData, issue: Issue): { title: string; sub: string } {
  const target = issue.target;
  let name = "";
  let scene = "";
  if (target?.kind === "spot") {
    name = spotName(data, target.scene, target.spot);
    scene = sceneName(data, target.scene);
  } else if (target) {
    name = objectName(data, target.kind, target.id);
  }
  const key = camel(issue.code);
  const title = t(`roomIssue${key}` as MessageKey, { name, scene });
  let sub = t(`roomIssue${key}Sub` as MessageKey, { name, scene });
  if (issue.cause) {
    const c = issue.cause;
    sub = t("roomIssueCause", { spot: spotName(data, c.spot.scene, c.spot.spot), flag: objectName(data, "flag", c.flag) });
    if (c.scene) sub += ` ${t("roomIssueCauseScene", { scene: sceneName(data, c.scene) })}`;
  }
  return { title, sub };
}

/** "Zeigen": select the object, bring its scene onto the stage, let a tap area blink. */
export function showIssue(actions: RoomEditorActions, issue: Issue) {
  const target = issue.target;
  if (!target) return;
  actions.setCheckOpen(false);
  switch (target.kind) {
    case "scene":
      actions.showScene(target.id);
      return;
    case "spot":
      actions.setMode("areas");
      actions.select({ kind: "spot", scene: target.scene, spot: target.spot });
      actions.flash(`spot:${target.scene}/${target.spot}`);
      return;
    case "flag":
      actions.select({ kind: "flags", flag: target.id });
      return;
    case "thing":
      actions.select({ kind: "things", thing: target.id });
      return;
    case "view":
      actions.select({ kind: "view", id: target.id, item: null });
      return;
    default:
      actions.select({ kind: target.kind, id: target.id });
  }
}

const STAGES: readonly MessageKey[] = ["roomEdStageComplete", "roomEdStageWinnable", "roomEdStageWon", "roomEdStageShare"];

export function checkPanel(model: RoomEditorModel, actions: RoomEditorActions) {
  const { data } = model.doc;
  const errors = model.issues.filter((i) => i.level === "error");
  const hints = model.issues.filter((i) => i.level === "hint");
  const tone = model.status === "problems" ? "warn" : model.status === "playable" ? "brand" : "ok";
  const steps = model.check?.status === "winnable" ? model.check.steps : null;
  const row = (issue: Issue) => {
    const text = issueText(data, issue);
    return html`<li class="ree-issue ${issue.level}">
      ${issue.level === "error" ? html`<span class="ree-issue-mark" aria-hidden="true">!</span>` : html`<span class="ree-issue-info" aria-hidden="true">${icon("info", 16)}</span>`}
      <div class="ree-issue-text">
        <p class="ree-issue-title">${text.title}</p>
        ${text.sub ? html`<p class="ree-issue-sub">${text.sub}</p>` : nothing}
      </div>
      ${issue.target ? html`<button type="button" class="ree-small-button ${issue.level === "hint" ? "quiet" : ""}" aria-label=${t("roomEdShowNamed", { name: text.title })} @click=${() => showIssue(actions, issue)}>${t("roomEdShow")}</button>` : nothing}
    </li>`;
  };
  return sheet(
    "ree-check-title",
    () => actions.setCheckOpen(false),
    html`<div class="ree-check">
      <div class="ree-check-head">
        <h2 id="ree-check-title">${t("editorCheck")}</h2>
        <button type="button" class="ree-icon quiet" aria-label=${t("close")} @click=${() => actions.setCheckOpen(false)}>${icon("close", 18)}</button>
      </div>
      <ol class="ree-stages ${tone}" aria-label=${t("roomEdStages")}>
        ${STAGES.map(
          (label, i) => html`<li class=${i + 1 < model.stage ? "done" : i + 1 === model.stage ? "current" : ""} aria-current=${i + 1 === model.stage ? "step" : nothing}>
            <span class="ree-stage-bar" aria-hidden="true"></span><span>${i + 1} ${t(label)}</span>
          </li>`,
        )}
      </ol>
      ${steps !== null ? html`<p class="ree-hint">${tn("roomCheckWinnableSteps", steps)}</p>` : nothing}
      ${errors.length > 0
        ? html`<h3 class="ree-check-sub">${t("roomEdMustFix", { n: errors.length })}</h3>
            <ul class="ree-issues">${errors.map(row)}</ul>`
        : nothing}
      ${hints.length > 0
        ? html`<h3 class="ree-check-sub">${t("roomEdHints", { n: hints.length })}</h3>
            <ul class="ree-issues quiet">${hints.map(row)}</ul>`
        : nothing}
      ${errors.length === 0 && hints.length === 0 ? html`<p class="ree-hint">${t("roomEdAllGood")}</p>` : nothing}
      <div class="ree-check-foot">
        <button type="button" class="block ${model.status === "playable" ? "" : "secondary"}" ?disabled=${model.problems.length > 0} @click=${() => actions.testPlay(null)}>
          ${icon("play", 16)}${t(errors.length > 0 ? "roomEdTestAnyway" : "testPlay")}
        </button>
        ${model.verified ? html`<button type="button" class="block" @click=${actions.openShare}>${icon("share", 16)}${t("roomEdShare")}</button>` : nothing}
        <p class="ree-hint">${model.problems.length > 0 ? t("roomEdTestNeedsComplete") : t("roomEdShareRule")}</p>
      </div>
    </div>`,
    "ree-check-dialog",
  );
}
