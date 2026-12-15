import type { IntegrationProvider } from "../types";

const caps = function (this: IntegrationProvider) {
  return this.capabilities;
};

/** Google Analytics 4 Data API — needs OAuth or a service account added to the GA4 property. */
export const ga4: IntegrationProvider = {
  key: "ga4",
  name: "Google Analytics 4 (Data API)",
  category: "web",
  type: "OFFICIAL_API",
  authMethod: "oauth2",
  implementation: "INTERFACE_ONLY",
  capabilities: ["web_analytics"],
  credentials: [{ key: "service_account_json", label: "Service account JSON (Viewer on the GA4 property)", secret: true, required: true }],
  configFields: [{ key: "propertyId", label: "GA4 property ID (numbers only)", required: true }],
  availableData: ["Users, sessions, traffic sources, conversions, purchase revenue (if e-commerce configured)"],
  permissions: ["Service account email added as Viewer in GA4 Admin → Property access"],
  limitations: ["Not implemented yet: requires JWT signing for service accounts (google-auth-library) — see ROADMAP", "Data is processed with up to 24–48h latency"],
  docsUrl: "https://developers.google.com/analytics/devguides/reporting/data/v1",
  defaultSyncMinutes: 1440,
  getCapabilities: caps,
};

export const searchConsole: IntegrationProvider = {
  key: "search_console",
  name: "Google Search Console",
  category: "web",
  type: "OFFICIAL_API",
  authMethod: "oauth2",
  implementation: "INTERFACE_ONLY",
  capabilities: ["search_performance"],
  credentials: [{ key: "service_account_json", label: "Service account JSON (added as user on the property)", secret: true, required: true }],
  configFields: [{ key: "siteUrl", label: "Property (sc-domain:example.uz or https://example.uz/)", required: true }],
  availableData: ["Clicks, impressions, CTR, average position by query/page/country"],
  permissions: ["Service account added as Restricted/Full user in Search Console"],
  limitations: ["Not implemented yet (same auth dependency as GA4)", "Data delayed ~2–3 days, 16 months history"],
  docsUrl: "https://developers.google.com/webmaster-tools/v1/searchanalytics/query",
  defaultSyncMinutes: 1440,
  getCapabilities: caps,
};

type MetricaResp = { totals: number[] };

/** Yandex Metrica Reporting API — OAuth token in header. */
export const yandexMetrica: IntegrationProvider = {
  key: "yandex_metrica",
  name: "Yandex Metrica",
  category: "web",
  type: "OFFICIAL_API",
  authMethod: "oauth2",
  implementation: "IMPLEMENTED",
  capabilities: ["web_analytics"],
  credentials: [{ key: "token", label: "OAuth token (metrika:read)", envVar: "YANDEX_METRICA_TOKEN", secret: true, required: true }],
  configFields: [{ key: "counterId", label: "Counter ID", required: true }],
  availableData: ["Visits, users, pageviews (daily)", "Traffic sources (pending)", "Goals/conversions (pending)"],
  permissions: ["OAuth app with metrika:read scope"],
  limitations: ["Sampling on large ranges", "Rate limits: 30 req/s per IP, quotas per token"],
  docsUrl: "https://yandex.com/dev/metrika/en/stat/",
  defaultSyncMinutes: 1440,
  getCapabilities: caps,
  async testConnection(ctx) {
    const token = await ctx.credential("token");
    if (!token) return { ok: false, message: "Missing YANDEX_METRICA_TOKEN" };
    await ctx.http(`https://api-metrika.yandex.net/management/v1/counter/${ctx.config.counterId}`, { headers: { authorization: `OAuth ${token}` } });
    return { ok: true, message: "Counter accessible" };
  },
  async syncData(ctx) {
    const token = await ctx.credential("token");
    if (!token) throw new Error("Missing YANDEX_METRICA_TOKEN");
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    const r = await ctx.http<MetricaResp>(
      `https://api-metrika.yandex.net/stat/v1/data?ids=${ctx.config.counterId}&metrics=ym:s:visits,ym:s:users,ym:s:pageviews&date1=${yesterday}&date2=${yesterday}`,
      { headers: { authorization: `OAuth ${token}` } },
    );
    const d = new Date(yesterday);
    return {
      recordsFetched: 1,
      metrics: [
        { metricKey: "web.visits", value: r.totals[0] ?? 0, date: d },
        { metricKey: "web.users", value: r.totals[1] ?? 0, date: d },
        { metricKey: "web.pageviews", value: r.totals[2] ?? 0, date: d },
      ],
    };
  },
};
