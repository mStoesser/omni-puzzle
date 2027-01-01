// Start of the app: listeners, render loop, router.

import { render } from "lit-html";
import { SESSION_KEY } from "./core/auth.ts";
import { startRouter } from "./core/router.ts";
import { focusBoardOnStart, forwardKeyToBoard } from "./ui/board-focus.ts";
import { unlockAudio } from "./ui/feedback.ts";
import { keepScreenOn, watchBrowserFullscreen } from "./ui/fullscreen.ts";
import { applyLanguage, watchSystemLanguage } from "./ui/language.ts";
import { applyTheme, readTheme, watchSystemTheme } from "./ui/theme.ts";
import { handleAuthCallback, loadProfile, onSession, updateMailLanguage } from "./app/account.ts";
import { auth, store } from "./app/context.ts";
import { fullScreen } from "./app/full-screen.ts";
import { afterModeFocus, boardFocusKey, onShortcutKey, overlayOpen } from "./app/keyboard.ts";
import { flushScoreQueue } from "./app/leaderboard.ts";
import { loadSharedKeys } from "./app/library.ts";
import { playActions } from "./app/play-actions.ts";
import { onVisibility } from "./app/play.ts";
import { onRender, scheduleRender } from "./app/render-queue.ts";
import { flushResume } from "./app/resume.ts";
import { pollRound } from "./app/round.ts";
import { enterAddress } from "./app/routes.ts";
import { flushSave } from "./app/saving.ts";
import { requestSync } from "./app/sync.ts";
import { loadSavedThemes } from "./app/themes.ts";
import { typeLoader } from "./puzzles/index.ts";
import { page, pageTitle, presentationOf } from "./app/view.ts";

const app = document.getElementById("app");
if (!app) throw new Error("#app not found");

onRender(() => {
  const state = store.get();
  render(page(state), app);
  document.title = pageTitle(state);
  focusBoardOnStart(boardFocusKey(state));
  if (fullScreen.focusNext) afterModeFocus(fullScreen.focusNext);
  fullScreen.focusNext = null;
  keepScreenOn(presentationOf(state) !== "standard" || state.room !== null);
});

applyTheme(readTheme());
watchSystemTheme();
watchSystemLanguage(() => {
  applyLanguage("system").then(
    () => {
      store.set((state) => ({ ...state })); // render again in the new language
      void updateMailLanguage();
    },
    (error: unknown) => console.warn("language", error), // offline: keep the current language
  );
});
store.subscribe(scheduleRender);
typeLoader.onLoad(scheduleRender); // M86: previews waiting for their type

// Save pending edits before the page is hidden (tab switch, app switch, closing).
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    flushSave();
    flushResume();
  } else {
    requestSync();
    if (store.get().room?.group) void pollRound(); // M47: what the others did meanwhile
  }
  onVisibility();
});

document.addEventListener("keydown", onShortcutKey);

// M39: audio may only start in a user gesture (iOS: not on pointerdown, where some boards make their move).
for (const name of ["pointerup", "keydown"] as const) {
  document.addEventListener(name, () => store.get().feedback && unlockAudio(), { capture: true, passive: true });
}

// After the audio unlock: a key pressed while nothing has the focus goes to the board.
document.addEventListener("keydown", (e) => forwardKeyToBoard(e, boardFocusKey(store.get()) !== null && !overlayOpen()), { capture: true });

window.addEventListener("online", () => {
  void flushScoreQueue();
  requestSync();
});

if (auth) {
  auth.subscribe(onSession);
  const user = store.get().account.user;
  if (user) void loadProfile(user.id);
  void updateMailLanguage();
  void flushScoreQueue();
  requestSync();
  handleAuthCallback();
  // Another tab signed in or out.
  window.addEventListener("storage", (e) => {
    if (e.key === SESSION_KEY || e.key === null) auth?.reload();
  });
}

// M41: leaving the browser's full screen (Escape, back gesture) leaves the app's full screen as well.
watchBrowserFullscreen(
  () => {
    if (presentationOf(store.get()) === "full") playActions.exitFull();
  },
  scheduleRender, // the button "hide browser bars" comes and goes
);

startRouter(enterAddress);

// Offline support only in production builds; in development it would serve stale files.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch((error: unknown) => console.warn("service worker", error));
}

void loadSavedThemes();
void loadSharedKeys();
scheduleRender();
