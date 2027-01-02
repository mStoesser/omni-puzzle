// From the state to the page.

import { html, nothing } from "lit-html";
import { backend } from "../backend.ts";
import type { PuzzleGroup } from "../core/puzzle-groups.ts";
import { formatRoute, takesMode } from "../core/router.ts";
import type { Route } from "../core/router.ts";
import { elapsedMs } from "../core/timer.ts";
import { language, t } from "../i18n/t.ts";
import { examplesIn, typeInfos } from "../puzzles/index.ts";
import { buildSheet, tabBar, topNav } from "../ui/components/nav.ts";
import type { NavSection } from "../ui/components/nav.ts";
import { shareDialog } from "../ui/components/share-dialog.ts";
import { shortcutsDialog } from "../ui/components/shortcuts-dialog.ts";
import { giveFeedback, unlockAudio } from "../ui/feedback.ts";
import { canHideBrowserBars } from "../ui/fullscreen.ts";
import { applyLanguage, storeLanguageChoice } from "../ui/language.ts";
import type { LanguageChoice } from "../ui/language.ts";
import { storeFeedback, storeShowTimer } from "../ui/play-settings.ts";
import { setTheme } from "../ui/theme.ts";
import type { ThemeChoice } from "../ui/theme.ts";
import { accountView } from "../ui/views/account.ts";
import { authorView } from "../ui/views/author.ts";
import { chainEditorView } from "../ui/views/chain-editor.ts";
import { chainView } from "../ui/views/chain.ts";
import { editorView } from "../ui/views/editor.ts";
import { galleryView } from "../ui/views/gallery.ts";
import { homeView, siteFooter } from "../ui/views/home.ts";
import { imprintView } from "../ui/views/imprint.ts";
import { libraryView } from "../ui/views/library.ts";
import { messageView } from "../ui/views/message.ts";
import { moderationView } from "../ui/views/moderation.ts";
import { canHint, playView } from "../ui/views/play.ts";
import type { PlayStats, Presentation } from "../ui/views/play.ts";
import { privacyView } from "../ui/views/privacy.ts";
import { statsView } from "../ui/views/stats.ts";
import { tutorialView } from "../ui/views/tutorial.ts";
import { roundJoinView } from "../ui/views/round-join.ts";
import { accountActions, updateMailLanguage } from "./account.ts";
import { authorActions, authorBackHref } from "./authors.ts";
import { chainEditorActions } from "./chain-editor.ts";
import { chainAccess, chainActions, chainBackHref, progressOf } from "./chains.ts";
import { api, auth, patch } from "./context.ts";
import { dailyNow, homeDaily } from "./daily.ts";
import { editorActions } from "./editor-actions.ts";
import { editorCheck } from "./editor.ts";
import { galleryActions, roomCardOf, searchGallery } from "./gallery.ts";
import { editorImages } from "./images.ts";
import { shortcutContext } from "./keyboard.ts";
import { leaderboardViewer } from "./leaderboard.ts";
import { libraryActions, libraryRoomsWithStatus, libraryWithStatus } from "./library.ts";
import { moderationActions } from "./moderation.ts";
import { playActions } from "./play-actions.ts";
import { exampleLevels } from "./play.ts";
import { isSolved } from "./progress.ts";
import { publishing } from "./publish.ts";
import { reactionAccess } from "./published.ts";
import { roomEditorActions, roomEditorModel } from "./room-editor.ts";
import { roomChunk } from "./room-loader.ts";
import { roomActions, roomModel } from "./room-play.ts";
import { roundJoinActions } from "./round.ts";
import { NO_PUBLISH, shareActions } from "./share.ts";
import type { AppState } from "./state.ts";
import { statsModel } from "./stats.ts";
import { syncApi } from "./sync.ts";
import { tutorialActions } from "./tutorial.ts";
import { toggleFavoriteType } from "./type-prefs.ts";

