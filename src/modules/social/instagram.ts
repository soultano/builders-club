import "server-only";
import { db } from "@/lib/database/client";
import { decryptSecret, encryptSecret } from "@/lib/security/crypto";
import type { Reading } from "./collectors";

/**
 * Instagram API with Unified Login (new Meta apps since late 2026; no Facebook Page needed).
 * Facebook Login for Business with a configuration (META_IG_CONFIG_ID) that grants a
 * Business Integration System User token, expiry "Never". One consent may share several
 * Instagram professional accounts; each becomes its own integration row.
 * Env (server-only): META_APP_ID, META_APP_SECRET, META_IG_CONFIG_ID.
 * The token is stored AES-GCM encrypted in integration_credentials.
 */
const V = "v23.0";
const GRAPH = `https://graph.facebook.com/${V}`;
const DAY = 86_400_000;

function app() {
  const id = process.env.META_APP_ID;
  const secret = process.env.META_APP_SECRET;
  const configId = process.env.META_IG_CONFIG_ID;
  if (!id || !secret || !configId) throw new Error("META_APP_ID / META_APP_SECRET / META_IG_CONFIG_ID are not set");
  return { id, secret, configId };
}

export const instagramConfigured = () => Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET && process.env.META_IG_CONFIG_ID);

export function authorizeUrl(redirectUri: string, state: string) {
  const { id, configId } = app();
  const u = new URL(`https://www.facebook.com/${V}/dialog/oauth`);
  u.searchParams.set("client_id", id);
  u.searchParams.set("config_id", configId);
  u.searchParams.set("redirect_uri", redirectUri);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("override_default_response_type", "true");
  u.searchParams.set("state", state);
  return u.toString();
}

async function json<T>(res: Response): Promise<T> {
  const body = (await res.json().catch(() => ({}))) as T & { error?: { message?: string; code?: number } };
  if (!res.ok || body.error) throw new Error(`Meta API ${res.status}: ${body.error?.message ?? "error"}`);
  return body;
}

/** code → system-user token → shared Instagram accounts; saves one integration per account. Returns usernames. */
export async function connectInstagram(code: string, redirectUri: string) {
  const { id, secret } = app();
  const q = new URLSearchParams({ client_id: id, client_secret: secret, redirect_uri: redirectUri, code });
  const tok = await json<{ access_token: string; expires_in?: number }>(await fetch(`${GRAPH}/oauth/access_token?${q}`));
  const accounts: { id: string; username: string }[] = [];
  let next: string | undefined = `${GRAPH}/me/assigned_instagram_accounts?fields=id,username&limit=50&access_token=${encodeURIComponent(tok.access_token)}`;
  while (next) {
    const page: { data: { id: string; username: string }[]; paging?: { next?: string } } = await json(await fetch(next));
    accounts.push(...page.data);
    next = page.paging?.next;
  }
  if (!accounts.length) throw new Error("Meta не вернула ни одного Instagram-аккаунта: при входе отметьте нужные аккаунты");
  for (const a of accounts) await saveToken(a.username, a.id, tok.access_token, tok.expires_in);
  return accounts.map((a) => a.username);
}

async function saveToken(username: string, igUserId: string, token: string, expiresIn?: number) {
  const provider = "instagram";
  const config = { username, igUserId, login: "unified" };
  const existing = await db.integration.findFirst({ where: { provider, name: `@${username}` } });
  const integration =
    existing ??
    (await db.integration.create({ data: { provider, name: `@${username}`, type: "OFFICIAL_API", authMethod: "oauth2", config, syncFrequencyMinutes: 1440 } }));
  await db.integration.update({ where: { id: integration.id }, data: { status: "CONNECTED", lastError: null, config } });
  const enc = encryptSecret(token);
  const expiresAt = expiresIn ? new Date(Date.now() + expiresIn * 1000) : null;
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
  const token = encodeURIComponent(decryptSecret(cred));
  const ig = (integration.config as { igUserId?: string } | null)?.igUserId;

  try {
    if (!ig) throw new Error("no igUserId in integration config");
    const profile = await json<{ followers_count?: number }>(await fetch(`${GRAPH}/${ig}?fields=followers_count,media_count&access_token=${token}`));
    const until = Math.floor(Date.now() / 1000);
    const since = until - 30 * 86_400 + 60; // insights accept at most 30 days per request
    const ins = await json<{ data: { name: string; total_value?: { value: number } }[] }>(
      await fetch(`${GRAPH}/${ig}/insights?metric=views&period=day&metric_type=total_value&since=${since}&until=${until}&access_token=${token}`),
    );
    const media = await json<{ data: { timestamp: string }[] }>(await fetch(`${GRAPH}/${ig}/media?fields=timestamp&limit=100&access_token=${token}`));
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
