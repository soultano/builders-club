import type { Lang } from "@/content/dashboard-i18n";
import { GAME_CASES, GT, type GameCase } from "@/content/games";
import { SITE } from "@/content/site";

type Props = { lang: Lang; nf: Intl.NumberFormat; rate: number; earnedUsd: number; targetUsd: number; orderUrl: string };

const usd = (nf: Intl.NumberFormat, n: number) => `$${nf.format(Math.round(n))}`;

function GoalBar({ lang, nf, earnedUsd, targetUsd }: Pick<Props, "lang" | "nf" | "earnedUsd" | "targetUsd">) {
  const g = GT[lang];
  const pct = targetUsd > 0 ? Math.min(100, (earnedUsd / targetUsd) * 100) : 0;
  const shown = earnedUsd > 0 ? Math.max(pct, 2) : 0;
  const ticks = [0.25, 0.5, 0.75];
  return (
    <section className="relative mt-10 overflow-hidden rounded-3xl border border-[#f5cf6a]/20 bg-[radial-gradient(110%_120%_at_0%_0%,rgba(245,207,106,0.14),transparent_55%),#0f1115] p-6 sm:p-10">
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-72 rounded-full bg-[#f5cf6a]/10 blur-3xl" />
      <div className="relative flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#f5cf6a]/80">{g.goalKicker}</div>
          <div className="mt-3 flex items-baseline gap-3">
            <span className="bg-gradient-to-r from-[#fff3c4] via-[#f5cf6a] to-[#e3a23c] bg-clip-text text-6xl font-extrabold tabular-nums tracking-tight text-transparent sm:text-8xl">
              {usd(nf, earnedUsd)}
            </span>
            <span className="text-white/50">{g.earned}</span>
          </div>
          <div className="mt-1 text-white/60">{g.of(usd(nf, targetUsd))}</div>
        </div>
        <div className="text-right">
          <div className="text-4xl font-extrabold tabular-nums sm:text-5xl">{pct.toFixed(pct > 0 && pct < 10 ? 1 : 0)}%</div>
          {pct >= 100 && <div className="mt-1 font-bold text-[#f5cf6a]">{g.reached}</div>}
        </div>
      </div>

      <div className="relative mt-8">
        <div className="relative h-7 overflow-hidden rounded-full border border-white/10 bg-white/[0.05] shadow-[inset_0_2px_8px_rgba(0,0,0,0.5)] sm:h-9"
          role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={g.goalKicker}>
          {ticks.map((t) => (
            <span key={t} aria-hidden className="absolute inset-y-0 w-px bg-white/10" style={{ left: `${t * 100}%` }} />
          ))}
          {shown > 0 && (
            <div className="goal-fill absolute inset-y-0 left-0 overflow-hidden rounded-full bg-gradient-to-r from-[#e3a23c] via-[#f5cf6a] to-[#fff0b3] shadow-[0_0_30px_rgba(245,207,106,0.55)]"
              style={{ width: `${shown}%` }}>
              <span aria-hidden className="goal-sheen absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent" />
            </div>
          )}
        </div>
        <div className="relative mt-2 h-5 text-xs tabular-nums text-white/40">
          <span className="absolute left-0">$0</span>
          {ticks.map((t) => (
            <span key={t} className={`absolute -translate-x-1/2 ${t === 0.5 ? "" : "hidden sm:inline"}`} style={{ left: `${t * 100}%` }}>{usd(nf, targetUsd * t)}</span>
          ))}
          <span className="absolute right-0 font-bold text-[#f5cf6a]">🏆 {usd(nf, targetUsd)}</span>
        </div>
      </div>
      <p className="relative mt-5 max-w-2xl text-sm text-white/45">{g.goalNote}</p>
    </section>
  );
}

function GameCard({ lang, c }: { lang: Lang; c: GameCase }) {
  const g = GT[lang];
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition hover:-translate-y-1 hover:border-white/25 hover:bg-white/[0.05]">
      <div className="relative aspect-[4/3] overflow-hidden bg-black/40">
        {/* eslint-disable-next-line @next/next/no-img-element -- small static covers, already sized webp */}
        <img src={`/games/${c.key}.webp`} alt={c.title[lang]} loading="lazy" width={800} height={600}
          className="size-full object-cover transition duration-500 group-hover:scale-[1.04]" />
        <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider backdrop-blur" style={{ color: c.accent }}>
          {c.genre[lang]}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-xl font-extrabold">{c.title[lang]}</h3>
        <p className="mt-2 text-sm leading-relaxed text-white/60">{c.text[lang]}</p>
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {c.tags.map((t) => (
            <li key={t.en} className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-white/60">{t[lang]}</li>
          ))}
        </ul>
        <div className="mt-auto pt-5">
          {c.bot ? (
            <a href={`https://t.me/${c.bot}`} target="_blank" rel="noreferrer" title={`@${c.bot}`}
              className="flex items-center justify-between rounded-xl border border-white/10 px-4 py-2.5 text-sm font-bold transition hover:border-transparent hover:bg-[#f5cf6a] hover:text-black">
              <span className="truncate">{g.play}</span>
              <span aria-hidden>→</span>
            </a>
          ) : (
            <div className="rounded-xl border border-dashed border-white/15 px-4 py-2.5 text-sm font-semibold text-white/45">{c.soon?.[lang]}</div>
          )}
        </div>
      </div>
    </article>
  );
}

