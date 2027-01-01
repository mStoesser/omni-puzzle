// The escape room editor (M45, M50): history, saving, check, actions.

import { loadDocument } from "../core/document.ts";
import * as editing from "../core/editor-session.ts";
import { formatRoute } from "../core/router.ts";
import type { Route } from "../core/router.ts";
import { newPuzzleId } from "../core/storage.ts";
import type { PuzzleDocument } from "../core/types.ts";
import { language, t } from "../i18n/t.ts";
import { registry, typeInfos } from "../puzzles/index.ts";
import type { RoomCheck } from "../rooms/check.ts";
import type { DraftProblem } from "../rooms/edit.ts";
import type { Issue } from "../rooms/issues.ts";
import type { EscapeRoomData, EscapeRoomDocument, EscapeRoomMeta } from "../rooms/logic.ts";
import type { RoomSave } from "../rooms/save.ts";
import type { Selection, StageMode } from "../rooms/selection.ts";
import type { EncodeError } from "../ui/image-encode.ts";
import type { AreaTab, PictureTab } from "../ui/views/room-editor/index.ts";
import { fail, isCurrent, now, patch, storage, store } from "./context.ts";
import { ENCODE_TEXT, editorImages, localImages } from "./images.ts";
import { loadLibrary } from "./library.ts";
import { publishing } from "./publish.ts";
import { loadRoomChunk, rooms } from "./room-loader.ts";
import type { RoomChunk } from "./room-loader.ts";
import { tickRoom } from "./room-play.ts";
import { openRoomEditorShare, openRoomPublish, publishRoom } from "./room-publish.ts";
import { save } from "./saving.ts";
import { TYPE_UNAVAILABLE, isTypeNotLoaded, shareActions } from "./share.ts";
import type { AppState, RoomEditorState, RoomState } from "./state.ts";
import { loadRoomTypes, loadTypesOf } from "./type-loading.ts";

export async function openRoomEditor(route: Route & { name: "roomEdit" }) {
  if (store.get().roomEditor?.id === route.id) return;
  patch({ pending: true });
  let chunk: RoomChunk;
  try {
    chunk = await loadRoomChunk();
  } catch (error) {
    console.warn(error);
    return fail(route, { text: "roomUnavailable" });
  }
  const record = await storage.then((s) => s.getRoom(route.id)).catch(() => null);
  if (!isCurrent(route)) return;
  if (!record) return fail(route, { text: "roomNotFound" });
  await loadRoomTypes([record.doc]);
  if (!isCurrent(route)) return;
  let doc: EscapeRoomDocument;
  try {
    doc = chunk.loadEscapeRoom(record.doc, registry, { draft: true });
  } catch (error) {
    console.warn(error);
    return fail(route, isTypeNotLoaded(error) ? TYPE_UNAVAILABLE : { text: "puzzleBroken" });
  }
  const editor: RoomEditorState = {
    id: record.id,
    doc,
    history: editing.createEditorSession(doc, ""),
    verifiedData: doc.meta.verified ? doc.data : undefined,
    scene: doc.data.start,
    mode: "areas",
    sel: null,
    checkedData: doc.data,
    search: "",
    collapsed: [],
    pictureTab: "walls",
    checkOpen: false,
    outlineOpen: false,
    panelOpen: false,
    panelHidden: false,
    areaTab: "action",
    flash: null,
    picker: false,
  };
  patch({ pending: false, roomEditor: editor });
}

/** New escape room from the library: saved at once, then opened in the editor. */
export async function createRoom() {
  const chunk = await loadRoomChunk().catch(() => null);
  if (!chunk) {
    patch({ notice: "roomUnavailable" });
    return;
  }
  const id = newPuzzleId();
  const doc = chunk.newEscapeRoom(t("roomEdNewTitle"), language(), now(), t("roomEdNewScene", { n: 1 }));
  if (await save((s) => s.putRoom({ id, doc, updatedAt: now() }))) location.hash = formatRoute({ name: "roomEdit", id });
}

function setRoomEditor(change: (editor: RoomEditorState) => RoomEditorState) {
  store.set((state) => (state.roomEditor ? { ...state, roomEditor: change(state.roomEditor) } : state));
}

/**
 * M50: changes with the same group key in a row form one undo step (one drag, typing in one field). Another key, no
 * key, or an undo starts a new step.
 */
let roomGroupKey: string | null = null;
let roomGroupNo = 0;

