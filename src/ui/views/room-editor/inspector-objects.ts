// Escape room editor (M50): the panel for a lock, a view, a puzzle, the switches overview and "Story & Einstellungen"
// (spec 4.4). Each object shows where it is used; the stage marks the same tap areas in pink.

import { html, nothing } from "lit-html";
import type { TemplateResult } from "lit-html";
import { PUZZLE_LANGS } from "../../../core/types.ts";
import type { PuzzleLang } from "../../../core/types.ts";
import { LANG_NAMES, t } from "../../../i18n/t.ts";
import { registry } from "../../../puzzles/index.ts";
import { hiddenCodes } from "../../../rooms/check.ts";
import * as compose from "../../../rooms/compose.ts";
import type { Composition } from "../../../rooms/compose.ts";
import * as edit from "../../../rooms/edit.ts";
import { ROOM_LIMITS } from "../../../rooms/logic.ts";
import type { Effect, EmbeddedPuzzle, EscapeRoomData, ImageRef, Lock, LockKind, View } from "../../../rooms/logic.ts";
import { conditionRefs, effectRefs, lookRefs } from "../../../rooms/refs.ts";
import type { LookSource, RefSource, TargetKind } from "../../../rooms/refs.ts";
import { symbolCode, symbolText } from "../../components/symbol-code.ts";
import { icon } from "../../icons.ts";
import { effectChain, makeEffect } from "./effect-chain.ts";
import { card, miniSegment, panelHead, textField } from "./fields.ts";
import { openMenu } from "./menu.ts";
import type { MenuEntry } from "./menu.ts";
import { itemName, named, objectName, sourceText, spotName } from "./names.ts";
import * as ops from "./ops.ts";
import { picture } from "./picture.ts";
import { composer, uploadInput } from "./inspector-scene.ts";
import { announce } from "./stage.ts";
import type { RoomEditorActions, RoomEditorModel } from "./types.ts";

/** Selects the place a reference comes from. */
function goTo(actions: RoomEditorActions, source: RefSource) {
  if (source.kind === "spot") actions.select({ kind: "spot", scene: source.scene, spot: source.spot });
  else actions.select({ kind: source.kind, id: source.id });
}

/** Selects an item of a picture, the scene whose light changes (M55), or a thing (M56). */
function goToLook(actions: RoomEditorActions, source: LookSource) {
  if (source.kind === "light") return actions.showScene(source.id);
  if (source.kind === "thing") return actions.select({ kind: "things", thing: source.id });
  actions.setPictureTab("items");
  if (source.owner === "view") return actions.select({ kind: "view", id: source.id, item: source.item });
  actions.select({ kind: "picture", scene: source.id, item: source.item });
  actions.setMode("picture");
}

function lookText(data: EscapeRoomData, source: LookSource): string {
  if (source.kind === "light") return `${t("roomEdLight")} · ${objectName(data, "scene", source.id)}`;
  if (source.kind === "thing") return `${t("roomEdKindThing")} · ${objectName(data, "thing", source.id)}`;
  const owner = (source.owner === "scene" ? data.scenes : data.views).find((x) => x.id === source.id);
  const part = owner?.image && "compose" in owner.image ? owner.image.compose.items[source.item]?.part : undefined;
  return `${part ? itemName(part) : ""} · ${named(owner?.name ?? "")}`;
}

/** "Verwendet in": the places that point to an object, as links. */
function usedIn(model: RoomEditorModel, actions: RoomEditorActions, kind: TargetKind, id: string, removeNote: boolean) {
  const { data } = model.doc;
  const sources = effectRefs(model.refs, kind, id);
  return card(
    t("roomEdUsedIn"),
    sources.length === 0
      ? html`<p class="ree-hint warn">${t("roomEdUsedNowhere")}</p>`
      : html`<ul class="ree-links">
            ${sources.map((s) => {
              const text = sourceText(data, s);
              return html`<li>
                <button type="button" class="ree-ref" @click=${() => goTo(actions, s)}>
                  ${icon(s.kind === "spot" ? "grid" : s.kind === "lock" ? "lock" : "puzzle", 14)}
                  <span class="ree-ref-place">${text.place}</span>
                  <span class="ree-muted">${text.kind}</span>
                  ${icon("chevronRight", 14)}
                </button>
              </li>`;
            })}
          </ul>
          ${removeNote ? html`<p class="ree-hint">${t("roomEdRemoveNote")}</p>` : nothing}`,
  );
}

