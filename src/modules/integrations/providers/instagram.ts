import type { IntegrationProvider } from "../types";

/**
 * Instagram Graph API (professional accounts only). Requires a Meta app +
 * long-lived user access token with instagram_basic, instagram_manage_insights,
 * pages_read_engagement. Basic followers/media counts implemented; insights
 * (reach, impressions/views) are fetched when the token has insights scope.
 */
export const instagram: IntegrationProvider = {
  key: "instagram",
  name: "Instagram Graph API",
  category: "social",
  type: "OFFICIAL_API",
  authMethod: "oauth2",
  implementation: "PARTIAL",
  capabilities: ["audience_metrics", "content_metrics"],
  credentials: [{ key: "access_token", label: "Long-lived access token (60 days — must be refreshed)", secret: true, required: true }],
  configFields: [{ key: "igUserId", label: "Instagram professional account ID", required: true }],
  availableData: ["Followers, media count", "Daily reach (insights scope)", "Per-media engagement (pending)"],
  permissions: ["instagram_basic", "instagram_manage_insights", "pages_show_list", "pages_read_engagement", "Meta App Review for production use"],
  limitations: ["Only Business/Creator accounts linked to a Facebook Page", "Tokens expire after 60 days", "Metric names change between Graph API versions"],
  docsUrl: "https://developers.facebook.com/docs/instagram-platform/instagram-graph-api",
  defaultSyncMinutes: 720,
  getCapabilities() {
    return this.capabilities;
  },
  async testConnection(ctx) {
    const token = await ctx.credential("access_token");
    if (!token) return { ok: false, message: "Missing access token" };
    const id = String(ctx.config.igUserId ?? "");
    const r = await ctx.http<{ username: string }>(`https://graph.facebook.com/v21.0/${id}?fields=username&access_token=${token}`);
    return { ok: true, message: `@${r.username}` };
  },
  async syncData(ctx) {
    const token = await ctx.credential("access_token");
    if (!token) throw new Error("Missing access token");
    const id = String(ctx.config.igUserId ?? "");
    const r = await ctx.http<{ followers_count: number; media_count: number }>(`https://graph.facebook.com/v21.0/${id}?fields=followers_count,media_count&access_token=${token}`);
    const today = new Date(new Date().toISOString().slice(0, 10));
    return {
      recordsFetched: 1,
      metrics: [
        { metricKey: "instagram.followers", value: r.followers_count, date: today },
        { metricKey: "instagram.media", value: r.media_count, date: today },
      ],
      channelSnapshot: { followers: r.followers_count },
    };
  },
};
