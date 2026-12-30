// Escape room editor (M50): the structure (spec 4.2). Everything in the escape room as a tree: scenes with their tap
// areas, puzzles, locks, views, switches, and "Story & Einstellungen". Markers for problems, the selection in yellow,
// what points to it in pink. Context menu by right click, long press or the context menu key.

import { html, nothing } from "lit-html";
import type { TemplateResult } from "lit-html";
import { t, tn } from "../../../i18n/t.ts";
import { ROOM_LIMITS } from "../../../rooms/logic.ts";
import type { EscapeRoomData, Scene, Spot } from "../../../rooms/logic.ts";
import { effectRefs, refCount, referringSpots } from "../../../rooms/refs.ts";
import type { TargetKind } from "../../../rooms/refs.ts";
import * as edit from "../../../rooms/edit.ts";
import { icon } from "../../icons.ts";
import type { IconName } from "../../icons.ts";
import { longPress, openContextMenu } from "./menu.ts";
import type { MenuEntry } from "./menu.ts";
import { named, sceneName } from "./names.ts";
import * as ops from "./ops.ts";
import type { ObjectRef } from "./ops.ts";
import { picture } from "./picture.ts";
import type { RoomEditorActions, RoomEditorModel } from "./types.ts";

// --- Drawer (phone) and flyout (tablet) ---

let opener: HTMLElement | null = null;

/** Opens the structure as a panel from the left (phone, tablet) and moves the focus into it; `section` scrolls there. */
export function openOutline(actions: RoomEditorActions, section?: string) {
  opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  actions.setOutlineOpen(true);
  requestAnimationFrame(() => {
    if (section) document.getElementById(section)?.scrollIntoView({ block: "start" });
    document.querySelector<HTMLElement>(".ree-outline-close")?.focus({ preventScroll: true });
  });
}

/** Closes it again; the focus goes back to the button that opened it. */
export function closeOutline(actions: RoomEditorActions) {
  actions.setOutlineOpen(false);
  const back = opener;
  opener = null;
  requestAnimationFrame(() => back?.isConnected && back.offsetParent !== null && back.focus());
}

const RAIL: readonly { section: string; label: "roomEdScenes" | "roomEdPuzzles" | "roomEdLocks" | "roomEdViews" | "roomEdFlags" | "roomEdThings"; kinds: readonly string[] }[] = [
  { section: "ree-sec-scenes", label: "roomEdScenes", kinds: ["scene", "spot"] },
  { section: "ree-sec-puzzles", label: "roomEdPuzzles", kinds: ["puzzle"] },
  { section: "ree-sec-locks", label: "roomEdLocks", kinds: ["lock"] },
  { section: "ree-sec-views", label: "roomEdViews", kinds: ["view"] },
  { section: "ree-sec-flags", label: "roomEdFlags", kinds: ["flag"] },
  { section: "ree-sec-things", label: "roomEdThings", kinds: ["thing"] },
];

/** Tablet: the structure as a rail of sections (count, a dot for problems); a tap opens the flyout there. */
export function rail(model: RoomEditorModel, actions: RoomEditorActions) {
  const { data } = model.doc;
  const counts: Record<string, number> = { "ree-sec-scenes": data.scenes.length, "ree-sec-puzzles": data.puzzles.length, "ree-sec-locks": data.locks.length, "ree-sec-views": data.views.length, "ree-sec-flags": data.flags.length, "ree-sec-things": (data.things ?? []).length };
  const warned = (kinds: readonly string[]) => [...model.levels.keys()].some((k) => kinds.includes(k.slice(0, k.indexOf(":"))));
  return html`<nav class="ree-rail" aria-label=${t("roomEdStructure")}>
    ${RAIL.map((r) => {
      const warn = warned(r.kinds);
      return html`<button type="button" class="ree-rail-button" aria-haspopup="dialog" @click=${() => openOutline(actions, r.section)}>
        <span class="ree-rail-count" aria-hidden="true">${counts[r.section]}</span>${t(r.label)}
        ${warn ? html`<span class="ree-rail-dot" aria-hidden="true"></span><span class="visually-hidden">${t("roomEdMarkError")}</span>` : nothing}
      </button>`;
    })}
    <button type="button" class="ree-rail-button" aria-haspopup="dialog" @click=${() => openOutline(actions)}>${icon("bookmark", 20)}${t("roomEdStoryShort")}</button>
  </nav>`;
}