// --- Lock ---

export function lockPanel(model: RoomEditorModel, actions: RoomEditorActions, lock: Lock) {
  const { doc } = model;
  const set = (change: Partial<Omit<Lock, "id">>, group?: string) => actions.change((d) => edit.updateLock(d, lock.id, change), group);
  const o = { kind: "lock", id: lock.id } as const;
  const ignored = doc.meta.codeHintsIgnored ?? [];
  const hidden = lock.code.trim() !== "" && hiddenCodes(doc.data, registry).includes(lock.id) && !ignored.includes(lock.id);
  const codeText = lock.kind ? symbolText(lock.kind, lock.code) : lock.code.trim();
  const createView = () => {
    const group = `new:codeview:${Date.now()}`;
    const id = ops.addView(actions, false, group);
    if (!id) return;
    actions.change((d) => edit.updateView(d, id, { name: t("roomEdCodeViewName", { name: named(lock.name) }).slice(0, ROOM_LIMITS.name), text: t("roomEdCodeViewText", { code: codeText }) }), group);
    actions.select({ kind: "view", id, item: null });
    announce(t("roomEdAnnounceCodeView"));
  };
  const ignore = () => actions.setMeta({ codeHintsIgnored: [...ignored, lock.id] });
  return html`
    ${panelHead(t("roomEdKindLock"), named(lock.name), [
      { label: t("roomEdDuplicateLock"), icon: "copy", onClick: () => ops.duplicate(model, actions, o) },
      { label: t("roomEdRemoveLock"), icon: "trash", danger: true, onClick: () => ops.remove(model, actions, o) },
    ], html`<span class="ree-head-tile fx-lock" aria-hidden="true">${icon("lock", 18)}</span>`)}
    ${card(
      null,
      html`${textField(t("roomEdName"), lock.name, ROOM_LIMITS.name, (name) => set({ name }, `lock:${lock.id}:name`), { id: "ree-name" })}
        ${textField(t("roomEdPromptLabel"), lock.prompt ?? "", ROOM_LIMITS.prompt, (prompt) => set({ prompt: prompt || undefined }, `lock:${lock.id}:prompt`), { optional: true, placeholder: t("roomEdPromptPlaceholder") })}
        <div class="ree-field">
          <span class="ree-field-label">${t("roomEdLockKind")}</span>
          ${miniSegment(
            t("roomEdLockKind"),
            [
              { value: "text", label: t("roomEdLockText") },
              { value: "directions", label: t("roomEdLockDirections") },
              { value: "colors", label: t("roomEdLockColors") },
            ],
            lock.kind ?? "text",
            (kind) => actions.change((d) => edit.setLockKind(d, lock.id, kind === "text" ? undefined : (kind as LockKind))),
          )}
        </div>
        ${lock.kind
          ? symbolCode(lock.kind, lock.code, (code) => set({ code }, `lock:${lock.id}:code`))
          : textField(t("roomLockCode"), lock.code, ROOM_LIMITS.code, (code) => set({ code }, `lock:${lock.id}:code`), { code: true, hint: t("roomEdCodeRule") })}`,
    )}
    ${hidden
      ? html`<section class="ree-card ree-warn-card" aria-labelledby="ree-code-title">
          <p class="ree-warn-title" id="ree-code-title">${icon("alert", 16)}${t("roomEdCodeWhere")}</p>
          <p>${t("roomEdCodeNowhere", { code: codeText })}</p>
          <div class="ree-row-actions">
            <button type="button" class="ree-small-button" @click=${createView}>${t("roomEdCodeCreateView")}</button>
            <button type="button" class="ree-small-button quiet" @click=${ignore}>${t("roomEdIgnore")}</button>
          </div>
        </section>`
      : nothing}
    ${effectChain(model, actions, {
      id: `ree-open-${lock.id}`,
      title: t("roomEdOnOpen"),
      list: lock.onOpen,
      opening: false,
      put: (d, list) => edit.updateLock(d, lock.id, { onOpen: list }),
      note: t("roomEdReopenNote"),
    })}
    ${usedIn(model, actions, "lock", lock.id, true)}
  `;
}

// --- View ---

