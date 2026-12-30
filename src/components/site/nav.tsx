import { LANGS, langPath, type Lang, type SitePage } from "@/content/dashboard-i18n";
import { GT } from "@/content/games";

export function LangSwitch({ lang, page }: { lang: Lang; page: SitePage }) {
  return (
    <nav className="flex gap-1 text-xs font-semibold uppercase">
      {LANGS.map((l) => (
        <a key={l} href={langPath(l, page)} hrefLang={l} aria-current={l === lang ? "page" : undefined}
          className={`rounded-full px-2.5 py-1 transition ${l === lang ? "bg-white/15 text-white" : "text-white/45 hover:text-white"}`}>{l}</a>
      ))}
    </nav>
  );
}

/** «Реклама» / «Игры» switch at the top of both public pages. */
export function SiteTabs({ lang, page }: { lang: Lang; page: SitePage }) {
  const g = GT[lang];
  const tabs: [SitePage, string][] = [["ads", g.tabAds], ["games", g.tabGames]];
  return (
    <nav className="inline-flex rounded-full border border-white/10 bg-white/[0.04] p-1 text-sm font-bold">
      {tabs.map(([p, label]) => (
        <a key={p} href={langPath(lang, p)} aria-current={p === page ? "page" : undefined}
          className={`rounded-full px-4 py-1.5 transition sm:px-5 ${p === page ? "bg-[#f5cf6a] text-black" : "text-white/60 hover:text-white"}`}>
          {label}
        </a>
      ))}
    </nav>
  );
}

export function SiteTop({ lang, page, kicker }: { lang: Lang; page: SitePage; kicker: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <div className="text-sm font-semibold uppercase tracking-[0.2em] text-white/40">{kicker}</div>
        <SiteTabs lang={lang} page={page} />
      </div>
      <LangSwitch lang={lang} page={page} />
    </div>
  );
}
