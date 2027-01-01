// The puzzle editor: opening, changing, checking with the solver.

import { loadDocument } from "../core/document.ts";
import * as editing from "../core/editor-session.ts";
import { minMovesOf } from "../core/difficulty.ts";
import type { EditorSession } from "../core/editor-session.ts";
import type { Route } from "../core/router.ts";
import { newPuzzleId } from "../core/storage.ts";
import type { AnyPuzzleType, PuzzleDocument, SolveResult } from "../core/types.ts";
import { language, t } from "../i18n/t.ts";
import { registry, typeLoader } from "../puzzles/index.ts";
import { fail, isCurrent, now, patch, storage, store } from "./context.ts";
import { editorChanged } from "./saving.ts";
import { TYPE_UNAVAILABLE, isTypeNotLoaded } from "./share.ts";
import type { EditorState } from "./state.ts";
import { loadTypesOf } from "./type-loading.ts";

const SOLVE_LIMITS = { maxNodes: 200_000 };
const SOLVE_DELAY_MS = 250;

export async function newEditor(route: Route & { name: "new" }) {
  patch({ pending: true });
  let type: AnyPuzzleType | undefined;
  try {
    type = (await typeLoader.load(route.type))?.type;
  } catch (error) {
    console.warn(error);
    return fail(route, TYPE_UNAVAILABLE);
  }
  if (!isCurrent(route)) return;
  if (!type) return fail(route, { text: "unknownType" });
  const editor: EditorState = {
    id: newPuzzleId(),
    createdAt: now(),
    lang: language(),
    description: "",
    result: "",
    type,
    session: editing.createEditorSession(type.createDefault(), t("untitled")),
    verifiedData: undefined,
  };
  patch({ pending: false, editor });
  scheduleSolve();
}

export async function openEditor(route: Route & { name: "edit" }) {
  if (store.get().editor?.id === route.id) return scheduleSolve();

  patch({ pending: true });
  const record = await (await storage).getPuzzle(route.id);
  if (!isCurrent(route)) return;
  if (!record) return fail(route, { text: "puzzleNotFound" });
  await loadTypesOf([record.doc]);
  if (!isCurrent(route)) return;
  try {
    const { type, doc } = loadDocument(record.doc, registry, { draft: true });
    const editor: EditorState = {
      id: record.id,
      createdAt: doc.meta.createdAt,
      lang: doc.meta.lang ?? language(),
      ...(doc.meta.theme ? { theme: doc.meta.theme } : {}),
      description: doc.meta.description ?? "",
      result: doc.meta.result ?? "",
      type,
      session: editing.createEditorSession(doc.data, doc.meta.title),
      verifiedData: doc.meta.verified ? doc.data : undefined,
    };
    patch({ pending: false, editor });
    scheduleSolve();
  } catch (error) {
    console.warn(error);
    fail(route, isTypeNotLoaded(error) ? TYPE_UNAVAILABLE : { text: "puzzleBroken" });
  }
}

export function updateEditor(change: (s: EditorSession<unknown>) => EditorSession<unknown>) {
  const editor = store.get().editor;
  if (!editor) return;
  const next = change(editor.session);
  if (next === editor.session) return;
  patch({ editor: { ...editor, session: next } });
  editorChanged();
  scheduleSolve();
}

function isVerified(editor: EditorState) {
  return editor.verifiedData !== undefined && editor.verifiedData === editing.currentData(editor.session);
}

export function editorDocument(editor: EditorState): PuzzleDocument {
  return editing.toDocument(editor.session, {
    type: editor.type.id,
    typeVersion: editor.type.version,
    createdAt: editor.createdAt,
    lang: editor.lang,
    ...(editor.theme ? { theme: editor.theme } : {}),
    description: editor.description,
    result: editor.result,
    verified: isVerified(editor),
    minMoves: minMovesOf(editor.type, cachedSolve(editing.currentData(editor.session))),
  });
}

function problemsOf(type: AnyPuzzleType, data: unknown): string[] {
  if (type.problems) return type.problems(data);
  try {
    type.validate(data);
    return [];
  } catch (error) {
    return [String(error)];
  }
}

export function editorCheck(editor: EditorState) {
  const data = editing.currentData(editor.session);
  return {
    problems: problemsOf(editor.type, data),
    hasSolver: editor.type.solve !== undefined,
    solve: cachedSolve(data),
    verified: isVerified(editor),
  };
}

// Solver results per data object; undo/redo hits the cache.
const solveCache = new WeakMap<object, SolveResult<unknown>>();
let solveTimer: ReturnType<typeof setTimeout> | undefined;

export function cachedSolve(data: unknown): SolveResult<unknown> | null {
  return typeof data === "object" && data !== null ? (solveCache.get(data) ?? null) : null;
}

// Runs the solver shortly after the last edit, so fast tapping stays smooth.
function scheduleSolve() {
  clearTimeout(solveTimer);
  solveTimer = setTimeout(() => {
    const editor = store.get().editor;
    if (!editor?.type.solve) return;
    const data = editing.currentData(editor.session);
    if (typeof data !== "object" || data === null || solveCache.has(data)) return;
    if (problemsOf(editor.type, data).length > 0) return;
    solveCache.set(data, editor.type.solve(data, SOLVE_LIMITS));
    store.set((state) => ({ ...state })); // re-render with the new result
  }, SOLVE_DELAY_MS);
}
