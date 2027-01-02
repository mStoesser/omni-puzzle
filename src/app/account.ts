// Account: signing in and out, profile, own publications.

import {
  PASSWORD_MIN,
  accountErrorText,
  deleteAccount,
  fetchProfile,
  renameUser,
  usernameAvailable,
  usernameProblem,
} from "../core/account.ts";
import type { UsernameProblem } from "../core/account.ts";
import { ApiError, apiErrorText } from "../core/api.ts";
import type { Session } from "../core/auth.ts";
import * as chains from "../core/chains.ts";
import { PUBLISH } from "../core/publish.ts";
import { listOwnPublications, updatePublication, withdrawPublication } from "../core/published.ts";
import { formatRoute } from "../core/router.ts";
import { language, t } from "../i18n/t.ts";
import type { MessageKey } from "../i18n/t.ts";
import { typeInfos } from "../puzzles/index.ts";
import * as roomsApi from "../rooms/published.ts";
import type { AccountMessage, AccountViewModel } from "../ui/views/account.ts";
import { openChainEditor } from "./chain-editor.ts";
import { loadChainReport, setChain } from "./chains.ts";
import { InputProblem, api, auth, patch, storage, store } from "./context.ts";
import { loadDaily } from "./daily.ts";
import { loadAccountDays } from "./stats.ts";
import { flushScoreQueue, loadLeaderboard } from "./leaderboard.ts";
import { loadPublishedKeys } from "./library.ts";
import { loadReaction, setPublished } from "./published.ts";
import { OWNER_KEY, requestSync, resolveSync, runSync, setSync, syncTimer } from "./sync.ts";

export function setAccount(change: Partial<AccountViewModel>) {
  store.set((state) => ({ ...state, account: { ...state.account, ...change } }));
}

export function resetAccountForm() {
  const { account } = store.get();
  if (account.message || account.confirmDelete || account.mode !== "signIn" || account.editingPublication || account.confirmWithdraw || account.panel) {
    setAccount({ message: null, confirmDelete: false, mode: "signIn", editingPublication: null, confirmWithdraw: null, panel: null });
  }
}

export async function loadPublications() {
  const userId = store.get().account.user?.id;
  if (!api || !userId) return;
  try {
    const [list, ownChains, ownRooms] = await Promise.all([
      listOwnPublications(api, userId),
      chains.listOwnChains(api, userId),
      roomsApi.listOwnRooms(api, userId),
    ]);
    const publications = list.map((p) => {
      const type = typeInfos.get(p.type);
      return { ...p, typeName: type ? t(type.name) : p.type };
    });
    if (store.get().account.user?.id === userId) setAccount({ publications, chains: ownChains, rooms: ownRooms });
  } catch (error) {
    console.warn("publications", error);
    if (store.get().account.user?.id === userId) {
      setAccount({ publications: [], chains: [], rooms: [], message: { tone: "error", text: apiErrorText(error) } });
    }
  }
}

const USERNAME_TEXT: Record<UsernameProblem, MessageKey> = {
  "too-short": "usernameTooShort",
  "too-long": "usernameTooLong",
  "invalid-chars": "usernameInvalidChars",
};

function checkUsername(name: string) {
  const problem = usernameProblem(name);
  if (problem) throw new InputProblem(USERNAME_TEXT[problem]);
}

function checkPassword(password: string) {
  if (password.length < PASSWORD_MIN) throw new InputProblem("authWeakPassword");
}

/** Runs one account action at a time; its result or error becomes the message. */
async function accountTask(task: () => Promise<AccountMessage | null>): Promise<boolean> {
  if (store.get().account.busy) return false;
  setAccount({ busy: true, message: null });
  try {
    setAccount({ busy: false, message: await task() });
    return true;
  } catch (error) {
    if (!(error instanceof InputProblem)) console.warn(error);
    const text = error instanceof InputProblem ? error.text : accountErrorText(error);
    setAccount({ busy: false, message: { tone: "error", text } });
    return false;
  }
}

// Mail links come back to the app itself; the URL fragment then carries the tokens instead of a route.
function authRedirect() {
  return `${location.origin}${location.pathname}`;
}