function Cta({ lang, nf, rate, orderUrl }: Pick<Props, "lang" | "nf" | "rate" | "orderUrl">) {
  const g = GT[lang];
  const price = SITE.offerPriceUzs;
  return (
    <section className="relative mt-16 overflow-hidden rounded-3xl border border-[#f5cf6a]/25 bg-[radial-gradient(100%_100%_at_100%_0%,rgba(178,107,255,0.22),transparent_55%),radial-gradient(90%_90%_at_0%_100%,rgba(47,191,113,0.18),transparent_60%),#0d0f14] p-6 sm:p-10">
      <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <div className="inline-flex rounded-full border border-[#f5cf6a]/30 bg-[#f5cf6a]/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#f5cf6a]">{g.ctaKicker}</div>
          <h2 className="mt-4 max-w-2xl text-3xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">{g.ctaTitle}</h2>
          <p className="mt-4 max-w-xl text-white/65 sm:text-lg">{g.ctaText}</p>
        </div>
        <div className="lg:text-right">
          <div className="bg-gradient-to-r from-[#fff3c4] via-[#f5cf6a] to-[#e3a23c] bg-clip-text text-5xl font-extrabold tabular-nums tracking-tight text-transparent sm:text-6xl">
            {nf.format(price)} <span className="text-2xl sm:text-3xl">{lang === "en" ? "UZS" : lang === "uz" ? "so‘m" : "сум"}</span>
          </div>
          <div className="mt-1 text-sm tabular-nums text-white/50">(≈ {usd(nf, price / rate)})</div>
        </div>
      </div>
      <div className="relative mt-8 flex flex-col gap-5 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <ul className="flex flex-wrap gap-2">
          {g.ctaTerms.map((x) => (
            <li key={x} className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/75">{x}</li>
          ))}
        </ul>
        <a href={orderUrl} target="_blank" rel="noreferrer"
          className="shrink-0 rounded-full bg-[#f5cf6a] px-7 py-3.5 text-center font-extrabold text-black shadow-[0_0_40px_rgba(245,207,106,0.35)] transition hover:bg-[#ffe08a]">{g.cta} →</a>
      </div>
    </section>
  );
}

export function GamesPage(p: Props) {
  return (
    <>
      <GoalBar {...p} />
      <section className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {GAME_CASES.map((c) => <GameCard key={c.key} lang={p.lang} c={c} />)}
      </section>
      <Cta {...p} />
    </>
  );
}
