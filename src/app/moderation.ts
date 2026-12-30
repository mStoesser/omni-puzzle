// The moderation page: reports and the plan for the puzzle of the day.

import { backend } from "../backend.ts";
import { apiErrorText } from "../core/api.ts";
import * as chains from "../core/chains.ts";
import * as dailies from "../core/daily.ts";
import { publishedImageUrl } from "../core/images.ts";
import { fetchModerationQueue, hideChain, hidePuzzle, releaseChain, releasePuzzle, resetUsername, setBanned } from "../core/moderation.ts";
import type { ModerationItem } from "../core/moderation.ts";
import { withdrawPublication } from "../core/published.ts";
import type { Route } from "../core/router.ts";
import * as scores from "../core/scores.ts";
import * as roomsApi from "../rooms/published.ts";
import type { DailyPlanModel, ModerationViewModel } from "../ui/views/moderation.ts";
import { loadProfile } from "./account.ts";
import { api, fail, isCurrent, patch, store } from "./context.ts";

function setModeration(change: Partial<ModerationViewModel>) {
  store.set((state) => (state.moderation ? { ...state, moderation: { ...state.moderation, ...change } } : state));
}

export async function openModeration(route: Route & { name: "moderation" }) {
  if (!api) return fail(route, { text: "accountUnavailable" });
  const plan: DailyPlanModel = { status: "loading", days: [], busy: false, message: null };
  patch({ moderation: { status: "loading", items: [], message: null, busy: false, confirmDelete: null, plan } });
  const { account } = store.get();
  if (account.user && !account.profile) await loadProfile(account.user.id);
  if (!isCurrent(route) || !store.get().account.profile?.isModerator) return;
  await Promise.all([loadModerationQueue(), loadDailyPlan()]);
}

// Puzzle of the day (M26): moderators plan today and the next 14 days.

function setPlan(change: Partial<DailyPlanModel>) {
  store.set((state) => (state.moderation ? { ...state, moderation: { ...state.moderation, plan: { ...state.moderation.plan, ...change } } } : state));
}

async function loadDailyPlan() {
  try {
    setPlan({ status: "idle", days: await dailies.fetchDailyPlan(api!) });
  } catch (error) {
    console.warn("daily plan", error);
    setPlan({ status: "error", message: { tone: "error", text: apiErrorText(error) } });
  }
}

/** Runs one planning action, then reloads the plan. */
async function planTask(action: () => Promise<void>): Promise<boolean> {
  if (!api || store.get().moderation?.plan.busy) return false;
  setPlan({ busy: true, message: null });
  try {
    await action();
    await loadDailyPlan();
    setPlan({ busy: false, message: { tone: "ok", text: "moderationDone" } });
    return true;
  } catch (error) {
    console.warn("daily plan", error);
    setPlan({ busy: false, message: { tone: "error", text: dailies.planErrorText(error) } });
    return false;
  }
}

async function loadModerationQueue() {
  try {
    setModeration({ status: "idle", items: await fetchModerationQueue(api!) });
  } catch (error) {
    console.warn("moderation", error);
    setModeration({ status: "error", message: { tone: "error", text: apiErrorText(error) } });
  }
}

/** Runs one moderator action, then reloads the queue. */
async function moderate(action: () => Promise<void>) {
  if (!api || store.get().moderation?.busy) return;
  setModeration({ busy: true, message: null, confirmDelete: null });
  try {
    await action();
    await loadModerationQueue();
    setModeration({ busy: false, message: { tone: "ok", text: "moderationDone" } });
  } catch (error) {
    console.warn("moderation", error);
    setModeration({ busy: false, message: { tone: "error", text: apiErrorText(error) } });
  }
}

export const moderationActions = {
  release: (item: ModerationItem) =>
    void moderate(() => ({ chain: releaseChain, room: roomsApi.releaseRoom, puzzle: releasePuzzle })[item.kind](api!, item.id)),
  hide: (item: ModerationItem) => void moderate(() => ({ chain: hideChain, room: roomsApi.hideRoom, puzzle: hidePuzzle })[item.kind](api!, item.id)),
  askDelete: (id: string | null) => setModeration({ confirmDelete: id, message: null }),
  remove: (item: ModerationItem) =>
    void moderate(() => ({ chain: chains.withdrawChain, room: roomsApi.withdrawRoom, puzzle: withdrawPublication })[item.kind](api!, item.id)),
  setBanned: (userId: string, ban: boolean) => void moderate(() => setBanned(api!, userId, ban)),
  resetName: (userId: string) => void moderate(() => resetUsername(api!, userId)),
  clearScores: (userId: string) => void moderate(() => scores.clearScores(api!, userId)),
  imageUrl: (puzzleId: string, key: string) => (backend ? publishedImageUrl(backend.url, puzzleId, key) : null),
  planDaily: async (day: string, link: string) => {
    const id = chains.puzzleIdFromLink(link);
    if (!id) {
      setPlan({ message: { tone: "error", text: "chainLinkInvalid" } });
      return false;
    }
    return planTask(() => dailies.planDaily(api!, day, id));
  },
  unplanDaily: (day: string) => void planTask(() => dailies.unplanDaily(api!, day)),
};