function roomGroup(key: string | undefined): number | undefined {
  if (key === undefined) {
    roomGroupKey = null;
    return undefined;
  }
  if (key !== roomGroupKey) {
    roomGroupKey = key;
    roomGroupNo++;
  }
  return roomGroupNo;
}

/** A new version of the edited document, recorded for undo. */
function setRoomDoc(doc: EscapeRoomDocument, group?: string) {
  const no = roomGroup(group);
  setRoomEditor((e) => ({ ...e, doc, history: editing.updateData(e.history, doc, no) }));
  roomEditorChanged();
}

function moveRoomHistory(step: "undo" | "redo") {
  const editor = store.get().roomEditor;
  if (!editor) return;
  const history = step === "undo" ? editing.undoEdit(editor.history) : editing.redoEdit(editor.history);
  if (history === editor.history) return;
  roomGroup(undefined);
  setRoomEditor((e) => ({ ...e, history, doc: editing.currentData(history) }));
  roomEditorChanged();
}

let roomSaveTimer: ReturnType<typeof setTimeout> | undefined;
let roomCheckTimer: ReturnType<typeof setTimeout> | undefined;

/** Saves the edited room a moment after the last change (typing, dragging); the check follows after 0.3 s (M50). */
export function roomEditorChanged() {
  clearTimeout(roomSaveTimer);
  roomSaveTimer = setTimeout(() => void saveRoomEditor(), 400);
  clearTimeout(roomCheckTimer);
  roomCheckTimer = setTimeout(() => setRoomEditor((e) => (e.checkedData === e.doc.data ? e : { ...e, checkedData: e.doc.data })), 300);
}

/** Leaving the editor (another route): save now, not after the delay. */
export function flushRoomSave() {
  if (roomSaveTimer === undefined) return;
  clearTimeout(roomSaveTimer);
  void saveRoomEditor();
}

async function saveRoomEditor() {
  roomSaveTimer = undefined;
  const editor = store.get().roomEditor;
  if (!editor) return;
  const doc = savedRoomDoc(editor);
  await save((s) => s.putRoom({ id: editor.id, doc, updatedAt: now() }));
}

/** Check results per data object: the search can take a moment, and the data only changes with an edit. */
const roomChecks = new WeakMap<EscapeRoomData, { problems: DraftProblem[]; check: RoomCheck | null }>();
const roomDrafts = new WeakMap<EscapeRoomData, DraftProblem[]>();

function roomDraftOf(data: EscapeRoomData): DraftProblem[] {
  let problems = roomDrafts.get(data);
  if (!problems) {
    problems = rooms().draftProblems(data, registry);
    roomDrafts.set(data, problems);
  }
  return problems;
}

function roomCheckOf(data: EscapeRoomData) {
  let result = roomChecks.get(data);
  if (!result) {
    const problems = roomDraftOf(data);
    result = { problems, check: problems.length === 0 ? rooms().checkEscapeRoom(data, registry) : null };
    roomChecks.set(data, result);
  }
  return result;
}

/** The edited room as it is saved: verified only with exactly the won data. */
export function savedRoomDoc(editor: RoomEditorState): EscapeRoomDocument {
  const meta: EscapeRoomMeta = { ...editor.doc.meta };
  if (editor.verifiedData === editor.doc.data) meta.verified = true;
  else delete meta.verified;
  return { ...editor.doc, meta };
}

