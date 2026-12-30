// The solver in its own thread (M53), so the board stays responsive while it searches. Uses only the DOM-free rules.

import type { SolveResult } from "../core/types.ts";
import { rulesRegistry } from "../puzzles/rules.ts";

export type HintRequest = { type: string; data: unknown; state: unknown; maxNodes: number };
export type HintReply = SolveResult<unknown> | { status: "failed" };

// The tsconfig has the DOM's globals, not a worker's; in a worker `self.postMessage` takes just the message.
const worker = self as unknown as { postMessage(message: HintReply): void; onmessage: ((e: MessageEvent<HintRequest>) => void) | null };

worker.onmessage = ({ data: request }) => {
  let reply: HintReply;
  try {
    reply = rulesRegistry.get(request.type)?.solve?.(request.data, { maxNodes: request.maxNodes }, request.state) ?? { status: "failed" };
  } catch (error) {
    console.warn("hint", error);
    reply = { status: "failed" };
  }
  worker.postMessage(reply);
};