type ViewSource = "none" | "photo" | "built";

export function viewPanel(model: RoomEditorModel, actions: RoomEditorActions, view: View) {
  const set = (change: Partial<Omit<View, "id">>, group?: string) => actions.change((d) => edit.updateView(d, view.id, change), group);
  const o = { kind: "view", id: view.id } as const;
  const source: ViewSource = !view.image ? "none" : "compose" in view.image ? "built" : "photo";
  const choose = (s: ViewSource) => {
    if (s === source) return;
    if (s === "none") set({ image: undefined });
    else if (s === "built") set({ image: { compose: compose.newComposition() } });
    else document.getElementById("ree-view-upload")?.click();
  };
  const owner = `view:${view.id}`;
  return html`
    ${panelHead(t("roomEdKindView"), named(view.name), [
      { label: t("roomEdDuplicateView"), icon: "copy", onClick: () => ops.duplicate(model, actions, o) },
      { label: t("roomEdRemoveView"), icon: "trash", danger: true, onClick: () => ops.remove(model, actions, o) },
    ], html`<span class="ree-head-tile fx-view" aria-hidden="true">${icon("eye", 18)}</span>`)}
    ${card(null, textField(t("roomEdName"), view.name, ROOM_LIMITS.name, (name) => set({ name }, `view:${view.id}:name`), { id: "ree-name" }))}
    ${card(
      t("roomEdImage"),
      html`${miniSegment(
          t("roomEdImage"),
          [
            { value: "none", label: t("roomEdNoImage") },
            { value: "photo", label: t("roomEdOwnImage") },
            { value: "built", label: t("roomEdSourceBuilt") },
          ],
          source,
          choose,
        )}
        ${uploadInput(actions, false, (key) => set({ image: { key } }), "ree-view-upload")}
        ${view.image ? html`<div class="ree-view-picture">${picture(view.image, model.images)}</div>` : nothing}
        ${source === "photo"
          ? html`<label class="ree-small-button" for="ree-view-upload" tabindex="0" role="button" @keydown=${(e: KeyboardEvent) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), document.getElementById("ree-view-upload")?.click())}>
              ${icon("plus", 14)}${t("roomEdUploadOther")}
            </label>`
          : nothing}`,
    )}
    ${view.image && "compose" in view.image
      ? composer(model, actions, owner, view.image.compose, (d, f) => composeView(d, view.id, f), null)
      : nothing}
    ${card(null, textField(t("roomEdText"), view.text ?? "", ROOM_LIMITS.text, (text) => set({ text: text || undefined }, `view:${view.id}:text`), { rows: 4 }))}
    ${usedIn(model, actions, "view", view.id, true)}
  `;
}

function composeView(d: EscapeRoomData, viewId: string, f: (c: Composition) => Composition): EscapeRoomData {
  const view = d.views.find((v) => v.id === viewId);
  if (!view?.image || !("compose" in view.image)) return d;
  const next = f(view.image.compose);
  return next === view.image.compose ? d : edit.updateView(d, viewId, { image: { compose: next } as ImageRef });
}

// --- Puzzle ---

export function puzzlePanel(model: RoomEditorModel, actions: RoomEditorActions, puzzle: EmbeddedPuzzle) {
  const o = { kind: "puzzle", id: puzzle.id } as const;
  return html`
    ${panelHead(t("roomEdKindPuzzle"), named(puzzle.name), [
      { label: t("roomEdDuplicatePuzzle"), icon: "copy", onClick: () => ops.duplicate(model, actions, o) },
      { label: t("roomEdRemovePuzzle"), icon: "trash", danger: true, onClick: () => ops.remove(model, actions, o) },
    ], html`<span class="ree-head-tile fx-puzzle" aria-hidden="true">${icon("puzzle", 18)}</span>`)}
    ${card(
      null,
      html`${textField(t("roomEdName"), puzzle.name, ROOM_LIMITS.name, (name) => actions.change((d) => edit.renamePuzzle(d, puzzle.id, name), `puzzle:${puzzle.id}:name`), { id: "ree-name" })}
        <p class="ree-field-label">${t("roomEdOrigin")}</p>
        <p class="ree-muted">${named(puzzle.doc.meta.title)} · ${model.typeName(puzzle.doc.type)}${puzzle.doc.meta.verified ? "" : ` · ${t("roomEdNotSolvedYet")}`}</p>
        <p class="ree-hint">${t("roomEdPickHint")}</p>`,
    )}
    ${card(
      null,
      textField(t("roomEdResultLabel"), puzzle.doc.meta.result ?? "", 500, (result) => actions.change((d) => edit.setPuzzleResult(d, puzzle.id, result), `puzzle:${puzzle.id}:result`), { hint: t("roomEdResultHint") }),
    )}
    ${effectChain(model, actions, {
      id: `ree-solve-${puzzle.id}`,
      title: t("roomEdOnSolve"),
      list: puzzle.onSolve,
      opening: false,
      put: (d, list) => edit.setPuzzleEffects(d, puzzle.id, list),
    })}
    ${usedIn(model, actions, "puzzle", puzzle.id, true)}
  `;
}

