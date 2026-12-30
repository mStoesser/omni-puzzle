// Building and publishing a chain (M24).

import { apiErrorText } from "../core/api.ts";
import * as chains from "../core/chains.ts";
import type { ChainDraft } from "../core/chains.ts";
import { listOwnPublications } from "../core/published.ts";
import type { Route } from "../core/router.ts";
import type { MessageKey } from "../i18n/t.ts";
import type { ChainEditorModel } from "../ui/views/chain-editor.ts";
import { chainOverview } from "./chains.ts";
import { api, fail, patch, store } from "./context.ts";

function setChainEditor(change: Partial<ChainEditorModel>) {
  store.set((state) => (state.chainEditor ? { ...state, chainEditor: { ...state.chainEditor, ...change } } : state));
}

function editDraft(change: (draft: ChainDraft) => ChainDraft) {
  store.set((state) =>
    state.chainEditor ? { ...state, chainEditor: { ...state.chainEditor, draft: change(state.chainEditor.draft), error: null } } : state,
  );
}

export async function openChainEditor(route: Route & { name: "chainNew" }) {
  if (!api) return fail(route, { text: "chainUnavailable" });
  const userId = store.get().account.user?.id;
  if (!userId) return;
  if (!store.get().chainEditor) {
    patch({ chainEditor: { draft: chains.EMPTY_DRAFT, own: null, checking: false, addError: null, publishing: false, error: null } });
  }
  try {
    const own = (await listOwnPublications(api, userId)).filter((p) => !p.hidden);
    setChainEditor({ own: own.map((p) => ({ id: p.id, title: p.title, type: p.type })) });
  } catch (error) {
    console.warn("chain editor", error);
    setChainEditor({ own: [], addError: apiErrorText(error) });
  }
}

const ADD_TEXT: Record<chains.AddStepProblem, MessageKey> = { duplicate: "chainAlreadyAdded", full: "chainFull" };

function addDraftStep(step: chains.DraftStep): boolean {
  const editor = store.get().chainEditor;
  if (!editor) return false;
  const result = chains.addStep(editor.draft, step);
  if (typeof result === "string") {
    setChainEditor({ addError: ADD_TEXT[result] });
    return false;
  }
  setChainEditor({ draft: result, addError: null, error: null });
  return true;
}

export const chainEditorActions = {
  setField: (field: "title" | "description" | "outro", value: string) => editDraft((d) => ({ ...d, [field]: value })),
  setStepText: (index: number, text: string) => editDraft((d) => chains.setStepText(d, index, text)),
  move: (index: number, delta: -1 | 1) => editDraft((d) => chains.moveStep(d, index, delta)),
  remove: (index: number) => editDraft((d) => chains.removeStep(d, index)),
  addOwn: (puzzleId: string) => {
    const own = store.get().chainEditor?.own?.find((p) => p.id === puzzleId);
    if (own) addDraftStep({ puzzle: own.id, title: own.title, type: own.type, text: "" });
  },
  addLink: async (text: string): Promise<boolean> => {
    const editor = store.get().chainEditor;
    if (!api || !editor || editor.checking) return false;
    const id = chains.puzzleIdFromLink(text);
    if (!id) {
      setChainEditor({ addError: "chainLinkInvalid" });
      return false;
    }
    if (editor.draft.steps.some((s) => s.puzzle === id)) {
      setChainEditor({ addError: "chainAlreadyAdded" });
      return false;
    }
    setChainEditor({ checking: true, addError: null });
    try {
      const puzzle = (await chains.fetchStepPuzzles(api, [id])).get(id);
      setChainEditor({ checking: false });
      if (!puzzle) {
        setChainEditor({ addError: "chainLinkNotFound" });
        return false;
      }
      return addDraftStep({ puzzle: id, title: puzzle.title, type: puzzle.type, text: "" });
    } catch (error) {
      console.warn("chain editor", error);
      setChainEditor({ checking: false, addError: apiErrorText(error) });
      return false;
    }
  },
  publish: async () => {
    const editor = store.get().chainEditor;
    if (!api || !editor || editor.publishing) return;
    const problem = chains.draftProblem(editor.draft);
    if (problem) return setChainEditor({ error: problem });
    setChainEditor({ publishing: true, error: null });
    try {
      const id = await chains.publishChain(api, editor.draft);
      patch({ chainEditor: null });
      location.hash = chainOverview(id);
    } catch (error) {
      console.warn("publish chain", error);
      setChainEditor({ publishing: false, error: chains.chainErrorText(error) });
    }
  },
};
