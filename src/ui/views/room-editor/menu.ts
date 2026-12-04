// Escape room editor (M50): menus that open at a button (choose a target, add an effect) or at the pointer (context
// menu in the structure, also by long press). One shared popover element (native popover API: light dismiss, Escape,
// top layer), filled with lit-html when it opens. Arrow keys move between the entries; closing returns the focus.

import { html, nothing, render } from "lit-html";
import type { TemplateResult } from "lit-html";
import { icon } from "../../icons.ts";
import type { IconName } from "../../icons.ts";

export type MenuEntry =
  | { text: string; icon?: IconName; dot?: string; onClick: () => void; disabled?: boolean; danger?: boolean; checked?: boolean; note?: string }
  | { heading: string }
  | { separator: true };

let menuEl: HTMLElement | null = null;
let returnFocus: HTMLElement | null = null;

function element(): HTMLElement {
  if (menuEl?.isConnected) return menuEl;
  menuEl = document.createElement("div");
  menuEl.className = "menu ree-menu";
  menuEl.setAttribute("popover", "");
  menuEl.setAttribute("role", "menu");
  menuEl.addEventListener("toggle", (e) => {
    if ((e as ToggleEvent).newState !== "closed") return;
    const back = returnFocus;
    returnFocus = null;
    if (back?.isConnected && (document.activeElement === document.body || menuEl!.contains(document.activeElement))) back.focus({ preventScroll: true });
  });
  menuEl.addEventListener("keydown", (e) => {
    const items = [...menuEl!.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      items[e.key === "Home" ? 0 : items.length - 1]?.focus();
    } else if (step !== 0 && items.length > 0) {
      e.preventDefault();
      items[(at + step + items.length) % items.length]!.focus();
    } else if (e.key === "Tab") {
      menuEl!.hidePopover();
    }
  });
  document.body.append(menuEl);
  return menuEl;
}

function entry(item: MenuEntry): TemplateResult {
  if ("heading" in item) return html`<p class="ree-menu-heading" role="presentation">${item.heading}</p>`;
  if ("separator" in item) return html`<hr class="ree-menu-sep" />`;
  return html`<button
    type="button"
    class="menu-item ${item.danger ? "danger-item" : ""}"
    role=${item.checked === undefined ? "menuitem" : "menuitemradio"}
    aria-checked=${item.checked === undefined ? nothing : String(item.checked)}
    ?disabled=${item.disabled ?? false}
    @click=${() => {
      menuEl?.hidePopover();
      item.onClick();
    }}
  >
    ${item.icon ? icon(item.icon, 18) : item.dot ? html`<span class="ree-dot" style="--dot:${item.dot}" aria-hidden="true"></span>` : nothing}
    <span class="ree-menu-text">${item.text}</span>
    ${item.note ? html`<span class="ree-menu-note">${item.note}</span>` : nothing}
    ${item.checked ? icon("check", 16) : nothing}
  </button>`;
}

function show(label: string, items: readonly MenuEntry[], place: (menu: HTMLElement) => void, focusFrom: HTMLElement | null) {
  const menu = element();
  if (menu.matches(":popover-open")) menu.hidePopover();
  menu.setAttribute("aria-label", label);
  render(html`${items.map(entry)}`, menu);
  returnFocus = focusFrom;
  menu.style.visibility = "hidden";
  menu.showPopover();
  place(menu);
  menu.style.visibility = "";
  // After the press that opened it: a right click focuses its target on mousedown, after the contextmenu event.
  setTimeout(() => menu.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus({ preventScroll: true }));
}

function clampInto(menu: HTMLElement, left: number, top: number, above: number) {
  const width = menu.offsetWidth;
  const height = menu.offsetHeight;
  const maxLeft = document.documentElement.clientWidth - width - 8;
  const y = top + height <= window.innerHeight - 8 ? top : Math.max(8, above - height);
  menu.style.inset = "auto";
  menu.style.left = `${Math.max(8, Math.min(left, maxLeft))}px`;
  menu.style.top = `${y}px`;
}

/** Opens a menu below (or above) the button that was pressed. */
export function openMenu(anchor: HTMLElement, label: string, items: readonly MenuEntry[]) {
  show(label, items, (menu) => {
    const r = anchor.getBoundingClientRect();
    clampInto(menu, r.left, r.bottom + 6, r.top - 6);
  }, anchor);
}

/** Opens a context menu at the pointer, or at the element for the keyboard (context menu key, Shift+F10). */
export function openContextMenu(e: MouseEvent, label: string, items: readonly MenuEntry[]) {
  e.preventDefault();
  const target = e.currentTarget as HTMLElement;
  const fromKeyboard = e.clientX === 0 && e.clientY === 0;
  show(label, items, (menu) => {
    const r = target.getBoundingClientRect();
    if (fromKeyboard) clampInto(menu, r.left + 16, r.bottom, r.top);
    else clampInto(menu, e.clientX, e.clientY, e.clientY);
  }, target);
}

/** Long press (touch) opens the context menu too; returns handlers for an element. */
export function longPress(open: (e: MouseEvent) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let start: { x: number; y: number } | null = null;
  const cancel = () => {
    clearTimeout(timer);
    start = null;
  };
  return {
    down: (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      start = { x: e.clientX, y: e.clientY };
      const target = e.currentTarget as HTMLElement;
      const synthetic = { clientX: e.clientX, clientY: e.clientY, currentTarget: target, preventDefault: () => {} } as unknown as MouseEvent;
      timer = setTimeout(() => {
        start = null;
        open(synthetic);
      }, 500);
    },
    move: (e: PointerEvent) => {
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) cancel();
    },
    up: cancel,
  };
}