function view(state: AppState) {
  if (state.pending) return html`<p>${t("loading")}</p>`;
  if (state.error) return messageView(t(state.error.text), state.error.action, state.error.reload);
  switch (state.route.name) {
    case "home": {
      const listed = examplesIn(language());
      const solved = listed.filter((e) => isSolved(e.key));
      const gallery = api ? { newest: state.newest, solved: isSolved } : null;
      const model = {
        types: typeInfos.all(),
        examples: listed,
        solvedExamples: new Set(solved.map((e) => e.id)),
        account: { ...navAccount(state), username: state.account.user ? (state.account.profile?.username ?? null) : null },
        gallery,
        daily: homeDaily(state),
        typeSheet: state.typeSheet,
        group: state.homeGroup,
        prefs: state.typePrefs,
        resume: state.resume,
        rooms: (roomChunk?.escapeRoomExamples ?? [])
          .filter((e) => e.lang === language())
          .map((e) => {
            const first = e.doc.data.scenes.find((x) => x.id === e.doc.data.start)?.image;
            return {
              href: formatRoute({ name: "room", id: e.id }),
              title: e.doc.meta.title,
              picture: first && roomChunk ? roomChunk.drawnPicture(first) : null,
              status: state.roomStatus.get(e.id) ?? ("new" as const),
            };
          }),
      };
      return homeView(model, homeActions);
    }
    case "gallery":
      return state.gallery
        ? galleryView(state.gallery, typeInfos, isSolved, state.gallery.rooms.map((item) => roomCardOf(item, state)), galleryActions)
        : nothing;
    case "author":
      return state.author
        ? html`${authorView(state.author, state.author.id === state.account.user?.id, authorBackHref(), typeInfos, isSolved, state.author.rooms.items.map((item) => roomCardOf(item, state)), authorActions)}
          ${state.share ? shareDialog(state.share, shareActions, NO_PUBLISH) : nothing}`
        : nothing;
    case "moderation":
      if (!state.account.profile?.isModerator) {
        return state.account.user && !state.account.profile ? html`<p>${t("loading")}</p>` : messageView(t("moderationOnly"));
      }
      return state.moderation ? moderationView(state.moderation, typeInfos, moderationActions) : nothing;
    case "library":
      return html`${libraryView(libraryWithStatus(state), state.route.filter, state.libraryQuery, libraryActions, syncApi !== null && state.account.user !== null, libraryRoomsWithStatus(state))} ${siteFooter()}`;
    case "imprint":
      return imprintView();
    case "privacy":
      return privacyView(backend !== null);
    case "account": {
      const extras = {
        theme: state.theme,
        language: state.language,
        showTimer: state.showTimer,
        feedback: state.feedback,
        stats: { solved: [...state.progress.values()].filter((r) => r.solved).length, built: state.library?.length ?? 0 },
      };
      return accountView(auth ? state.account : null, auth ? accountActions : null, extras, profileActions);
    }
    case "stats":
      return statsView(statsModel(state), typeInfos);
    case "chain":
      if (state.route.step === null) {
        if (!state.chain) return nothing;
        return chainView(state.chain, progressOf(state.chain), chainAccess(state.chain, state.account.user), chainBackHref(), state.mode, typeInfos, chainActions);
      }
    // A step is played like a published puzzle.
    // falls through
    case "play":
    case "shared":
    case "published":
    case "daily": {
      if (!state.play) return messageView(t("puzzleNotFound"));
      if (state.tutorial) return tutorialView(state.tutorial, editorImages, tutorialActions);
      const { published, daily } = state.play;
      let play = published
        ? {
            ...state.play,
            published: { ...published, access: reactionAccess(published, state.account.user), viewer: leaderboardViewer(published, state) },
          }
        : state.play;
      if (daily) {
        // The streak only shows for today's puzzle; after midnight the open puzzle may be yesterday's.
        const now = dailyNow(state);
        play = { ...play, daily: now?.day === daily.day ? { ...daily, streak: now.streak } : daily };
      }
      if (play.origin === "example" && state.route.name === "play") play = { ...play, levels: exampleLevels(state, state.route.id) };
      const presentation = presentationOf(state);
      play = { ...play, presentation, canHideBrowserBars: presentation !== "standard" && canHideBrowserBars() };
      return html`${playView(play, playStats(state), playActions)}${state.share ? shareDialog(state.share, shareActions, NO_PUBLISH) : nothing}`;
    }
    case "room":
      return state.room && roomChunk ? roomChunk.roomView(roomModel(state, state.room), roomActions) : nothing;
    case "round":
      if (state.roundJoin) return roundJoinView(state.roundJoin, roundJoinActions);
    // falls through: in the round, the room is played like a published one
    case "publishedRoom":
    case "sharedRoom":
      if (!state.room || !roomChunk) return nothing;
      return html`${roomChunk.roomView(roomModel(state, state.room), roomActions)}${state.share ? shareDialog(state.share, shareActions, NO_PUBLISH) : nothing}`;
    case "roomEdit":
      if (!roomChunk || !state.roomEditor) return nothing;
      return state.room?.test
        ? roomChunk.roomView(roomModel(state, state.room), roomActions)
        : roomChunk.roomEditorView(roomEditorModel(state, state.roomEditor), roomEditorActions);
    case "chainNew":
      return chainEditorView(state.chainEditor, state.account.user !== null, typeInfos, chainEditorActions);
    case "new":
    case "edit": {
      const editor = state.editor;
      if (!editor) return messageView(t("unknownType"));
      return editorView(
        {
          type: editor.type,
          session: editor.session,
          share: state.share,
          publishing: publishing(state),
          username: state.account.profile?.username ?? null,
          publish: state.publish,
          images: editorImages,
          lang: editor.lang,
          description: editor.description,
          result: editor.result,
          ...(editor.theme ? { theme: editor.theme } : {}),
          ...(editor.themeNotice ? { themeNotice: editor.themeNotice } : {}),
          savedThemes: state.savedThemes,
          solution: state.solution,
          testPlay: state.play?.origin === "test" ? playView(state.play, playStats(state), playActions, { embedded: true }) : null,
          ...editorCheck(editor),
        },
        editorActions,
      );
    }
  }
}

