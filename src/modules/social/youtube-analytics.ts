import "server-only";
import { db } from "@/lib/database/client";
import { decryptSecret, encryptSecret } from "@/lib/security/crypto";

/**
 * YouTube Analytics for our own channels (Google OAuth, owner consent).
 * Gives the same "views in the last 30 days" as YouTube Studio (all videos, old ones included),
 * which the public channel page cannot show.
 * Env (server-only): GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET (OAuth client "Web application" in Google Cloud).
 * The refresh token is stored AES-GCM encrypted in integration_credentials; access tokens are minted per collect.
 * One integration per channel: name = "@handle" (lower-case customUrl).
 */
const SCOPE = "https://www.googleapis.com/auth/yt-analytics.readonly https://www.googleapis.com/auth/youtube.readonly";
const PROVIDER = "youtube_analytics";

function app() {
  const id = process.env.GOOGLE_CLIENT_ID;
  const secret = process.env.GOOGLE_CLIENT_SECRET;
  if (!id || !secret) throw new Error("GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are not set");
  return { id, secret };
}

export const youtubeAnalyticsConfigured = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export function youtubeAuthorizeUrl(redirectUri: string, state: string) {
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.searchParams.set("client_id", app().id);
  u.searchParams.set("redirect_uri", redirectUri);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("scope", SCOPE);
  u.searchParams.set("access_type", "offline");
  u.searchParams.set("prompt", "consent select_account"); // always return a refresh token; let the owner pick a brand channel
  u.searchParams.set("include_granted_scopes", "true");
  u.searchParams.set("state", state);
  return u.toString();
}

async function json<T>(res: Response, what: string): Promise<T> {
  const body = (await res.json().catch(() => ({}))) as T & { error?: { message?: string } | string; error_description?: string };
  if (!res.ok || body.error) {
    const msg = typeof body.error === "string" ? `${body.error} ${body.error_description ?? ""}` : body.error?.message;
    throw new Error(`${what} ${res.status}: ${msg ?? "error"}`);
  }
  return body;
}

type Tok = { access_token: string; refresh_token?: string; expires_in: number };

async function token(form: Record<string, string>) {
  const { id, secret } = app();
  return json<Tok>(
    await fetch("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ client_id: id, client_secret: secret, ...form }) }),
    "Google token",
  );
}

/** code → tokens → which channel → saved. Returns "@handle". */
export async function connectYouTube(code: string, redirectUri: string) {
  const tok = await token({ code, grant_type: "authorization_code", redirect_uri: redirectUri });
  if (!tok.refresh_token) throw new Error("Google did not return a refresh token, try again");
  const me = await json<{ items?: { id: string; snippet: { title: string; customUrl?: string } }[] }>(
    await fetch("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", { headers: { authorization: `Bearer ${tok.access_token}` } }),
    "YouTube channels",
  );
  const ch = me.items?.[0];
  if (!ch) throw new Error("this Google account has no YouTube channel — pick the channel itself when Google asks");
  const name = (ch.snippet.customUrl ?? ch.id).toLowerCase().replace(/^@?/, "@");
  const config = { channelId: ch.id, title: ch.snippet.title };
  const existing = await db.integration.findFirst({ where: { provider: PROVIDER, name } });
  const integration =
    existing ?? (await db.integration.create({ data: { provider: PROVIDER, name, type: "OFFICIAL_API", authMethod: "oauth2", config, syncFrequencyMinutes: 1440 } }));
  await db.integration.update({ where: { id: integration.id }, data: { status: "CONNECTED", lastError: null, config } });
  const enc = encryptSecret(tok.refresh_token);
  await db.integrationCredential.upsert({
    where: { integrationId_key: { integrationId: integration.id, key: "refresh_token" } },
    create: { integrationId: integration.id, key: "refresh_token", ...enc },
    update: { ...enc },
  });
  return name;
}

const ymd = (d: Date) => d.toISOString().slice(0, 10);

/** Views of the whole channel over the last 30 days, as in Studio; null when the channel is not connected. */
export async function youtubeViews30d(handle: string): Promise<number | null> {
  const integration = await db.integration.findFirst({
    where: { provider: PROVIDER, name: `@${handle.toLowerCase()}` },
    include: { credentials: { where: { key: "refresh_token" } } },
  });
  const cred = integration?.credentials[0];
  if (!integration || !cred) return null;
  try {
    const { access_token } = await token({ refresh_token: decryptSecret(cred), grant_type: "refresh_token" });
    const end = new Date();
    const start = new Date(end.getTime() - 29 * 86_400_000);
    const q = new URLSearchParams({ ids: "channel==MINE", startDate: ymd(start), endDate: ymd(end), metrics: "views" });
    const r = await json<{ rows?: number[][] }>(
      await fetch(`https://youtubeanalytics.googleapis.com/v2/reports?${q}`, { headers: { authorization: `Bearer ${access_token}` } }),
      "YouTube Analytics",
    );
    await db.integration.update({ where: { id: integration.id }, data: { lastSyncAt: new Date(), lastSuccessAt: new Date(), lastError: null, consecutiveFailures: 0, status: "CONNECTED" } });
    return Number(r.rows?.[0]?.[0] ?? 0);
  } catch (e) {
    const msg = e instanceof Error ? e.message.slice(0, 300) : String(e);
    await db.integration.update({ where: { id: integration.id }, data: { lastSyncAt: new Date(), lastError: msg, consecutiveFailures: { increment: 1 }, status: "ERROR" } });
    return null; // fall back to the public numbers
  }
}

export async function connectedYouTubeChannels() {
  return db.integration.findMany({ where: { provider: PROVIDER }, select: { name: true, status: true, lastError: true, lastSuccessAt: true, config: true } });
}
