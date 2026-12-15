import type { IntegrationProvider } from "../types";

const caps = function (this: IntegrationProvider) {
  return this.capabilities;
};

/**
 * MCP connectors observed in the OPERATOR's AI workspace (Claude) on 2026-12-15.
 * IMPORTANT: these are attached to the AI agent session, NOT to the deployed
 * web app. The app cannot call them at runtime. They are useful for AI-assisted
 * analysis and for one-off imports that go through the normal validated paths
 * (CSV import / proposals). They never write verified financial records.
 */
const mcpBase = {
  category: "mcp" as const,
  type: "MCP" as const,
  authMethod: "oauth2" as const,
  implementation: "MANUAL_ONLY" as const,
  credentials: [],
  defaultSyncMinutes: null,
  getCapabilities: caps,
};

export const mcpVercel: IntegrationProvider = {
  ...mcpBase,
  key: "mcp_vercel",
  name: "Vercel MCP (AI workspace)",
  capabilities: ["deployments"],
  availableData: ["Projects, deployments, logs, env (via AI agent)"],
  permissions: ["Operator's Vercel account via claude.ai connector"],
  limitations: ["Not callable from the app runtime — use the `vercel` provider (REST API) for scheduled sync"],
  docsUrl: "https://vercel.com/docs/agent-resources/vercel-mcp",
};

export const mcpWindsor: IntegrationProvider = {
  ...mcpBase,
  key: "mcp_windsor",
  name: "Windsor.ai MCP (AI workspace)",
  capabilities: ["audience_metrics", "web_analytics", "payments"],
  availableData: ["350+ marketing/analytics connectors (Meta, GA4, YouTube, Instagram, Stripe…) once accounts are linked in Windsor.ai"],
  permissions: ["Windsor.ai account with linked data sources"],
  limitations: ["Not callable from the app runtime; Windsor.ai also offers a REST API usable as an OFFICIAL_API adapter later (paid)"],
  docsUrl: "https://windsor.ai/",
};

export const mcpVidiq: IntegrationProvider = {
  ...mcpBase,
  key: "mcp_vidiq",
  name: "vidIQ MCP (AI workspace)",
  capabilities: ["audience_metrics", "content_metrics"],
  availableData: ["YouTube channel analytics and research for channels connected to vidIQ"],
  permissions: ["vidIQ account with connected YouTube channel"],
  limitations: ["Not callable from the app runtime — use the `youtube` provider for scheduled sync"],
  docsUrl: "https://vidiq.com/",
};
