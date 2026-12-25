"use client";

import { FRIEND_TITLES } from "@/modules/nardy/meta";
import { leagueOf } from "@/modules/nardy/meta";
import type { Lang } from "./i18n";

const ICON: Record<string, string> = { bronze: "🥉", silver: "🥈", gold: "🥇", diamond: "💎", legend: "👑" };

export function LeagueBadge({ rating, lang, small }: { rating: number; lang: Lang; small?: boolean }) {
  const lg = leagueOf(rating);
  return (
    <span className={`badge${small ? " badge-sm" : ""}`} style={{ borderColor: lg.color, color: lg.color }}>
      {ICON[lg.key]} {lg[lang]} · {rating}
    </span>
  );
}

export function Avatar({ name, url, size = 38 }: { name: string; url?: string | null; size?: number }) {
  const letter = [...(name || "?")][0]?.toUpperCase();
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.45 }}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" width={size} height={size} referrerPolicy="no-referrer" />
      ) : (
        letter
      )}
    </span>
  );
}

/** Friend-invite title next to a name (null renders nothing). */
export function TitleTag({ title, lang }: { title: string | null | undefined; lang: Lang }) {
  const tt = FRIEND_TITLES.find((x) => x.key === title);
  if (!tt) return null;
  return (
    <span className="ttag" title={tt[lang]}>
      {tt.icon} {tt[lang]}
    </span>
  );
}