// --- Switches ---

/** A place that turns something on, as a small link. */
export function sourceChip(model: RoomEditorModel, actions: RoomEditorActions, s: RefSource) {
  const text = sourceText(model.doc.data, s);
  return html`<button type="button" class="ree-ref-chip" @click=${() => goTo(actions, s)}>${text.kind} · ${text.place}</button>`;
}

/** "Wo soll er angehen?": tap areas, locks and puzzles that can still take a switch effect. */
export function whereMenu(model: RoomEditorModel, actions: RoomEditorActions, e: Event, flag: string) {
  const { data } = model.doc;
  const effect = makeEffect("flag", flag);
  const items: MenuEntry[] = [];
  const fits = (list: readonly Effect[], opening: boolean) => edit.addableEffects(list, opening).includes("flag") && !list.some((x) => x.do === "flag" && x.flag === flag);
  const spots = data.scenes.flatMap((sc) => sc.spots.filter((sp) => fits(sp.action, true)).map((sp) => ({ sc, sp })));
  if (spots.length > 0) items.push({ heading: t("roomEdKindSpots") });
  for (const { sc, sp } of spots)
    items.push({ text: `${named(sc.name)} › ${named(sp.label)}`, icon: "grid", onClick: () => actions.change((d) => edit.appendEffect(d, { kind: "spot", scene: sc.id, spot: sp.id }, effect)) });
  const locks = data.locks.filter((l) => fits(l.onOpen, false));
  if (locks.length > 0) items.push({ heading: t("roomEdLocks") });
  for (const l of locks) items.push({ text: named(l.name), icon: "lock", onClick: () => actions.change((d) => edit.appendEffect(d, { kind: "lock", id: l.id }, effect)) });
  const puzzles = data.puzzles.filter((p) => fits(p.onSolve, false));
  if (puzzles.length > 0) items.push({ heading: t("roomEdPuzzles") });
  for (const p of puzzles) items.push({ text: named(p.name), icon: "puzzle", onClick: () => actions.change((d) => edit.appendEffect(d, { kind: "puzzle", id: p.id }, effect)) });
  if (items.length === 0) items.push({ text: t("roomEdNowhereToAdd"), onClick: () => {}, disabled: true });
  openMenu(e.currentTarget as HTMLElement, t("roomEdWhereOn"), items);
}

