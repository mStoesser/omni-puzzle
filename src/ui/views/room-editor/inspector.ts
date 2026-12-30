// Escape room editor (M50): the properties panel shows exactly the selection (spec 4.4); nothing selected = the scene.
// Tablet: it can be hidden. Phone: a sheet from below; for a tap area first a short form ("Wenn angetippt …",
// "Sichtbar …"), each row opens the whole panel there; with nothing selected a bar with "+ Fläche" and "Raum".

import { html, nothing } from "lit-html";
import { t } from "../../../i18n/t.ts";
import type { Spot } from "../../../rooms/logic.ts";
import { icon } from "../../icons.ts";
import { chainSentence } from "./effect-chain.ts";
import { flagsPanel, lockPanel, puzzlePanel, storyPanel, viewPanel } from "./inspector-objects.ts";
import { areaPanel, picturePanel, scenePanel } from "./inspector-scene.ts";
import { thingsPanel } from "./things.ts";
import { EFFECT_LOOK, named, objectName } from "./names.ts";
import * as ops from "./ops.ts";
import type { RoomEditorActions, RoomEditorModel } from "./types.ts";

function content(model: RoomEditorModel, actions: RoomEditorActions) {
  const { data } = model.doc;
  const sel = model.sel;
  const scene = model.scene;
  switch (sel?.kind) {
    case "spot": {
      const spot = scene.spots.find((s) => s.id === sel.spot);
      return spot ? areaPanel(model, actions, scene, spot) : scenePanel(model, actions, scene);
    }
    case "picture":
      return picturePanel(model, actions, scene);
    case "lock": {
      const lock = data.locks.find((l) => l.id === sel.id);
      return lock ? lockPanel(model, actions, lock) : scenePanel(model, actions, scene);
    }
    case "view": {
      const view = data.views.find((v) => v.id === sel.id);
      return view ? viewPanel(model, actions, view) : scenePanel(model, actions, scene);
    }
    case "puzzle": {
      const puzzle = data.puzzles.find((p) => p.id === sel.id);
      return puzzle ? puzzlePanel(model, actions, puzzle) : scenePanel(model, actions, scene);
    }
    case "flags":
      return flagsPanel(model, actions, sel.flag);
    case "things":
      return thingsPanel(model, actions, sel.thing);
    case "story":
      return storyPanel(model, actions);
    default:
      return scenePanel(model, actions, scene);
  }
}

/** Phone: opens the whole panel and scrolls to a card. */
function openAt(actions: RoomEditorActions, id: string) {
  actions.setPanelOpen(true);
  requestAnimationFrame(() => {
    const target = document.getElementById(id);
    target?.scrollIntoView({ block: "start" });
    target?.querySelector<HTMLElement>("button, input")?.focus({ preventScroll: true });
  });
}

/** Phone: the short form of a tap area in the sheet. */
function spotSummary(model: RoomEditorModel, actions: RoomEditorActions, spot: Spot) {
  const { data } = model.doc;
  const first = spot.action[0];
  const look = first ? EFFECT_LOOK[first.do] : null;
  const action = chainSentence(data, spot.action) ?? t("roomEdNoActionYet");
  const visible =
    spot.when.length === 0
      ? t("roomEdAlwaysShort")
      : spot.when.map((c) => t(c.on ? "roomEdWhileOn" : "roomEdWhileOff", { name: objectName(data, "flag", c.flag) })).join(" · ");
  return html`<div class="ree-summary">
    <div class="ree-panel-head">
      <div class="ree-panel-heading">
        <p class="ree-crumb">${t("roomEdKindSpot")}</p>
        <h2 class="ree-panel-title">${named(spot.label)}</h2>
      </div>
      <button type="button" class="ree-icon" aria-label=${t("roomEdMore")} @click=${() => openAt(actions, "ree-name")}>${icon("more", 18)}</button>
      <button type="button" class="ree-icon solid" aria-label=${t("roomEdDeselect")} @click=${() => actions.select(null)}>${icon("check", 18)}</button>
    </div>
    <button type="button" class="ree-summary-row" @click=${() => openAt(actions, `ree-action-${spot.id}-title`)}>
      <span class="ree-fx-tile ${look ? `fx-${look.tone}` : ""}" aria-hidden="true">${icon(look?.icon ?? "plus", 18)}</span>
      <span class="ree-summary-text"><span class="ree-muted">${t("roomEdWhenTapped")}</span><span class="${first ? "" : "warn"}">${action}</span></span>
      ${icon("chevronRight", 16)}
    </button>
    <button type="button" class="ree-summary-row" @click=${() => openAt(actions, "ree-vis-title")}>
      <span class="ree-fx-tile fx-switch" aria-hidden="true">${icon("eye", 18)}</span>
      <span class="ree-summary-text"><span class="ree-muted">${t("roomEdVisible")}</span><span>${visible}</span></span>
      ${icon("chevronRight", 16)}
    </button>
    <p class="ree-hint center">${t("roomEdPullUp")}</p>
  </div>`;
}

