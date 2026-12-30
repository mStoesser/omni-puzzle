// What the editor view can do.

import * as editing from "../core/editor-session.ts";
import { minMovesOf } from "../core/difficulty.ts";
import { sameTheme } from "../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../core/puzzle-theme.ts";
import * as themes from "../core/saved-themes.ts";
import * as session from "../core/session.ts";
import { newPuzzleId } from "../core/storage.ts";
import { IDLE_TIMER } from "../core/timer.ts";
import type { PuzzleLang } from "../core/types.ts";
import type { PlayViewModel } from "../ui/views/play.ts";
import { patch, store } from "./context.ts";
import { cachedSolve, editorCheck, updateEditor } from "./editor.ts";
import { localImages } from "./images.ts";
import { openPublish, publishActions } from "./publish.ts";
import { editorChanged } from "./saving.ts";
import { openShare, shareActions } from "./share.ts";
import { openSolution, solutionActions } from "./solution.ts";
import { finishThemeChange } from "./themes.ts";

export const editorActions = {
  update: (data: unknown, group?: number) => updateEditor((s) => editing.updateData(s, data, group)),
  undo: () => updateEditor(editing.undoEdit),
  redo: () => updateEditor(editing.redoEdit),
  setTitle: (title: string) => updateEditor((s) => editing.setTitle(s, title)),
  setDescription: (description: string) => {
    const editor = store.get().editor;
    if (!editor || editor.description === description) return;
    patch({ editor: { ...editor, description } });
    editorChanged();
  },
  setResult: (result: string) => {
    const editor = store.get().editor;
    if (!editor || editor.result === result) return;
    patch({ editor: { ...editor, result } });
    editorChanged();
  },
  setLanguage: (lang: PuzzleLang) => {
    const editor = store.get().editor;
    if (!editor || editor.lang === lang) return;
    patch({ editor: { ...editor, lang } });
    editorChanged();
  },
  // A theme only changes how the puzzle looks, so the creator's solution stays valid (it is not part of the data).
  setTheme: (theme: PuzzleTheme | undefined) => {
    const editor = store.get().editor;
    if (!editor || sameTheme(editor.theme, theme)) return;
    const { theme: _old, themeNotice: _notice, ...rest } = editor;
    patch({ editor: theme ? { ...rest, theme } : rest });
    editorChanged();
  },
  saveTheme: (name: string) => {
    const editor = store.get().editor;
    if (!editor?.theme) return;
    const result = themes.addSavedTheme(store.get().savedThemes, newPuzzleId(), name, editor.theme);
    finishThemeChange(result);
  },
  renameTheme: (id: string, name: string) => finishThemeChange(themes.renameSavedTheme(store.get().savedThemes, id, name)),
  deleteTheme: (id: string) => finishThemeChange({ list: themes.removeSavedTheme(store.get().savedThemes, id) }),
  testPlay: () => {
    const editor = store.get().editor;
    if (!editor || !editing.readiness(editorCheck(editor)).canTest) return;
    const play: PlayViewModel = {
      title: editor.session.title,
      session: session.createSession(editor.type, editing.currentData(editor.session)),
      showSolved: false,
      presentation: "standard",
      origin: "test",
      progressKey: null,
      ...(editor.theme ? { theme: editor.theme } : {}),
      ...(editor.result.trim() ? { result: editor.result.trim() } : {}), // M42: the creator checks it after solving
      images: localImages,
      minMoves: minMovesOf(editor.type, cachedSolve(editing.currentData(editor.session))),
      timer: IDLE_TIMER,
    };
    patch({ play });
  },
  backToEditor: () => patch({ play: null }),
  openShare: () => void openShare(),
  share: shareActions,
  openPublish,
  publish: publishActions,
  openSolution,
  solution: solutionActions,
  openShortcuts: () => patch({ shortcuts: true }),
};