/** Short info for a tap area: where it leads or what it opens; "keine Aktion" is a problem. */
export function spotSummary(data: EscapeRoomData, spot: Spot): { text: string; warn: boolean } {
  const first = spot.action.find((e) => e.do !== "flag") ?? spot.action[0];
  if (!first) return { text: t("roomEdNoAction"), warn: true };
  switch (first.do) {
    case "go":
      return { text: `→ ${sceneName(data, first.scene)}`, warn: false };
    case "lock":
      return { text: t("roomEdKindLock"), warn: false };
    case "view":
      return { text: t("roomEdKindView"), warn: false };
    case "puzzle":
      return { text: t("roomEdKindPuzzle"), warn: false };
    case "flag":
      return { text: t("roomEdKindFlag"), warn: false };
    case "win":
      return { text: t("roomEffectWin"), warn: false };
  }
}

/** A scene is open in the tree if it is on the stage, unless folded; others only if unfolded. */
export function sceneOpen(model: RoomEditorModel, id: string): boolean {
  return (id === model.scene.id) !== model.collapsed.has(id);
}

const matches = (query: string, text: string) => query === "" || text.toLocaleLowerCase().includes(query);

/** What the current selection points to (for the pink marking): the keys of objects it uses. */
function referredBySelection(model: RoomEditorModel): { spots: Set<string>; objects: Set<string> } {
  const spots = new Set<string>();
  const objects = new Set<string>();
  const sel = model.sel;
  if (!sel) return { spots, objects };
  const kind: TargetKind | null = sel.kind === "lock" ? "lock" : sel.kind === "view" ? "view" : sel.kind === "puzzle" ? "puzzle" : sel.kind === "flags" && sel.flag ? "flag" : sel.kind === "things" && sel.thing ? "thing" : null;
  const id = sel.kind === "flags" ? sel.flag : sel.kind === "things" ? sel.thing : "id" in sel ? sel.id : null;
  if (kind && id) {
    for (const key of referringSpots(model.refs, kind, id)) spots.add(key);
    for (const source of effectRefs(model.refs, kind, id)) if (source.kind !== "spot") objects.add(`${source.kind}:${source.id}`);
  }
  return { spots, objects };
}

function marker(level: "error" | "hint" | undefined) {
  return level ? html`<span class="ree-mark ${level}" aria-hidden="true">!</span><span class="visually-hidden">${t(level === "error" ? "roomEdMarkError" : "roomEdMarkHint")}</span>` : nothing;
}

function contextItems(model: RoomEditorModel, actions: RoomEditorActions, o: ObjectRef): MenuEntry[] {
  const { data } = model.doc;
  const items: MenuEntry[] = [{ text: t("roomEdRename"), icon: "pencil", onClick: () => ops.rename(model, actions, o) }];
  if (o.kind !== "flag" && o.kind !== "thing") items.push({ text: t("roomEdDuplicate"), icon: "copy", onClick: () => ops.duplicate(model, actions, o) });
  if (o.kind === "scene") {
    const index = data.scenes.findIndex((s) => s.id === o.id);
    if (data.start !== o.id) items.push({ text: t("roomEdMakeStart"), icon: "flag", onClick: () => actions.change((d) => ({ ...d, start: o.id })) });
    items.push(
      { text: t("roomEdMoveUp"), icon: "chevronUp", disabled: index === 0, onClick: () => actions.change((d) => edit.moveScene(d, o.id, -1)) },
      { text: t("roomEdMoveDown"), icon: "chevronDown", disabled: index === data.scenes.length - 1, onClick: () => actions.change((d) => edit.moveScene(d, o.id, 1)) },
    );
  }
  const lastScene = o.kind === "scene" && data.scenes.length <= 1;
  items.push({ separator: true }, { text: t("roomEdDelete"), icon: "trash", danger: true, disabled: lastScene, onClick: () => ops.remove(model, actions, o) });
  return items;
}