export function onSession(session: Session | null) {
  const { account } = store.get();
  const user = session?.user ?? null;
  if (user?.id === account.user?.id) return;
  setAccount({ user, profile: null, confirmDelete: false, publications: null, chains: null, rooms: null, editingPublication: null, confirmWithdraw: null, panel: null });
  if (user) void loadProfile(user.id);
  if (user) void updateMailLanguage();
  const { route } = store.get();
  if (user && route.name === "account") void loadPublications();
  if (user && route.name === "library") void loadPublishedKeys(); // M35: "In der Galerie" is the account's
  // The draft belongs to the account that started it.
  patch({ chainEditor: null });
  if (route.name === "chainNew") void openChainEditor(route);
  const chain = store.get().chain;
  if (chain) {
    setChain({ reported: null, report: null }, chain.chain.id);
    void loadChainReport();
  }
  const published = store.get().play?.published;
  if (published) {
    setPublished({ me: null }, published.id);
    void loadReaction();
    if (published.leaderboard) void loadLeaderboard(published.id); // "is me" depends on the user
  }
  if (route.name === "home" || route.name === "daily" || route.name === "stats") void loadDaily(); // solved and streak are the user's
  if (route.name === "daily" || route.name === "stats") void loadAccountDays();
  if (user) void flushScoreQueue();
  // Signing out keeps the device's data; it stays with that account until another one signs in (ownerDecision).
  setSync({ status: "off", lastSync: null, error: null, rejected: 0, rejectedRooms: 0 });
  if (user) requestSync();
  else clearTimeout(syncTimer);
}

// The account's mails (confirmation, password reset) are written in user_metadata.lang (M28).
let mailLanguageSent: string | null = null; // "<user id>:<lang>"; the token knows it only after its next refresh

export async function updateMailLanguage() {
  const user = store.get().account.user;
  if (!auth || !user) return;
  const lang = language();
  const key = `${user.id}:${lang}`;
  if (mailLanguageSent === key) return;
  if (!mailLanguageSent?.startsWith(`${user.id}:`) && auth.sessionLanguage() === lang) {
    mailLanguageSent = key;
    return;
  }
  try {
    await auth.updateLanguage(lang);
    mailLanguageSent = key;
  } catch (error) {
    console.warn("mail language", error); // tried again with the next session or language change
  }
}

export async function loadProfile(userId: string) {
  if (!api) return;
  try {
    const profile = await fetchProfile(api, userId);
    if (store.get().account.user?.id === userId) setAccount({ profile });
  } catch (error) {
    console.warn("profile", error);
  }
}

