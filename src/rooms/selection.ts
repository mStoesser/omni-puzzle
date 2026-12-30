// Escape room editor (M50): the one selection. Structure, stage and properties panel all show it; nothing selected
// (null) means the properties of the current scene. Pure and DOM-free.

import type { EscapeRoomData } from "./logic.ts";

export type Selection =
  | { kind: "spot"; scene: string; spot: string }
  /** The picture of a scene; `item` = the selected item of a built picture. */
  | { kind: "picture"; scene: string; item: number | null }
  | { kind: "puzzle"; id: string }
  | { kind: "lock"; id: string }
  /** `item`: the selected item of the view's built picture. */
  | { kind: "view"; id: string; item: number | null }
  /** The switches overview; `flag` = the one to highlight. */
  | { kind: "flags"; flag: string | null }
  /** The things overview (M56); `thing` = the one to highlight. */
  | { kind: "things"; thing: string | null }
  | { kind: "story" };

export type SelectionKind = Selection["kind"];

/** What dragging on the stage changes: tap areas, or the items of a built picture. */
export type StageMode = "areas" | "picture";

/**
 * The selection as far as it still exists in the data (after undo, a delete or a sync): a missing tap area falls back to
 * its scene (null), a missing item to its picture, a missing object to nothing.
 */
export function validSelection(data: EscapeRoomData, sel: Selection | null): Selection | null {
  if (sel === null) return null;
  const has = (list: readonly { id: string }[], id: string) => list.some((x) => x.id === id);
  switch (sel.kind) {
    case "spot": {
      const scene = data.scenes.find((s) => s.id === sel.scene);
      return scene && has(scene.spots, sel.spot) ? sel : null;
    }
    case "picture": {
      const scene = data.scenes.find((s) => s.id === sel.scene);
      if (!scene) return null;
      const items = "compose" in scene.image ? scene.image.compose.items.length : 0;
      return sel.item === null || sel.item < items ? sel : { ...sel, item: null };
    }
    case "view": {
      const view = data.views.find((v) => v.id === sel.id);
      if (!view) return null;
      const items = view.image && "compose" in view.image ? view.image.compose.items.length : 0;
      return sel.item === null || sel.item < items ? sel : { ...sel, item: null };
    }
    case "puzzle":
      return has(data.puzzles, sel.id) ? sel : null;
    case "lock":
      return has(data.locks, sel.id) ? sel : null;
    case "flags":
      return sel.flag === null || has(data.flags, sel.flag) ? sel : { kind: "flags", flag: null };
    case "things":
      return sel.thing === null || has(data.things ?? [], sel.thing) ? sel : { kind: "things", thing: null };
    case "story":
      return sel;
  }
}

/** The scene a selection belongs to, if any (tap areas and pictures live in one). */
export function sceneOfSelection(sel: Selection | null): string | null {
  return sel && (sel.kind === "spot" || sel.kind === "picture") ? sel.scene : null;
}

/** Same selection (ignoring a selected item)? */
export function sameTarget(a: Selection | null, b: Selection | null): boolean {
  if (a === null || b === null) return a === b;
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case "spot":
      return a.scene === (b as typeof a).scene && a.spot === (b as typeof a).spot;
    case "picture":
      return a.scene === (b as typeof a).scene;
    case "puzzle":
    case "lock":
    case "view":
      return a.id === (b as typeof a).id;
    case "flags":
    case "things":
    case "story":
      return true;
  }
}
