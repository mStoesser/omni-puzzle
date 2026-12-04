// Escape room editor (M50): what the view gets from the app (model) and what it can ask for (actions).

import type { ImageSource } from "../../../core/types.ts";
import type { MessageKey } from "../../../i18n/t.ts";
import type { DraftProblem } from "../../../rooms/edit.ts";
import type { RoomCheck } from "../../../rooms/check.ts";
import type { CheckStage, CheckStatus, Issue } from "../../../rooms/issues.ts";
import type { EscapeRoomData, EscapeRoomDocument, EscapeRoomMeta, Scene } from "../../../rooms/logic.ts";
import type { RefIndex } from "../../../rooms/refs.ts";
import type { Selection, StageMode } from "../../../rooms/selection.ts";
import type { PublishDialogActions, PublishDialogModel } from "../../components/publish-dialog.ts";
import type { ShareDialogActions, ShareDialogModel, SharePublish } from "../../components/share-dialog.ts";

/** A library puzzle that can be copied into the room. */
export type PickablePuzzle = { id: string; title: string; typeName: MessageKey };

/** The tabs of a built picture in the panel. */
export type PictureTab = "walls" | "surfaces" | "items";

/** Tablet: the tap area panel in tabs. */
export type AreaTab = "action" | "visible" | "name";

export type RoomEditorModel = {
  doc: EscapeRoomDocument;
  verified: boolean; // won by the creator in test play from the start, with exactly this data
  scene: Scene; // the scene on the stage
  mode: StageMode;
  sel: Selection | null; // null: the properties of `scene`
  refs: RefIndex;
  problems: readonly DraftProblem[]; // what the draft still lacks (test play needs none)
  check: RoomCheck | null;
  issues: readonly Issue[];
  levels: ReadonlyMap<string, "error" | "hint">; // markers per object, see issueLevels
  status: CheckStatus;
  stage: CheckStage;
  canUndo: boolean;
  canRedo: boolean;
  search: string;
  collapsed: ReadonlySet<string>; // scenes folded in the structure
  pictureTab: PictureTab;
  checkOpen: boolean;
  outlineOpen: boolean; // tablet flyout / phone drawer
  panelOpen: boolean; // phone: the sheet is expanded
  panelHidden: boolean; // tablet: the panel is hidden (the stage gets wider)
  areaTab: AreaTab;
  flash: string | null; // "spot:<scene>/<spot>" blinks on the stage ("Zeigen")
  picker: readonly PickablePuzzle[] | null; // the puzzle picker is open
  images: ImageSource;
  typeName(typeId: string): string; // a puzzle type's name in the UI language
  share: ShareDialogModel | null;
  sharePublish: SharePublish;
  publish: PublishDialogModel | null;
};

export type RoomEditorActions = {
  setMeta(change: Partial<EscapeRoomMeta>, group?: string): void;
  /**
   * Every change of the room's data goes through a pure function of rooms/edit.ts. Changes with the same `group` in a
   * row are one undo step (a drag, typing in one field).
   */
  change(update: (data: EscapeRoomData) => EscapeRoomData, group?: string): void;
  undo(): void;
  redo(): void;
  /** Selects an object; tap areas and pictures also bring their scene onto the stage. */
  select(sel: Selection | null): void;
  /** Puts a scene on the stage (and selects nothing: the panel shows that scene). */
  showScene(id: string): void;
  setMode(mode: StageMode): void;
  setSearch(search: string): void;
  toggleScene(id: string): void;
  setPictureTab(tab: PictureTab): void;
  setCheckOpen(open: boolean): void;
  setOutlineOpen(open: boolean): void;
  setPanelOpen(open: boolean): void;
  setPanelHidden(hidden: boolean): void;
  setAreaTab(tab: AreaTab): void;
  /** Lets a tap area blink on the stage. */
  flash(key: string): void;
  /** Stores an own picture and returns its key; `crop` = cut to 16:9 (scenes). Rejects (with a notice) on failure. */
  uploadImage(file: File, crop: boolean): Promise<string>;
  openPicker(): void;
  closePicker(): void;
  pickPuzzle(libraryId: string): void;
  testPlay(fromScene: string | null): void;
  openShare(): void;
  share: ShareDialogActions;
  publish: PublishDialogActions;
};
