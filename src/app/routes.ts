// Entering a route: what is saved on the way out and loaded on the way in.

import { formatRoute, takesMode } from "../core/router.ts";
import type { Address, Mode, Route } from "../core/router.ts";
import { showBrowserBars } from "../ui/fullscreen.ts";
import { loadPublications, resetAccountForm } from "./account.ts";
import { openAuthor } from "./authors.ts";
import { openChainEditor } from "./chain-editor.ts";
import { openChain } from "./chains.ts";
import { patch, store } from "./context.ts";
import { loadDaily, openDaily } from "./daily.ts";
import { newEditor, openEditor } from "./editor.ts";
import { fullScreen } from "./full-screen.ts";
import { loadNewest, openGallery } from "./gallery.ts";
import { loadLibrary } from "./library.ts";
import { openModeration } from "./moderation.ts";
import { openPlay, openShared } from "./play.ts";
import { openPublished } from "./published.ts";
import { flushResume } from "./resume.ts";
import { flushRoomSave, openRoomEditor } from "./room-editor.ts";
import { loadRoomStatus, openPublishedRoom, openRoom, openSharedRoom } from "./room-play.ts";
import { openRound } from "./round.ts";
import { flushSave } from "./saving.ts";
import { openStats } from "./stats.ts";

export function enterAddress({ route, mode }: Address) {
  const state = store.get();
  fullScreen.leaving = false;
  if (mode === null) {
    fullScreen.pushed = false;
    showBrowserBars();
  }
  // Only the mode changed (M41): the same puzzle and attempt, no reload.
  if (state.play && takesMode(route) && formatRoute(route) === formatRoute(state.route)) {
    if (mode !== state.mode) fullScreen.focusNext = mode !== null ? "board" : "button";
    patch({ mode });
    return;
  }
  fullScreen.pushed = false;
  enterRoute(route, mode);
}

function enterRoute(route: Route, mode: Mode | null) {
  const previous = store.get().route;
  flushSave();
  flushResume();
  flushRoomSave();
  patch({ route, mode, pending: false, error: null, notice: null, play: null, tutorial: null, room: null, roundJoin: null, share: null, publish: null, buildSheet: false, typeSheet: null, shortcuts: false, solution: null });
  if (route.name !== "account") resetAccountForm();
  switch (route.name) {
    case "home":
      patch({ fromAuthor: null });
      void loadNewest();
      void loadDaily();
      void loadRoomStatus();
      break;
    case "room":
      void openRoom(route);
      break;
    case "roomEdit":
      void openRoomEditor(route);
      break;
    case "publishedRoom":
      void openPublishedRoom(route);
      break;
    case "sharedRoom":
      void openSharedRoom(route);
      break;
    case "round":
      void openRound(route);
      break;
    case "daily":
      void openDaily(route);
      break;
    case "author":
      patch({ fromAuthor: route.id });
      void openAuthor(route);
      break;
    case "gallery":
      patch({ fromAuthor: null });
      void openGallery(route);
      break;
    case "moderation":
      void openModeration(route);
      break;
    case "account":
      patch({ author: null }); // the own page may change here
      void loadPublications();
      void loadLibrary(); // number of own puzzles
      break;
    case "stats":
      void openStats();
      break;
    case "published":
      void openPublished(route);
      break;
    case "library":
      // Switching the filter (M35) only replaces the route; the loaded library stays.
      if (previous.name !== "library" || store.get().library === null) {
        patch({ libraryQuery: "" });
        void loadLibrary();
      }
      break;
    case "play":
      void openPlay(route);
      break;
    case "shared":
      void openShared(route);
      break;
    case "new":
      void newEditor(route);
      break;
    case "edit":
      void openEditor(route);
      break;
    case "chain":
      void openChain(route);
      break;
    case "chainNew":
      void openChainEditor(route);
      break;
  }
}
