import { html, nothing } from "lit-html";
import { badges } from "../../core/stats.ts";
import type { Badge, BadgeId, PlayerStats } from "../../core/stats.ts";
import { t, tn } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { icon } from "../icons.ts";
import type { IconName } from "../icons.ts";

// Badges (M88): on the statistics page and, when just earned, in the solved sheet.

const BADGE: Record<BadgeId, { name: MessageKey; text: MessageKey; icon: IconName }> = {
  solved: { name: "badgeSolved", text: "badgeSolvedText", icon: "trophy" },
  hard: { name: "badgeHard", text: "badgeHardText", icon: "mountain" },
  types: { name: "badgeTypes", text: "badgeTypesText", icon: "grid" },
  specialist: { name: "badgeSpecialist", text: "badgeSpecialistText", icon: "star" },
  streak: { name: "badgeStreak", text: "badgeStreakText", icon: "flame" },
  rooms: { name: "badgeRooms", text: "badgeRoomsText", icon: "door" },
};

/** All badges, also those not earned yet: they say what is missing. `daily`: there is a puzzle of the day. */
export function badgeList(stats: PlayerStats, daily: boolean) {
  return html`<ul class="badge-list">
    ${badges(stats)
      .filter((badge) => daily || badge.id !== "streak")
      .map((badge) => html`<li class="badge-card box ${badge.step > 0 ? "earned" : ""}">${badgeCard(badge)}</li>`)}
  </ul>`;
}

function badgeCard({ id, value, step, steps, goal }: Badge) {
  const { name, text, icon: symbol } = BADGE[id];
  return html`<span class="badge-medal">${icon(symbol, 24)}</span>
    <div>
      <h3>${t(name)}</h3>
      <p class="badge-step">${step > 0 ? t("badgeStep", { step, steps }) : t("badgeOpen")}</p>
      ${goal === null
        ? html`<p class="badge-text">${tn(text, value)} ${t("badgeComplete")}</p>`
        : html`<progress max=${goal} value=${value} aria-label=${t(name)}></progress>
            <p class="badge-text">${t("badgeProgress", { value, text: tn(text, goal) })}</p>`}
    </div>`;
}

/** What the solution just earned; the whole line leads to the statistics. */
export function badgesEarned(earned: readonly Badge[] | undefined) {
  if (!earned || earned.length === 0) return nothing;
  return html`<a class="badges-earned" href="#/stats">
    ${earned.map(
      ({ id, step, steps }) => html`<span>${icon(BADGE[id].icon, 20)}<span>${t("badgeEarned", { name: t(BADGE[id].name) })} <small>${t("badgeStep", { step, steps })}</small></span></span>`,
    )}
  </a>`;
}
