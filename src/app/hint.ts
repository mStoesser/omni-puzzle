// Hints while playing (M53): the solver searches from the current state and makes the next move.

import * as session from "../core/session.ts";
import type { MessageKey } from "../i18n/t.ts";
import { t } from "../i18n/t.ts";
import { canHint } from "../ui/views/play.ts";
import type { PlayViewModel } from "../ui/views/play.ts";
import { store } from "./context.ts";
import type { HintReply, HintRequest } from "./hint-worker.ts";
import { updateSession } from "./play.ts";
import { presentationOf } from "./view.ts";

const MAX_NODES = 200_000;
/** After this the worker is stopped: on a slow phone some positions take too long. */
const MAX_MS = 10_000;

function setHint(hint: PlayViewModel["hint"]) {
  store.set((state) => (state.play ? { ...state, play: { ...state.play, hint } } : state));
}

/** One worker per question: it can be stopped, and starting one is cheap next to searching. */
function ask(request: HintRequest): Promise<HintReply | { status: "timeout" }> {
  return new Promise((resolve) => {
    const worker = new Worker(new URL("./hint-worker.ts", import.meta.url), { type: "module" });
    const finish = (reply: HintReply | { status: "timeout" }) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(reply);
    };
    const timer = setTimeout(() => finish({ status: "timeout" }), MAX_MS);
    worker.onmessage = (e: MessageEvent<HintReply>) => finish(e.data);
    worker.onerror = (e) => {
      console.warn("hint", e.message);
      finish({ status: "failed" });
    };
    worker.postMessage(request);
  });
}

const PROBLEM: Record<"unsolvable" | "aborted" | "timeout" | "failed", MessageKey> = {
  unsolvable: "hintDeadEnd",
  aborted: "hintTooHard",
  timeout: "hintTooHard",
  failed: "hintFailed",
};

export async function askHint() {
  const { play, account } = store.get();
  if (!play || !canHint({ ...play, presentation: presentationOf(store.get()) }) || play.hint?.busy) return;
  const before = play.session;
  if (before.solved) return;
  // The attempt is out of the leaderboard from then on, so ask first – only those who could enter it.
  const published = play.published;
  const ranked = published?.leaderboard && account.user && published.authorId !== account.user.id;
  if (ranked && !play.hinted && !confirm(t("hintRankedAsk"))) return;
  setHint({ busy: true, message: null });
  const reply = await ask({ type: before.type.id, data: before.data, state: session.currentState(before), maxNodes: MAX_NODES });
  const current = store.get().play;
  if (!current || current.session.data !== before.data) return; // another puzzle by now
  if (current.session !== before) return setHint(null); // the player moved on meanwhile
  if (reply.status !== "solved") return setHint({ busy: false, message: PROBLEM[reply.status] });
  const [move] = reply.moves;
  if (move === undefined) return setHint(null);
  updateSession((s) => session.dispatch(s, move), { hinted: true });
}
