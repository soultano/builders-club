import "server-only";
import { db } from "@/lib/database/client";
import { decryptSecret, encryptSecret } from "@/lib/security/crypto";
import type { Reading } from "./collectors";

/**
 * Instagram API with Instagram Login (business/creator accounts, no Facebook Page needed).
 * Our own Meta app: INSTAGRAM_APP_ID / INSTAGRAM_APP_SECRET (server-only env).
 * The long-lived token (60 days) is stored encrypted in integration_credentials and refreshed by the daily collect.
 */
const GRAPH = "https://graph.instagram.com/v23.0";
const SCOPES = "instagram_business_basic,instagram_business_manage_insights";
const DAY = 86_400_000;

function app() {
  const id = process.env.INSTAGRAM_APP_ID;
  const secret = process.env.INSTAGRAM_APP_SECRET;
  if (!id || !secret) throw new Error("INSTAGRAM_APP_ID / INSTAGRAM_APP_SECRET are not set");
  return { id, secret };
}

export const instagramConfigured = () => Boolean(process.env.INSTAGRAM_APP_ID && process.env.INSTAGRAM_APP_SECRET);

export function authorizeUrl(redirectUri: string, state: string) {
  const u = new URL("https://www.instagram.com/oauth/authorize");
  u.searchParams.set("client_id", app().id);
  u.searchParams.set("redirect_uri", redirectUri);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("scope", SCOPES);
  u.searchParams.set("state", state);
  u.searchParams.set("force_reauth", "true"); // lets you pick the second account on the next connect
  return u.toString();
}

async function json<T>(res: Response): Promise<T> {
  const body = (await res.json().catch(() => ({}))) as T & { error?: { message?: string }; error_message?: string };
  if (!res.ok) throw new Error(`Instagram API ${res.status}: ${body.error?.message ?? body.error_message ?? "error"}`);
  return body;
}

/** code → short token → long-lived token → profile; saves (or updates) the integration for that account. */
export async function connectInstagram(code: string, redirectUri: string) {
  const { id, secret } = app();
  const short = await json<{ access_token: string }>(
    await fetch("https://api.instagram.com/oauth/access_token", {
      method: "POST",
      body: new URLSearchParams({ client_id: id, client_secret: secret, grant_type: "authorization_code", redirect_uri: redirectUri, code }),
    }),
  );
  const long = await json<{ access_token: string; expires_in: number }>(
    await fetch(`https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=${encodeURIComponent(secret)}&access_token=${encodeURIComponent(short.access_token)}`),
  );
  const me = await json<{ user_id: string; username: string }>(await fetch(`${GRAPH}/me?fields=user_id,username&access_token=${encodeURIComponent(long.access_token)}`));
  await saveToken(me.username, me.user_id, long.access_token, long.expires_in);
  return me.username;
}

async function saveToken(username: string, igUserId: string, token: string, expiresIn: number) {
  const provider = "instagram";
  const existing = await db.integration.findFirst({ where: { provider, name: `@${username}` } });
  const integration =
    existing ??
    (await db.integration.create({
      data: { provider, name: `@${username}`, type: "OFFICIAL_API", authMethod: "oauth2", config: { username, igUserId }, syncFrequencyMinutes: 1440 },
    }));
  await db.integration.update({ where: { id: integration.id }, data: { status: "CONNECTED", lastError: null, config: { username, igUserId } } });
  const enc = encryptSecret(token);
  const expiresAt = new Date(Date.now() + expiresIn * 1000);
  await db.integrationCredential.upsert({
    where: { integrationId_key: { integrationId: integration.id, key: "access_token" } },
    create: { integrationId: integration.id, key: "access_token", ...enc, expiresAt },
    update: { ...enc, expiresAt },
  });
}

/** Daily numbers for one connected account; null when it was never connected. */
export async function readInstagram(handle: string): Promise<Reading | null> {
  const integration = await db.integration.findFirst({
    where: { provider: "instagram", name: `@${handle}` },
    include: { credentials: { where: { key: "access_token" } } },
  });
  const cred = integration?.credentials[0];
  if (!integration || !cred) return null;
  let token = decryptSecret(cred);
  const cfg = integration.config as { igUserId?: string } | null;

  try {
    // Refresh when less than 20 days are left (tokens live 60 days; refresh works once the token is 24h old).
    if (cred.expiresAt && cred.expiresAt.getTime() - Date.now() < 20 * DAY) {
      const r = await json<{ access_token: string; expires_in: number }>(
        await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`),
      );
      token = r.access_token;
      await saveToken(handle, cfg?.igUserId ?? "", token, r.expires_in);
    }
    const t = encodeURIComponent(token);
    const profile = await json<{ followers_count?: number }>(await fetch(`${GRAPH}/me?fields=followers_count,media_count&access_token=${t}`));
    const until = Math.floor(Date.now() / 1000);
    const since = until - 30 * 86_400 + 60;
    const ins = await json<{ data: { name: string; total_value?: { value: number } }[] }>(
      await fetch(`${GRAPH}/me/insights?metric=views&period=day&metric_type=total_value&since=${since}&until=${until}&access_token=${t}`),
    );
    const media = await json<{ data: { timestamp: string }[] }>(await fetch(`${GRAPH}/me/media?fields=timestamp&limit=100&access_token=${t}`));
    const cutoff = Date.now() - 30 * DAY;
    await db.integration.update({ where: { id: integration.id }, data: { lastSyncAt: new Date(), lastSuccessAt: new Date(), lastError: null, consecutiveFailures: 0, status: "CONNECTED" } });
    return {
      followers: profile.followers_count ?? null,
      totalViews: null,
      views30d: ins.data.find((d) => d.name === "views")?.total_value?.value ?? null,
      posts30d: media.data.filter((m) => Date.parse(m.timestamp) >= cutoff).length,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message.slice(0, 300) : String(e);
    await db.integration.update({ where: { id: integration.id }, data: { lastSyncAt: new Date(), lastError: msg, consecutiveFailures: { increment: 1 }, status: "ERROR" } });
    throw e;
  }
}