function rowHandlers(model: RoomEditorModel, actions: RoomEditorActions, o: ObjectRef, label: string) {
  const open = (e: MouseEvent) => openContextMenu(e, t("roomEdContextMenu", { name: label }), contextItems(model, actions, o));
  const press = longPress(open);
  return { open, press };
}

type RowOptions = {
  o: ObjectRef;
  label: string;
  meta?: string;
  warn?: boolean;
  level?: "error" | "hint";
  selected: boolean;
  refers: boolean;
  dot?: string; // effect tone for the dot
  iconName?: IconName;
  indent?: boolean;
  onClick: () => void;
};

function row(model: RoomEditorModel, actions: RoomEditorActions, r: RowOptions): TemplateResult {
  const { open, press } = rowHandlers(model, actions, r.o, r.label);
  return html`<li>
    <button
      type="button"
      class="ree-row ${r.indent ? "indent" : ""} ${r.selected ? "selected" : ""} ${r.refers ? "refers" : ""}"
      aria-current=${r.selected ? "true" : nothing}
      @click=${r.onClick}
      @contextmenu=${open}
      @pointerdown=${press.down}
      @pointermove=${press.move}
      @pointerup=${press.up}
      @pointercancel=${press.up}
    >
      ${r.iconName ? html`<span class="ree-row-icon">${icon(r.iconName, 14)}</span>` : nothing}
      ${r.dot ? html`<span class="ree-dot fx-${r.dot}" aria-hidden="true"></span>` : nothing}
      <span class="ree-row-label">${r.label}</span>
      ${r.refers ? html`<span class="visually-hidden">${t("roomEdRefersToSelection")}</span>` : nothing}
      ${marker(r.level)}
      ${r.meta ? html`<span class="ree-row-meta ${r.warn ? "warn" : ""}">${r.meta}</span>` : nothing}
    </button>
  </li>`;
}

function section(title: string, count: number, add: { label: string; onClick: () => void; disabled?: boolean } | null, rows: readonly TemplateResult[], id: string) {
  return html`<section class="ree-tree-section" aria-labelledby=${id}>
    <div class="ree-tree-head">
      <h3 id=${id}>${title} · ${count}</h3>
      ${add
        ? html`<button type="button" class="ree-icon quiet small" aria-label=${add.label} title=${add.label} ?disabled=${add.disabled ?? false} @click=${add.onClick}>${icon("plus", 16)}</button>`
        : nothing}
    </div>
    ${rows.length > 0 ? html`<ul class="ree-tree-list">${rows}</ul>` : nothing}
  </section>`;
}