function playStats(state: AppState): PlayStats {
  const record = state.play?.progressKey ? state.progress.get(state.play.progressKey) : undefined;
  return {
    bestMoves: record?.solved ? record.bestMoves : null,
    bestTimeMs: record?.solved ? (record.bestTimeMs ?? null) : null,
    timeMs: state.play ? elapsedMs(state.play.timer, performance.now()) : 0,
    showTimer: state.showTimer,
  };
}

/** Navigation section of a route; null = focus mode (play, editor) without navigation. */
export function navSection(route: Route): NavSection | "focus" {
  switch (route.name) {
    case "home":
    case "gallery":
    case "library":
    case "account":
      return route.name;
    case "author":
      return "gallery";
    case "stats":
      return "account";
    case "chain":
      return route.step === null ? "gallery" : "focus";
    case "play":
    case "shared":
    case "published":
    case "daily":
    case "new":
    case "edit":
    case "room":
    case "roomEdit":
    case "publishedRoom":
    case "sharedRoom":
    case "round":
      return "focus";
    case "imprint":
    case "privacy":
    case "moderation":
    case "chainNew":
      return null;
  }
}

function navAccount(state: AppState) {
  const { user, profile } = state.account;
  return { initial: user && profile ? profile.username.slice(0, 1).toUpperCase() : null };
}

