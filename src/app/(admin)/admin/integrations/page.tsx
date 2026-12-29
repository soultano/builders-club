/* eslint-disable @next/next/no-html-link-for-pages -- the OAuth "connect" buttons go to API routes and need a full page navigation */
import Link from "next/link";
import { AdminPageTitle } from "@/components/admin/page-title";
import { Badge, Table, Td, buttonClass } from "@/components/ui/primitives";
import { requirePageUser } from "@/lib/auth/guard";
import { db } from "@/lib/database/client";
import { getProvider } from "@/modules/integrations/registry";
import { instagramConfigured } from "@/modules/social/instagram";
import { connectedYouTubeChannels, youtubeAnalyticsConfigured } from "@/modules/social/youtube-analytics";
import { threadsConfigured } from "@/modules/social/threads";

function freshness(d: Date | null, freqMin: number | null) {
  if (!d) return "never";
  const ageMin = (Date.now() - d.getTime()) / 60000;
  const label = ageMin < 60 ? `${Math.round(ageMin)}m ago` : ageMin < 2880 ? `${Math.round(ageMin / 60)}h ago` : `${Math.round(ageMin / 1440)}d ago`;
  return freqMin && ageMin > freqMin * 2 ? `${label} (stale)` : label;
}

export default async function IntegrationsPage({ searchParams }: { searchParams: Promise<{ instagram?: string; threads?: string; youtube?: string }> }) {
  await requirePageUser("integrations.read");
  const { instagram: ig, threads: th, youtube: yt } = await searchParams;
  const ytChannels = await connectedYouTubeChannels().catch(() => []);
  const rows = await db.integration.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }], include: { project: { select: { name: true } }, channel: { select: { name: true } } } });
  return (
    <>
      <AdminPageTitle
        title="Integrations"
        description="Capability registry. Status reflects reality: NOT_CONNECTED until a connection test succeeds. Money events from integrations become proposals — never ledger rows."
      />
      <section className="mb-6 flex flex-wrap items-center gap-4 rounded-card border border-line p-4">
        <div className="min-w-0 flex-1">
          <div className="font-semibold">Instagram → дашборд claudebro.uz</div>
          <div className="text-sm text-muted">
            Официальный вход Meta (аккаунты «Автор» или «Бизнес»). Пароль не передаётся, токен хранится зашифрованным. На экране Meta отметьте все аккаунты, которые нужны на дашборде.
          </div>
          {ig && (
            <div className="mt-2 text-sm font-medium">
              {ig.startsWith("ok_") ? `Подключён @${ig.slice(3)}, цифры уже на дашборде.` : `Не получилось: ${ig}`}
            </div>
          )}
        </div>
        {instagramConfigured() ? (
          <a href="/api/admin/instagram/connect" className={buttonClass("primary")}>Подключить Instagram</a>
        ) : (
          <span className="text-sm text-muted">Нужны META_APP_ID, META_APP_SECRET и META_IG_CONFIG_ID</span>
        )}
      </section>
      <section className="mb-6 flex flex-wrap items-center gap-4 rounded-card border border-line p-4">
        <div className="min-w-0 flex-1">
          <div className="font-semibold">Threads → дашборд claudebro.uz</div>
          <div className="text-sm text-muted">Официальный вход Threads. Пароль не передаётся, токен хранится зашифрованным и продлевается сам. Один вход = один аккаунт.</div>
          {th && (
            <div className="mt-2 text-sm font-medium">
              {th.startsWith("ok_") ? `Подключён @${th.slice(3)}, цифры уже на дашборде.` : `Не получилось: ${th}`}
            </div>
          )}
        </div>
        {threadsConfigured() ? (
          <a href="/api/admin/threads/connect" className={buttonClass("primary")}>Подключить Threads</a>
        ) : (
          <span className="text-sm text-muted">Нужны THREADS_APP_ID и THREADS_APP_SECRET</span>
        )}
      </section>
      <section className="mb-6 flex flex-wrap items-center gap-4 rounded-card border border-line p-4">
        <div className="min-w-0 flex-1">
          <div className="font-semibold">YouTube Analytics → дашборд claudebro.uz</div>
          <div className="text-sm text-muted">
            Вход через Google: просмотры за 30 дней как в Studio, со старыми видео. Пароль не передаётся, токен хранится зашифрованным. Один вход = один канал: если Google спросит, выберите сам канал (soul life, Vice Decoded, Пятое полушарие).
          </div>
          {ytChannels.length > 0 && (
            <div className="mt-2 text-sm">Подключены: {ytChannels.map((c) => `${c.name}${c.status === "CONNECTED" ? "" : ` (${c.status}${c.lastError ? `: ${c.lastError}` : ""})`}`).join(", ")}</div>
          )}
          {yt && (
            <div className="mt-2 text-sm font-medium">
              {yt.startsWith("ok_") ? `Подключён @${yt.slice(3)}, цифры уже на дашборде.` : `Не получилось: ${yt}`}
            </div>
          )}
        </div>
        {youtubeAnalyticsConfigured() ? (
          <a href="/api/admin/youtube/connect" className={buttonClass("primary")}>Подключить YouTube</a>
        ) : (
          <span className="text-sm text-muted">Нужны GOOGLE_CLIENT_ID и GOOGLE_CLIENT_SECRET</span>
        )}
      </section>
      <Table head={["Integration", "Type", "Auth", "Implementation", "Capabilities", "Status", "Last success", "Last error", "Linked to"]}>
        {rows.map((i) => {
          const p = getProvider(i.provider);
          return (
            <tr key={i.id}>
              <Td><Link href={`/admin/integrations/${i.id}`} className="font-medium underline-offset-2 hover:underline">{i.name}</Link><div className="text-xs text-muted">{i.provider}</div></Td>
              <Td>{i.type}</Td>
              <Td>{i.authMethod}</Td>
              <Td><Badge tone="outline">{p?.implementation ?? "UNKNOWN"}</Badge></Td>
              <Td className="text-xs">{p?.capabilities.join(", ")}</Td>
              <Td><Badge tone={i.status === "CONNECTED" ? "solid" : "default"}>{i.status}</Badge></Td>
              <Td className="whitespace-nowrap text-xs">{freshness(i.lastSuccessAt, i.syncFrequencyMinutes)}</Td>
              <Td className="max-w-xs truncate text-xs text-muted">{i.lastError}</Td>
              <Td className="text-xs">{i.project?.name ?? i.channel?.name ?? "—"}</Td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}