function sceneRows(model: RoomEditorModel, actions: RoomEditorActions, scene: Scene, query: string, refs: Set<string>): TemplateResult[] {
  const { data } = model.doc;
  const sel = model.sel;
  const spots = scene.spots.filter((s) => matches(query, s.label));
  const sceneHit = matches(query, scene.name);
  if (!sceneHit && spots.length === 0) return [];
  const open = query !== "" || sceneOpen(model, scene.id);
  const current = scene.id === model.scene.id && (sel === null || (sel.kind === "picture" && sel.scene === scene.id));
  const { open: context, press } = rowHandlers(model, actions, { kind: "scene", id: scene.id }, named(scene.name));
  const level = model.levels.get(`scene:${scene.id}`);
  const rows: TemplateResult[] = [
    html`<li class="ree-scene-item">
      <button
        type="button"
        class="ree-chevron"
        aria-expanded=${open ? "true" : "false"}
        aria-label=${t(open ? "roomEdCollapse" : "roomEdExpand", { name: named(scene.name) })}
        ?disabled=${query !== ""}
        @click=${() => actions.toggleScene(scene.id)}
      >
        ${icon(open ? "chevronDown" : "chevronRight", 14)}
      </button>
      <button
        type="button"
        class="ree-row ree-scene-row ${current ? "selected" : ""}"
        aria-current=${current ? "true" : nothing}
        @click=${() => actions.showScene(scene.id)}
        @contextmenu=${context}
        @pointerdown=${press.down}
        @pointermove=${press.move}
        @pointerup=${press.up}
        @pointercancel=${press.up}
      >
        <span class="ree-thumb" aria-hidden="true">${picture(scene.image, model.images)}</span>
        <span class="ree-row-label">${named(scene.name)}</span>
        ${marker(level)}
        ${scene.id === data.start
          ? html`<span class="ree-start-flag" title=${t("roomEdIsStart")}>${icon("flag", 14)}<span class="visually-hidden">${t("roomEdStartBadge")}</span></span>`
          : !open
            ? html`<span class="ree-row-meta">${scene.spots.length}</span>`
            : nothing}
      </button>
    </li>`,
  ];
  if (open) {
    for (const spot of spots) {
      const summary = spotSummary(data, spot);
      const key = `${scene.id}/${spot.id}`;
      const level = model.levels.get(`spot:${key}`);
      rows.push(
        row(model, actions, {
          o: { kind: "spot", scene: scene.id, spot: spot.id },
          label: named(spot.label),
          meta: summary.text,
          warn: summary.warn || level === "error",
          level: summary.warn ? undefined : level,
          selected: sel?.kind === "spot" && sel.scene === scene.id && sel.spot === spot.id,
          refers: refs.has(key),
          iconName: "grid",
          indent: true,
          onClick: () => actions.select({ kind: "spot", scene: scene.id, spot: spot.id }),
        }),
      );
    }
  }
  return rows;
}

