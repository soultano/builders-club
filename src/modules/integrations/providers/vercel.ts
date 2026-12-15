import type { IntegrationProvider } from "../types";

type Deployment = { uid: string; state: string; created: number; name: string };

/** Vercel REST API — deployments & build health. */
export const vercel: IntegrationProvider = {
  key: "vercel",
  name: "Vercel",
  category: "dev",
  type: "OFFICIAL_API",
  authMethod: "api_key",
  implementation: "IMPLEMENTED",
  capabilities: ["deployments"],
  credentials: [{ key: "token", label: "Vercel access token (scoped to team, read-only use)", envVar: "VERCEL_TOKEN", secret: true, required: true }],
  configFields: [
    { key: "teamId", label: "Team ID (optional)", required: false },
    { key: "projectId", label: "Project ID or name (optional — all projects if empty)", required: false },
  ],
  availableData: ["Deployments in the last 30 days", "Failed builds (state ERROR)", "Ready deployments"],
  permissions: ["Access token for the team; tokens are full-scope on Vercel — store encrypted, rotate regularly"],
  limitations: ["Usage/billing metrics are not exposed by the public deployments API", "Max 100 deployments per sync page"],
  docsUrl: "https://vercel.com/docs/rest-api",
  defaultSyncMinutes: 60,
  getCapabilities() {
    return this.capabilities;
  },
  async testConnection(ctx) {
    const token = await ctx.credential("token");
    if (!token) return { ok: false, message: "Missing VERCEL_TOKEN" };
    const u = await ctx.http<{ user: { username: string } }>("https://api.vercel.com/v2/user", { headers: { authorization: `Bearer ${token}` } });
    return { ok: true, message: `Authenticated as ${u.user.username}` };
  },
  async syncData(ctx) {
    const token = await ctx.credential("token");
    if (!token) throw new Error("Missing VERCEL_TOKEN");
    const qs = new URLSearchParams({ limit: "100", since: String(Date.now() - 30 * 86_400_000) });
    if (ctx.config.teamId) qs.set("teamId", String(ctx.config.teamId));
    if (ctx.config.projectId) qs.set("projectId", String(ctx.config.projectId));
    const r = await ctx.http<{ deployments: Deployment[] }>(`https://api.vercel.com/v6/deployments?${qs}`, { headers: { authorization: `Bearer ${token}` } });
    const today = new Date(new Date().toISOString().slice(0, 10));
    const failed = r.deployments.filter((d) => d.state === "ERROR").length;
    const ready = r.deployments.filter((d) => d.state === "READY").length;
    return {
      recordsFetched: r.deployments.length,
      metrics: [
        { metricKey: "vercel.deployments_30d", value: r.deployments.length, date: today },
        { metricKey: "vercel.failed_builds_30d", value: failed, date: today },
        { metricKey: "vercel.ready_30d", value: ready, date: today },
      ],
      details: { latest: r.deployments.slice(0, 5).map((d) => ({ name: d.name, state: d.state, created: d.created })) },
    };
  },
};
