// Keyboard shortcuts (M33) and the focus of the board.

import { keysStayInTarget, shortcutFor } from "../core/shortcuts.ts";
import type { ShortcutContext } from "../core/shortcuts.ts";
import { t } from "../i18n/t.ts";
import { focusBoardNow } from "../ui/board-focus.ts";
import { isMac } from "../ui/keyboard.ts";
import { patch, store } from "./context.ts";
import { canHint } from "../ui/views/play.ts";
import { editorActions } from "./editor-actions.ts";
import { playActions } from "./play-actions.ts";
import { roomEditorActions } from "./room-editor.ts";
import type { AppState } from "./state.ts";
import { navSection, presentationOf } from "./view.ts";

/** Where shortcuts apply now: playing, building or test play in the editor; null elsewhere. */
export function shortcutContext(state: AppState): ShortcutContext | null {
  if (navSection(state.route) !== "focus") return null;
  if (state.route.name === "roomEdit") return state.roomEditor && !state.room ? "room" : null; // M50
  if (state.route.name === "new" || state.route.name === "edit") {
    if (!state.editor) return null;
    return state.play?.origin === "test" ? "test" : "editor";
  }
  return state.play && !state.tutorial ? "play" : null; // M85: the shortcuts belong to the puzzle behind a tutorial
}

export function overlayOpen(): boolean {
  if (document.querySelector("dialog[open]")) return true;
  try {
    return document.querySelector("[popover]:popover-open") !== null;
  } catch {
    return false; // browsers without the popover API have no open popovers either
  }
}

export function onShortcutKey(e: KeyboardEvent) {
  // Puzzles handle their keys first (moves, Enter on a cell) and prevent the default; text fields keep theirs.
  if (e.defaultPrevented || e.isComposing || keysStayInTarget(e.target as HTMLElement | null)) return;
  // An open dialog, sheet or menu owns the keyboard (and the overview closes with Escape like every sheet).
  if (overlayOpen()) return;
  const state = store.get();
  const context = shortcutContext(state);
  if (!context) return;
  const shortcut = shortcutFor(e, context, isMac());
  if (!shortcut) return;
  const play = state.play;
  const undo = play?.session.type.controls?.undo !== false;
  switch (shortcut.action) {
    case "help":
      patch({ shortcuts: true });
      break;
    case "undo":
    case "redo":
      if (context === "room") roomEditorActions[shortcut.action]();
      else if (context === "editor") editorActions[shortcut.action]();
      else if (undo) playActions[shortcut.action]();
      else return;
      break;
    case "restart":
      // The button restarts at once; a key is easily hit by mistake, and a restart cannot be undone.
      if (!play || play.session.history.length === 1) return;
      e.preventDefault();
      if (confirm(t("restartConfirm"))) playActions.restart();
      return;
    case "hint":
      if (!play || !canHint({ ...play, presentation: presentationOf(state) })) return;
      playActions.hint();
      break;
    case "mode":
      if (context === "room") roomEditorActions.testPlay(null);
      else if (context === "editor") editorActions.testPlay();
      else editorActions.backToEditor();
      break;
    case "fullscreen":
      if (state.mode === "escape") return; // M42: no way out, and no way in from here
      if (state.mode === "full") playActions.exitFull();
      else playActions.enterFull();
      break;
    case "leaveFull":
      // A puzzle that cancels a keyboard move with Escape prevents the default, so this runs only otherwise.
      if (presentationOf(state) !== "full") return;
      playActions.exitFull();
      break;
    case "tool": {
      const tools = document.querySelectorAll<HTMLInputElement>('.grid-editor .palette input[name="tool"]');
      const tool = tools[shortcut.index];
      if (!tool) return;
      tool.checked = true;
      break;
    }
  }
  e.preventDefault();
}

/**
 * After switching the full screen (M41): into it, the board takes the keyboard focus; out of it, the button that
 * switches it on again (desktop side panel), or the board when the button is hidden (phone: it is in the menu).
 */
export function afterModeFocus(target: "board" | "button") {
  const active = document.activeElement;
  if (active && active !== document.body && document.contains(active)) return; // something kept the focus
  const button = target === "button" ? document.querySelector<HTMLElement>(".play-fullscreen") : null;
  if (button && button.offsetParent !== null) button.focus({ preventScroll: true });
  else focusBoardNow();
}

/** Changes when another puzzle starts playing (the data of a session stays the same across moves and restarts). */
export function boardFocusKey(state: AppState): unknown {
  if (state.room?.puzzle) return state.room.puzzle.session.data; // a puzzle inside an escape room
  if (state.tutorial) return state.tutorial.session.data;
  const context = shortcutContext(state);
  return (context === "play" || context === "test") && state.play ? state.play.session.data : null;
}
