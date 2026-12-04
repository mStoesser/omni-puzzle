// Escape room editor (M50): the effect chain (spec section 6). Each effect is a row with a colored icon tile, its type,
// the target as a chip with ▾ (change it) and ✕ (remove). Alt+↑/↓ moves an effect; follow-up effects of a lock or
// puzzle show read-only below. "Effekt hinzufügen" offers only what is allowed, "Neu …" creates the target too.

import { html, nothing } from "lit-html";
import type { TemplateResult } from "lit-html";
import { t } from "../../../i18n/t.ts";
import * as edit from "../../../rooms/edit.ts";
import type { Effect, EscapeRoomData } from "../../../rooms/logic.ts";
import { effectTarget } from "../../../rooms/refs.ts";
import { icon } from "../../icons.ts";
import { openMenu } from "./menu.ts";
import type { MenuEntry } from "./menu.ts";
import { EFFECT_LOOK, EFFECT_ORDER, named, objectName } from "./names.ts";
import * as ops from "./ops.ts";
import type { RoomEditorActions, RoomEditorModel } from "./types.ts";

export type ChainContext = {
  id: string; // unique per chain on the page (menus, labels)
  title: string;
  list: readonly Effect[];
  opening: boolean; // a tap area's action: may open puzzles and locks
  /** Writes the list back into the data. */
  put: (d: EscapeRoomData, list: readonly Effect[]) => EscapeRoomData;
  /** A hint below the chain. */
  note?: string;
};

function targets(data: EscapeRoomData, kind: Effect["do"]): readonly { id: string; name: string }[] {
  switch (kind) {
    case "puzzle":
      return data.puzzles;
    case "lock":
      return data.locks;
    case "view":
      return data.views;
    case "go":
      return data.scenes;
    case "flag":
      return data.flags;
    case "win":
      return [];
  }
}

export function makeEffect(kind: Effect["do"], target: string): Effect {
  switch (kind) {
    case "puzzle":
      return { do: "puzzle", puzzle: target };
    case "lock":
      return { do: "lock", lock: target };
    case "view":
      return { do: "view", view: target };
    case "go":
      return { do: "go", scene: target };
    case "flag":
      return { do: "flag", flag: target };
    case "win":
      return { do: "win" };
  }
}

/** The target's name of an effect ("" for the victory). */
export function targetName(data: EscapeRoomData, effect: Effect): string {
  const target = effectTarget(effect);
  return target ? objectName(data, target.kind, target.id) : "";
}

/** An effect as a short sentence, e.g. "Schloss „Truhe“ öffnen" (screen readers, phone rows, summaries). */
export function effectSentence(data: EscapeRoomData, effect: Effect): string {
  return effect.do === "win" ? t("roomEdSentenceWin") : t(`roomEdSentence${effect.do[0]!.toUpperCase()}${effect.do.slice(1)}` as "roomEdSentenceLock", { name: targetName(data, effect) });
}

/** A whole list as one sentence ("Schalter „Truhe offen“ einschalten, Ansicht „Brief“ zeigen"), or null if empty. */
export function chainSentence(data: EscapeRoomData, list: readonly Effect[]): string | null {
  return list.length === 0 ? null : list.map((e) => effectSentence(data, e)).join(", ");
}

/** Read-only follow-up effects of a lock or puzzle, with a link to it. */
function followUp(model: RoomEditorModel, actions: RoomEditorActions, effect: Effect): TemplateResult | typeof nothing {
  const { data } = model.doc;
  if (effect.do === "lock") {
    const lock = data.locks.find((l) => l.id === effect.lock);
    if (!lock) return nothing;
    const text = chainSentence(data, lock.onOpen);
    return html`<div class="ree-follow">
      ${icon("chevronRight", 14)}
      <span>${t("roomEdOnRightCode")} ${text ?? t("roomEdNothingYet")}</span>
      <button type="button" class="ree-link" @click=${() => actions.select({ kind: "lock", id: lock.id })}>${t("roomEdOpenLock")}</button>
    </div>`;
  }
  if (effect.do === "puzzle") {
    const puzzle = data.puzzles.find((p) => p.id === effect.puzzle);
    if (!puzzle) return nothing;
    const text = chainSentence(data, puzzle.onSolve);
    const result = puzzle.doc.meta.result;
    return html`<div class="ree-follow">
      ${icon("chevronRight", 14)}
      <span>${t("roomEdAfterSolving")} ${result ? t("roomEdShowsResult", { result }) : ""}${result && text ? ", " : ""}${text ?? (result ? "" : t("roomEdNothingYet"))}</span>
      <button type="button" class="ree-link" @click=${() => actions.select({ kind: "puzzle", id: puzzle.id })}>${t("roomEdOpenPuzzle")}</button>
    </div>`;
  }
  return nothing;
}