export function flagsPanel(model: RoomEditorModel, actions: RoomEditorActions, highlight: string | null) {
  const { data } = model.doc;
  const cards: TemplateResult[] = data.flags.map((f, i) => {
    const sources = effectRefs(model.refs, "flag", f.id);
    const asked = conditionRefs(model.refs, f.id);
    const looks = lookRefs(model.refs, f.id);
    const never = sources.length === 0;
    return html`<section class="ree-card ree-flag ${never ? "warn" : ""} ${highlight === f.id ? "highlight" : ""}" id="ree-flag-${f.id}" aria-label=${named(f.name)}>
      <div class="ree-flag-head">
        <label class="ree-field grow">
          <span class="ree-field-label">${t("roomEdName")}</span>
          <input type="text" id=${highlight === f.id ? "ree-name" : `ree-flag-name-${i}`} maxlength=${ROOM_LIMITS.name} .value=${f.name}
            @input=${(e: Event) => actions.change((d) => edit.renameFlag(d, f.id, (e.target as HTMLInputElement).value), `flag:${f.id}:name`)} />
        </label>
        <button type="button" class="ree-icon danger" aria-label=${t("roomEdRemoveFlagNamed", { name: named(f.name) })} @click=${() => ops.remove(model, actions, { kind: "flag", id: f.id })}>${icon("trash", 18)}</button>
      </div>
      <dl class="ree-flag-refs">
        <dt>${t("roomEdTurnedOnBy")}</dt>
        <dd>${never ? html`<span class="ree-warn-text">${t("roomEdNothingStaysOff")}</span>` : sources.map((s) => sourceChip(model, actions, s))}</dd>
        <dt>${t("roomEdAskedIn")}</dt>
        <dd>
          ${asked.length + looks.length === 0
            ? html`<span class="ree-muted">${t("roomEdAskedNowhere")}</span>`
            : asked.map(
                (c) => html`<button type="button" class="ree-ref-chip" @click=${() => actions.select({ kind: "spot", scene: c.scene, spot: c.spot })}>
                  ${t("roomEdKindSpot")} · ${spotName(data, c.scene, c.spot)} <span class="ree-muted">${t(c.on ? "roomEdIfOn" : "roomEdIfOff")}</span>
                </button>`,
              )}
          ${looks.map((s) => html`<button type="button" class="ree-ref-chip" @click=${() => goToLook(actions, s)}>${lookText(data, s)}</button>`)}
        </dd>
      </dl>
      ${never ? html`<button type="button" class="ree-small-button warn" aria-haspopup="menu" @click=${(e: Event) => whereMenu(model, actions, e, f.id)}>${t("roomEdWhereOn")}</button>` : nothing}
    </section>`;
  });
  return html`
    <div class="ree-panel-head">
      <div class="ree-panel-heading">
        <p class="ree-crumb">${t("roomEdFlagsRule")}</p>
        <h2 class="ree-panel-title" id="ree-panel-title">${t("roomEdFlags")}</h2>
      </div>
      <button type="button" class="ree-primary-small" ?disabled=${data.flags.length >= ROOM_LIMITS.flags} @click=${() => ops.addFlag(actions)}>${icon("plus", 16)}${t("roomEdAddFlag")}</button>
    </div>
    ${cards.length === 0 ? card(null, html`<p class="ree-hint">${t("roomEdFlagsHint")}</p>`) : cards}
  `;
}

// --- Story & settings ---

export function storyPanel(model: RoomEditorModel, actions: RoomEditorActions) {
  const { doc } = model;
  const { data } = doc;
  const withText = (d: EscapeRoomData, key: "intro" | "victory", value: string): EscapeRoomData => {
    const next = { ...d };
    if (value === "") delete next[key];
    else next[key] = value;
    return next;
  };
  return html`
    ${panelHead(t("roomEdKicker"), t("roomEdStoryAndSettings"))}
    ${card(
      null,
      html`${textField(t("editorDescription"), doc.meta.description ?? "", ROOM_LIMITS.description, (description) => actions.setMeta({ description: description || undefined }, "meta:description"), { rows: 3, hint: t("roomEdDescriptionHint") })}
        <label class="ree-field">
          <span class="ree-field-label">${t("editorLanguage")}</span>
          <select @change=${(e: Event) => actions.setMeta({ lang: (e.target as HTMLSelectElement).value as PuzzleLang })}>
            ${PUZZLE_LANGS.map((lang) => html`<option value=${lang} lang=${lang} ?selected=${lang === doc.meta.lang}>${LANG_NAMES[lang]}</option>`)}
          </select>
        </label>
        <label class="ree-field">
          <span class="ree-field-label">${t("roomEdStart")}</span>
          <select @change=${(e: Event) => actions.change((d) => ({ ...d, start: (e.target as HTMLSelectElement).value }))}>
            ${data.scenes.map((s) => html`<option value=${s.id} ?selected=${s.id === data.start}>${named(s.name)}</option>`)}
          </select>
        </label>`,
    )}
    ${card(null, textField(t("roomEdIntro"), data.intro ?? "", ROOM_LIMITS.story, (intro) => actions.change((d) => withText(d, "intro", intro), "story:intro"), { rows: 4, hint: t("roomEdIntroHint") }))}
    ${card(null, textField(t("roomEdVictory"), data.victory ?? "", ROOM_LIMITS.story, (victory) => actions.change((d) => withText(d, "victory", victory), "story:victory"), { rows: 3 }))}
  `;
}
