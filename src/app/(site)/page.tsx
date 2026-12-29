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
  if (points.length < 2) return <div className="h-10 text-xs text-white/30">график появится через пару дней</div>;
  const max = Math.max(...points), min = Math.min(...points), w = 240, h = 40;
  const d = points
    .map((p, i) => `${i ? "L" : "M"}${((i / (points.length - 1)) * w).toFixed(1)},${(h - ((p - min) / (max - min || 1)) * (h - 4) - 2).toFixed(1)}`)
    .join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-10 w-full" preserveAspectRatio="none" aria-hidden>
      <path d={d} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Card({ c }: { c: ChannelStats }) {
  const p = PLATFORM[c.platform];
  const live = PUBLIC_PLATFORMS.includes(c.platform);
  const monthly = c.gained30d ?? c.views30d;
  return (
    <a href={c.url} target="_blank" rel="noreferrer" className="group flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-white/25">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: p.color }}>
            <span className="inline-block size-2 rounded-full" style={{ background: p.color }} />
            {p.name}
          </div>
          <div className="mt-1 truncate text-lg font-bold">{c.title}</div>
        </div>
        <span className="shrink-0 rounded-full bg-white/5 px-2.5 py-1 text-xs text-white/50">{c.owner}</span>
      </div>
      {live && c.updatedAt ? (
        <>
          <div>
            <div className="text-4xl font-extrabold tabular-nums tracking-tight">{fmt(monthly)}</div>
            <div className="mt-1 text-sm text-white/50">
              {c.gained30d != null ? "просмотров за 30 дней" : c.platform === "youtube" ? "просмотров у видео за 30 дней" : "просмотров у постов за 30 дней"}
            </div>
          </div>
          <Spark points={c.history.map((h) => h.views30d ?? 0)} color={p.color} />
          <dl className="grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-sm">
            <div><dt className="text-white/40">Подписчики</dt><dd className="font-semibold tabular-nums">{fmt(c.followers)}</dd></div>
            <div><dt className="text-white/40">{c.platform === "youtube" ? "Видео за 30 дней" : "Постов за 30 дней"}</dt><dd className="font-semibold tabular-nums">{fmt(c.posts30d)}</dd></div>
            {c.totalViews != null && (
              <div className="col-span-2"><dt className="text-white/40">Просмотров за всё время</dt><dd className="font-semibold tabular-nums">{fmt(c.totalViews)}</dd></div>
            )}
          </dl>
        </>
      ) : (
        <div className="flex flex-1 flex-col justify-end gap-1 text-sm text-white/45">
          <div className="text-4xl font-extrabold text-white/15">—</div>
          {live ? "Первые цифры появятся после ближайшего сбора" : "Ждёт подключения аккаунта"}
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
          Цифры собираются автоматически раз в день с публичных страниц каналов.
        </p>
      </header>
      <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {channels.map((c) => <Card key={c.key} c={c} />)}
      </section>
    </main>
  );
}
