// Escape room editor (M50): operations the structure, the panel and the stage share: add, duplicate, delete (asking
// first and naming the references), rename (focus the name field).

import { t } from "../../../i18n/t.ts";
import * as edit from "../../../rooms/edit.ts";
import { ROOM_LIMITS } from "../../../rooms/logic.ts";
import type { EscapeRoomData } from "../../../rooms/logic.ts";
import { refCount } from "../../../rooms/refs.ts";
import type { Selection } from "../../../rooms/selection.ts";
import { confirmDelete } from "./fields.ts";
import { named, objectName, spotName } from "./names.ts";
import type { RoomEditorActions, RoomEditorModel } from "./types.ts";

/** Objects in the structure that can be renamed, duplicated and deleted. */
export type ObjectRef = { kind: "scene"; id: string } | { kind: "spot"; scene: string; spot: string } | { kind: "puzzle" | "lock" | "view" | "flag" | "thing"; id: string };

/** Runs an edit that adds something and returns the new id ("" when a limit is reached). */
function adding(actions: RoomEditorActions, add: (d: EscapeRoomData) => { data: EscapeRoomData; id: string }, group?: string): string {
  let id = "";
  actions.change((d) => {
    const added = add(d);
    id = added.id;
    return added.data;
  }, group);
  return id;
}

/** Focuses the name field of the panel once it is rendered (rename from a context menu). */
export function focusName() {
  requestAnimationFrame(() => {
    const field = document.getElementById("ree-name") as HTMLInputElement | null;
    field?.focus();
    field?.select();
  });
}

export function selectionOf(o: ObjectRef): Selection | null {
  switch (o.kind) {
    case "scene":
      return null;
    case "spot":
      return { kind: "spot", scene: o.scene, spot: o.spot };
    case "view":
      return { kind: "view", id: o.id, item: null };
    case "flag":
      return { kind: "flags", flag: o.id };
    case "thing":
      return { kind: "things", thing: o.id };
    default:
      return { kind: o.kind, id: o.id };
  }
}

export function rename(model: RoomEditorModel, actions: RoomEditorActions, o: ObjectRef) {
  if (o.kind === "scene") actions.showScene(o.id);
  else actions.select(selectionOf(o));
  focusName();
}

const copyName = (name: string) => t("roomEdCopyName", { name: named(name) }).slice(0, ROOM_LIMITS.name);

export function duplicate(model: RoomEditorModel, actions: RoomEditorActions, o: ObjectRef) {
  const { data } = model.doc;
  switch (o.kind) {
    case "scene": {
      const id = adding(actions, (d) => edit.duplicateScene(d, o.id, copyName(objectName(data, "scene", o.id))));
      if (id) actions.showScene(id);
      return;
    }
    case "spot": {
      const id = adding(actions, (d) => edit.duplicateSpot(d, o.scene, o.spot, copyName(spotName(data, o.scene, o.spot)).slice(0, ROOM_LIMITS.label)));
      if (id) actions.select({ kind: "spot", scene: o.scene, spot: id });
      return;
    }
    case "lock": {
      const id = adding(actions, (d) => edit.duplicateLock(d, o.id, copyName(objectName(data, "lock", o.id))));
      if (id) actions.select({ kind: "lock", id });
      return;
    }
    case "view": {
      const id = adding(actions, (d) => edit.duplicateView(d, o.id, copyName(objectName(data, "view", o.id))));
      if (id) actions.select({ kind: "view", id, item: null });
      return;
    }
    case "puzzle": {
      const id = adding(actions, (d) => edit.duplicatePuzzle(d, o.id, copyName(objectName(data, "puzzle", o.id))));
      if (id) actions.select({ kind: "puzzle", id });
      return;
    }
    case "flag": {
      const id = adding(actions, (d) => edit.addFlag(d, copyName(objectName(data, "flag", o.id))));
      if (id) actions.select({ kind: "flags", flag: id });
      return;
    }
    case "thing":
      return; // a second thing needs its own switch: add a new one instead
  }
}

/** Deletes after asking; the question names how many places point to the object. Returns whether it was deleted. */
export function remove(model: RoomEditorModel, actions: RoomEditorActions, o: ObjectRef, ask = true): boolean {
  const { data } = model.doc;
  switch (o.kind) {
    case "scene": {
      if (data.scenes.length <= 1) return false;
      if (ask && !confirmDelete(objectName(data, "scene", o.id), refCount(model.refs, "scene", o.id))) return false;
      const next = data.scenes.find((s) => s.id !== o.id)!.id;
      actions.change((d) => edit.removeScene(d, o.id));
      if (model.scene.id === o.id) actions.showScene(next);
      return true;
    }
    case "spot": {
      // Nothing points to a tap area; undo brings it back, so no question.
      actions.change((d) => edit.removeSpot(d, o.scene, o.spot));
      actions.select(null);
      return true;
    }
    default: {
      if (ask && !confirmDelete(objectName(data, o.kind, o.id), refCount(model.refs, o.kind, o.id))) return false;
      const run = { puzzle: edit.removePuzzle, lock: edit.removeLock, view: edit.removeView, flag: edit.removeFlag, thing: edit.removeThing }[o.kind];
      actions.change((d) => run(d, o.id));
      actions.select(o.kind === "flag" ? { kind: "flags", flag: null } : o.kind === "thing" ? { kind: "things", thing: null } : null);
      return true;
    }
  }
}

export function addScene(actions: RoomEditorActions) {
  const id = adding(actions, (d) => edit.addScene(d, t("roomEdNewScene", { n: d.scenes.length + 1 })));
  if (id) actions.showScene(id);
}

export function addLock(actions: RoomEditorActions, select = true, group?: string): string {
  const id = adding(actions, (d) => edit.addLock(d, t("roomEdNewLock", { n: d.locks.length + 1 })), group);
  if (id && select) actions.select({ kind: "lock", id });
  return id;
}

export function addView(actions: RoomEditorActions, select = true, group?: string): string {
  const id = adding(actions, (d) => edit.addView(d, t("roomEdNewView", { n: d.views.length + 1 })), group);
  if (id && select) actions.select({ kind: "view", id, item: null });
  return id;
}

export function addFlag(actions: RoomEditorActions, select = true, group?: string): string {
  const id = adding(actions, (d) => edit.addFlag(d, t("roomEdNewFlag", { n: d.flags.length + 1 })), group);
  if (id && select) actions.select({ kind: "flags", flag: id });
  return id;
}

/** A thing comes with its own switch "found" (M56), so both limits count. */
export const canAddThing = (data: EscapeRoomData) => (data.things ?? []).length < ROOM_LIMITS.things && data.flags.length < ROOM_LIMITS.flags;

export function addThing(actions: RoomEditorActions, select = true, group?: string): string {
  const id = adding(
    actions,
    (d) => {
      const name = t("roomEdNewThing", { n: (d.things ?? []).length + 1 });
      return edit.addThing(d, name, t("roomEdThingFlag", { name }).slice(0, ROOM_LIMITS.name));
    },
    group,
  );
  if (id && select) actions.select({ kind: "things", thing: id });
  return id;
}

/** A new tap area in the middle of the picture (key N, "+ Fläche"). */
export function addSpotInMiddle(model: RoomEditorModel, actions: RoomEditorActions) {
  const scene = model.scene;
  const id = adding(actions, (d) => edit.addSpot(d, scene.id, { x: 42.5, y: 40, w: 15, h: 20 }, t("roomEdNewSpot", { n: scene.spots.length + 1 })));
  if (id) actions.select({ kind: "spot", scene: scene.id, spot: id });
}

export { adding };