export function inspector(model: RoomEditorModel, actions: RoomEditorActions) {
  const sel = model.sel;
  const spot = sel?.kind === "spot" ? model.scene.spots.find((s) => s.id === sel.spot) : undefined;
  // Phone: which form the sheet has.
  const sheet = sel === null && !model.panelOpen ? "empty" : spot && !model.panelOpen ? "short" : "full";
  return html`<aside class="ree-panel sheet-${sheet} ${sel?.kind === "picture" ? "sel-picture" : ""}" aria-labelledby="ree-panel-title">
    <div class="ree-sheet-bar">
      <button
        type="button"
        class="ree-sheet-handle"
        aria-label=${t(model.panelOpen ? "roomEdCollapsePanel" : "roomEdExpandPanel")}
        aria-expanded=${model.panelOpen ? "true" : "false"}
        @click=${() => actions.setPanelOpen(!model.panelOpen)}
        @pointerdown=${(e: PointerEvent) => swipeStart(e, model, actions)}
      ></button>
      <button type="button" class="ree-icon solid ree-sheet-done" aria-label=${t(sel === null ? "close" : "roomEdDeselect")} @click=${() => (sel === null ? actions.setPanelOpen(false) : actions.select(null))}>
        ${icon("check", 18)}
      </button>
    </div>
    <button type="button" class="ree-icon ree-hide-panel" aria-label=${t("roomEdHidePanel")} title=${t("roomEdHidePanel")} @click=${() => actions.setPanelHidden(true)}>${icon("close", 18)}</button>
    ${sheet === "empty"
      ? html`<div class="ree-empty-bar">
          <button type="button" class="ree-empty-add" @click=${() => ops.addSpotInMiddle(model, actions)}>${icon("plus", 18)}${t("roomEdAddSpot")}</button>
          <button type="button" class="ree-empty-room secondary" @click=${() => actions.setPanelOpen(true)}>${t("roomEdKindScene")}</button>
        </div>`
      : nothing}
    ${sheet === "short" && spot ? spotSummary(model, actions, spot) : nothing}
    <div class="ree-panel-content">${content(model, actions)}</div>
  </aside>`;
}

/** Phone: dragging the handle up opens the whole panel, down closes it again. */
function swipeStart(e: PointerEvent, model: RoomEditorModel, actions: RoomEditorActions) {
  const startY = e.clientY;
  const target = e.currentTarget as HTMLElement;
  target.setPointerCapture(e.pointerId);
  const up = (ev: PointerEvent) => {
    target.removeEventListener("pointerup", up);
    const dy = ev.clientY - startY;
    if (dy < -30 && !model.panelOpen) actions.setPanelOpen(true);
    else if (dy > 30) {
      if (model.panelOpen) actions.setPanelOpen(false);
      else if (model.sel !== null) actions.select(null);
    } else return;
    // a real swipe: the click that follows must not toggle back
    target.addEventListener("click", (c) => c.stopImmediatePropagation(), { capture: true, once: true });
  };
  target.addEventListener("pointerup", up);
}