export const roomEditorActions = {
  openShare: () => void openRoomEditorShare(),
  share: { copied: (ok: boolean) => shareActions.copied(ok), sent: () => shareActions.sent(), toggleQr: () => shareActions.toggleQr(), close: () => shareActions.close() },
  publish: {
    publish: (description: string) => void publishRoom(description),
    close: () => patch({ publish: null }),
  },
  setMeta: (change: Partial<EscapeRoomMeta>, group?: string) => {
    const editor = store.get().roomEditor;
    if (!editor) return;
    const meta = { ...editor.doc.meta, ...change };
    for (const key of Object.keys(change) as (keyof EscapeRoomMeta)[]) if (change[key] === undefined) delete meta[key];
    setRoomDoc({ ...editor.doc, meta }, group);
  },
  /** `group`: see roomGroup (M50). */
  change: (update: (data: EscapeRoomData) => EscapeRoomData, group?: string) => {
    const editor = store.get().roomEditor;
    if (!editor) return;
    const data = update(editor.doc.data);
    if (data === editor.doc.data) return;
    // M49: the version follows the data (built pictures need 2), as loadEscapeRoom gives it.
    setRoomDoc({ ...editor.doc, version: rooms().roomVersion(data), data }, group);
  },
  undo: () => moveRoomHistory("undo"),
  redo: () => moveRoomHistory("redo"),
  // M50: one selection; tap areas and pictures bring their scene onto the stage and set what dragging edits.
  select: (sel: Selection | null) =>
    setRoomEditor((e) => {
      // Phone: a tap area shows the short sheet first; other objects (and nothing) the whole panel or none.
      const next: RoomEditorState = { ...e, sel, outlineOpen: false, panelOpen: sel !== null && sel.kind !== "spot", panelHidden: sel === null ? e.panelHidden : false };
      if (sel?.kind === "spot") return { ...next, scene: sel.scene, mode: "areas" };
      if (sel?.kind === "picture") {
        const scene = e.doc.data.scenes.find((s) => s.id === sel.scene);
        const built = scene !== undefined && "compose" in scene.image;
        return { ...next, scene: sel.scene, mode: built ? "picture" : e.mode, pictureTab: sel.item !== null ? "items" : e.pictureTab };
      }
      // Anything else is edited with the tap areas visible (references show there in pink).
      if (sel?.kind === "view" && sel.item !== null) return { ...next, mode: "areas", pictureTab: "items" };
      return { ...next, mode: "areas" };
    }),
  showScene: (scene: string) => setRoomEditor((e) => ({ ...e, scene, sel: null, mode: "areas", outlineOpen: false, panelOpen: false })),
  setMode: (mode: StageMode) =>
    setRoomEditor((e) => {
      if (mode === e.mode) return e;
      // "Raumbild" shows the picture's panel; back to "Flächen", the scene's.
      return { ...e, mode, sel: mode === "picture" ? { kind: "picture", scene: e.scene, item: null } : e.sel?.kind === "picture" ? null : e.sel };
    }),
  setSearch: (search: string) => setRoomEditor((e) => ({ ...e, search })),
  toggleScene: (id: string) => setRoomEditor((e) => ({ ...e, collapsed: e.collapsed.includes(id) ? e.collapsed.filter((x) => x !== id) : [...e.collapsed, id] })),
  setPictureTab: (pictureTab: PictureTab) => setRoomEditor((e) => ({ ...e, pictureTab })),
  setCheckOpen: (checkOpen: boolean) => setRoomEditor((e) => ({ ...e, checkOpen })),
  setOutlineOpen: (outlineOpen: boolean) => setRoomEditor((e) => ({ ...e, outlineOpen })),
  setPanelOpen: (panelOpen: boolean) => setRoomEditor((e) => ({ ...e, panelOpen })),
  setPanelHidden: (panelHidden: boolean) => setRoomEditor((e) => ({ ...e, panelHidden })),
  setAreaTab: (areaTab: AreaTab) => setRoomEditor((e) => ({ ...e, areaTab })),
  flash: (key: string) => {
    setRoomEditor((e) => ({ ...e, flash: key }));
    setTimeout(() => setRoomEditor((e) => (e.flash === key ? { ...e, flash: null } : e)), 1600);
  },
  uploadImage: async (file: File, crop: boolean) => editorImages.add(crop ? await rooms().cropTo16x9(file).catch((error: unknown) => {
    patch({ notice: typeof error === "string" && error in ENCODE_TEXT ? ENCODE_TEXT[error as EncodeError] : "imageStoreFailed" });
    throw error;
  }) : file),
  openPicker: () => {
    setRoomEditor((e) => ({ ...e, picker: true }));
    if (store.get().library === null) void loadLibrary();
  },
  closePicker: () => setRoomEditor((e) => ({ ...e, picker: false })),
  pickPuzzle: async (libraryId: string) => {
    const item = store.get().library?.find((i) => i.record.id === libraryId);
    if (!item) return;
    // Pictures of the puzzle are on this device already (it is in the library).
    await loadTypesOf([item.record.doc]);
    let doc: PuzzleDocument;
    try {
      doc = loadDocument(item.record.doc, registry, { draft: true }).doc;
    } catch (error) {
      console.warn(error);
      patch({ notice: "typeUnavailable" });
      return;
    }
    const name = doc.meta.title || t("untitled");
    let id = "";
    roomEditorActions.change((data) => {
      const added = rooms().addPuzzle(data, doc, name);
      id = added.id;
      return added.data;
    });
    setRoomEditor((e) => ({ ...e, picker: false, sel: id ? { kind: "puzzle", id } : e.sel }));
    if (!id) patch({ notice: "roomEdLimit" });
  },
  testPlay: (fromScene: string | null) => {
    const editor = store.get().roomEditor;
    if (!editor || roomDraftOf(editor.doc.data).length > 0) return;
    let doc: EscapeRoomDocument;
    try {
      doc = rooms().loadEscapeRoom({ ...editor.doc, meta: { ...editor.doc.meta } }, registry);
    } catch (error) {
      console.warn(error); // draftProblems let through something strict loading refuses
      return;
    }
    const fresh = rooms().newRoomSave(doc.data, Date.now());
    const fromStart = fromScene === null || fromScene === doc.data.start;
    const save: RoomSave = fromStart ? fresh : { ...fresh, introSeen: true, progress: { ...fresh.progress, scene: fromScene! } };
    const room: RoomState = {
      id: editor.id,
      doc,
      key: "",
      save,
      open: null,
      puzzle: null,
      pendingOpen: null,
      lock: { input: "", wrong: false },
      hintsOpen: false,
      sceneText: save.introSeen,
      spotsVisible: false,
      seen: save.progress.shared.flags,
      held: null,
      heldNote: false,
      say: null,
      test: { fromStart, data: editor.doc.data },
      source: { kind: "local" },
      infoOpen: false,
      report: null,
      group: null,
      groupStart: { busy: false, error: null },
    };
    patch({ room });
    tickRoom();
  },
};

