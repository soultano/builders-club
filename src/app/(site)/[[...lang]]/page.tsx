import { notFound } from "next/navigation";
import { getDashboard, type ChannelStats } from "@/modules/social/service";
import { usdToUzs } from "@/modules/social/usd-rate";
import { CHANNELS, PUBLIC_PLATFORMS, type Platform } from "@/content/channels";
import { adPriceUsd, bundleUsd } from "@/modules/social/pricing";
import { LANGS, T, langPath, parseLang, type Lang } from "@/content/dashboard-i18n";
import { SITE } from "@/content/site";

export const revalidate = 3600;
export const dynamicParams = false;
export function generateStaticParams() {
  return [{ lang: [] }, { lang: ["uz"] }, { lang: ["en"] }];
}

const PLATFORM: Record<Platform, { name: string; color: string }> = {
  telegram: { name: "Telegram", color: "#2aabee" },
  youtube: { name: "YouTube", color: "#ff3b30" },
  instagram: { name: "Instagram", color: "#e1306c" },
  tiktok: { name: "TikTok", color: "#25f4ee" },
  threads: { name: "Threads", color: "#bdbdbd" },
};

const BOT = SITE.payBot ?? "Claudebrouz_bot";
/** Telegram deep link; payload is logged by the leads bot (only [A-Za-z0-9_-], ≤64). */
const orderUrl = (payload: string) => `https://t.me/${BOT}?start=${payload.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 64)}`;

type Ctx = { t: (typeof T)[Lang]; nf: Intl.NumberFormat; rate: number; lang: Lang };

