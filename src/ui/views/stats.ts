import { html, nothing } from "lit-html";
import { LEVELS } from "../../core/difficulty.ts";
import type { PlayerStats, Tally, TypeStats } from "../../core/stats.ts";
import { formatDuration } from "../../core/timer.ts";
import { t, tn } from "../../i18n/t.ts";
import type { TypeInfos } from "../../puzzles/index.ts";
import { badgeList } from "../components/badge.ts";
import { backHeader, stat, typeTile } from "../components/ui.ts";

/** `streak`: days in a row now, null = not known (yet). `daily`: there is a puzzle of the day (M26). */
export type StatsViewModel = { stats: PlayerStats; streak: number | null; daily: boolean };

/** What the player solved by type and level, the best times, the streak and the badges (M88). */
export function statsView({ stats, streak, daily }: StatsViewModel, types: TypeInfos) {
  // Types of a newer version have no name here; they count, but are not listed.
  const listed = stats.types.filter((s) => types.get(s.type));
  return html`
    ${backHeader("#/account", t("statsTitle"))}
    <div class="stats ${daily ? "stats-page" : "two"}">
      ${stat(t("profileSolved"), stats.solved)}
      ${daily ? html`${stat(t("statsStreak"), streak ?? "–")} ${stat(t("statsLongest"), stats.longestStreak)}` : nothing}
      ${stat(t("statsRooms"), stats.rooms)}
    </div>
    ${daily ? html`<p class="hint">${t("statsStreakHint")}</p>` : nothing}

    <section aria-labelledby="stats-badges">
      <h2 id="stats-badges">${t("statsBadges")}</h2>
      ${badgeList(stats, daily)}
    </section>

    <section aria-labelledby="stats-types">
      <h2 id="stats-types">${t("statsTypes")}</h2>
      ${listed.length === 0
        ? html`<p class="empty">${t("statsEmpty")} <a href="#/">${t("toHome")}</a></p>`
        : html`<p class="hint">${t("statsTypesCount", { count: listed.length, total: types.all().length })} ${t("statsTimeHint")}</p>
            <ul class="type-stats">
              ${listed.map((s) => html`<li class="box">${typeStats(s, types)}</li>`)}
            </ul>`}
      ${stats.unknown > 0 ? html`<p class="hint">${tn("statsUnknown", stats.unknown)}</p>` : nothing}
    </section>
  `;
}

function typeStats(s: TypeStats, types: TypeInfos) {
  const type = types.get(s.type)!;
  return html`<div class="type-stats-head">
      ${typeTile(type, "sm")}
      <h3>${t(type.name)}</h3>
      <span class="type-stats-total">${tn("statsSolved", s.total.solved)}</span>
    </div>
    <dl class="type-stats-levels">
      ${LEVELS.map((level) => tally(t(`level${level}`), s.levels[level]))} ${s.unrated.solved > 0 ? tally(t("statsUnrated"), s.unrated) : nothing}
    </dl>`;
}

function tally(label: string, { solved, bestTimeMs }: Tally) {
  return html`<div class=${solved === 0 ? "none" : ""}>
    <dt>${label}</dt>
    <dd>
      <strong>${solved}</strong>
      ${bestTimeMs !== null ? html`<span><span class="visually-hidden">${t("playBestTime")}</span> ${formatDuration(bestTimeMs)}</span>` : nothing}
    </dd>
  </div>`;
}