export function outline(model: RoomEditorModel, actions: RoomEditorActions) {
  const { data } = model.doc;
  const query = model.search.trim().toLocaleLowerCase();
  const sel = model.sel;
  const referred = referredBySelection(model);
  const scenes = data.scenes.flatMap((scene) => sceneRows(model, actions, scene, query, referred.spots));
  const viewMeta = (v: (typeof data.views)[number]) => (v.image && v.text ? t("roomEdViewBoth") : v.image ? t("roomEdViewPicture") : v.text ? t("roomEdViewText") : t("roomEdViewEmpty"));
  const puzzles = data.puzzles
    .filter((p) => matches(query, p.name))
    .map((p) =>
      row(model, actions, {
        o: { kind: "puzzle", id: p.id },
        label: named(p.name),
        meta: model.typeName(p.doc.type),
        level: model.levels.get(`puzzle:${p.id}`),
        selected: sel?.kind === "puzzle" && sel.id === p.id,
        refers: referred.objects.has(`puzzle:${p.id}`),
        dot: "puzzle",
        onClick: () => actions.select({ kind: "puzzle", id: p.id }),
      }),
    );
  const locks = data.locks
    .filter((l) => matches(query, l.name))
    .map((l) => {
      const n = refCount(model.refs, "lock", l.id);
      return row(model, actions, {
        o: { kind: "lock", id: l.id },
        label: named(l.name),
        meta: n === 0 ? t("roomEdNoRefs") : tn("roomEdRefs", n),
        warn: n === 0,
        level: model.levels.get(`lock:${l.id}`),
        selected: sel?.kind === "lock" && sel.id === l.id,
        refers: false,
        dot: "lock",
        onClick: () => actions.select({ kind: "lock", id: l.id }),
      });
    });
  const views = data.views
    .filter((v) => matches(query, v.name))
    .map((v) =>
      row(model, actions, {
        o: { kind: "view", id: v.id },
        label: named(v.name),
        meta: viewMeta(v),
        warn: !v.image && !v.text,
        level: model.levels.get(`view:${v.id}`),
        selected: sel?.kind === "view" && sel.id === v.id,
        refers: false,
        dot: "view",
        onClick: () => actions.select({ kind: "view", id: v.id, item: null }),
      }),
    );
  const flags = data.flags
    .filter((f) => matches(query, f.name))
    .map((f) => {
      const never = effectRefs(model.refs, "flag", f.id).length === 0;
      return row(model, actions, {
        o: { kind: "flag", id: f.id },
        label: named(f.name),
        meta: never ? t("roomEdNeverOn") : "",
        warn: never,
        level: never ? undefined : model.levels.get(`flag:${f.id}`),
        selected: sel?.kind === "flags" && (sel.flag === null || sel.flag === f.id),
        refers: false,
        dot: "switch",
        onClick: () => actions.select({ kind: "flags", flag: f.id }),
      });
    });
  const things = data.things ?? [];
  const thingRows = things
    .filter((x) => matches(query, x.name))
    .map((x) => {
      const never = effectRefs(model.refs, "flag", x.have).length === 0;
      return row(model, actions, {
        o: { kind: "thing", id: x.id },
        label: named(x.name),
        meta: never ? t("roomEdNeverFound") : "",
        warn: never,
        level: never ? undefined : model.levels.get(`thing:${x.id}`),
        selected: sel?.kind === "things" && (sel.thing === null || sel.thing === x.id),
        refers: false,
        dot: "thing",
        onClick: () => actions.select({ kind: "things", thing: x.id }),
      });
    });
  // On phones and tablets the structure is a modal panel when open (the rest of the editor is inert meanwhile).
  return html`<nav
    class="ree-outline"
    aria-label=${t("roomEdStructure")}
    @keydown=${(e: KeyboardEvent) => {
      if (e.key === "Escape" && model.outlineOpen && !e.defaultPrevented) {
        e.preventDefault();
        closeOutline(actions);
      }
    }}
  >
    <div class="ree-outline-head">
      <h2 class="ree-outline-title">${t("roomEdStructure")}</h2>
      <button type="button" class="ree-icon ree-outline-close" aria-label=${t("roomEdCloseStructure")} @click=${() => closeOutline(actions)}>${icon("close", 18)}</button>
    </div>
    <label class="ree-search">
      ${icon("search", 16)}
      <span class="visually-hidden">${t("roomEdSearch")}</span>
      <input type="search" placeholder=${t("roomEdSearchPlaceholder")} .value=${model.search} @input=${(e: Event) => actions.setSearch((e.target as HTMLInputElement).value)} />
    </label>
    ${section(t("roomEdScenes"), data.scenes.length, { label: t("roomEdAddSceneLabel"), disabled: data.scenes.length >= ROOM_LIMITS.scenes, onClick: () => ops.addScene(actions) }, scenes, "ree-sec-scenes")}
    ${section(t("roomEdPuzzles"), data.puzzles.length, { label: t("roomEdAddPuzzleLabel"), disabled: data.puzzles.length >= ROOM_LIMITS.puzzles, onClick: actions.openPicker }, puzzles, "ree-sec-puzzles")}
    ${section(t("roomEdLocks"), data.locks.length, { label: t("roomEdAddLockLabel"), disabled: data.locks.length >= ROOM_LIMITS.locks, onClick: () => ops.addLock(actions) }, locks, "ree-sec-locks")}
    ${section(t("roomEdViews"), data.views.length, { label: t("roomEdAddViewLabel"), disabled: data.views.length >= ROOM_LIMITS.views, onClick: () => ops.addView(actions) }, views, "ree-sec-views")}
    ${section(t("roomEdFlags"), data.flags.length, { label: t("roomEdAddFlagLabel"), disabled: data.flags.length >= ROOM_LIMITS.flags, onClick: () => ops.addFlag(actions) }, flags, "ree-sec-flags")}
    ${section(t("roomEdThings"), things.length, { label: t("roomEdAddThingLabel"), disabled: !ops.canAddThing(data), onClick: () => ops.addThing(actions) }, thingRows, "ree-sec-things")}
    <button type="button" class="ree-story ${sel?.kind === "story" ? "selected" : ""}" aria-current=${sel?.kind === "story" ? "true" : nothing} @click=${() => actions.select({ kind: "story" })}>
      ${icon("bookmark", 16)}<span>${t("roomEdStoryAndSettings")}</span>
    </button>
  </nav>`;
}