const fmt = (ctx: Ctx, n: number | null) => (n == null ? "—" : ctx.nf.format(n));
const short = (ctx: Ctx, n: number) =>
  n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(".0", "")} ${ctx.t.mln}` : n >= 1e4 ? `${Math.round(n / 1e3)} ${ctx.t.thousand}` : fmt(ctx, n);
/** UZS rounded to 10 000 so prices read cleanly. */
const uzs = (ctx: Ctx, usd: number) => `${ctx.nf.format(Math.round((usd * ctx.rate) / 10_000) * 10_000)} ${ctx.t.sum}`;
const usd = (ctx: Ctx, n: number) => `$${ctx.nf.format(n)}`;

function Spark({ points, color }: { points: number[]; color: string }) {
  if (points.length < 2) return <div className="h-6 w-24" aria-hidden />;
  const max = Math.max(...points), min = Math.min(...points), w = 96, h = 24;
  const d = points
    .map((p, i) => `${i ? "L" : "M"}${((i / (points.length - 1)) * w).toFixed(1)},${(h - ((p - min) / (max - min || 1)) * (h - 4) - 2).toFixed(1)}`)
    .join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-6 w-24" preserveAspectRatio="none" aria-hidden>
      <path d={d} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Price({ ctx, c, price }: { ctx: Ctx; c: ChannelStats; price: number }) {
  return (
    <a href={orderUrl(`ad_${c.key.replace(":", "_")}`)} target="_blank" rel="noreferrer" title={ctx.t.adPrice}
      className="group flex items-center justify-end gap-2 rounded-lg px-2 py-1 text-right transition hover:bg-[#f5cf6a]/10">
      <span>
        <span className="block font-extrabold tabular-nums leading-tight text-[#f5cf6a]">{uzs(ctx, price)}</span>
        <span className="block text-[11px] tabular-nums text-white/45">({usd(ctx, price)}) · {ctx.t.order} →</span>
      </span>
    </a>
  );
}

function Row({ ctx, c, price }: { ctx: Ctx; c: ChannelStats; price: number }) {
  const p = PLATFORM[c.platform];
  const live = c.updatedAt != null;
  const monthly = c.gained30d ?? c.views30d;
  const yt = c.platform === "youtube";
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 transition hover:border-white/25 lg:grid-cols-[minmax(0,1fr)_7rem_7rem_6rem_6rem_9.5rem]">
      <a href={c.url} target="_blank" rel="noreferrer" className="flex min-w-0 items-center gap-2.5 hover:underline">
        <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: p.color }} />
        <span className="hidden shrink-0 text-[11px] font-semibold uppercase tracking-wider sm:inline" style={{ color: p.color }}>{p.name}</span>
        <span className="truncate font-bold">{c.title}</span>
        <span className="hidden shrink-0 rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-white/45 sm:inline">{c.owner}</span>
      </a>
      {live ? (
        <>
          <div className="text-right">
            <div className="text-lg font-extrabold tabular-nums leading-tight">{fmt(ctx, monthly)}</div>
            <div className="text-[11px] text-white/40">{ctx.t.views30}</div>
          </div>
          <div className="hidden text-right lg:block">
            <div className="font-semibold tabular-nums leading-tight">{fmt(ctx, c.followers)}</div>
            <div className="text-[11px] text-white/40">{ctx.t.followersCol}</div>
          </div>
          <div className="hidden text-right lg:block">
            <div className="font-semibold tabular-nums leading-tight">{fmt(ctx, c.posts30d)}</div>
            <div className="text-[11px] text-white/40">{ctx.t.posts30(yt)}</div>
          </div>
          <div className="hidden justify-self-end lg:block"><Spark points={c.history.map((h) => h.views30d ?? 0)} color={p.color} /></div>
          <div className="text-[11px] text-white/40 lg:hidden flex flex-wrap gap-x-4">
            <span className="sm:hidden" style={{ color: p.color }}>{p.name}</span>
            <span>{fmt(ctx, c.followers)} {ctx.t.followers}</span>
            <span>{fmt(ctx, c.posts30d)} {ctx.t.postsShort(yt)}/30</span>
          </div>
        </>
      ) : (
        <>
          <div className="text-right text-xs text-white/35 lg:col-span-4">
            {PUBLIC_PLATFORMS.includes(c.platform) ? ctx.t.waitCollect : ctx.t.waitConnect}
          </div>
          <div className="lg:hidden" />
        </>
      )}
      <Price ctx={ctx} c={c} price={price} />
    </div>
  );
}

function Bundle({ ctx, retail }: { ctx: Ctx; retail: number }) {
  const bundle = bundleUsd(retail);
  const save = retail - bundle;
  return (
    <section className="mt-10 grid gap-6 rounded-2xl border border-[#f5cf6a]/30 bg-[#f5cf6a]/[0.06] p-6 sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
      <div>
        <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#f5cf6a]/80">{ctx.t.bundleKicker}</div>
        <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{ctx.t.bundleTitle}</h2>
        <p className="mt-2 max-w-xl text-sm text-white/60">{ctx.t.bundleText(CHANNELS.length)}</p>
      </div>
      <div className="flex flex-col items-start gap-3 sm:items-end">
        <div className="text-sm text-white/45">
          {ctx.t.bundleRetail}: <s className="tabular-nums">{uzs(ctx, retail)} ({usd(ctx, retail)})</s>
        </div>
        <div className="text-right">
          <div className="text-4xl font-extrabold tabular-nums tracking-tight text-[#f5cf6a] sm:text-5xl">{uzs(ctx, bundle)}</div>
          <div className="mt-1 text-sm tabular-nums text-white/60">({usd(ctx, bundle)}) · {ctx.t.bundleSave(usd(ctx, save))}</div>
        </div>
        <a href={orderUrl("ad_bundle")} target="_blank" rel="noreferrer"
          className="rounded-full bg-[#f5cf6a] px-6 py-3 font-bold text-black transition hover:bg-[#ffe08a]">{ctx.t.bundleCta}</a>
      </div>
    </section>
  );
}

/** Channels below this follower count are left out: a viral video on a tiny channel gives a meaningless %. */
const ER_MIN_FOLLOWERS = 1000;
/** Average views of one post and that as a share of followers (no likes/comments data yet). */
const postReach = (c: ChannelStats) => {
  const views = c.gained30d ?? c.views30d;
  if (!c.updatedAt || !views || !c.posts30d || !c.followers || c.followers < ER_MIN_FOLLOWERS) return null;
  const perPost = views / c.posts30d;
  return { perPost, r: perPost / c.followers, followers: c.followers };
};
const pct = (ctx: Ctx, r: number) => `${ctx.nf.format(Math.round(r * 100))}%`;

function Engagement({ ctx, channels }: { ctx: Ctx; channels: ChannelStats[] }) {
  const rows = channels
    .map((c) => ({ c, x: postReach(c) }))
    .filter((v): v is { c: ChannelStats; x: NonNullable<ReturnType<typeof postReach>> } => v.x != null)
    .sort((a, b) => b.x.r - a.x.r)
    .map(({ c, x }) => ({ c, ...x }));
  if (!rows.length) return null;
  /** weighted: all views per post over all followers */
  const avg = rows.reduce((s, x) => s + x.perPost, 0) / rows.reduce((s, x) => s + x.followers, 0);
  const max = Math.max(1, rows[0].r);
  return (
    <section className="mt-16 grid gap-8 border-t border-white/10 pt-12 lg:grid-cols-[1fr_1.2fr]">
      <div>
        <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#f5cf6a]/80">{ctx.t.erKicker}</div>
        <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{ctx.t.erTitle}</h2>
        <div className="mt-6 text-6xl font-extrabold tabular-nums tracking-tight text-[#f5cf6a] sm:text-7xl">{pct(ctx, avg)}</div>
        <div className="mt-1 text-sm text-white/50">{ctx.t.erAvg}</div>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-white/60">{ctx.t.erText}</p>
      </div>
      <div className="flex flex-col gap-2.5">
        {rows.map(({ c, r, perPost }) => (
          <div key={c.key} className="grid grid-cols-[6.5rem_1fr_2.5rem_6rem] items-center gap-3 text-sm sm:grid-cols-[12rem_1fr_3.5rem_7rem]">
            <span className="truncate"><span style={{ color: PLATFORM[c.platform].color }}>●</span> {c.title}</span>
            <span className="h-2 overflow-hidden rounded-full bg-white/5">
              <span className="block h-full rounded-full" style={{ width: `${Math.max(3, (r / max) * 100)}%`, background: PLATFORM[c.platform].color }} />
            </span>
            <span className="text-right font-bold tabular-nums">{pct(ctx, r)}</span>
            <span className="whitespace-nowrap text-right text-xs tabular-nums text-white/45">{short(ctx, Math.round(perPost))} {ctx.t.perPost}</span>
          </div>
        ))}
        <p className="mt-2 text-xs leading-relaxed text-white/35">{ctx.t.erNote}</p>
      </div>
    </section>
  );
}

function HowWeWork({ t }: { t: Ctx["t"] }) {
  return (
    <section className="mt-16 border-t border-white/10 pt-12">
      <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#f5cf6a]/80">{t.howKicker}</div>
      <h2 className="mt-2 max-w-3xl text-2xl font-extrabold tracking-tight sm:text-4xl">{t.howTitle}</h2>
      <p className="mt-4 max-w-2xl text-white/60">{t.howIntro}</p>
      <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {t.steps.map((x, i) => (
          <li key={x.title} className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
            <div className="flex items-center gap-3">
              <span className="grid size-8 place-items-center rounded-full bg-[#f5cf6a] text-sm font-extrabold text-black">{i + 1}</span>
              <h3 className="text-lg font-bold">{x.title}</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-white/60">{x.text}</p>
          </li>
        ))}
      </ol>
      <div className="mt-8 grid gap-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
        <div>
          <h3 className="text-xl font-extrabold">{t.getTitle}</h3>
          <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {t.get.map((g) => (
              <li key={g} className="flex gap-2.5 text-sm leading-relaxed text-white/70"><span className="text-[#f5cf6a]">✓</span>{g}</li>
            ))}
          </ul>
        </div>
        <a href={orderUrl("ad_howto")} target="_blank" rel="noreferrer"
          className="justify-self-start rounded-full bg-[#f5cf6a] px-6 py-3 font-bold text-black transition hover:bg-[#ffe08a]">{t.howCta}</a>
      </div>
    </section>
  );
}

function LangSwitch({ lang }: { lang: Lang }) {
  return (
    <nav className="flex gap-1 text-xs font-semibold uppercase">
      {LANGS.map((l) => (
        <a key={l} href={langPath(l)} hrefLang={l} aria-current={l === lang ? "page" : undefined}
          className={`rounded-full px-2.5 py-1 transition ${l === lang ? "bg-white/15 text-white" : "text-white/45 hover:text-white"}`}>{l}</a>
      ))}
    </nav>
  );
}

export default async function Dashboard({ params }: { params: Promise<{ lang?: string[] }> }) {
  const lang = parseLang((await params).lang);
  if (!lang) notFound();
  const t = T[lang];
  const [channels, fx] = await Promise.all([getDashboard(), usdToUzs()]);
  const ctx: Ctx = { t, lang, rate: fx.rate, nf: new Intl.NumberFormat(t.locale === "en-US" ? "en-US" : "ru-RU") };
  const prices = new Map(channels.map((c) => [c.key, adPriceUsd(c, c.priceUsd)]));
  const retail = [...prices.values()].reduce((s, v) => s + v, 0);
  const counted = channels.filter((c) => c.updatedAt);
  const totalViews = counted.reduce((s, c) => s + (c.gained30d ?? c.views30d ?? 0), 0);
  const totalFollowers = counted.reduce((s, c) => s + (c.followers ?? 0), 0);
  const updated = counted.map((c) => c.updatedAt!.getTime()).sort().at(-1);

  return (
    <main className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
      <header className="flex flex-col gap-8 border-b border-white/10 pb-10">
        <div className="flex items-center justify-between gap-4">
          <div className="text-sm font-semibold uppercase tracking-[0.2em] text-white/40">{t.kicker}</div>
          <LangSwitch lang={lang} />
        </div>
        <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">{t.title}</h1>
        <div className="flex flex-wrap gap-x-12 gap-y-6">
          <div>
            <div className="text-5xl font-extrabold tabular-nums tracking-tight text-[#f5cf6a] sm:text-7xl">{short(ctx, totalViews)}</div>
            <div className="mt-1 text-sm text-white/50">{t.totalViews}</div>
          </div>
          <div>
            <div className="text-5xl font-extrabold tabular-nums tracking-tight sm:text-7xl">{short(ctx, totalFollowers)}</div>
            <div className="mt-1 text-sm text-white/50">{t.followers}</div>
          </div>
        </div>
        <p className="text-sm text-white/40">
          {updated ? t.updated(new Date(updated).toLocaleString(t.locale, { timeZone: "Asia/Tashkent", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })) : ""}
          {t.source}
        </p>
      </header>
      <section className="mt-8 flex flex-col gap-2">
        {channels.map((c) => <Row key={c.key} ctx={ctx} c={c} price={prices.get(c.key)!} />)}
      </section>
      <Bundle ctx={ctx} retail={retail} />
      <p className="mt-4 text-xs text-white/35">{t.rateNote(ctx.nf.format(fx.rate), fx.date ?? "—")}</p>
      <Engagement ctx={ctx} channels={channels} />
      <HowWeWork t={t} />
    </main>
  );
}
