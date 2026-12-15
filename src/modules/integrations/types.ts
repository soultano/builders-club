/**
 * Connector framework contracts. Every external platform implements
 * `IntegrationProvider` independently; methods are OPTIONAL — a provider only
 * implements what its official API actually supports (see `capabilities`).
 *
 * Flow:  provider.sync() → SyncResult (normalised, validated)
 *        → sync engine writes to Postgres (idempotent upserts)
 *        → analytics aggregation → dashboards.
 * Providers NEVER write to the DB directly and NEVER post financial records:
 * money-related events become `financial_transaction_proposals`.
 */
export type Capability =
  | "audience_metrics"
  | "content_metrics"
  | "web_analytics"
  | "search_performance"
  | "payments"
  | "webhooks"
  | "repo_activity"
  | "deployments"
  | "exchange_rates"
  | "revenue_estimates"
  | "manual_entry";

export type ImplementationStatus =
  | "IMPLEMENTED" // real API calls implemented; works once credentials are set
  | "PARTIAL" // some capabilities implemented, others interface-only
  | "INTERFACE_ONLY" // adapter skeleton + docs; needs credentials/approval to finish
  | "MANUAL_ONLY"; // no reliable API: manual entry / CSV import

export type CredentialSpec = { key: string; label: string; envVar?: string; secret: boolean; required: boolean };

export type MetricPoint = {
  metricKey: string;
  value: number;
  date: Date; // day the value refers to
  dimension?: string;
  unit?: string;
};

export type SyncResult = {
  recordsFetched: number;
  metrics: MetricPoint[];
  /** Optional typed outputs the engine knows how to persist. */
  exchangeRates?: { base: string; quote: string; rate: string; date: Date; source: string }[];
  channelSnapshot?: { followers?: number; subscribers?: number; views?: number; averageViews?: number; reach?: number };
  projectMetrics?: { metricKey: string; value: number }[];
  /** Money events become proposals for human approval — never ledger rows. */
  transactionProposals?: { payload: Record<string, unknown>; reason: string }[];
  details?: Record<string, unknown>;
};

export type ProviderContext = {
  integrationId: string;
  config: Record<string, unknown>;
  /** Resolves a credential: encrypted DB value first, then env var fallback. */
  credential: (key: string) => Promise<string | null>;
  /** fetch with timeout, retry on 429/5xx (honours Retry-After) and JSON parsing. */
  http: <T = unknown>(url: string, init?: RequestInit & { retries?: number }) => Promise<T>;
};

export type TestResult = { ok: boolean; message: string };

export interface IntegrationProvider {
  key: string;
  name: string;
  category: "social" | "web" | "payments" | "dev" | "finance" | "messaging" | "manual" | "mcp";
  type: "OFFICIAL_API" | "WEBHOOK" | "MCP" | "MANUAL" | "CSV_IMPORT";
  authMethod: "none" | "api_key" | "oauth2" | "bot_token" | "webhook_secret" | "basic";
  implementation: ImplementationStatus;
  capabilities: Capability[];
  credentials: CredentialSpec[];
  /** Non-secret config fields the admin fills in (repo name, channel id...). */
  configFields?: { key: string; label: string; required: boolean; placeholder?: string }[];
  availableData: string[];
  permissions: string[];
  limitations: string[];
  docsUrl: string;
  defaultSyncMinutes: number | null;

  connect?(ctx: ProviderContext): Promise<TestResult>;
  disconnect?(ctx: ProviderContext): Promise<void>;
  testConnection?(ctx: ProviderContext): Promise<TestResult>;
  fetchMetrics?(ctx: ProviderContext): Promise<MetricPoint[]>;
  syncData?(ctx: ProviderContext): Promise<SyncResult>;
  /** Verify + parse an inbound webhook. Must check signatures before trusting payloads. */
  verifyWebhook?(rawBody: string, headers: Headers, ctx: ProviderContext): Promise<{ valid: boolean; eventId: string | null; eventType: string | null }>;
  handleWebhook?(payload: unknown, ctx: ProviderContext): Promise<SyncResult>;
  getCapabilities(): Capability[];
}

export class ProviderError extends Error {
  constructor(message: string, public retryable = false, public status?: number) {
    super(message);
  }
}