const profileActions = {
  setTheme: (theme: ThemeChoice) => {
    setTheme(theme);
    patch({ theme });
  },
  setLanguage: async (choice: LanguageChoice) => {
    try {
      await applyLanguage(choice);
    } catch (error) {
      console.warn("language", error);
      patch({ notice: "languageUnavailable" }); // offline and never loaded: the language stays
      return;
    }
    storeLanguageChoice(choice);
    patch({ language: choice }); // renders everything again in the new language
    void updateMailLanguage();
  },
  setShowTimer: (show: boolean) => {
    storeShowTimer(show);
    patch({ showTimer: show });
  },
  setFeedback: (on: boolean) => {
    storeFeedback(on);
    patch({ feedback: on });
    if (on) {
      unlockAudio(); // this tap is a user gesture
      giveFeedback("move"); // what it sounds and feels like
    }
  },
};

const homeActions = {
  openType: (id: string) => patch({ typeSheet: id }),
  closeType: () => patch({ typeSheet: null }),
  openBuild: (group: PuzzleGroup | null) => patch({ buildSheet: true, buildGroup: group }),
  selectGroup: (group: PuzzleGroup | null) => patch({ homeGroup: group }),
  toggleFavorite: toggleFavoriteType,
  search: searchGallery,
};

const navActions = {
  openBuild: () => patch({ buildSheet: true, buildGroup: null }),
  selectBuildGroup: (group: PuzzleGroup | null) => patch({ buildGroup: group }),
  closeBuild: () => patch({ buildSheet: false }),
};

export function page(state: AppState) {
  const section = navSection(state.route);
  const content = html`
    ${state.storageNotice ? html`<p class="notice page-notice" role="alert">${t(state.storageNotice)}</p>` : nothing}
    ${state.notice ? html`<p class="notice page-notice" role="alert">${t(state.notice)}</p>` : nothing}
    ${view(state)}
  `;
  if (section === "focus") {
    const context = state.shortcuts ? shortcutContext(state) : null;
    const full = presentationOf(state) !== "standard" || state.room !== null;
    return html`<div class="page focus ${full ? "full" : ""}">
      ${content}
      ${context ? shortcutsDialog(context, state.play?.session.type.controls?.undo !== false, state.play !== null && canHint({ ...state.play, presentation: presentationOf(state) }), () => patch({ shortcuts: false })) : nothing}
    </div>`;
  }
  const account = navAccount(state);
  const wide = state.route.name === "home" || state.route.name === "gallery" || state.route.name === "author";
  return html`<div class="with-tabbar">
    ${topNav(section, api !== null, account, navActions.openBuild, searchGallery)}
    <div class="page ${wide ? "wide" : ""}">${content}</div>
    ${tabBar(section, api !== null, navActions.openBuild)}
    ${state.buildSheet ? buildSheet(typeInfos.all(), state.buildGroup, navActions.selectBuildGroup, navActions.closeBuild) : nothing}
  </div>`;
}

export function pageTitle(state: AppState): string {
  const { route } = state;
  const part =
    state.play?.title ||
    state.room?.doc.meta.title ||
    (route.name === "roomEdit" ? state.roomEditor?.doc.meta.title : "") ||
    (route.name === "library" ? t("library")
    : route.name === "gallery" ? t("gallery")
    : route.name === "author" && state.author ? state.author.name
    : route.name === "moderation" ? t("moderation")
    : route.name === "imprint" ? t("imprint")
    : route.name === "privacy" ? t("privacy")
    : route.name === "account" ? t("account")
    : route.name === "stats" ? t("statsTitle")
    : route.name === "chain" && state.chain ? state.chain.chain.title
    : route.name === "chainNew" ? t("chainEditorTitle")
    : (route.name === "new" || route.name === "edit") && state.editor ? t(state.editor.type.name)
    : "");
  return part ? `${part} – ${t("appTitle")}` : t("appTitle");
}

/**
 * M41: full screen for a puzzle route with `mode=full`, M42: escape mode with `mode=escape` (the router keeps it off
 * chains); never in test play, and not on a chain's overview.
 */
export function presentationOf(state: AppState): Presentation {
  const { route, play, mode } = state;
  if (mode === null || !play || play.origin === "test" || !takesMode(route)) return "standard";
  return route.name === "chain" && route.step === null ? "standard" : mode;
}
