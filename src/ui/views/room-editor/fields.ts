// Escape room editor (M50): small building blocks of the properties panel: cards, text fields, the panel head.

import { html, nothing } from "lit-html";
import type { TemplateResult } from "lit-html";
import { t, tn } from "../../../i18n/t.ts";
import { icon } from "../../icons.ts";
import type { IconName } from "../../icons.ts";

/** A card of the panel (surface, radius 16) with an optional heading. */
export function card(title: string | null, content: unknown, extraClass = "") {
  return html`<section class="ree-card ${extraClass}">${title ? html`<h3 class="ree-card-title">${title}</h3>` : nothing}${content}</section>`;
}

export type TextFieldOptions = {
  rows?: number;
  hint?: string;
  code?: boolean; // the display font with wide letter spacing (lock codes)
  placeholder?: string;
  optional?: boolean;
  id?: string;
};

/**
 * A labelled text field. Typing in one field is one undo step: the caller passes the field's key as the change group.
 */
export function textField(label: string, value: string, max: number, onInput: (value: string) => void, options: TextFieldOptions = {}) {
  const input = (e: Event) => onInput((e.target as HTMLInputElement | HTMLTextAreaElement).value);
  return html`<label class="ree-field">
    <span class="ree-field-label">${label}${options.optional ? html` <span class="ree-optional">${t("roomEdOptional")}</span>` : nothing}</span>
    ${options.rows
      ? html`<textarea id=${options.id ?? nothing} rows=${options.rows} maxlength=${max} placeholder=${options.placeholder ?? nothing} .value=${value} @input=${input}></textarea>`
      : html`<input
          id=${options.id ?? nothing}
          type="text"
          class=${options.code ? "ree-code" : ""}
          maxlength=${max}
          placeholder=${options.placeholder ?? nothing}
          autocomplete="off"
          spellcheck=${options.code ? "false" : nothing}
          .value=${value}
          @input=${input}
        />`}
    ${options.hint ? html`<span class="ree-hint">${options.hint}</span>` : nothing}
  </label>`;
}

export type HeadAction = { label: string; icon: IconName; onClick: () => void; danger?: boolean; disabled?: boolean };

/** The panel head: small breadcrumb, title in the display font, icon actions on the right. */
export function panelHead(crumb: string, title: string, actions: readonly HeadAction[] = [], lead?: TemplateResult) {
  return html`<div class="ree-panel-head">
    ${lead ?? nothing}
    <div class="ree-panel-heading">
      <p class="ree-crumb">${crumb}</p>
      <h2 class="ree-panel-title" id="ree-panel-title">${title}</h2>
    </div>
    ${actions.map(
      (a) => html`<button type="button" class="ree-icon ${a.danger ? "danger" : ""}" aria-label=${a.label} title=${a.label} ?disabled=${a.disabled ?? false} @click=${a.onClick}>
        ${icon(a.icon, 18)}
      </button>`,
    )}
  </div>`;
}

/** A small segmented control (radio group) as in the panel cards. */
export function miniSegment<V extends string>(label: string, options: readonly { value: V; label: string; disabled?: boolean; title?: string }[], value: V, select: (value: V) => void) {
  const key = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const enabled = options.filter((o) => !o.disabled);
    const at = enabled.findIndex((o) => o.value === value);
    const next = enabled[(at + step + enabled.length) % enabled.length];
    if (!next) return;
    select(next.value);
    const group = (e.currentTarget as Element).parentElement;
    queueMicrotask(() => group?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus());
  };
  return html`<div class="ree-seg" role="radiogroup" aria-label=${label}>
    ${options.map(
      (o) => html`<button
        type="button"
        role="radio"
        aria-checked=${o.value === value ? "true" : "false"}
        tabindex=${o.value === value ? "0" : "-1"}
        ?disabled=${o.disabled ?? false}
        title=${o.title ?? nothing}
        @click=${() => select(o.value)}
        @keydown=${key}
      >
        ${o.label}
      </button>`,
    )}
  </div>`;
}

/** Tabs (tablist/tab), e.g. the parts of a built picture. */
export function tabs<V extends string>(label: string, options: readonly { value: V; label: TemplateResult | string }[], value: V, select: (value: V) => void, idPrefix: string) {
  const key = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const at = options.findIndex((o) => o.value === value);
    select(options[(at + step + options.length) % options.length]!.value);
    const list = (e.currentTarget as Element).parentElement;
    queueMicrotask(() => list?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus());
  };
  return html`<div class="ree-tabs" role="tablist" aria-label=${label}>
    ${options.map(
      (o) => html`<button
        type="button"
        role="tab"
        id="${idPrefix}-tab-${o.value}"
        aria-selected=${o.value === value ? "true" : "false"}
        aria-controls="${idPrefix}-panel"
        tabindex=${o.value === value ? "0" : "-1"}
        @click=${() => select(o.value)}
        @keydown=${key}
      >
        ${o.label}
      </button>`,
    )}
  </div>`;
}

/** Asks before a delete; names the number of references when something points to the object. */
export function confirmDelete(name: string, refs: number): boolean {
  const text = refs > 0 ? tn("roomEdConfirmRemoveRefs", refs, { name }) : t("roomEdConfirmRemovePlain", { name });
  return confirm(text);
}
