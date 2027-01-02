// Puzzle chains (M24): overview, steps, reports.

import { ApiError, apiErrorText } from "../core/api.ts";
import * as chains from "../core/chains.ts";
import { DEFAULT_FILTER } from "../core/gallery.ts";
import { hasReportedChain, reportChain } from "../core/moderation.ts";
import type { ReportReason } from "../core/moderation.ts";
import { fetchPublished } from "../core/published.ts";
import { formatAddress, formatRoute } from "../core/router.ts";
import type { Route } from "../core/router.ts";
import { t } from "../i18n/t.ts";
import type { MessageKey } from "../i18n/t.ts";
import type { ChainAccess, ChainViewModel } from "../ui/views/chain.ts";
import { backToList } from "./authors.ts";
import { api, fail, isCurrent, patch, store } from "./context.ts";
import { publishedImages } from "./images.ts";
import { openLeaderboard } from "./leaderboard.ts";
import { startPlay } from "./play.ts";
import { isSolved } from "./progress.ts";
import { countPlayOnce, loadReaction, publishedInfoOf } from "./published.ts";

/** Shown on the overview after a locked step was opened; set before redirecting, read when the overview loads. */
let chainNotice: MessageKey | null = null;

export function chainOverview(id: string) {
  return formatRoute({ name: "chain", id, step: null });
}

/** Back from a chain to the author page, or to the chain gallery with the filter the player came from. */
export function chainBackHref() {
  const filter = store.get().gallery?.filter;
  return backToList(formatRoute({ name: "gallery", filter: filter?.view === "chains" ? filter : { ...DEFAULT_FILTER, view: "chains" } }));
}

export function progressOf(model: ChainViewModel) {
  return chains.chainProgress(model.chain.steps, (step) => model.puzzles.has(step.puzzle), isSolved);
}

export function setChain(change: Partial<ChainViewModel>, id: string) {
  store.set((state) => (state.chain?.chain.id === id ? { ...state, chain: { ...state.chain, ...change } } : state));
}

/** The chain with its puzzles; the overview always reloads, steps reuse what the overview loaded. */
async function loadChain(id: string, reuse: boolean): Promise<ChainViewModel | null> {
  const cached = store.get().chain;
  if (reuse && cached?.chain.id === id) return cached;
  const chain = await chains.fetchChain(api!, id);
  if (!chain) return null;
  const puzzles = await chains.fetchStepPuzzles(api!, chain.steps.map((s) => s.puzzle));
  const keep = cached?.chain.id === id ? cached : null;
  const model: ChainViewModel = { chain, puzzles, reported: keep?.reported ?? null, report: null, notice: null };
  patch({ chain: model });
  return model;
}

export async function openChain(route: Route & { name: "chain" }) {
  if (!api) return fail(route, { text: "chainUnavailable" });
  // Steps always load their puzzle; the overview shows a loaded chain right away while reloading it.
  if (route.step !== null || store.get().chain?.chain.id !== route.id) patch({ pending: true });
  try {
    const model = await loadChain(route.id, route.step !== null);
    if (!isCurrent(route)) return;
    if (!model) return fail(route, { text: "chainNotFound" });
    if (route.step === null) {
      patch({ pending: false });
      setChain({ notice: chainNotice }, route.id);
      chainNotice = null;
      countPlayOnce(route.id, chains.registerChainPlay);
      void loadChainReport();
      return;
    }
    await openChainStep(route, model);
  } catch (error) {
    console.warn("chain", error);
    fail(route, { text: apiErrorText(error) });
  }
}

/** Plays step `route.step` like a published puzzle; locked or unavailable steps lead back to the overview. */
async function openChainStep(route: Route & { name: "chain" }, model: ChainViewModel) {
  const index = route.step! - 1;
  const progress = progressOf(model);
  const step = model.chain.steps[index];
  const back = () => {
    chainNotice = step && progress.states[index] === "locked" ? "chainLockedRedirect" : null;
    location.replace(formatAddress({ name: "chain", id: route.id, step: null }, store.get().mode));
  };
  if (!step || !chains.isUnlocked(progress, index)) return back();
  const puzzle = await fetchPublished(api!, step.puzzle);
  if (!isCurrent(route)) return;
  if (!puzzle || puzzle.hidden) return back();
  const published = publishedInfoOf(puzzle);
  const extra = { title: puzzle.title, published, backHref: chainOverview(route.id), images: publishedImages(puzzle.id) };
  if (!(await startPlay(route, puzzle.doc, "published", extra))) return;
  // After solving: the next available step, or the closing screen on the overview.
  const following = model.chain.steps.findIndex((s, i) => i > index && model.puzzles.has(s.puzzle));
  const next =
    following === -1
      ? { href: chainOverview(route.id), title: model.chain.title, label: t("chainFinale") }
      : {
          href: formatRoute({ name: "chain", id: route.id, step: following + 1 }),
          title: model.puzzles.get(model.chain.steps[following]!.puzzle)!.title,
          label: t("chainNextStep", { index: following + 1 }),
        };
  store.set((state) =>
    state.play
      ? { ...state, play: { ...state.play, level: { index: index + 1, total: model.chain.steps.length }, next, chain: { story: step.text } } }
      : state,
  );
  countPlayOnce(puzzle.id);
  void loadReaction();
  openLeaderboard();
}

export function chainAccess(model: ChainViewModel, user: { id: string } | null): ChainAccess {
  if (model.chain.hidden) return "hidden";
  if (!user) return "signed-out";
  if (model.chain.authorId === user.id) return "own";
  return model.reported === null ? "loading" : "yes";
}

export async function loadChainReport() {
  const { chain, account } = store.get();
  if (!api || !chain || !account.user || chain.reported !== null) return;
  try {
    setChain({ reported: await hasReportedChain(api, account.user.id, chain.chain.id) }, chain.chain.id);
  } catch (error) {
    console.warn("chain report", error);
  }
}

async function sendChainReport(reason: ReportReason, comment: string) {
  const { chain, account } = store.get();
  if (!api || !chain?.report || !account.user || chain.report.state !== "form") return;
  const id = chain.chain.id;
  setChain({ report: { state: "busy", error: null } }, id);
  try {
    await reportChain(api, account.user.id, id, reason, comment);
    setChain({ report: { state: "done", error: null }, reported: true }, id);
  } catch (error) {
    console.warn("chain report", error);
    const already = error instanceof ApiError && error.kind === "conflict";
    setChain({ report: { state: "form", error: already ? "chainReportAlready" : apiErrorText(error) } }, id);
  }
}

export const chainActions = {
  openReport: () => {
    const chain = store.get().chain;
    if (chain && chain.reported === false) setChain({ report: { state: "form", error: null } }, chain.chain.id);
  },
  report: {
    send: (reason: ReportReason, comment: string) => void sendChainReport(reason, comment),
    close: () => {
      const chain = store.get().chain;
      if (chain) setChain({ report: null }, chain.chain.id);
    },
  },
};