export function effectChain(model: RoomEditorModel, actions: RoomEditorActions, ctx: ChainContext) {
  const { data } = model.doc;
  const { list } = ctx;
  const write = (next: readonly Effect[]) => actions.change((d) => ctx.put(d, next));
  const move = (i: number, step: 1 | -1) => {
    const next = edit.moveEffect(list, i, step);
    if (next === list) return;
    write(next);
    queueMicrotask(() => document.querySelector<HTMLElement>(`#${ctx.id}-fx-${i + step} .ree-fx-target, #${ctx.id}-fx-${i + step} .ree-fx-remove`)?.focus());
  };
  const flagsInList = new Set(list.flatMap((e) => (e.do === "flag" ? [e.flag] : [])));

  const targetMenu = (e: Event, effect: Effect, i: number) => {
    const current = effectTarget(effect);
    const items: MenuEntry[] = targets(data, effect.do).map((x) => ({
      text: named(x.name),
      checked: x.id === current?.id,
      disabled: effect.do === "flag" && x.id !== current?.id && flagsInList.has(x.id),
      onClick: () => write(list.map((y, j) => (j === i ? makeEffect(effect.do, x.id) : y))),
    }));
    items.push({ separator: true });
    items.push({ text: t("roomEdMoveUp"), icon: "chevronUp", disabled: i === 0, onClick: () => move(i, -1) });
    items.push({ text: t("roomEdMoveDown"), icon: "chevronDown", disabled: i === list.length - 1, onClick: () => move(i, 1) });
    openMenu(e.currentTarget as HTMLElement, t("roomEdChangeTarget"), items);
  };

  const addable = edit.addableEffects(list, ctx.opening);
  const addMenu = (e: Event) => {
    const items: MenuEntry[] = [];
    const create = (kind: Effect["do"], text: string, make: (group: string) => string) => {
      if (!addable.includes(kind)) return;
      items.push({
        text,
        icon: "plus",
        onClick: () => {
          const group = `new:${ctx.id}:${Date.now()}`; // the new object and its effect are one undo step
          const id = make(group);
          if (id) actions.change((d) => ctx.put(d, [...list, makeEffect(kind, id)]), group);
        },
      });
    };
    create("lock", t("roomEdNewLockItem"), (g) => ops.addLock(actions, false, g));
    create("view", t("roomEdNewViewItem"), (g) => ops.addView(actions, false, g));
    create("flag", t("roomEdNewFlagItem"), (g) => ops.addFlag(actions, false, g));
    if (addable.includes("puzzle")) items.push({ text: t("roomEdPuzzleFromLibrary"), icon: "plus", onClick: actions.openPicker });
    if (items.length > 0) items.push({ separator: true });
    for (const kind of EFFECT_ORDER) {
      if (!addable.includes(kind)) continue;
      const look = EFFECT_LOOK[kind];
      const options = targets(data, kind).filter((x) => kind !== "flag" || !flagsInList.has(x.id));
      const none = kind !== "win" && options.length === 0;
      items.push({
        text: t(look.label),
        icon: look.icon,
        disabled: none,
        note: none ? t(kind === "flag" && data.flags.length > 0 ? "roomEdAllSet" : "roomEdNoneYet") : undefined,
        onClick: () => write([...list, makeEffect(kind, options[0]?.id ?? "")]),
      });
    }
    openMenu(e.currentTarget as HTMLElement, t("roomEdAddEffect"), items);
  };

  return html`<section class="ree-card" aria-labelledby="${ctx.id}-title">
    <h3 class="ree-card-title" id="${ctx.id}-title">${ctx.title}</h3>
    ${list.length > 0
      ? html`<ol class="ree-chain">
          ${list.map((effect, i) => {
            const look = EFFECT_LOOK[effect.do];
            const name = targetName(data, effect);
            return html`<li
              class="ree-fx"
              id="${ctx.id}-fx-${i}"
              @keydown=${(e: KeyboardEvent) => {
                if (!e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
                e.preventDefault();
                move(i, e.key === "ArrowUp" ? -1 : 1);
              }}
            >
              <div class="ree-fx-main">
                <span class="ree-fx-tile fx-${look.tone}" aria-hidden="true">${icon(look.icon, 16)}</span>
                <div class="ree-fx-text">
                  <p class="ree-fx-kind">${t(look.label)}</p>
                  ${effect.do === "win"
                    ? html`<p class="ree-fx-name">${t("roomEdWinEnds")}</p>`
                    : html`<button
                        type="button"
                        class="ree-fx-target"
                        aria-haspopup="menu"
                        aria-label=${t("roomEdTargetLabel", { kind: t(look.label), name })}
                        aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
                        @click=${(e: Event) => targetMenu(e, effect, i)}
                      >
                        ${t("roomEdQuoted", { name })}${icon("chevronDown", 14)}
                      </button>`}
                </div>
                <button type="button" class="ree-icon quiet small ree-fx-remove" aria-label=${t("roomEdRemoveEffectNamed", { name: effectSentence(data, effect) })} @click=${() => write(list.filter((_, j) => j !== i))}>
                  ${icon("close", 16)}
                </button>
              </div>
              ${followUp(model, actions, effect)}
            </li>`;
          })}
        </ol>`
      : html`<p class="ree-hint">${t(ctx.opening ? "roomEdNoActionYet" : "roomEdNothingYet")}</p>`}
    ${addable.length > 0
      ? html`<button type="button" class="ree-add-fx" aria-haspopup="menu" @click=${addMenu}>${icon("plus", 16)}${t("roomEdAddEffect")}</button>`
      : nothing}
    ${ctx.note ? html`<p class="ree-hint">${ctx.note}</p>` : nothing}
  </section>`;
}
