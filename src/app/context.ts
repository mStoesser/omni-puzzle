// The ground every app module stands on: store, storage, backend access. Imports no other app module except types, so it is
// always evaluated first (the other modules may import each other, but only use that inside functions).

import { backend } from "../backend.ts";
import { createApi } from "../core/api.ts";
import { createAuth } from "../core/auth.ts";
import type { KeyValueStore } from "../core/auth.ts";
import * as dailies from "../core/daily.ts";
import { parseAddress } from "../core/router.ts";
import type { Route } from "../core/router.ts";
import { memoryStorage, openStorage } from "../core/storage.ts";
import { TYPE_PREFS_KEY, parseTypePrefs } from "../core/type-prefs.ts";
import type { Storage } from "../core/storage.ts";
import { createStore } from "../core/store.ts";
import type { MessageKey } from "../i18n/t.ts";
import { readLanguageChoice, startLanguage } from "../ui/language.ts";
import { readFeedback, readShowTimer } from "../ui/play-settings.ts";
import { readTheme } from "../ui/theme.ts";
import type { AppState, ErrorInfo } from "./state.ts";

// Accounts only exist with a configured backend (src/backend.ts).
export const browserStore: KeyValueStore = {
  get: (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set: (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      console.warn("localStorage unavailable", error);
    }
  },
  remove: (key) => {
    try {
      localStorage.removeItem(key);
    } catch {
      // nothing stored
    }
  },
};

export const auth = backend ? createAuth(backend, { store: browserStore }) : null;
export const DAILY_DAYS_KEY = "raetsel-daily-days";
export const api = backend && auth ? createApi(backend, { accessToken: auth.accessToken }) : null;

// Before anything is rendered or formatted: texts follow the chosen language from the start. Only that language's
// texts are downloaded (a chunk of their own); the app waits for them here.
await startLanguage(readLanguageChoice());

export const store = createStore<AppState>({
  route: parseAddress(location.hash).route,
  mode: null, // set by the router on start
  pending: false,
  error: null,
  notice: null,
  storageNotice: null,
  play: null,
  tutorial: null,
  editor: null,
  share: null,
  publish: null,
  library: null,
  progress: new Map(),
  account: {
    user: auth?.session()?.user ?? null,
    profile: null,
    mode: "signIn",
    busy: false,
    message: null,
    confirmDelete: false,
    publications: null,
    chains: null,
    rooms: null,
    editingPublication: null,
    confirmWithdraw: null,
    panel: null,
    sync: { status: "off", lastSync: null, error: null, rejected: 0, rejectedRooms: 0 },
  },
  gallery: null,
  author: null,
  fromAuthor: null,
  newest: [],
  moderation: null,
  chain: null,
  chainEditor: null,
  buildSheet: false,
  buildGroup: null,
  homeGroup: null,
  typePrefs: parseTypePrefs(browserStore.get(TYPE_PREFS_KEY)),
  typeSheet: null,
  theme: readTheme(),
  language: readLanguageChoice(),
  daily: "loading",
  dailyPreview: null,
  dailyDays: dailies.parseLocalDays(browserStore.get(DAILY_DAYS_KEY)),
  savedThemes: [],
  solution: null,
  shortcuts: false,
  showTimer: readShowTimer(),
  feedback: readFeedback(),
  publishedKeys: null,
  sharedKeys: [],
  resume: null,
  room: null,
  roomEditor: null,
  libraryRooms: null,
  roundJoin: null,
  roomStatus: new Map(),
  accountDays: null,
  wonRooms: 0,
  roomCardStatus: new Map(),
  libraryQuery: "",
});

export const storage: Promise<Storage> = openStorage({
  blocked: () => patch({ storageNotice: "storageBlocked" }),
  versionChange: () => patch({ storageNotice: "storageOutdated" }),
})
  .then((opened) => {
    if (store.get().storageNotice === "storageBlocked") patch({ storageNotice: null });
    return opened;
  })
  .catch((error: unknown) => {
    console.warn("IndexedDB unavailable, nothing will be saved", error);
    return memoryStorage();
  });

export function patch(change: Partial<AppState>) {
  store.set((state) => ({ ...state, ...change }));
}

/** Async results only apply while their route is still active. */
export function isCurrent(route: Route) {
  return store.get().route === route;
}

export function now() {
  return new Date().toISOString();
}

export function fail(route: Route, error: ErrorInfo) {
  if (isCurrent(route)) patch({ pending: false, error });
}

/** Rejected input, reported like a server error. */
export class InputProblem extends Error {
  readonly text: MessageKey;

  constructor(text: MessageKey) {
    super(text);
    this.text = text;
  }
}