export const accountActions = {
  setMode: (mode: AccountViewModel["mode"]) => setAccount({ mode, message: null }),
  signIn: (email: string, password: string) =>
    accountTask(async () => {
      await auth!.signIn(email.trim(), password);
      return null;
    }),
  signUp: (username: string, email: string, password: string) =>
    accountTask(async () => {
      const name = username.trim();
      checkUsername(name);
      checkPassword(password);
      if (!(await usernameAvailable(api!, name))) throw new InputProblem("usernameTaken");
      if (await auth!.signUp(email.trim(), password, name, authRedirect(), language())) return { tone: "ok", text: "accountSignedIn" };
      setAccount({ mode: "signIn" });
      return { tone: "ok", text: "accountCheckMail" };
    }),
  requestReset: (email: string) =>
    accountTask(async () => {
      await auth!.requestPasswordReset(email.trim(), authRedirect());
      setAccount({ mode: "signIn" });
      return { tone: "ok", text: "accountResetSent" };
    }),
  setNewPassword: (password: string) =>
    accountTask(async () => {
      checkPassword(password);
      await auth!.updatePassword(password);
      setAccount({ mode: "signIn" });
      return { tone: "ok", text: "accountPasswordChanged" };
    }),
  rename: (username: string) =>
    accountTask(async () => {
      const { user, profile } = store.get().account;
      const name = username.trim();
      if (!user || !profile || name === profile.username) return null;
      checkUsername(name);
      await renameUser(api!, user.id, name);
      await loadProfile(user.id);
      return { tone: "ok", text: "accountRenamed" };
    }),
  signOut: () =>
    void accountTask(async () => {
      await auth!.signOut();
      return { tone: "ok", text: "accountSignedOut" };
    }),
  askDelete: (confirm: boolean) => setAccount({ confirmDelete: confirm, message: null }),
  editPublication: (id: string | null) => setAccount({ editingPublication: id, confirmWithdraw: null, message: null }),
  savePublication: (id: string, title: string, description: string) =>
    accountTask(async () => {
      const clean = title.trim();
      if (clean === "" || clean.length > PUBLISH.maxTitle) throw new InputProblem("publishInvalidTitle");
      if (description.trim().length > PUBLISH.maxDescription) throw new InputProblem("publishInvalidDescription");
      await updatePublication(api!, id, { title: clean, description: description.trim() });
      setAccount({ editingPublication: null });
      await loadPublications();
      return { tone: "ok", text: "myPublicationsSaved" };
    }),
  saveChain: (id: string, title: string, description: string) =>
    accountTask(async () => {
      const clean = title.trim();
      if (clean === "" || clean.length > chains.CHAIN.maxTitle) throw new InputProblem("chainInvalidTitle");
      if (description.trim().length > chains.CHAIN.maxDescription) throw new InputProblem("chainInvalidDescription");
      await chains.updateChain(api!, id, { title: clean, description: description.trim() });
      setAccount({ editingPublication: null });
      await loadPublications();
      return { tone: "ok", text: "myPublicationsSaved" };
    }),
  withdrawChain: (id: string) =>
    void accountTask(async () => {
      await chains.withdrawChain(api!, id);
      setAccount({ confirmWithdraw: null });
      await loadPublications();
      return { tone: "ok", text: "myChainsWithdrawn" };
    }),
  saveRoom: (id: string, title: string, description: string) =>
    accountTask(async () => {
      const clean = title.trim();
      if (clean === "" || clean.length > PUBLISH.maxTitle) throw new InputProblem("publishInvalidTitle");
      if (description.trim().length > PUBLISH.maxDescription) throw new InputProblem("publishInvalidDescription");
      await roomsApi.updateRoomPublication(api!, id, { title: clean, description: description.trim() });
      setAccount({ editingPublication: null });
      await loadPublications();
      return { tone: "ok", text: "myPublicationsSaved" };
    }),
  withdrawRoom: (id: string) =>
    void accountTask(async () => {
      await roomsApi.withdrawRoom(api!, id);
      setAccount({ confirmWithdraw: null });
      await loadPublications();
      return { tone: "ok", text: "myRoomsWithdrawn" };
    }),
  askWithdraw: (id: string | null) => setAccount({ confirmWithdraw: id, editingPublication: null, message: null }),
  withdraw: (id: string) =>
    void accountTask(async () => {
      await withdrawPublication(api!, id);
      setAccount({ confirmWithdraw: null });
      await loadPublications();
      return { tone: "ok", text: "myPublicationsWithdrawn" };
    }),
  openPanel: (panel: AccountViewModel["panel"]) => setAccount({ panel, message: null, editingPublication: null, confirmWithdraw: null }),
  syncNow: () => void runSync(),
  resolveSync: (choice: "merge" | "replace") => void resolveSync(choice),
  deleteAccount: () =>
    void accountTask(async () => {
      await deleteAccount(api!);
      // The device's data is no one's now: the next account to sign in takes it over without asking.
      await (await storage).putMeta(OWNER_KEY, null).catch(() => {});
      auth!.forget();
      return { tone: "ok", text: "accountDeleted" };
    }),
};

/** Handles the return from a confirmation or password-reset mail; true if the URL was such a link. */
export function handleAuthCallback(): boolean {
  const result = auth?.handleCallback(location.hash);
  if (!result) return false;
  history.replaceState(null, "", formatRoute({ name: "account" }));
  if (result.kind === "error") {
    setAccount({ message: { tone: "error", text: accountErrorText(new ApiError("invalid", 0, "", result.code)) } });
  } else if (result.type === "recovery") {
    setAccount({ mode: "newPassword", message: { tone: "ok", text: "accountChooseNewPassword" } });
  } else {
    setAccount({ message: { tone: "ok", text: result.type === "signup" ? "accountConfirmed" : "accountSignedIn" } });
  }
  return true;
}
