import type { IntegrationProvider } from "../types";

type Repo = { stargazers_count: number; forks_count: number; open_issues_count: number; pushed_at: string };

/** GitHub REST API v3 — repository activity. Token optional for public repos (60 req/h without). */
export const github: IntegrationProvider = {
  key: "github",
  name: "GitHub",
  category: "dev",
  type: "OFFICIAL_API",
  authMethod: "api_key",
  implementation: "IMPLEMENTED",
  capabilities: ["repo_activity"],
  credentials: [{ key: "token", label: "Fine-grained personal access token (read-only: Metadata, Contents)", envVar: "GITHUB_TOKEN", secret: true, required: false }],
  configFields: [{ key: "repos", label: "Repositories (owner/name, comma-separated)", required: true, placeholder: "builders-club/platform" }],
  availableData: ["Stars, forks, open issues", "Commits in the last 30 days", "Releases count", "Last push"],
  permissions: ["Public repos: none", "Private repos: fine-grained token with read-only Metadata + Contents"],
  limitations: ["60 requests/hour without a token, 5,000 with", "Commit count capped at 100 per sync (first page)"],
  docsUrl: "https://docs.github.com/en/rest",
  defaultSyncMinutes: 360,
  getCapabilities() {
    return this.capabilities;
  },
  async testConnection(ctx) {
    const token = await ctx.credential("token");
    const r = await ctx.http<{ resources: { core: { remaining: number; limit: number } } }>("https://api.github.com/rate_limit", { headers: token ? { authorization: `Bearer ${token}` } : {} });
    return { ok: true, message: `GitHub reachable (${token ? "authenticated" : "anonymous"}), ${r.resources.core.remaining}/${r.resources.core.limit} requests left` };
  },
  async syncData(ctx) {
    const token = await ctx.credential("token");
    const headers: Record<string, string> = { "x-github-api-version": "2022-11-28", ...(token ? { authorization: `Bearer ${token}` } : {}) };
    const repos = String(ctx.config.repos ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    if (repos.length === 0) throw new Error("Configure at least one repository (owner/name)");
    const today = new Date(new Date().toISOString().slice(0, 10));
    const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const metrics = [];
    for (const full of repos) {
      const repo = await ctx.http<Repo>(`https://api.github.com/repos/${full}`, { headers });
      const commits = await ctx.http<unknown[]>(`https://api.github.com/repos/${full}/commits?since=${since}&per_page=100`, { headers });
      const releases = await ctx.http<unknown[]>(`https://api.github.com/repos/${full}/releases?per_page=100`, { headers });
      const dim = `repo:${full}`;
      metrics.push(
        { metricKey: "github.stars", value: repo.stargazers_count, date: today, dimension: dim },
        { metricKey: "github.forks", value: repo.forks_count, date: today, dimension: dim },
        { metricKey: "github.open_issues", value: repo.open_issues_count, date: today, dimension: dim },
        { metricKey: "github.commits_30d", value: commits.length, date: today, dimension: dim },
        { metricKey: "github.releases", value: releases.length, date: today, dimension: dim },
      );
    }
    return { recordsFetched: repos.length, metrics, details: { repos } };
  },
};