/** M50: what the editor derives from the data, cached per data object (it only changes with an edit). */
const roomRefs = new WeakMap<EscapeRoomData, ReturnType<RoomChunk["buildRefs"]>>();
const roomIssues = new WeakMap<EscapeRoomData, { ignored: string; issues: Issue[] }>();

export function roomEditorModel(state: AppState, editor: RoomEditorState) {
  const chunk = rooms();
  const { data } = editor.doc;
  const problems = roomDraftOf(data);
  // The check follows the edits with a short delay; its draft problems are those of the checked data.
  const checked = roomCheckOf(editor.checkedData);
  const ignored = editor.doc.meta.codeHintsIgnored ?? [];
  let cachedIssues = roomIssues.get(editor.checkedData);
  if (!cachedIssues || cachedIssues.ignored !== ignored.join()) {
    cachedIssues = { ignored: ignored.join(), issues: chunk.collectIssues(editor.checkedData, checked.problems, checked.check, ignored) };
    roomIssues.set(editor.checkedData, cachedIssues);
  }
  const issues = cachedIssues.issues;
  let refs = roomRefs.get(data);
  if (!refs) {
    refs = chunk.buildRefs(data);
    roomRefs.set(data, refs);
  }
  const verified = editor.verifiedData === data;
  const sel = chunk.validSelection(data, editor.sel);
  const scene = data.scenes.find((s) => s.id === editor.scene) ?? data.scenes.find((s) => s.id === data.start)!;
  const picker = editor.picker
    ? (state.library ?? []).map((item) => ({ id: item.record.id, title: item.record.doc.meta.title, typeName: item.type.name }))
    : null;
  return {
    doc: editor.doc,
    verified,
    scene,
    mode: "compose" in scene.image ? editor.mode : ("areas" as const),
    sel,
    refs,
    problems,
    check: checked.check,
    issues,
    levels: chunk.issueLevels(issues),
    status: chunk.checkStatus(issues, verified),
    stage: chunk.checkStage(checked.problems, checked.check, verified),
    canUndo: editing.canUndoEdit(editor.history),
    canRedo: editing.canRedoEdit(editor.history),
    search: editor.search,
    collapsed: new Set(editor.collapsed),
    pictureTab: editor.pictureTab,
    checkOpen: editor.checkOpen,
    outlineOpen: editor.outlineOpen,
    panelOpen: editor.panelOpen,
    panelHidden: editor.panelHidden,
    areaTab: editor.areaTab,
    flash: editor.flash,
    picker,
    images: localImages,
    typeName: (typeId: string) => {
      const type = typeInfos.get(typeId);
      return type ? t(type.name) : typeId;
    },
    share: state.share,
    sharePublish: {
      publishing: publishing(state),
      username: state.account.profile?.username ?? null,
      minMoves: null,
      theme: null,
      room: { steps: checked.check?.steps ?? null },
      openPublish: openRoomPublish,
    },
    publish: state.publish,
  };
}
