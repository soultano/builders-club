import type { IntegrationProvider } from "../types";

type ChannelsResp = { items?: { statistics: { subscriberCount?: string; viewCount: string; videoCount: string; hiddenSubscriberCount: boolean } }[] };

/**
 * YouTube Data API v3 (API key) — public channel statistics: IMPLEMENTED.
 * YouTube Analytics API (watch time, estimated revenue, demographics) needs
 * OAuth 2.0 consent from the channel owner — INTERFACE ONLY until a Google
 * OAuth client is configured.
 */
export const youtube: IntegrationProvider = {
  key: "youtube",
  name: "YouTube (Data API v3 + Analytics API)",
  category: "social",
  type: "OFFICIAL_API",
  authMethod: "api_key",
  implementation: "PARTIAL",
  capabilities: ["audience_metrics", "content_metrics", "revenue_estimates"],
  credentials: [
    { key: "api_key", label: "Google Cloud API key with YouTube Data API v3 enabled", envVar: "YOUTUBE_API_KEY", secret: true, required: true },
    { key: "oauth_refresh_token", label: "OAuth refresh token (Analytics API — not yet implemented)", secret: true, required: false },
  ],
  configFields: [{ key: "channelId", label: "Channel ID (UC…)", required: true }],
  availableData: ["Subscribers, total views, video count (Data API)", "Watch time, estimated revenue, audience (Analytics API, OAuth — pending)"],
  permissions: ["API key: none beyond enabling the API", "Analytics: OAuth scopes yt-analytics.readonly, yt-analytics-monetary.readonly"],
  limitations: ["Data API quota 10,000 units/day (channels.list = 1 unit)", "Subscriber counts are rounded by YouTube", "Revenue only via Analytics API with owner OAuth"],
  docsUrl: "https://developers.google.com/youtube/v3/docs/channels/list",
  defaultSyncMinutes: 720,
  getCapabilities() {
    return this.capabilities;
  },
  async testConnection(ctx) {
    const key = await ctx.credential("api_key");
    if (!key) return { ok: false, message: "Missing YOUTUBE_API_KEY" };
    const id = String(ctx.config.channelId ?? "");
    if (!id) return { ok: false, message: "Configure channelId" };
    const r = await ctx.http<ChannelsResp>(`https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${encodeURIComponent(id)}&key=${key}`);
    return { ok: !!r.items?.length, message: r.items?.length ? "Channel found" : "Channel not found" };
  },
  async syncData(ctx) {
    const key = await ctx.credential("api_key");
    if (!key) throw new Error("Missing YOUTUBE_API_KEY");
    const id = String(ctx.config.channelId ?? "");
    const r = await ctx.http<ChannelsResp>(`https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${encodeURIComponent(id)}&key=${key}`);
    const s = r.items?.[0]?.statistics;
    if (!s) throw new Error("Channel not found");
    const today = new Date(new Date().toISOString().slice(0, 10));
    const subs = s.hiddenSubscriberCount ? undefined : Number(s.subscriberCount);
    return {
      recordsFetched: 1,
      metrics: [
        ...(subs !== undefined ? [{ metricKey: "youtube.subscribers", value: subs, date: today }] : []),
        { metricKey: "youtube.views", value: Number(s.viewCount), date: today },
        { metricKey: "youtube.videos", value: Number(s.videoCount), date: today },
      ],
      channelSnapshot: { subscribers: subs, views: Number(s.viewCount) },
    };
  },
};
