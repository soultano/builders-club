import { getDashboard, type ChannelStats } from "@/modules/social/service";
import { PUBLIC_PLATFORMS, type Platform } from "@/content/channels";

export const revalidate = 3600;

const PLATFORM: Record<Platform, { name: string; color: string }> = {
  telegram: { name: "Telegram", color: "#2aabee" },
  youtube: { name: "YouTube", color: "#ff3b30" },
  instagram: { name: "Instagram", color: "#e1306c" },
  tiktok: { name: "TikTok", color: "#25f4ee" },
  threads: { name: "Threads", color: "#bdbdbd" },
};

const fmt = (n: number | null) => (n == null ? "—" : new Intl.NumberFormat("ru-RU").format(n));
const short = (n: number) =>
  n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(".0", "")} млн` : n >= 1e4 ? `${Math.round(n / 1e3)} тыс` : fmt(n);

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

function Row({ c }: { c: ChannelStats }) {
  const p = PLATFORM[c.platform];
  const live = c.updatedAt != null;
  const monthly = c.gained30d ?? c.views30d;
  return (
    <a href={c.url} target="_blank" rel="noreferrer" className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 transition hover:border-white/25 sm:grid-cols-[minmax(0,1fr)_7rem_7rem_6rem_6rem]">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: p.color }} />
        <span className="hidden shrink-0 text-[11px] font-semibold uppercase tracking-wider sm:inline" style={{ color: p.color }}>{p.name}</span>
        <span className="truncate font-bold">{c.title}</span>
        <span className="hidden shrink-0 rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-white/45 sm:inline">{c.owner}</span>
      </div>
      {live ? (
        <>
          <div className="text-right">
            <div className="text-lg font-extrabold tabular-nums leading-tight">{fmt(monthly)}</div>
            <div className="text-[11px] text-white/40">просмотров/30 дн</div>
          </div>
          <div className="hidden text-right sm:block">
            <div className="font-semibold tabular-nums leading-tight">{fmt(c.followers)}</div>
            <div className="text-[11px] text-white/40">подписчиков</div>
          </div>
          <div className="hidden text-right sm:block">
            <div className="font-semibold tabular-nums leading-tight">{fmt(c.posts30d)}</div>
            <div className="text-[11px] text-white/40">{c.platform === "youtube" ? "видео/30 дн" : "постов/30 дн"}</div>
          </div>
          <div className="hidden justify-self-end sm:block"><Spark points={c.history.map((h) => h.views30d ?? 0)} color={p.color} /></div>
          <div className="col-span-2 flex gap-4 text-[11px] text-white/40 sm:hidden">
            <span style={{ color: p.color }}>{p.name}</span>
            <span>{fmt(c.followers)} подписчиков</span>
            <span>{fmt(c.posts30d)} {c.platform === "youtube" ? "видео" : "постов"}/30 дн</span>
          </div>
        </>
      ) : (
        <div className="text-right text-xs text-white/35 sm:col-span-4">
          {PUBLIC_PLATFORMS.includes(c.platform) ? "цифры после ближайшего сбора" : "ждёт подключения аккаунта"}
        </div>
      )}
    </a>
  );
}

export default async function Dashboard() {
  const channels = await getDashboard();
  const counted = channels.filter((c) => c.updatedAt);
  const totalViews = counted.reduce((s, c) => s + (c.gained30d ?? c.views30d ?? 0), 0);
  const totalFollowers = counted.reduce((s, c) => s + (c.followers ?? 0), 0);
  const updated = counted.map((c) => c.updatedAt!.getTime()).sort().at(-1);

  return (
    <main className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
      <header className="flex flex-col gap-8 border-b border-white/10 pb-10">
        <div className="text-sm font-semibold uppercase tracking-[0.2em] text-white/40">Builders Club · claudebro.uz</div>
        <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">Сколько людей нас смотрит каждый месяц</h1>
        <div className="flex flex-wrap gap-x-12 gap-y-6">
          <div>
            <div className="text-5xl font-extrabold tabular-nums tracking-tight text-[#f5cf6a] sm:text-7xl">{short(totalViews)}</div>
            <div className="mt-1 text-sm text-white/50">просмотров за 30 дней, все каналы</div>
          </div>
          <div>
            <div className="text-5xl font-extrabold tabular-nums tracking-tight sm:text-7xl">{short(totalFollowers)}</div>
            <div className="mt-1 text-sm text-white/50">подписчиков</div>
          </div>
        </div>
        <p className="text-sm text-white/40">
          {updated ? `Обновлено ${new Date(updated).toLocaleString("ru-RU", { timeZone: "Asia/Tashkent", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })} (Ташкент). ` : ""}
          Цифры собираются автоматически раз в день: публичные страницы Telegram и YouTube, официальные API Instagram и Threads.
        </p>
      </header>
      <section className="mt-8 flex flex-col gap-2">
        {channels.map((c) => <Row key={c.key} c={c} />)}
      </section>
    </main>
  );
}
