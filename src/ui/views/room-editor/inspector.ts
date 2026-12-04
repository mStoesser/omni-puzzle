// Escape room editor (M50): the properties panel shows exactly the selection (spec 4.4); nothing selected = the scene.

import { html } from "lit-html";
import { flagsPanel, lockPanel, puzzlePanel, storyPanel, viewPanel } from "./inspector-objects.ts";
import { areaPanel, picturePanel, scenePanel } from "./inspector-scene.ts";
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
    case "story":
      return storyPanel(model, actions);
    default:
      return scenePanel(model, actions, scene);
  }
}

export function inspector(model: RoomEditorModel, actions: RoomEditorActions) {
  return html`<aside class="ree-panel" aria-labelledby="ree-panel-title">${content(model, actions)}</aside>`;
}
